-- ============================================================================
-- Migration 0002: Row Level Security policies
-- ============================================================================
-- Principle: least privilege. The backend uses the service-role key which
-- bypasses RLS and performs its own authorization. These policies protect any
-- direct client (anon/authenticated) access via the Supabase client.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions (security definer, read current user's role/state)
-- ---------------------------------------------------------------------------
create or replace function public.current_role()
returns app_role
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_active_user()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select is_active from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_owner_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_active_user()
     and public.current_role() in ('owner', 'admin');
$$;

create or replace function public.is_member_of(p_team uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_active_user() and exists (
    select 1 from public.team_memberships m
    where m.team_id = p_team and m.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------
alter table teams             enable row level security;
alter table profiles          enable row level security;
alter table team_memberships  enable row level security;
alter table report_templates  enable row level security;
alter table report_questions  enable row level security;
alter table reports           enable row level security;
alter table report_revisions  enable row level security;
alter table audit_logs        enable row level security;
alter table team_passcodes    enable row level security;

-- ---------------------------------------------------------------------------
-- teams: any active authenticated user may read active teams
-- ---------------------------------------------------------------------------
drop policy if exists teams_select on teams;
create policy teams_select on teams
  for select to authenticated
  using (is_active and public.is_active_user());

drop policy if exists teams_admin_write on teams;
create policy teams_admin_write on teams
  for all to authenticated
  using (public.is_owner_admin())
  with check (public.is_owner_admin());

-- ---------------------------------------------------------------------------
-- profiles: user reads own; owner/admin read all. Users may NOT change role.
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_self on profiles;
create policy profiles_select_self on profiles
  for select to authenticated
  using (id = auth.uid() or public.is_owner_admin());

-- Self update limited: cannot change role or is_active (enforced by check
-- comparing to existing values). Owner/admin handled via backend service role.
drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles
  for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and is_active = (select p.is_active from public.profiles p where p.id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- team_memberships: user reads own; owner/admin manage all.
-- Users cannot grant themselves access (no self insert).
-- ---------------------------------------------------------------------------
drop policy if exists memberships_select on team_memberships;
create policy memberships_select on team_memberships
  for select to authenticated
  using (user_id = auth.uid() or public.is_owner_admin());

drop policy if exists memberships_admin_write on team_memberships;
create policy memberships_admin_write on team_memberships
  for all to authenticated
  using (public.is_owner_admin())
  with check (public.is_owner_admin());

-- ---------------------------------------------------------------------------
-- report_templates / report_questions: team members read; owner/admin write
-- ---------------------------------------------------------------------------
drop policy if exists templates_select on report_templates;
create policy templates_select on report_templates
  for select to authenticated
  using (
    is_active and (public.is_member_of(team_id) or public.is_owner_admin())
  );

drop policy if exists templates_admin_write on report_templates;
create policy templates_admin_write on report_templates
  for all to authenticated
  using (public.is_owner_admin())
  with check (public.is_owner_admin());

drop policy if exists questions_select on report_questions;
create policy questions_select on report_questions
  for select to authenticated
  using (
    exists (
      select 1 from report_templates t
      where t.id = template_id
        and (public.is_member_of(t.team_id) or public.is_owner_admin())
    )
  );

drop policy if exists questions_admin_write on report_questions;
create policy questions_admin_write on report_questions
  for all to authenticated
  using (public.is_owner_admin())
  with check (public.is_owner_admin());

-- ---------------------------------------------------------------------------
-- reports: author reads/writes own; team members of same team may read;
-- owner/admin read all.
-- ---------------------------------------------------------------------------
drop policy if exists reports_select on reports;
create policy reports_select on reports
  for select to authenticated
  using (
    submitted_by = auth.uid()
    or public.is_member_of(team_id)
    or public.is_owner_admin()
  );

drop policy if exists reports_insert_own on reports;
create policy reports_insert_own on reports
  for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and public.is_member_of(team_id)
  );

drop policy if exists reports_update_own on reports;
create policy reports_update_own on reports
  for update to authenticated
  using (submitted_by = auth.uid() or public.is_owner_admin())
  with check (submitted_by = auth.uid() or public.is_owner_admin());

-- ---------------------------------------------------------------------------
-- report_revisions: readable by report readers; owner/admin write
-- ---------------------------------------------------------------------------
drop policy if exists revisions_select on report_revisions;
create policy revisions_select on report_revisions
  for select to authenticated
  using (
    exists (
      select 1 from reports r
      where r.id = report_id
        and (r.submitted_by = auth.uid()
             or public.is_member_of(r.team_id)
             or public.is_owner_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- audit_logs: owner/admin read only. Writes happen via service role.
-- ---------------------------------------------------------------------------
drop policy if exists audit_select on audit_logs;
create policy audit_select on audit_logs
  for select to authenticated
  using (public.is_owner_admin());

-- ---------------------------------------------------------------------------
-- team_passcodes: no client access at all (service role only).
-- RLS enabled with no permissive policies => denied for anon/authenticated.
-- ---------------------------------------------------------------------------
