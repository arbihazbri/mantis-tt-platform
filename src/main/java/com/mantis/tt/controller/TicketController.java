package com.mantis.tt.controller;

import com.mantis.tt.dto.TicketCreateRequest;
import com.mantis.tt.dto.TicketDTO;
import com.mantis.tt.dto.TicketResolveRequest;
import com.mantis.tt.dto.TicketUpdateRequest;
import com.mantis.tt.TicketHistory;
import com.mantis.tt.repository.TicketHistoryRepository;
import com.mantis.tt.service.TicketService;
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

import java.util.Map;

@RestController
@RequestMapping("/tickets")
@Slf4j
@Tag(name = "Tickets", description = "Cycle de vie des tickets (création, affectation, résolution, clôture)")
public class TicketController {

    @Autowired
    private TicketService ticketService;

    @Autowired
    private TicketHistoryRepository ticketHistoryRepository;

    /**
     * Créer un ticket - POST /api/tickets
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER','REPORTER')")
    @Operation(summary = "Créer un ticket", description = "UC-01 — Création d'un ticket dans un projet")
    public ResponseEntity<TicketDTO> createTicket(@Valid @RequestBody TicketCreateRequest request, Authentication authentication) {
        log.info("POST /api/tickets - Creating ticket: {}", request.getTitle());
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        TicketDTO ticketDTO = ticketService.createTicket(request, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketDTO);
    }

    /**
     * Récupérer un ticket - GET /api/tickets/{id}
     */
    @GetMapping("/{id}")
    @Operation(summary = "Consulter un ticket", description = "UC-02 — Détail d'un ticket par ID")
    public ResponseEntity<TicketDTO> getTicketById(@PathVariable Long id, Authentication authentication) {
        log.info("GET /api/tickets/{} - Getting ticket by ID", id);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        TicketDTO ticketDTO = ticketService.getTicketById(id, currentUser);
        return ResponseEntity.ok(ticketDTO);
    }

