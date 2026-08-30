package com.mantis.tt.controller;

import com.mantis.tt.dto.CommentCreateRequest;
import com.mantis.tt.dto.CommentDTO;
import com.mantis.tt.dto.CommentUpdateRequest;
import com.mantis.tt.service.CommentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/tickets/{ticketId}/comments")
@Slf4j
@Tag(name = "Comments", description = "Commentaires et collaboration autour des tickets")
public class CommentController {

    @Autowired
    private CommentService commentService;

    /**
     * Ajouter un commentaire - POST /api/tickets/{ticketId}/comments
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER','REPORTER')")
    @Operation(summary = "Ajouter un commentaire")
    public ResponseEntity<CommentDTO> addComment(
            @PathVariable Long ticketId,
            @Valid @RequestBody CommentCreateRequest request,
            Authentication authentication) {
        log.info("POST /api/tickets/{}/comments - Adding comment", ticketId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        CommentDTO commentDTO = commentService.addCommentToTicket(ticketId, request, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(commentDTO);
    }

    /**
     * Lister les commentaires - GET /api/tickets/{ticketId}/comments
     */
    @GetMapping
    @Operation(summary = "Lister tous les commentaires")
    public ResponseEntity<List<CommentDTO>> getComments(@PathVariable Long ticketId, Authentication authentication) {
        log.info("GET /api/tickets/{}/comments - Getting comments", ticketId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        List<CommentDTO> comments = commentService.getCommentsByTicket(ticketId, currentUser);
        return ResponseEntity.ok(comments);
    }

    @GetMapping("/{commentId}")
    @Operation(summary = "Commentaire par ID")
    public ResponseEntity<CommentDTO> getCommentById(
            @PathVariable Long ticketId,
            @PathVariable Long commentId,
            Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(commentService.getCommentById(commentId, currentUser));
    }

    /**
     * Lister les commentaires publics - GET /api/tickets/{ticketId}/comments/public
     */
    @GetMapping("/public")
    @Operation(summary = "Commentaires publics", description = "Exclut les commentaires internes (isInternal=true)")
    public ResponseEntity<List<CommentDTO>> getPublicComments(@PathVariable Long ticketId, Authentication authentication) {
        log.info("GET /api/tickets/{}/comments/public - Getting public comments", ticketId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        List<CommentDTO> comments = commentService.getPublicCommentsByTicket(ticketId, currentUser);
        return ResponseEntity.ok(comments);
    }

    /**
     * Supprimer un commentaire - DELETE /api/tickets/{ticketId}/comments/{commentId}
     */
    @DeleteMapping("/{commentId}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Supprimer un commentaire")
    public ResponseEntity<Void> deleteComment(
            @PathVariable Long ticketId,
            @PathVariable Long commentId,
            Authentication authentication) {
        log.info("DELETE /api/tickets/{}/comments/{} - Deleting comment", ticketId, commentId);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        commentService.deleteComment(ticketId, commentId, currentUser);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{commentId}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER','REPORTER')")
    @Operation(summary = "Modifier un commentaire")
    public ResponseEntity<CommentDTO> updateComment(
            @PathVariable Long ticketId,
            @PathVariable Long commentId,
            @Valid @RequestBody CommentUpdateRequest request,
            Authentication authentication) {
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(commentService.updateComment(ticketId, commentId, request, currentUser));
    }
}