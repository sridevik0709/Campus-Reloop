package com.campusmart.service;

import com.campusmart.department.DepartmentEntity;
import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.repository.AcademicResourceRepository;
import com.campusmart.repository.DepartmentRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.repository.LabManualRepository;
import com.campusmart.repository.UserRepository;
import com.campusmart.user.UserEntity;
import jakarta.annotation.PostConstruct;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

/**
 * Manages configurable college departments for Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal.
 */
@Service
public class DepartmentService {

    public static final String COLLEGE_NAME = DepartmentEntity.DEFAULT_COLLEGE_NAME;

    private static final Map<String, String> CODE_ALIASES = Map.ofEntries(
            Map.entry("AI&DS", "AIDS"),
            Map.entry("AI & DS", "AIDS"),
            Map.entry("ARTIFICIAL INTELLIGENCE AND DATA SCIENCE", "AIDS"),
            Map.entry("COMPUTER SCIENCE AND ENGINEERING", "CSE"),
            Map.entry("INFORMATION SCIENCE AND ENGINEERING", "ISE"),
            Map.entry("ELECTRONICS AND COMMUNICATION ENGINEERING", "ECE"),
            Map.entry("ELECTRICAL AND ELECTRONICS ENGINEERING", "EEE"),
            Map.entry("MECH", "ME"),
            Map.entry("MECHANICAL", "ME"),
            Map.entry("MECHANICAL ENGINEERING", "ME"),
            Map.entry("CIVIL", "CE"),
            Map.entry("CIVIL ENGINEERING", "CE")
    );

    private static final List<DefaultDepartmentSeed> INITIAL_DEPARTMENTS = List.of(
            new DefaultDepartmentSeed("AIDS", "Artificial Intelligence and Data Science"),
            new DefaultDepartmentSeed("CSE", "Computer Science and Engineering"),
            new DefaultDepartmentSeed("ISE", "Information Science and Engineering"),
            new DefaultDepartmentSeed("ECE", "Electronics and Communication Engineering"),
            new DefaultDepartmentSeed("EEE", "Electrical and Electronics Engineering"),
            new DefaultDepartmentSeed("ME", "Mechanical Engineering"),
            new DefaultDepartmentSeed("CE", "Civil Engineering")
    );

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final ItemRepository itemRepository;
    private final AcademicResourceRepository academicResourceRepository;
    private final LabManualRepository labManualRepository;

