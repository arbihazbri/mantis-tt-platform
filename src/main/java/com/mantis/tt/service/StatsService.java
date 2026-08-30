package com.mantis.tt.service;

import com.mantis.tt.Project;
import com.mantis.tt.Ticket;
import com.mantis.tt.User;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class StatsService {

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProjectService projectService;

    public Map<String, Object> getGlobalDashboard(User currentUser) {
        log.info("Generating global dashboard for user: {}", currentUser.getUsername());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("generatedAt", LocalDateTime.now());

        long totalProjects;
        long totalTickets;
        long totalUsers;

        if (currentUser.isAdmin()) {
            totalProjects = projectRepository.count();
            totalTickets = ticketRepository.count();
            totalUsers = userRepository.count();
        } else {
            Set<Long> accessibleProjectIds = getAccessibleProjectIds(currentUser);
            totalProjects = accessibleProjectIds.size();
            totalTickets = countTicketsInProjects(accessibleProjectIds);
            totalUsers = 0L;
            for (Long pid : accessibleProjectIds) {
                Project p = projectRepository.findById(pid).orElse(null);
                if (p != null && p.getMemberships() != null) {
                    totalUsers += p.getMemberships().size();
                }
            }
        }

        result.put("totalProjects", totalProjects);
        result.put("totalTickets", totalTickets);
        result.put("totalUsers", totalUsers);

        Map<String, Long> byStatus = aggregateByField("status", currentUser, List.of(
                Ticket.STATUS_NEW, Ticket.STATUS_ASSIGNED, Ticket.STATUS_IN_PROGRESS,
                Ticket.STATUS_RESOLVED, Ticket.STATUS_CLOSED, Ticket.STATUS_REOPENED
        ));
        result.put("ticketsByStatus", byStatus);

        Map<String, Long> byPriority = aggregateByField("priority", currentUser, List.of(
                Ticket.PRIORITY_LOW, Ticket.PRIORITY_NORMAL, Ticket.PRIORITY_HIGH, Ticket.PRIORITY_CRITICAL
        ));
        result.put("ticketsByPriority", byPriority);

        Map<String, Long> bySeverity = aggregateByField("severity", currentUser, List.of(
                Ticket.SEVERITY_MINOR, Ticket.SEVERITY_NORMAL, Ticket.SEVERITY_MAJOR, Ticket.SEVERITY_BLOCKER
        ));
        result.put("ticketsBySeverity", bySeverity);

        Map<String, Long> byType = aggregateByField("type", currentUser, List.of(
                Ticket.TYPE_BUG, Ticket.TYPE_FEATURE, Ticket.TYPE_TASK,
                Ticket.TYPE_INCIDENT, Ticket.TYPE_SERVICE_REQUEST, Ticket.TYPE_QUESTION, Ticket.TYPE_ENHANCEMENT
        ));
        result.put("ticketsByType", byType);

        Map<String, Long> byAssignee = aggregateByAssignee(currentUser);
        result.put("ticketsByAssignee", byAssignee);

        long openTickets = (long) byStatus.getOrDefault(Ticket.STATUS_NEW, 0L)
                + byStatus.getOrDefault(Ticket.STATUS_ASSIGNED, 0L)
                + byStatus.getOrDefault(Ticket.STATUS_IN_PROGRESS, 0L)
                + byStatus.getOrDefault(Ticket.STATUS_REOPENED, 0L);
        long overdueTickets = countOverdueTickets(currentUser);
        double avgResolutionDays = calculateAverageResolutionDays(currentUser);

        result.put("openTickets", openTickets);
        result.put("overdueTickets", overdueTickets);
        result.put("avgResolutionDays", Math.round(avgResolutionDays * 100.0) / 100.0);

        List<Map<String, Object>> recentTickets = getRecentTickets(currentUser, 10);
        result.put("recentTickets", recentTickets);
        result.put("dailyTrend", getDailyTrend(currentUser, 30));


        return result;
    }

    public Map<String, Object> getProjectDashboard(Long projectId, User currentUser) {
        log.info("Generating dashboard for project: {}", projectId);

        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + projectId));

        if (!projectService.canAccessProject(project, currentUser)) {
            throw new AccessDeniedException("Access denied to project " + projectId);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("generatedAt", LocalDateTime.now());
        result.put("projectId", project.getId());
        result.put("projectName", project.getName());
        result.put("projectIdentifier", project.getIdentifier());
        result.put("projectStatus", project.getStatus());

        long totalTickets = ticketRepository.countByProjectId(projectId);
        result.put("totalTickets", totalTickets);
        result.put("totalMembers", project.getMemberships() != null ? project.getMemberships().size() : 0L);

        Map<String, Long> byStatus = aggregateProjectByField(projectId, "status", List.of(
                Ticket.STATUS_NEW, Ticket.STATUS_ASSIGNED, Ticket.STATUS_IN_PROGRESS,
                Ticket.STATUS_RESOLVED, Ticket.STATUS_CLOSED, Ticket.STATUS_REOPENED
        ));
        result.put("ticketsByStatus", byStatus);

        Map<String, Long> byPriority = aggregateProjectByField(projectId, "priority", List.of(
                Ticket.PRIORITY_LOW, Ticket.PRIORITY_NORMAL, Ticket.PRIORITY_HIGH, Ticket.PRIORITY_CRITICAL
        ));
        result.put("ticketsByPriority", byPriority);

        Map<String, Long> bySeverity = aggregateProjectByField(projectId, "severity", List.of(
                Ticket.SEVERITY_MINOR, Ticket.SEVERITY_NORMAL, Ticket.SEVERITY_MAJOR, Ticket.SEVERITY_BLOCKER
        ));
        result.put("ticketsBySeverity", bySeverity);

        Map<String, Long> byType = aggregateProjectByField(projectId, "type", List.of(
                Ticket.TYPE_BUG, Ticket.TYPE_FEATURE, Ticket.TYPE_TASK,
                Ticket.TYPE_INCIDENT, Ticket.TYPE_SERVICE_REQUEST, Ticket.TYPE_QUESTION, Ticket.TYPE_ENHANCEMENT
        ));
        result.put("ticketsByType", byType);

        Map<String, Long> byAssignee = aggregateProjectByAssignee(projectId);
        result.put("ticketsByAssignee", byAssignee);

        Map<String, Long> byCategory = aggregateProjectByCategory(projectId);
        result.put("ticketsByCategory", byCategory);

        long openTickets = (long) byStatus.getOrDefault(Ticket.STATUS_NEW, 0L)
                + byStatus.getOrDefault(Ticket.STATUS_ASSIGNED, 0L)
                + byStatus.getOrDefault(Ticket.STATUS_IN_PROGRESS, 0L)
                + byStatus.getOrDefault(Ticket.STATUS_REOPENED, 0L);
        result.put("openTickets", openTickets);
        result.put("closedTickets", byStatus.getOrDefault(Ticket.STATUS_CLOSED, 0L));
        result.put("resolvedTickets", byStatus.getOrDefault(Ticket.STATUS_RESOLVED, 0L));

        long overdueTickets = countProjectOverdueTickets(projectId);
        double avgResolutionDays = calculateProjectAverageResolutionDays(projectId);
        result.put("overdueTickets", overdueTickets);
        result.put("avgResolutionDays", Math.round(avgResolutionDays * 100.0) / 100.0);

        if (totalTickets > 0) {
            double completionRate = (byStatus.getOrDefault(Ticket.STATUS_CLOSED, 0L) * 100.0) / totalTickets;
            result.put("completionRate", Math.round(completionRate * 100.0) / 100.0);
        } else {
            result.put("completionRate", 0.0);
        }

        return result;
    }

    private Set<Long> getAccessibleProjectIds(User currentUser) {
        List<Project> all = projectRepository.findAll();
        Set<Long> ids = new HashSet<>();
        for (Project p : all) {
            if (projectService.canAccessProject(p, currentUser)) {
                ids.add(p.getId());
            }
        }
        return ids;
    }

    private long countTicketsInProjects(Set<Long> projectIds) {
        if (projectIds.isEmpty()) return 0L;
        Specification<Ticket> spec = (root, q, cb) -> root.get("project").get("id").in(projectIds);
        return ticketRepository.count(spec);
    }

    private Map<String, Long> aggregateByField(String field, User currentUser, List<String> values) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (String v : values) {
            Specification<Ticket> spec = buildAccessSpec(currentUser);
            spec = spec.and((root, q, cb) -> cb.equal(root.get(field), v));
            result.put(v, ticketRepository.count(spec));
        }
        return result;
    }

    private Map<String, Long> aggregateProjectByField(Long projectId, String field, List<String> values) {
        Map<String, Long> result = new LinkedHashMap<>();
        for (String v : values) {
            Specification<Ticket> spec = (root, q, cb) -> cb.and(
                    cb.equal(root.get("project").get("id"), projectId),
                    cb.equal(root.get(field), v)
            );
            result.put(v, ticketRepository.count(spec));
        }
        return result;
    }

    private Map<String, Long> aggregateProjectByAssignee(Long projectId) {
        Specification<Ticket> spec = (root, q, cb) -> cb.equal(root.get("project").get("id"), projectId);
        List<Ticket> tickets = ticketRepository.findAll(spec);
        return tickets.stream()
                .filter(t -> t.getAssignee() != null)
                .collect(Collectors.groupingBy(
                        t -> t.getAssignee().getUsername(),
                        LinkedHashMap::new,
                        Collectors.counting()
                ));
    }

    private Map<String, Long> aggregateProjectByCategory(Long projectId) {
        Specification<Ticket> spec = (root, q, cb) -> cb.equal(root.get("project").get("id"), projectId);
        List<Ticket> tickets = ticketRepository.findAll(spec);
        return tickets.stream()
                .collect(Collectors.groupingBy(
                        t -> t.getCategory() != null ? t.getCategory().getName() : "(Uncategorized)",
                        LinkedHashMap::new,
                        Collectors.counting()
                ));
    }

    private Specification<Ticket> buildAccessSpec(User currentUser) {
        return (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (!currentUser.isAdmin()) {
                List<Predicate> access = new ArrayList<>();
                access.add(cb.equal(root.get("reporter").get("id"), currentUser.getId()));
                access.add(cb.equal(root.get("assignee").get("id"), currentUser.getId()));
                try {
                    var membersJoin = root.join("project").join("members", jakarta.persistence.criteria.JoinType.LEFT);
                    access.add(cb.equal(membersJoin.get("id"), currentUser.getId()));
                    var creatorJoin = root.join("project").join("createdBy", jakarta.persistence.criteria.JoinType.LEFT);
                    access.add(cb.equal(creatorJoin.get("id"), currentUser.getId()));
                } catch (Exception ignored) {}
                preds.add(cb.or(access.toArray(new Predicate[0])));
                query.distinct(true);
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
    }

    private long countOverdueTickets(User currentUser) {
        Specification<Ticket> spec = buildAccessSpec(currentUser).and((root, q, cb) -> cb.and(
                cb.isNotNull(root.get("dueDate")),
                cb.lessThan(root.get("dueDate"), LocalDateTime.now()),
                cb.not(root.get("status").in(List.of(Ticket.STATUS_CLOSED, Ticket.STATUS_RESOLVED)))
        ));
        return ticketRepository.count(spec);
    }

    private long countProjectOverdueTickets(Long projectId) {
        Specification<Ticket> spec = (root, q, cb) -> cb.and(
                cb.equal(root.get("project").get("id"), projectId),
                cb.isNotNull(root.get("dueDate")),
                cb.lessThan(root.get("dueDate"), LocalDateTime.now()),
                cb.not(root.get("status").in(List.of(Ticket.STATUS_CLOSED, Ticket.STATUS_RESOLVED)))
        );
        return ticketRepository.count(spec);
    }

    private double calculateAverageResolutionDays(User currentUser) {
        Specification<Ticket> spec = buildAccessSpec(currentUser).and((root, q, cb) -> cb.and(
                cb.isNotNull(root.get("resolvedAt")),
                cb.isNotNull(root.get("createdAt"))
        ));
        List<Ticket> tickets = ticketRepository.findAll(spec);
        if (tickets.isEmpty()) return 0.0;
        double totalDays = 0.0;
        int count = 0;
        for (Ticket t : tickets) {
            if (t.getCreatedAt() != null && t.getResolvedAt() != null) {
                totalDays += ChronoUnit.HOURS.between(t.getCreatedAt(), t.getResolvedAt()) / 24.0;
                count++;
            }
        }
        return count == 0 ? 0.0 : totalDays / count;
    }

    private double calculateProjectAverageResolutionDays(Long projectId) {
        Specification<Ticket> spec = (root, q, cb) -> cb.and(
                cb.equal(root.get("project").get("id"), projectId),
                cb.isNotNull(root.get("resolvedAt")),
                cb.isNotNull(root.get("createdAt"))
        );
        List<Ticket> tickets = ticketRepository.findAll(spec);
        if (tickets.isEmpty()) return 0.0;
        double totalDays = 0.0;
        int count = 0;
        for (Ticket t : tickets) {
            if (t.getCreatedAt() != null && t.getResolvedAt() != null) {
                totalDays += ChronoUnit.HOURS.between(t.getCreatedAt(), t.getResolvedAt()) / 24.0;
                count++;
            }
        }
        return count == 0 ? 0.0 : totalDays / count;
    }

    private List<Map<String, Object>> getRecentTickets(User currentUser, int limit) {
        Specification<Ticket> spec = buildAccessSpec(currentUser);
        List<Ticket> tickets = ticketRepository.findAll(spec,
                org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"))
                .stream().limit(limit).toList();

        List<Map<String, Object>> result = new ArrayList<>();
        for (Ticket t : tickets) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", t.getId());
            m.put("title", t.getTitle());
            m.put("status", t.getStatus());
            m.put("priority", t.getPriority());
            m.put("severity", t.getSeverity());
            m.put("type", t.getType());
            m.put("projectName", t.getProject().getName());
            m.put("reporter", t.getReporter().getUsername());
            m.put("assignee", t.getAssignee() != null ? t.getAssignee().getUsername() : null);
            m.put("createdAt", t.getCreatedAt());
            result.add(m);
        }
        return result;
    }
    private Map<String, Long> aggregateByAssignee(User currentUser) {
        Specification<Ticket> spec = buildAccessSpec(currentUser);
        List<Ticket> tickets = ticketRepository.findAll(spec);
        return tickets.stream()
                .filter(t -> t.getAssignee() != null)
                .collect(Collectors.groupingBy(
                        t -> t.getAssignee().getUsername(),
                        LinkedHashMap::new,
                        Collectors.counting()
                ));
    }
    private List<Map<String, Object>> getDailyTrend(User currentUser, int days) {
        LocalDateTime start = LocalDateTime.now().minusDays(days - 1).toLocalDate().atStartOfDay();
        Specification<Ticket> accessSpec = buildAccessSpec(currentUser);

        List<Ticket> createdTickets = ticketRepository.findAll(
                accessSpec.and((root, q, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), start)));
        List<Ticket> resolvedTickets = ticketRepository.findAll(
                accessSpec.and((root, q, cb) -> cb.and(
                        cb.isNotNull(root.get("resolvedAt")),
                        cb.greaterThanOrEqualTo(root.get("resolvedAt"), start)
                )));

        Map<String, Long> createdByDay = createdTickets.stream()
                .collect(Collectors.groupingBy(
                        t -> t.getCreatedAt().toLocalDate().toString(),
                        Collectors.counting()));
        Map<String, Long> resolvedByDay = resolvedTickets.stream()
                .collect(Collectors.groupingBy(
                        t -> t.getResolvedAt().toLocalDate().toString(),
                        Collectors.counting()));

        List<Map<String, Object>> trend = new ArrayList<>();
        for (int i = days - 1; i >= 0; i--) {
            String day = LocalDateTime.now().minusDays(i).toLocalDate().toString();
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("date", day);
            point.put("created", createdByDay.getOrDefault(day, 0L));
            point.put("resolved", resolvedByDay.getOrDefault(day, 0L));
            trend.add(point);
        }
        return trend;
    }
}
