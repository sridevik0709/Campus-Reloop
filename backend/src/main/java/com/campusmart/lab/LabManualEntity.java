package com.campusmart.lab;

import com.campusmart.user.UserEntity;
import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Practical lab manual and experiment-by-experiment resource entity.
 * Attached PDF/Document files are stored safely on disk via FileStorageService.
 */
@Entity
@Table(name = "lab_manuals")
public class LabManualEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "uploader_id", nullable = false)
    private UserEntity uploader;

    @Column(nullable = false, length = 80)
    private String department;

    @Column(nullable = false)
    private Integer semester;

    @Column(name = "lab_name", nullable = false, length = 160)
    private String labName;

    @Column(name = "subject_code", nullable = false, length = 32)
    private String subjectCode;

    @Column(name = "experiment_number", nullable = false)
    private Integer experimentNumber;

    @Column(name = "experiment_title", nullable = false, length = 200)
    private String experimentTitle;

    @Column(name = "manual_type", nullable = false, length = 60)
    private String manualType = "Lab Manual & Experiment";

    @Column(nullable = false, columnDefinition = "TEXT")
    private String aim;

    @Column(name = "required_tools", nullable = false, columnDefinition = "TEXT")
    private String requiredTools;

    @Column(name = "algorithm_procedure", nullable = false, columnDefinition = "TEXT")
    private String algorithmProcedure;

    @Column(name = "program_code", columnDefinition = "TEXT")
    private String programCode;

    @Column(name = "expected_output", columnDefinition = "TEXT")
    private String expectedOutput;

    @Column(columnDefinition = "TEXT")
    private String explanation;

    @Column(name = "important_observations", columnDefinition = "TEXT")
    private String importantObservations;

    @Column(name = "viva_questions", columnDefinition = "TEXT")
    private String vivaQuestions;

    // Optional uploaded PDF / Lab Record / Document metadata (stored on disk)
    @Column(name = "original_file_name", length = 255)
    private String originalFileName;

    @Column(name = "stored_file_path", length = 500)
    private String storedFilePath;

    @Column(name = "file_extension", length = 16)
    private String fileExtension;

    @Column(name = "content_type", length = 120)
    private String contentType;

    @Column(name = "file_size_bytes")
    private Long fileSizeBytes;

    @Column(name = "publicly_shared", nullable = false)
    private boolean publiclyShared = false;

    @Column(name = "download_count", nullable = false)
    private Integer downloadCount = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (downloadCount == null) {
            downloadCount = 0;
        }
        if (manualType == null || manualType.isBlank()) {
            manualType = "Lab Manual & Experiment";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public UserEntity getUploader() { return uploader; }
    public void setUploader(UserEntity uploader) { this.uploader = uploader; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Integer getSemester() { return semester; }
    public void setSemester(Integer semester) { this.semester = semester; }

    public String getLabName() { return labName; }
    public void setLabName(String labName) { this.labName = labName; }

    public String getSubjectCode() { return subjectCode; }
    public void setSubjectCode(String subjectCode) { this.subjectCode = subjectCode; }

    public Integer getExperimentNumber() { return experimentNumber; }
    public void setExperimentNumber(Integer experimentNumber) { this.experimentNumber = experimentNumber; }

    public String getExperimentTitle() { return experimentTitle; }
    public void setExperimentTitle(String experimentTitle) { this.experimentTitle = experimentTitle; }

    public String getManualType() { return manualType; }
    public void setManualType(String manualType) { this.manualType = manualType; }

    public String getAim() { return aim; }
    public void setAim(String aim) { this.aim = aim; }

    public String getRequiredTools() { return requiredTools; }
    public void setRequiredTools(String requiredTools) { this.requiredTools = requiredTools; }

    public String getAlgorithmProcedure() { return algorithmProcedure; }
    public void setAlgorithmProcedure(String algorithmProcedure) { this.algorithmProcedure = algorithmProcedure; }

    public String getProgramCode() { return programCode; }
    public void setProgramCode(String programCode) { this.programCode = programCode; }

    public String getExpectedOutput() { return expectedOutput; }
    public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }

    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }

    public String getImportantObservations() { return importantObservations; }
    public void setImportantObservations(String importantObservations) { this.importantObservations = importantObservations; }

    public String getVivaQuestions() { return vivaQuestions; }
    public void setVivaQuestions(String vivaQuestions) { this.vivaQuestions = vivaQuestions; }

    public String getOriginalFileName() { return originalFileName; }
    public void setOriginalFileName(String originalFileName) { this.originalFileName = originalFileName; }

    public String getStoredFilePath() { return storedFilePath; }
    public void setStoredFilePath(String storedFilePath) { this.storedFilePath = storedFilePath; }

    public String getFileExtension() { return fileExtension; }
    public void setFileExtension(String fileExtension) { this.fileExtension = fileExtension; }

    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }

    public Long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(Long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }

    public boolean isPubliclyShared() { return publiclyShared; }
    public void setPubliclyShared(boolean publiclyShared) { this.publiclyShared = publiclyShared; }

    public Integer getDownloadCount() { return downloadCount; }
    public void setDownloadCount(Integer downloadCount) { this.downloadCount = downloadCount; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
