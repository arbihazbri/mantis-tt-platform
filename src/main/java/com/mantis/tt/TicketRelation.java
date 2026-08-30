package com.mantis.tt;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ticket_relations",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"source_ticket_id", "target_ticket_id", "relation_type"}
        ))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketRelation {

    public static final String TYPE_DEPENDS_ON = "DEPENDS_ON";
    public static final String TYPE_BLOCKS = "BLOCKS";
    public static final String TYPE_RELATED_TO = "RELATED_TO";
    public static final String TYPE_DUPLICATE_OF = "DUPLICATE_OF";
    public static final String TYPE_SUBTASK_OF = "SUBTASK_OF";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_ticket_id", nullable = false)
    private Ticket sourceTicket;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "target_ticket_id", nullable = false)
    private Ticket targetTicket;

    @Column(name = "relation_type", length = 30, nullable = false)
    private String relationType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public static boolean isValidType(String type) {
        return TYPE_DEPENDS_ON.equals(type)
                || TYPE_BLOCKS.equals(type)
                || TYPE_RELATED_TO.equals(type)
                || TYPE_DUPLICATE_OF.equals(type)
                || TYPE_SUBTASK_OF.equals(type);
    }
}
