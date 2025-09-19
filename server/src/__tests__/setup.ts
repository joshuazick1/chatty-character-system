import { config } from 'dotenv';
import { DatabaseFactory } from '../storage/DatabaseInterface';
import { cleanupRateLimitInterval } from '../middleware/security';

// Load test environment variables
config({ path: '.env.test' });

// Global test setup
beforeAll(async () => {
  // Ensure we're in test environment
  process.env.NODE_ENV = 'test';
});

afterAll(async () => {
  // Clean up rate limiting interval to prevent open handles
  cleanupRateLimitInterval();
});

// Mock console methods to reduce noise during tests
global.console = {
  ...console,
  // Keep log and warn for debugging, but suppress info and debug
  info: jest.fn(),
  debug: jest.fn(),
};