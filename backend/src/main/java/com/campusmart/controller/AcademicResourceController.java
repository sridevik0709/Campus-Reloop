package com.campusmart.controller;

import com.campusmart.service.AcademicResourceService;
import com.campusmart.service.AuthService;
import com.campusmart.user.UserEntity;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resources")
public class AcademicResourceController {

    private final AcademicResourceService academicResourceService;
    private final AuthService authService;

    public AcademicResourceController(AcademicResourceService academicResourceService, AuthService authService) {
        this.academicResourceService = academicResourceService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<AcademicResourceService.AcademicResourceDTO>> listResources(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer academicBatch,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String resourceType,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(required = false) Boolean includeCrossDepartment
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(academicResourceService.listResources(
                viewer, search, department, academicBatch, semester, subject,
                resourceType, bookmarkedOnly, sort, includeCrossDepartment
        ));
    }

    @GetMapping("/archive")
    public ResponseEntity<AcademicResourceService.SeniorArchiveResponse> getSeniorArchive(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) Boolean includeCrossDepartment
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(academicResourceService.buildSeniorArchive(
                viewer, department, semester, subject, includeCrossDepartment
        ));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AcademicResourceService.AcademicResourceDTO> uploadResource(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false, defaultValue = "") String description,
            @RequestParam("department") String department,
            @RequestParam("semester") Integer semester,
            @RequestParam("subject") String subject,
            @RequestParam("subjectCode") String subjectCode,
            @RequestParam("academicBatch") Integer academicBatch,
            @RequestParam("resourceType") String resourceType,
            @RequestParam(value = "publiclyShared", required = false) Boolean publiclyShared,
            @RequestParam(value = "authorizationConfirmed", required = false, defaultValue = "false") Boolean authorizationConfirmed,
            @RequestPart("file") MultipartFile file
    ) {
        UserEntity uploader = authService.requireUser(authHeader);
        AcademicResourceService.AcademicResourceDTO created = academicResourceService.uploadResource(
                uploader, title, description, department, semester, subject, subjectCode,
                academicBatch, resourceType, publiclyShared, authorizationConfirmed, file
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<AcademicResourceService.AcademicResourceDTO> getResourceDetail(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(academicResourceService.getResourceDetail(viewer, id));
    }

    @GetMapping("/{id:\\d+}/download")
    public ResponseEntity<Resource> downloadResource(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        AcademicResourceService.FileDownloadPayload payload = academicResourceService.loadResourceFile(viewer, id, true);
        return FileResponseHelper.buildFileResponse(payload.resource(), payload.originalFileName(), payload.contentType(), true);
    }

    @GetMapping("/{id:\\d+}/preview")
    public ResponseEntity<Resource> previewResource(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        AcademicResourceService.FileDownloadPayload payload = academicResourceService.loadResourceFile(viewer, id, false);
        return FileResponseHelper.buildFileResponse(payload.resource(), payload.originalFileName(), payload.contentType(), false);
    }

    @PostMapping("/{id:\\d+}/bookmark")
    public ResponseEntity<AcademicResourceService.BookmarkToggleResponse> toggleBookmark(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.requireUser(authHeader);
        return ResponseEntity.ok(academicResourceService.toggleBookmark(viewer, id));
    }

    @PostMapping("/{id:\\d+}/report")
    public ResponseEntity<AcademicResourceService.ResourceReportDTO> reportResource(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody AcademicResourceService.ReportResourceRequest request
    ) {
        UserEntity reporter = authService.requireUser(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED).body(academicResourceService.reportResource(reporter, id, request));
    }

    @GetMapping("/reports")
    public ResponseEntity<List<AcademicResourceService.ResourceReportDTO>> listReports(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        return ResponseEntity.ok(academicResourceService.listReports(actor));
    }

    @PatchMapping("/reports/{reportId:\\d+}")
    public ResponseEntity<AcademicResourceService.ResourceReportDTO> updateReportStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long reportId,
            @Valid @RequestBody AcademicResourceService.UpdateReportStatusRequest request
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        return ResponseEntity.ok(academicResourceService.updateReportStatus(actor, reportId, request.status()));
    }

    @DeleteMapping("/{id:\\d+}")
    public ResponseEntity<Map<String, Object>> deleteResource(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        academicResourceService.deleteResource(actor, id);
        return ResponseEntity.ok(Map.of("deleted", true, "resourceId", id, "message", "Academic resource removed."));
    }
}
