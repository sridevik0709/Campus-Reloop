package com.campusmart.controller;

import com.campusmart.service.AuthService;
import com.campusmart.service.DepartmentConnectionService;
import com.campusmart.service.DepartmentService;
import com.campusmart.user.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentService departmentService;
    private final DepartmentConnectionService departmentConnectionService;
    private final AuthService authService;

    public DepartmentController(
            DepartmentService departmentService,
            DepartmentConnectionService departmentConnectionService,
            AuthService authService
    ) {
        this.departmentService = departmentService;
        this.departmentConnectionService = departmentConnectionService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<DepartmentService.DepartmentDTO>> listDepartments(
            @RequestParam(defaultValue = "false") boolean includeInactive
    ) {
        return ResponseEntity.ok(departmentService.listDepartments(includeInactive));
    }

    @GetMapping("/hierarchy")
    public ResponseEntity<DepartmentConnectionService.DepartmentHierarchyDTO> getDepartmentHierarchy(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer admissionBatch,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String subject,
            @RequestParam(defaultValue = "false") boolean seniorsOnly,
            @RequestParam(required = false) Boolean includeCrossDepartment
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(departmentConnectionService.buildDepartmentHierarchy(
                viewer, department, admissionBatch, semester, subject, seniorsOnly, includeCrossDepartment
        ));
    }

    @PostMapping
    public ResponseEntity<DepartmentService.DepartmentDTO> addDepartment(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody DepartmentService.CreateDepartmentRequest request
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED).body(departmentService.addDepartment(actor, request));
    }

    @PatchMapping("/{code}/status")
    public ResponseEntity<DepartmentService.DepartmentDTO> updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String code,
            @RequestBody DepartmentService.StatusUpdateRequest request
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        return ResponseEntity.ok(departmentService.setDepartmentStatus(actor, code, request.active()));
    }

    @PatchMapping("/{code}/visibility")
    public ResponseEntity<DepartmentService.DepartmentDTO> updateVisibilityRules(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String code,
            @RequestBody DepartmentService.VisibilityUpdateRequest request
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        return ResponseEntity.ok(departmentService.updateVisibilityRules(actor, code, request));
    }

    @DeleteMapping("/{code}")
    public ResponseEntity<DepartmentService.RemoveDepartmentResponse> removeDepartment(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String code
    ) {
        UserEntity actor = authService.requireUser(authHeader);
        return ResponseEntity.ok(departmentService.removeDepartment(actor, code));
    }
}
