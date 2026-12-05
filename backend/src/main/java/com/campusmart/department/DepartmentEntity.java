package com.campusmart.department;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Configurable academic department offered at Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal.
 * Managed dynamically by college administrators rather than hardcoded permanently.
 */
@Entity
@Table(name = "departments")
public class DepartmentEntity {

    public static final String DEFAULT_COLLEGE_NAME =
            "Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 24)
    private String code;

    @Column(nullable = false, length = 140)
    private String name;

    @Column(name = "college_name", nullable = false, length = 180)
    private String collegeName = DEFAULT_COLLEGE_NAME;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "public_sharing_default", nullable = false)
    private boolean publicSharingDefault = false;

    @Column(name = "allow_cross_department_browse", nullable = false)
    private boolean allowCrossDepartmentBrowse = true;

    @Column(name = "restrict_feed_to_own_dept_default", nullable = false)
    private boolean restrictFeedToOwnDepartmentByDefault = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (collegeName == null || collegeName.isBlank()) {
            collegeName = DEFAULT_COLLEGE_NAME;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCollegeName() { return collegeName; }
    public void setCollegeName(String collegeName) { this.collegeName = collegeName; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public boolean isPublicSharingDefault() { return publicSharingDefault; }
    public void setPublicSharingDefault(boolean publicSharingDefault) { this.publicSharingDefault = publicSharingDefault; }

    public boolean isAllowCrossDepartmentBrowse() { return allowCrossDepartmentBrowse; }
    public void setAllowCrossDepartmentBrowse(boolean allowCrossDepartmentBrowse) { this.allowCrossDepartmentBrowse = allowCrossDepartmentBrowse; }

    public boolean isRestrictFeedToOwnDepartmentByDefault() { return restrictFeedToOwnDepartmentByDefault; }
    public void setRestrictFeedToOwnDepartmentByDefault(boolean restrictFeedToOwnDepartmentByDefault) {
        this.restrictFeedToOwnDepartmentByDefault = restrictFeedToOwnDepartmentByDefault;
    }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
