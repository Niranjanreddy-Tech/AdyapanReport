-- ============================================================================
-- Migration 0003: unique label on team_passcodes to support idempotent seeds
-- ============================================================================
create unique index if not exists uq_team_passcodes_label on team_passcodes (label);
