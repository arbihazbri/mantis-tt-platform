package com.mantis.tt.controller;

import com.mantis.tt.dto.ProjectAddMemberRequest;
import com.mantis.tt.dto.ProjectCreateRequest;
import com.mantis.tt.dto.ProjectDTO;
import com.mantis.tt.dto.ProjectMemberDTO;
import com.mantis.tt.dto.ProjectUpdateRequest;
import com.mantis.tt.service.ProjectService;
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

import java.util.List;

@RestController
@RequestMapping("/projects")
@Slf4j
@Tag(name = "Projects", description = "Gestion des projets et membres")
public class ProjectController {

    @Autowired
    private ProjectService projectService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Créer un projet")
    public ResponseEntity<ProjectDTO> createProject(@Valid @RequestBody ProjectCreateRequest request, Authentication authentication) {
        log.info("POST /api/projects - Creating project: {}", request.getName());
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        ProjectDTO projectDTO = projectService.createProject(request, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(projectDTO);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Projet par ID (avec membres)")
    public ResponseEntity<ProjectDTO> getProjectById(@PathVariable Long id, Authentication authentication) {
        log.info("GET /api/projects/{} - Getting project by ID", id);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        ProjectDTO projectDTO = projectService.getProjectById(id, currentUser);
        return ResponseEntity.ok(projectDTO);
    }

    @GetMapping
    @Operation(summary = "Lister / rechercher les projets")
    public ResponseEntity<?> getProjects(
            Authentication authentication,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();

        if (page != null) {
            Pageable pageable = PageRequest.of(page, size != null ? size : 20);
            Page<ProjectDTO> projects = projectService.searchProjects(keyword, status, currentUser, pageable);
            return ResponseEntity.ok(projects);
        }

        log.info("GET /api/projects - Getting all active projects");
        List<ProjectDTO> projects = projectService.getAllActiveProjects(currentUser);
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/identifier/{identifier}")
    @Operation(summary = "Projet par identifiant")
    public ResponseEntity<ProjectDTO> getProjectByIdentifier(@PathVariable String identifier, Authentication authentication) {
        log.info("GET /api/projects/identifier/{} - Getting project by identifier", identifier);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        ProjectDTO projectDTO = projectService.getProjectByIdentifier(identifier, currentUser);
        return ResponseEntity.ok(projectDTO);
    }

    @GetMapping("/{projectId}/members")
    @Operation(summary = "Lister les membres d'un projet")
    public ResponseEntity<List<ProjectMemberDTO>> getProjectMembers(
            @PathVariable Long projectId,
            Authentication authentication) {
        log.info("GET /api/projects/{}/members", projectId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(projectService.getProjectMembers(projectId, currentUser));
    }

    @PostMapping("/{projectId}/members")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Ajouter un membre avec rôle projet (BF-PROJECT-004)")
    public ResponseEntity<ProjectDTO> addMemberWithRole(
            @PathVariable Long projectId,
            @Valid @RequestBody ProjectAddMemberRequest request) {
        log.info("POST /api/projects/{}/members - Adding member {}", projectId, request.getUserId());
        ProjectDTO projectDTO = projectService.addMemberToProject(projectId, request);
        return ResponseEntity.ok(projectDTO);
    }

    @PostMapping("/{projectId}/members/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Ajouter un membre (rôle DEVELOPER par défaut)")
    public ResponseEntity<ProjectDTO> addMemberToProject(
            @PathVariable Long projectId,
            @PathVariable Long userId) {
        log.info("POST /api/projects/{}/members/{} - Adding member", projectId, userId);
        ProjectDTO projectDTO = projectService.addMemberToProject(projectId, userId);
        return ResponseEntity.ok(projectDTO);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Modifier un projet")
    public ResponseEntity<ProjectDTO> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectUpdateRequest request,
            Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(projectService.updateProject(id, request, currentUser));
    }

    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Archiver un projet")
    public ResponseEntity<ProjectDTO> archiveProject(@PathVariable Long id, Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(projectService.archiveProject(id, currentUser));
    }

    @DeleteMapping("/{id}/members/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Retirer un membre")
    public ResponseEntity<ProjectDTO> removeMemberFromProject(
            @PathVariable Long id,
            @PathVariable Long userId,
            Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(projectService.removeMemberFromProject(id, userId, currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Supprimer un projet archivé sans tickets ouverts")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }
}
