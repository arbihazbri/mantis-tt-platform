package com.mantis.tt.controller;

import com.mantis.tt.User;
import com.mantis.tt.dto.TicketRelationCreateRequest;
import com.mantis.tt.dto.TicketRelationDTO;
import com.mantis.tt.service.TicketRelationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/tickets/{ticketId}/relations")
@RequiredArgsConstructor
@Tag(name = "Ticket Relations", description = "Relations entre tickets (§2.11.7, BF-TICKET-020)")
public class TicketRelationController {

    private final TicketRelationService ticketRelationService;

    private User resolveUser(Authentication auth) {
        return (User) auth.getPrincipal();
    }

    @PostMapping
    @Operation(summary = "Créer une relation depuis ticketId vers un autre ticket",
            description = "Types: DEPENDS_ON / BLOCKS / RELATED_TO / DUPLICATE_OF / SUBTASK_OF")
    public ResponseEntity<TicketRelationDTO> create(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketRelationCreateRequest req,
            Authentication auth) {
        if (req.getSourceTicketId() == null) {
            req.setSourceTicketId(ticketId);
        }
        return new ResponseEntity<>(ticketRelationService.createRelation(req, resolveUser(auth)), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Récupérer toutes les relations (entrantes et sortantes) d'un ticket")
    public ResponseEntity<List<TicketRelationDTO>> listAll(@PathVariable Long ticketId, Authentication auth) {
        return ResponseEntity.ok(ticketRelationService.getRelationsForTicket(ticketId, resolveUser(auth)));
    }

    @GetMapping("/outgoing")
    @Operation(summary = "Relations sortantes: ticketId -> autres")
    public ResponseEntity<List<TicketRelationDTO>> listOutgoing(@PathVariable Long ticketId, Authentication auth) {
        return ResponseEntity.ok(ticketRelationService.getOutgoingRelations(ticketId, resolveUser(auth)));
    }

    @GetMapping("/incoming")
    @Operation(summary = "Relations entrantes: autres -> ticketId")
    public ResponseEntity<List<TicketRelationDTO>> listIncoming(@PathVariable Long ticketId, Authentication auth) {
        return ResponseEntity.ok(ticketRelationService.getIncomingRelations(ticketId, resolveUser(auth)));
    }

    @DeleteMapping
    @Operation(summary = "Supprimer une relation cible par (targetId, type)")
    public ResponseEntity<Void> delete(
            @PathVariable Long ticketId,
            @RequestParam Long targetId,
            @RequestParam String type,
            Authentication auth) {
        ticketRelationService.deleteRelation(ticketId, targetId, type, resolveUser(auth));
        return ResponseEntity.noContent().build();
    }
}
