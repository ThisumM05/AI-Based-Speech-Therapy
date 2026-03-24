/**
 * Jest Setup Configuration
 * Global setup for all test files
 */

// Load environment variables for testing
require('dotenv').config({ path: '.env.test' });

// If no test environment file exists, use regular .env
if (!process.env.NODE_ENV) {
    require('dotenv').config();
}

// Set test environment
process.env.NODE_ENV = 'test';

// Increase timeout for database operations
jest.setTimeout(30000);

// Global test configuration
beforeAll(() => {
    console.log('🧪 Starting test suite...');
    console.log(`📊 Node Environment: ${process.env.NODE_ENV}`);
    console.log(`🗄️  Database: ${process.env.DB_NAME || 'secure_speech_therapy'}`);
});

afterAll(() => {
    console.log('✅ Test suite completed');
});

// Handle uncaught exceptions during tests
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception during test:', error);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection during test:', reason);
});

// Mock console errors in tests to reduce noise (optional)
// Uncomment if you want to reduce console output during tests
/*
const originalConsoleError = console.error;
console.error = (...args) => {
  // Only show errors in development
  if (process.env.NODE_ENV === 'development') {
    originalConsoleError(...args);
  }
};
*/