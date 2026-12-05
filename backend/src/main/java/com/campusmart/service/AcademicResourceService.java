package com.campusmart.service;

import com.campusmart.department.DepartmentEntity;
import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.repository.AcademicResourceRepository;
import com.campusmart.repository.DepartmentRepository;
import com.campusmart.repository.ResourceBookmarkRepository;
import com.campusmart.repository.ResourceReportRepository;
import com.campusmart.repository.UserRepository;
import com.campusmart.resource.AcademicResourceEntity;
import com.campusmart.resource.ResourceBookmarkEntity;
import com.campusmart.resource.ResourceCategory;
import com.campusmart.resource.ResourceReportEntity;
import com.campusmart.user.UserEntity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;

/**
 * Manages the Academic Resource Library and 5-Year Senior Resource Archive.
 * Files reside safely on disk via FileStorageService while metadata, bookmarks, and reports persist in MySQL.
 */
@Service
public class AcademicResourceService {

    private static final int BASE_ARCHIVE_START_YEAR = 2021;

    private final AcademicResourceRepository academicResourceRepository;
    private final ResourceBookmarkRepository bookmarkRepository;
    private final ResourceReportRepository reportRepository;
    private final DepartmentRepository departmentRepository;
    private final DepartmentService departmentService;
    private final FileStorageService fileStorageService;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public AcademicResourceService(
            AcademicResourceRepository academicResourceRepository,
            ResourceBookmarkRepository bookmarkRepository,
            ResourceReportRepository reportRepository,
            DepartmentRepository departmentRepository,
            DepartmentService departmentService,
            FileStorageService fileStorageService,
            UserRepository userRepository,
            NotificationService notificationService
    ) {
        this.academicResourceRepository = academicResourceRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.reportRepository = reportRepository;
        this.departmentRepository = departmentRepository;
        this.departmentService = departmentService;
        this.fileStorageService = fileStorageService;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public AcademicResourceDTO uploadResource(
            UserEntity uploader,
            String title,
            String description,
            String departmentInput,
            Integer semester,
            String subject,
            String subjectCode,
            Integer academicBatch,
            String resourceTypeInput,
            Boolean publiclyShared,
            Boolean authorizationConfirmed,
            MultipartFile file
    ) {
        if (!Boolean.TRUE.equals(authorizationConfirmed)) {
            throw new IllegalArgumentException(
                    "Please confirm that you are authorized to share this academic or lecturer-provided material for study use."
            );
        }
        if (title == null || title.trim().length() < 3) {
            throw new IllegalArgumentException("Resource title must be at least 3 characters.");
        }
        if (subject == null || subject.trim().isEmpty()) {
            throw new IllegalArgumentException("Subject name is required.");
        }
        if (subjectCode == null || subjectCode.trim().isEmpty()) {
            throw new IllegalArgumentException("Subject code is required.");
        }
        if (semester == null || semester < 1 || semester > 8) {
            throw new IllegalArgumentException("Semester must be between 1 and 8.");
        }
        int currentYear = Year.now().getValue();
        int batchYear = academicBatch != null
                ? academicBatch
                : (uploader.getAdmissionYear() != null ? uploader.getAdmissionYear() : currentYear);
        if (batchYear < 2015 || batchYear > currentYear + 5) {
            throw new IllegalArgumentException("Academic year / batch must be between 2015 and " + (currentYear + 5) + ".");
        }

        DepartmentEntity dept = departmentService.requireActiveDepartment(departmentInput);
        ResourceCategory category = ResourceCategory.fromValue(resourceTypeInput);
        FileStorageService.StoredFileResult stored = fileStorageService.storeFile(
                file, "academic-resources", FileStorageService.ACADEMIC_ALLOWED_EXTENSIONS
        );

        AcademicResourceEntity entity = new AcademicResourceEntity();
        entity.setUploader(uploader);
        entity.setTitle(title.trim());
        entity.setDescription(description != null ? description.trim() : "");
        entity.setDepartment(dept.getCode());
        entity.setSemester(semester);
        entity.setSubject(subject.trim());
        entity.setSubjectCode(subjectCode.trim().toUpperCase());
        entity.setAcademicBatch(batchYear);
        entity.setResourceType(category);
        entity.setOriginalFileName(stored.originalFileName());
        entity.setStoredFilePath(stored.storedFilePath());
        entity.setFileExtension(stored.fileExtension());
        entity.setContentType(stored.contentType());
        entity.setFileSizeBytes(stored.fileSizeBytes());
        entity.setPubliclyShared(publiclyShared != null ? publiclyShared : dept.isPublicSharingDefault());
        entity.setAuthorizationConfirmed(true);
        entity.setDownloadCount(0);

        AcademicResourceEntity saved = academicResourceRepository.save(entity);
        for (UserEntity peer : userRepository.findByDepartmentIgnoreCase(dept.getCode())) {
            if (!peer.getId().equals(uploader.getId())) {
                notificationService.notify(
                        peer,
                        "RESOURCE_UPLOAD",
                        "New " + dept.getCode() + " Study Material Uploaded",
                        uploader.getName() + " shared \"" + saved.getTitle() + "\" (" + saved.getSubjectCode() + ", Sem " + saved.getSemester() + ").",
                        "/academic-resources"
                );
            }
        }
        return toDto(saved, Set.of());
    }

    @Transactional(readOnly = true)
    public List<AcademicResourceDTO> listResources(
            UserEntity viewer,
            String search,
            String departmentFilter,
            Integer academicBatch,
            Integer semester,
            String subject,
            String resourceType,
            boolean bookmarkedOnly,
            String sort,
            Boolean includeCrossDepartment
    ) {
        Set<Long> bookmarkedIds = loadBookmarkedIds(viewer);
        String normalizedDeptFilter = (departmentFilter != null && !departmentFilter.isBlank() && !"ALL".equalsIgnoreCase(departmentFilter))
                ? departmentService.normalizeDepartmentCode(departmentFilter)
                : null;

        ResourceCategory categoryFilter = (resourceType != null && !resourceType.isBlank() && !"ALL".equalsIgnoreCase(resourceType))
                ? ResourceCategory.fromValue(resourceType)
                : null;

        Comparator<AcademicResourceEntity> comparator = resolveComparator(sort);

        return academicResourceRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(res -> isResourceVisibleToViewer(res, viewer, includeCrossDepartment))
                .filter(res -> {
                    if (normalizedDeptFilter != null && !normalizedDeptFilter.equalsIgnoreCase(res.getDepartment())) {
                        return false;
                    }
                    if (academicBatch != null && academicBatch > 0 && !academicBatch.equals(res.getAcademicBatch())) {
                        return false;
                    }
                    if (semester != null && semester > 0 && !semester.equals(res.getSemester())) {
                        return false;
                    }
                    if (categoryFilter != null && categoryFilter != res.getResourceType()) {
                        return false;
                    }
                    if (subject != null && !subject.isBlank()) {
                        String sq = subject.trim().toLowerCase();
                        if (!res.getSubject().toLowerCase().contains(sq)
                                && !res.getSubjectCode().toLowerCase().contains(sq)) {
                            return false;
                        }
                    }
                    if (search != null && !search.isBlank()) {
                        String q = search.trim().toLowerCase();
                        boolean matched = res.getTitle().toLowerCase().contains(q)
                                || res.getSubject().toLowerCase().contains(q)
                                || res.getSubjectCode().toLowerCase().contains(q)
                                || res.getDepartment().toLowerCase().contains(q)
                                || (res.getDescription() != null && res.getDescription().toLowerCase().contains(q))
                                || res.getUploader().getName().toLowerCase().contains(q);
                        if (!matched) {
                            return false;
                        }
                    }
                    if (bookmarkedOnly && !bookmarkedIds.contains(res.getId())) {
                        return false;
                    }
                    return true;
                })
                .sorted(comparator)
                .map(res -> toDto(res, bookmarkedIds))
                .toList();
    }

    @Transactional(readOnly = true)
    public AcademicResourceDTO getResourceDetail(UserEntity viewer, Long resourceId) {
        AcademicResourceEntity entity = findAccessibleResource(viewer, resourceId);
        Set<Long> bookmarkedIds = loadBookmarkedIds(viewer);
        return toDto(entity, bookmarkedIds);
    }

    /**
     * Five-Year Senior Resource Archive organized strictly by:
     * Department -> Admission Year (Batch) -> Semester -> Subject -> Resources.
     * Displays only actual uploaded resources; empty batches return an explicit notice.
     */
    @Transactional(readOnly = true)
    public SeniorArchiveResponse buildSeniorArchive(
            UserEntity viewer,
            String departmentFilter,
            Integer semesterFilter,
            String subjectFilter,
            Boolean includeCrossDepartment
    ) {
        Set<Long> bookmarkedIds = loadBookmarkedIds(viewer);
        String normalizedFilterDept = (departmentFilter != null && !departmentFilter.isBlank() && !"ALL".equalsIgnoreCase(departmentFilter))
                ? departmentService.normalizeDepartmentCode(departmentFilter)
                : null;

        String viewerDeptCode = viewer != null
                ? departmentService.normalizeDepartmentCode(viewer.getDepartment())
                : null;
        boolean viewerCrossEnabled = viewer != null
                && departmentService.isCrossDepartmentFeedEnabledForStudent(viewer)
                && !Boolean.FALSE.equals(includeCrossDepartment);
        boolean isAdminViewer = viewer != null && "ADMIN".equalsIgnoreCase(viewer.getRole());

        List<AcademicResourceEntity> visibleResources = academicResourceRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(res -> isResourceVisibleToViewer(res, viewer, includeCrossDepartment))
                .filter(res -> normalizedFilterDept == null || normalizedFilterDept.equalsIgnoreCase(res.getDepartment()))
                .filter(res -> semesterFilter == null || semesterFilter <= 0 || semesterFilter.equals(res.getSemester()))
                .filter(res -> {
                    if (subjectFilter == null || subjectFilter.isBlank()) {
                        return true;
                    }
                    String q = subjectFilter.trim().toLowerCase();
                    return res.getSubject().toLowerCase().contains(q)
                            || res.getSubjectCode().toLowerCase().contains(q);
                })
                .toList();

        // Compute dynamic batch window: 2021 through max(2025, currentYear, any future uploaded batch)
        int maxBatchYear = Math.max(2025, Year.now().getValue());
        int minBatchYear = BASE_ARCHIVE_START_YEAR;
        for (AcademicResourceEntity r : visibleResources) {
            maxBatchYear = Math.max(maxBatchYear, r.getAcademicBatch());
            minBatchYear = Math.min(minBatchYear, r.getAcademicBatch());
        }

        List<Integer> archiveYears = new ArrayList<>();
        for (int yr = maxBatchYear; yr >= minBatchYear; yr--) {
            archiveYears.add(yr);
        }

        Map<String, List<AcademicResourceEntity>> byDept = new LinkedHashMap<>();
        for (AcademicResourceEntity r : visibleResources) {
            byDept.computeIfAbsent(r.getDepartment(), k -> new ArrayList<>()).add(r);
        }

        List<DepartmentEntity> activeDepartments = departmentRepository.findByActiveTrueOrderByNameAsc();
        List<ArchiveDepartmentDTO> deptTrees = new ArrayList<>();

        for (DepartmentEntity dept : activeDepartments) {
            if (normalizedFilterDept != null && !normalizedFilterDept.equalsIgnoreCase(dept.getCode())) {
                continue;
            }
            boolean isViewerOwnDept = viewerDeptCode != null && viewerDeptCode.equalsIgnoreCase(dept.getCode());
            if (viewer != null && !isAdminViewer && !isViewerOwnDept) {
                if (!viewerCrossEnabled || !dept.isAllowCrossDepartmentBrowse()) {
                    continue;
                }
            }
            if (viewer == null && byDept.getOrDefault(dept.getCode(), List.of()).isEmpty()
                    && normalizedFilterDept == null) {
                // Guests see departments with uploaded public materials unless filtering explicitly
                if (!dept.isAllowCrossDepartmentBrowse()) continue;
            }

            List<AcademicResourceEntity> deptResources = byDept.getOrDefault(dept.getCode(), List.of());
            Map<Integer, List<AcademicResourceEntity>> byBatch = new HashMap<>();
            for (AcademicResourceEntity r : deptResources) {
                byBatch.computeIfAbsent(r.getAcademicBatch(), k -> new ArrayList<>()).add(r);
            }

            List<ArchiveBatchDTO> batchDtos = new ArrayList<>();
            for (Integer batchYear : archiveYears) {
                List<AcademicResourceEntity> batchResources = byBatch.getOrDefault(batchYear, List.of());
                if (batchResources.isEmpty()) {
                    batchDtos.add(new ArchiveBatchDTO(
                            batchYear,
                            batchYear + " Batch",
                            0,
                            "No resources have been uploaded for this batch yet.",
                            List.of()
                    ));
                    continue;
                }

                Map<Integer, List<AcademicResourceEntity>> bySem = new TreeMap<>();
                for (AcademicResourceEntity r : batchResources) {
                    bySem.computeIfAbsent(r.getSemester(), k -> new ArrayList<>()).add(r);
                }

                List<ArchiveSemesterDTO> semDtos = new ArrayList<>();
                for (Map.Entry<Integer, List<AcademicResourceEntity>> semEntry : bySem.entrySet()) {
                    Map<String, List<AcademicResourceEntity>> bySubj = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
                    for (AcademicResourceEntity r : semEntry.getValue()) {
                        String subjectKey = r.getSubject() + " (" + r.getSubjectCode() + ")";
                        bySubj.computeIfAbsent(subjectKey, k -> new ArrayList<>()).add(r);
                    }

                    List<ArchiveSubjectDTO> subjDtos = new ArrayList<>();
                    for (Map.Entry<String, List<AcademicResourceEntity>> subjEntry : bySubj.entrySet()) {
                        List<AcademicResourceDTO> items = subjEntry.getValue().stream()
                                .map(r -> toDto(r, bookmarkedIds))
                                .toList();
                        subjDtos.add(new ArchiveSubjectDTO(subjEntry.getKey(), items.size(), items));
                    }

                    semDtos.add(new ArchiveSemesterDTO(semEntry.getKey(), semEntry.getValue().size(), subjDtos));
                }

                batchDtos.add(new ArchiveBatchDTO(
                        batchYear,
                        batchYear + " Batch",
                        batchResources.size(),
                        null,
                        semDtos
                ));
            }

            deptTrees.add(new ArchiveDepartmentDTO(
                    dept.getCode(),
                    dept.getName(),
                    deptResources.size(),
                    batchDtos
            ));
        }

        return new SeniorArchiveResponse(
                DepartmentService.COLLEGE_NAME,
                archiveYears,
                deptTrees
        );
    }

    @Transactional
    public FileDownloadPayload loadResourceFile(UserEntity viewer, Long resourceId, boolean incrementDownloadCount) {
        AcademicResourceEntity entity = findAccessibleResource(viewer, resourceId);
        Resource diskResource = fileStorageService.loadAsResource(entity.getStoredFilePath());
        if (incrementDownloadCount) {
            entity.setDownloadCount((entity.getDownloadCount() != null ? entity.getDownloadCount() : 0) + 1);
            academicResourceRepository.save(entity);
        }
        return new FileDownloadPayload(
                diskResource,
                entity.getOriginalFileName(),
                entity.getContentType()
        );
    }

    @Transactional
    public BookmarkToggleResponse toggleBookmark(UserEntity viewer, Long resourceId) {
        AcademicResourceEntity entity = findAccessibleResource(viewer, resourceId);
        Optional<ResourceBookmarkEntity> existing = bookmarkRepository.findByUserIdAndResourceId(viewer.getId(), resourceId);
        boolean bookmarked;
        if (existing.isPresent()) {
            bookmarkRepository.delete(existing.get());
            bookmarked = false;
        } else {
            ResourceBookmarkEntity bm = new ResourceBookmarkEntity();
            bm.setUser(viewer);
            bm.setResource(entity);
            bookmarkRepository.save(bm);
            bookmarked = true;
        }
        long total = bookmarkRepository.countByResourceId(resourceId);
        return new BookmarkToggleResponse(resourceId, bookmarked, total);
    }

    @Transactional
    public ResourceReportDTO reportResource(UserEntity reporter, Long resourceId, ReportResourceRequest req) {
        AcademicResourceEntity entity = findAccessibleResource(reporter, resourceId);
        if (reportRepository.existsByReporterIdAndResourceIdAndStatus(reporter.getId(), resourceId, "OPEN")) {
            throw new IllegalArgumentException("You already have an open report pending review for this resource.");
        }
        ResourceReportEntity report = new ResourceReportEntity();
        report.setReporter(reporter);
        report.setResource(entity);
        report.setReason(req.reason().trim());
        report.setDetails(req.details() != null ? req.details().trim() : "");
        report.setStatus("OPEN");
        ResourceReportEntity saved = reportRepository.save(report);
        return toReportDto(saved);
    }

    @Transactional(readOnly = true)
    public List<ResourceReportDTO> listReports(UserEntity actor) {
        departmentService.requireAdmin(actor);
        return reportRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toReportDto)
                .toList();
    }

