/**
 * Test env bootstrap. Provides safe placeholder values so modules that read
 * config (e.g. createApp) can be imported without a real Supabase project.
 * These values never touch a real service during unit/integration tests that
 * only exercise unauthenticated routes like /health.
 */
process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '4100';
process.env.SUPABASE_URL ??= 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test-service-role-key';
process.env.SUPABASE_ANON_KEY ??= 'test-anon-key';
process.env.SUPABASE_JWT_SECRET ??= 'test-jwt-secret';
process.env.PASSCODE_PEPPER ??= 'test-pepper';
process.env.SESSION_SECRET ??= 'test-session-secret-at-least-16-chars';
process.env.CORS_ORIGINS ??= 'http://localhost:5173';
// Placeholder so env schema validation passes in tests (no real DB is opened)
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
