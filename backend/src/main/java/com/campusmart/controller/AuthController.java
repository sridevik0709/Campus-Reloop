package com.campusmart.controller;

import com.campusmart.service.AuthService;
import com.campusmart.user.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthService.AuthResponse> register(@Valid @RequestBody AuthService.RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthService.AuthResponse> login(@Valid @RequestBody AuthService.LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthService.UserDTO> getCurrentStudent(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(authService.toUserDto(user));
    }

    @PatchMapping("/preferences")
    public ResponseEntity<AuthService.UserDTO> updatePreferences(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody AuthService.UpdatePreferencesRequest request
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(authService.updatePreferences(user, request.allowCrossDepartmentFeed()));
    }

    @PatchMapping("/profile")
    public ResponseEntity<AuthService.UserDTO> updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody AuthService.UpdateProfileRequest request
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(authService.updateProfile(user, request));
    }
}
