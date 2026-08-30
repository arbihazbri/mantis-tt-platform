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
public class TicketDTO {
    private Long id;
    private String title;
    private String description;
    private String status;
    private String type;
    private String priority;
    private String severity;
    private String resolution;
    private String resolutionDescription;
    private Long projectId;
    private String projectName;
    private Long reporterId;
    private String reporterName;
    private Long assigneeId;
    private String assigneeName;
    private Long categoryId;
    private String categoryName;
    private Long targetVersionId;
    private String targetVersionName;
    private Long fixVersionId;
    private String fixVersionName;
    private LocalDateTime dueDate;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime closedAt;
}