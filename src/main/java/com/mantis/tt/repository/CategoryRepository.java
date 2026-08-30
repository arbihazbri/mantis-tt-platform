package com.mantis.tt.repository;

import com.mantis.tt.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findByProjectId(Long projectId);
    List<Category> findByProjectIdAndStatus(Long projectId, String status);
    Optional<Category> findByNameAndProjectId(String name, Long projectId);
    boolean existsByNameAndProjectId(String name, Long projectId);
}
