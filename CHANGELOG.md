# Changelog

Tous les changements notables de ce projet sont documentés dans ce fichier.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
et ce projet suit [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0-SNAPSHOT] - 2026-07-26

### Added
- ✅ Architecture complète Spring Boot 3.2.5 avec Java 21
- ✅ 8 Entités JPA robustes (User, Role, Project, Ticket, Comment, Attachment, TicketHistory, Notification)
- ✅ 8 Repositories Spring Data JPA avec requêtes personnalisées
- ✅ 4 Services métier (UserService, TicketService, ProjectService, CommentService)
- ✅ 5 Controllers REST (AuthController, UserController, ProjectController, TicketController, CommentController)
- ✅ 5 DTOs et 4 Mappers pour conversion Entity ↔ DTO
- ✅ Authentification JWT (jjwt 0.12.3) avec tokens stateless
- ✅ Spring Security avec BCrypt password encoding
- ✅ Global Exception Handler pour gestion centralisée des erreurs
- ✅ 9 Tests Unitaires avec JUnit 5 et Mockito (100% passing)
- ✅ H2 Database pour développement (in-memory)
- ✅ PostgreSQL 16 support pour production
- ✅ Pagination support pour endpoints
- ✅ Logging professionnel avec SLF4J
- ✅ Lombok pour réduction du boilerplate
- ✅ Dockerfile multi-stage optimisé
- ✅ docker-compose.yml avec PostgreSQL
- ✅ Documentation API complète (API_DOCUMENTATION.md)
- ✅ README.md complet avec exemples
- ✅ Configuration externalisée (.env)
- ✅ .gitignore complet
- ✅ LICENSE MIT
- ✅ CHANGELOG.md

### Features
#### Authentication
- Login endpoint avec JWT token generation
- Health check endpoint
- BCrypt password hashing

#### User Management
- Create new users
- List all active users
- Get user by ID or username
- User role management

#### Project Management
- Create projects
- List active projects
- Get project by ID or identifier
- Add members to projects

#### Ticket Management
- Create tickets with priority and severity
- Get tickets by ID, project, or assignee
- Change ticket status (workflow: NEW → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED)
- Assign tickets to users
- Ticket pagination support

#### Comment Management
- Add comments to tickets (public/internal)
- List comments by ticket
- Filter public comments
- Delete comments

#### Error Handling
- Centralized exception handling
- Consistent error response format
- HTTP status codes (200, 201, 204, 400, 401, 404, 500)

### Technical Details
- **Framework**: Spring Boot 3.2.5
- **Language**: Java 21
- **Build Tool**: Maven 3.9.6
- **Database**: H2 (dev) / PostgreSQL 16 (prod)
- **Authentication**: JWT
- **Testing**: JUnit 5 + Mockito
- **Containerization**: Docker + Docker Compose
- **Code Generation**: Lombok
- **Logging**: SLF4J
- **API Architecture**: RESTful with proper HTTP methods

### Project Structure
mantis-tt-platform/
├── src/main/java/com/mantis/tt/
│ ├── controller/ (5 classes)
│ ├── service/ (4 classes)
│ ├── repository/ (8 interfaces)
│ ├── dto/ (10+ classes)
│ ├── mapper/ (4 classes)
│ ├── exception/ (1 class)
│ ├── config/ (1 class)
│ ├── security/ (1 class)
│ └── (8 Entity classes)
├── src/test/java/com/mantis/tt/service/
│ ├── UserServiceTest.java (5 tests)
│ ├── TicketServiceTest.java (4 tests)
│ └── ProjectServiceTest.java (4 tests)
├── src/main/resources/
│ └── application.properties
├── pom.xml
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env
├── .gitignore
├── README.md
├── API_DOCUMENTATION.md
├── CHANGELOG.md
└── LICENSE
### Dependencies
- spring-boot-starter-web
- spring-boot-starter-data-jpa
- spring-boot-starter-security
- spring-boot-starter-validation
- postgresql (runtime)
- h2 (dev)
- jjwt (JWT)
- lombok
- junit-jupiter (testing)
- mockito (testing)

### Documentation
- API_DOCUMENTATION.md: Documentation complète de tous les endpoints
- README.md: Guide d'installation, configuration, et déploiement
- Code comments: JavaDoc et commentaires inline

### Testing
- UserServiceTest: 5 tests (create user, validation, retrieval)
- TicketServiceTest: 4 tests (create, validation, status update)
- ProjectServiceTest: 4 tests (create, identifier validation, retrieval)
- All tests passing: 9/9 ✅

### Deployment
- Docker: Multi-stage build optimisé
- Docker Compose: PostgreSQL + Application
- Environment configuration: .env file
- Ready for production deployment

### Next Steps
- [ ] Frontend Angular integration
- [ ] Bean Validation for data validation
- [ ] GitHub Actions CI/CD pipeline
- [ ] Monitoring & Logging (ELK, Prometheus)
- [ ] Caching layer (Redis)
- [ ] Email Notifications (SMTP)
- [ ] File Upload/Download
- [ ] Advanced Search & Filtering
- [ ] Reporting & Analytics
- [ ] Mobile App (React Native)

---

## [Unreleased]

### Planned
- Frontend Angular/React
- Advanced filtering and search
- File upload to S3
- Email notifications
- Redis caching
- Monitoring dashboard
- Rate limiting
- API versioning
- Webhooks for third-party integrations

---

## Versionning

### Version Scheme
- MAJOR: Breaking changes
- MINOR: New features (backwards compatible)
- PATCH: Bug fixes

### Release Process
1. Update CHANGELOG.md
2. Update version in pom.xml
3. Create git tag
4. Push to repository
5. Build and test
6. Deploy to production

---

## Contributors

- **Iheb Hazbri** - Lead Developer
- **TEK-UP University** - Academic Support
- **Tunisie Telecom** - Client & Requirements

---

Generated: 2026-07-26