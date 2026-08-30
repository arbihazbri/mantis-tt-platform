-- ============================================================
-- MANTIS TT PLATFORM - SEED INITIAL DATA
-- Version: 2.3
-- IMPORTANT : L'utilisateur admin est cree par DataInitializer.java
--             (passwordEncoder.encode("admin123") - login: admin/admin123)
--             Les roles sont seed ici car ils sont referencies par FK.
-- COLONNES NON REFERENCEES PAR INSERT :
--   - roles.updated_at  : ajoute par V4 (car V1 schema initial oublie)
--                         V4 fait UPDATE SET updated_at = created_at
-- ============================================================

-- ------------------------------------------------------------
-- SEED: 5 ROLES RBAC
-- ------------------------------------------------------------
INSERT INTO roles (name, description, created_at) VALUES
('ADMIN', 'Administrateur systeme - acces complet a toutes les fonctionnalites', CURRENT_TIMESTAMP),
('PROJECT_MANAGER', 'Chef de projet - gestion des projets et des membres', CURRENT_TIMESTAMP),
('DEVELOPER', 'Developpeur - traite les tickets qui lui sont assignes', CURRENT_TIMESTAMP),
('REPORTER', 'Rapporteur - peut creer et suivre des tickets', CURRENT_TIMESTAMP),
('VIEWER', 'Observateur - lecture seule sur les projets autorises', CURRENT_TIMESTAMP)
ON CONFLICT (name) DO NOTHING;
