-- ============================================================================
-- Migration 0005: Streaks, late-flag, notifications
-- ============================================================================

-- ---------------------------------------------------------------------------
-- reports: add late_flag and submitted_at_ist (Asia/Kolkata HH:MM for display)
-- ---------------------------------------------------------------------------
alter table reports
  add column if not exists late_flag    boolean not null default false,
  add column if not exists submitted_at_ist text;  -- e.g. "13:45"

-- ---------------------------------------------------------------------------
-- team_streaks: per-team streak counters (both morning + EOD = 1 streak day)
-- ---------------------------------------------------------------------------
create table if not exists team_streaks (
  id               uuid primary key default gen_random_uuid(),
  team_id          uuid not null unique references teams (id) on delete cascade,
  current_streak   integer not null default 0,
  longest_streak   integer not null default 0,
  last_streak_date date,                          -- last date both reports were submitted
  updated_at       timestamptz not null default now()
);
create index if not exists idx_team_streaks_team on team_streaks (team_id);

drop trigger if exists trg_team_streaks_updated on team_streaks;
create trigger trg_team_streaks_updated
  before update on team_streaks
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- notifications: one row per event (report submitted, late, etc.)
-- ---------------------------------------------------------------------------
create table if not exists notifications (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid references teams (id) on delete cascade,
  report_id   uuid references reports (id) on delete cascade,
  type        text not null,            -- 'report_submitted' | 'report_late' | 'streak_broken' | 'streak_milestone'
  title       text not null,
  body        text,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists idx_notifications_read   on notifications (is_read, created_at desc);
create index if not exists idx_notifications_team   on notifications (team_id, created_at desc);

-- RLS: notifications readable only by owner/admin (via service role in backend)
alter table notifications enable row level security;
drop policy if exists notifications_admin_select on notifications;
create policy notifications_admin_select on notifications
  for select to authenticated
  using (public.is_owner_admin());
