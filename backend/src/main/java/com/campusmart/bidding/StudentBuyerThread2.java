package com.campusmart.bidding;

/**
 * Module 4 (Multithreading): Second concurrent student buyer thread.
 * Waits on the shared bidding board until the seller reviews and updates the listing.
 */
public class StudentBuyerThread2 extends Thread {

    private final SharedBiddingBoard board;
    private final String bidderName;
    private final double bidAmount;

    public StudentBuyerThread2(SharedBiddingBoard board, String bidderName, double bidAmount) {
        super("StudentBuyerThread2");
        this.board = board;
        this.bidderName = bidderName;
        this.bidAmount = bidAmount;
    }

    @Override
    public void run() {
        try {
            Thread.sleep(110);
            board.submitBidBuyer2(bidAmount, bidderName);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
