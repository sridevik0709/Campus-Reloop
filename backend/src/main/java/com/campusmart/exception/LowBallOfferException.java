package com.campusmart.exception;

/**
 * Module 4: Custom checked exception thrown when a student submits a bid or
 * negotiation offer below the permitted minimum threshold.
 */
public class LowBallOfferException extends Exception {

    private final double offeredAmount;
    private final double minimumAllowedAmount;

    public LowBallOfferException(String message) {
        super(message);
        this.offeredAmount = 0.0;
        this.minimumAllowedAmount = 0.0;
    }

    public LowBallOfferException(double offeredAmount, double minimumAllowedAmount) {
        super(String.format(
                "Offer of ₹%.2f is below the permitted minimum offer of ₹%.2f.",
                offeredAmount, minimumAllowedAmount
        ));
        this.offeredAmount = offeredAmount;
        this.minimumAllowedAmount = minimumAllowedAmount;
    }

    public double getOfferedAmount() {
        return offeredAmount;
    }

    public double getMinimumAllowedAmount() {
        return minimumAllowedAmount;
    }
}
