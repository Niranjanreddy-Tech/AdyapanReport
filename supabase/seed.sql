-- ============================================================================
-- Seed: teams (idempotent). Re-running will not duplicate rows.
-- Report templates/questions and passcodes are seeded via the Node script
-- (apps/api: npm run seed) because they require bcrypt hashing and structured
-- JSON question definitions.
-- ============================================================================

insert into teams (name, slug) values
  ('TEAM Manpreet',      'team-manpreet'),
  ('TEAM Prabhjot',      'team-prabhjot'),
  ('TEAM Harry',         'team-harry'),
  ('TEAM Vineeth',       'team-vineeth'),
  ('TEAM Priyanshu',     'team-priyanshu'),
  ('TEAM Shreyashi',     'team-shreyashi'),
  ('TEAM Hustlers',      'team-hustlers'),
  ('TEAM Azad',          'team-azad'),
  ('TEAM Anurag',        'team-anurag'),
  ('TEAM Hemant',        'team-hemant'),
  ('HR Team',            'hr-team'),
  ('Postsales and Ops',  'postsales-ops'),
  ('Tech Team',          'tech-team'),
  ('I''m a Manager',     'manager')
on conflict (slug) do update
  set name = excluded.name,
      is_active = true;
