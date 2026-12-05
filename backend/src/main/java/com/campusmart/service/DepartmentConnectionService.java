package com.campusmart.service;

import com.campusmart.department.DepartmentEntity;
import com.campusmart.item.ItemEntity;
import com.campusmart.repository.DepartmentRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.user.UserEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Organizes SMVITM Bantakal academic resources and marketplace listings into:
 * College -> Department -> Admission Batch -> Semester -> Subject -> Resources,
 * strictly enforcing department isolation and admin visibility rules.
 */
@Service
public class DepartmentConnectionService {

    private final DepartmentRepository departmentRepository;
    private final ItemRepository itemRepository;
    private final DepartmentService departmentService;
    private final MarketplaceService marketplaceService;

    public DepartmentConnectionService(
            DepartmentRepository departmentRepository,
            ItemRepository itemRepository,
            DepartmentService departmentService,
            MarketplaceService marketplaceService
    ) {
        this.departmentRepository = departmentRepository;
        this.itemRepository = itemRepository;
        this.departmentService = departmentService;
        this.marketplaceService = marketplaceService;
    }

    @Transactional(readOnly = true)
    public DepartmentHierarchyDTO buildDepartmentHierarchy(
            UserEntity viewer,
            String departmentFilter,
            Integer admissionBatchFilter,
            Integer semesterFilter,
            String subjectFilter,
            boolean seniorsOnly,
            Boolean includeCrossDepartmentOverride
    ) {
        String normalizedFilterDept = (departmentFilter != null && !departmentFilter.isBlank() && !"ALL".equalsIgnoreCase(departmentFilter))
                ? departmentService.normalizeDepartmentCode(departmentFilter)
                : null;

        boolean viewerCrossEnabled = viewer != null
                && departmentService.isCrossDepartmentFeedEnabledForStudent(viewer)
                && !Boolean.FALSE.equals(includeCrossDepartmentOverride);

        boolean adminAllowsCrossForViewer = viewer == null
                || departmentService.isDepartmentCrossBrowsePermitted(viewer.getDepartment());

        String viewerDeptCode = viewer != null
                ? departmentService.normalizeDepartmentCode(viewer.getDepartment())
                : null;

        List<DepartmentEntity> allDepartments = departmentRepository.findByActiveTrueOrderByNameAsc();

        // Filter visible items using the exact Phase 4 isolation & visibility rules
        List<ItemEntity> visibleItems = itemRepository.findAll().stream()
                .filter(item -> "AVAILABLE".equalsIgnoreCase(item.getAvailabilityStatus()))
                .filter(item -> marketplaceService.isItemVisibleToViewer(item, viewer, includeCrossDepartmentOverride))
                .filter(item -> {
                    String itemDept = departmentService.normalizeDepartmentCode(item.getDepartment());
                    if (normalizedFilterDept != null && !normalizedFilterDept.equalsIgnoreCase(itemDept)) {
                        return false;
                    }
                    Integer batch = effectiveBatch(item);
                    if (admissionBatchFilter != null && admissionBatchFilter > 0 && !admissionBatchFilter.equals(batch)) {
                        return false;
                    }
                    if (semesterFilter != null && semesterFilter > 0 && !semesterFilter.equals(item.getSemester())) {
                        return false;
                    }
                    if (subjectFilter != null && !subjectFilter.isBlank()
                            && !item.getSubject().toLowerCase().contains(subjectFilter.trim().toLowerCase())) {
                        return false;
                    }
                    if (seniorsOnly && viewer != null && viewer.getAdmissionYear() != null) {
                        return batch < viewer.getAdmissionYear();
                    }
                    return true;
                })
                .toList();

        // Group items by normalized department code
        Map<String, List<ItemEntity>> byDept = new LinkedHashMap<>();
        for (ItemEntity item : visibleItems) {
            String code = departmentService.normalizeDepartmentCode(item.getDepartment());
            byDept.computeIfAbsent(code, k -> new ArrayList<>()).add(item);
        }

        List<DepartmentNodeDTO> deptNodes = new ArrayList<>();
        for (DepartmentEntity dept : allDepartments) {
            boolean isViewerOwnDept = viewerDeptCode != null && viewerDeptCode.equalsIgnoreCase(dept.getCode());
            boolean isAdminViewer = viewer != null && "ADMIN".equalsIgnoreCase(viewer.getRole());

            if (normalizedFilterDept != null && !normalizedFilterDept.equalsIgnoreCase(dept.getCode())) {
                continue;
            }
            if (viewer != null && !isAdminViewer && !isViewerOwnDept) {
                if (!viewerCrossEnabled || !dept.isAllowCrossDepartmentBrowse()) {
                    continue;
                }
            }

            List<ItemEntity> deptItems = byDept.getOrDefault(dept.getCode(), List.of());
            // Keep own department node visible even if empty; hide other empty branches
            if (!isViewerOwnDept && !isAdminViewer && viewer != null && deptItems.isEmpty()) {
                continue;
            }

            deptNodes.add(buildDepartmentNode(dept, deptItems, viewer));
        }

        ConnectedStudentDTO connectedStudent = null;
        String scopeSummary;
        if (viewer != null) {
            Integer viewerBatch = viewer.getAdmissionYear() != null
                    ? viewer.getAdmissionYear()
                    : AuthService.inferAdmissionYearFromUsn(viewer.getUsn());
            connectedStudent = new ConnectedStudentDTO(
                    viewer.getId(),
                    viewer.getName(),
                    viewer.getUsn(),
                    viewerDeptCode,
                    departmentService.resolveDepartmentName(viewerDeptCode),
                    viewerBatch,
                    viewer.getSemester(),
                    viewer.isAllowCrossDepartmentFeed(),
                    adminAllowsCrossForViewer,
                    viewerCrossEnabled
            );
            scopeSummary = viewerCrossEnabled
                    ? "Connected to " + viewerDeptCode + " (Cross-department public sharing enabled)"
                    : "Connected exclusively to " + viewerDeptCode + " — unrelated departments hidden by default";
        } else {
            scopeSummary = "College-wide public overview (" + DepartmentService.COLLEGE_NAME + ")";
        }

        return new DepartmentHierarchyDTO(
                DepartmentService.COLLEGE_NAME,
                connectedStudent,
                scopeSummary,
                deptNodes
        );
    }

