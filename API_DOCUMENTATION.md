# Mantis TT - API Documentation

## Base URL
```
http://localhost:8080/api
```

---

## Authentication
Les endpoints marqués **[Protected]** nécessitent un JWT token dans le header:
```
Authorization: Bearer <token>
```

---

## Endpoints

### 1. AUTH ENDPOINTS

#### Login
**POST** `/auth/login`

Request:
```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response (200):
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "username": "admin",
  "email": "admin@mantis.com"
}
```

#### Health Check
**GET** `/auth/health`

Response (200):
```
Auth service is running
```

---

### 2. USER ENDPOINTS

#### Create User
**POST** `/users`

Request:
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "secure_password",
  "firstName": "John",
  "lastName": "Doe"
}
```

Response (201):
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "status": "ACTIVE"
}
```

#### Get All Users
**GET** `/users`

Response (200):
```json
[
  {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "status": "ACTIVE"
  }
]
```

#### Get User by ID
**GET** `/users/{id}`

Response (200):
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "status": "ACTIVE"
}
```

#### Get User by Username
**GET** `/users/username/{username}`

Response (200):
```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "status": "ACTIVE"
}
```

---

### 3. PROJECT ENDPOINTS

#### Create Project
**POST** `/projects`

Request:
```json
{
  "name": "E-Commerce Platform",
  "identifier": "ECOM",
  "description": "Main e-commerce application"
}
```

Response (201):
```json
{
  "id": 1,
  "name": "E-Commerce Platform",
  "identifier": "ECOM",
  "description": "Main e-commerce application",
  "status": "ACTIVE",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

#### Get All Projects
**GET** `/projects`

Response (200):
```json
[
  {
    "id": 1,
    "name": "E-Commerce Platform",
    "identifier": "ECOM",
    "description": "Main e-commerce application",
    "status": "ACTIVE",
    "createdAt": "2026-07-26T10:00:00",
    "updatedAt": "2026-07-26T10:00:00"
  }
]
```

#### Get Project by ID
**GET** `/projects/{id}`

Response (200):
```json
{
  "id": 1,
  "name": "E-Commerce Platform",
  "identifier": "ECOM",
  "description": "Main e-commerce application",
  "status": "ACTIVE",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

#### Get Project by Identifier
**GET** `/projects/identifier/{identifier}`

Response (200):
```json
{
  "id": 1,
  "name": "E-Commerce Platform",
  "identifier": "ECOM",
  "description": "Main e-commerce application",
  "status": "ACTIVE",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

#### Add Member to Project
**POST** `/projects/{projectId}/members/{userId}`

Response (200):
```json
{
  "id": 1,
  "name": "E-Commerce Platform",
  "identifier": "ECOM",
  "status": "ACTIVE",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

---

### 4. TICKET ENDPOINTS

#### Create Ticket
**POST** `/tickets`

Request:
```json
{
  "projectId": 1,
  "title": "Fix login bug",
  "description": "Users cannot login with special characters",
  "priority": "HIGH",
  "severity": "MAJOR"
}
```

Response (201):
```json
{
  "id": 1,
  "title": "Fix login bug",
  "description": "Users cannot login with special characters",
  "status": "NEW",
  "priority": "HIGH",
  "severity": "MAJOR",
  "projectId": 1,
  "projectName": "E-Commerce Platform",
  "reporterId": 1,
  "reporterName": "john_doe",
  "assigneeId": null,
  "assigneeName": null,
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

#### Get Ticket by ID
**GET** `/tickets/{id}`

Response (200):
```json
{
  "id": 1,
  "title": "Fix login bug",
  "status": "NEW",
  "projectId": 1,
  "projectName": "E-Commerce Platform",
  "reporterId": 1,
  "reporterName": "john_doe",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

#### Get Tickets by Project
**GET** `/tickets/project/{projectId}?page=0&size=10`

Response (200):
```json
{
  "content": [
    {
      "id": 1,
      "title": "Fix login bug",
      "status": "NEW",
      "projectId": 1,
      "projectName": "E-Commerce Platform"
    }
  ],
  "pageable": {
    "pageNumber": 0,
    "pageSize": 10
  },
  "totalElements": 1
}
```

#### Get Tickets by Assignee
**GET** `/tickets/assignee/{assigneeId}?page=0&size=10`

Response (200):
```json
{
  "content": [
    {
      "id": 1,
      "title": "Fix login bug",
      "status": "IN_PROGRESS",
      "assigneeId": 1,
      "assigneeName": "john_doe"
    }
  ],
  "totalElements": 1
}
```

#### Update Ticket Status
**PATCH** `/tickets/{id}/status?status=ASSIGNED`

Response (200):
```json
{
  "id": 1,
  "title": "Fix login bug",
  "status": "ASSIGNED",
  "projectId": 1,
  "projectName": "E-Commerce Platform",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

#### Assign Ticket
**PATCH** `/tickets/{id}/assign?assigneeId=1`

Response (200):
```json
{
  "id": 1,
  "title": "Fix login bug",
  "status": "NEW",
  "assigneeId": 1,
  "assigneeName": "john_doe",
  "projectId": 1,
  "projectName": "E-Commerce Platform",
  "createdAt": "2026-07-26T10:00:00",
  "updatedAt": "2026-07-26T10:00:00"
}
```

---

### 5. COMMENT ENDPOINTS

#### Add Comment to Ticket
**POST** `/tickets/{ticketId}/comments`

Request:
```json
{
  "content": "I've started working on this issue",
  "isInternal": false
}
```

Response (201):
```json
{
  "id": 1,
  "content": "I've started working on this issue",
  "isInternal": false,
  "ticketId": 1,
  "authorId": 1,
  "authorName": "john_doe",
  "createdAt": "2026-07-26T10:00:00"
}
```

#### Get All Comments
**GET** `/tickets/{ticketId}/comments`

Response (200):
```json
[
  {
    "id": 1,
    "content": "I've started working on this issue",
    "isInternal": false,
    "ticketId": 1,
    "authorId": 1,
    "authorName": "john_doe",
    "createdAt": "2026-07-26T10:00:00"
  }
]
```

#### Get Public Comments
**GET** `/tickets/{ticketId}/comments/public`

Response (200):
```json
[
  {
    "id": 1,
    "content": "I've started working on this issue",
    "isInternal": false,
    "ticketId": 1,
    "authorId": 1,
    "authorName": "john_doe",
    "createdAt": "2026-07-26T10:00:00"
  }
]
```

#### Delete Comment
**DELETE** `/tickets/{ticketId}/comments/{commentId}`

Response (204): No Content

---

## Error Responses

Tous les erreurs retournent ce format:

```json
{
  "error": "Error Type",
  "message": "Detailed error message",
  "status": 400,
  "timestamp": "2026-07-26T10:00:00",
  "path": "/api/users"
}
```

### Status Codes
- **200**: OK
- **201**: Created
- **204**: No Content
- **400**: Bad Request
- **401**: Unauthorized
- **404**: Not Found
- **500**: Internal Server Error

---

## Ticket Status Workflow

```
NEW → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED
                                  ↓
                            REOPENED → IN_PROGRESS
```

---

## Ticket Priorities
- LOW
- NORMAL
- HIGH
- CRITICAL

---

## Ticket Severities
- MINOR
- NORMAL
- MAJOR
- BLOCKER

---

## Examples with curl

### 1. Créer un utilisateur
```bash
curl -X POST http://localhost:8080/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "email": "alice@example.com",
    "password": "secure123",
    "firstName": "Alice",
    "lastName": "Smith"
  }'
```

### 2. Créer un projet
```bash
curl -X POST http://localhost:8080/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mobile App",
    "identifier": "MA",
    "description": "iOS and Android mobile application"
  }'
```

### 3. Créer un ticket
```bash
curl -X POST http://localhost:8080/api/tickets \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": 1,
    "title": "Implement payment gateway",
    "description": "Add Stripe integration",
    "priority": "CRITICAL",
    "severity": "BLOCKER"
  }'
```

### 4. Assigner un ticket
```bash
curl -X PATCH http://localhost:8080/api/tickets/1/assign?assigneeId=1
```

### 5. Changer le statut d'un ticket
```bash
curl -X PATCH http://localhost:8080/api/tickets/1/status?status=IN_PROGRESS
```

### 6. Ajouter un commentaire
```bash
curl -X POST http://localhost:8080/api/tickets/1/comments \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Working on this issue now",
    "isInternal": false
  }'
```

### 7. Récupérer les tickets d'un projet
```bash
curl -X GET "http://localhost:8080/api/tickets/project/1?page=0&size=10"
```

### 8. Récupérer les tickets assignés à un utilisateur
```bash
curl -X GET "http://localhost:8080/api/tickets/assignee/1?page=0&size=10"
```

---

## Notes
- Toutes les dates sont en ISO 8601 format
- Les IDs sont des entiers positifs
- Les identifiants de projets doivent être UNIQUES
- Les statuts des tickets: NEW, ASSIGNED, IN_PROGRESS, RESOLVED, REOPENED, CLOSED
- Les comments internes (isInternal=true) ne sont visibles que par les équipes internes
- Les comments publics (isInternal=false) sont visibles par tous
- Pagination par défaut: page=0, size=10

---

## Architecture

### Entités principales
- **User**: Utilisateurs du système avec rôles
- **Role**: Rôles d'accès (ADMIN, PROJECT_MANAGER, DEVELOPER, REPORTER, VIEWER)
- **Project**: Projets de développement
- **Ticket**: Tickets de travail/bugs
- **Comment**: Commentaires sur les tickets
- **Attachment**: Fichiers attachés aux tickets
- **TicketHistory**: Audit trail des changements de tickets
- **Notification**: Notifications aux utilisateurs

### Technologies
- Spring Boot 3.2.5
- Java 21
- Spring Data JPA
- H2 Database (développement)
- Spring Security
- JWT Authentication
- Lombok
- SLF4J Logging
- JUnit 5 Tests
- Mockito

---

## Configuration

### Application Properties
```properties
spring.application.name=mantis-tt-platform
server.port=8080
server.servlet.context-path=/api

spring.datasource.url=jdbc:h2:mem:mantis_db
spring.datasource.driverClassName=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

spring.jpa.database-platform=org.hibernate.dialect.H2Dialect
spring.jpa.hibernate.ddl-auto=create-drop
spring.jpa.show-sql=false

logging.level.root=INFO
logging.level.com.mantis.tt=DEBUG

app.jwt.secret=your-secret-key-min-32-chars-change-in-prod-environment
app.jwt.expiration=86400000
```

---

## Déploiement Production

### Prochaines étapes
1. Migrer vers PostgreSQL
2. Ajouter validation des données (Bean Validation)
3. Implémenter RBAC (Role-Based Access Control)
4. Ajouter cache (Redis)
5. Créer un Dockerfile
6. Configurer CI/CD (GitHub Actions)
7. Ajouter tests d'intégration
8. Configurer monitoring et logs centralisés

---

## Support
Pour plus d'informations, consultez le README.md ou contactez l'équipe de développement.