package com.mantis.tt;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tickets")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {

    public static final String STATUS_NEW = "NEW";
    public static final String STATUS_ASSIGNED = "ASSIGNED";
    public static final String STATUS_IN_PROGRESS = "IN_PROGRESS";
    public static final String STATUS_RESOLVED = "RESOLVED";
    public static final String STATUS_CLOSED = "CLOSED";
    public static final String STATUS_REOPENED = "REOPENED";
    public static final String PRIORITY_LOW = "LOW";
    public static final String PRIORITY_NORMAL = "NORMAL";
    public static final String PRIORITY_HIGH = "HIGH";
    public static final String PRIORITY_CRITICAL = "CRITICAL";
    public static final String SEVERITY_MINOR = "MINOR";
    public static final String SEVERITY_NORMAL = "NORMAL";
    public static final String SEVERITY_MAJOR = "MAJOR";
    public static final String SEVERITY_BLOCKER = "BLOCKER";

    public static final String RESOLUTION_FIXED = "FIXED";
    public static final String RESOLUTION_WONTFIX = "WONTFIX";
    public static final String RESOLUTION_DUPLICATE = "DUPLICATE";
    public static final String RESOLUTION_INVALID = "INVALID";
    public static final String RESOLUTION_CANNOT_REPRODUCE = "CANNOT_REPRODUCE";
    public static final String RESOLUTION_NOT_A_BUG = "NOT_A_BUG";

    public static final String TYPE_BUG = "BUG";
    public static final String TYPE_FEATURE = "FEATURE";
    public static final String TYPE_TASK = "TASK";
    public static final String TYPE_INCIDENT = "INCIDENT";
    public static final String TYPE_SERVICE_REQUEST = "SERVICE_REQUEST";
    public static final String TYPE_QUESTION = "QUESTION";
    public static final String TYPE_ENHANCEMENT = "ENHANCEMENT";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 255, nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String description;

    @Column(nullable = false)
    private String status = STATUS_NEW;

    @Column(nullable = false)
    private String type = TYPE_BUG;

    @Column(nullable = false)
    private String priority = PRIORITY_NORMAL;

    @Column(nullable = false)
    private String severity = SEVERITY_MINOR;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "due_date")
    private LocalDateTime dueDate;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignee_id")
    private User assignee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(length = 30)
    private String resolution;

    @Column(name = "resolution_description", columnDefinition = "TEXT")
    private String resolutionDescription;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_version_id")
    private Version targetVersion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fix_version_id")
    private Version fixVersion;

    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Comment> comments = new ArrayList<>();

    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Attachment> attachments = new ArrayList<>();

    @OneToMany(mappedBy = "ticket", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private List<TicketHistory> history = new ArrayList<>();

    @OneToMany(mappedBy = "sourceTicket", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<TicketRelation> outgoingRelations = new ArrayList<>();

    @OneToMany(mappedBy = "targetTicket", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<TicketRelation> incomingRelations = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public boolean canTransitionTo(String newStatus) {
        return switch(this.status) {
            case STATUS_NEW -> STATUS_ASSIGNED.equals(newStatus);
            case STATUS_ASSIGNED -> STATUS_IN_PROGRESS.equals(newStatus);
            case STATUS_IN_PROGRESS -> STATUS_RESOLVED.equals(newStatus);
            case STATUS_RESOLVED -> STATUS_CLOSED.equals(newStatus) || STATUS_REOPENED.equals(newStatus);
            case STATUS_REOPENED -> STATUS_IN_PROGRESS.equals(newStatus);
            case STATUS_CLOSED -> false;
            default -> false;
        };
    }

    public boolean isClosed() {
        return STATUS_CLOSED.equals(status);
    }
}