package com.campusmart.controller;

import com.campusmart.bidding.SharedBiddingBoard;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.service.AuthService;
import com.campusmart.service.BiddingService;
import com.campusmart.service.MarketplaceService;
import com.campusmart.user.UserEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bids")
public class BiddingController {

    private final BiddingService biddingService;
    private final AuthService authService;

    public BiddingController(BiddingService biddingService, AuthService authService) {
        this.biddingService = biddingService;
        this.authService = authService;
    }

    @PostMapping
    public ResponseEntity<BiddingService.BidDTO> placeBid(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody PlaceBidRequest request
    ) throws ItemAlreadySoldException, LowBallOfferException {
        UserEntity bidder = authService.requireUser(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(biddingService.placeBid(bidder, request.itemId(), request.bidAmount()));
    }

    @GetMapping("/{itemId:\\d+}")
    public ResponseEntity<BiddingService.ItemBidSummaryDTO> getBidsForItem(@PathVariable Long itemId) {
        return ResponseEntity.ok(biddingService.getBidsForItem(itemId));
    }

    @GetMapping("/active")
    public ResponseEntity<List<MarketplaceService.ItemSummaryDTO>> getActiveAuctionItems(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(biddingService.getActiveAuctionItemsForViewer(viewer));
    }

    @PostMapping("/accept/{bidId:\\d+}")
    public ResponseEntity<MarketplaceService.PurchaseResponse> acceptBid(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long bidId
    ) throws ItemAlreadySoldException {
        UserEntity seller = authService.requireUser(authHeader);
        return ResponseEntity.ok(biddingService.acceptHighestBid(seller, bidId));
    }

    /**
     * Executes genuine Java multithreading simulation on the JVM:
     * StudentBuyerThread1, StudentBuyerThread2, and SellerReviewThread using
     * synchronized, wait(), notifyAll(), and join().
     */
    @PostMapping("/simulate-concurrent")
    public ResponseEntity<SharedBiddingBoard.SimulationResult> simulateConcurrentBids(
            @RequestBody(required = false) SimulationRequest request
    ) {
        SimulationRequest req = request != null ? request : new SimulationRequest("JAVA PROGRAMMING", 200.0, "Buyer 1 (Padmini)", 260.0, "Buyer 2 (Shripoorna)", 310.0);
        return ResponseEntity.ok(biddingService.simulateConcurrentBidding(
                req.bookTitle() != null ? req.bookTitle() : "JAVA PROGRAMMING",
                req.startingBid() != null ? req.startingBid() : 200.0,
                req.buyer1Name() != null ? req.buyer1Name() : "Buyer 1",
                req.buyer1Bid() != null ? req.buyer1Bid() : 260.0,
                req.buyer2Name() != null ? req.buyer2Name() : "Buyer 2",
                req.buyer2Bid() != null ? req.buyer2Bid() : 310.0
        ));
    }

    public record PlaceBidRequest(
            @NotNull Long itemId,
            @NotNull @Positive(message = "Bid amount must be positive") Double bidAmount
    ) {}

    public record SimulationRequest(
            String bookTitle,
            Double startingBid,
            String buyer1Name,
            Double buyer1Bid,
            String buyer2Name,
            Double buyer2Bid
    ) {}
}
