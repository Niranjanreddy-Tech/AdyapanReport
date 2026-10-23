#!/usr/bin/env node
/**
 * Pre-commit secrets guard.
 * Run via git pre-commit hook or: node scripts/check-secrets.js
 *
 * Fails (exit 1) if any staged file looks like it contains real secrets.
 * Add to .git/hooks/pre-commit:
 *   #!/bin/sh
 *   node scripts/check-secrets.js || exit 1
 */
import { execSync } from 'node:child_process';

const DANGER_PATTERNS = [
  // Real Supabase service role keys start with eyJ (JWT)
  /SUPABASE_SERVICE_ROLE_KEY=eyJ/,
  // Real DB passwords (postgres connection string with non-placeholder password)
  /DATABASE_URL=postgresql:\/\/[^:]+:[^@]{8,}@/,
  // Supabase URL with real project ref (not placeholder)
  /SUPABASE_URL=https:\/\/[a-z]{20}\.supabase\.co/,
  // Seed passcodes (should never be committed)
  /SEED_OWNER_PASSCODE=(?!your-)/,
  /SEED_TEAM_PASSCODE_/,
  // Session secrets that aren't placeholders
  /SESSION_SECRET=(?!change-me|your-)/,
  /PASSCODE_PEPPER=(?!change-me|your-)/,
];

const BLOCKED_FILES = [/\.env$/, /\.env\./];

let staged;
try {
  staged = execSync('git diff --cached --name-only', { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
} catch {
  // Not in a git repo or no staged files — allow
  process.exit(0);
}

let found = false;

for (const file of staged) {
  // Block any .env file being committed
  if (BLOCKED_FILES.some((p) => p.test(file))) {
    console.error(`\x1b[31m[secrets-guard] BLOCKED: Attempting to commit env file: ${file}\x1b[0m`);
    console.error('  → Remove it: git reset HEAD ' + file);
    found = true;
    continue;
  }

  // Scan file content for secret patterns
  let content;
  try {
    content = execSync(`git show :${file}`, { encoding: 'utf8' });
  } catch {
    continue;
  }

  for (const pattern of DANGER_PATTERNS) {
    if (pattern.test(content)) {
      console.error(`\x1b[31m[secrets-guard] BLOCKED: Secret pattern found in ${file}: ${pattern}\x1b[0m`);
      found = true;
    }
  }
}

if (found) {
  console.error('\n\x1b[31m[secrets-guard] Commit aborted. Remove secrets before committing.\x1b[0m');
  console.error('See docs/security.md for rotation steps.\n');
  process.exit(1);
}

console.log('\x1b[32m[secrets-guard] No secrets found in staged files. ✓\x1b[0m');
