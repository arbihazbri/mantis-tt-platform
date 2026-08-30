package com.mantis.tt.repository;

import com.mantis.tt.TicketRelation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TicketRelationRepository extends JpaRepository<TicketRelation, Long> {

    List<TicketRelation> findBySourceTicketId(Long sourceTicketId);

    List<TicketRelation> findByTargetTicketId(Long targetTicketId);

    @Query("SELECT tr FROM TicketRelation tr WHERE tr.sourceTicket.id = :ticketId OR tr.targetTicket.id = :ticketId")
    List<TicketRelation> findAllRelationsForTicket(@Param("ticketId") Long ticketId);

    Optional<TicketRelation> findBySourceTicketIdAndTargetTicketIdAndRelationType(
            Long sourceTicketId, Long targetTicketId, String relationType);

    boolean existsBySourceTicketIdAndTargetTicketIdAndRelationType(
            Long sourceTicketId, Long targetTicketId, String relationType);

    void deleteBySourceTicketIdAndTargetTicketIdAndRelationType(
            Long sourceTicketId, Long targetTicketId, String relationType);
}
