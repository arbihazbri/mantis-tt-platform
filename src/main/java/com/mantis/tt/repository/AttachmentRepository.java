package com.mantis.tt.repository;

import com.mantis.tt.Attachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AttachmentRepository extends JpaRepository<Attachment, Long> {
    List<Attachment> findByTicketId(Long ticketId);
    List<Attachment> findByUploadedById(Long userId);

    @Query("SELECT SUM(a.fileSize) FROM Attachment a WHERE a.ticket.id = :ticketId")
    Long getTotalSizeForTicket(@Param("ticketId") Long ticketId);
}