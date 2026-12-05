package com.campusmart.item;

import com.campusmart.pricing.FairPriceCalculator;

/**
 * Module 3: Level 2 of the class hierarchy (StudyItem -> Textbook -> ReferenceTextbook).
 * Overrides calculateResaleValue() using semester-wise recursive depreciation
 * and textbook condition multipliers.
 */
public class Textbook extends StudyItem {

    private String author;
    private String edition;

    public Textbook(String itemName, double originalPrice) {
        super(itemName, originalPrice);
        this.author = "Campus Faculty Recommended";
        this.edition = "Latest Edition";
    }

    public Textbook(String itemName, double originalPrice, ItemCondition condition) {
        super(itemName, originalPrice, condition);
        this.author = "Campus Faculty Recommended";
        this.edition = "Latest Edition";
    }

    public Textbook(String itemName, double originalPrice, ItemCondition condition, String subject) {
        super(itemName, originalPrice, condition, subject);
        this.author = "Campus Faculty Recommended";
        this.edition = "Latest Edition";
    }

    public Textbook(String itemName, double originalPrice, ItemCondition condition, String subject, int semestersUsed) {
        super(null, itemName, originalPrice, condition, subject, semestersUsed);
        this.author = "Campus Faculty Recommended";
        this.edition = "Latest Edition";
    }

    public Textbook(
            Long itemId,
            String itemName,
            double originalPrice,
            ItemCondition condition,
            String subject,
            int semestersUsed,
            String author,
            String edition
    ) {
        super(itemId, itemName, originalPrice, condition, subject, semestersUsed);
        this.author = author != null ? author : "Standard Author";
        this.edition = edition != null ? edition : "Standard Edition";
    }

    /**
     * Module 3: Method Overriding using @Override.
     * Standard textbooks depreciate at 14% per semester recursively, adjusted by condition.
     */
    @Override
    public double calculateResaleValue() {
        double original = getOriginalPrice() != null ? getOriginalPrice() : 0.0;
        int semesters = getSemestersUsed() != null ? getSemestersUsed() : 1;
        double depreciated = FairPriceCalculator.calculateDepreciation(original, semesters, 0.14);
        double conditionAdjusted = depreciated * getCondition().getTextbookMultiplier();
        double minimumFloor = original * 0.20;
        return FairPriceCalculator.roundToTwoDecimals(Math.max(minimumFloor, conditionAdjusted));
    }

    @Override
    public int getShelfCategoryRow() {
        return 0; // Row 0: Textbooks
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public String getEdition() {
        return edition;
    }

    public void setEdition(String edition) {
        this.edition = edition;
    }
}
