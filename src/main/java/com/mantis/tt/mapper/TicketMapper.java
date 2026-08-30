package com.mantis.tt.mapper;

import com.mantis.tt.Ticket;
import com.mantis.tt.dto.TicketDTO;
import org.springframework.stereotype.Component;

@Component
public class TicketMapper {

    /**
     * Convertir Ticket Entity en TicketDTO
     */
    public TicketDTO toDTO(Ticket ticket) {
        if (ticket == null) {
            return null;
        }

        return TicketDTO.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .status(ticket.getStatus())
                .priority(ticket.getPriority())
                .severity(ticket.getSeverity())
                .projectId(ticket.getProject().getId())
                .projectName(ticket.getProject().getName())
                .reporterId(ticket.getReporter().getId())
                .reporterName(ticket.getReporter().getUsername())
                .assigneeId(ticket.getAssignee() != null ? ticket.getAssignee().getId() : null)
                .assigneeName(ticket.getAssignee() != null ? ticket.getAssignee().getUsername() : null)
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .build();
    }

    /**
     * Convertir TicketDTO en Ticket Entity
     */
    public Ticket toEntity(TicketDTO dto) {
        if (dto == null) {
            return null;
        }

        return Ticket.builder()
                .id(dto.getId())
                .title(dto.getTitle())
                .description(dto.getDescription())
                .status(dto.getStatus())
                .priority(dto.getPriority())
                .severity(dto.getSeverity())
                .build();
    }
}