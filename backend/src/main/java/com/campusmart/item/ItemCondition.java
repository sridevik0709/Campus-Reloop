package com.campusmart.item;

/**
 * Module 5: Enum representing standardized academic resource conditions.
 * Demonstrates enum constants, custom fields, and usage with values() and valueOf().
 */
public enum ItemCondition {
    LIKE_NEW("Like New", 0.95, 0.98),
    GOOD("Good", 0.85, 0.90),
    ANNOTATED("Annotated (With Notes)", 0.72, 0.80),
    EXAM_READY("Exam Ready (Highlighted)", 0.78, 0.84);

    private final String displayLabel;
    private final double textbookMultiplier;
    private final double referenceMultiplier;

    ItemCondition(String displayLabel, double textbookMultiplier, double referenceMultiplier) {
        this.displayLabel = displayLabel;
        this.textbookMultiplier = textbookMultiplier;
        this.referenceMultiplier = referenceMultiplier;
    }

    public String getDisplayLabel() {
        return displayLabel;
    }

    public double getTextbookMultiplier() {
        return textbookMultiplier;
    }

    public double getReferenceMultiplier() {
        return referenceMultiplier;
    }

    /**
     * Lists all available ItemCondition values using Enum.values().
     */
    public static String listAllConditions() {
        StringBuilder sb = new StringBuilder();
        ItemCondition[] conditions = ItemCondition.values();
        for (int i = 0; i < conditions.length; i++) {
            sb.append(conditions[i].name());
            if (i < conditions.length - 1) {
                sb.append(", ");
            }
        }
        return sb.toString();
    }
}