    @Transactional
    public ResourceReportDTO updateReportStatus(UserEntity actor, Long reportId, String status) {
        departmentService.requireAdmin(actor);
        ResourceReportEntity report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found: " + reportId));
        String nextStatus = status != null ? status.trim().toUpperCase() : "REVIEWED";
        if (!Set.of("OPEN", "REVIEWED", "RESOLVED").contains(nextStatus)) {
            throw new IllegalArgumentException("Report status must be OPEN, REVIEWED, or RESOLVED.");
        }
        report.setStatus(nextStatus);
        return toReportDto(reportRepository.save(report));
    }

    @Transactional
    public void deleteResource(UserEntity actor, Long resourceId) {
        AcademicResourceEntity entity = academicResourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Academic resource not found: " + resourceId));
        boolean isOwner = entity.getUploader().getId().equals(actor.getId());
        boolean isAdmin = "ADMIN".equalsIgnoreCase(actor.getRole());
        if (!isOwner && !isAdmin) {
            throw new UnauthorizedActionException("Only the uploader or college administrator can delete this resource.");
        }
        String storedPath = entity.getStoredFilePath();
        bookmarkRepository.deleteByResourceId(resourceId);
        reportRepository.deleteByResourceId(resourceId);
        academicResourceRepository.delete(entity);
        fileStorageService.deleteIfExists(storedPath);
    }

