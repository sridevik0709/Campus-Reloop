package com.campusmart.item;

import com.campusmart.pricing.FairPriceCalculator;

/**
 * Concrete StudyItem representing Laboratory Kits (Arduino, Electronics, Physics).
 * Maps to Row 2 of the 2D ShelfMatrix.
 */
public class LabKit extends StudyItem {

    private boolean allComponentsWorking;

    public LabKit(String itemName, double originalPrice, ItemCondition condition, String subject) {
        super(null, itemName, originalPrice, condition, subject, 1);
        this.allComponentsWorking = true;
    }

    public LabKit(
            String itemName,
            double originalPrice,
            ItemCondition condition,
            String subject,
            int semestersUsed,
            boolean allComponentsWorking
    ) {
        super(null, itemName, originalPrice, condition, subject, semestersUsed);
        this.allComponentsWorking = allComponentsWorking;
    }

    @Override
    public double calculateResaleValue() {
        double original = getOriginalPrice() != null ? getOriginalPrice() : 0.0;
        int semesters = getSemestersUsed() != null ? getSemestersUsed() : 1;
        double depreciated = FairPriceCalculator.calculateDepreciation(original, semesters, 0.12);
        double adjusted = depreciated * getCondition().getTextbookMultiplier();
        if (!allComponentsWorking) {
            adjusted *= 0.70;
        }
        double floor = original * 0.25;
        return FairPriceCalculator.roundToTwoDecimals(Math.max(floor, adjusted));
    }

    @Override
    public int getShelfCategoryRow() {
        return 2; // Row 2: Laboratory Kits
    }

    public boolean isAllComponentsWorking() {
        return allComponentsWorking;
    }

    public void setAllComponentsWorking(boolean allComponentsWorking) {
        this.allComponentsWorking = allComponentsWorking;
    }
}
