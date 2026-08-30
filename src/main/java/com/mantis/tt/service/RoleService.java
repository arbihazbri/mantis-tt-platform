package com.mantis.tt.service;

import com.mantis.tt.Role;
import com.mantis.tt.dto.RoleCreateRequest;
import com.mantis.tt.dto.RoleDTO;
import com.mantis.tt.dto.RoleUpdateRequest;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.RoleRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class RoleService {

    @Autowired
    private RoleRepository roleRepository;

    public RoleDTO createRole(RoleCreateRequest request) {
        if (request == null || request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Role name is required");
        }
        String roleName = request.getName().trim();
        if (roleRepository.existsByName(roleName)) {
            throw new IllegalArgumentException("Role already exists: " + roleName);
        }
        log.info("Creating role: {}", roleName);
        Role role = Role.builder()
                .name(roleName)
                .description(request.getDescription())
                .build();
        return mapToDTO(roleRepository.save(role));
    }

    public RoleDTO getRoleById(Long id) {
        return mapToDTO(roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + id)));
    }

    public RoleDTO getRoleByName(String name) {
        return mapToDTO(roleRepository.findByName(name)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + name)));
    }

    public List<RoleDTO> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public RoleDTO updateRole(Long id, RoleUpdateRequest request) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Role ID is required");
        }
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + id));

        if (request.getName() != null && !request.getName().isBlank()) {
            String newName = request.getName().trim();
            if (!newName.equalsIgnoreCase(role.getName()) && roleRepository.existsByName(newName)) {
                throw new IllegalArgumentException("Role already exists: " + newName);
            }
            role.setName(newName);
        }
        if (request.getDescription() != null) {
            role.setDescription(request.getDescription());
        }
        return mapToDTO(roleRepository.save(role));
    }

    public void deleteRole(Long id) {
        if (!roleRepository.existsById(id)) {
            throw new ResourceNotFoundException("Role not found: " + id);
        }
        roleRepository.deleteById(id);
        log.info("Deleted role id={}", id);
    }

    private RoleDTO mapToDTO(Role role) {
        return RoleDTO.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .createdAt(role.getCreatedAt())
                .updatedAt(role.getUpdatedAt())
                .build();
    }
}
