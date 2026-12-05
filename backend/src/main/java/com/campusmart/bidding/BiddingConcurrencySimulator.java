package com.campusmart.bidding;

import org.springframework.stereotype.Component;

import java.time.Instant;

/**
 * Module 4 (Multithreading): Launches StudentBuyerThread1, StudentBuyerThread2,
 * and SellerReviewThread, then calls join() on each so the caller waits
 * deterministically for synchronized bidding completion.
 */
@Component
public class BiddingConcurrencySimulator {

    public SharedBiddingBoard.SimulationResult runSimulation(
            String bookTitle,
            double startingBid,
            String buyer1Name,
            double buyer1Bid,
            String buyer2Name,
            double buyer2Bid
    ) {
        SharedBiddingBoard board = new SharedBiddingBoard(bookTitle, startingBid);

        StudentBuyerThread1 buyer1 = new StudentBuyerThread1(board, buyer1Name, buyer1Bid);
        StudentBuyerThread2 buyer2 = new StudentBuyerThread2(board, buyer2Name, buyer2Bid);
        SellerReviewThread seller = new SellerReviewThread(board);

        buyer1.start();
        buyer2.start();
        seller.start();

        try {
            // Module 4: join() ensures main/controller thread waits until all threads complete
            buyer1.join(5000);
            seller.join(5000);
            buyer2.join(5000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        board.markBiddingCompleted();

        return new SharedBiddingBoard.SimulationResult(
                board.getBookTitle(),
                board.getCurrentHighestBid(),
                board.getHighestBidder(),
                Instant.now(),
                board.getExecutionLog()
        );
    }
}
