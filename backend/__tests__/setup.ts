/**
 * Jest Test Setup
 * Global mocks and configurations
 */

// Mock environment variables
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
process.env.WEBHOOK_SECRET = "test-webhook-secret";
process.env.ADMIN_SECRET = "test-admin-secret";
// NODE_ENV is read-only, set via jest config instead

// Extend timeout for async operations
jest.setTimeout(10000);
