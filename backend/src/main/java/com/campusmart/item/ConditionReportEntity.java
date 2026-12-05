package com.campusmart.item;

import jakarta.persistence.*;

/**
 * JPA Entity mapped to 'item_condition_reports'.
 * Persists the Academic Condition Passport and converts cleanly to Item.ConditionReport.
 */
@Entity
@Table(name = "item_condition_reports")
public class ConditionReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id", nullable = false, unique = true)
    private ItemEntity item;

    @Column(name = "physical_condition", nullable = false, length = 100)
    private String physicalCondition = "Good";

    @Column(name = "missing_pages", nullable = false)
    private Integer missingPages = 0;

    @Column(name = "has_handwritten_notes", nullable = false)
    private Boolean hasHandwrittenNotes = Boolean.FALSE;

    @Column(name = "missing_components", nullable = false, length = 255)
    private String missingComponents = "None";

    @Column(name = "working_status", nullable = false, length = 120)
    private String workingStatus = "Fully Working";

    @Column(name = "passport_notes", length = 500)
    private String passportNotes;

    /**
     * Builds an instance of the Module 2 Inner Class (Item.ConditionReport).
     */
    public Item.ConditionReport toDomainReport(String itemTitle) {
        Item enclosingItem = new Item(itemTitle);
        return enclosingItem.new ConditionReport(
                physicalCondition,
                missingPages,
                hasHandwrittenNotes,
                missingComponents,
                workingStatus
        );
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public ItemEntity getItem() { return item; }
    public void setItem(ItemEntity item) { this.item = item; }

    public String getPhysicalCondition() { return physicalCondition; }
    public void setPhysicalCondition(String physicalCondition) { this.physicalCondition = physicalCondition; }

    public Integer getMissingPages() { return missingPages; }
    public void setMissingPages(Integer missingPages) { this.missingPages = missingPages; }

    public Boolean getHasHandwrittenNotes() { return hasHandwrittenNotes; }
    public void setHasHandwrittenNotes(Boolean hasHandwrittenNotes) { this.hasHandwrittenNotes = hasHandwrittenNotes; }

    public String getMissingComponents() { return missingComponents; }
    public void setMissingComponents(String missingComponents) { this.missingComponents = missingComponents; }

    public String getWorkingStatus() { return workingStatus; }
    public void setWorkingStatus(String workingStatus) { this.workingStatus = workingStatus; }

    public String getPassportNotes() { return passportNotes; }
    public void setPassportNotes(String passportNotes) { this.passportNotes = passportNotes; }
}
