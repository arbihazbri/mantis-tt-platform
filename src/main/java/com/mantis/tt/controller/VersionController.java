package com.mantis.tt.controller;

import com.mantis.tt.User;
import com.mantis.tt.dto.VersionCreateRequest;
import com.mantis.tt.dto.VersionDTO;
import com.mantis.tt.dto.VersionUpdateRequest;
import com.mantis.tt.service.VersionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/versions")
@RequiredArgsConstructor
@Tag(name = "Versions", description = "Gestion des versions/releases projet (BF-PROJECT-011 à 013)")
public class VersionController {

    private final VersionService versionService;

    private User resolveUser(Authentication auth) {
        return (User) auth.getPrincipal();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN') or hasRole('PROJECT_MANAGER')")
    @Operation(summary = "Créer une version")
    public ResponseEntity<VersionDTO> create(@Valid @RequestBody VersionCreateRequest req, Authentication auth) {
        return new ResponseEntity<>(versionService.createVersion(req, resolveUser(auth)), HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une version")
    public ResponseEntity<VersionDTO> getById(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(versionService.getVersionById(id, resolveUser(auth)));
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "Liste versions d'un projet")
    public ResponseEntity<List<VersionDTO>> getByProject(
            @PathVariable Long projectId,
            @RequestParam(required = false, defaultValue = "false") Boolean activeOnly,
            Authentication auth) {
        return ResponseEntity.ok(versionService.getVersionsByProject(projectId, activeOnly, resolveUser(auth)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('PROJECT_MANAGER')")
    @Operation(summary = "Modifier une version")
    public ResponseEntity<VersionDTO> update(@PathVariable Long id,
                                             @Valid @RequestBody VersionUpdateRequest req,
                                             Authentication auth) {
        return ResponseEntity.ok(versionService.updateVersion(id, req, resolveUser(auth)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('PROJECT_MANAGER')")
    @Operation(summary = "Supprimer une version (sans tickets associés)")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        versionService.deleteVersion(id, resolveUser(auth));
        return ResponseEntity.noContent().build();
    }
}
