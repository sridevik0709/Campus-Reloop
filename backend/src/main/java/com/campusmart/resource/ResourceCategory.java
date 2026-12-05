package com.campusmart.resource;

/**
 * Categories for Academic Resource Sharing & 5-Year Senior Resource Archive.
 */
public enum ResourceCategory {
    CLASS_NOTES("Class Notes"),
    LECTURER_NOTES("Lecturer Notes"),
    LECTURE_PDFS("Lecture PDFs"),
    QUESTION_BANKS("Question Banks"),
    PREVIOUS_YEAR_PAPERS("Previous Year Question Papers"),
    ASSIGNMENTS("Assignments"),
    IMPORTANT_QUESTIONS("Important Questions"),
    STUDY_MATERIALS("Study Materials"),
    REFERENCE_BOOKS("Reference Books"),
    OTHER_RESOURCES("Other Resources");

    private final String displayLabel;

    ResourceCategory(String displayLabel) {
        this.displayLabel = displayLabel;
    }

    public String getDisplayLabel() {
        return displayLabel;
    }

    public static ResourceCategory fromValue(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Resource type/category is required.");
        }
        String normalized = raw.trim();
        for (ResourceCategory category : values()) {
            if (category.name().equalsIgnoreCase(normalized)
                    || category.displayLabel.equalsIgnoreCase(normalized)) {
                return category;
            }
        }
        throw new IllegalArgumentException("Unsupported resource category: " + raw);
    }
}
