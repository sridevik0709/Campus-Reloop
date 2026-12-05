package com.campusmart.service;

import com.campusmart.deal.TransactionEntity;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.exchange.ExchangeRequestEntity;
import com.campusmart.item.ItemEntity;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.repository.ExchangeRequestRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.repository.TransactionRepository;
import com.campusmart.user.UserEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ExchangeService {

    private final ExchangeRequestRepository exchangeRequestRepository;
    private final ItemRepository itemRepository;
    private final TransactionRepository transactionRepository;
    private final MarketplaceService marketplaceService;
    private final ShelfMatrix shelfMatrix;
    private final NotificationService notificationService;

    public ExchangeService(
            ExchangeRequestRepository exchangeRequestRepository,
            ItemRepository itemRepository,
            TransactionRepository transactionRepository,
            MarketplaceService marketplaceService,
            ShelfMatrix shelfMatrix
    ) {
        this(exchangeRequestRepository, itemRepository, transactionRepository, marketplaceService, shelfMatrix, null);
    }

    @Autowired
    public ExchangeService(
            ExchangeRequestRepository exchangeRequestRepository,
            ItemRepository itemRepository,
            TransactionRepository transactionRepository,
            MarketplaceService marketplaceService,
            ShelfMatrix shelfMatrix,
            NotificationService notificationService
    ) {
        this.exchangeRequestRepository = exchangeRequestRepository;
        this.itemRepository = itemRepository;
        this.transactionRepository = transactionRepository;
        this.marketplaceService = marketplaceService;
        this.shelfMatrix = shelfMatrix;
        this.notificationService = notificationService;
    }

    @Transactional
    public ExchangeRequestDTO createExchangeRequest(
            UserEntity requester,
            Long requestedItemId,
            Long offeredItemId,
            String message
    ) throws ItemAlreadySoldException {
        if (requestedItemId.equals(offeredItemId)) {
            throw new IllegalArgumentException("You cannot exchange an item for itself.");
        }

        ItemEntity requestedItem = itemRepository.findById(requestedItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Requested item not found: " + requestedItemId));
        ItemEntity offeredItem = itemRepository.findById(offeredItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Offered item not found: " + offeredItemId));

        if (!offeredItem.getSeller().getId().equals(requester.getId())) {
            throw new UnauthorizedActionException("You can only offer an academic resource that you own.");
        }
        if (requestedItem.getSeller().getId().equals(requester.getId())) {
            throw new IllegalArgumentException("You already own the requested item.");
        }
        if (!"AVAILABLE".equalsIgnoreCase(requestedItem.getAvailabilityStatus())) {
            throw new ItemAlreadySoldException(requestedItem.getId(), requestedItem.getName());
        }
        if (!"AVAILABLE".equalsIgnoreCase(offeredItem.getAvailabilityStatus())) {
            throw new ItemAlreadySoldException(offeredItem.getId(), offeredItem.getName());
        }

        ExchangeRequestEntity entity = new ExchangeRequestEntity();
        entity.setRequestedItem(requestedItem);
        entity.setOfferedItem(offeredItem);
        entity.setRequester(requester);
        entity.setOwner(requestedItem.getSeller());
        entity.setMessage(message != null ? message.trim() : "Would you like to swap academic resources?");
        entity.setStatus("PENDING");

        ExchangeRequestEntity saved = exchangeRequestRepository.save(entity);
        if (notificationService != null) {
            notificationService.notify(
                    requestedItem.getSeller(),
                    "EXCHANGE_REQUEST",
                    "New Exchange Request: " + requestedItem.getName(),
                    requester.getName() + " offered \"" + offeredItem.getName() + "\" for \"" + requestedItem.getName() + "\".",
                    "/my-exchanges"
            );
        }
        return toDto(saved);
    }

    public ExchangeOverviewDTO getExchangeOverview(UserEntity currentUser) {
        List<ExchangeRequestEntity> requests = currentUser != null
                ? exchangeRequestRepository.findByRequesterIdOrOwnerIdOrderByCreatedAtDesc(currentUser.getId(), currentUser.getId())
                : exchangeRequestRepository.findAllByOrderByCreatedAtDesc();

        List<MarketplaceService.ItemSummaryDTO> availableItems = itemRepository
                .findByAvailabilityStatusOrderByCreatedAtDesc("AVAILABLE")
                .stream()
                .filter(i -> marketplaceService.isItemVisibleToViewer(i, currentUser, null))
                .map(marketplaceService::toItemSummary)
                .toList();

        return new ExchangeOverviewDTO(
                availableItems,
                requests.stream().map(this::toDto).toList()
        );
    }

    @Transactional(rollbackFor = Exception.class)
    public ExchangeRequestDTO acceptExchange(UserEntity currentUser, Long exchangeId) throws ItemAlreadySoldException {
        ExchangeRequestEntity req = exchangeRequestRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange request not found: " + exchangeId));

        if (!req.getOwner().getId().equals(currentUser.getId())) {
            throw new UnauthorizedActionException("Only the owner of the requested resource can accept this exchange.");
        }
        if (!"PENDING".equalsIgnoreCase(req.getStatus())) {
            throw new IllegalStateException("This exchange request has already been resolved (" + req.getStatus() + ").");
        }

        // Lock in consistent ID order to prevent any database deadlock
        Long firstId = Math.min(req.getRequestedItem().getId(), req.getOfferedItem().getId());
        Long secondId = Math.max(req.getRequestedItem().getId(), req.getOfferedItem().getId());
        itemRepository.findByIdForUpdate(firstId);
        itemRepository.findByIdForUpdate(secondId);

        ItemEntity requestedItem = itemRepository.findById(req.getRequestedItem().getId()).orElseThrow();
        ItemEntity offeredItem = itemRepository.findById(req.getOfferedItem().getId()).orElseThrow();

        if (!"AVAILABLE".equalsIgnoreCase(requestedItem.getAvailabilityStatus())) {
            throw new ItemAlreadySoldException(requestedItem.getId(), requestedItem.getName());
        }
        if (!"AVAILABLE".equalsIgnoreCase(offeredItem.getAvailabilityStatus())) {
            throw new ItemAlreadySoldException(offeredItem.getId(), offeredItem.getName());
        }

        requestedItem.setAvailabilityStatus("EXCHANGED");
        offeredItem.setAvailabilityStatus("EXCHANGED");
        itemRepository.save(requestedItem);
        itemRepository.save(offeredItem);
        shelfMatrix.removeFromShelf(requestedItem.getId());
        shelfMatrix.removeFromShelf(offeredItem.getId());

        req.setStatus("ACCEPTED");
        req.setResolvedAt(LocalDateTime.now());
        ExchangeRequestEntity saved = exchangeRequestRepository.save(req);

        // Record exchange transactions for real impact tracking
        recordExchangeTx(requestedItem, req.getRequester(), req.getOwner());
        recordExchangeTx(offeredItem, req.getOwner(), req.getRequester());

        // Award Exchange Credits to both participants
        marketplaceService.awardCredits(req.getRequester(), 20,
                "Exchanged " + offeredItem.getName() + " for " + requestedItem.getName(),
                "EXCHANGE", saved.getId());
        marketplaceService.awardCredits(req.getOwner(), 20,
                "Accepted exchange for " + requestedItem.getName(),
                "EXCHANGE", saved.getId());

        if (notificationService != null) {
            notificationService.notify(
                    req.getRequester(),
                    "EXCHANGE_ACCEPTED",
                    "Exchange Accepted: " + requestedItem.getName(),
                    currentUser.getName() + " accepted your swap offer (+20 Exchange Credits earned!).",
                    "/my-exchanges"
            );
        }

        return toDto(saved);
    }

    @Transactional
    public ExchangeRequestDTO rejectExchange(UserEntity currentUser, Long exchangeId) {
        ExchangeRequestEntity req = exchangeRequestRepository.findById(exchangeId)
                .orElseThrow(() -> new ResourceNotFoundException("Exchange request not found: " + exchangeId));

        if (!req.getOwner().getId().equals(currentUser.getId()) && !req.getRequester().getId().equals(currentUser.getId())) {
            throw new UnauthorizedActionException("You are not authorized to update this exchange request.");
        }
        if (!"PENDING".equalsIgnoreCase(req.getStatus())) {
            throw new IllegalStateException("This exchange request is already " + req.getStatus() + ".");
        }

        req.setStatus("REJECTED");
        req.setResolvedAt(LocalDateTime.now());
        ExchangeRequestEntity saved = exchangeRequestRepository.save(req);

        if (notificationService != null && req.getOwner().getId().equals(currentUser.getId())) {
            notificationService.notify(
                    req.getRequester(),
                    "EXCHANGE_REJECTED",
                    "Exchange Declined: " + req.getRequestedItem().getName(),
                    currentUser.getName() + " declined the swap request for \"" + req.getRequestedItem().getName() + "\".",
                    "/my-exchanges"
            );
        }
        return toDto(saved);
    }

    private void recordExchangeTx(ItemEntity item, UserEntity receiver, UserEntity giver) {
        TransactionEntity tx = new TransactionEntity();
        tx.setItem(item);
        tx.setBuyer(receiver);
        tx.setSeller(giver);
        tx.setTransactionType("EXCHANGE");
        tx.setFinalPrice(0.0);
        tx.setOriginalPrice(item.getOriginalPrice());
        tx.setSavings(item.getOriginalPrice());
        transactionRepository.save(tx);
    }

    private ExchangeRequestDTO toDto(ExchangeRequestEntity req) {
        return new ExchangeRequestDTO(
                req.getId(),
                req.getRequestedItem().getId(),
                req.getRequestedItem().getName(),
                req.getRequestedItem().getSubject(),
                req.getOfferedItem().getId(),
                req.getOfferedItem().getName(),
                req.getOfferedItem().getSubject(),
                req.getRequester().getId(),
                req.getRequester().getName(),
                req.getRequester().getUsn(),
                req.getOwner().getId(),
                req.getOwner().getName(),
                req.getOwner().getUsn(),
                req.getMessage(),
                req.getStatus(),
                req.getCreatedAt(),
                req.getResolvedAt()
        );
    }

    public record ExchangeRequestDTO(
            Long id,
            Long requestedItemId,
            String requestedItemName,
            String requestedItemSubject,
            Long offeredItemId,
            String offeredItemName,
            String offeredItemSubject,
            Long requesterId,
            String requesterName,
            String requesterUsn,
            Long ownerId,
            String ownerName,
            String ownerUsn,
            String message,
            String status,
            LocalDateTime createdAt,
            LocalDateTime resolvedAt
    ) {}

    public record ExchangeOverviewDTO(
            List<MarketplaceService.ItemSummaryDTO> availableItems,
            List<ExchangeRequestDTO> requests
    ) {}
}
