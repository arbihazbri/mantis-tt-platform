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
public class CommentDTO {
    private Long id;
    private String content;
    private Boolean isInternal;
    private Long ticketId;
    private Long authorId;
    private String authorName;
    private LocalDateTime createdAt;
}