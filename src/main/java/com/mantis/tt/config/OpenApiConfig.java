package com.mantis.tt.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Value("${server.servlet.context-path:/api}")
    private String contextPath;

    @Value("${server.port:8085}")
    private int serverPort;

    @Bean
    public OpenAPI mantisOpenAPI() {
        final String securitySchemeName = "BearerAuth";

        return new OpenAPI()
                .info(new Info()
                        .title("Mantis TT Platform API")
                        .description("""
                                API REST de gestion du cycle de vie des tickets — Tunisie Telecom.

                                **Authentification :** POST `/auth/login` avec `admin` / `admin123`, puis cliquer **Authorize** et coller le JWT.

                                **Modules :** Auth, Users, Roles, Projects, Tickets, Comments, Attachments, Notifications, Dashboard, Versions, Relations.
                                """)
                        .version("1.0.0-SNAPSHOT")
                        .contact(new Contact().name("Mantis TT Team").email("support@mantis-tt.tn"))
                        .license(new License().name("MIT")))
                .servers(List.of(
                        new Server().url("http://localhost:" + serverPort + contextPath).description("Local dev"),
                        new Server().url("/api").description("Relative (Docker/Nginx proxy)")
                ))
                .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
                .components(new Components()
                        .addSecuritySchemes(securitySchemeName,
                                new SecurityScheme()
                                        .name(securitySchemeName)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                                        .description("JWT obtenu via POST /auth/login")));
    }
}
