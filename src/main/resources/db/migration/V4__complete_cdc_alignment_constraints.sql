-- =====================================================================
-- MANTIS TT PLATFORM - MIGRATION V4
-- Alignement COMPLET du schema avec Cahier des Charges Chapitre 8 + BF
--   + Colonnes MANQUANTES vs entites JPA (roles.updated_at, etc.)
--   + BF-PROJECT-004 : role specifique par membre de projet
--   + Corrections DEFAULT mismatches (priority MEDIUM -> NORMAL, etc.)
--   + Contraintes NOT NULL vs JPA @Column(nullable=false)
--   + Contraintes CHECK (CDC §8.17.4 contraintes de validite)
--   + CHECK file_size <= 25 Mo (contrainte projet)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ROLES TABLE - colonne updated_at MANQUANTE vs Role.java L33-34
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='roles' AND column_name='updated_at'
    ) THEN
        ALTER TABLE roles ADD COLUMN updated_at TIMESTAMP;
    END IF;
END $$;

UPDATE roles SET updated_at = created_at WHERE updated_at IS NULL;
ALTER TABLE roles ALTER COLUMN updated_at SET NOT NULL;
ALTER TABLE roles ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;

-- ---------------------------------------------------------------------
-- 2. PROJECT_MEMBERS - BF-PROJECT-004 : role specifique par membre
--    "Chaque membre doit etre associe a un role specifique au sein du projet"
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='project_members' AND column_name='role_id'
    ) THEN
        ALTER TABLE project_members
            ADD COLUMN role_id BIGINT
            CONSTRAINT fk_pm_role REFERENCES roles(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_pm_role ON project_members(role_id);

-- ---------------------------------------------------------------------
-- 3. TICKETS - correction des DEFAULT values vs JPA Ticket.java
--    Priority : DB default 'MEDIUM' invalide vs JPA PRIORITY_NORMAL = 'NORMAL'
--    Severity : DB default 'MAJOR'  vs JPA default SEVERITY_MINOR = 'MINOR'
-- ---------------------------------------------------------------------

-- Corriger les valeurs existantes MEDIUM -> NORMAL avant ajout CHECK
UPDATE tickets SET priority = 'NORMAL' WHERE priority = 'MEDIUM' OR priority IS NULL;
UPDATE tickets SET severity = 'MINOR' WHERE severity IS NULL;

ALTER TABLE tickets ALTER COLUMN priority SET DEFAULT 'NORMAL';
ALTER TABLE tickets ALTER COLUMN severity SET DEFAULT 'MINOR';

-- ---------------------------------------------------------------------
-- 4. ATTACHMENTS - file_size NOT NULL vs Attachment.java L31 (nullable=false)
--    + CHECK 25 Mo = 26214400 octets
-- ---------------------------------------------------------------------
UPDATE attachments SET file_size = 0 WHERE file_size IS NULL;
ALTER TABLE attachments ALTER COLUMN file_size SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_attachments_size_25mb'
    ) THEN
        ALTER TABLE attachments ADD CONSTRAINT chk_attachments_size_25mb
            CHECK (file_size >= 0 AND file_size <= 26214400);
    END IF;
END $$;

-- ---------------------------------------------------------------------
-- 5. NOTIFICATIONS - message NOT NULL vs Notification.java L25-26
-- ---------------------------------------------------------------------
UPDATE notifications SET message = '' WHERE message IS NULL;
ALTER TABLE notifications ALTER COLUMN message SET NOT NULL;

-- ---------------------------------------------------------------------
-- 6. CONTRAINTES CHECK VALIDITE (CDC §8.17.4 - valeurs enumerees autorisees)
--    Toutes les valeurs correspondent aux constantes dans les entites JPA
-- ---------------------------------------------------------------------

-- users.status (User.java STATUS_ACTIVE / STATUS_INACTIVE)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_users_status'
    ) THEN
        ALTER TABLE users ADD CONSTRAINT chk_users_status
            CHECK (status IN ('ACTIVE', 'INACTIVE', 'LOCKED', 'PENDING'));
    END IF;
END $$;

