package com.mantis.tt.repository;

import com.mantis.tt.Project;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long>, JpaSpecificationExecutor<Project> {
    Optional<Project> findByIdentifier(String identifier);
    boolean existsByIdentifier(String identifier);

    @Query("SELECT p FROM Project p WHERE p.status = :status")
    Page<Project> findByStatus(@Param("status") String status, Pageable pageable);

    @Query("SELECT p FROM Project p WHERE p.createdBy.id = :userId")
    List<Project> findByCreatedBy(@Param("userId") Long userId);

    @Query("SELECT DISTINCT p FROM Project p JOIN p.memberships ms WHERE ms.user.id = :userId")
    List<Project> findProjectsForUser(@Param("userId") Long userId);
}
