package com.mantis.tt.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketRelationCreateRequest {

    @NotNull(message = "Ticket source est obligatoire")
    private Long sourceTicketId;

    @NotNull(message = "Ticket cible est obligatoire")
    private Long targetTicketId;

    @NotBlank(message = "Type de relation est obligatoire")
    @Size(max = 30, message = "Type max 30 caractères")
    private String relationType;
}
