package com.campusmart.controller;

import com.campusmart.service.AuthService;
import com.campusmart.service.DashboardAndImpactService;
import com.campusmart.user.UserEntity;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardAndImpactService dashboardAndImpactService;
    private final AuthService authService;

    public DashboardController(DashboardAndImpactService dashboardAndImpactService, AuthService authService) {
        this.dashboardAndImpactService = dashboardAndImpactService;
        this.authService = authService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardAndImpactService.StudentDashboardDTO> getStudentDashboard(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(dashboardAndImpactService.getStudentDashboard(user));
    }

    @GetMapping("/impact")
    public ResponseEntity<DashboardAndImpactService.ImpactReportDTO> getImpactReport() {
        return ResponseEntity.ok(dashboardAndImpactService.getImpactReport());
    }
}