    private AcademicResourceEntity findAccessibleResource(UserEntity viewer, Long resourceId) {
        AcademicResourceEntity entity = academicResourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Academic resource not found: " + resourceId));
        if (!isResourceVisibleToViewer(entity, viewer, null)) {
            throw new UnauthorizedActionException(
                    "Access restricted: this resource belongs to " + entity.getDepartment() + " department."
            );
        }
        return entity;
    }

    public boolean isResourceVisibleToViewer(
            AcademicResourceEntity resource,
            UserEntity viewer,
            Boolean includeCrossDepartmentOverride
    ) {
        return departmentService.canViewerAccessScopedContent(
                viewer,
                resource.getUploader().getId(),
                resource.getDepartment(),
                resource.isPubliclyShared(),
                includeCrossDepartmentOverride
        );
    }

    private Set<Long> loadBookmarkedIds(UserEntity viewer) {
        if (viewer == null) {
            return Set.of();
        }
        List<ResourceBookmarkEntity> list = bookmarkRepository.findByUserIdOrderByCreatedAtDesc(viewer.getId());
        Set<Long> ids = new HashSet<>();
        for (ResourceBookmarkEntity bm : list) {
            ids.add(bm.getResource().getId());
        }
        return ids;
    }

    private Comparator<AcademicResourceEntity> resolveComparator(String sort) {
        if ("downloads".equalsIgnoreCase(sort)) {
            return Comparator.comparing(AcademicResourceEntity::getDownloadCount, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(AcademicResourceEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
        }
        if ("title_asc".equalsIgnoreCase(sort)) {
            return Comparator.comparing(AcademicResourceEntity::getTitle, String.CASE_INSENSITIVE_ORDER);
        }
        return Comparator.comparing(AcademicResourceEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
    }

    private AcademicResourceDTO toDto(AcademicResourceEntity r, Set<Long> bookmarkedIds) {
        long openReports = reportRepository.countByResourceIdAndStatus(r.getId(), "OPEN");
        long bookmarkCount = bookmarkRepository.countByResourceId(r.getId());
        boolean previewable = Set.of("pdf", "png", "jpg", "jpeg", "webp", "gif")
                .contains(r.getFileExtension().toLowerCase(Locale.ROOT));

        return new AcademicResourceDTO(
                r.getId(),
                r.getTitle(),
                r.getDescription(),
                r.getDepartment(),
                departmentService.resolveDepartmentName(r.getDepartment()),
                r.getSemester(),
                r.getSubject(),
                r.getSubjectCode(),
                r.getAcademicBatch(),
                r.getResourceType().name(),
                r.getResourceType().getDisplayLabel(),
                r.getOriginalFileName(),
                r.getFileExtension(),
                r.getContentType(),
                r.getFileSizeBytes(),
                previewable,
                r.isPubliclyShared(),
                r.getDownloadCount() != null ? r.getDownloadCount() : 0,
                bookmarkCount,
                bookmarkedIds.contains(r.getId()),
                openReports,
                r.getCreatedAt(),
                new UploaderDTO(
                        r.getUploader().getId(),
                        r.getUploader().getName(),
                        r.getUploader().getUsn(),
                        departmentService.normalizeDepartmentCode(r.getUploader().getDepartment()),
                        r.getUploader().getAdmissionYear(),
                        r.getUploader().getSemester()
                )
        );
    }

    private ResourceReportDTO toReportDto(ResourceReportEntity rep) {
        return new ResourceReportDTO(
                rep.getId(),
                rep.getResource().getId(),
                rep.getResource().getTitle(),
                rep.getResource().getDepartment(),
                rep.getReporter().getName(),
                rep.getReporter().getUsn(),
                rep.getReason(),
                rep.getDetails(),
                rep.getStatus(),
                rep.getCreatedAt()
        );
    }

    public record UploaderDTO(
            Long id,
            String name,
            String usn,
            String department,
            Integer admissionYear,
            Integer semester
    ) {}

    public record AcademicResourceDTO(
            Long id,
            String title,
            String description,
            String department,
            String departmentName,
            Integer semester,
            String subject,
            String subjectCode,
            Integer academicBatch,
            String resourceType,
            String resourceTypeLabel,
            String originalFileName,
            String fileExtension,
            String contentType,
            Long fileSizeBytes,
            boolean previewSupported,
            boolean publiclyShared,
            int downloadCount,
            long bookmarkCount,
            boolean bookmarkedByMe,
            long openReportCount,
            LocalDateTime uploadedAt,
            UploaderDTO uploader
    ) {}

    public record ArchiveSubjectDTO(String subjectLabel, int resourceCount, List<AcademicResourceDTO> resources) {}
    public record ArchiveSemesterDTO(Integer semester, int resourceCount, List<ArchiveSubjectDTO> subjects) {}
    public record ArchiveBatchDTO(
            Integer academicBatch,
            String label,
            int resourceCount,
            String emptyMessage,
            List<ArchiveSemesterDTO> semesters
    ) {}
    public record ArchiveDepartmentDTO(String code, String name, int totalResources, List<ArchiveBatchDTO> batches) {}
    public record SeniorArchiveResponse(String collegeName, List<Integer> batchYears, List<ArchiveDepartmentDTO> departments) {}

    public record FileDownloadPayload(Resource resource, String originalFileName, String contentType) {}
    public record BookmarkToggleResponse(Long resourceId, boolean bookmarked, long totalBookmarks) {}
    public record ReportResourceRequest(
            @NotBlank(message = "Reason is required") @Size(min = 3, max = 120) String reason,
            @Size(max = 500) String details
    ) {}
    public record ResourceReportDTO(
            Long id,
            Long resourceId,
            String resourceTitle,
            String department,
            String reporterName,
            String reporterUsn,
            String reason,
            String details,
            String status,
            LocalDateTime createdAt
    ) {}
    public record UpdateReportStatusRequest(@NotBlank String status) {}
}
