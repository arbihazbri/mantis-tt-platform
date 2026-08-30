package com.mantis.tt.dto;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketUpdateRequest {
    @Size(min = 5, max = 255, message = "Title must be between 5 and 255 characters")
    private String title;

    @Size(min = 10, max = 10000, message = "Description must be between 10 and 10000 characters")
    private String description;

    private String type;

    private String priority;

    private String severity;

    private Long categoryId;

    private Long targetVersionId;

    private Long fixVersionId;

    private String resolution;

    private String resolutionDescription;

    private LocalDateTime dueDate;
}
