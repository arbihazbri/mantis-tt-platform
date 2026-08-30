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
@Table(name = "versions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Version {

    public static final String STATUS_PLANNED = "PLANNED";
    public static final String STATUS_IN_PROGRESS = "IN_PROGRESS";
    public static final String STATUS_RELEASED = "RELEASED";
    public static final String STATUS_ARCHIVED = "ARCHIVED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(length = 150, nullable = false)
    private String name;

    @Column(name = "version_number", length = 100, nullable = false)
    private String versionNumber;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "planned_date")
    private LocalDateTime plannedDate;

    @Column(name = "release_date")
    private LocalDateTime releaseDate;

    @Column(nullable = false)
    private String status = STATUS_PLANNED;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "targetVersion", fetch = FetchType.LAZY)
    private List<Ticket> targetTickets = new ArrayList<>();

    @OneToMany(mappedBy = "fixVersion", fetch = FetchType.LAZY)
    private List<Ticket> fixedTickets = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public boolean isReleased() {
        return STATUS_RELEASED.equals(status);
    }
}
