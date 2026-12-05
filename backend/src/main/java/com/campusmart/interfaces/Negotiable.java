package com.campusmart.interfaces;

import com.campusmart.exception.LowBallOfferException;

/**
 * Module 3: Interface demonstrating JDK 9+ interface features:
 * - One abstract method: negotiateOffer(double)
 * - One default method: evaluateNegotiation(double, double)
 * - One static method: calculateMinimumAcceptablePrice(double)
 * - One private method: isWithinAcceptableFloor(double, double)
 *
 * Note: Package is named 'com.campusmart.interfaces' (plural) because 'interface'
 * is a reserved keyword in the Java language.
 */
public interface Negotiable {

    double MINIMUM_OFFER_RATIO = 0.60;

    /**
     * Abstract method implemented by negotiable marketplace items/deals.
     */
    double negotiateOffer(double offeredPrice) throws LowBallOfferException;

    /**
     * Default method providing standardized negotiation evaluation.
     * Invokes the JDK 9+ private interface method below.
     */
    default String evaluateNegotiation(double offeredPrice, double listedPrice) {
        double minimumFloor = calculateMinimumAcceptablePrice(listedPrice);
        if (!isWithinAcceptableFloor(offeredPrice, minimumFloor)) {
            return String.format(
                    "Offer rejected: ₹%.2f is below the minimum negotiable floor of ₹%.2f.",
                    offeredPrice, minimumFloor
            );
        }
        if (offeredPrice >= listedPrice) {
            return String.format("Offer accepted immediately at ₹%.2f!", offeredPrice);
        }
        return String.format(
                "Valid negotiation offer of ₹%.2f submitted (minimum floor: ₹%.2f).",
                offeredPrice, minimumFloor
        );
    }

    /**
     * Static utility method to compute the minimum acceptable offer (60% of listed price).
     */
    static double calculateMinimumAcceptablePrice(double listedPrice) {
        if (listedPrice <= 0) {
            return 0.0;
        }
        return Math.round(listedPrice * MINIMUM_OFFER_RATIO * 100.0) / 100.0;
    }

    /**
     * Private interface helper method (Java 9+) invoked by the default method.
     */
    private boolean isWithinAcceptableFloor(double offeredPrice, double minimumFloor) {
        return offeredPrice >= minimumFloor && offeredPrice > 0;
    }
}
