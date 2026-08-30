# Contributing to Mantis TT

D'abord, merci de votre intérêt à contribuer à Mantis TT! 🎉

## Code of Conduct

Soyez respectueux, inclusif et professionnel dans toutes les interactions.

## Processus de Contribution

### 1. Fork le Repository

```bash
git clone https://github.com/your-username/mantis-tt.git
cd mantis-tt-platform
```

### 2. Créer une Branche Feature

```bash
git checkout -b feature/my-amazing-feature
```

ou pour un bug fix:

```bash
git checkout -b bugfix/issue-description
```

### 3. Développer et Tester

```bash
# Compiler
mvn clean compile

# Lancer les tests
mvn clean test

# Démarrer l'app en local
mvn spring-boot:run
```

### 4. Commit avec des Messages Clairs

```bash
git add .
git commit -m "Add amazing feature that does X"
```

Format des commits:
<type>(<scope>): <subject>

<body> <footer> ````

Types: feat, fix, docs, style, refactor, perf, test, chore
5. Push et Créer une Pull Request
   bash
   git push origin feature/my-amazing-feature

Puis créer une PR sur GitHub avec:

Description claire du changement
Référence aux issues liées
Captures d'écran si applicable
Tests inclus
Standards de Code
Java/Spring
Utiliser les conventions Java
Maximum 100 caractères par ligne
Indentation: 4 espaces
Utiliser Lombok pour réduire le boilerplate
Exemple
java
@Service
@Slf4j
public class MyService {

    @Autowired
    private MyRepository repository;
    
    public MyDTO processData(MyRequest request) {
        log.debug("Processing data for {}", request.getId());
        
        MyEntity entity = repository.save(buildEntity(request));
        
        return mapToDTO(entity);
    }
}
Tests
Écrire des tests pour toutes les nouvelles fonctionnalités
Utiliser JUnit 5 et Mockito
Coverage minimum: 80%
Naming: test<MethodName><Condition>
Documentation
Commenter les méthodes publiques
Utiliser JavaDoc pour les APIs
Mettre à jour README.md si nécessaire
Ajouter des exemples pour les nouvelles fonctionnalités
Guidelines Pull Request

✅ Faire:

Une PR = une feature/fix
Garder les PRs petites et focalisées
Ajouter des tests
Ajouter des commentaires explicatifs
Mettre à jour la documentation
Merger après approval

❌ Pas faire:

Mélanger features et fixes
PRs trop grandes
Sans tests
Sans documentation
Commit directement sur main
Reporting Issues
Bug Report
markdown
## Description
Description claire du bug

## Steps to Reproduce
1. ...
2. ...
3. ...

## Expected Behavior
Comportement attendu

## Actual Behavior
Comportement actuel

## Environment
- Java Version: 21
- Spring Boot: 3.2.5
- OS: Windows/Mac/Linux
  Feature Request
  markdown
## Description
Description de la nouvelle fonctionnalité

## Motivation
Pourquoi cette feature est importante

## Proposed Solution
Comment implémenter cette feature

## Alternatives
Alternatives envisagées
Setup Local Development
bash
# Cloner
git clone https://github.com/your-username/mantis-tt.git
cd mantis-tt-platform

# Installer
mvn clean install -DskipTests

# Lancer
mvn spring-boot:run

# Tester
curl http://localhost:8080/api/test/hello
Build Locally
bash
# Compiler
mvn clean compile

# Tester
mvn test

# Package
mvn clean package
Docker Development
bash
# Build image
docker build -t mantis-tt:latest .

# Lancer containers
docker-compose up --build
Style Guide
Naming Conventions
Classes: PascalCase
Methods: camelCase
Constants: UPPER_SNAKE_CASE
Packages: com.mantis.tt.module
Code Style
java
// ✅ Good
public ResponseEntity<UserDTO> createUser(@RequestBody UserCreateRequest request) {
log.info("Creating user: {}", request.getUsername());
UserDTO dto = userService.createUser(request);
return ResponseEntity.status(HttpStatus.CREATED).body(dto);
}

// ❌ Bad
public Object createUser(Object obj) {
userService.createUser(obj);
return "OK";
}
Commit Message Guidelines

Utiliser ce format:

feat(user): add user registration

- Add POST /users endpoint
- Add UserCreateRequest DTO
- Add validation for email uniqueness

Closes #123
Review Process
CI/CD doit passer
Au minimum 1 approval
No merge conflicts
Tests passent
Coverage >= 80%
Documentation updated
Release Process
Mettre à jour version dans pom.xml
Mettre à jour CHANGELOG.md
Créer tag: v1.0.0
Push changes et tags
Créer release sur GitHub
Questions?