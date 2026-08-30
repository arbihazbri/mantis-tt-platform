package com.mantis.tt.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class VersionCreateRequest {

    @NotNull(message = "Project ID est obligatoire")
    private Long projectId;

    @NotBlank(message = "Nom est obligatoire")
    @Size(max = 150, message = "Nom max 150 caractères")
    private String name;

    @NotBlank(message = "Numéro de version est obligatoire")
    @Size(max = 100, message = "Numéro de version max 100 caractères")
    private String versionNumber;

    private String description;

    private LocalDateTime plannedDate;

    private LocalDateTime releaseDate;

    @Size(max = 20, message = "Statut max 20 caractères")
    private String status;
}
