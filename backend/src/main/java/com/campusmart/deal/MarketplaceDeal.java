package com.campusmart.deal;

import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.interfaces.Negotiable;
import com.campusmart.item.StudyItem;

/**
 * Module 3 & 4: Domain deal handler implementing Negotiable and demonstrating
 * try, catch, finally, throw, and throws with custom exceptions
 * (ItemAlreadySoldException, LowBallOfferException).
 */
public class MarketplaceDeal implements Negotiable {

    private final StudyItem item;
    private final String buyerName;
    private double agreedPrice;
    private boolean finalized;

    public MarketplaceDeal(StudyItem item, String buyerName) {
        this.item = item;
        this.buyerName = buyerName != null ? buyerName : "Campus Student";
        this.agreedPrice = item != null ? item.calculateResaleValue() : 0.0;
        this.finalized = false;
    }

    /**
     * Validates a negotiation offer using Negotiable.calculateMinimumAcceptablePrice()
     * and throws LowBallOfferException if below the minimum permitted threshold.
     */
    @Override
    public double negotiateOffer(double offeredPrice) throws LowBallOfferException {
        double listedPrice = item.calculateResaleValue();
        double minAcceptable = Negotiable.calculateMinimumAcceptablePrice(listedPrice);
        if (offeredPrice < minAcceptable) {
            throw new LowBallOfferException(offeredPrice, minAcceptable);
        }
        this.agreedPrice = Math.round(offeredPrice * 100.0) / 100.0;
        return this.agreedPrice;
    }

    /**
     * Executes a purchase on a StudyItem, throwing ItemAlreadySoldException if already sold.
     */
    public synchronized DealReceipt completePurchase() throws ItemAlreadySoldException {
        if (Boolean.TRUE.equals(item.getSold())) {
            throw new ItemAlreadySoldException(item.getItemId(), item.getItemName());
        }
        item.setSold(Boolean.TRUE);
        this.finalized = true;
        return new DealReceipt(
                item.getItemId(),
                item.getItemName(),
                buyerName,
                agreedPrice,
                "PURCHASE_CONFIRMED"
        );
    }

    /**
     * Demonstrates try-catch-finally around custom exception handling for console/audit flows.
     */
    public String attemptDealWithAudit(double offeredPrice) {
        StringBuilder audit = new StringBuilder();
        try {
            if (Boolean.TRUE.equals(item.getSold())) {
                throw new ItemAlreadySoldException(item.getItemId(), item.getItemName());
            }
            String evaluation = evaluateOfferStatus(offeredPrice, item.calculateResaleValue());
            double acceptedOffer = negotiateOffer(offeredPrice);
            audit.append(evaluation).append(" Finalized offer: ₹").append(String.format("%.2f", acceptedOffer));
        } catch (ItemAlreadySoldException | LowBallOfferException ex) {
            audit.append("Deal blocked: ").append(ex.getMessage());
        } finally {
            audit.append(" [Audit: Deal check completed for ").append(item.getItemName()).append("]");
        }
        return audit.toString();
    }

    public String evaluateOfferStatus(double offeredPrice, double listedPrice) {
        return evaluateNegotiation(offeredPrice, listedPrice);
    }

    public StudyItem getItem() {
        return item;
    }

    public double getAgreedPrice() {
        return agreedPrice;
    }

    public boolean isFinalized() {
        return finalized;
    }

    public record DealReceipt(
            Long itemId,
            String itemName,
            String buyerName,
            double finalPrice,
            String status
    ) {}
}
