package com.mantis.tt.controller;

import com.mantis.tt.dto.CategoryCreateRequest;
import com.mantis.tt.dto.CategoryDTO;
import com.mantis.tt.dto.CategoryUpdateRequest;
import com.mantis.tt.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/categories")
@Slf4j
@Tag(name = "Categories", description = "Catégories de tickets par projet (BF-CATEGORY)")
public class CategoryController {

    @Autowired
    private CategoryService categoryService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Créer une catégorie")
    public ResponseEntity<CategoryDTO> createCategory(
            @Valid @RequestBody CategoryCreateRequest request,
            Authentication authentication) {
        log.info("POST /api/categories - Creating category: {}", request.getName());
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        CategoryDTO categoryDTO = categoryService.createCategory(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryDTO);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Catégorie par ID")
    public ResponseEntity<CategoryDTO> getCategoryById(@PathVariable Long id, Authentication authentication) {
        log.info("GET /api/categories/{} - Getting category", id);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(categoryService.getCategoryById(id, currentUser));
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "Catégories d'un projet")
    public ResponseEntity<List<CategoryDTO>> getCategoriesByProject(
            @PathVariable Long projectId,
            @RequestParam(required = false, defaultValue = "true") boolean activeOnly,
            Authentication authentication) {
        log.info("GET /api/categories/project/{} - Listing categories (activeOnly={})", projectId, activeOnly);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(categoryService.getCategoriesByProject(projectId, currentUser, activeOnly));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Modifier une catégorie")
    public ResponseEntity<CategoryDTO> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody CategoryUpdateRequest request,
            Authentication authentication) {
        log.info("PATCH /api/categories/{} - Updating category", id);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        return ResponseEntity.ok(categoryService.updateCategory(id, request, currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Supprimer une catégorie")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id, Authentication authentication) {
        log.info("DELETE /api/categories/{} - Deleting category", id);
        com.mantis.tt.User currentUser = (com.mantis.tt.User) authentication.getPrincipal();
        categoryService.deleteCategory(id, currentUser);
        return ResponseEntity.noContent().build();
    }
}
