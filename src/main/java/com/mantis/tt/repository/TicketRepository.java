package com.mantis.tt.repository;

import com.mantis.tt.Ticket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {
    Page<Ticket> findByProjectId(Long projectId, Pageable pageable);
    Page<Ticket> findByAssigneeId(Long assigneeId, Pageable pageable);
    Page<Ticket> findByReporterId(Long reporterId, Pageable pageable);
    List<Ticket> findByStatus(String status);
    Page<Ticket> findByProjectIdAndStatus(Long projectId, String status, Pageable pageable);
    List<Ticket> findByPriority(String priority);
    List<Ticket> findBySeverity(String severity);

    @Query("SELECT t FROM Ticket t WHERE t.project.id = :projectId AND t.status IN ('NEW', 'ASSIGNED', 'IN_PROGRESS')")
    List<Ticket> findOpenTickets(@Param("projectId") Long projectId);

    @Query("SELECT t FROM Ticket t WHERE t.status = 'RESOLVED' ORDER BY t.resolvedAt ASC")
    List<Ticket> findResolvedTicketsAwaitingValidation();

    @Query("SELECT t FROM Ticket t WHERE t.project.id = :projectId " +
            "AND (LOWER(t.title) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
            "OR LOWER(t.description) LIKE LOWER(CONCAT('%', :searchTerm, '%')))")
    Page<Ticket> searchTickets(@Param("projectId") Long projectId,
                               @Param("searchTerm") String searchTerm,
                               Pageable pageable);

    long countByProjectId(Long projectId);

    long countByProjectIdAndStatus(Long projectId, String status);

    long countByProjectIdAndStatusNotIn(Long projectId, List<String> statuses);

    long countByTargetVersionId(Long targetVersionId);

    long countByFixVersionId(Long fixVersionId);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.targetVersion.id = :versionId OR t.fixVersion.id = :versionId")
    long countByTargetVersionIdOrFixVersionId(@Param("versionId") Long versionId);

    @Query("SELECT COUNT(t) FROM Ticket t WHERE t.targetVersion.id = :versionId AND t.status IN :statuses")
    long countByTargetVersionIdAndStatusIn(@Param("versionId") Long versionId,
                                           @Param("statuses") List<String> statuses);

    long countByTargetVersionIdAndSeverity(Long targetVersionId, String severity);
}