    private DepartmentNodeDTO buildDepartmentNode(DepartmentEntity dept, List<ItemEntity> items, UserEntity viewer) {
        Map<Integer, List<ItemEntity>> byBatch = new TreeMap<>(Comparator.reverseOrder());
        for (ItemEntity item : items) {
            byBatch.computeIfAbsent(effectiveBatch(item), k -> new ArrayList<>()).add(item);
        }

        List<BatchNodeDTO> batchNodes = new ArrayList<>();
        for (Map.Entry<Integer, List<ItemEntity>> batchEntry : byBatch.entrySet()) {
            Integer batchYear = batchEntry.getKey();
            List<ItemEntity> batchItems = batchEntry.getValue();

            Map<Integer, List<ItemEntity>> bySemester = new TreeMap<>();
            for (ItemEntity item : batchItems) {
                bySemester.computeIfAbsent(item.getSemester(), k -> new ArrayList<>()).add(item);
            }

            List<SemesterNodeDTO> semesterNodes = new ArrayList<>();
            for (Map.Entry<Integer, List<ItemEntity>> semEntry : bySemester.entrySet()) {
                Map<String, List<ItemEntity>> bySubject = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
                for (ItemEntity item : semEntry.getValue()) {
                    bySubject.computeIfAbsent(item.getSubject().trim(), k -> new ArrayList<>()).add(item);
                }

                List<SubjectNodeDTO> subjectNodes = new ArrayList<>();
                for (Map.Entry<String, List<ItemEntity>> subjEntry : bySubject.entrySet()) {
                    List<MarketplaceService.ItemSummaryDTO> dtos = subjEntry.getValue().stream()
                            .map(marketplaceService::toItemSummary)
                            .toList();
                    subjectNodes.add(new SubjectNodeDTO(subjEntry.getKey(), dtos.size(), dtos));
                }

                semesterNodes.add(new SemesterNodeDTO(
                        semEntry.getKey(),
                        semEntry.getValue().size(),
                        subjectNodes
                ));
            }

            boolean isSeniorBatch = viewer != null
                    && viewer.getAdmissionYear() != null
                    && batchYear < viewer.getAdmissionYear();

            batchNodes.add(new BatchNodeDTO(
                    batchYear,
                    batchYear + " Batch",
                    isSeniorBatch,
                    batchItems.size(),
                    semesterNodes
            ));
        }

        return new DepartmentNodeDTO(
                dept.getCode(),
                dept.getName(),
                dept.isActive(),
                dept.isPublicSharingDefault(),
                dept.isAllowCrossDepartmentBrowse(),
                dept.isRestrictFeedToOwnDepartmentByDefault(),
                items.size(),
                batchNodes
        );
    }

    private Integer effectiveBatch(ItemEntity item) {
        if (item.getAdmissionBatch() != null) {
            return item.getAdmissionBatch();
        }
        if (item.getSeller() != null && item.getSeller().getAdmissionYear() != null) {
            return item.getSeller().getAdmissionYear();
        }
        return item.getSeller() != null
                ? AuthService.inferAdmissionYearFromUsn(item.getSeller().getUsn())
                : 2025;
    }

    public record ConnectedStudentDTO(
            Long id,
            String name,
            String usn,
            String department,
            String departmentName,
            Integer admissionYear,
            Integer semester,
            boolean optedInCrossDepartmentFeed,
            boolean adminAllowsCrossDepartmentBrowse,
            boolean effectiveCrossDepartmentFeed
    ) {}

    public record SubjectNodeDTO(
            String subject,
            int resourceCount,
            List<MarketplaceService.ItemSummaryDTO> resources
    ) {}

    public record SemesterNodeDTO(
            Integer semester,
            int resourceCount,
            List<SubjectNodeDTO> subjects
    ) {}

    public record BatchNodeDTO(
            Integer admissionBatch,
            String label,
            boolean seniorBatch,
            int resourceCount,
            List<SemesterNodeDTO> semesters
    ) {}

    public record DepartmentNodeDTO(
            String code,
            String name,
            boolean active,
            boolean publicSharingDefault,
            boolean allowCrossDepartmentBrowse,
            boolean restrictFeedToOwnDepartmentByDefault,
            int totalResources,
            List<BatchNodeDTO> batches
    ) {}

    public record DepartmentHierarchyDTO(
            String collegeName,
            ConnectedStudentDTO connectedStudent,
            String scopeSummary,
            List<DepartmentNodeDTO> departments
    ) {}
}
