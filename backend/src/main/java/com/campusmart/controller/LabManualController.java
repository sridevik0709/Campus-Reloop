package com.campusmart.controller;

import com.campusmart.service.AcademicResourceService;
import com.campusmart.service.AuthService;
import com.campusmart.service.LabManualService;
import com.campusmart.user.UserEntity;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lab-manuals")
public class LabManualController {

    private final LabManualService labManualService;
    private final AuthService authService;

    public LabManualController(LabManualService labManualService, AuthService authService) {
        this.labManualService = labManualService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<LabManualService.LabManualDTO>> listLabManuals(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String labName,
            @RequestParam(required = false) Boolean includeCrossDepartment
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(labManualService.listLabManuals(
                viewer, search, department, semester, labName, includeCrossDepartment
        ));
    }

    @GetMapping("/grouped")
    public ResponseEntity<LabManualService.GroupedLabManualsResponse> getGroupedLabManuals(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) Boolean includeCrossDepartment
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(labManualService.getGroupedLabManuals(
                viewer, search, department, semester, includeCrossDepartment
        ));
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<LabManualService.LabManualDTO> getLabManualDetail(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(labManualService.getLabManualDetail(viewer, id));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LabManualService.LabManualDTO> createLabManual(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam("department") String department,
            @RequestParam("semester") Integer semester,
            @RequestParam("labName") String labName,
            @RequestParam("subjectCode") String subjectCode,
            @RequestParam("experimentNumber") Integer experimentNumber,
            @RequestParam("experimentTitle") String experimentTitle,
            @RequestParam(value = "manualType", required = false, defaultValue = "Lab Manual & Experiment") String manualType,
            @RequestParam("aim") String aim,
            @RequestParam("requiredTools") String requiredTools,
            @RequestParam("algorithmProcedure") String algorithmProcedure,
            @RequestParam(value = "programCode", required = false, defaultValue = "") String programCode,
            @RequestParam(value = "expectedOutput", required = false, defaultValue = "") String expectedOutput,
            @RequestParam(value = "explanation", required = false, defaultValue = "") String explanation,
            @RequestParam(value = "importantObservations", required = false, defaultValue = "") String importantObservations,
            @RequestParam(value = "vivaQuestions", required = false, defaultValue = "") String vivaQuestions,
            @RequestParam(value = "publiclyShared", required = false) Boolean publiclyShared,
            @RequestPart(value = "file", required = false) MultipartFile file
    ) {
        UserEntity uploader = authService.requireUser(authHeader);
        LabManualService.LabManualDTO created = labManualService.createLabManual(
                uploader, department, semester, labName, subjectCode, experimentNumber, experimentTitle,
                manualType, aim, requiredTools, algorithmProcedure, programCode, expectedOutput,
                explanation, importantObservations, vivaQuestions, publiclyShared, file
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{id:\\d+}/preview")
    public ResponseEntity<Resource> previewAttachment(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        AcademicResourceService.FileDownloadPayload payload = labManualService.loadAttachment(viewer, id, false);
        return FileResponseHelper.buildFileResponse(
                payload.resource(), payload.originalFileName(), payload.contentType(), false
        );
    }

    @GetMapping("/{id:\\d+}/download")
    public ResponseEntity<Resource> downloadAttachment(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        AcademicResourceService.FileDownloadPayload payload = labManualService.loadAttachment(viewer, id, true);
        return FileResponseHelper.buildFileResponse(
                payload.resource(), payload.originalFileName(), payload.contentType(), true
        );
    }

    @GetMapping("/{id:\\d+}/export")
    public ResponseEntity<Resource> exportExperimentSummary(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        LabManualService.ExportSummaryPayload payload = labManualService.exportExperimentSummary(viewer, id);
        return FileResponseHelper.buildTextAttachment(payload.content(), payload.fileName());
    }

    @DeleteMapping("/{id:\\d+}")
    public ResponseEntity<Map<String, Object>> deleteLabManual(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        labManualService.deleteLabManual(actor, id);
        return ResponseEntity.ok(Map.of("deleted", true, "labManualId", id, "message", "Lab manual experiment removed."));
    }
}
