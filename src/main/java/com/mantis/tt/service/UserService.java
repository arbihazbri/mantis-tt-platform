package com.mantis.tt.service;

import com.mantis.tt.*;
import com.mantis.tt.dto.*;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
public class UserService {

    private static final int PASSWORD_RESET_TTL_HOURS = 24;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    public UserDTO createUser(UserCreateRequest request) {
        validateCreateRequest(request);
        log.info("Creating user: {}", request.getUsername());
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username already exists: " + request.getUsername());
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists: " + request.getEmail());
        }
        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .status(User.STATUS_ACTIVE)
                .build();
        User savedUser = userRepository.save(user);
        log.info("User created successfully: {}", savedUser.getId());
        return mapToDTO(savedUser);
    }

    public UserDTO getUserById(Long id) {
        log.debug("Getting user by ID: {}", id);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        return mapToDTO(user);
    }

    public UserWithRolesDTO getUserWithRolesById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        return mapToUserWithRolesDTO(user);
    }

    public UserDTO getUserByUsername(String username) {
        log.debug("Getting user by username: {}", username);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return mapToDTO(user);
    }

    public List<UserDTO> getAllActiveUsers() {
        log.debug("Getting all active users");
        return userRepository.findByStatus(User.STATUS_ACTIVE)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public List<UserWithRolesDTO> getAllUsersWithRoles() {
        return userRepository.findAll().stream()
                .map(this::mapToUserWithRolesDTO)
                .collect(Collectors.toList());
    }

    public Page<UserWithRolesDTO> searchUsers(String keyword, String status, String roleName, Pageable pageable) {
        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("username")), like),
                        cb.like(cb.lower(root.get("email")), like),
                        cb.like(cb.lower(root.get("firstName")), like),
                        cb.like(cb.lower(root.get("lastName")), like)
                ));
            }
            if (status != null && !status.isBlank()) {
                preds.add(cb.equal(root.get("status"), status));
            }
            if (roleName != null && !roleName.isBlank()) {
                query.distinct(true);
                var rolesJoin = root.join("roles");
                preds.add(cb.equal(cb.upper(rolesJoin.get("name")), roleName.toUpperCase()));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        return userRepository.findAll(spec, pageable).map(this::mapToUserWithRolesDTO);
    }

    public UserDTO updateUser(Long userId, UserUpdateRequest request) {
        if (userId == null || userId <= 0) throw new IllegalArgumentException("User ID is required");
        if (request == null) throw new IllegalArgumentException("User update payload is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (request.getUsername() != null && !request.getUsername().isBlank()) {
            if (!request.getUsername().equals(user.getUsername()) && userRepository.existsByUsername(request.getUsername())) {
                throw new IllegalArgumentException("Username already exists: " + request.getUsername());
            }
            user.setUsername(request.getUsername());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            if (!request.getEmail().equals(user.getEmail()) && userRepository.existsByEmail(request.getEmail())) {
                throw new IllegalArgumentException("Email already exists: " + request.getEmail());
            }
            user.setEmail(request.getEmail());
        }
        if (request.getFirstName() != null) user.setFirstName(request.getFirstName());
        if (request.getLastName() != null) user.setLastName(request.getLastName());
        return mapToDTO(userRepository.save(user));
    }

    public UserWithRolesDTO updateOwnProfile(Long userId, UserProfileUpdateRequest request, User currentUser) {
        if (currentUser == null || !currentUser.getId().equals(userId)) {
            throw new AccessDeniedException("Can only update own profile");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (request.getFirstName() != null) user.setFirstName(request.getFirstName());
        if (request.getLastName() != null) user.setLastName(request.getLastName());
        if (request.getNewPassword() != null && !request.getNewPassword().isBlank()) {
            if (request.getCurrentPassword() == null || !passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
                throw new IllegalArgumentException("Current password is incorrect");
            }
            if (request.getNewPassword().length() < 8) {
                throw new IllegalArgumentException("New password must be at least 8 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        }
        return mapToUserWithRolesDTO(userRepository.save(user));
    }

    public UserWithRolesDTO getOwnProfile(User currentUser) {
        if (currentUser == null) throw new ResourceNotFoundException("User not authenticated");
        return mapToUserWithRolesDTO(userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found")));
    }

    public UserDTO deactivateUser(Long userId) {
        if (userId == null || userId <= 0) throw new IllegalArgumentException("User ID is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        user.setStatus(User.STATUS_INACTIVE);
        return mapToDTO(userRepository.save(user));
    }

    public UserDTO activateUser(Long userId) {
        if (userId == null || userId <= 0) throw new IllegalArgumentException("User ID is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        user.setStatus(User.STATUS_ACTIVE);
        return mapToDTO(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long userId) {
        if (userId == null || userId <= 0) throw new IllegalArgumentException("User ID is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if ("admin".equalsIgnoreCase(user.getUsername())) {
            throw new IllegalArgumentException("Cannot delete the default admin account");
        }
        user.setStatus(User.STATUS_INACTIVE);
        userRepository.save(user);
        log.info("User {} deactivated (soft delete)", userId);
    }

    @Transactional
    public UserWithRolesDTO assignRoleToUser(Long userId, String roleName) {
        if (userId == null || userId <= 0) throw new IllegalArgumentException("User ID is required");
        if (roleName == null || roleName.isBlank()) throw new IllegalArgumentException("Role name is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
        user.getRoles().add(role);
        log.info("Assigned role {} to user {}", roleName, userId);
        return mapToUserWithRolesDTO(userRepository.save(user));
    }

    @Transactional
    public UserWithRolesDTO removeRoleFromUser(Long userId, String roleName) {
        if (userId == null || userId <= 0) throw new IllegalArgumentException("User ID is required");
        if (roleName == null || roleName.isBlank()) throw new IllegalArgumentException("Role name is required");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
        user.getRoles().remove(role);
        log.info("Removed role {} from user {}", roleName, userId);
        return mapToUserWithRolesDTO(userRepository.save(user));
    }

    public void updateLastLogin(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setLastLogin(LocalDateTime.now());
            userRepository.save(user);
        });
    }

    @Transactional
    public String requestPasswordReset(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("No account found with email: " + email));

        passwordResetTokenRepository.deleteByUserId(user.getId());

        String token = UUID.randomUUID().toString().replace("-", "");
        passwordResetTokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .token(token)
                .expiresAt(LocalDateTime.now().plusHours(PASSWORD_RESET_TTL_HOURS))
                .used(false)
                .build());

        log.info("Password reset token generated for user {}", user.getUsername());
        return token;
    }

    @Transactional
    public void confirmPasswordReset(String token, String newPassword) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Token is required");
        }
        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters");
        }

        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset token"));

        if (!resetToken.isValid()) {
            throw new IllegalArgumentException("Invalid or expired reset token");
        }

        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);
        log.info("Password reset completed for user {}", user.getUsername());
    }

    private UserDTO mapToDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .lastLogin(user.getLastLogin())
                .build();
    }

    private UserWithRolesDTO mapToUserWithRolesDTO(User user) {
        Set<RoleDTO> roleDTOs = user.getRoles().stream()
                .map(r -> RoleDTO.builder()
                        .id(r.getId())
                        .name(r.getName())
                        .description(r.getDescription())
                        .createdAt(r.getCreatedAt())
                        .updatedAt(r.getUpdatedAt())
                        .build())
                .collect(Collectors.toSet());
        return UserWithRolesDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .lastLogin(user.getLastLogin())
                .roles(roleDTOs)
                .build();
    }

    private void validateCreateRequest(UserCreateRequest request) {
        if (request == null) throw new IllegalArgumentException("User payload is required");
        if (request.getUsername() == null || request.getUsername().isBlank()) {
            throw new IllegalArgumentException("Username is required");
        }
        if (request.getEmail() == null || request.getEmail().isBlank() || !request.getEmail().contains("@")) {
            throw new IllegalArgumentException("A valid email is required");
        }
        if (request.getPassword() == null || request.getPassword().isBlank() || request.getPassword().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters");
        }
    }
}
