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
public class VersionDTO {
    private Long id;
    private Long projectId;
    private String projectName;
    private String name;
    private String versionNumber;
    private String description;
    private LocalDateTime plannedDate;
    private LocalDateTime releaseDate;
    private String status;
    private Long createdById;
    private String createdByName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long ticketCount;
    private Long resolvedTicketCount;
    private Long remainingTicketCount;
    private Double completionPercent;
    private Long blockerTicketCount;
}
