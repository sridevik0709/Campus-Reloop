package com.campusmart.item;

import com.campusmart.exception.LowBallOfferException;
import com.campusmart.interfaces.Negotiable;

/**
 * Module 1, 2, 3: Abstract base class in the three-level hierarchy:
 * StudyItem -> Textbook -> ReferenceTextbook
 *
 * Demonstrates:
 * - Abstract class & abstract method calculateResaleValue()
 * - Static counter (totalItemsListed)
 * - Final constant (MAX_LISTINGS)
 * - Overloaded constructors
 * - Inner class Item.ConditionReport integration
 * - Interface Negotiable implementation
 * - Wrapper classes (Double, Integer, Boolean)
 */
public abstract class StudyItem implements Negotiable {

    // Module 2: Final constant restricting maximum active marketplace shelf capacity
    public static final int MAX_LISTINGS = 100;

    // Module 2: Static counter tracking total active resources listed
    private static int totalItemsListed = 0;

    private Long itemId;
    private String itemName;
    private Double originalPrice;
    private ItemCondition condition;
    private String subject;
    private Integer semestersUsed;
    private Boolean sold;
    private Item.ConditionReport conditionReport;

    /**
     * Overloaded Constructor 1: Minimal (name + price).
     */
    public StudyItem(String itemName, double originalPrice) {
        this(itemName, originalPrice, ItemCondition.GOOD, "General Engineering");
    }

    /**
     * Overloaded Constructor 2: Name, price, and condition.
     */
    public StudyItem(String itemName, double originalPrice, ItemCondition condition) {
        this(itemName, originalPrice, condition, "General Engineering");
    }

    /**
     * Overloaded Constructor 3: Name, price, condition, and subject.
     */
    public StudyItem(String itemName, double originalPrice, ItemCondition condition, String subject) {
        this(null, itemName, originalPrice, condition, subject, 1);
    }

    /**
     * Overloaded Constructor 4: Full domain constructor.
     */
    public StudyItem(
            Long itemId,
            String itemName,
            double originalPrice,
            ItemCondition condition,
            String subject,
            int semestersUsed
    ) {
        this.itemId = itemId;
        this.itemName = (itemName == null || itemName.isBlank()) ? "Untitled Resource" : itemName.trim();
        this.originalPrice = Math.max(0.0, originalPrice); // Double autoboxing
        this.condition = condition != null ? condition : ItemCondition.GOOD;
        this.subject = (subject == null || subject.isBlank()) ? "General" : subject.trim();
        this.semestersUsed = Math.max(0, semestersUsed); // Integer autoboxing
        this.sold = Boolean.FALSE;

        Item enclosingItem = new Item(this.itemName);
        this.conditionReport = enclosingItem.new ConditionReport(
                this.condition.getDisplayLabel(),
                0,
                this.condition == ItemCondition.ANNOTATED,
                "None",
                "Ready for Reuse"
        );
    }

    /**
     * Module 3: Abstract method implemented by subclasses for Dynamic Method Dispatch.
     */
    public abstract double calculateResaleValue();

    /**
     * Maps each item subclass to a row index in the 2D array Listings[category][shelf].
     */
    public abstract int getShelfCategoryRow();

    /**
     * Module 3: Implementation of Negotiable abstract method.
     */
    @Override
    public double negotiateOffer(double offeredPrice) throws LowBallOfferException {
        double suggestedPrice = calculateResaleValue();
        double minimumAllowed = Negotiable.calculateMinimumAcceptablePrice(suggestedPrice);
        if (offeredPrice < minimumAllowed) {
            throw new LowBallOfferException(offeredPrice, minimumAllowed);
        }
        return Math.round(offeredPrice * 100.0) / 100.0;
    }

    /**
     * Module 5: Uses String.format() to generate formatted item details.
     */
    public String formatItemSummary() {
        return String.format(
                "Item: %s%nCondition: %s%nPrice: ₹%.2f",
                itemName.toUpperCase(),
                condition.name(),
                calculateResaleValue()
        );
    }

    // --- Static Counter Lifecycle Helpers ---

    public static synchronized int getTotalItemsListed() {
        return totalItemsListed;
    }

    public static synchronized void incrementTotalItemsListed() {
        if (totalItemsListed >= MAX_LISTINGS) {
            throw new IllegalStateException("Marketplace capacity reached! MAX_LISTINGS = " + MAX_LISTINGS);
        }
        totalItemsListed++;
    }

    public static synchronized void decrementTotalItemsListed() {
        if (totalItemsListed > 0) {
            totalItemsListed--;
        }
    }

    public static synchronized void syncTotalItemsListed(int activeCount) {
        totalItemsListed = Math.max(0, Math.min(MAX_LISTINGS, activeCount));
    }

    // --- Getters and Setters ---

    public Long getItemId() {
        return itemId;
    }

    public void setItemId(Long itemId) {
        this.itemId = itemId;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public Double getOriginalPrice() {
        return originalPrice;
    }

    public void setOriginalPrice(Double originalPrice) {
        this.originalPrice = originalPrice;
    }

    public ItemCondition getCondition() {
        return condition;
    }

    public void setCondition(ItemCondition condition) {
        this.condition = condition;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public Integer getSemestersUsed() {
        return semestersUsed;
    }

    public void setSemestersUsed(Integer semestersUsed) {
        this.semestersUsed = semestersUsed;
    }

    public Boolean getSold() {
        return sold;
    }

    public void setSold(Boolean sold) {
        this.sold = sold;
    }

    public Item.ConditionReport getConditionReport() {
        return conditionReport;
    }

    public void setConditionReport(Item.ConditionReport conditionReport) {
        this.conditionReport = conditionReport;
    }
}
