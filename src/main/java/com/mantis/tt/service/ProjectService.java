package com.mantis.tt.service;

import com.mantis.tt.*;
import com.mantis.tt.dto.*;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.RoleRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class ProjectService {

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private TicketRepository ticketRepository;

    public ProjectDTO createProject(ProjectCreateRequest request, Long createdById) {
        validateCreateRequest(request, createdById);

        log.info("Creating project: {}", request.getName());

        if (projectRepository.existsByIdentifier(request.getIdentifier())) {
            throw new IllegalArgumentException("Project identifier already exists: " + request.getIdentifier());
        }

        User creator = userRepository.findById(createdById)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + createdById));

        Project project = Project.builder()
                .name(request.getName())
                .identifier(request.getIdentifier())
                .description(request.getDescription())
                .status(Project.STATUS_ACTIVE)
                .createdBy(creator)
                .memberships(new HashSet<>())
                .build();

        Project savedProject = projectRepository.save(project);
        log.info("Project created successfully: {}", savedProject.getId());

        return mapToDTO(savedProject);
    }

    public ProjectDTO getProjectById(Long id, User currentUser) {
        log.debug("Getting project by ID: {}", id);
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + id));
        assertCanAccessProject(project, currentUser);
        return mapToDTO(project);
    }

    public List<ProjectMemberDTO> getProjectMembers(Long projectId, User currentUser) {
        log.debug("Getting members for project: {}", projectId);
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        assertCanAccessProject(project, currentUser);
        return mapMembersToDTO(project);
    }

    public ProjectDTO getProjectByIdentifier(String identifier, User currentUser) {
        log.debug("Getting project by identifier: {}", identifier);
        Project project = projectRepository.findByIdentifier(identifier)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + identifier));
        assertCanAccessProject(project, currentUser);
        return mapToDTO(project);
    }

    public List<ProjectDTO> getAllActiveProjects(User currentUser) {
        log.debug("Getting accessible active projects for user: {}", currentUser != null ? currentUser.getUsername() : "anonymous");
        return projectRepository.findAll()
                .stream()
                .filter(Project::isActive)
                .filter(project -> canAccessProject(project, currentUser))
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public Page<ProjectDTO> searchProjects(String keyword, String status, User currentUser, Pageable pageable) {
        Specification<Project> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("name")), like),
                        cb.like(cb.lower(root.get("identifier")), like),
                        cb.like(cb.lower(root.get("description")), like)
                ));
            }
            if (status != null && !status.isBlank()) {
                preds.add(cb.equal(root.get("status"), status));
            } else {
                preds.add(cb.equal(root.get("status"), Project.STATUS_ACTIVE));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Page<Project> page = projectRepository.findAll(spec, pageable);
        List<ProjectDTO> filtered = page.getContent().stream()
                .filter(p -> canAccessProject(p, currentUser))
                .map(this::mapToDTO)
                .collect(Collectors.toList());
        return new PageImpl<>(filtered, pageable, page.getTotalElements());
    }

    @Transactional
    public ProjectDTO addMemberToProject(Long projectId, ProjectAddMemberRequest request) {
        if (projectId == null || projectId <= 0 || request == null || request.getUserId() == null) {
            throw new IllegalArgumentException("Project ID and user ID are required");
        }

        log.info("Adding user {} to project {}", request.getUserId(), projectId);

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getUserId()));

        if (project.isMember(user)) {
            throw new IllegalArgumentException("User is already a member of this project");
        }

        Role memberRole = resolveProjectRole(request.getRoleId());

        ProjectMember membership = ProjectMember.builder()
                .id(new ProjectMemberId(projectId, request.getUserId()))
                .project(project)
                .user(user)
                .role(memberRole)
                .build();

        project.getMemberships().add(membership);
        Project updatedProject = projectRepository.save(project);
        log.info("User added to project successfully with role {}", memberRole.getName());

        return mapToDTO(updatedProject);
    }

    /** Backward-compatible overload for path-variable endpoint. */
    @Transactional
    public ProjectDTO addMemberToProject(Long projectId, Long userId) {
        return addMemberToProject(projectId, ProjectAddMemberRequest.builder().userId(userId).build());
    }

    public ProjectDTO updateProject(Long projectId, ProjectUpdateRequest request, User currentUser) {
        if (projectId == null || projectId <= 0) {
            throw new IllegalArgumentException("Project ID is required");
        }
        if (request == null) {
            throw new IllegalArgumentException("Project update payload is required");
        }

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        assertCanManageProject(project, currentUser);

        if (request.getName() != null && !request.getName().isBlank()) {
            project.setName(request.getName());
        }
        if (request.getDescription() != null) {
            project.setDescription(request.getDescription());
        }
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            project.setStatus(request.getStatus());
        }

        return mapToDTO(projectRepository.save(project));
    }

    public ProjectDTO archiveProject(Long projectId, User currentUser) {
        if (projectId == null || projectId <= 0) {
            throw new IllegalArgumentException("Project ID is required");
        }
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        assertCanManageProject(project, currentUser);
        project.setStatus(Project.STATUS_ARCHIVED);
        return mapToDTO(projectRepository.save(project));
    }

    @Transactional
    public ProjectDTO removeMemberFromProject(Long projectId, Long userId, User currentUser) {
        if (projectId == null || projectId <= 0 || userId == null || userId <= 0) {
            throw new IllegalArgumentException("Project ID and user ID are required");
        }
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        assertCanManageProject(project, currentUser);

        project.getMemberships().removeIf(m ->
                m.getUser() != null && m.getUser().getId().equals(userId));

        return mapToDTO(projectRepository.save(project));
    }

    @Transactional
    public void deleteProject(Long projectId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));

        if (!project.isArchived()) {
            throw new IllegalStateException("Only archived projects can be deleted. Archive the project first.");
        }

        long openTickets = ticketRepository.countByProjectIdAndStatusNotIn(
                projectId, List.of(Ticket.STATUS_CLOSED, Ticket.STATUS_RESOLVED));
        if (openTickets > 0) {
            throw new IllegalStateException("Cannot delete project with " + openTickets + " open tickets");
        }

        projectRepository.delete(project);
        log.info("Project {} deleted", projectId);
    }

    private Role resolveProjectRole(Long roleId) {
        if (roleId != null) {
            return roleRepository.findById(roleId)
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleId));
        }
        return roleRepository.findByName("DEVELOPER")
                .orElseThrow(() -> new IllegalStateException("Default DEVELOPER role not found"));
    }

    private List<ProjectMemberDTO> mapMembersToDTO(Project project) {
        if (project.getMemberships() == null) {
            return List.of();
        }
        return project.getMemberships().stream()
                .map(this::mapMemberToDTO)
                .collect(Collectors.toList());
    }

    private ProjectMemberDTO mapMemberToDTO(ProjectMember membership) {
        return ProjectMemberDTO.builder()
                .userId(membership.getUser().getId())
                .username(membership.getUser().getUsername())
                .fullName(membership.getUser().getFullName())
                .email(membership.getUser().getEmail())
                .roleId(membership.getRole() != null ? membership.getRole().getId() : null)
                .roleName(membership.getRole() != null ? membership.getRole().getName() : null)
                .joinedAt(membership.getJoinedAt())
                .build();
    }

    private ProjectDTO mapToDTO(Project project) {
        long ticketCount = ticketRepository.countByProjectId(project.getId());
        long openTicketCount = ticketRepository.countByProjectIdAndStatusNotIn(
                project.getId(), List.of(Ticket.STATUS_CLOSED, Ticket.STATUS_RESOLVED));

        return ProjectDTO.builder()
                .id(project.getId())
                .name(project.getName())
                .identifier(project.getIdentifier())
                .description(project.getDescription())
                .status(project.getStatus())
                .createdById(project.getCreatedBy() != null ? project.getCreatedBy().getId() : null)
                .createdByName(project.getCreatedBy() != null ? project.getCreatedBy().getUsername() : null)
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .members(mapMembersToDTO(project))
                .ticketCount(ticketCount)
                .openTicketCount(openTicketCount)
                .memberCount(project.getMemberships() != null ? project.getMemberships().size() : 0)
                .build();
    }

    private void validateCreateRequest(ProjectCreateRequest request, Long createdById) {
        if (request == null) {
            throw new IllegalArgumentException("Project payload is required");
        }
        if (request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Project name is required");
        }
        if (request.getIdentifier() == null || request.getIdentifier().isBlank()) {
            throw new IllegalArgumentException("Project identifier is required");
        }
        if (createdById == null || createdById <= 0) {
            throw new IllegalArgumentException("Creator user is required");
        }
    }

    public boolean canAccessProject(Project project, User currentUser) {
        if (project == null || currentUser == null) {
            return false;
        }
        if (currentUser.isAdmin()) {
            return true;
        }
        if (project.getCreatedBy() != null && project.getCreatedBy().getId() != null
                && project.getCreatedBy().getId().equals(currentUser.getId())) {
            return true;
        }
        return project.isMember(currentUser);
    }

    private void assertCanAccessProject(Project project, User currentUser) {
        if (!canAccessProject(project, currentUser)) {
            throw new AccessDeniedException("Access denied to project " + project.getId());
        }
    }

    private void assertCanManageProject(Project project, User currentUser) {
        if (currentUser.isAdmin()) return;
        if (project.getCreatedBy() != null && project.getCreatedBy().getId().equals(currentUser.getId())) return;
        if (currentUser.hasRole("PROJECT_MANAGER") && project.isMember(currentUser)) return;
        throw new AccessDeniedException("Permission required to manage project " + project.getId());
    }
}
