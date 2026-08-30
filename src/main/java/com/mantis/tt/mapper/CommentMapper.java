package com.mantis.tt.mapper;

import com.mantis.tt.Comment;
import com.mantis.tt.dto.CommentDTO;
import org.springframework.stereotype.Component;

@Component
public class CommentMapper {

    /**
     * Convertir Comment Entity en CommentDTO
     */
    public CommentDTO toDTO(Comment comment) {
        if (comment == null) {
            return null;
        }

        return CommentDTO.builder()
                .id(comment.getId())
                .content(comment.getContent())
                .isInternal(comment.getIsInternal())
                .ticketId(comment.getTicket().getId())
                .authorId(comment.getAuthor().getId())
                .authorName(comment.getAuthor().getUsername())
                .createdAt(comment.getCreatedAt())
                .build();
    }

    /**
     * Convertir CommentDTO en Comment Entity
     */
    public Comment toEntity(CommentDTO dto) {
        if (dto == null) {
            return null;
        }

        return Comment.builder()
                .id(dto.getId())
                .content(dto.getContent())
                .isInternal(dto.getIsInternal())
                .build();
    }
}