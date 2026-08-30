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
public class CategoryDTO {
    private Long id;
    private String name;
    private String description;
    private String status;
    private Long projectId;
    private String projectName;
    private Long defaultAssigneeId;
    private String defaultAssigneeUsername;
    private LocalDateTime createdAt;
}
