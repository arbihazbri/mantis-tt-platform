package com.mantis.tt.service;

import com.mantis.tt.Category;
import com.mantis.tt.Project;
import com.mantis.tt.Ticket;
import com.mantis.tt.TicketHistory;
import com.mantis.tt.User;
import com.mantis.tt.Version;
import com.mantis.tt.dto.TicketCreateRequest;
import com.mantis.tt.dto.TicketDTO;
import com.mantis.tt.dto.TicketResolveRequest;
import com.mantis.tt.dto.TicketUpdateRequest;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.CategoryRepository;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.TicketHistoryRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import com.mantis.tt.repository.VersionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@Slf4j
public class TicketService {

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private TicketHistoryRepository ticketHistoryRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private VersionRepository versionRepository;

    @Autowired
    private NotificationService notificationService;

    private static final Set<String> VALID_TYPES = Set.of(
            Ticket.TYPE_BUG, Ticket.TYPE_FEATURE, Ticket.TYPE_TASK,
            Ticket.TYPE_INCIDENT, Ticket.TYPE_SERVICE_REQUEST, Ticket.TYPE_QUESTION, Ticket.TYPE_ENHANCEMENT
    );
    private static final Set<String> VALID_PRIORITIES = Set.of(
            Ticket.PRIORITY_LOW, Ticket.PRIORITY_NORMAL, Ticket.PRIORITY_HIGH, Ticket.PRIORITY_CRITICAL
    );
    private static final Set<String> VALID_SEVERITIES = Set.of(
            Ticket.SEVERITY_MINOR, Ticket.SEVERITY_NORMAL, Ticket.SEVERITY_MAJOR, Ticket.SEVERITY_BLOCKER
    );
    private static final Set<String> VALID_RESOLUTIONS = Set.of(
            Ticket.RESOLUTION_FIXED, Ticket.RESOLUTION_WONTFIX, Ticket.RESOLUTION_DUPLICATE,
            Ticket.RESOLUTION_INVALID, Ticket.RESOLUTION_CANNOT_REPRODUCE, Ticket.RESOLUTION_NOT_A_BUG
    );

