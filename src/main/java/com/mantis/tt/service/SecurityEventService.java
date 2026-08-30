package com.mantis.tt.service;

import com.mantis.tt.SecurityEvent;
import com.mantis.tt.repository.SecurityEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SecurityEventService {

    private final SecurityEventRepository securityEventRepository;

    @Transactional
    public void logEvent(String eventType, String username, String ipAddress, String details) {
        securityEventRepository.save(SecurityEvent.builder()
                .eventType(eventType)
                .username(username)
                .ipAddress(ipAddress)
                .details(details)
                .build());
        log.debug("Security event [{}] user={} ip={}", eventType, username, ipAddress);
    }
}
