package com.mantis.tt.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketRelationDTO {
    private Long id;
    private Long sourceTicketId;
    private String sourceTicketTitle;
    private Long targetTicketId;
    private String targetTicketTitle;
    private String relationType;
    private Long createdById;
    private String createdByName;
    private LocalDateTime createdAt;
}
