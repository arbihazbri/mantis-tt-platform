package com.mantis.tt.service;

import com.mantis.tt.Project;
import com.mantis.tt.Role;
import com.mantis.tt.User;
import com.mantis.tt.dto.ProjectCreateRequest;
import com.mantis.tt.dto.ProjectDTO;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.RoleRepository;
import com.mantis.tt.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@DisplayName("ProjectService Tests")
class ProjectServiceTest {

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private com.mantis.tt.repository.TicketRepository ticketRepository;

    @InjectMocks
    private ProjectService projectService;

    private User adminUser;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        Role adminRole = Role.builder().id(1L).name("ADMIN").build();
        Set<Role> adminRoles = new HashSet<>();
        adminRoles.add(adminRole);

        adminUser = User.builder()
                .id(1L)
                .username("admin")
                .roles(adminRoles)
                .build();
    }

    @Test
    @DisplayName("Should create project successfully")
    void testCreateProjectSuccess() {
        ProjectCreateRequest request = ProjectCreateRequest.builder()
                .name("Test Project")
                .identifier("TP")
                .description("Test Description")
                .build();

        Project savedProject = Project.builder()
                .id(1L)
                .name("Test Project")
                .identifier("TP")
                .description("Test Description")
                .status("ACTIVE")
                .createdBy(adminUser)
                .build();

        when(projectRepository.existsByIdentifier("TP")).thenReturn(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(adminUser));
        when(projectRepository.save(any(Project.class))).thenReturn(savedProject);
        when(ticketRepository.countByProjectId(anyLong())).thenReturn(0L);
        when(ticketRepository.countByProjectIdAndStatusNotIn(anyLong(), anyList())).thenReturn(0L);

        ProjectDTO result = projectService.createProject(request, 1L);

        assertNotNull(result);
        assertEquals("Test Project", result.getName());
        assertEquals("TP", result.getIdentifier());
        verify(projectRepository, times(1)).save(any(Project.class));
    }

    @Test
    @DisplayName("Should throw exception when identifier exists")
    void testCreateProjectWithExistingIdentifier() {
        ProjectCreateRequest request = ProjectCreateRequest.builder()
                .name("Test Project")
                .identifier("EXISTING")
                .build();

        when(projectRepository.existsByIdentifier("EXISTING")).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> projectService.createProject(request, 1L));
        verify(projectRepository, never()).save(any(Project.class));
    }

    @Test
    @DisplayName("Should get project by ID successfully")
    void testGetProjectById() {
        Project project = Project.builder()
                .id(1L)
                .name("Test Project")
                .identifier("TP")
                .status("ACTIVE")
                .createdBy(adminUser)
                .build();

        when(projectRepository.findById(1L)).thenReturn(Optional.of(project));
        when(ticketRepository.countByProjectId(anyLong())).thenReturn(0L);
        when(ticketRepository.countByProjectIdAndStatusNotIn(anyLong(), anyList())).thenReturn(0L);

        ProjectDTO result = projectService.getProjectById(1L, adminUser);

        assertNotNull(result);
        assertEquals("Test Project", result.getName());
    }

    @Test
    @DisplayName("Should get project by identifier successfully")
    void testGetProjectByIdentifier() {
        Project project = Project.builder()
                .id(1L)
                .name("Test Project")
                .identifier("TP")
                .createdBy(adminUser)
                .build();

        when(projectRepository.findByIdentifier("TP")).thenReturn(Optional.of(project));
        when(ticketRepository.countByProjectId(anyLong())).thenReturn(0L);
        when(ticketRepository.countByProjectIdAndStatusNotIn(anyLong(), anyList())).thenReturn(0L);

        ProjectDTO result = projectService.getProjectByIdentifier("TP", adminUser);

        assertNotNull(result);
        assertEquals("TP", result.getIdentifier());
    }
}
