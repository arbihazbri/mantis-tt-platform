package com.mantis.tt.service;

import com.mantis.tt.Project;
import com.mantis.tt.Role;
import com.mantis.tt.Ticket;
import com.mantis.tt.User;
import com.mantis.tt.dto.TicketCreateRequest;
import com.mantis.tt.dto.TicketDTO;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.CategoryRepository;
import com.mantis.tt.repository.ProjectRepository;
import com.mantis.tt.repository.TicketHistoryRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import com.mantis.tt.repository.VersionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@DisplayName("TicketService Tests")
class TicketServiceTest {

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TicketHistoryRepository ticketHistoryRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private VersionRepository versionRepository;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private TicketService ticketService;

    private User adminUser;
    private User reporterUser;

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

        Role reporterRole = Role.builder().id(4L).name("REPORTER").build();
        Set<Role> reporterRoles = new HashSet<>();
        reporterRoles.add(reporterRole);
        reporterUser = User.builder()
                .id(2L)
                .username("reporter")
                .roles(reporterRoles)
                .build();
    }

    @Test
    @DisplayName("Should create ticket successfully")
    void testCreateTicketSuccess() {
        TicketCreateRequest request = TicketCreateRequest.builder()
                .projectId(1L)
                .title("Test Ticket")
                .description("Test Description")
                .priority("HIGH")
                .severity("MAJOR")
                .build();

        Project project = Project.builder()
                .id(1L)
                .name("Test Project")
                .identifier("TP")
                .createdBy(reporterUser)
                .build();

        Ticket savedTicket = Ticket.builder()
                .id(1L)
                .title("Test Ticket")
                .description("Test Description")
                .status("NEW")
                .priority("HIGH")
                .severity("MAJOR")
                .project(project)
                .reporter(reporterUser)
                .build();

        when(projectRepository.findById(1L)).thenReturn(Optional.of(project));
        when(userRepository.findById(2L)).thenReturn(Optional.of(reporterUser));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(savedTicket);

        TicketDTO result = ticketService.createTicket(request, 2L);

        assertNotNull(result);
        assertEquals("Test Ticket", result.getTitle());
        assertEquals("NEW", result.getStatus());
        verify(ticketRepository, times(1)).save(any(Ticket.class));
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when project not found")
    void testCreateTicketProjectNotFound() {
        TicketCreateRequest request = TicketCreateRequest.builder()
                .projectId(999L)
                .title("Test Ticket")
                .build();

        when(projectRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> ticketService.createTicket(request, 2L));
        verify(ticketRepository, never()).save(any(Ticket.class));
    }

    @Test
    @DisplayName("Should get ticket by ID successfully")
    void testGetTicketById() {
        Project project = Project.builder().id(1L).name("Test Project").build();

        Ticket ticket = Ticket.builder()
                .id(1L)
                .title("Test Ticket")
                .status("NEW")
                .project(project)
                .reporter(reporterUser)
                .build();

        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));

        TicketDTO result = ticketService.getTicketById(1L, adminUser);

        assertNotNull(result);
        assertEquals("Test Ticket", result.getTitle());
    }

    @Test
    @DisplayName("Should update ticket status successfully")
    void testUpdateTicketStatusSuccess() {
        Project project = Project.builder().id(1L).name("Test Project").build();

        Ticket ticket = Ticket.builder()
                .id(1L)
                .title("Test Ticket")
                .status("NEW")
                .project(project)
                .reporter(reporterUser)
                .build();

        Ticket updatedTicket = Ticket.builder()
                .id(1L)
                .title("Test Ticket")
                .status("ASSIGNED")
                .project(project)
                .reporter(reporterUser)
                .build();

        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));
        when(ticketRepository.save(any(Ticket.class))).thenReturn(updatedTicket);

        TicketDTO result = ticketService.updateTicketStatus(1L, "ASSIGNED", adminUser);

        assertNotNull(result);
        assertEquals("ASSIGNED", result.getStatus());
        verify(ticketRepository, times(1)).save(any(Ticket.class));
    }

    @Test
    @DisplayName("Should reject ticket creation on archived project")
    void testCreateTicketArchivedProject() {
        TicketCreateRequest request = TicketCreateRequest.builder()
                .projectId(1L)
                .title("Test Ticket")
                .description("Test Description")
                .build();

        Project project = Project.builder()
                .id(1L)
                .name("Archived Project")
                .identifier("AP")
                .status(Project.STATUS_ARCHIVED)
                .createdBy(adminUser)
                .build();

        when(projectRepository.findById(1L)).thenReturn(Optional.of(project));
        when(userRepository.findById(1L)).thenReturn(Optional.of(adminUser));

        assertThrows(IllegalStateException.class, () -> ticketService.createTicket(request, 1L));
        verify(ticketRepository, never()).save(any(Ticket.class));
    }
}
