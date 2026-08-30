-- =====================================================================
-- MANTIS TT PLATFORM - MIGRATION V3
-- Alignement exact du schema avec le Cahier des Charges §8 + BF features
--   - Colonnes: corrections de types/noms selon CDC Table 8.1 → 8.10
--   - Colonnes manquantes: project_members.joined_at, tickets.resolution*
--   - Tables manquantes: versions, ticket_relations (BF-PROJECT-011 & BF-TICKET-020)
--   - FK manquantes: tickets.target_version_id, tickets.fix_version_id
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABLE users - aligner colonnes avec CDC Table 8.1
-- ---------------------------------------------------------------------

-- Renommer password -> password_hash (CDC utilise password_hash et JPA
-- le champ passwordHash s'attend a password_hash via snake_case)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='users' AND column_name='password'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='users' AND column_name='password_hash'
    ) THEN
        ALTER TABLE users RENAME COLUMN password TO password_hash;
    END IF;
END $$;

-- Agrandir username VARCHAR(50) -> VARCHAR(100)
ALTER TABLE users ALTER COLUMN username TYPE VARCHAR(100);

-- Agrandir email VARCHAR(100) -> VARCHAR(255) (RFC 5321 max 254 + buffer)
ALTER TABLE users ALTER COLUMN email TYPE VARCHAR(255);

-- first_name / last_name VARCHAR(50) -> VARCHAR(100)
ALTER TABLE users ALTER COLUMN first_name TYPE VARCHAR(100);
ALTER TABLE users ALTER COLUMN last_name TYPE VARCHAR(100);

-- ---------------------------------------------------------------------
-- 2. TABLE roles - aligner CDC Table 8.2 (description TEXT)
-- ---------------------------------------------------------------------
ALTER TABLE roles ALTER COLUMN description TYPE TEXT;

-- ---------------------------------------------------------------------
-- 3. TABLE projects - aligner CDC Table 8.4 + created_by NOT NULL
-- ---------------------------------------------------------------------
ALTER TABLE projects ALTER COLUMN name TYPE VARCHAR(150);

-- ---------------------------------------------------------------------
-- 4. TABLE project_members - AJOUTER joined_at (CDC Table 8.5)
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='project_members' AND column_name='joined_at'
    ) THEN
        ALTER TABLE project_members
            ADD COLUMN joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
    END IF;
END $$;

-- ---------------------------------------------------------------------
-- 5. TABLE tickets - aligner CDC Table 8.6 + ajouts BF requis
-- ---------------------------------------------------------------------

-- title VARCHAR(200) -> VARCHAR(255)
ALTER TABLE tickets ALTER COLUMN title TYPE VARCHAR(255);

-- description NOT NULL (CDC : description détaillée - BF-TICKET-001 obligatoire lors création)
UPDATE tickets SET description = '' WHERE description IS NULL;
ALTER TABLE tickets ALTER COLUMN description SET NOT NULL;

-- AJOUT: resolution (FIXED/WONTFIX/DUPLICATE/INVALID/CANNOT_REPRODUCE/NOT_A_BUG)
-- (BF-TICKET-014 : résolution + description)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='tickets' AND column_name='resolution'
    ) THEN
        ALTER TABLE tickets ADD COLUMN resolution VARCHAR(30);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='tickets' AND column_name='resolution_description'
    ) THEN
        ALTER TABLE tickets ADD COLUMN resolution_description TEXT;
    END IF;
END $$;

-- ---------------------------------------------------------------------
-- 6. TABLE notifications - title VARCHAR(200) -> VARCHAR(255) (CDC Table 8.10)
-- ---------------------------------------------------------------------
ALTER TABLE notifications ALTER COLUMN title TYPE VARCHAR(255);

-- =====================================================================
-- 7. TABLE versions (BF-PROJECT-011 à 013 - Gestion versions/releases)
-- =====================================================================
CREATE TABLE IF NOT EXISTS versions (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    version_number VARCHAR(100) NOT NULL,
    description TEXT,
    planned_date TIMESTAMP,
    release_date TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED',
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_versions_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    CONSTRAINT fk_versions_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Unicité: (project_id, version_number) - une version number par projet
CREATE UNIQUE INDEX IF NOT EXISTS ux_versions_project_number
    ON versions(project_id, version_number);

CREATE INDEX IF NOT EXISTS idx_versions_project ON versions(project_id);
CREATE INDEX IF NOT EXISTS idx_versions_status ON versions(status);
CREATE INDEX IF NOT EXISTS idx_versions_planned_date ON versions(planned_date);

-- =====================================================================
-- 8. AJOUT FK tickets -> versions (BF-PROJECT-012 association ticket version)
-- =====================================================================

-- target_version_id = version cible / prévue pour résoudre ce ticket
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='tickets' AND column_name='target_version_id'
    ) THEN
        ALTER TABLE tickets ADD COLUMN target_version_id BIGINT
            CONSTRAINT fk_tickets_target_version REFERENCES versions(id) ON DELETE SET NULL;
    END IF;
END $$;

-- fix_version_id = version dans laquelle le ticket a été résolu
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='tickets' AND column_name='fix_version_id'
    ) THEN
        ALTER TABLE tickets ADD COLUMN fix_version_id BIGINT
            CONSTRAINT fk_tickets_fix_version REFERENCES versions(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_tickets_target_version ON tickets(target_version_id);
CREATE INDEX IF NOT EXISTS idx_tickets_fix_version ON tickets(fix_version_id);

-- =====================================================================
-- 9. TABLE ticket_relations (BF-TICKET-020 + §2.11.7 Relations entre tickets)
--    Types de relation: DEPENDS_ON, BLOCKS, RELATED_TO, DUPLICATE_OF, SUBTASK_OF
-- =====================================================================
CREATE TABLE IF NOT EXISTS ticket_relations (
    id BIGSERIAL PRIMARY KEY,
    source_ticket_id BIGINT NOT NULL,
    target_ticket_id BIGINT NOT NULL,
    relation_type VARCHAR(30) NOT NULL,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ticket_relations_source FOREIGN KEY (source_ticket_id)
        REFERENCES tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_ticket_relations_target FOREIGN KEY (target_ticket_id)
        REFERENCES tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_ticket_relations_creator FOREIGN KEY (created_by)
        REFERENCES users(id) ON DELETE SET NULL,
    -- Pas de double relation exacte (source, cible, type) en double
    CONSTRAINT ux_ticket_relations_unique
        UNIQUE (source_ticket_id, target_ticket_id, relation_type),
    -- Interdire une relation reflexive (ticket lié a lui-même)
    CONSTRAINT chk_ticket_relations_not_self
        CHECK (source_ticket_id <> target_ticket_id)
);

CREATE INDEX IF NOT EXISTS idx_ticket_relations_source ON ticket_relations(source_ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_relations_target ON ticket_relations(target_ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_relations_type ON ticket_relations(relation_type);
