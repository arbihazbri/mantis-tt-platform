package com.mantis.tt.service;

import com.mantis.tt.Project;
import com.mantis.tt.Ticket;
import com.mantis.tt.User;
import com.mantis.tt.Version;
import com.mantis.tt.dto.VersionCreateRequest;
import com.mantis.tt.dto.VersionDTO;
import com.mantis.tt.dto.VersionUpdateRequest;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.VersionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VersionService {

    private final VersionRepository versionRepository;
    private final ProjectRepository projectRepository;
    private final TicketRepository ticketRepository;

    @Transactional
    public VersionDTO createVersion(VersionCreateRequest request, User creator) {
        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé: " + request.getProjectId()));

        enforceProjectAdminOrGlobalAdmin(project, creator);

        if (versionRepository.existsByProjectIdAndVersionNumber(project.getId(), request.getVersionNumber())) {
            throw new IllegalArgumentException("Numéro de version déjà existant dans ce projet: " + request.getVersionNumber());
        }

        Version version = Version.builder()
                .project(project)
                .name(request.getName())
                .versionNumber(request.getVersionNumber())
                .description(request.getDescription())
                .plannedDate(request.getPlannedDate())
                .releaseDate(request.getReleaseDate())
                .status(request.getStatus() != null ? request.getStatus() : Version.STATUS_PLANNED)
                .createdBy(creator)
                .build();

        version = versionRepository.save(version);
        log.info("Version créée: {} pour projet {}", version.getVersionNumber(), project.getName());
        return mapToDTO(version, false);
    }

    @Transactional(readOnly = true)
    public VersionDTO getVersionById(Long id, User currentUser) {
        Version v = versionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Version non trouvée: " + id));
        enforceProjectMemberOrAdmin(v.getProject(), currentUser);
        return mapToDTO(v, true);
    }

    @Transactional(readOnly = true)
    public List<VersionDTO> getVersionsByProject(Long projectId, Boolean activeOnly, User currentUser) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Projet non trouvé: " + projectId));
        enforceProjectMemberOrAdmin(project, currentUser);

        List<Version> versions;
        if (Boolean.TRUE.equals(activeOnly)) {
            versions = versionRepository.findByProjectIdAndStatus(projectId, Version.STATUS_PLANNED);
            versions.addAll(versionRepository.findByProjectIdAndStatus(projectId, Version.STATUS_IN_PROGRESS));
            versions = versions.stream()
                    .sorted((a, b) -> {
                        if (a.getPlannedDate() == null && b.getPlannedDate() == null) return 0;
                        if (a.getPlannedDate() == null) return 1;
                        if (b.getPlannedDate() == null) return -1;
                        return b.getPlannedDate().compareTo(a.getPlannedDate());
                    })
                    .collect(Collectors.toList());
        } else {
            versions = versionRepository.findByProjectIdOrderByPlannedDateDesc(projectId);
        }
        return versions.stream().map(v -> mapToDTO(v, true)).collect(Collectors.toList());
    }

    @Transactional
    public VersionDTO updateVersion(Long id, VersionUpdateRequest request, User currentUser) {
        Version v = versionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Version non trouvée: " + id));
        enforceProjectAdminOrGlobalAdmin(v.getProject(), currentUser);

        if (request.getName() != null) v.setName(request.getName());
        if (request.getVersionNumber() != null) {
            if (!request.getVersionNumber().equals(v.getVersionNumber())
                    && versionRepository.existsByProjectIdAndVersionNumber(v.getProject().getId(), request.getVersionNumber())) {
                throw new IllegalArgumentException("Numéro de version déjà utilisé: " + request.getVersionNumber());
            }
            v.setVersionNumber(request.getVersionNumber());
        }
        if (request.getDescription() != null) v.setDescription(request.getDescription());
        if (request.getPlannedDate() != null || request.getPlannedDate() == null && request.getClass().getDeclaredFields() != null) {
            if (request.getPlannedDate() != null) v.setPlannedDate(request.getPlannedDate());
        }
        if (request.getReleaseDate() != null) v.setReleaseDate(request.getReleaseDate());
        if (request.getStatus() != null) v.setStatus(request.getStatus());

        return mapToDTO(versionRepository.save(v), true);
    }

    @Transactional
    public void deleteVersion(Long id, User currentUser) {
        Version v = versionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Version non trouvée: " + id));
        enforceProjectAdminOrGlobalAdmin(v.getProject(), currentUser);
        long count = ticketRepository.countByTargetVersionIdOrFixVersionId(id);
        if (count > 0) {
            throw new IllegalStateException("Impossible de supprimer: " + count + " tickets liés à cette version. Désassocier d'abord.");
        }
        versionRepository.delete(v);
        log.info("Version supprimée: {}", id);
    }

    private VersionDTO mapToDTO(Version v, boolean includeStats) {
        VersionDTO.VersionDTOBuilder b = VersionDTO.builder()
                .id(v.getId())
                .projectId(v.getProject().getId())
                .projectName(v.getProject().getName())
                .name(v.getName())
                .versionNumber(v.getVersionNumber())
                .description(v.getDescription())
                .plannedDate(v.getPlannedDate())
                .releaseDate(v.getReleaseDate())
                .status(v.getStatus())
                .createdById(v.getCreatedBy() != null ? v.getCreatedBy().getId() : null)
                .createdByName(v.getCreatedBy() != null ? v.getCreatedBy().getFullName() : null)
                .createdAt(v.getCreatedAt())
                .updatedAt(v.getUpdatedAt());

        if (includeStats) {
            long total = ticketRepository.countByTargetVersionId(v.getId());
            long resolved = ticketRepository.countByTargetVersionIdAndStatusIn(v.getId(),
                    List.of(Ticket.STATUS_RESOLVED, Ticket.STATUS_CLOSED));
            long blockers = ticketRepository.countByTargetVersionIdAndSeverity(v.getId(), Ticket.SEVERITY_BLOCKER);
            b.ticketCount(total)
                    .resolvedTicketCount(resolved)
                    .remainingTicketCount(total - resolved)
                    .completionPercent(total == 0 ? 0.0 : Math.round((resolved * 1000.0) / total) / 10.0)
                    .blockerTicketCount(blockers);
        }
        return b.build();
    }

    private void enforceProjectMemberOrAdmin(Project p, User u) {
        if (u.isAdmin() || u.getId().equals(p.getCreatedBy() != null ? p.getCreatedBy().getId() : null) || p.isMember(u)) {
            return;
        }
        throw new AccessDeniedException("Accès refusé au projet");
    }

    private void enforceProjectAdminOrGlobalAdmin(Project p, User u) {
        if (u.isAdmin() || Objects.equals(u.getId(), p.getCreatedBy() != null ? p.getCreatedBy().getId() : null)) return;
        throw new AccessDeniedException("Permission requise: administrateur du projet");
    }
}
