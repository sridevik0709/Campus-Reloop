package com.campusmart.bidding;

/**
 * Module 4 (Multithreading): Seller coordination thread.
 * Reviews incoming bids, updates the listing, and notifies waiting buyer threads.
 */
public class SellerReviewThread extends Thread {

    private final SharedBiddingBoard board;

    public SellerReviewThread(SharedBiddingBoard board) {
        super("SellerReviewThread");
        this.board = board;
    }

    @Override
    public void run() {
        try {
            Thread.sleep(30);
            board.reviewAndUpdateBySeller();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