    public TicketDTO createTicket(TicketCreateRequest request, Long reporterId) {
        validateCreateRequest(request, reporterId);
        String type = normalizeType(request.getType());
        String priority = normalizePriority(request.getPriority());
        String severity = normalizeSeverity(request.getSeverity());

        log.info("Creating ticket: {} for project: {}", request.getTitle(), request.getProjectId());

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + request.getProjectId()));

        if (project.isArchived()) {
            throw new IllegalStateException("Cannot create tickets in an archived project");
        }

        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + reporterId));

        if (!canAccessProject(project, reporter)) {
            throw new AccessDeniedException("Access denied to create ticket in project " + project.getId());
        }

        Ticket ticket = Ticket.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .project(project)
                .reporter(reporter)
                .status(Ticket.STATUS_NEW)
                .type(type)
                .priority(priority)
                .severity(severity)
                .build();

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.getCategoryId()));
            if (category.getProject() == null || !category.getProject().getId().equals(request.getProjectId())) {
                throw new IllegalArgumentException("Category does not belong to project " + request.getProjectId());
            }
            ticket.setCategory(category);
        }

        if (request.getDueDate() != null) {
            ticket.setDueDate(request.getDueDate());
        }

        Ticket savedTicket = ticketRepository.save(ticket);
        addHistory(savedTicket, "status", null, savedTicket.getStatus(), reporter);
        addHistory(savedTicket, "type", null, savedTicket.getType(), reporter);
        addHistory(savedTicket, "priority", null, savedTicket.getPriority(), reporter);
        addHistory(savedTicket, "severity", null, savedTicket.getSeverity(), reporter);

        if (project.getCreatedBy() != null && !project.getCreatedBy().getId().equals(reporterId)) {
            notificationService.notifyUser(
                    project.getCreatedBy().getId(),
                    "Nouveau ticket créé",
                    reporter.getUsername() + " a créé un nouveau ticket: " + savedTicket.getTitle(),
                    savedTicket.getId()
            );
        }
        log.info("Ticket created successfully: {}", savedTicket.getId());
        return mapToDTO(savedTicket);
    }

    public TicketDTO getTicketById(Long id, User currentUser) {
        log.debug("Getting ticket by ID: {}", id);
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + id));
        assertCanAccessTicket(ticket, currentUser);
        return mapToDTO(ticket);
    }

    public Page<TicketDTO> getTicketsByProject(Long projectId, User currentUser, Pageable pageable) {
        log.debug("Getting tickets for project: {}", projectId);
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        assertCanAccessProject(project, currentUser);
        return ticketRepository.findByProjectId(projectId, pageable).map(this::mapToDTO);
    }

    public Page<TicketDTO> getTicketsByAssignee(Long assigneeId, User currentUser, Pageable pageable) {
        log.debug("Getting tickets assigned to: {}", assigneeId);
        if (currentUser == null) throw new AccessDeniedException("Access denied");
        if (!currentUser.isAdmin() && !currentUser.getId().equals(assigneeId)) {
            throw new AccessDeniedException("Access denied to assignee tickets");
        }
        return ticketRepository.findByAssigneeId(assigneeId, pageable).map(this::mapToDTO);
    }

    public Page<TicketDTO> searchTickets(String keyword, Long projectId, String status, String priority,
                                          String severity, String type, Long reporterId, Long assigneeId,
                                          User currentUser, Pageable pageable) {
        return searchTickets(keyword, projectId, status, priority, severity, type, reporterId, assigneeId, null, currentUser, pageable);
    }

    public Page<TicketDTO> searchTickets(String keyword, Long projectId, String status, String priority,
                                          String severity, String type, Long reporterId, Long assigneeId, Long categoryId,
                                          User currentUser, Pageable pageable) {
        Specification<Ticket> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (keyword != null && !keyword.isBlank()) {
                String like = "%" + keyword.toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("description")), like)
                ));
            }
            if (projectId != null) preds.add(cb.equal(root.get("project").get("id"), projectId));
            if (status != null && !status.isBlank()) preds.add(cb.equal(root.get("status"), status));
            if (priority != null && !priority.isBlank()) preds.add(cb.equal(root.get("priority"), priority));
            if (severity != null && !severity.isBlank()) preds.add(cb.equal(root.get("severity"), severity));
            if (type != null && !type.isBlank()) preds.add(cb.equal(root.get("type"), type));
            if (reporterId != null) preds.add(cb.equal(root.get("reporter").get("id"), reporterId));
            if (assigneeId != null) preds.add(cb.equal(root.get("assignee").get("id"), assigneeId));
            if (categoryId != null) preds.add(cb.equal(root.get("category").get("id"), categoryId));

            if (!currentUser.isAdmin()) {
                List<Predicate> access = new ArrayList<>();
                access.add(cb.equal(root.get("reporter").get("id"), currentUser.getId()));
                access.add(cb.equal(root.get("assignee").get("id"), currentUser.getId()));
                query.distinct(true);
                try {
                    var membersJoin = root.join("project").join("memberships", jakarta.persistence.criteria.JoinType.LEFT);
                    access.add(cb.equal(membersJoin.get("user").get("id"), currentUser.getId()));
                    var creatorJoin = root.join("project").join("createdBy", jakarta.persistence.criteria.JoinType.LEFT);
                    access.add(cb.equal(creatorJoin.get("id"), currentUser.getId()));
                } catch (Exception ignored) {}
                preds.add(cb.or(access.toArray(new Predicate[0])));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        return ticketRepository.findAll(spec, pageable).map(this::mapToDTO);
    }

    public TicketDTO updateTicketStatus(Long ticketId, String newStatus, User currentUser) {
        if (ticketId == null || ticketId <= 0 || newStatus == null || newStatus.isBlank()) {
            throw new IllegalArgumentException("Ticket ID and new status are required");
        }
        log.info("Updating ticket {} status to: {}", ticketId, newStatus);
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);
        if (!ticket.canTransitionTo(newStatus)) {
            throw new IllegalArgumentException("Invalid status transition: " + ticket.getStatus() + " -> " + newStatus);
        }
        String oldStatus = ticket.getStatus();
        ticket.setStatus(newStatus);
        if (Ticket.STATUS_RESOLVED.equals(newStatus)) ticket.setResolvedAt(LocalDateTime.now());
        if (Ticket.STATUS_CLOSED.equals(newStatus)) ticket.setClosedAt(LocalDateTime.now());
        Ticket updatedTicket = ticketRepository.save(ticket);
        addHistory(updatedTicket, "status", oldStatus, newStatus, currentUser);
        notifyTicketParticipants(ticket, currentUser, "Statut mis à jour: " + oldStatus + " → " + newStatus);
        return mapToDTO(updatedTicket);
    }

    public TicketDTO assignTicketToUser(Long ticketId, Long assigneeId, User currentUser) {
        if (ticketId == null || ticketId <= 0 || assigneeId == null || assigneeId <= 0) {
            throw new IllegalArgumentException("Ticket ID and assignee ID are required");
        }
        log.info("Assigning ticket {} to user: {}", ticketId, assigneeId);
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);
        User assignee = userRepository.findById(assigneeId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + assigneeId));
        if (!canAccessProject(ticket.getProject(), assignee)) {
            throw new IllegalArgumentException("Assignee must have access to the project");
        }
        String oldAssigneeName = ticket.getAssignee() != null ? ticket.getAssignee().getUsername() : null;
        ticket.setAssignee(assignee);
        if (Ticket.STATUS_NEW.equals(ticket.getStatus())) ticket.setStatus(Ticket.STATUS_ASSIGNED);
        Ticket updatedTicket = ticketRepository.save(ticket);
        addHistory(updatedTicket, "assignee", oldAssigneeName, assignee.getUsername(), currentUser);
        notificationService.notifyUser(assigneeId, "Ticket assigné", "Vous avez été assigné au ticket #" + ticket.getId() + ": " + ticket.getTitle(), ticket.getId());
        return mapToDTO(updatedTicket);
    }

    public TicketDTO updateTicket(Long ticketId, TicketUpdateRequest request, User currentUser) {
        if (ticketId == null || ticketId <= 0) throw new IllegalArgumentException("Ticket ID is required");
        if (request == null) throw new IllegalArgumentException("Ticket update payload is required");
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);
        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            String oldValue = ticket.getTitle();
            ticket.setTitle(request.getTitle());
            addHistory(ticket, "title", oldValue, request.getTitle(), currentUser);
        }
        if (request.getDescription() != null) {
            String oldValue = ticket.getDescription();
            ticket.setDescription(request.getDescription());
            addHistory(ticket, "description", oldValue, request.getDescription(), currentUser);
        }
        if (request.getType() != null && !request.getType().isBlank()) {
            String normalized = normalizeType(request.getType());
            String oldValue = ticket.getType();
            ticket.setType(normalized);
            addHistory(ticket, "type", oldValue, normalized, currentUser);
        }
        if (request.getPriority() != null && !request.getPriority().isBlank()) {
            String normalized = normalizePriority(request.getPriority());
            String oldValue = ticket.getPriority();
            ticket.setPriority(normalized);
            addHistory(ticket, "priority", oldValue, normalized, currentUser);
        }
        if (request.getSeverity() != null && !request.getSeverity().isBlank()) {
            String normalized = normalizeSeverity(request.getSeverity());
            String oldValue = ticket.getSeverity();
            ticket.setSeverity(normalized);
            addHistory(ticket, "severity", oldValue, normalized, currentUser);
        }
        if (request.getCategoryId() != null) {
            if (request.getCategoryId() == 0L) {
                String oldValue = ticket.getCategory() != null ? ticket.getCategory().getName() : null;
                ticket.setCategory(null);
                addHistory(ticket, "category", oldValue, null, currentUser);
            } else {
                Category category = categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.getCategoryId()));
                if (category.getProject() == null || !category.getProject().getId().equals(ticket.getProject().getId())) {
                    throw new IllegalArgumentException("Category does not belong to project " + ticket.getProject().getId());
                }
                String oldValue = ticket.getCategory() != null ? ticket.getCategory().getName() : null;
                String newValue = category.getName();
                if (!newValue.equals(oldValue)) {
                    ticket.setCategory(category);
                    addHistory(ticket, "category", oldValue, newValue, currentUser);
                }
            }
        }
        if (request.getDueDate() != null) {
            String oldValue = ticket.getDueDate() != null ? ticket.getDueDate().toString() : null;
            String newValue = request.getDueDate().toString();
            if (!newValue.equals(oldValue)) {
                ticket.setDueDate(request.getDueDate());
                addHistory(ticket, "dueDate", oldValue, newValue, currentUser);
            }
        }
        applyResolutionFields(ticket, request.getResolution(), request.getResolutionDescription(), currentUser);
        applyVersionFields(ticket, request.getTargetVersionId(), request.getFixVersionId(), currentUser);
        return mapToDTO(ticketRepository.save(ticket));
    }

    public TicketDTO resolveTicket(Long ticketId, TicketResolveRequest request, User currentUser) {
        if (ticketId == null || ticketId <= 0) throw new IllegalArgumentException("Ticket ID is required");
        if (request == null || request.getResolution() == null || request.getResolution().isBlank()) {
            throw new IllegalArgumentException("Resolution is required when resolving a ticket");
        }

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);

        if (!ticket.canTransitionTo(Ticket.STATUS_RESOLVED)) {
            throw new IllegalArgumentException("Ticket cannot be resolved from status: " + ticket.getStatus());
        }

        String normalizedResolution = normalizeResolution(request.getResolution());
        String oldStatus = ticket.getStatus();
        ticket.setStatus(Ticket.STATUS_RESOLVED);
        ticket.setResolvedAt(LocalDateTime.now());
        ticket.setResolution(normalizedResolution);
        ticket.setResolutionDescription(request.getResolutionDescription());

        if (request.getFixVersionId() != null) {
            applyFixVersion(ticket, request.getFixVersionId(), currentUser);
        }

        Ticket saved = ticketRepository.save(ticket);
        addHistory(saved, "status", oldStatus, Ticket.STATUS_RESOLVED, currentUser);
        addHistory(saved, "resolution", null, normalizedResolution, currentUser);
        notifyTicketParticipants(ticket, currentUser, "Ticket résolu (" + normalizedResolution + ")");
        return mapToDTO(saved);
    }

    public TicketDTO closeTicket(Long ticketId, User currentUser) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);
        if (!ticket.canTransitionTo(Ticket.STATUS_CLOSED)) {
            throw new IllegalArgumentException("Ticket cannot be closed from status: " + ticket.getStatus());
        }
        String oldStatus = ticket.getStatus();
        ticket.setStatus(Ticket.STATUS_CLOSED);
        ticket.setClosedAt(LocalDateTime.now());
        Ticket saved = ticketRepository.save(ticket);
        addHistory(saved, "status", oldStatus, Ticket.STATUS_CLOSED, currentUser);
        notifyTicketParticipants(ticket, currentUser, "Ticket clôturé");
        return mapToDTO(saved);
    }

    public TicketDTO reopenTicket(Long ticketId, User currentUser) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);
        if (!ticket.canTransitionTo(Ticket.STATUS_REOPENED)) {
            throw new IllegalArgumentException("Ticket cannot be reopened from status: " + ticket.getStatus());
        }
        String oldStatus = ticket.getStatus();
        ticket.setStatus(Ticket.STATUS_REOPENED);
        ticket.setClosedAt(null);
        ticket.setResolvedAt(null);
        Ticket saved = ticketRepository.save(ticket);
        addHistory(saved, "status", oldStatus, Ticket.STATUS_REOPENED, currentUser);
        notifyTicketParticipants(ticket, currentUser, "Ticket réouvert");
        return mapToDTO(saved);
    }

    public long countTicketsByProject(Long projectId, String status, User currentUser) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));
        assertCanAccessProject(project, currentUser);
        if (status == null || status.isBlank()) {
            return ticketRepository.countByProjectId(projectId);
        }
        return ticketRepository.countByProjectIdAndStatus(projectId, status);
    }

    private TicketDTO mapToDTO(Ticket ticket) {
        return TicketDTO.builder()
                .id(ticket.getId())
                .title(ticket.getTitle())
                .description(ticket.getDescription())
                .status(ticket.getStatus())
                .type(ticket.getType())
                .priority(ticket.getPriority())
                .severity(ticket.getSeverity())
                .resolution(ticket.getResolution())
                .resolutionDescription(ticket.getResolutionDescription())
                .projectId(ticket.getProject().getId())
                .projectName(ticket.getProject().getName())
                .reporterId(ticket.getReporter().getId())
                .reporterName(ticket.getReporter().getUsername())
                .assigneeId(ticket.getAssignee() != null ? ticket.getAssignee().getId() : null)
                .assigneeName(ticket.getAssignee() != null ? ticket.getAssignee().getUsername() : null)
                .categoryId(ticket.getCategory() != null ? ticket.getCategory().getId() : null)
                .categoryName(ticket.getCategory() != null ? ticket.getCategory().getName() : null)
                .targetVersionId(ticket.getTargetVersion() != null ? ticket.getTargetVersion().getId() : null)
                .targetVersionName(ticket.getTargetVersion() != null ? ticket.getTargetVersion().getName() : null)
                .fixVersionId(ticket.getFixVersion() != null ? ticket.getFixVersion().getId() : null)
                .fixVersionName(ticket.getFixVersion() != null ? ticket.getFixVersion().getName() : null)
                .dueDate(ticket.getDueDate())
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .resolvedAt(ticket.getResolvedAt())
                .closedAt(ticket.getClosedAt())
                .build();
    }

    private void notifyTicketParticipants(Ticket ticket, User actor, String action) {
        String title = "Ticket #" + ticket.getId() + " - " + ticket.getTitle();
        String message = (actor != null ? actor.getUsername() : "système") + " : " + action;
        try {
            if (ticket.getAssignee() != null && !ticket.getAssignee().getId().equals(actor.getId())) {
                notificationService.notifyUser(ticket.getAssignee().getId(), title, message, ticket.getId());
            }
            if (ticket.getReporter() != null && !ticket.getReporter().getId().equals(actor.getId())) {
                notificationService.notifyUser(ticket.getReporter().getId(), title, message, ticket.getId());
            }
            if (ticket.getProject() != null && ticket.getProject().getCreatedBy() != null
                    && (actor == null || !ticket.getProject().getCreatedBy().getId().equals(actor.getId()))) {
                User pm = ticket.getProject().getCreatedBy();
                if ((ticket.getAssignee() == null || !pm.getId().equals(ticket.getAssignee().getId()))
                        && (ticket.getReporter() == null || !pm.getId().equals(ticket.getReporter().getId()))) {
                    notificationService.notifyUser(pm.getId(), title, message, ticket.getId());
                }
            }
        } catch (Exception ex) {
            log.warn("Notification error for ticket {}: {}", ticket.getId(), ex.getMessage());
        }
    }

    private String normalizeType(String t) {
        if (t == null || t.isBlank()) return Ticket.TYPE_BUG;
        String up = t.trim().toUpperCase();
        return VALID_TYPES.contains(up) ? up : Ticket.TYPE_BUG;
    }

    private String normalizePriority(String p) {
        if (p == null || p.isBlank()) return Ticket.PRIORITY_NORMAL;
        String up = p.trim().toUpperCase();
        return VALID_PRIORITIES.contains(up) ? up : Ticket.PRIORITY_NORMAL;
    }

    private String normalizeSeverity(String s) {
        if (s == null || s.isBlank()) return Ticket.SEVERITY_MINOR;
        String up = s.trim().toUpperCase();
        return VALID_SEVERITIES.contains(up) ? up : Ticket.SEVERITY_MINOR;
    }

    public boolean canAccessTicket(Ticket ticket, User currentUser) {
        if (ticket == null || currentUser == null) return false;
        if (currentUser.isAdmin()) return true;
        if (ticket.getReporter() != null && ticket.getReporter().getId() != null && ticket.getReporter().getId().equals(currentUser.getId())) return true;
        if (ticket.getAssignee() != null && ticket.getAssignee().getId() != null && ticket.getAssignee().getId().equals(currentUser.getId())) return true;
        return ticket.getProject() != null && ticket.getProject().isMember(currentUser);
    }

    private void assertCanAccessTicket(Ticket ticket, User currentUser) {
        if (!canAccessTicket(ticket, currentUser)) throw new AccessDeniedException("Access denied to ticket " + ticket.getId());
    }

    private void assertCanAccessProject(Project project, User currentUser) {
        if (currentUser == null || project == null) throw new AccessDeniedException("Access denied to project");
        if (currentUser.isAdmin()) return;
        if (project.getCreatedBy() != null && project.getCreatedBy().getId() != null && project.getCreatedBy().getId().equals(currentUser.getId())) return;
        if (!project.isMember(currentUser)) throw new AccessDeniedException("Access denied to project " + project.getId());
    }

    public boolean canAccessProject(Project project, User currentUser) {
        if (project == null || currentUser == null) return false;
        if (currentUser.isAdmin()) return true;
        if (project.getCreatedBy() != null && project.getCreatedBy().getId() != null && project.getCreatedBy().getId().equals(currentUser.getId())) return true;
        return project.isMember(currentUser);
    }

    private void validateCreateRequest(TicketCreateRequest request, Long reporterId) {
        if (request == null) throw new IllegalArgumentException("Ticket payload is required");
        if (request.getProjectId() == null || request.getProjectId() <= 0) throw new IllegalArgumentException("Project ID is required");
        if (request.getTitle() == null || request.getTitle().isBlank()) throw new IllegalArgumentException("Ticket title is required");
        if (reporterId == null || reporterId <= 0) throw new IllegalArgumentException("Reporter user is required");
    }

    private String normalizeResolution(String r) {
        if (r == null || r.isBlank()) throw new IllegalArgumentException("Resolution is required");
        String up = r.trim().toUpperCase();
        if (!VALID_RESOLUTIONS.contains(up)) {
            throw new IllegalArgumentException("Invalid resolution: " + r);
        }
        return up;
    }

    private void applyResolutionFields(Ticket ticket, String resolution, String resolutionDescription, User currentUser) {
        if (resolution != null && !resolution.isBlank()) {
            String normalized = normalizeResolution(resolution);
            if (!normalized.equals(ticket.getResolution())) {
                addHistory(ticket, "resolution", ticket.getResolution(), normalized, currentUser);
                ticket.setResolution(normalized);
            }
        }
        if (resolutionDescription != null) {
            String oldValue = ticket.getResolutionDescription();
            if (!resolutionDescription.equals(oldValue)) {
                addHistory(ticket, "resolutionDescription", oldValue, resolutionDescription, currentUser);
                ticket.setResolutionDescription(resolutionDescription);
            }
        }
    }

    private void applyVersionFields(Ticket ticket, Long targetVersionId, Long fixVersionId, User currentUser) {
        if (targetVersionId != null) {
            if (targetVersionId == 0L) {
                String old = ticket.getTargetVersion() != null ? ticket.getTargetVersion().getName() : null;
                ticket.setTargetVersion(null);
                addHistory(ticket, "targetVersion", old, null, currentUser);
            } else {
                Version version = versionRepository.findById(targetVersionId)
                        .orElseThrow(() -> new ResourceNotFoundException("Version not found: " + targetVersionId));
                validateVersionBelongsToProject(version, ticket.getProject().getId());
                String old = ticket.getTargetVersion() != null ? ticket.getTargetVersion().getName() : null;
                ticket.setTargetVersion(version);
                addHistory(ticket, "targetVersion", old, version.getName(), currentUser);
            }
        }
        if (fixVersionId != null) {
            applyFixVersion(ticket, fixVersionId, currentUser);
        }
    }

    private void applyFixVersion(Ticket ticket, Long fixVersionId, User currentUser) {
        if (fixVersionId == 0L) {
            String old = ticket.getFixVersion() != null ? ticket.getFixVersion().getName() : null;
            ticket.setFixVersion(null);
            addHistory(ticket, "fixVersion", old, null, currentUser);
            return;
        }
        Version version = versionRepository.findById(fixVersionId)
                .orElseThrow(() -> new ResourceNotFoundException("Version not found: " + fixVersionId));
        validateVersionBelongsToProject(version, ticket.getProject().getId());
        String old = ticket.getFixVersion() != null ? ticket.getFixVersion().getName() : null;
        ticket.setFixVersion(version);
        addHistory(ticket, "fixVersion", old, version.getName(), currentUser);
    }

    private void validateVersionBelongsToProject(Version version, Long projectId) {
        if (version.getProject() == null || !version.getProject().getId().equals(projectId)) {
            throw new IllegalArgumentException("Version does not belong to project " + projectId);
        }
    }

    private void addHistory(Ticket ticket, String fieldName, String oldValue, String newValue, User changedBy) {
        if (ticket == null || changedBy == null) return;
        ticketHistoryRepository.save(TicketHistory.builder()
                .ticket(ticket)
                .changedBy(changedBy)
                .fieldName(fieldName)
                .oldValue(oldValue)
                .newValue(newValue)
                .build());
    }
}
