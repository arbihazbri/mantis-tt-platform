package com.mantis.tt.repository;

import com.mantis.tt.Version;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VersionRepository extends JpaRepository<Version, Long> {

    List<Version> findByProjectIdOrderByPlannedDateDesc(Long projectId);

    List<Version> findByProjectIdAndStatus(Long projectId, String status);

    Optional<Version> findByProjectIdAndVersionNumber(Long projectId, String versionNumber);

    boolean existsByProjectIdAndVersionNumber(Long projectId, String versionNumber);
}
