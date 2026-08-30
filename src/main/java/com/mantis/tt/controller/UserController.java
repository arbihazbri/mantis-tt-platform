package com.mantis.tt.controller;

import com.mantis.tt.User;
import com.mantis.tt.dto.*;
import com.mantis.tt.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users")
@Slf4j
@Tag(name = "Users", description = "Gestion des comptes utilisateurs")
public class UserController {

    @Autowired
    private UserService userService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Créer un utilisateur")
    public ResponseEntity<UserDTO> createUser(@Valid @RequestBody UserCreateRequest request) {
        log.info("POST /api/users - Creating user: {}", request.getUsername());
        UserDTO userDTO = userService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(userDTO);
    }

    @GetMapping("/me")
    @Operation(summary = "Mon profil")
    public ResponseEntity<UserWithRolesDTO> getMe(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(userService.getOwnProfile(currentUser));
    }

    @PatchMapping("/me")
    @Operation(summary = "Mettre à jour mon profil")
    public ResponseEntity<UserWithRolesDTO> updateMe(
            @Valid @RequestBody UserProfileUpdateRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(userService.updateOwnProfile(currentUser.getId(), request, currentUser));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Utilisateur par ID")
    public ResponseEntity<UserWithRolesDTO> getUserById(@PathVariable Long id) {
        log.info("GET /api/users/{} - Getting user by ID", id);
        return ResponseEntity.ok(userService.getUserWithRolesById(id));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Rechercher / lister les utilisateurs (paginé)")
    public ResponseEntity<Page<UserWithRolesDTO>> searchUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        log.info("GET /api/users - Search users keyword={} status={} role={}", keyword, status, role);
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(userService.searchUsers(keyword, status, role, pageable));
    }

    @GetMapping("/username/{username}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Utilisateur par username")
    public ResponseEntity<UserDTO> getUserByUsername(@PathVariable String username) {
        log.info("GET /api/users/username/{} - Getting user by username", username);
        return ResponseEntity.ok(userService.getUserByUsername(username));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Modifier un utilisateur")
    public ResponseEntity<UserDTO> updateUser(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest request) {
        log.info("PATCH /api/users/{} - Updating user", id);
        return ResponseEntity.ok(userService.updateUser(id, request));
    }

    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Désactiver un utilisateur")
    public ResponseEntity<UserDTO> deactivateUser(@PathVariable Long id) {
        log.info("PATCH /api/users/{}/deactivate - Deactivating user", id);
        return ResponseEntity.ok(userService.deactivateUser(id));
    }

    @PatchMapping("/{id}/activate")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Activer un utilisateur")
    public ResponseEntity<UserDTO> activateUser(@PathVariable Long id) {
        log.info("PATCH /api/users/{}/activate - Activating user", id);
        return ResponseEntity.ok(userService.activateUser(id));
    }

    @PostMapping("/{id}/roles/{roleName}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Attribuer un rôle")
    public ResponseEntity<UserWithRolesDTO> assignRole(
            @PathVariable Long id,
            @PathVariable String roleName) {
        log.info("POST /api/users/{}/roles/{} - Assigning role", id, roleName);
        return ResponseEntity.ok(userService.assignRoleToUser(id, roleName.toUpperCase()));
    }

    @DeleteMapping("/{id}/roles/{roleName}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Retirer un rôle")
    public ResponseEntity<UserWithRolesDTO> removeRole(
            @PathVariable Long id,
            @PathVariable String roleName) {
        log.info("DELETE /api/users/{}/roles/{} - Removing role", id, roleName);
        return ResponseEntity.ok(userService.removeRoleFromUser(id, roleName.toUpperCase()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Supprimer un utilisateur (désactivation)")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
