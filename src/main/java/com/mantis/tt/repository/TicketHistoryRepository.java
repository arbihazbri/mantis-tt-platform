package com.mantis.tt.repository;

import com.mantis.tt.TicketHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TicketHistoryRepository extends JpaRepository<TicketHistory, Long> {
    List<TicketHistory> findByTicketIdOrderByChangedAtAsc(Long ticketId);
    List<TicketHistory> findByChangedById(Long userId);
    List<TicketHistory> findByTicketIdAndFieldNameOrderByChangedAtAsc(Long ticketId, String fieldName);

    @Query("SELECT h FROM TicketHistory h WHERE h.changedAt BETWEEN :startDate AND :endDate")
    List<TicketHistory> findChangesInRange(@Param("startDate") LocalDateTime startDate,
                                           @Param("endDate") LocalDateTime endDate);

    long countByTicketId(Long ticketId);
}