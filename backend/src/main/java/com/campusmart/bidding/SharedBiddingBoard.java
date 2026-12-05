package com.campusmart.bidding;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Module 4 (Multithreading): Shared bidding monitor object coordinated across
 * StudentBuyerThread1, StudentBuyerThread2, and SellerReviewThread using
 * synchronized methods, wait(), and notifyAll().
 */
public class SharedBiddingBoard {

    private final String bookTitle;
    private double currentHighestBid;
    private String highestBidder;

    private boolean buyer1Submitted = false;
    private boolean buyer2WaitingLogged = false;
    private boolean sellerListingUpdated = false;
    private boolean completed = false;

    private final List<String> executionLog = new ArrayList<>();

    public SharedBiddingBoard(String bookTitle, double startingBid) {
        this.bookTitle = bookTitle != null ? bookTitle : "JAVA PROGRAMMING";
        this.currentHighestBid = startingBid;
        this.highestBidder = "Opening Reserve";
        addLog("BOOK: " + this.bookTitle.toUpperCase());
    }

    private void addLog(String message) {
        executionLog.add(String.format("[%s] %s", Thread.currentThread().getName(), message));
    }

    /**
     * Step 1: Buyer 1 submits the opening bid under synchronized lock and notifies waiting threads.
     */
    public synchronized void submitBidBuyer1(double bidAmount, String bidderName) {
        addLog("Buyer 1: Submitting bid.");
        if (bidAmount > currentHighestBid) {
            currentHighestBid = bidAmount;
            highestBidder = bidderName;
        }
        buyer1Submitted = true;
        addLog(String.format("Buyer 1: Bid submitted (₹%.2f by %s).", bidAmount, bidderName));
        notifyAll();
    }

    /**
     * Step 2: Buyer 2 checks listing state; if Seller hasn't updated the listing yet,
     * Buyer 2 logs waiting and calls wait() until Seller calls notifyAll().
     */
    public synchronized void submitBidBuyer2(double bidAmount, String bidderName) {
        addLog("Buyer 2: Submitting bid.");
        long deadline = System.currentTimeMillis() + 4000;
        while (!buyer1Submitted || !sellerListingUpdated) {
            if (!buyer2WaitingLogged) {
                addLog("Buyer 2: Waiting for listing update.");
                buyer2WaitingLogged = true;
                notifyAll();
            }
            long remaining = deadline - System.currentTimeMillis();
            if (remaining <= 0 || completed) {
                break;
            }
            try {
                wait(remaining);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                addLog("Buyer 2: Interrupted while waiting.");
                return;
            }
        }
        addLog("Buyer 2: Notified.");
        if (bidAmount > currentHighestBid) {
            currentHighestBid = bidAmount;
            highestBidder = bidderName;
            addLog(String.format("Buyer 2: Counter-bid accepted (₹%.2f by %s).", bidAmount, bidderName));
        } else {
            addLog(String.format("Buyer 2: Bid ₹%.2f did not exceed ₹%.2f.", bidAmount, currentHighestBid));
        }
        completed = true;
        notifyAll();
    }

    /**
     * Step 3: Seller waits until Buyer 1 has submitted and Buyer 2 is waiting,
     * reviews bids, updates the listing, and calls notifyAll() to wake Buyer 2.
     */
    public synchronized void reviewAndUpdateBySeller() {
        long deadline = System.currentTimeMillis() + 3000;
        while (!(buyer1Submitted && buyer2WaitingLogged)) {
            long remaining = deadline - System.currentTimeMillis();
            if (remaining <= 0) {
                break;
            }
            try {
                wait(remaining);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            }
        }
        addLog("Seller: Reviewing bids.");
        sellerListingUpdated = true;
        addLog(String.format("Seller: Listing updated (Current Highest: ₹%.2f by %s).", currentHighestBid, highestBidder));
        // Wakes the waiting StudentBuyerThread2 using notify()
        notify();
    }

    public synchronized void markBiddingCompleted() {
        completed = true;
        addLog("Bidding completed.");
        notifyAll();
    }

    public synchronized String getBookTitle() {
        return bookTitle;
    }

    public synchronized double getCurrentHighestBid() {
        return currentHighestBid;
    }

    public synchronized String getHighestBidder() {
        return highestBidder;
    }

    public synchronized List<String> getExecutionLog() {
        return Collections.unmodifiableList(new ArrayList<>(executionLog));
    }

    public record SimulationResult(
            String bookTitle,
            double winningBid,
            String winningBidder,
            Instant completedAt,
            List<String> threadLogs
    ) {}
}
