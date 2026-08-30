package com.mantis.tt.mapper;

import com.mantis.tt.Project;
import com.mantis.tt.dto.ProjectDTO;
import org.springframework.stereotype.Component;

@Component
public class ProjectMapper {

    /**
     * Convertir Project Entity en ProjectDTO
     */
    public ProjectDTO toDTO(Project project) {
        if (project == null) {
            return null;
        }

        return ProjectDTO.builder()
                .id(project.getId())
                .name(project.getName())
                .identifier(project.getIdentifier())
                .description(project.getDescription())
                .status(project.getStatus())
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }

    /**
     * Convertir ProjectDTO en Project Entity
     */
    public Project toEntity(ProjectDTO dto) {
        if (dto == null) {
            return null;
        }

        return Project.builder()
                .id(dto.getId())
                .name(dto.getName())
                .identifier(dto.getIdentifier())
                .description(dto.getDescription())
                .status(dto.getStatus())
                .build();
    }
}