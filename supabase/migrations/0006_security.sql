-- ============================================================================
-- Migration 0006: Security hardening
-- ============================================================================

-- ── Passcode attempt lockout tracking ────────────────────────────────────────
create table if not exists passcode_attempts (
  id           uuid primary key default gen_random_uuid(),
  ip_address   text not null,
  attempted_at timestamptz not null default now()
);
-- TTL index: rows older than 15 min are ignored in queries; a periodic job or
-- the cleanup function below removes them.
create index if not exists idx_passcode_attempts_ip_time
  on passcode_attempts (ip_address, attempted_at desc);

-- ── team_passcodes: add updated_at (L10) ────────────────────────────────────
alter table team_passcodes
  add column if not exists updated_at timestamptz not null default now();

create or replace function set_passcode_updated()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists trg_team_passcodes_updated on team_passcodes;
create trigger trg_team_passcodes_updated
  before update on team_passcodes
  for each row execute function set_passcode_updated();

-- ── RLS on passcode_attempts: service-role only ─────────────────────────────
alter table passcode_attempts enable row level security;
-- No permissive policies → clients cannot read/write this table.

-- ── Notification auto-purge function (L9) ───────────────────────────────────
-- Call this from a pg_cron job or a scheduled backend task:
--   select purge_old_notifications();
create or replace function purge_old_notifications(days_to_keep int default 30)
returns int
language plpgsql
as $$
declare deleted int;
begin
  delete from notifications
  where created_at < now() - (days_to_keep || ' days')::interval
    and is_read = true;
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;
