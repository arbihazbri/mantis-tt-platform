package com.mantis.tt.controller;

import com.mantis.tt.User;
import com.mantis.tt.dto.AttachmentDTO;
import com.mantis.tt.service.AttachmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/tickets/{ticketId}/attachments")
@Slf4j
@Tag(name = "Attachments", description = "Pièces jointes des tickets (max 25 Mo)")
public class AttachmentController {

    @Autowired
    private AttachmentService attachmentService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER','DEVELOPER','REPORTER')")
    @Operation(summary = "Uploader une pièce jointe")
    public ResponseEntity<AttachmentDTO> uploadAttachment(
            @PathVariable Long ticketId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        log.info("POST /api/tickets/{}/attachments - Uploading file: {}", ticketId, file.getOriginalFilename());
        User currentUser = (User) authentication.getPrincipal();
        AttachmentDTO dto = attachmentService.uploadFile(ticketId, file, currentUser.getId(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    @GetMapping
    @Operation(summary = "Lister les pièces jointes")
    public ResponseEntity<List<AttachmentDTO>> getAttachments(
            @PathVariable Long ticketId,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(attachmentService.getAttachmentsForTicket(ticketId, currentUser));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Métadonnées d'une pièce jointe")
    public ResponseEntity<AttachmentDTO> getAttachment(
            @PathVariable Long ticketId,
            @PathVariable Long id,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(attachmentService.getAttachmentById(id, currentUser));
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Télécharger une pièce jointe")
    public ResponseEntity<Resource> downloadAttachment(
            @PathVariable Long ticketId,
            @PathVariable Long id,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        AttachmentDTO meta = attachmentService.getAttachmentById(id, currentUser);
        Resource resource = attachmentService.getAttachmentAsResource(id, currentUser);
        String encoded = URLEncoder.encode(meta.getFileName(), StandardCharsets.UTF_8).replace("+", "%20");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(meta.getFileType() != null ? meta.getFileType() : MediaType.APPLICATION_OCTET_STREAM_VALUE))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encoded)
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Supprimer une pièce jointe")
    public ResponseEntity<Void> deleteAttachment(
            @PathVariable Long ticketId,
            @PathVariable Long id,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        attachmentService.deleteAttachment(id, currentUser);
        return ResponseEntity.noContent().build();
    }
}
