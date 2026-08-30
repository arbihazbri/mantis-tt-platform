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
public class ProjectMemberDTO {
    private Long userId;
    private String username;
    private String fullName;
    private Long roleId;
    private String roleName;
    private String email;
    private LocalDateTime joinedAt;
}
