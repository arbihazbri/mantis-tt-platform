package com.mantis.tt.service;

import com.mantis.tt.Attachment;
import com.mantis.tt.Ticket;
import com.mantis.tt.User;
import com.mantis.tt.dto.AttachmentDTO;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.AttachmentRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
public class AttachmentService {

    private final Path fileStorageLocation;

    @Autowired
    private AttachmentRepository attachmentRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Autowired
    private UserRepository userRepository;

    @Value("${app.upload.max-file-size:25}")
    private long maxFileSizeMB;

    public AttachmentService() {
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (IOException ex) {
            log.warn("Could not create upload directory, will try later: {}", ex.getMessage());
        }
    }

    public AttachmentDTO uploadFile(Long ticketId, MultipartFile file, Long uploaderId, User currentUser) {
        if (ticketId == null || ticketId <= 0) {
            throw new IllegalArgumentException("Ticket ID is required");
        }
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is required");
        }
        long sizeLimit = maxFileSizeMB * 1024L * 1024L;
        if (file.getSize() > sizeLimit) {
            throw new IllegalArgumentException("File exceeds max size of " + maxFileSizeMB + "MB");
        }

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);

        User uploader = userRepository.findById(uploaderId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + uploaderId));

        try {
            Files.createDirectories(this.fileStorageLocation);
            String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
            String safeName = Paths.get(original).getFileName().toString();
            String extension = "";
            int lastDot = safeName.lastIndexOf('.');
            if (lastDot > 0) {
                extension = safeName.substring(lastDot);
                safeName = safeName.substring(0, lastDot);
            }
            String storedName = safeName + "_" + UUID.randomUUID().toString().replace("-", "") + extension;

            Path targetLocation = this.fileStorageLocation.resolve(storedName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            Attachment att = Attachment.builder()
                    .fileName(file.getOriginalFilename())
                    .filePath(targetLocation.toString())
                    .fileType(file.getContentType())
                    .fileSize(file.getSize())
                    .ticket(ticket)
                    .uploadedBy(uploader)
                    .build();
            Attachment saved = attachmentRepository.save(att);
            log.info("Uploaded attachment id={} for ticket id={}", saved.getId(), ticketId);
            return mapToDTO(saved);
        } catch (IOException ex) {
            log.error("Failed to store file", ex);
            throw new IllegalStateException("Could not store file: " + ex.getMessage());
        }
    }

    public List<AttachmentDTO> getAttachmentsForTicket(Long ticketId, User currentUser) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        assertCanAccessTicket(ticket, currentUser);
        return attachmentRepository.findByTicketId(ticketId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public AttachmentDTO getAttachmentById(Long id, User currentUser) {
        Attachment att = attachmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found: " + id));
        assertCanAccessTicket(att.getTicket(), currentUser);
        return mapToDTO(att);
    }

    public Resource getAttachmentAsResource(Long id, User currentUser) {
        Attachment att = attachmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found: " + id));
        assertCanAccessTicket(att.getTicket(), currentUser);
        try {
            Path filePath = Paths.get(att.getFilePath()).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not found or not readable: " + att.getFileName());
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("File path invalid for attachment id=" + id);
        }
    }

    public void deleteAttachment(Long id, User currentUser) {
        Attachment att = attachmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found: " + id));
        if (currentUser == null) {
            throw new AccessDeniedException("Access denied");
        }
        if (!currentUser.isAdmin() && (att.getUploadedBy() == null || !att.getUploadedBy().getId().equals(currentUser.getId()))) {
            assertCanAccessTicket(att.getTicket(), currentUser);
        }
        try {
            Path filePath = Paths.get(att.getFilePath());
            Files.deleteIfExists(filePath);
        } catch (IOException ex) {
            log.warn("Could not delete physical file for attachment id={}: {}", id, ex.getMessage());
        }
        attachmentRepository.delete(att);
        log.info("Deleted attachment id={}", id);
    }

    private void assertCanAccessTicket(Ticket ticket, User currentUser) {
        if (currentUser == null || ticket == null) {
            throw new AccessDeniedException("Access denied");
        }
        if (currentUser.isAdmin()) return;
        if (ticket.getReporter() != null && ticket.getReporter().getId().equals(currentUser.getId())) return;
        if (ticket.getAssignee() != null && ticket.getAssignee().getId().equals(currentUser.getId())) return;
        if (ticket.getProject() != null && ticket.getProject().isMember(currentUser)) return;
        throw new AccessDeniedException("Access denied to ticket " + ticket.getId());
    }

    private AttachmentDTO mapToDTO(Attachment a) {
        return AttachmentDTO.builder()
                .id(a.getId())
                .fileName(a.getFileName())
                .filePath(a.getFilePath())
                .fileType(a.getFileType())
                .fileSize(a.getFileSize())
                .uploadedAt(a.getUploadedAt())
                .ticketId(a.getTicket().getId())
                .uploadedById(a.getUploadedBy().getId())
                .uploadedByName(a.getUploadedBy().getUsername())
                .build();
    }
}
