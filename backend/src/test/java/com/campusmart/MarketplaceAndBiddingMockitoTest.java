package com.campusmart;

import com.campusmart.bidding.BidEntity;
import com.campusmart.bidding.BiddingConcurrencySimulator;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.item.ItemCondition;
import com.campusmart.item.ItemEntity;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.repository.BidRepository;
import com.campusmart.repository.ExchangeCreditRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.repository.TransactionRepository;
import com.campusmart.service.BiddingService;
import com.campusmart.service.MarketplaceService;
import com.campusmart.user.UserEntity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MarketplaceAndBiddingMockitoTest {

    @Mock private BidRepository bidRepository;
    @Mock private ItemRepository itemRepository;
    @Mock private TransactionRepository transactionRepository;
    @Mock private ExchangeCreditRepository exchangeCreditRepository;

    private ShelfMatrix shelfMatrix;
    private MarketplaceService marketplaceService;
    private BiddingService biddingService;

    private UserEntity seller;
    private UserEntity bidder;
    private ItemEntity availableBook;

    @BeforeEach
    void setUp() {
        shelfMatrix = new ShelfMatrix();
        marketplaceService = new MarketplaceService(
                itemRepository, bidRepository, transactionRepository, exchangeCreditRepository, shelfMatrix
        );
        biddingService = new BiddingService(
                bidRepository, itemRepository, transactionRepository, marketplaceService, shelfMatrix, new BiddingConcurrencySimulator()
        );

        seller = new UserEntity();
        seller.setId(1L);
        seller.setName("Sri Devi K");
        seller.setUsn("1RV24CS007");
        seller.setDepartment("CSE");
        seller.setSemester(5);

        bidder = new UserEntity();
        bidder.setId(2L);
        bidder.setName("Padmini");
        bidder.setUsn("1RV24CS019");
        bidder.setDepartment("CSE");
        bidder.setSemester(5);

        availableBook = new ItemEntity();
        availableBook.setId(10L);
        availableBook.setSeller(seller);
        availableBook.setName("Java OOP");
        availableBook.setItemType("TEXTBOOK");
        availableBook.setCategory("Digital Library");
        availableBook.setSubject("OOP");
        availableBook.setDepartment("CSE");
        availableBook.setSemester(3);
        availableBook.setOriginalPrice(800.0);
        availableBook.setExpectedPrice(500.0);
        availableBook.setResalePrice(480.0);
        availableBook.setSemestersUsed(1);
        availableBook.setCondition(ItemCondition.GOOD);
        availableBook.setAvailabilityStatus("AVAILABLE");
        availableBook.setDonation(false);
        availableBook.setNegotiable(true);
    }

    @Test
    @DisplayName("Mockito Test: BiddingService throws LowBallOfferException on under-floor bid")
    void testPlaceBidLowBallRejected() {
        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(availableBook));
        when(bidRepository.findTopByItemIdOrderByBidAmountDesc(10L)).thenReturn(Optional.empty());

        // Minimum floor for 500.0 expected price is 60% = 300.0
        assertThrows(LowBallOfferException.class, () -> biddingService.placeBid(bidder, 10L, 150.0));
        verify(bidRepository, never()).save(any());
    }

    @Test
    @DisplayName("Mockito Test: BiddingService places valid higher bid and outbids prior offer")
    void testPlaceBidSuccess() throws Exception {
        BidEntity oldBid = new BidEntity();
        oldBid.setId(99L);
        oldBid.setItem(availableBook);
        oldBid.setBidder(bidder);
        oldBid.setBidAmount(350.0);
        oldBid.setStatus("ACTIVE");

        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(availableBook));
        when(bidRepository.findTopByItemIdOrderByBidAmountDesc(10L)).thenReturn(Optional.of(oldBid));
        when(bidRepository.findByItemIdOrderByBidAmountDescCreatedAtDesc(10L)).thenReturn(List.of(oldBid));
        when(bidRepository.save(any(BidEntity.class))).thenAnswer(inv -> {
            BidEntity b = inv.getArgument(0);
            if (b.getId() == null) b.setId(100L);
            return b;
        });

        BiddingService.BidDTO result = biddingService.placeBid(bidder, 10L, 400.0);
        assertEquals(400.0, result.bidAmount(), 0.01);
        assertEquals("OUTBID", oldBid.getStatus());
    }

    @Test
    @DisplayName("Mockito Test: MarketplaceService prevents non-owners from editing listings")
    void testOnlyOwnerCanEditListing() {
        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(availableBook));
        MarketplaceService.UpdateItemRequest req = new MarketplaceService.UpdateItemRequest(
                "Hacked Name", null, null, null, null, 10.0, null, null, null, null, null, null, null, null
        );
        assertThrows(UnauthorizedActionException.class, () -> marketplaceService.updateItem(bidder, 10L, req));
    }

    @Test
    @DisplayName("Mockito Test: MarketplaceService blocks duplicate purchase of SOLD item")
    void testPurchaseAlreadySoldThrowsException() {
        availableBook.setAvailabilityStatus("SOLD");
        when(itemRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(availableBook));

        assertThrows(ItemAlreadySoldException.class, () -> marketplaceService.purchaseItem(bidder, 10L));
    }
}
