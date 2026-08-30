package com.mantis.tt.repository;

import com.mantis.tt.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByTicketId(Long ticketId);
    List<Comment> findByAuthorId(Long authorId);

    @Query("SELECT c FROM Comment c WHERE c.ticket.id = :ticketId AND c.isInternal = true")
    List<Comment> findInternalComments(@Param("ticketId") Long ticketId);

    @Query("SELECT c FROM Comment c WHERE c.ticket.id = :ticketId AND c.isInternal = false ORDER BY c.createdAt ASC")
    List<Comment> findPublicComments(@Param("ticketId") Long ticketId);

    long countByTicketId(Long ticketId);
}