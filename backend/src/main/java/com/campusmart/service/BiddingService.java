package com.campusmart.service;

import com.campusmart.bidding.BidEntity;
import com.campusmart.bidding.BiddingConcurrencySimulator;
import com.campusmart.bidding.SharedBiddingBoard;
import com.campusmart.deal.TransactionEntity;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.interfaces.Negotiable;
import com.campusmart.item.ItemEntity;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.pricing.FairPriceCalculator;
import com.campusmart.repository.BidRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.repository.TransactionRepository;
import com.campusmart.user.UserEntity;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class BiddingService {

    private final BidRepository bidRepository;
    private final ItemRepository itemRepository;
    private final TransactionRepository transactionRepository;
    private final MarketplaceService marketplaceService;
    private final ShelfMatrix shelfMatrix;
    private final BiddingConcurrencySimulator concurrencySimulator;
    private final NotificationService notificationService;

    private final ConcurrentHashMap<Long, Object> bidLocks = new ConcurrentHashMap<>();

    public BiddingService(
            BidRepository bidRepository,
            ItemRepository itemRepository,
            TransactionRepository transactionRepository,
            MarketplaceService marketplaceService,
            ShelfMatrix shelfMatrix,
            BiddingConcurrencySimulator concurrencySimulator
    ) {
        this(bidRepository, itemRepository, transactionRepository, marketplaceService, shelfMatrix, concurrencySimulator, null);
    }

    @Autowired
    public BiddingService(
            BidRepository bidRepository,
            ItemRepository itemRepository,
            TransactionRepository transactionRepository,
            MarketplaceService marketplaceService,
            ShelfMatrix shelfMatrix,
            BiddingConcurrencySimulator concurrencySimulator,
            NotificationService notificationService
    ) {
        this.bidRepository = bidRepository;
        this.itemRepository = itemRepository;
        this.transactionRepository = transactionRepository;
        this.marketplaceService = marketplaceService;
        this.shelfMatrix = shelfMatrix;
        this.concurrencySimulator = concurrencySimulator;
        this.notificationService = notificationService;
    }

    /**
     * Concurrency-safe bidding using synchronized item lock + PESSIMISTIC_WRITE DB row lock.
     * Enforces ItemAlreadySoldException and LowBallOfferException.
     */
    @Transactional(rollbackFor = Exception.class)
    public BidDTO placeBid(UserEntity bidder, Long itemId, double bidAmount)
            throws ItemAlreadySoldException, LowBallOfferException {
        Object lock = bidLocks.computeIfAbsent(itemId, k -> new Object());
        synchronized (lock) {
            ItemEntity item = itemRepository.findByIdForUpdate(itemId)
                    .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));

            if (!"AVAILABLE".equalsIgnoreCase(item.getAvailabilityStatus())) {
                throw new ItemAlreadySoldException(item.getId(), item.getName());
            }
            if (item.getSeller().getId().equals(bidder.getId())) {
                throw new IllegalArgumentException("Sellers cannot place bids on their own resource.");
            }
            if (Boolean.TRUE.equals(item.getDonation())) {
                throw new IllegalArgumentException("Donated items are free to claim and do not accept bids.");
            }

            Optional<BidEntity> topBidOpt = bidRepository.findTopByItemIdOrderByBidAmountDesc(itemId);
            double minFloor = Negotiable.calculateMinimumAcceptablePrice(item.getExpectedPrice());
            double requiredMinimum = topBidOpt.isPresent()
                    ? Math.max(minFloor, topBidOpt.get().getBidAmount() + 10.0)
                    : minFloor;

            if (bidAmount < requiredMinimum) {
                throw new LowBallOfferException(bidAmount, requiredMinimum);
            }

            // Mark previous ACTIVE bids on this item as OUTBID and notify affected bidders
            List<BidEntity> existingBids = bidRepository.findByItemIdOrderByBidAmountDescCreatedAtDesc(itemId);
            Set<Long> notifiedBidderIds = new HashSet<>();
            for (BidEntity existing : existingBids) {
                if ("ACTIVE".equalsIgnoreCase(existing.getStatus())) {
                    existing.setStatus("OUTBID");
                    bidRepository.save(existing);
                    UserEntity prevBidder = existing.getBidder();
                    if (notificationService != null
                            && prevBidder != null
                            && !prevBidder.getId().equals(bidder.getId())
                            && notifiedBidderIds.add(prevBidder.getId())) {
                        notificationService.notify(
                                prevBidder,
                                "OUTBID",
                                "You were outbid on " + item.getName(),
                                bidder.getName() + " placed a higher bid of ₹" + String.format("%.2f", bidAmount) + ".",
                                "/bidding"
                        );
                    }
                }
            }

            BidEntity newBid = new BidEntity();
            newBid.setItem(item);
            newBid.setBidder(bidder);
            newBid.setBidAmount(FairPriceCalculator.roundToTwoDecimals(bidAmount));
            newBid.setStatus("ACTIVE");
            BidEntity saved = bidRepository.save(newBid);

            return toBidDto(saved);
        }
    }

    @Transactional(rollbackFor = Exception.class)
    public MarketplaceService.PurchaseResponse acceptHighestBid(UserEntity seller, Long bidId)
            throws ItemAlreadySoldException {
        BidEntity winningBid = bidRepository.findById(bidId)
                .orElseThrow(() -> new ResourceNotFoundException("Bid not found: " + bidId));

        ItemEntity item = itemRepository.findByIdForUpdate(winningBid.getItem().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Item not found"));

        if (!item.getSeller().getId().equals(seller.getId())) {
            throw new UnauthorizedActionException("Only the item owner can accept a bid.");
        }
        if (!"AVAILABLE".equalsIgnoreCase(item.getAvailabilityStatus())) {
            throw new ItemAlreadySoldException(item.getId(), item.getName());
        }

        List<BidEntity> allBids = bidRepository.findByItemIdOrderByBidAmountDescCreatedAtDesc(item.getId());
        for (BidEntity b : allBids) {
            if (b.getId().equals(bidId)) {
                b.setStatus("ACCEPTED");
            } else if ("ACTIVE".equalsIgnoreCase(b.getStatus())) {
                b.setStatus("REJECTED");
            }
            bidRepository.save(b);
        }

        item.setAvailabilityStatus("SOLD");
        itemRepository.save(item);
        shelfMatrix.removeFromShelf(item.getId());

        double finalPrice = winningBid.getBidAmount();
        double savings = Math.max(0.0, FairPriceCalculator.roundToTwoDecimals(item.getOriginalPrice() - finalPrice));

        TransactionEntity tx = new TransactionEntity();
        tx.setItem(item);
        tx.setBuyer(winningBid.getBidder());
        tx.setSeller(seller);
        tx.setTransactionType("AUCTION_SALE");
        tx.setFinalPrice(finalPrice);
        tx.setOriginalPrice(item.getOriginalPrice());
        tx.setSavings(savings);
        TransactionEntity savedTx = transactionRepository.save(tx);

        if (notificationService != null) {
            notificationService.notify(
                    winningBid.getBidder(),
                    "BID_ACCEPTED",
                    "Winning bid accepted: " + item.getName(),
                    seller.getName() + " accepted your ₹" + String.format("%.2f", finalPrice) + " bid!",
                    "/items/" + item.getId()
            );
        }

        return new MarketplaceService.PurchaseResponse(
                savedTx.getId(),
                item.getId(),
                item.getName(),
                "AUCTION_SALE",
                finalPrice,
                savings,
                "Winning bid of ₹" + String.format("%.2f", finalPrice) + " accepted!"
        );
    }

    public ItemBidSummaryDTO getBidsForItem(Long itemId) {
        ItemEntity item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));
        List<BidDTO> bids = bidRepository.findByItemIdOrderByBidAmountDescCreatedAtDesc(itemId)
                .stream()
                .map(this::toBidDto)
                .toList();
        double highest = bids.isEmpty() ? 0.0 : bids.get(0).bidAmount();
        double minNext = bids.isEmpty()
                ? Negotiable.calculateMinimumAcceptablePrice(item.getExpectedPrice())
                : highest + 10.0;
        return new ItemBidSummaryDTO(
                item.getId(),
                item.getName(),
                item.getExpectedPrice(),
                highest,
                minNext,
                item.getAvailabilityStatus(),
                item.getBiddingEndsAt(),
                bids
        );
    }

    public List<MarketplaceService.ItemSummaryDTO> getActiveAuctionItems() {
        return getActiveAuctionItemsForViewer(null);
    }

    public List<MarketplaceService.ItemSummaryDTO> getActiveAuctionItemsForViewer(UserEntity viewer) {
        return itemRepository.findByAvailabilityStatusOrderByCreatedAtDesc("AVAILABLE").stream()
                .filter(i -> Boolean.TRUE.equals(i.getBiddingEnabled()) && !Boolean.TRUE.equals(i.getDonation()))
                .filter(i -> marketplaceService.isItemVisibleToViewer(i, viewer, null))
                .map(marketplaceService::toItemSummary)
                .toList();
    }

    public SharedBiddingBoard.SimulationResult simulateConcurrentBidding(
            String bookTitle,
            double startingBid,
            String buyer1Name,
            double buyer1Bid,
            String buyer2Name,
            double buyer2Bid
    ) {
        return concurrencySimulator.runSimulation(
                bookTitle, startingBid, buyer1Name, buyer1Bid, buyer2Name, buyer2Bid
        );
    }

    private BidDTO toBidDto(BidEntity bid) {
        return new BidDTO(
                bid.getId(),
                bid.getItem().getId(),
                bid.getItem().getName(),
                bid.getBidder().getId(),
                bid.getBidder().getName(),
                bid.getBidder().getUsn(),
                bid.getBidder().getDepartment(),
                bid.getBidAmount(),
                bid.getStatus(),
                bid.getCreatedAt()
        );
    }

    public record BidDTO(
            Long id,
            Long itemId,
            String itemName,
            Long bidderId,
            String bidderName,
            String bidderUsn,
            String bidderDepartment,
            Double bidAmount,
            String status,
            LocalDateTime createdAt
    ) {}

    public record ItemBidSummaryDTO(
            Long itemId,
            String itemName,
            Double expectedPrice,
            Double currentHighestBid,
            Double minimumNextBid,
            String availabilityStatus,
            LocalDateTime biddingEndsAt,
            List<BidDTO> bids
    ) {}
}