    public DepartmentService(
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            ItemRepository itemRepository,
            AcademicResourceRepository academicResourceRepository,
            LabManualRepository labManualRepository
    ) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.itemRepository = itemRepository;
        this.academicResourceRepository = academicResourceRepository;
        this.labManualRepository = labManualRepository;
    }

    @PostConstruct
    @Transactional
    public void ensureDefaultDepartments() {
        if (departmentRepository.count() > 0) {
            return;
        }
        for (DefaultDepartmentSeed seed : INITIAL_DEPARTMENTS) {
            DepartmentEntity dept = new DepartmentEntity();
            dept.setCode(seed.code());
            dept.setName(seed.name());
            dept.setCollegeName(COLLEGE_NAME);
            dept.setActive(true);
            dept.setPublicSharingDefault(false);
            departmentRepository.save(dept);
        }
    }

    public String normalizeDepartmentCode(String rawInput) {
        if (rawInput == null) {
            return null;
        }
        String trimmed = rawInput.trim().toUpperCase();
        if (trimmed.isEmpty()) {
            return "";
        }
        String aliased = CODE_ALIASES.get(trimmed);
        if (aliased != null) {
            return aliased;
        }
        return departmentRepository.findByNameIgnoreCase(rawInput.trim())
                .map(DepartmentEntity::getCode)
                .orElse(trimmed);
    }

    public DepartmentEntity requireActiveDepartment(String rawInput) {
        String code = normalizeDepartmentCode(rawInput);
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Department is required.");
        }
        DepartmentEntity dept = departmentRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Department '" + rawInput.trim() + "' is not configured at " + COLLEGE_NAME + "."
                ));
        if (!dept.isActive()) {
            throw new IllegalArgumentException(
                    "Department '" + dept.getName() + " (" + dept.getCode() + ")' is currently not offered."
            );
        }
        return dept;
    }

    public String resolveDepartmentName(String codeOrAlias) {
        String code = normalizeDepartmentCode(codeOrAlias);
        if (code == null || code.isBlank()) {
            return "";
        }
        return departmentRepository.findByCodeIgnoreCase(code)
                .map(DepartmentEntity::getName)
                .orElse(code);
    }

    @Transactional(readOnly = true)
    public List<DepartmentDTO> listDepartments(boolean includeInactive) {
        List<DepartmentEntity> entities = includeInactive
                ? departmentRepository.findAllByOrderByActiveDescNameAsc()
                : departmentRepository.findByActiveTrueOrderByNameAsc();
        return entities.stream().map(this::toDto).toList();
    }

    @Transactional
    public DepartmentDTO addDepartment(UserEntity actor, CreateDepartmentRequest req) {
        requireAdmin(actor);
        String code = req.code().trim().toUpperCase();
        String name = req.name().trim();

        if (!code.matches("^[A-Z0-9_-]{2,20}$")) {
            throw new IllegalArgumentException("Department code must be 2–20 uppercase letters or numbers (e.g. AIML, CSE, ECE).");
        }
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("Department '" + name + "' already exists.");
        }

        DepartmentEntity existing = departmentRepository.findByCodeIgnoreCase(code).orElse(null);
        if (existing != null) {
            if (existing.isActive()) {
                throw new IllegalArgumentException("Department code '" + code + "' already exists.");
            }
            existing.setName(name);
            existing.setActive(true);
            existing.setPublicSharingDefault(Boolean.TRUE.equals(req.publicSharingDefault()));
            return toDto(departmentRepository.save(existing));
        }

        DepartmentEntity dept = new DepartmentEntity();
        dept.setCode(code);
        dept.setName(name);
        dept.setCollegeName(COLLEGE_NAME);
        dept.setActive(true);
        dept.setPublicSharingDefault(Boolean.TRUE.equals(req.publicSharingDefault()));
        return toDto(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentDTO setDepartmentStatus(UserEntity actor, String codeInput, boolean active) {
        requireAdmin(actor);
        String code = normalizeDepartmentCode(codeInput);
        DepartmentEntity dept = departmentRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResourceNotFoundException("Department '" + codeInput + "' not found."));
        dept.setActive(active);
        return toDto(departmentRepository.save(dept));
    }

    @Transactional
    public DepartmentDTO updateVisibilityRules(UserEntity actor, String codeInput, VisibilityUpdateRequest req) {
        requireAdmin(actor);
        String code = normalizeDepartmentCode(codeInput);
        DepartmentEntity dept = departmentRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResourceNotFoundException("Department '" + codeInput + "' not found."));

        if (req.publicSharingDefault() != null) {
            dept.setPublicSharingDefault(req.publicSharingDefault());
        }
        if (req.allowCrossDepartmentBrowse() != null) {
            dept.setAllowCrossDepartmentBrowse(req.allowCrossDepartmentBrowse());
        }
        if (req.restrictFeedToOwnDepartmentByDefault() != null) {
            dept.setRestrictFeedToOwnDepartmentByDefault(req.restrictFeedToOwnDepartmentByDefault());
        }
        return toDto(departmentRepository.save(dept));
    }

    public DepartmentEntity findDepartmentOptional(String codeOrAlias) {
        String code = normalizeDepartmentCode(codeOrAlias);
        if (code == null || code.isBlank()) {
            return null;
        }
        return departmentRepository.findByCodeIgnoreCase(code).orElse(null);
    }

    /**
     * Checks whether an authenticated student is currently allowed AND opted in
     * to browse publicly shared resources from other departments.
     */
    public boolean isCrossDepartmentFeedEnabledForStudent(UserEntity viewer) {
        if (viewer == null) {
            return false;
        }
        DepartmentEntity dept = findDepartmentOptional(viewer.getDepartment());
        if (dept != null && !dept.isAllowCrossDepartmentBrowse()) {
            return false;
        }
        if (dept != null && !dept.isRestrictFeedToOwnDepartmentByDefault()) {
            return true;
        }
        return viewer.isAllowCrossDepartmentFeed();
    }

    public boolean isDepartmentCrossBrowsePermitted(String deptCode) {
        DepartmentEntity dept = findDepartmentOptional(deptCode);
        return dept == null || (dept.isActive() && dept.isAllowCrossDepartmentBrowse());
    }

    public boolean isPublicSharingDefaultForDepartment(String deptCode) {
        DepartmentEntity dept = findDepartmentOptional(deptCode);
        return dept != null && dept.isPublicSharingDefault();
    }

    /**
     * Shared Phase 4 department-isolation & cross-department visibility check across Academic Resources & Lab Manuals.
     */
    public boolean canViewerAccessScopedContent(
            UserEntity viewer,
            Long ownerId,
            String contentDeptRaw,
            boolean publiclyShared,
            Boolean includeCrossDepartmentOverride
    ) {
        String contentDept = normalizeDepartmentCode(contentDeptRaw);
        if (viewer == null) {
            return publiclyShared && isDepartmentCrossBrowsePermitted(contentDept);
        }
        if ("ADMIN".equalsIgnoreCase(viewer.getRole())
                || (ownerId != null && ownerId.equals(viewer.getId()))) {
            return true;
        }
        String viewerDept = normalizeDepartmentCode(viewer.getDepartment());
        if (viewerDept.equalsIgnoreCase(contentDept)) {
            return true;
        }
        if (Boolean.FALSE.equals(includeCrossDepartmentOverride)) {
            return false;
        }
        if (!isCrossDepartmentFeedEnabledForStudent(viewer)) {
            return false;
        }
        return publiclyShared && isDepartmentCrossBrowsePermitted(contentDept);
    }

    @Transactional
    public RemoveDepartmentResponse removeDepartment(UserEntity actor, String codeInput) {
        requireAdmin(actor);
        String code = normalizeDepartmentCode(codeInput);
        DepartmentEntity dept = departmentRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResourceNotFoundException("Department '" + codeInput + "' not found."));

        boolean inUse = userRepository.existsByDepartmentIgnoreCase(dept.getCode())
                || itemRepository.existsByDepartmentIgnoreCase(dept.getCode())
                || academicResourceRepository.existsByDepartmentIgnoreCase(dept.getCode())
                || labManualRepository.existsByDepartmentIgnoreCase(dept.getCode());

        if (!inUse) {
            departmentRepository.delete(dept);
            return new RemoveDepartmentResponse(
                    dept.getCode(),
                    true,
                    false,
                    "Department '" + dept.getName() + " (" + dept.getCode() + ")' was removed."
            );
        }

        dept.setActive(false);
        departmentRepository.save(dept);
        return new RemoveDepartmentResponse(
                dept.getCode(),
                false,
                false,
                "Department '" + dept.getName() + " (" + dept.getCode() + ")' has existing student/item records, so it was removed from active registration options."
        );
    }

    public void requireAdmin(UserEntity actor) {
        if (actor == null || !"ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw new UnauthorizedActionException("College Administrator privileges are required for this action.");
        }
    }

    public DepartmentDTO toDto(DepartmentEntity d) {
        return new DepartmentDTO(
                d.getId(),
                d.getCode(),
                d.getName(),
                d.getCollegeName(),
                d.isActive(),
                d.isPublicSharingDefault(),
                d.isAllowCrossDepartmentBrowse(),
                d.isRestrictFeedToOwnDepartmentByDefault()
        );
    }

    private record DefaultDepartmentSeed(String code, String name) {}

    public record DepartmentDTO(
            Long id,
            String code,
            String name,
            String collegeName,
            boolean active,
            boolean publicSharingDefault,
            boolean allowCrossDepartmentBrowse,
            boolean restrictFeedToOwnDepartmentByDefault
    ) {}

    public record CreateDepartmentRequest(
            @NotBlank(message = "Department code is required") @Size(min = 2, max = 20) String code,
            @NotBlank(message = "Department name is required") @Size(min = 3, max = 140) String name,
            Boolean publicSharingDefault
    ) {}

    public record StatusUpdateRequest(boolean active) {}

    public record VisibilityUpdateRequest(
            Boolean publicSharingDefault,
            Boolean allowCrossDepartmentBrowse,
            Boolean restrictFeedToOwnDepartmentByDefault
    ) {}

    public record RemoveDepartmentResponse(
            String code,
            boolean deletedPermanently,
            boolean active,
            String message
    ) {}
}
