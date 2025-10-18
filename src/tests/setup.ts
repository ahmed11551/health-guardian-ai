// Test setup file
import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Set test environment
process.env.NODE_ENV = 'test';

// Mock console methods to reduce noise in tests
const originalConsole = console;
global.console = {
  ...originalConsole,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Global test timeout
jest.setTimeout(30000);

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});

// Global test utilities
global.testUtils = {
  generateTestUser: () => ({
    email: `test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User',
    dateOfBirth: '1990-01-01',
    gender: 'male',
    acceptTerms: true,
    acceptPrivacy: true
  }),
  
  generateTestMetric: () => ({
    metricType: 'heart_rate',
    value: Math.floor(Math.random() * 40) + 60, // 60-100 bpm
    unit: 'bpm',
    timestamp: new Date().toISOString(),
    source: 'manual_entry',
    quality: 'high'
  }),
  
  generateTestDevice: () => ({
    name: 'Test Device',
    type: 'smartwatch',
    manufacturer: 'TestCorp',
    model: 'TestWatch 1',
    settings: {
      syncInterval: 5,
      dataRetention: 365,
      alertsEnabled: true,
      batteryAlerts: true
    }
  })
};

// Mock external services for testing
jest.mock('../services/DatabaseService', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  transaction: jest.fn(),
  close: jest.fn(),
  initialize: jest.fn()
}));

jest.mock('../services/RedisService', () => ({
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  exists: jest.fn(),
  expire: jest.fn(),
  keys: jest.fn(),
  hGet: jest.fn(),
  hSet: jest.fn(),
  hGetAll: jest.fn(),
  hDel: jest.fn(),
  lPush: jest.fn(),
  rPop: jest.fn(),
  lRange: jest.fn(),
  sAdd: jest.fn(),
  sMembers: jest.fn(),
  sRem: jest.fn(),
  cacheUserSession: jest.fn(),
  getUserSession: jest.fn(),
  cacheHealthMetrics: jest.fn(),
  getCachedHealthMetrics: jest.fn(),
  cacheRiskAssessment: jest.fn(),
  getCachedRiskAssessment: jest.fn(),
  cacheDeviceData: jest.fn(),
  getCachedDeviceData: jest.fn(),
  addToHealthQueue: jest.fn(),
  processHealthQueue: jest.fn(),
  clearHealthQueue: jest.fn(),
  addActiveUser: jest.fn(),
  removeActiveUser: jest.fn(),
  getActiveUsers: jest.fn(),
  isUserActive: jest.fn(),
  close: jest.fn(),
  initialize: jest.fn()
}));

jest.mock('../services/NotificationService', () => ({
  createNotification: jest.fn(),
  getUserNotifications: jest.fn(),
  markAsRead: jest.fn(),
  markAllAsRead: jest.fn(),
  deleteNotification: jest.fn(),
  getUnreadCount: jest.fn(),
  sendHealthAlert: jest.fn(),
  sendRiskWarning: jest.fn(),
  sendRecommendation: jest.fn(),
  sendDeviceAlert: jest.fn(),
  sendEmergencyAlert: jest.fn(),
  processScheduledNotifications: jest.fn(),
  cleanupExpiredNotifications: jest.fn(),
  initialize: jest.fn()
}));

// Export test utilities
export { testUtils };
