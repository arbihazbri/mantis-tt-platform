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
public class TicketResolveRequest {

    @NotBlank(message = "Resolution is required")
    private String resolution;

    @Size(max = 10000, message = "Resolution description must not exceed 10000 characters")
    private String resolutionDescription;

    private Long fixVersionId;
}
