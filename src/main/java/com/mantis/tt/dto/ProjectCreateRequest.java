package com.mantis.tt.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectCreateRequest {
    @NotBlank(message = "Project name is required")
    @Size(min = 2, max = 150, message = "Project name must be between 2 and 150 characters")
    private String name;

    @NotBlank(message = "Project identifier is required")
    @Size(min = 2, max = 50, message = "Project identifier must be between 2 and 50 characters")
    private String identifier;

    @Size(max = 2000, message = "Description must be at most 2000 characters")
    private String description;
}