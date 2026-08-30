package com.mantis.tt.service;

import com.mantis.tt.Comment;
import com.mantis.tt.Ticket;
import com.mantis.tt.User;
import com.mantis.tt.dto.CommentCreateRequest;
import com.mantis.tt.dto.CommentDTO;
import com.mantis.tt.dto.CommentUpdateRequest;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.CommentRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class CommentService {

    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Ajouter un commentaire à un ticket
     */
    public CommentDTO addCommentToTicket(Long ticketId, CommentCreateRequest request, Long authorId) {
        if (ticketId == null || ticketId <= 0 || authorId == null || authorId <= 0) {
            throw new IllegalArgumentException("Ticket ID and author ID are required");
        }
        if (request == null || request.getContent() == null || request.getContent().isBlank()) {
            throw new IllegalArgumentException("Comment content is required");
        }

        log.info("Adding comment to ticket: {}", ticketId);

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));

        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + authorId));

        if (Boolean.TRUE.equals(request.getIsInternal()) && !author.isAdmin()) {
            throw new AccessDeniedException("Only privileged users can create internal comments");
        }

        Comment comment = Comment.builder()
                .content(request.getContent())
                .isInternal(request.getIsInternal() != null ? request.getIsInternal() : false)
                .ticket(ticket)
                .author(author)
                .build();

        Comment savedComment = commentRepository.save(comment);
        log.info("Comment added successfully: {}", savedComment.getId());

        return mapToDTO(savedComment);
    }

    /**
     * Récupérer un commentaire par ID
     */
    public CommentDTO getCommentById(Long id, User currentUser) {
        log.debug("Getting comment by ID: {}", id);
        Comment comment = commentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found: " + id));
        assertCanAccessComment(comment, currentUser);
        return mapToDTO(comment);
    }

    /**
     * Lister les commentaires d'un ticket
     */
    public List<CommentDTO> getCommentsByTicket(Long ticketId, User currentUser) {
        log.debug("Getting comments for ticket: {}", ticketId);
        assertCanAccessTicket(ticketId, currentUser);
        return commentRepository.findByTicketId(ticketId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Lister les commentaires publics d'un ticket
     */
    public List<CommentDTO> getPublicCommentsByTicket(Long ticketId, User currentUser) {
        log.debug("Getting public comments for ticket: {}", ticketId);
        assertCanAccessTicket(ticketId, currentUser);
        return commentRepository.findPublicComments(ticketId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    /**
     * Supprimer un commentaire
     */
    public void deleteComment(Long ticketId, Long commentId, User currentUser) {
        if (ticketId == null || ticketId <= 0 || commentId == null || commentId <= 0) {
            throw new IllegalArgumentException("Ticket ID and comment ID are required");
        }

        log.info("Deleting comment: {}", commentId);
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found: " + commentId));
        if (!comment.getTicket().getId().equals(ticketId)) {
            throw new IllegalArgumentException("Comment does not belong to ticket " + ticketId);
        }
        if (currentUser == null) {
            throw new AccessDeniedException("Access denied");
        }
        if (!currentUser.isAdmin() && !currentUser.hasRole("PROJECT_MANAGER")
                && (comment.getAuthor() == null || !comment.getAuthor().getId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("Access denied to delete comment");
        }
        commentRepository.delete(comment);
        log.info("Comment deleted successfully");
    }

    public CommentDTO updateComment(Long ticketId, Long commentId, CommentUpdateRequest request, User currentUser) {
        if (ticketId == null || ticketId <= 0 || commentId == null || commentId <= 0) {
            throw new IllegalArgumentException("Ticket ID and comment ID are required");
        }
        if (request == null) {
            throw new IllegalArgumentException("Comment update payload is required");
        }
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found: " + commentId));
        if (!comment.getTicket().getId().equals(ticketId)) {
            throw new IllegalArgumentException("Comment does not belong to ticket " + ticketId);
        }
        if (currentUser == null || (!currentUser.isAdmin() && !comment.getAuthor().getId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("Access denied to update comment");
        }
        if (request.getContent() != null && !request.getContent().isBlank()) {
            comment.setContent(request.getContent());
        }
        if (request.getIsInternal() != null) {
            if (!currentUser.isAdmin() && request.getIsInternal()) {
                throw new AccessDeniedException("Only privileged users can set internal comments");
            }
            comment.setIsInternal(request.getIsInternal());
        }
        return mapToDTO(commentRepository.save(comment));
    }

    /**
     * Convertir Comment en CommentDTO
     */
    private CommentDTO mapToDTO(Comment comment) {
        return CommentDTO.builder()
                .id(comment.getId())
                .content(comment.getContent())
                .isInternal(comment.getIsInternal())
                .ticketId(comment.getTicket().getId())
                .authorId(comment.getAuthor().getId())
                .authorName(comment.getAuthor().getUsername())
                .createdAt(comment.getCreatedAt())
                .build();
    }

    private void assertCanAccessTicket(Long ticketId, User currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Access denied");
        }
        if (currentUser.isAdmin()) {
            return;
        }
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        if (ticket.getReporter() != null && ticket.getReporter().getId().equals(currentUser.getId())) {
            return;
        }
        if (ticket.getAssignee() != null && ticket.getAssignee().getId().equals(currentUser.getId())) {
            return;
        }
        if (ticket.getProject() != null && ticket.getProject().isMember(currentUser)) {
            return;
        }
        throw new AccessDeniedException("Access denied to ticket " + ticketId);
    }

    private void assertCanAccessComment(Comment comment, User currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Access denied");
        }
        if (currentUser.isAdmin()) {
            return;
        }
        if (comment.getAuthor() != null && comment.getAuthor().getId().equals(currentUser.getId())) {
            return;
        }
        assertCanAccessTicket(comment.getTicket().getId(), currentUser);
    }
}