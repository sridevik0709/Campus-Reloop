package com.campusmart.item;

import com.campusmart.pricing.FairPriceCalculator;

/**
 * Module 3: Level 3 of the class hierarchy (StudyItem -> Textbook -> ReferenceTextbook).
 * Overrides calculateResaleValue() with slower depreciation and reference-value retention,
 * demonstrating distinct runtime behavior via Dynamic Method Dispatch.
 */
public class ReferenceTextbook extends Textbook {

    private boolean standardEdition;
    private String referenceCode;

    public ReferenceTextbook(String itemName, double originalPrice) {
        super(itemName, originalPrice);
        this.standardEdition = true;
        this.referenceCode = "REF-GEN";
    }

    public ReferenceTextbook(String itemName, double originalPrice, ItemCondition condition, String subject) {
        super(itemName, originalPrice, condition, subject);
        this.standardEdition = true;
        this.referenceCode = "REF-ENG";
    }

    public ReferenceTextbook(
            String itemName,
            double originalPrice,
            ItemCondition condition,
            String subject,
            int semestersUsed,
            boolean standardEdition
    ) {
        super(null, itemName, originalPrice, condition, subject, semestersUsed, "Reference Authority", "International Edition");
        this.standardEdition = standardEdition;
        this.referenceCode = "REF-" + subject.substring(0, Math.min(3, subject.length())).toUpperCase();
    }

    public ReferenceTextbook(
            Long itemId,
            String itemName,
            double originalPrice,
            ItemCondition condition,
            String subject,
            int semestersUsed,
            boolean standardEdition,
            String referenceCode
    ) {
        super(itemId, itemName, originalPrice, condition, subject, semestersUsed, "Reference Authority", "International Edition");
        this.standardEdition = standardEdition;
        this.referenceCode = referenceCode != null ? referenceCode : "REF-STD";
    }

    /**
     * Module 3: Method Overriding using @Override.
     * Reference textbooks retain long-term demand across semesters (9% recursive depreciation)
     * and receive an 8% demand retention premium if marked as a standard reference edition.
     */
    @Override
    public double calculateResaleValue() {
        double original = getOriginalPrice() != null ? getOriginalPrice() : 0.0;
        int semesters = getSemestersUsed() != null ? getSemestersUsed() : 1;
        double depreciated = FairPriceCalculator.calculateDepreciation(original, semesters, 0.09);
        double conditionAdjusted = depreciated * getCondition().getReferenceMultiplier();
        if (standardEdition) {
            conditionAdjusted *= 1.08;
        }
        double floor = original * 0.30;
        double ceiling = original * 0.90;
        double bounded = Math.min(ceiling, Math.max(floor, conditionAdjusted));
        return FairPriceCalculator.roundToTwoDecimals(bounded);
    }

    @Override
    public int getShelfCategoryRow() {
        return 1; // Row 1: Reference Books
    }

    public boolean isStandardEdition() {
        return standardEdition;
    }

    public void setStandardEdition(boolean standardEdition) {
        this.standardEdition = standardEdition;
    }

    public String getReferenceCode() {
        return referenceCode;
    }

    public void setReferenceCode(String referenceCode) {
        this.referenceCode = referenceCode;
    }
}
