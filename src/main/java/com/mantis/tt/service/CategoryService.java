package com.mantis.tt.service;

import com.mantis.tt.Category;
import com.mantis.tt.Project;
import com.mantis.tt.User;
import com.mantis.tt.dto.CategoryCreateRequest;
import com.mantis.tt.dto.CategoryDTO;
import com.mantis.tt.dto.CategoryUpdateRequest;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.CategoryRepository;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class CategoryService {

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProjectService projectService;

    public CategoryDTO createCategory(CategoryCreateRequest request, User currentUser) {
        log.info("Creating category: {} for project {}", request.getName(), request.getProjectId());

        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + request.getProjectId()));

        projectService.canAccessProject(project, currentUser);

        if (categoryRepository.existsByNameAndProjectId(request.getName(), request.getProjectId())) {
            throw new IllegalArgumentException("Category name already exists in this project: " + request.getName());
        }

        Category category = Category.builder()
                .name(request.getName())
                .description(request.getDescription())
                .status(request.getStatus() != null ? request.getStatus() : Category.STATUS_ACTIVE)
                .project(project)
                .build();

        if (request.getDefaultAssigneeId() != null) {
            User assignee = userRepository.findById(request.getDefaultAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found with id: " + request.getDefaultAssigneeId()));
            category.setDefaultAssignee(assignee);
        }

        Category saved = categoryRepository.save(category);
        log.info("Category created with id: {}", saved.getId());
        return mapToDTO(saved);
    }

    public CategoryDTO getCategoryById(Long id, User currentUser) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));

        if (category.getProject() != null) {
            projectService.canAccessProject(category.getProject(), currentUser);
        }

        return mapToDTO(category);
    }

    public List<CategoryDTO> getCategoriesByProject(Long projectId, User currentUser, Boolean activeOnly) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        projectService.canAccessProject(project, currentUser);

        List<Category> categories;
        if (Boolean.TRUE.equals(activeOnly)) {
            categories = categoryRepository.findByProjectIdAndStatus(projectId, Category.STATUS_ACTIVE);
        } else {
            categories = categoryRepository.findByProjectId(projectId);
        }

        return categories.stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public CategoryDTO updateCategory(Long id, CategoryUpdateRequest request, User currentUser) {
        log.info("Updating category: {}", id);

        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));

        if (category.getProject() != null) {
            projectService.canAccessProject(category.getProject(), currentUser);
        }

        if (request.getName() != null && !request.getName().equals(category.getName())) {
            if (categoryRepository.existsByNameAndProjectId(request.getName(), category.getProject().getId())) {
                throw new IllegalArgumentException("Category name already exists in this project: " + request.getName());
            }
            category.setName(request.getName());
        }

        if (request.getDescription() != null) {
            category.setDescription(request.getDescription());
        }

        if (request.getStatus() != null) {
            category.setStatus(request.getStatus());
        }

        if (request.getDefaultAssigneeId() != null) {
            if (request.getDefaultAssigneeId() == 0L) {
                category.setDefaultAssignee(null);
            } else {
                User assignee = userRepository.findById(request.getDefaultAssigneeId())
                        .orElseThrow(() -> new ResourceNotFoundException("Assignee not found with id: " + request.getDefaultAssigneeId()));
                category.setDefaultAssignee(assignee);
            }
        }

        Category saved = categoryRepository.save(category);
        log.info("Category updated: {}", saved.getId());
        return mapToDTO(saved);
    }

    @Transactional
    public void deleteCategory(Long id, User currentUser) {
        log.info("Deleting category: {}", id);

        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + id));

        if (category.getProject() != null) {
            projectService.canAccessProject(category.getProject(), currentUser);
        }

        if (!category.getTickets().isEmpty()) {
            throw new IllegalArgumentException("Cannot delete category with existing tickets. Deactivate it instead.");
        }

        categoryRepository.delete(category);
        log.info("Category deleted: {}", id);
    }

    private CategoryDTO mapToDTO(Category category) {
        CategoryDTO dto = CategoryDTO.builder()
                .id(category.getId())
                .name(category.getName())
                .description(category.getDescription())
                .status(category.getStatus())
                .createdAt(category.getCreatedAt())
                .build();

        if (category.getProject() != null) {
            dto.setProjectId(category.getProject().getId());
            dto.setProjectName(category.getProject().getName());
        }

        if (category.getDefaultAssignee() != null) {
            dto.setDefaultAssigneeId(category.getDefaultAssignee().getId());
            dto.setDefaultAssigneeUsername(category.getDefaultAssignee().getUsername());
        }

        return dto;
    }
}
