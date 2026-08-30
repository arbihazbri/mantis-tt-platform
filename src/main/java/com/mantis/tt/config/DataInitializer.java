package com.mantis.tt.config;

import com.mantis.tt.Role;
import com.mantis.tt.User;
import com.mantis.tt.repository.RoleRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;

@Component
@Profile({"dev", "prod"})
@Slf4j
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Starting data initialization...");

        createRoleIfNotFound("ADMIN", "System administrator with full privileges");
        createRoleIfNotFound("PROJECT_MANAGER", "Project manager with project and ticket management rights");
        createRoleIfNotFound("DEVELOPER", "Developer who can work on assigned tickets");
        createRoleIfNotFound("REPORTER", "User who can create tickets and track their own");
        createRoleIfNotFound("VIEWER", "Read-only user with view permissions");

        createAdminUserIfNotFound();

        log.info("Data initialization complete.");
    }

    @Transactional
    void createRoleIfNotFound(String name, String description) {
        if (!roleRepository.existsByName(name)) {
            Role role = Role.builder()
                    .name(name)
                    .description(description)
                    .build();
            Role saved = roleRepository.save(role);
            log.info("Created role: {} (id={})", name, saved.getId());
        } else {
            log.info("Role already exists: {}", name);
        }
    }

    @Transactional
    void createAdminUserIfNotFound() {
        if (!userRepository.existsByUsername("admin")) {
            Role adminRole = roleRepository.findByName("ADMIN")
                    .orElseThrow(() -> new IllegalStateException("ADMIN role not found - check initialization order"));

            Set<Role> adminRoles = new HashSet<>();
            adminRoles.add(adminRole);

            User admin = User.builder()
                    .username("admin")
                    .email("admin@mantis-tt.tn")
                    .passwordHash(passwordEncoder.encode("admin123"))
                    .firstName("System")
                    .lastName("Administrator")
                    .status(User.STATUS_ACTIVE)
                    .roles(adminRoles)
                    .build();

            User saved = userRepository.save(admin);
            log.info("Created default admin user: admin / admin123 (id={}) - CHANGE THIS IN PRODUCTION!", saved.getId());
        } else {
            log.info("Default admin user already exists: admin");
        }
    }
}
