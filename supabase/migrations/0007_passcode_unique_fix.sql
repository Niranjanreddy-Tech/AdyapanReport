-- ============================================================================
-- Migration 0007: Tighten passcode uniqueness — (team_id, label) not just label
-- ============================================================================
-- Drop the label-only unique index from migration 0003 and replace it with a
-- partial unique index per team. The owner passcode (team_id IS NULL) keeps its
-- own unique constraint on label.
-- ============================================================================

drop index if exists uq_team_passcodes_label;

-- Unique per team (non-null team_id)
create unique index if not exists uq_team_passcode_per_team
  on team_passcodes (team_id, label)
  where team_id is not null;

-- Unique for owner (team_id IS NULL) — only one owner passcode per label
create unique index if not exists uq_owner_passcode_label
  on team_passcodes (label)
  where team_id is null;
