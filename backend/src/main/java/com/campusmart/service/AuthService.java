package com.campusmart.service;

import com.campusmart.department.DepartmentEntity;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.repository.ExchangeCreditRepository;
import com.campusmart.repository.UserRepository;
import com.campusmart.user.UserEntity;
import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.util.regex.Pattern;

@Service
public class AuthService {

    /**
     * Validates standard 10-character VTU / SMVITM Bantakal USNs (e.g. 4MW25AD007, 4MW24CS019).
     */
    private static final Pattern USN_PATTERN = Pattern.compile("^[1-9][A-Z]{2}\\d{2}[A-Z]{2,4}\\d{2,3}$");

    private final UserRepository userRepository;
    private final ExchangeCreditRepository exchangeCreditRepository;
    private final DepartmentService departmentService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;

    public AuthService(
            UserRepository userRepository,
            ExchangeCreditRepository exchangeCreditRepository,
            DepartmentService departmentService,
            PasswordEncoder passwordEncoder,
            JwtTokenService jwtTokenService
    ) {
        this.userRepository = userRepository;
        this.exchangeCreditRepository = exchangeCreditRepository;
        this.departmentService = departmentService;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String usn = req.usn().trim().toUpperCase();
        String email = req.email().trim().toLowerCase();
        String name = req.name().trim();

        if (!USN_PATTERN.matcher(usn).matches()) {
            throw new IllegalArgumentException(
                    "Invalid USN format. Enter a valid VTU/SMVITM USN such as 4MW25AD007."
            );
        }
        if (!req.password().equals(req.confirmPassword())) {
            throw new IllegalArgumentException("Password and Confirm Password do not match.");
        }
        int maxAllowedYear = Year.now().getValue() + 1;
        if (req.admissionYear() > maxAllowedYear) {
            throw new IllegalArgumentException("Admission year cannot exceed " + maxAllowedYear + ".");
        }
        if (userRepository.existsByUsnIgnoreCase(usn)) {
            throw new IllegalArgumentException("A student with USN '" + usn + "' is already registered.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("An account with email '" + email + "' already exists.");
        }

        DepartmentEntity dept = departmentService.requireActiveDepartment(req.department());

        UserEntity user = new UserEntity();
        user.setUsn(usn);
        user.setName(name);
        user.setDepartment(dept.getCode());
        user.setAdmissionYear(req.admissionYear());
        user.setSemester(req.semester());
        user.setCollegeName(DepartmentService.COLLEGE_NAME);
        user.setAllowCrossDepartmentFeed(false);
        user.setEmail(email);
        // Never store plain-text password: hash using BCrypt
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole("STUDENT");

        UserEntity saved = userRepository.save(user);
        String token = jwtTokenService.generateToken(saved.getId(), saved.getEmail(), saved.getUsn());
        return new AuthResponse(token, toUserDto(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String identifier = req.identifier().trim();
        UserEntity user = userRepository.findByEmailIgnoreCase(identifier)
                .or(() -> userRepository.findByUsnIgnoreCase(identifier))
                .orElseThrow(() -> new UnauthorizedActionException("Invalid college email/USN or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new UnauthorizedActionException("Invalid college email/USN or password.");
        }

        String token = jwtTokenService.generateToken(user.getId(), user.getEmail(), user.getUsn());
        return new AuthResponse(token, toUserDto(user));
    }

    public UserEntity requireUser(String authorizationHeader) {
        Long userId = jwtTokenService.extractUserIdFromHeader(authorizationHeader);
        if (userId == null) {
            throw new UnauthorizedActionException("Authentication required. Please log in with your student account.");
        }
        return userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedActionException("Student session is no longer valid. Please log in again."));
    }

    public UserEntity optionalUser(String authorizationHeader) {
        Long userId = jwtTokenService.extractUserIdFromHeader(authorizationHeader);
        if (userId == null) {
            return null;
        }
        return userRepository.findById(userId).orElse(null);
    }

    @Transactional
    public UserDTO updatePreferences(UserEntity user, boolean allowCrossDepartmentFeed) {
        DepartmentEntity dept = departmentService.findDepartmentOptional(user.getDepartment());
        if (allowCrossDepartmentFeed && dept != null && !dept.isAllowCrossDepartmentBrowse()) {
            throw new UnauthorizedActionException(
                    "College administrator has restricted cross-department resource browsing for "
                            + dept.getName() + " (" + dept.getCode() + ")."
            );
        }
        user.setAllowCrossDepartmentFeed(allowCrossDepartmentFeed);
        UserEntity saved = userRepository.save(user);
        return toUserDto(saved);
    }

    @Transactional
    public UserDTO updateProfile(UserEntity user, UpdateProfileRequest req) {
        if (req.name() != null && !req.name().isBlank()) {
            user.setName(req.name().trim());
        }
        if (req.semester() != null) {
            user.setSemester(req.semester());
        }
        if (req.admissionYear() != null) {
            int maxAllowedYear = Year.now().getValue() + 1;
            if (req.admissionYear() > maxAllowedYear) {
                throw new IllegalArgumentException("Admission year cannot exceed " + maxAllowedYear + ".");
            }
            user.setAdmissionYear(req.admissionYear());
        }
        return toUserDto(userRepository.save(user));
    }

    public UserDTO toUserDto(UserEntity user) {
        Integer credits = exchangeCreditRepository.getBalanceByUserId(user.getId());
        String deptCode = departmentService.normalizeDepartmentCode(user.getDepartment());
        DepartmentEntity dept = departmentService.findDepartmentOptional(deptCode);
        String deptName = dept != null ? dept.getName() : deptCode;
        boolean crossAllowedByDept = dept == null || dept.isAllowCrossDepartmentBrowse();
        Integer admissionYear = user.getAdmissionYear() != null
                ? user.getAdmissionYear()
                : inferAdmissionYearFromUsn(user.getUsn());
        String collegeName = (user.getCollegeName() != null && !user.getCollegeName().isBlank())
                ? user.getCollegeName()
                : DepartmentService.COLLEGE_NAME;

        return new UserDTO(
                user.getId(),
                user.getUsn(),
                user.getName(),
                deptCode,
                deptName,
                admissionYear,
                user.getSemester(),
                collegeName,
                user.getEmail(),
                user.getRole(),
                user.isAllowCrossDepartmentFeed(),
                crossAllowedByDept,
                credits != null ? credits : 0
        );
    }

    public static Integer inferAdmissionYearFromUsn(String usn) {
        if (usn != null && usn.length() >= 5
                && Character.isDigit(usn.charAt(3))
                && Character.isDigit(usn.charAt(4))) {
            return 2000 + Integer.parseInt(usn.substring(3, 5));
        }
        return 2025;
    }

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") @Size(min = 2, max = 120, message = "Full name must be 2–120 characters") String name,
            @NotBlank(message = "USN is required") @Size(min = 8, max = 16, message = "USN must be 8–16 characters (e.g. 4MW25AD007)") String usn,
            @NotBlank(message = "College Email ID is required") @Email(message = "Enter a valid college email") String email,
            @NotBlank(message = "Password is required") @Size(min = 6, max = 100, message = "Password must be at least 6 characters") String password,
            @NotBlank(message = "Confirm Password is required") String confirmPassword,
            @NotBlank(message = "Department is required") String department,
            @NotNull(message = "Admission Year is required") @Min(value = 2015, message = "Admission Year must be 2015 or later") @Max(value = 2035, message = "Enter a valid Admission Year") Integer admissionYear,
            @NotNull(message = "Semester is required") @Min(value = 1, message = "Semester must be between 1 and 8") @Max(value = 8, message = "Semester must be between 1 and 8") Integer semester
    ) {}

    public record LoginRequest(
            @JsonAlias({"email", "usn", "emailOrUsn"})
            @NotBlank(message = "College Email ID or USN is required") String identifier,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record UpdatePreferencesRequest(boolean allowCrossDepartmentFeed) {}

    public record UpdateProfileRequest(
            @Size(min = 2, max = 120, message = "Full name must be 2–120 characters") String name,
            @Min(value = 1, message = "Semester must be between 1 and 8") @Max(value = 8, message = "Semester must be between 1 and 8") Integer semester,
            @Min(value = 2015, message = "Admission Year must be 2015 or later") @Max(value = 2035, message = "Enter a valid Admission Year") Integer admissionYear
    ) {}

    public record UserDTO(
            Long id,
            String usn,
            String name,
            String department,
            String departmentName,
            Integer admissionYear,
            Integer semester,
            String collegeName,
            String email,
            String role,
            boolean allowCrossDepartmentFeed,
            boolean crossDepartmentAllowedByDepartment,
            Integer exchangeCredits
    ) {}

    public record AuthResponse(String token, UserDTO user) {}
}
