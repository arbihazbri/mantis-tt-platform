package com.mantis.tt.service;

import com.mantis.tt.Ticket;
import com.mantis.tt.TicketRelation;
import com.mantis.tt.User;
import com.mantis.tt.dto.TicketRelationCreateRequest;
import com.mantis.tt.dto.TicketRelationDTO;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.TicketRelationRepository;
import com.mantis.tt.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Slf4j
public class TicketRelationService {

    private final TicketRelationRepository relationRepository;
    private final TicketRepository ticketRepository;

    @Transactional
    public TicketRelationDTO createRelation(TicketRelationCreateRequest req, User creator) {
        String normalizedType = normalizeType(req.getRelationType());
        if (!TicketRelation.isValidType(normalizedType)) {
            throw new IllegalArgumentException("Type de relation invalide: " + req.getRelationType());
        }
        Ticket src = ticketRepository.findById(req.getSourceTicketId())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket source " + req.getSourceTicketId() + " introuvable"));
        Ticket tgt = ticketRepository.findById(req.getTargetTicketId())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket cible " + req.getTargetTicketId() + " introuvable"));
        enforceTicketAccess(src, creator);
        enforceTicketAccess(tgt, creator);
        if (src.getId().equals(tgt.getId())) {
            throw new IllegalArgumentException("Impossible de lier un ticket à lui-même");
        }

        if (relationRepository.existsBySourceTicketIdAndTargetTicketIdAndRelationType(
                src.getId(), tgt.getId(), normalizedType)) {
            throw new IllegalArgumentException("Relation identique déjà existante");
        }

        TicketRelation r = TicketRelation.builder()
                .sourceTicket(src)
                .targetTicket(tgt)
                .relationType(normalizedType)
                .createdBy(creator)
                .build();
        r = relationRepository.save(r);
        log.info("Relation créée: {} {} -> {} par {}", normalizedType, src.getId(), tgt.getId(), creator.getUsername());
        return mapToDTO(r);
    }

    @Transactional(readOnly = true)
    public List<TicketRelationDTO> getRelationsForTicket(Long ticketId, User currentUser) {
        Ticket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket introuvable: " + ticketId));
        enforceTicketAccess(t, currentUser);
        List<TicketRelation> rels = relationRepository.findAllRelationsForTicket(ticketId);
        return rels.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TicketRelationDTO> getOutgoingRelations(Long ticketId, User currentUser) {
        Ticket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket introuvable: " + ticketId));
        enforceTicketAccess(t, currentUser);
        return relationRepository.findBySourceTicketId(ticketId).stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TicketRelationDTO> getIncomingRelations(Long ticketId, User currentUser) {
        Ticket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket introuvable: " + ticketId));
        enforceTicketAccess(t, currentUser);
        return relationRepository.findByTargetTicketId(ticketId).stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Transactional
    public void deleteRelation(Long sourceId, Long targetId, String type, User currentUser) {
        String normalized = normalizeType(type);
        TicketRelation r = relationRepository
                .findBySourceTicketIdAndTargetTicketIdAndRelationType(sourceId, targetId, normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Relation introuvable"));
        enforceTicketAccess(r.getSourceTicket(), currentUser);
        relationRepository.delete(r);
        log.info("Relation supprimée: {} {} -> {}", normalized, sourceId, targetId);
    }

    private TicketRelationDTO mapToDTO(TicketRelation r) {
        return TicketRelationDTO.builder()
                .id(r.getId())
                .sourceTicketId(r.getSourceTicket().getId())
                .sourceTicketTitle(r.getSourceTicket().getTitle())
                .targetTicketId(r.getTargetTicket().getId())
                .targetTicketTitle(r.getTargetTicket().getTitle())
                .relationType(r.getRelationType())
                .createdById(r.getCreatedBy() != null ? r.getCreatedBy().getId() : null)
                .createdByName(r.getCreatedBy() != null ? r.getCreatedBy().getFullName() : null)
                .createdAt(r.getCreatedAt())
                .build();
    }

    private String normalizeType(String t) {
        if (t == null) return null;
        return Stream.of(t.trim().toUpperCase().replaceAll("[- ]", "_"))
                .findFirst().orElse(t);
    }

    private void enforceTicketAccess(Ticket t, User u) {
        if (u.isAdmin() || (t.getProject() != null &&
                (t.getProject().isMember(u) || (t.getProject().getCreatedBy() != null
                        && t.getProject().getCreatedBy().getId().equals(u.getId()))))) {
            return;
        }
        if (t.getReporter() != null && t.getReporter().getId().equals(u.getId())) return;
        if (t.getAssignee() != null && t.getAssignee().getId().equals(u.getId())) return;
        throw new AccessDeniedException("Accès refusé au ticket " + t.getId());
    }
}
