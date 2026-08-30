package com.mantis.tt.controller;

import com.mantis.tt.SecurityEvent;
import com.mantis.tt.User;
import com.mantis.tt.dto.LoginRequest;
import com.mantis.tt.dto.LoginResponse;
import com.mantis.tt.dto.PasswordResetConfirmRequest;
import com.mantis.tt.dto.PasswordResetRequest;
import com.mantis.tt.repository.UserRepository;
import com.mantis.tt.security.JwtProvider;
import com.mantis.tt.security.LoginAttemptService;
import com.mantis.tt.service.SecurityEventService;
import com.mantis.tt.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/auth")
@Slf4j
@Tag(name = "Authentication", description = "Authentification JWT et gestion des sessions")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtProvider jwtProvider;

    @Autowired
    private UserService userService;

    @Autowired
    private SecurityEventService securityEventService;

    @Autowired
    private LoginAttemptService loginAttemptService;

    @Value("${app.jwt.expiration:86400000}")
    private long jwtExpirationMs;

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Authentification", description = "Retourne un JWT Bearer. Compte dev: admin / admin123")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest loginRequest,
            HttpServletRequest httpRequest) {
        if (loginRequest == null || loginRequest.getUsername() == null || loginRequest.getUsername().isBlank()
                || loginRequest.getPassword() == null || loginRequest.getPassword().isBlank()) {
            throw new IllegalArgumentException("Username and password are required");
        }

        String clientIp = resolveClientIp(httpRequest);
        String attemptKey = loginRequest.getUsername().toLowerCase() + ":" + clientIp;

        if (loginAttemptService.isBlocked(attemptKey)) {
            securityEventService.logEvent(SecurityEvent.TYPE_LOGIN_BLOCKED,
                    loginRequest.getUsername(), clientIp, "Too many failed attempts");
            throw new IllegalArgumentException("Account temporarily locked. Try again in "
                    + loginAttemptService.secondsUntilUnblock(attemptKey) + " seconds.");
        }

        log.info("Login attempt for username: {}", loginRequest.getUsername());

        User user = userRepository.findByUsername(loginRequest.getUsername()).orElse(null);

        if (user == null || !passwordEncoder.matches(loginRequest.getPassword(), user.getPasswordHash())) {
            loginAttemptService.loginFailed(attemptKey);
            securityEventService.logEvent(SecurityEvent.TYPE_LOGIN_FAILURE,
                    loginRequest.getUsername(), clientIp, "Invalid credentials");
            throw new IllegalArgumentException("Invalid username or password");
        }

        if (!"ACTIVE".equals(user.getStatus())) {
            securityEventService.logEvent(SecurityEvent.TYPE_LOGIN_FAILURE,
                    loginRequest.getUsername(), clientIp, "Account inactive");
            throw new IllegalArgumentException("User account is not active");
        }

        loginAttemptService.loginSucceeded(attemptKey);
        securityEventService.logEvent(SecurityEvent.TYPE_LOGIN_SUCCESS,
                user.getUsername(), clientIp, "Login successful");

        String token = jwtProvider.generateToken(user.getUsername());
        userService.updateLastLogin(user.getUsername());
        log.info("Login successful for user: {}", loginRequest.getUsername());

        Set<String> roleNames = user.getRoles().stream()
                .map(r -> r.getName() != null ? r.getName() : "USER")
                .collect(Collectors.toSet());

        LoginResponse response = LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresIn(jwtExpirationMs / 1000L)
                .userId(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .roles(roleNames)
                .build();

        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    @Operation(summary = "Déconnexion", description = "JWT stateless — le client doit supprimer le token")
    public ResponseEntity<Map<String, String>> logout() {
        log.info("Logout requested (token invalidation is client-side)");
        return ResponseEntity.ok(Map.of(
                "message", "Logged out successfully. Please discard your JWT token.",
                "status", "success"
        ));
    }

    @PostMapping("/password-reset/request")
    @SecurityRequirements
    @Operation(summary = "Demander réinitialisation mot de passe")
    public ResponseEntity<Map<String, String>> requestPasswordReset(
            @Valid @RequestBody PasswordResetRequest request,
            HttpServletRequest httpRequest) {
        log.info("Password reset requested for email: {}", request.getEmail());
        try {
            String token = userService.requestPasswordReset(request.getEmail());
            securityEventService.logEvent(SecurityEvent.TYPE_PASSWORD_RESET_REQUEST,
                    request.getEmail(), resolveClientIp(httpRequest), "Reset token issued");
            return ResponseEntity.ok(Map.of(
                    "message", "If an account with this email exists, a reset link has been sent.",
                    "resetToken", token,
                    "note", "In production this would be sent via email. Returned here for development/testing only."
            ));
        } catch (Exception ex) {
            // Do not reveal whether email exists (BF-AUTH-002)
            return ResponseEntity.ok(Map.of(
                    "message", "If an account with this email exists, a reset link has been sent."
            ));
        }
    }

    @PostMapping("/password-reset/confirm")
    @SecurityRequirements
    @Operation(summary = "Confirmer réinitialisation mot de passe")
    public ResponseEntity<Map<String, String>> confirmPasswordReset(
            @Valid @RequestBody PasswordResetConfirmRequest request,
            HttpServletRequest httpRequest) {
        userService.confirmPasswordReset(request.getToken(), request.getNewPassword());
        securityEventService.logEvent(SecurityEvent.TYPE_PASSWORD_RESET_SUCCESS,
                null, resolveClientIp(httpRequest), "Password reset completed");
        return ResponseEntity.ok(Map.of(
                "message", "Password has been reset successfully. You can now login with your new password.",
                "status", "success"
        ));
    }

    @GetMapping("/health")
    @SecurityRequirements
    @Operation(summary = "Health check auth")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Auth service is running");
    }

    @GetMapping("/status")
    @SecurityRequirements
    @Operation(summary = "Statut du service auth")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(Map.of(
                "service", "mantis-tt-auth",
                "status", "UP",
                "authentication", "JWT-based",
                "defaultAdmin", Map.of(
                        "username", "admin",
                        "note", "Default credentials are admin / admin123. CHANGE THEM IN PRODUCTION."
                )
        ));
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
