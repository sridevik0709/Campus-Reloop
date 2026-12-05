package com.campusmart.bidding;

/**
 * Module 4 (Multithreading): First concurrent student buyer thread.
 */
public class StudentBuyerThread1 extends Thread {

    private final SharedBiddingBoard board;
    private final String bidderName;
    private final double bidAmount;

    public StudentBuyerThread1(SharedBiddingBoard board, String bidderName, double bidAmount) {
        super("StudentBuyerThread1");
        this.board = board;
        this.bidderName = bidderName;
        this.bidAmount = bidAmount;
    }

    @Override
    public void run() {
        try {
            Thread.sleep(60);
            board.submitBidBuyer1(bidAmount, bidderName);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
