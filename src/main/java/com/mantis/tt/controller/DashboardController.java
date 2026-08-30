package com.mantis.tt.controller;

import com.mantis.tt.service.StatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/dashboard")
@Slf4j
@Tag(name = "Dashboard", description = "Tableaux de bord et indicateurs de performance")
public class DashboardController {

    @Autowired
    private StatsService statsService;

    /**
     * Dashboard global - GET /api/dashboard/global
     * Vue d'ensemble pour l'utilisateur connecté
     */
    @GetMapping("/global")
    @Operation(summary = "Dashboard global", description = "Vue d'ensemble pour l'utilisateur connecté")
    public ResponseEntity<Map<String, Object>> getGlobalDashboard(Authentication authentication) {
        log.info("GET /api/dashboard/global");
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(statsService.getGlobalDashboard(currentUser));
    }

    /**
     * Dashboard projet - GET /api/dashboard/projects/{projectId}
     * Statistiques détaillées par projet
     */
    @GetMapping("/projects/{projectId}")
    @Operation(summary = "Dashboard projet", description = "Statistiques détaillées par projet")
    public ResponseEntity<Map<String, Object>> getProjectDashboard(
            @PathVariable Long projectId,
            Authentication authentication) {
        log.info("GET /api/dashboard/projects/{}", projectId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(statsService.getProjectDashboard(projectId, currentUser));
    }
}
