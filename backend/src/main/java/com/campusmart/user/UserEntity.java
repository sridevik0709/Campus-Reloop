package com.campusmart.user;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * JPA Entity mapped to the 'users' table.
 * Password is always stored as a BCrypt hash in passwordHash (never plain text).
 */
@Entity
@Table(name = "users")
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String usn;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 80)
    private String department;

    @Column(nullable = false)
    private Integer semester;

    @Column(name = "admission_year")
    private Integer admissionYear;

    @Column(name = "college_name", length = 180)
    private String collegeName = "Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal";

    @Column(name = "allow_cross_department_feed", nullable = false)
    private boolean allowCrossDepartmentFeed = false;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(nullable = false, length = 32)
    private String role = "STUDENT";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (role == null || role.isBlank()) {
            role = "STUDENT";
        }
        if (collegeName == null || collegeName.isBlank()) {
            collegeName = "Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsn() { return usn; }
    public void setUsn(String usn) { this.usn = usn; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Integer getSemester() { return semester; }
    public void setSemester(Integer semester) { this.semester = semester; }

    public Integer getAdmissionYear() { return admissionYear; }
    public void setAdmissionYear(Integer admissionYear) { this.admissionYear = admissionYear; }

    public String getCollegeName() { return collegeName; }
    public void setCollegeName(String collegeName) { this.collegeName = collegeName; }

    public boolean isAllowCrossDepartmentFeed() { return allowCrossDepartmentFeed; }
    public void setAllowCrossDepartmentFeed(boolean allowCrossDepartmentFeed) { this.allowCrossDepartmentFeed = allowCrossDepartmentFeed; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
