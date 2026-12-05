package com.campusmart.item;

/**
 * Module 2: Demonstrates a non-static Inner Class (Item.ConditionReport)
 * used as an Academic Condition Passport when displaying resource details.
 */
public class Item {

    private String itemTitle;
    private ConditionReport conditionReport;

    public Item() {
        this.itemTitle = "Academic Resource";
        this.conditionReport = new ConditionReport("Good", 0, false, "None", "Fully Working");
    }

    public Item(String itemTitle) {
        this.itemTitle = itemTitle;
        this.conditionReport = new ConditionReport("Good", 0, false, "None", "Fully Working");
    }

    public String getItemTitle() {
        return itemTitle;
    }

    public void setItemTitle(String itemTitle) {
        this.itemTitle = itemTitle;
    }

    public ConditionReport getConditionReport() {
        return conditionReport;
    }

    public void setConditionReport(ConditionReport conditionReport) {
        this.conditionReport = conditionReport;
    }

    /**
     * Non-static Inner Class: Item.ConditionReport
     * Stores physical inspection details for the Academic Condition Passport.
     * Uses Java Wrapper classes (Integer, Boolean) to demonstrate autoboxing/unboxing.
     */
    public class ConditionReport {

        private String physicalCondition;
        private Integer missingPages;
        private Boolean handwrittenNotes;
        private String missingComponents;
        private String workingStatus;

        public ConditionReport(
                String physicalCondition,
                Integer missingPages,
                Boolean handwrittenNotes,
                String missingComponents,
                String workingStatus
        ) {
            this.physicalCondition = physicalCondition != null ? physicalCondition : "Good";
            // Wrapper autoboxing/unboxing demonstration
            int pages = missingPages != null ? missingPages : 0;
            this.missingPages = Math.max(0, pages);
            this.handwrittenNotes = handwrittenNotes != null ? handwrittenNotes : Boolean.FALSE;
            this.missingComponents = (missingComponents == null || missingComponents.isBlank()) ? "None" : missingComponents;
            this.workingStatus = (workingStatus == null || workingStatus.isBlank()) ? "Fully Working" : workingStatus;
        }

        public String getPhysicalCondition() {
            return physicalCondition;
        }

        public void setPhysicalCondition(String physicalCondition) {
            this.physicalCondition = physicalCondition;
        }

        public Integer getMissingPages() {
            return missingPages;
        }

        public void setMissingPages(Integer missingPages) {
            this.missingPages = missingPages;
        }

        public Boolean getHandwrittenNotes() {
            return handwrittenNotes;
        }

        public void setHandwrittenNotes(Boolean handwrittenNotes) {
            this.handwrittenNotes = handwrittenNotes;
        }

        public String getMissingComponents() {
            return missingComponents;
        }

        public void setMissingComponents(String missingComponents) {
            this.missingComponents = missingComponents;
        }

        public String getWorkingStatus() {
            return workingStatus;
        }

        public void setWorkingStatus(String workingStatus) {
            this.workingStatus = workingStatus;
        }

        /**
         * Formats the inner ConditionReport alongside the enclosing Item title.
         */
        public String formatConditionDetails() {
            boolean hasNotes = handwrittenNotes != null && handwrittenNotes;
            int pagesCount = missingPages != null ? missingPages : 0;
            return String.format(
                    "Condition Passport [%s] -> Physical: %s | Missing Pages: %d | Handwritten Notes: %s | Missing Components: %s | Working Status: %s",
                    itemTitle,
                    physicalCondition,
                    pagesCount,
                    hasNotes ? "Yes" : "No",
                    missingComponents,
                    workingStatus
            );
        }
    }
}