-- projects.status (Project.java STATUS_ACTIVE / STATUS_ARCHIVED)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_projects_status'
    ) THEN
        ALTER TABLE projects ADD CONSTRAINT chk_projects_status
            CHECK (status IN ('ACTIVE', 'ARCHIVED', 'SUSPENDED'));
    END IF;
END $$;

-- categories.status (Category.java STATUS_ACTIVE / STATUS_INACTIVE)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_categories_status'
    ) THEN
        ALTER TABLE categories ADD CONSTRAINT chk_categories_status
            CHECK (status IN ('ACTIVE', 'INACTIVE'));
    END IF;
END $$;

-- tickets.status (Ticket.java STATUS_NEW ... STATUS_REOPENED)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_status'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_status
            CHECK (status IN ('NEW', 'ASSIGNED', 'IN_PROGRESS',
                              'RESOLVED', 'CLOSED', 'REOPENED'));
    END IF;
END $$;

-- tickets.priority (Ticket.java PRIORITY_LOW ... PRIORITY_CRITICAL)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_priority'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_priority
            CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'CRITICAL'));
    END IF;
END $$;

-- tickets.severity (Ticket.java SEVERITY_MINOR ... SEVERITY_BLOCKER)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_severity'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_severity
            CHECK (severity IN ('MINOR', 'NORMAL', 'MAJOR', 'BLOCKER'));
    END IF;
END $$;

-- tickets.type (Ticket.java TYPE_BUG ... TYPE_ENHANCEMENT)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_type'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_type
            CHECK (type IN ('BUG', 'FEATURE', 'TASK', 'INCIDENT',
                            'SERVICE_REQUEST', 'QUESTION', 'ENHANCEMENT'));
    END IF;
END $$;

-- tickets.resolution (Ticket.java RESOLUTION_FIXED ... RESOLUTION_NOT_A_BUG)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_resolution'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_resolution
            CHECK (resolution IS NULL OR resolution IN (
                'FIXED', 'WONTFIX', 'DUPLICATE',
                'INVALID', 'CANNOT_REPRODUCE', 'NOT_A_BUG'));
    END IF;
END $$;

-- versions.status (Version.java STATUS_PLANNED ... STATUS_ARCHIVED)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_versions_status'
    ) THEN
        ALTER TABLE versions ADD CONSTRAINT chk_versions_status
            CHECK (status IN ('PLANNED', 'IN_PROGRESS', 'RELEASED', 'ARCHIVED'));
    END IF;
END $$;

-- ticket_relations.relation_type (TicketRelation.java TYPE_DEPENDS_ON ...)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_ticket_relations_type'
    ) THEN
        ALTER TABLE ticket_relations ADD CONSTRAINT chk_ticket_relations_type
            CHECK (relation_type IN (
                'DEPENDS_ON', 'BLOCKS', 'RELATED_TO',
                'DUPLICATE_OF', 'SUBTASK_OF'));
    END IF;
END $$;

-- ---------------------------------------------------------------------
-- 7. CDC §8.17.4 + §8.18.3 - contraintes metier sur les dates tickets
--    resolved_at ne peut etre renseigne que si status = RESOLVED ou CLOSED ou REOPENED
--    closed_at   ne peut etre renseigne que si status = CLOSED
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_resolved_at_date'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_resolved_at_date
            CHECK ((resolved_at IS NULL) OR (status IN ('RESOLVED','CLOSED','REOPENED')));
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'chk_tickets_closed_at_date'
    ) THEN
        ALTER TABLE tickets ADD CONSTRAINT chk_tickets_closed_at_date
            CHECK ((closed_at IS NULL) OR (status = 'CLOSED'));
    END IF;
END $$;

-- ---------------------------------------------------------------------
-- 8. INDEX supplementaires pour performance (recherche avancee + stats)
--    CDC §2.10 + BF-TICKET-007 BF-REPORT tables de bord
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_tickets_status_priority
    ON tickets(status, priority);
CREATE INDEX IF NOT EXISTS idx_tickets_project_status
    ON tickets(project_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_project_assignee
    ON tickets(project_id, assignee_id);
CREATE INDEX IF NOT EXISTS idx_tickets_due_date
    ON tickets(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_attachments_file_size
    ON attachments(file_size);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read
    ON notifications(user_id, is_read, created_at DESC);
