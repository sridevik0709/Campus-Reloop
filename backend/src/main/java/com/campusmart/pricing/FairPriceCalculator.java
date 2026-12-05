package com.campusmart.pricing;

import com.campusmart.interfaces.Negotiable;
import com.campusmart.item.ItemCondition;
import com.campusmart.item.LabKit;
import com.campusmart.item.ReferenceTextbook;
import com.campusmart.item.StationeryItem;
import com.campusmart.item.StudyItem;
import com.campusmart.item.Textbook;

import java.util.ArrayList;
import java.util.List;

/**
 * Module 2 & 3: Fair Price Calculator demonstrating:
 * - Recursive method calculateDepreciation() for semester-wise depreciation
 * - Dynamic Method Dispatch via StudyItem parent references pointing to child objects
 */
public class FairPriceCalculator {

    public static final double DEFAULT_SEMESTER_DEPRECIATION_RATE = 0.14;

    /**
     * Module 2: Recursive method to compute semester-wise depreciation.
     * Base condition: when semestersRemaining <= 0 or currentPrice <= 0, return rounded price.
     * Recursive step: reduce price by depreciationRate and recurse for semestersRemaining - 1.
     */
    public static double calculateDepreciation(double currentPrice, int semestersRemaining, double depreciationRate) {
        if (currentPrice <= 0.0) {
            return 0.0;
        }
        if (semestersRemaining <= 0) {
            return roundToTwoDecimals(currentPrice);
        }
        double clampedRate = Math.max(0.0, Math.min(0.50, depreciationRate));
        double reducedPrice = currentPrice * (1.0 - clampedRate);
        return calculateDepreciation(reducedPrice, semestersRemaining - 1, clampedRate);
    }

    /**
     * Overloaded helper using the default semester depreciation rate (14% per semester).
     */
    public static double calculateDepreciation(double originalPrice, int semestersUsed) {
        return calculateDepreciation(originalPrice, semestersUsed, DEFAULT_SEMESTER_DEPRECIATION_RATE);
    }

    /**
     * Calculates a full fair-price breakdown using Dynamic Method Dispatch.
     */
    public PricingBreakdown calculateBreakdown(
            String itemType,
            String itemName,
            double originalPrice,
            int semestersUsed,
            ItemCondition condition,
            String subject
    ) {
        if (originalPrice <= 0) {
            throw new IllegalArgumentException("Original price must be greater than zero.");
        }
        if (semestersUsed < 0 || semestersUsed > 12) {
            throw new IllegalArgumentException("Semesters used must be between 0 and 12.");
        }

        ItemCondition safeCondition = condition != null ? condition : ItemCondition.GOOD;
        String safeType = itemType != null ? itemType.trim().toUpperCase() : "TEXTBOOK";
        String safeName = (itemName == null || itemName.isBlank()) ? "Academic Resource" : itemName.trim();
        String safeSubject = (subject == null || subject.isBlank()) ? "Engineering" : subject.trim();

        // Module 3: Dynamic Method Dispatch — parent reference StudyItem resolves
        // to the concrete child implementation at runtime.
        StudyItem dynamicItem;
        double ratePerSemester;
        switch (safeType) {
            case "REFERENCE_BOOK", "REFERENCE_TEXTBOOK" -> {
                dynamicItem = new ReferenceTextbook(safeName, originalPrice, safeCondition, safeSubject, semestersUsed, true);
                ratePerSemester = 0.09;
            }
            case "LAB_KIT" -> {
                dynamicItem = new LabKit(safeName, originalPrice, safeCondition, safeSubject, semestersUsed, true);
                ratePerSemester = 0.12;
            }
            case "STATIONERY" -> {
                dynamicItem = new StationeryItem(safeName, originalPrice, safeCondition, safeSubject, semestersUsed);
                ratePerSemester = 0.15;
            }
            default -> {
                dynamicItem = new Textbook(safeName, originalPrice, safeCondition, safeSubject, semestersUsed);
                ratePerSemester = DEFAULT_SEMESTER_DEPRECIATION_RATE;
            }
        }

        // Runtime polymorphism: invokes overridden calculateResaleValue()
        double suggestedResalePrice = dynamicItem.calculateResaleValue();
        double depreciatedBaseValue = calculateDepreciation(originalPrice, semestersUsed, ratePerSemester);
        double totalDepreciationAmount = roundToTwoDecimals(originalPrice - depreciatedBaseValue);
        double conditionAdjustmentAmount = roundToTwoDecimals(suggestedResalePrice - depreciatedBaseValue);
        double minimumNegotiableFloor = Negotiable.calculateMinimumAcceptablePrice(suggestedResalePrice);

        // Also compute textbook vs reference-book comparison to illustrate Dynamic Method Dispatch
        StudyItem textbookRef = new Textbook(safeName, originalPrice, safeCondition, safeSubject, semestersUsed);
        StudyItem referenceRef = new ReferenceTextbook(safeName, originalPrice, safeCondition, safeSubject, semestersUsed, true);

        List<SemesterStep> steps = new ArrayList<>();
        for (int sem = 0; sem <= semestersUsed; sem++) {
            double val = calculateDepreciation(originalPrice, sem, ratePerSemester);
            steps.add(new SemesterStep(sem, val));
        }

        return new PricingBreakdown(
                safeType,
                dynamicItem.getClass().getSimpleName(),
                roundToTwoDecimals(originalPrice),
                semestersUsed,
                safeCondition.name(),
                ratePerSemester,
                depreciatedBaseValue,
                totalDepreciationAmount,
                conditionAdjustmentAmount,
                suggestedResalePrice,
                minimumNegotiableFloor,
                textbookRef.calculateResaleValue(),
                referenceRef.calculateResaleValue(),
                steps
        );
    }

    public static double roundToTwoDecimals(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    public record SemesterStep(int semester, double valueAfterDepreciation) {}

    public record PricingBreakdown(
            String itemType,
            String dispatchedClassName,
            Double originalPrice,
            Integer semestersUsed,
            String condition,
            Double depreciationRatePerSemester,
            Double depreciatedBaseValue,
            Double depreciationAmount,
            Double conditionAdjustment,
            Double suggestedResalePrice,
            Double minimumNegotiableFloor,
            Double textbookComparisonPrice,
            Double referenceBookComparisonPrice,
            List<SemesterStep> semesterTimeline
    ) {}
}
