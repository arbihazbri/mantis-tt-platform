package com.mantis.tt;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "security_events")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SecurityEvent {

    public static final String TYPE_LOGIN_SUCCESS = "LOGIN_SUCCESS";
    public static final String TYPE_LOGIN_FAILURE = "LOGIN_FAILURE";
    public static final String TYPE_LOGIN_BLOCKED = "LOGIN_BLOCKED";
    public static final String TYPE_PASSWORD_RESET_REQUEST = "PASSWORD_RESET_REQUEST";
    public static final String TYPE_PASSWORD_RESET_SUCCESS = "PASSWORD_RESET_SUCCESS";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_type", nullable = false, length = 50)
    private String eventType;

    @Column(length = 100)
    private String username;

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
