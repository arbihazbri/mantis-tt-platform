package com.mantis.tt.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectAddMemberRequest {

    @NotNull(message = "User ID is required")
    private Long userId;

    /** Optional project-level role ID (BF-PROJECT-004). Defaults to DEVELOPER if omitted. */
    private Long roleId;
}
