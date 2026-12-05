package com.campusmart.item;

import com.campusmart.user.UserEntity;
import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * JPA Entity mapped to the 'items' table.
 * Uses optimistic locking (@Version) alongside pessimistic row locking during purchases/bids.
 */
@Entity
@Table(name = "items")
public class ItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    private UserEntity seller;

    @Column(nullable = false, length = 180)
    private String name;

    @Column(name = "item_type", nullable = false, length = 40)
    private String itemType; // TEXTBOOK, REFERENCE_BOOK, LAB_KIT, STATIONERY

    @Column(nullable = false, length = 60)
    private String category; // Digital Library, Laboratory Zone, Engineering Store

    @Column(nullable = false, length = 120)
    private String subject;

    @Column(nullable = false, length = 80)
    private String department;

    @Column(nullable = false)
    private Integer semester;

    @Column(name = "admission_batch")
    private Integer admissionBatch;

    @Column(name = "publicly_shared", nullable = false)
    private boolean publiclyShared = false;

    @Column(name = "original_price", nullable = false)
    private Double originalPrice;

    @Column(name = "expected_price", nullable = false)
    private Double expectedPrice;

    @Column(name = "resale_price", nullable = false)
    private Double resalePrice;

    @Column(name = "semesters_used", nullable = false)
    private Integer semestersUsed = 1;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_condition", nullable = false, length = 30)
    private ItemCondition condition;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "availability_status", nullable = false, length = 30)
    private String availabilityStatus = "AVAILABLE"; // AVAILABLE, SOLD, EXCHANGED, DONATED

    @Column(name = "is_donation", nullable = false)
    private Boolean donation = Boolean.FALSE;

    @Column(name = "is_semester_rescue", nullable = false)
    private Boolean semesterRescue = Boolean.FALSE;

    @Column(name = "is_bidding_enabled", nullable = false)
    private Boolean biddingEnabled = Boolean.TRUE;

    @Column(name = "bidding_ends_at")
    private LocalDateTime biddingEndsAt;

    @Column(nullable = false)
    private Boolean negotiable = Boolean.TRUE;

    @Column(name = "shelf_row", nullable = false)
    private Integer shelfRow = 0;

    @Column(name = "shelf_col", nullable = false)
    private Integer shelfCol = 0;

    @Version
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @OneToOne(mappedBy = "item", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private ConditionReportEntity conditionReport;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (availabilityStatus == null || availabilityStatus.isBlank()) {
            availabilityStatus = "AVAILABLE";
        }
        if (biddingEndsAt == null && Boolean.TRUE.equals(biddingEnabled)) {
            biddingEndsAt = createdAt.plusHours(72);
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public UserEntity getSeller() { return seller; }
    public void setSeller(UserEntity seller) { this.seller = seller; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getItemType() { return itemType; }
    public void setItemType(String itemType) { this.itemType = itemType; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Integer getSemester() { return semester; }
    public void setSemester(Integer semester) { this.semester = semester; }

    public Double getOriginalPrice() { return originalPrice; }
    public void setOriginalPrice(Double originalPrice) { this.originalPrice = originalPrice; }

    public Double getExpectedPrice() { return expectedPrice; }
    public void setExpectedPrice(Double expectedPrice) { this.expectedPrice = expectedPrice; }

    public Double getResalePrice() { return resalePrice; }
    public void setResalePrice(Double resalePrice) { this.resalePrice = resalePrice; }

    public Integer getSemestersUsed() { return semestersUsed; }
    public void setSemestersUsed(Integer semestersUsed) { this.semestersUsed = semestersUsed; }

    public ItemCondition getCondition() { return condition; }
    public void setCondition(ItemCondition condition) { this.condition = condition; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getAvailabilityStatus() { return availabilityStatus; }
    public void setAvailabilityStatus(String availabilityStatus) { this.availabilityStatus = availabilityStatus; }

    public Boolean getDonation() { return donation; }
    public void setDonation(Boolean donation) { this.donation = donation; }

    public Boolean getSemesterRescue() { return semesterRescue; }
    public void setSemesterRescue(Boolean semesterRescue) { this.semesterRescue = semesterRescue; }

    public Boolean getBiddingEnabled() { return biddingEnabled; }
    public void setBiddingEnabled(Boolean biddingEnabled) { this.biddingEnabled = biddingEnabled; }

    public LocalDateTime getBiddingEndsAt() { return biddingEndsAt; }
    public void setBiddingEndsAt(LocalDateTime biddingEndsAt) { this.biddingEndsAt = biddingEndsAt; }

    public Boolean getNegotiable() { return negotiable; }
    public void setNegotiable(Boolean negotiable) { this.negotiable = negotiable; }

    public Integer getShelfRow() { return shelfRow; }
    public void setShelfRow(Integer shelfRow) { this.shelfRow = shelfRow; }

    public Integer getShelfCol() { return shelfCol; }
    public void setShelfCol(Integer shelfCol) { this.shelfCol = shelfCol; }

    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public ConditionReportEntity getConditionReport() { return conditionReport; }
    public void setConditionReport(ConditionReportEntity conditionReport) {
        this.conditionReport = conditionReport;
        if (conditionReport != null) {
            conditionReport.setItem(this);
        }
    }

    public Integer getAdmissionBatch() { return admissionBatch; }
    public void setAdmissionBatch(Integer admissionBatch) { this.admissionBatch = admissionBatch; }

    public boolean isPubliclyShared() { return publiclyShared; }
    public void setPubliclyShared(boolean publiclyShared) { this.publiclyShared = publiclyShared; }
}
