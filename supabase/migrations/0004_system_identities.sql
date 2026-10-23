-- ============================================================================
-- Migration 0004: allow system (passcode) identities without an auth.users row
-- ============================================================================
-- The passcode flow needs a profile identity to attribute reports to, but a
-- shared passcode is not a Supabase Auth user. We relax the hard FK from
-- profiles.id -> auth.users(id) so system identities can exist. Real Supabase
-- Auth users still get a profile via the on_auth_user_created trigger; their
-- ids simply match auth.users(id) by construction.
-- ============================================================================

alter table profiles
  drop constraint if exists profiles_id_fkey;

-- A stable key to resolve/claim a system identity for a passcode grant.
alter table profiles
  add column if not exists system_key text unique;
