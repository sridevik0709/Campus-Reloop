package com.campusmart.item;

import com.campusmart.pricing.FairPriceCalculator;

/**
 * Concrete StudyItem representing Engineering Tools & Stationery
 * (Calculators, Drafters, Drawing Instruments). Maps to Row 3 of the 2D ShelfMatrix.
 */
public class StationeryItem extends StudyItem {

    public StationeryItem(String itemName, double originalPrice, ItemCondition condition, String subject) {
        super(null, itemName, originalPrice, condition, subject, 1);
    }

    public StationeryItem(
            String itemName,
            double originalPrice,
            ItemCondition condition,
            String subject,
            int semestersUsed
    ) {
        super(null, itemName, originalPrice, condition, subject, semestersUsed);
    }

    @Override
    public double calculateResaleValue() {
        double original = getOriginalPrice() != null ? getOriginalPrice() : 0.0;
        int semesters = getSemestersUsed() != null ? getSemestersUsed() : 1;
        double depreciated = FairPriceCalculator.calculateDepreciation(original, semesters, 0.15);
        double adjusted = depreciated * getCondition().getTextbookMultiplier();
        double floor = original * 0.20;
        return FairPriceCalculator.roundToTwoDecimals(Math.max(floor, adjusted));
    }

    @Override
    public int getShelfCategoryRow() {
        return 3; // Row 3: Stationery / Engineering Tools
    }
}
