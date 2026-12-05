package com.campusmart.service;

import com.campusmart.department.DepartmentEntity;
import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.lab.LabManualEntity;
import com.campusmart.repository.LabManualRepository;
import com.campusmart.user.UserEntity;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Service managing structured Lab Manuals & Experiment Resources organized by
 * Department -> Semester -> Lab Name -> Experiment Number (1..N).
 */
@Service
public class LabManualService {

    private final LabManualRepository labManualRepository;
    private final DepartmentService departmentService;
    private final FileStorageService fileStorageService;

    public LabManualService(
            LabManualRepository labManualRepository,
            DepartmentService departmentService,
            FileStorageService fileStorageService
    ) {
        this.labManualRepository = labManualRepository;
        this.departmentService = departmentService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public LabManualDTO createLabManual(
            UserEntity uploader,
            String departmentInput,
            Integer semester,
            String labName,
            String subjectCode,
            Integer experimentNumber,
            String experimentTitle,
            String manualType,
            String aim,
            String requiredTools,
            String algorithmProcedure,
            String programCode,
            String expectedOutput,
            String explanation,
            String importantObservations,
            String vivaQuestions,
            Boolean publiclyShared,
            MultipartFile file
    ) {
        if (semester == null || semester < 1 || semester > 8) {
            throw new IllegalArgumentException("Semester must be between 1 and 8.");
        }
        if (experimentNumber == null || experimentNumber < 1 || experimentNumber > 200) {
            throw new IllegalArgumentException("Experiment number must be between 1 and 200.");
        }
        if (labName == null || labName.isBlank()) {
            throw new IllegalArgumentException("Subject / Lab Name is required.");
        }
        if (subjectCode == null || subjectCode.isBlank()) {
            throw new IllegalArgumentException("Subject Code is required.");
        }
        if (experimentTitle == null || experimentTitle.isBlank()) {
            throw new IllegalArgumentException("Experiment Title is required.");
        }
        if (aim == null || aim.isBlank()) {
            throw new IllegalArgumentException("Experiment Aim is required.");
        }
        if (requiredTools == null || requiredTools.isBlank()) {
            throw new IllegalArgumentException("Required Software / Tools field is required.");
        }
        if (algorithmProcedure == null || algorithmProcedure.isBlank()) {
            throw new IllegalArgumentException("Algorithm / Procedure is required.");
        }

        DepartmentEntity dept = departmentService.requireActiveDepartment(departmentInput);

        LabManualEntity entity = new LabManualEntity();
        entity.setUploader(uploader);
        entity.setDepartment(dept.getCode());
        entity.setSemester(semester);
        entity.setLabName(labName.trim());
        entity.setSubjectCode(subjectCode.trim().toUpperCase());
        entity.setExperimentNumber(experimentNumber);
        entity.setExperimentTitle(experimentTitle.trim());
        entity.setManualType(manualType != null && !manualType.isBlank() ? manualType.trim() : "Lab Manual & Experiment");
        entity.setAim(aim.trim());
        entity.setRequiredTools(requiredTools.trim());
        entity.setAlgorithmProcedure(algorithmProcedure.trim());
        entity.setProgramCode(programCode != null ? programCode.trim() : "");
        entity.setExpectedOutput(expectedOutput != null ? expectedOutput.trim() : "");
        entity.setExplanation(explanation != null ? explanation.trim() : "");
        entity.setImportantObservations(importantObservations != null ? importantObservations.trim() : "");
        entity.setVivaQuestions(vivaQuestions != null ? vivaQuestions.trim() : "");
        entity.setPubliclyShared(publiclyShared != null ? publiclyShared : dept.isPublicSharingDefault());

        if (file != null && !file.isEmpty()) {
            FileStorageService.StoredFileResult stored = fileStorageService.storeFile(
                    file, "lab-manuals", FileStorageService.LAB_ALLOWED_EXTENSIONS
            );
            entity.setOriginalFileName(stored.originalFileName());
            entity.setStoredFilePath(stored.storedFilePath());
            entity.setFileExtension(stored.fileExtension());
            entity.setContentType(stored.contentType());
            entity.setFileSizeBytes(stored.fileSizeBytes());
        }

        LabManualEntity saved = labManualRepository.save(entity);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<LabManualDTO> listLabManuals(
            UserEntity viewer,
            String search,
            String departmentFilter,
            Integer semesterFilter,
            String labNameFilter,
            Boolean includeCrossDepartment
    ) {
        String normalizedDept = (departmentFilter != null && !departmentFilter.isBlank() && !"ALL".equalsIgnoreCase(departmentFilter))
                ? departmentService.normalizeDepartmentCode(departmentFilter)
                : null;

        return labManualRepository.findAllByOrderByDepartmentAscSemesterAscLabNameAscExperimentNumberAsc().stream()
                .filter(lm -> departmentService.canViewerAccessScopedContent(
                        viewer, lm.getUploader().getId(), lm.getDepartment(), lm.isPubliclyShared(), includeCrossDepartment
                ))
                .filter(lm -> matchesFilters(lm, search, normalizedDept, semesterFilter, labNameFilter))
                .map(this::toDto)
                .toList();
    }

    /**
     * Groups visible experiments into: Department -> Semester -> Lab Name -> Experiments [1..N].
     */
    @Transactional(readOnly = true)
    public GroupedLabManualsResponse getGroupedLabManuals(
            UserEntity viewer,
            String search,
            String departmentFilter,
            Integer semesterFilter,
            Boolean includeCrossDepartment
    ) {
        List<LabManualDTO> flatList = listLabManuals(
                viewer, search, departmentFilter, semesterFilter, null, includeCrossDepartment
        );

        Map<String, List<LabManualDTO>> byDept = new LinkedHashMap<>();
        for (LabManualDTO dto : flatList) {
            byDept.computeIfAbsent(dto.department(), k -> new ArrayList<>()).add(dto);
        }

        List<DepartmentLabGroupDTO> deptGroups = new ArrayList<>();
        for (Map.Entry<String, List<LabManualDTO>> deptEntry : byDept.entrySet()) {
            String deptCode = deptEntry.getKey();
            List<LabManualDTO> deptItems = deptEntry.getValue();

            Map<Integer, List<LabManualDTO>> bySem = new TreeMap<>();
            for (LabManualDTO dto : deptItems) {
                bySem.computeIfAbsent(dto.semester(), k -> new ArrayList<>()).add(dto);
            }

            List<SemesterLabGroupDTO> semGroups = new ArrayList<>();
            for (Map.Entry<Integer, List<LabManualDTO>> semEntry : bySem.entrySet()) {
                Map<String, List<LabManualDTO>> byLab = new LinkedHashMap<>();
                for (LabManualDTO dto : semEntry.getValue()) {
                    String labKey = dto.labName() + "||" + dto.subjectCode();
                    byLab.computeIfAbsent(labKey, k -> new ArrayList<>()).add(dto);
                }

                List<LabCourseGroupDTO> labs = new ArrayList<>();
                for (List<LabManualDTO> exps : byLab.values()) {
                    exps.sort(Comparator.comparingInt(LabManualDTO::experimentNumber));
                    LabManualDTO first = exps.get(0);
                    labs.add(new LabCourseGroupDTO(
                            first.labName(),
                            first.subjectCode(),
                            exps.size(),
                            exps
                    ));
                }

                semGroups.add(new SemesterLabGroupDTO(
                        semEntry.getKey(),
                        semEntry.getValue().size(),
                        labs
                ));
            }

            deptGroups.add(new DepartmentLabGroupDTO(
                    deptCode,
                    departmentService.resolveDepartmentName(deptCode),
                    deptItems.size(),
                    semGroups
            ));
        }

        return new GroupedLabManualsResponse(
                DepartmentService.COLLEGE_NAME,
                flatList.size(),
                deptGroups
        );
    }

    @Transactional(readOnly = true)
    public LabManualDTO getLabManualDetail(UserEntity viewer, Long id) {
        return toDto(findAccessibleLabManual(viewer, id));
    }

    @Transactional
    public AcademicResourceService.FileDownloadPayload loadAttachment(
            UserEntity viewer, Long id, boolean incrementDownload
    ) {
        LabManualEntity entity = findAccessibleLabManual(viewer, id);
        if (entity.getStoredFilePath() == null || entity.getStoredFilePath().isBlank()) {
            throw new ResourceNotFoundException("No PDF/document attachment was uploaded for this experiment.");
        }
        Resource diskResource = fileStorageService.loadAsResource(entity.getStoredFilePath());
        if (incrementDownload) {
            entity.setDownloadCount((entity.getDownloadCount() != null ? entity.getDownloadCount() : 0) + 1);
            labManualRepository.save(entity);
        }
        return new AcademicResourceService.FileDownloadPayload(
                diskResource,
                entity.getOriginalFileName(),
                entity.getContentType()
        );
    }

    @Transactional
    public ExportSummaryPayload exportExperimentSummary(UserEntity viewer, Long id) {
        LabManualEntity entity = findAccessibleLabManual(viewer, id);
        entity.setDownloadCount((entity.getDownloadCount() != null ? entity.getDownloadCount() : 0) + 1);
        labManualRepository.save(entity);

        String safeTitle = entity.getExperimentTitle().replaceAll("[^a-zA-Z0-9_-]", "_");
        String fileName = entity.getSubjectCode() + "_Exp" + entity.getExperimentNumber() + "_" + safeTitle + ".txt";

        StringBuilder sb = new StringBuilder();
        sb.append("====================================================================\n");
        sb.append("SMVITM BANTAKAL - CAMPUS RELOOP LAB MANUAL & EXPERIMENT GUIDE\n");
        sb.append("====================================================================\n");
        sb.append("Department      : ").append(departmentService.resolveDepartmentName(entity.getDepartment()))
                .append(" (").append(entity.getDepartment()).append(")\n");
        sb.append("Semester        : Semester ").append(entity.getSemester()).append("\n");
        sb.append("Subject / Lab   : ").append(entity.getLabName()).append(" (").append(entity.getSubjectCode()).append(")\n");
        sb.append("Experiment No.  : ").append(entity.getExperimentNumber()).append("\n");
        sb.append("Title           : ").append(entity.getExperimentTitle()).append("\n");
        sb.append("Category        : ").append(entity.getManualType()).append("\n");
        sb.append("Uploaded By     : ").append(entity.getUploader().getName())
                .append(" (").append(entity.getUploader().getUsn()).append(")\n");
        sb.append("--------------------------------------------------------------------\n\n");
        sb.append("1. AIM:\n").append(entity.getAim()).append("\n\n");
        sb.append("2. REQUIRED SOFTWARE / TOOLS:\n").append(entity.getRequiredTools()).append("\n\n");
        sb.append("3. ALGORITHM / PROCEDURE:\n").append(entity.getAlgorithmProcedure()).append("\n\n");
        if (entity.getProgramCode() != null && !entity.getProgramCode().isBlank()) {
            sb.append("4. PROGRAM CODE:\n").append(entity.getProgramCode()).append("\n\n");
        }
        if (entity.getExpectedOutput() != null && !entity.getExpectedOutput().isBlank()) {
            sb.append("5. EXPECTED OUTPUT:\n").append(entity.getExpectedOutput()).append("\n\n");
        }
        if (entity.getExplanation() != null && !entity.getExplanation().isBlank()) {
            sb.append("6. EXPLANATION:\n").append(entity.getExplanation()).append("\n\n");
        }
        if (entity.getImportantObservations() != null && !entity.getImportantObservations().isBlank()) {
            sb.append("7. IMPORTANT OBSERVATIONS:\n").append(entity.getImportantObservations()).append("\n\n");
        }
        if (entity.getVivaQuestions() != null && !entity.getVivaQuestions().isBlank()) {
            sb.append("8. VIVA QUESTIONS:\n").append(entity.getVivaQuestions()).append("\n\n");
        }

        return new ExportSummaryPayload(fileName, sb.toString());
    }

    @Transactional
    public void deleteLabManual(UserEntity actor, Long id) {
        LabManualEntity entity = labManualRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lab manual experiment not found: " + id));
        boolean isOwner = entity.getUploader().getId().equals(actor.getId());
        boolean isAdmin = "ADMIN".equalsIgnoreCase(actor.getRole());
        if (!isOwner && !isAdmin) {
            throw new UnauthorizedActionException("Only the uploader or college administrator can delete this lab manual.");
        }
        String storedPath = entity.getStoredFilePath();
        labManualRepository.delete(entity);
        fileStorageService.deleteIfExists(storedPath);
    }

    private LabManualEntity findAccessibleLabManual(UserEntity viewer, Long id) {
        LabManualEntity entity = labManualRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lab manual experiment not found: " + id));
        if (!departmentService.canViewerAccessScopedContent(
                viewer, entity.getUploader().getId(), entity.getDepartment(), entity.isPubliclyShared(), null
        )) {
            throw new UnauthorizedActionException(
                    "Access restricted: this lab manual belongs to " + entity.getDepartment() + " department."
            );
        }
        return entity;
    }

    private boolean matchesFilters(
            LabManualEntity lm, String search, String dept, Integer semester, String labName
    ) {
        if (dept != null && !dept.equalsIgnoreCase(lm.getDepartment())) {
            return false;
        }
        if (semester != null && semester > 0 && !semester.equals(lm.getSemester())) {
            return false;
        }
        if (labName != null && !labName.isBlank()
                && !lm.getLabName().toLowerCase().contains(labName.trim().toLowerCase())) {
            return false;
        }
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            return lm.getExperimentTitle().toLowerCase().contains(q)
                    || lm.getLabName().toLowerCase().contains(q)
                    || lm.getSubjectCode().toLowerCase().contains(q)
                    || lm.getAim().toLowerCase().contains(q)
                    || lm.getRequiredTools().toLowerCase().contains(q)
                    || (lm.getVivaQuestions() != null && lm.getVivaQuestions().toLowerCase().contains(q))
                    || (lm.getExplanation() != null && lm.getExplanation().toLowerCase().contains(q));
        }
        return true;
    }

    private LabManualDTO toDto(LabManualEntity e) {
        boolean hasFile = e.getStoredFilePath() != null && !e.getStoredFilePath().isBlank();
        String ext = e.getFileExtension() != null ? e.getFileExtension().toLowerCase(Locale.ROOT) : "";
        boolean previewSupported = hasFile && Set.of("pdf", "png", "jpg", "jpeg", "webp", "gif", "txt").contains(ext);

        return new LabManualDTO(
                e.getId(),
                e.getDepartment(),
                departmentService.resolveDepartmentName(e.getDepartment()),
                e.getSemester(),
                e.getLabName(),
                e.getSubjectCode(),
                e.getExperimentNumber(),
                e.getExperimentTitle(),
                e.getManualType(),
                e.getAim(),
                e.getRequiredTools(),
                e.getAlgorithmProcedure(),
                e.getProgramCode(),
                e.getExpectedOutput(),
                e.getExplanation(),
                e.getImportantObservations(),
                e.getVivaQuestions(),
                hasFile,
                e.getOriginalFileName(),
                e.getFileExtension(),
                e.getFileSizeBytes(),
                previewSupported,
                e.isPubliclyShared(),
                e.getDownloadCount() != null ? e.getDownloadCount() : 0,
                e.getCreatedAt(),
                new AcademicResourceService.UploaderDTO(
                        e.getUploader().getId(),
                        e.getUploader().getName(),
                        e.getUploader().getUsn(),
                        departmentService.normalizeDepartmentCode(e.getUploader().getDepartment()),
                        e.getUploader().getAdmissionYear(),
                        e.getUploader().getSemester()
                )
        );
    }

    public record LabManualDTO(
            Long id,
            String department,
            String departmentName,
            Integer semester,
            String labName,
            String subjectCode,
            Integer experimentNumber,
            String experimentTitle,
            String manualType,
            String aim,
            String requiredTools,
            String algorithmProcedure,
            String programCode,
            String expectedOutput,
            String explanation,
            String importantObservations,
            String vivaQuestions,
            boolean hasAttachment,
            String originalFileName,
            String fileExtension,
            Long fileSizeBytes,
            boolean previewSupported,
            boolean publiclyShared,
            int downloadCount,
            LocalDateTime uploadedAt,
            AcademicResourceService.UploaderDTO uploader
    ) {}

    public record LabCourseGroupDTO(
            String labName,
            String subjectCode,
            int experimentCount,
            List<LabManualDTO> experiments
    ) {}

    public record SemesterLabGroupDTO(
            Integer semester,
            int experimentCount,
            List<LabCourseGroupDTO> labs
    ) {}

    public record DepartmentLabGroupDTO(
            String department,
            String departmentName,
            int totalExperiments,
            List<SemesterLabGroupDTO> semesters
    ) {}

    public record GroupedLabManualsResponse(
            String collegeName,
            int totalExperiments,
            List<DepartmentLabGroupDTO> departments
    ) {}

    public record ExportSummaryPayload(String fileName, String content) {}
}