    /**
     * Lister tickets d'un projet - GET /api/tickets/project/{projectId}
     */
    @GetMapping("/project/{projectId}")
    @Operation(summary = "Tickets d'un projet", description = "Liste paginée des tickets d'un projet")
    public ResponseEntity<Page<TicketDTO>> getTicketsByProject(
            @PathVariable Long projectId,
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("GET /api/tickets/project/{} - Getting tickets for project", projectId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        Pageable pageable = PageRequest.of(page, size);
        Page<TicketDTO> tickets = ticketService.getTicketsByProject(projectId, currentUser, pageable);
        return ResponseEntity.ok(tickets);
    }

    /**
     * Lister tickets assignés - GET /api/tickets/assignee/{assigneeId}
     */
    @GetMapping("/assignee/{assigneeId}")
    @Operation(summary = "Tickets assignés", description = "Liste paginée des tickets assignés à un utilisateur")
    public ResponseEntity<Page<TicketDTO>> getTicketsByAssignee(
            @PathVariable Long assigneeId,
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("GET /api/tickets/assignee/{} - Getting tickets for assignee", assigneeId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        Pageable pageable = PageRequest.of(page, size);
        Page<TicketDTO> tickets = ticketService.getTicketsByAssignee(assigneeId, currentUser, pageable);
        return ResponseEntity.ok(tickets);
    }

    /**
     * Changer le statut - PATCH /api/tickets/{id}/status
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER')")
    @Operation(summary = "Changer le statut", description = "Transitions: NEW → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED")
    public ResponseEntity<TicketDTO> updateTicketStatus(
            @PathVariable Long id,
            @RequestParam String status,
            Authentication authentication) {
        log.info("PATCH /api/tickets/{}/status - Updating status to: {}", id, status);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        TicketDTO ticketDTO = ticketService.updateTicketStatus(id, status, currentUser);
        return ResponseEntity.ok(ticketDTO);
    }

    /**
     * Assigner un ticket - PATCH /api/tickets/{id}/assign
     */
    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Affecter un ticket", description = "UC-04 — Affectation à un intervenant technique")
    public ResponseEntity<TicketDTO> assignTicket(
            @PathVariable Long id,
            @RequestParam Long assigneeId,
            Authentication authentication) {
        log.info("PATCH /api/tickets/{}/assign - Assigning to user: {}", id, assigneeId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        TicketDTO ticketDTO = ticketService.assignTicketToUser(id, assigneeId, currentUser);
        return ResponseEntity.ok(ticketDTO);
    }

    /**
     * Mettre à jour un ticket - PATCH /api/tickets/{id}
     */
    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER')")
    @Operation(summary = "Modifier un ticket", description = "UC-03 — Mise à jour titre, description, priorité, sévérité, catégorie")
    public ResponseEntity<TicketDTO> updateTicket(
            @PathVariable Long id,
            @Valid @RequestBody TicketUpdateRequest request,
            Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(ticketService.updateTicket(id, request, currentUser));
    }

    /**
     * Recherche multi-critères de tickets - GET /api/tickets/search
     */
    @GetMapping("/search")
    @Operation(summary = "Recherche multi-critères", description = "Filtrage par mot-clé, projet, statut, priorité, sévérité, type, reporter, assigné, catégorie")
    public ResponseEntity<Page<TicketDTO>> searchTickets(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long reporterId,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) Long categoryId,
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("GET /api/tickets/search - Advanced search");
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        Pageable pageable = PageRequest.of(page, size);
        Page<TicketDTO> tickets = ticketService.searchTickets(
                keyword, projectId, status, priority, severity, type, reporterId, assigneeId, categoryId, currentUser, pageable);
        return ResponseEntity.ok(tickets);
    }

    /**
     * Statistiques tickets d'un projet - GET /api/tickets/project/{projectId}/stats
     */
    @GetMapping("/project/{projectId}/stats")
    @Operation(summary = "Statistiques tickets projet")
    public ResponseEntity<Map<String, Long>> getProjectTicketStats(
            @PathVariable Long projectId,
            @RequestParam(required = false) String status,
            Authentication authentication) {
        log.info("GET /api/tickets/project/{}/stats", projectId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        long count = ticketService.countTicketsByProject(projectId, status, currentUser);
        String key = status != null ? "count_" + status.toLowerCase() : "total";
        return ResponseEntity.ok(Map.of(key, count));
    }

    @PatchMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER')")
    @Operation(summary = "Résoudre un ticket", description = "UC-05 — Résolution avec type (FIXED, WONTFIX, DUPLICATE, etc.)")
    public ResponseEntity<TicketDTO> resolveTicket(
            @PathVariable Long id,
            @Valid @RequestBody TicketResolveRequest request,
            Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(ticketService.resolveTicket(id, request, currentUser));
    }

    @PatchMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER')")
    @Operation(summary = "Clôturer un ticket", description = "UC-06 — Clôture d'un ticket résolu")
    public ResponseEntity<TicketDTO> closeTicket(@PathVariable Long id, Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(ticketService.closeTicket(id, currentUser));
    }

    @PatchMapping("/{id}/reopen")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER')")
    @Operation(summary = "Rouvrir un ticket", description = "UC-07 — Réouverture d'un ticket clôturé ou résolu")
    public ResponseEntity<TicketDTO> reopenTicket(@PathVariable Long id, Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(ticketService.reopenTicket(id, currentUser));
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER','REPORTER')")
    @Operation(summary = "Historique du ticket", description = "UC-08 — Audit trail des changements")
    public ResponseEntity<java.util.List<com.mantis.tt.dto.TicketHistoryDTO>> getTicketHistory(@PathVariable Long id, Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        ticketService.getTicketById(id, currentUser);
        return ResponseEntity.ok(
                ticketHistoryRepository.findByTicketIdOrderByChangedAtAsc(id).stream()
                        .map(h -> com.mantis.tt.dto.TicketHistoryDTO.builder()
                                .id(h.getId())
                                .fieldName(h.getFieldName())
                                .oldValue(h.getOldValue())
                                .newValue(h.getNewValue())
                                .changedAt(h.getChangedAt())
                                .ticketId(h.getTicket().getId())
                                .changedById(h.getChangedBy() != null ? h.getChangedBy().getId() : null)
                                .changedByName(h.getChangedBy() != null ? h.getChangedBy().getFullName() : null)
                                .build())
                        .collect(java.util.stream.Collectors.toList())
        );
    }
}