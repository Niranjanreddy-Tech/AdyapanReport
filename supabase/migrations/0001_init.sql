-- ============================================================================
-- Adyapan Daily Team Reporting System
-- Migration 0001: Core schema
-- ============================================================================
-- All timestamps stored in UTC (timestamptz). Business/reporting dates stored
-- as DATE representing the Asia/Kolkata business day.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type app_role as enum ('owner', 'admin', 'manager', 'member');
  end if;
  if not exists (select 1 from pg_type where typname = 'report_type') then
    create type report_type as enum ('morning', 'eod');
  end if;
  if not exists (select 1 from pg_type where typname = 'report_status') then
    create type report_status as enum ('submitted', 'revised');
  end if;
  if not exists (select 1 from pg_type where typname = 'question_type') then
    create type question_type as enum (
      'short_text', 'long_text', 'integer', 'decimal', 'currency',
      'date', 'dropdown', 'yes_no', 'multi_select'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'membership_role') then
    create type membership_role as enum ('lead', 'member');
  end if;
end$$;

-- ---------------------------------------------------------------------------
-- updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- teams
-- ---------------------------------------------------------------------------
create table if not exists teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists idx_teams_is_active on teams (is_active);

-- ---------------------------------------------------------------------------
-- profiles  (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  role        app_role not null default 'member',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_profiles_role on profiles (role);
create index if not exists idx_profiles_is_active on profiles (is_active);

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- team_memberships
-- ---------------------------------------------------------------------------
create table if not exists team_memberships (
  id              uuid primary key default gen_random_uuid(),
  team_id         uuid not null references teams (id) on delete cascade,
  user_id         uuid not null references profiles (id) on delete cascade,
  membership_role membership_role not null default 'member',
  created_at      timestamptz not null default now(),
  unique (team_id, user_id)
);
create index if not exists idx_memberships_user on team_memberships (user_id);
create index if not exists idx_memberships_team on team_memberships (team_id);

-- ---------------------------------------------------------------------------
-- report_templates
-- ---------------------------------------------------------------------------
create table if not exists report_templates (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references teams (id) on delete cascade,
  report_type report_type not null,
  title       text not null,
  description text,
  version     integer not null default 1,
  is_active   boolean not null default true,
  created_by  uuid references profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- Only one active template per team+report_type
create unique index if not exists uq_template_active
  on report_templates (team_id, report_type)
  where is_active;
create index if not exists idx_templates_team on report_templates (team_id);

drop trigger if exists trg_templates_updated_at on report_templates;
create trigger trg_templates_updated_at
  before update on report_templates
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- report_questions
-- ---------------------------------------------------------------------------
create table if not exists report_questions (
  id                uuid primary key default gen_random_uuid(),
  template_id       uuid not null references report_templates (id) on delete cascade,
  field_key         text not null,
  label             text not null,
  question_type     question_type not null,
  validation_config jsonb not null default '{}'::jsonb,
  options           jsonb not null default '[]'::jsonb,
  is_required       boolean not null default false,
  display_order     integer not null default 0,
  is_active         boolean not null default true,
  unique (template_id, field_key)
);
create index if not exists idx_questions_template on report_questions (template_id, display_order);

-- ---------------------------------------------------------------------------
-- reports
-- ---------------------------------------------------------------------------
create table if not exists reports (
  id              uuid primary key default gen_random_uuid(),
  team_id         uuid not null references teams (id) on delete restrict,
  template_id     uuid references report_templates (id) on delete set null,
  submitted_by    uuid not null references profiles (id) on delete restrict,
  report_type     report_type not null,
  reporting_date  date not null,
  status          report_status not null default 'submitted',
  answers         jsonb not null default '{}'::jsonb,
  revision_number integer not null default 0,
  submitted_at    timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- Prevent duplicate submissions per team/user/date/type
create unique index if not exists uq_report_unique
  on reports (team_id, submitted_by, reporting_date, report_type);
create index if not exists idx_reports_team_date on reports (team_id, reporting_date);
create index if not exists idx_reports_date on reports (reporting_date);
create index if not exists idx_reports_submitted_by on reports (submitted_by);
create index if not exists idx_reports_type on reports (report_type);

drop trigger if exists trg_reports_updated_at on reports;
create trigger trg_reports_updated_at
  before update on reports
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- report_revisions
-- ---------------------------------------------------------------------------
create table if not exists report_revisions (
  id               uuid primary key default gen_random_uuid(),
  report_id        uuid not null references reports (id) on delete cascade,
  revision_number  integer not null,
  previous_answers jsonb not null default '{}'::jsonb,
  revised_answers  jsonb not null default '{}'::jsonb,
  revised_by       uuid references profiles (id) on delete set null,
  reason           text,
  created_at       timestamptz not null default now(),
  unique (report_id, revision_number)
);
create index if not exists idx_revisions_report on report_revisions (report_id);

-- ---------------------------------------------------------------------------
-- audit_logs
-- ---------------------------------------------------------------------------
create table if not exists audit_logs (
  id             uuid primary key default gen_random_uuid(),
  actor_user_id  uuid references profiles (id) on delete set null,
  action         text not null,
  resource_type  text not null,
  resource_id    text,
  metadata       jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now()
);
create index if not exists idx_audit_actor on audit_logs (actor_user_id);
create index if not exists idx_audit_created on audit_logs (created_at);

-- ---------------------------------------------------------------------------
-- team_passcodes  (hashed passcodes for initial team UX; never plain text)
-- ---------------------------------------------------------------------------
create table if not exists team_passcodes (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid references teams (id) on delete cascade,
  label       text not null,
  passcode_hash text not null,
  grants_role app_role not null default 'member',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists idx_passcodes_active on team_passcodes (is_active);

-- ---------------------------------------------------------------------------
-- Auto-create a profile when an auth user is created
-- ---------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'member')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
