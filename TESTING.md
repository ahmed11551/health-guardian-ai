# Health Guardian AI - Testing Guide

## 🧪 Testing Overview

Comprehensive testing strategy for Health Guardian AI covering unit tests, integration tests, end-to-end tests, performance tests, and security tests.

## 🎯 Testing Strategy

### Test Pyramid

```
        /\
       /  \
      / E2E \     <- Few, slow, expensive
     /______\
    /        \
   /Integration\ <- Some, medium speed/cost
  /____________\
 /              \
/   Unit Tests   \ <- Many, fast, cheap
/________________\
```

### Test Types

1. **Unit Tests** (70%) - Test individual functions and methods
2. **Integration Tests** (20%) - Test API endpoints and database interactions
3. **End-to-End Tests** (10%) - Test complete user workflows

## 🛠️ Testing Stack

### Core Testing Tools

```yaml
Testing Stack:
  Unit Testing:
    - Jest (test runner)
    - Supertest (HTTP assertions)
    - @testing-library/jest-dom (DOM matchers)

  Integration Testing:
    - Jest (test runner)
    - Supertest (API testing)
    - Test containers (database)

  End-to-End Testing:
    - Playwright (browser automation)
    - Cypress (alternative)

  Performance Testing:
    - k6 (load testing)
    - Artillery (load testing)

  Security Testing:
    - OWASP ZAP (security scanning)
    - Snyk (dependency scanning)

  Mocking:
    - Jest mocks
    - MSW (Mock Service Worker)
    - Nock (HTTP mocking)
```

## 📝 Unit Testing

### Test Structure

```
src/
├── tests/
│   ├── unit/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── middleware/
│   │   └── models/
│   ├── integration/
│   │   ├── api/
│   │   ├── database/
│   │   └── external/
│   ├── e2e/
│   │   ├── user-workflows/
│   │   └── admin-workflows/
│   ├── performance/
│   │   ├── load-tests/
│   │   └── stress-tests/
│   ├── security/
│   │   ├── vulnerability-tests/
│   │   └── penetration-tests/
│   ├── fixtures/
│   ├── helpers/
│   └── setup.ts
```

### Unit Test Examples

#### Authentication Service Tests

```typescript
// src/tests/unit/services/auth.test.ts
import { AuthService } from '../../../services/AuthService';
import { User } from '../../../types';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Mock dependencies
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');
jest.mock('../../../services/DatabaseService');

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
    jest.clearAllMocks();
  });

  describe('hashPassword', () => {
    it('should hash password correctly', async () => {
      const password = 'TestPassword123!';
      const hashedPassword = 'hashed_password_hash';
      
      (bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);

      const result = await authService.hashPassword(password);

      expect(bcrypt.hash).toHaveBeenCalledWith(password, 12);
      expect(result).toBe(hashedPassword);
    });

    it('should handle hashing errors', async () => {
      const password = 'TestPassword123!';
      const error = new Error('Hashing failed');
      
      (bcrypt.hash as jest.Mock).mockRejectedValue(error);

      await expect(authService.hashPassword(password)).rejects.toThrow('Hashing failed');
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const password = 'TestPassword123!';
      const hashedPassword = 'hashed_password_hash';
      
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await authService.verifyPassword(password, hashedPassword);

      expect(bcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
      expect(result).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'WrongPassword123!';
      const hashedPassword = 'hashed_password_hash';
      
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await authService.verifyPassword(password, hashedPassword);

      expect(result).toBe(false);
    });
  });

  describe('generateTokens', () => {
    it('should generate access and refresh tokens', async () => {
      const userId = 'user-123';
      const accessToken = 'access_token';
      const refreshToken = 'refresh_token';
      
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce(accessToken)
        .mockReturnValueOnce(refreshToken);

      const result = await authService.generateTokens(userId);

      expect(jwt.sign).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        accessToken,
        refreshToken,
        expiresIn: 3600,
        tokenType: 'Bearer'
      });
    });
  });
});
```

#### Validation Utils Tests

```typescript
// src/tests/unit/utils/validation.test.ts
import { validateData, validatePassword, validateHealthMetricValue } from '../../../utils/validation';
import { registerSchema, healthMetricSchema } from '../../../utils/validation';

describe('Validation Utils', () => {
  describe('validateData', () => {
    it('should validate correct data', () => {
      const validData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      const result = validateData(registerSchema, validData);
      expect(result).toEqual(validData);
    });

    it('should throw error for invalid data', () => {
      const invalidData = {
        email: 'invalid-email',
        password: '123',
        firstName: '',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: false,
        acceptPrivacy: true
      };

      expect(() => {
        validateData(registerSchema, invalidData);
      }).toThrow('Validation failed');
    });

    it('should handle missing required fields', () => {
      const incompleteData = {
        email: 'test@example.com',
        password: 'TestPassword123!'
        // Missing required fields
      };

      expect(() => {
        validateData(registerSchema, incompleteData);
      }).toThrow('Validation failed');
    });
  });

  describe('validatePassword', () => {
    it('should validate strong password', () => {
      const result = validatePassword('TestPassword123!');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject weak password', () => {
      const result = validatePassword('123');
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should check password length', () => {
      const shortPassword = validatePassword('123');
      const longPassword = validatePassword('a'.repeat(129));

      expect(shortPassword.errors).toContain('Password must be at least 8 characters long');
      expect(longPassword.errors).toContain('Password must be no more than 128 characters long');
    });

    it('should check password complexity', () => {
      const noUppercase = validatePassword('testpassword123!');
      const noLowercase = validatePassword('TESTPASSWORD123!');
      const noNumbers = validatePassword('TestPassword!');
      const noSpecialChars = validatePassword('TestPassword123');

      expect(noUppercase.errors).toContain('Password must contain at least one uppercase letter');
      expect(noLowercase.errors).toContain('Password must contain at least one lowercase letter');
      expect(noNumbers.errors).toContain('Password must contain at least one number');
      expect(noSpecialChars.errors).toContain('Password must contain at least one special character');
    });
  });

  describe('validateHealthMetricValue', () => {
    it('should validate normal heart rate', () => {
      const result = validateHealthMetricValue('heart_rate', 72, 'bpm');
      expect(result.isValid).toBe(true);
    });

    it('should reject abnormal heart rate', () => {
      const result = validateHealthMetricValue('heart_rate', 300, 'bpm');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Value must be between');
    });

    it('should validate blood pressure', () => {
      const systolic = validateHealthMetricValue('blood_pressure_systolic', 120, 'mmHg');
      const diastolic = validateHealthMetricValue('blood_pressure_diastolic', 80, 'mmHg');

      expect(systolic.isValid).toBe(true);
      expect(diastolic.isValid).toBe(true);
    });

    it('should reject invalid units', () => {
      const result = validateHealthMetricValue('heart_rate', 72, 'invalid_unit');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Invalid unit');
    });
  });
});
```

#### Database Service Tests

```typescript
// src/tests/unit/services/database.test.ts
import DatabaseService from '../../../services/DatabaseService';
import { Pool } from 'pg';

// Mock pg
jest.mock('pg');

describe('DatabaseService', () => {
  let mockPool: jest.Mocked<Pool>;
  let mockClient: any;

  beforeEach(() => {
    mockClient = {
      query: jest.fn(),
      release: jest.fn()
    };

    mockPool = {
      query: jest.fn(),
      connect: jest.fn(),
      end: jest.fn()
    } as any;

    (Pool as jest.Mock).mockImplementation(() => mockPool);
  });

  describe('query', () => {
    it('should execute query successfully', async () => {
      const mockResult = {
        rows: [{ id: 1, name: 'Test' }],
        rowCount: 1,
        command: 'SELECT'
      };

      mockPool.query.mockResolvedValue(mockResult);

      const result = await DatabaseService.query('SELECT * FROM users WHERE id = $1', [1]);

      expect(mockPool.query).toHaveBeenCalledWith('SELECT * FROM users WHERE id = $1', [1]);
      expect(result).toEqual(mockResult);
    });

    it('should handle query errors', async () => {
      const error = new Error('Database connection failed');
      mockPool.query.mockRejectedValue(error);

      await expect(DatabaseService.query('SELECT * FROM users')).rejects.toThrow('Database connection failed');
    });
  });

  describe('transaction', () => {
    it('should execute transaction successfully', async () => {
      const mockResult = { id: 1, name: 'Test' };
      mockClient.query
        .mockResolvedValueOnce({ rows: [], rowCount: 0, command: 'BEGIN' })
        .mockResolvedValueOnce({ rows: [mockResult], rowCount: 1, command: 'INSERT' })
        .mockResolvedValueOnce({ rows: [], rowCount: 0, command: 'COMMIT' });

      mockPool.connect.mockResolvedValue(mockClient);

      const result = await DatabaseService.transaction(async (client) => {
        return await client.query('INSERT INTO users (name) VALUES ($1)', ['Test']);
      });

      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('INSERT INTO users (name) VALUES ($1)', ['Test']);
      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockClient.release).toHaveBeenCalled();
      expect(result).toEqual({ rows: [mockResult], rowCount: 1, command: 'INSERT' });
    });

    it('should rollback transaction on error', async () => {
      const error = new Error('Transaction failed');
      mockClient.query
        .mockResolvedValueOnce({ rows: [], rowCount: 0, command: 'BEGIN' })
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce({ rows: [], rowCount: 0, command: 'ROLLBACK' });

      mockPool.connect.mockResolvedValue(mockClient);

      await expect(DatabaseService.transaction(async (client) => {
        throw error;
      })).rejects.toThrow('Transaction failed');

      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockClient.release).toHaveBeenCalled();
    });
  });
});
```

## 🔗 Integration Testing

### API Integration Tests

```typescript
// src/tests/integration/api/auth.test.ts
import request from 'supertest';
import { HealthGuardianServer } from '../../../server/index';
import DatabaseService from '../../../services/DatabaseService';

describe('Authentication API Integration', () => {
  let server: any;
  let app: any;

  beforeAll(async () => {
    server = new HealthGuardianServer();
    app = server.app;
  });

  afterAll(async () => {
    if (server) {
      await server.shutdown();
    }
  });

  beforeEach(async () => {
    // Clean up test data
    await DatabaseService.query('DELETE FROM users WHERE email LIKE $1', ['test%']);
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('tokens');
      expect(response.body.data.user).toHaveProperty('email', userData.email);
      expect(response.body.data.user).toHaveProperty('firstName', userData.firstName);
      expect(response.body.data.user).toHaveProperty('lastName', userData.lastName);
    });

    it('should reject duplicate email', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      // Register first user
      await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      // Try to register second user with same email
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'CONFLICT_ERROR');
    });

    it('should validate input data', async () => {
      const invalidData = {
        email: 'invalid-email',
        password: '123',
        firstName: '',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: false,
        acceptPrivacy: true
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    beforeEach(async () => {
      // Create test user
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      await request(app)
        .post('/api/v1/auth/register')
        .send(userData);
    });

    it('should login with valid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data).toHaveProperty('tokens');
      expect(response.body.data.tokens).toHaveProperty('accessToken');
      expect(response.body.data.tokens).toHaveProperty('refreshToken');
    });

    it('should reject invalid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'WrongPassword123!'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
    });

    it('should reject non-existent user', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
    });
  });
});
```

### Database Integration Tests

```typescript
// src/tests/integration/database/health-metrics.test.ts
import DatabaseService from '../../../services/DatabaseService';
import { HealthMetric } from '../../../types';

describe('Health Metrics Database Integration', () => {
  let testUserId: string;

  beforeAll(async () => {
    // Create test user
    const result = await DatabaseService.query(
      'INSERT INTO users (email, password_hash, first_name, last_name, date_of_birth, gender) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      ['test@example.com', 'hashed_password', 'Test', 'User', '1990-01-01', 'male']
    );
    testUserId = result.rows[0].id;
  });

  afterAll(async () => {
    // Clean up test data
    await DatabaseService.query('DELETE FROM health_metrics WHERE user_id = $1', [testUserId]);
    await DatabaseService.query('DELETE FROM users WHERE id = $1', [testUserId]);
  });

  describe('Health Metrics CRUD Operations', () => {
    it('should insert health metric', async () => {
      const metric: Partial<HealthMetric> = {
        userId: testUserId,
        metricType: 'heart_rate',
        value: 72,
        unit: 'bpm',
        timestamp: new Date(),
        source: 'manual_entry',
        quality: 'high'
      };

      const result = await DatabaseService.query(
        `INSERT INTO health_metrics 
         (user_id, metric_type, value, unit, timestamp, source, quality)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          metric.userId,
          metric.metricType,
          metric.value,
          metric.unit,
          metric.timestamp,
          metric.source,
          metric.quality
        ]
      );

      expect(result.rows).toHaveLength(1);
      expect(result.rows[0]).toMatchObject({
        user_id: testUserId,
        metric_type: 'heart_rate',
        value: 72,
        unit: 'bpm',
        source: 'manual_entry',
        quality: 'high'
      });
    });

    it('should retrieve health metrics by user', async () => {
      const result = await DatabaseService.query(
        'SELECT * FROM health_metrics WHERE user_id = $1 ORDER BY timestamp DESC',
        [testUserId]
      );

      expect(result.rows).toBeDefined();
      expect(Array.isArray(result.rows)).toBe(true);
    });

    it('should update health metric', async () => {
      // First insert a metric
      const insertResult = await DatabaseService.query(
        `INSERT INTO health_metrics 
         (user_id, metric_type, value, unit, timestamp, source, quality)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [testUserId, 'weight', 75, 'kg', new Date(), 'manual_entry', 'high']
      );

      const metricId = insertResult.rows[0].id;

      // Update the metric
      const updateResult = await DatabaseService.query(
        'UPDATE health_metrics SET value = $1, quality = $2 WHERE id = $3 RETURNING *',
        [76, 'medium', metricId]
      );

      expect(updateResult.rows).toHaveLength(1);
      expect(updateResult.rows[0]).toMatchObject({
        id: metricId,
        value: 76,
        quality: 'medium'
      });
    });

    it('should delete health metric', async () => {
      // First insert a metric
      const insertResult = await DatabaseService.query(
        `INSERT INTO health_metrics 
         (user_id, metric_type, value, unit, timestamp, source, quality)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [testUserId, 'steps', 8500, 'steps', new Date(), 'manual_entry', 'high']
      );

      const metricId = insertResult.rows[0].id;

      // Delete the metric
      const deleteResult = await DatabaseService.query(
        'DELETE FROM health_metrics WHERE id = $1 RETURNING *',
        [metricId]
      );

      expect(deleteResult.rows).toHaveLength(1);
      expect(deleteResult.rows[0].id).toBe(metricId);

      // Verify deletion
      const verifyResult = await DatabaseService.query(
        'SELECT * FROM health_metrics WHERE id = $1',
        [metricId]
      );

      expect(verifyResult.rows).toHaveLength(0);
    });
  });

  describe('Health Metrics Queries', () => {
    beforeEach(async () => {
      // Insert test metrics
      const metrics = [
        { metricType: 'heart_rate', value: 72, unit: 'bpm', source: 'manual_entry' },
        { metricType: 'heart_rate', value: 75, unit: 'bpm', source: 'apple_healthkit' },
        { metricType: 'weight', value: 75, unit: 'kg', source: 'manual_entry' },
        { metricType: 'steps', value: 8500, unit: 'steps', source: 'fitbit' }
      ];

      for (const metric of metrics) {
        await DatabaseService.query(
          `INSERT INTO health_metrics 
           (user_id, metric_type, value, unit, timestamp, source, quality)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            testUserId,
            metric.metricType,
            metric.value,
            metric.unit,
            new Date(),
            metric.source,
            'high'
          ]
        );
      }
    });

    it('should filter metrics by type', async () => {
      const result = await DatabaseService.query(
        'SELECT * FROM health_metrics WHERE user_id = $1 AND metric_type = $2',
        [testUserId, 'heart_rate']
      );

      expect(result.rows).toHaveLength(2);
      expect(result.rows.every(row => row.metric_type === 'heart_rate')).toBe(true);
    });

    it('should filter metrics by source', async () => {
      const result = await DatabaseService.query(
        'SELECT * FROM health_metrics WHERE user_id = $1 AND source = $2',
        [testUserId, 'manual_entry']
      );

      expect(result.rows).toHaveLength(2);
      expect(result.rows.every(row => row.source === 'manual_entry')).toBe(true);
    });

    it('should get metrics summary', async () => {
      const result = await DatabaseService.query(
        `SELECT 
           metric_type,
           COUNT(*) as count,
           AVG(value) as avg_value,
           MIN(value) as min_value,
           MAX(value) as max_value
         FROM health_metrics 
         WHERE user_id = $1
         GROUP BY metric_type`,
        [testUserId]
      );

      expect(result.rows).toBeDefined();
      expect(Array.isArray(result.rows)).toBe(true);
      expect(result.rows.length).toBeGreaterThan(0);
    });
  });
});
```

## 🎭 End-to-End Testing

### User Workflow Tests

```typescript
// src/tests/e2e/user-workflow.test.ts
import { test, expect } from '@playwright/test';

test.describe('User Workflow E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:3000');
  });

  test('should complete user registration and onboarding', async ({ page }) => {
    // Click register button
    await page.click('text=Register');

    // Fill registration form
    await page.fill('[data-testid=email]', 'e2e-test@example.com');
    await page.fill('[data-testid=password]', 'TestPassword123!');
    await page.fill('[data-testid=firstName]', 'E2E');
    await page.fill('[data-testid=lastName]', 'Test');
    await page.fill('[data-testid=dateOfBirth]', '1990-01-01');
    await page.selectOption('[data-testid=gender]', 'male');
    await page.check('[data-testid=acceptTerms]');
    await page.check('[data-testid=acceptPrivacy]');

    // Submit registration
    await page.click('[data-testid=register-button]');

    // Wait for success message
    await expect(page.locator('[data-testid=success-message]')).toBeVisible();
    await expect(page.locator('[data-testid=success-message]')).toContainText('Registration successful');

    // Should be redirected to dashboard
    await expect(page).toHaveURL(/.*dashboard/);
  });

  test('should login and view health dashboard', async ({ page }) => {
    // Click login button
    await page.click('text=Login');

    // Fill login form
    await page.fill('[data-testid=email]', 'e2e-test@example.com');
    await page.fill('[data-testid=password]', 'TestPassword123!');

    // Submit login
    await page.click('[data-testid=login-button]');

    // Wait for dashboard to load
    await expect(page).toHaveURL(/.*dashboard/);
    await expect(page.locator('[data-testid=health-score]')).toBeVisible();
    await expect(page.locator('[data-testid=recent-metrics]')).toBeVisible();
  });

  test('should add health metric and view updated dashboard', async ({ page }) => {
    // Login first
    await page.click('text=Login');
    await page.fill('[data-testid=email]', 'e2e-test@example.com');
    await page.fill('[data-testid=password]', 'TestPassword123!');
    await page.click('[data-testid=login-button]');

    // Navigate to add metric page
    await page.click('[data-testid=add-metric-button]');

    // Fill metric form
    await page.selectOption('[data-testid=metric-type]', 'heart_rate');
    await page.fill('[data-testid=metric-value]', '72');
    await page.selectOption('[data-testid=metric-unit]', 'bpm');
    await page.selectOption('[data-testid=metric-source]', 'manual_entry');

    // Submit metric
    await page.click('[data-testid=submit-metric-button]');

    // Wait for success message
    await expect(page.locator('[data-testid=success-message]')).toBeVisible();

    // Navigate back to dashboard
    await page.click('[data-testid=dashboard-link]');

    // Verify metric appears in dashboard
    await expect(page.locator('[data-testid=recent-metrics]')).toContainText('72 bpm');
  });

  test('should connect device and sync data', async ({ page }) => {
    // Login first
    await page.click('text=Login');
    await page.fill('[data-testid=email]', 'e2e-test@example.com');
    await page.fill('[data-testid=password]', 'TestPassword123!');
    await page.click('[data-testid=login-button]');

    // Navigate to devices page
    await page.click('[data-testid=devices-link]');

    // Click add device button
    await page.click('[data-testid=add-device-button]');

    // Fill device form
    await page.fill('[data-testid=device-name]', 'Test Apple Watch');
    await page.selectOption('[data-testid=device-type]', 'smartwatch');
    await page.fill('[data-testid=device-manufacturer]', 'Apple');
    await page.fill('[data-testid=device-model]', 'Series 8');

    // Submit device
    await page.click('[data-testid=submit-device-button]');

    // Wait for success message
    await expect(page.locator('[data-testid=success-message]')).toBeVisible();

    // Verify device appears in list
    await expect(page.locator('[data-testid=device-list]')).toContainText('Test Apple Watch');
  });

  test('should view AI recommendations', async ({ page }) => {
    // Login first
    await page.click('text=Login');
    await page.fill('[data-testid=email]', 'e2e-test@example.com');
    await page.fill('[data-testid=password]', 'TestPassword123!');
    await page.click('[data-testid=login-button]');

    // Navigate to AI recommendations
    await page.click('[data-testid=ai-recommendations-link]');

    // Wait for recommendations to load
    await expect(page.locator('[data-testid=recommendations-list]')).toBeVisible();

    // Verify recommendations are displayed
    const recommendations = page.locator('[data-testid=recommendation-item]');
    await expect(recommendations).toHaveCount.greaterThan(0);

    // Click on a recommendation
    await recommendations.first().click();

    // Verify recommendation details are shown
    await expect(page.locator('[data-testid=recommendation-details]')).toBeVisible();
  });
});
```

### Admin Workflow Tests

```typescript
// src/tests/e2e/admin-workflow.test.ts
import { test, expect } from '@playwright/test';

test.describe('Admin Workflow E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('http://localhost:3000');
    await page.click('text=Login');
    await page.fill('[data-testid=email]', 'admin@healthguardian.ai');
    await page.fill('[data-testid=password]', 'AdminPassword123!');
    await page.click('[data-testid=login-button]');
  });

  test('should view system dashboard', async ({ page }) => {
    // Navigate to admin dashboard
    await page.click('[data-testid=admin-dashboard-link]');

    // Verify admin dashboard elements
    await expect(page.locator('[data-testid=system-stats]')).toBeVisible();
    await expect(page.locator('[data-testid=user-stats]')).toBeVisible();
    await expect(page.locator('[data-testid=health-metrics-stats]')).toBeVisible();
    await expect(page.locator('[data-testid=device-stats]')).toBeVisible();
  });

  test('should manage users', async ({ page }) => {
    // Navigate to user management
    await page.click('[data-testid=user-management-link]');

    // Verify user list is displayed
    await expect(page.locator('[data-testid=user-list]')).toBeVisible();

    // Search for a user
    await page.fill('[data-testid=user-search]', 'test@example.com');
    await page.click('[data-testid=search-button]');

    // Verify search results
    await expect(page.locator('[data-testid=user-list]')).toContainText('test@example.com');

    // Click on user to view details
    await page.click('[data-testid=user-item]');

    // Verify user details are shown
    await expect(page.locator('[data-testid=user-details]')).toBeVisible();
  });

  test('should view system logs', async ({ page }) => {
    // Navigate to system logs
    await page.click('[data-testid=system-logs-link]');

    // Verify logs are displayed
    await expect(page.locator('[data-testid=logs-list]')).toBeVisible();

    // Filter logs by level
    await page.selectOption('[data-testid=log-level-filter]', 'error');
    await page.click('[data-testid=filter-button]');

    // Verify filtered results
    const logEntries = page.locator('[data-testid=log-entry]');
    await expect(logEntries).toHaveCount.greaterThan(0);
  });
});
```

## ⚡ Performance Testing

### Load Testing with k6

```javascript
// src/tests/performance/load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

export let errorRate = new Rate('errors');

export let options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 200 }, // Ramp up to 200 users
    { duration: '5m', target: 200 }, // Stay at 200 users
    { duration: '2m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<200'], // 95% of requests must complete below 200ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
    errors: ['rate<0.1'],             // Custom error rate must be below 10%
  },
};

export default function() {
  // Test health check endpoint
  let response = http.get('http://localhost:3000/health');
  check(response, {
    'health check status is 200': (r) => r.status === 200,
    'health check response time < 100ms': (r) => r.timings.duration < 100,
  }) || errorRate.add(1);

  // Test API endpoints
  response = http.get('http://localhost:3000/api/v1/user/profile', {
    headers: { 'Authorization': 'Bearer test-token' },
  });
  check(response, {
    'API status is 200 or 401': (r) => r.status === 200 || r.status === 401,
    'API response time < 500ms': (r) => r.timings.duration < 500,
  }) || errorRate.add(1);

  // Test health metrics endpoint
  response = http.get('http://localhost:3000/api/v1/health/metrics', {
    headers: { 'Authorization': 'Bearer test-token' },
  });
  check(response, {
    'metrics API status is 200 or 401': (r) => r.status === 200 || r.status === 401,
    'metrics API response time < 300ms': (r) => r.timings.duration < 300,
  }) || errorRate.add(1);

  sleep(1);
}
```

### Stress Testing

```javascript
// src/tests/performance/stress-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '1m', target: 50 },   // Ramp up to 50 users
    { duration: '2m', target: 100 },   // Ramp up to 100 users
    { duration: '2m', target: 200 },   // Ramp up to 200 users
    { duration: '2m', target: 300 },   // Ramp up to 300 users
    { duration: '2m', target: 400 },   // Ramp up to 400 users
    { duration: '2m', target: 500 },   // Ramp up to 500 users
    { duration: '5m', target: 500 },   // Stay at 500 users
    { duration: '2m', target: 0 },     // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1s
    http_req_failed: ['rate<0.2'],     // Error rate must be below 20%
  },
};

export default function() {
  // Test concurrent requests
  let responses = http.batch([
    ['GET', 'http://localhost:3000/health'],
    ['GET', 'http://localhost:3000/api/v1/user/profile', null, { headers: { 'Authorization': 'Bearer test-token' } }],
    ['GET', 'http://localhost:3000/api/v1/health/metrics', null, { headers: { 'Authorization': 'Bearer test-token' } }],
    ['GET', 'http://localhost:3000/api/v1/device', null, { headers: { 'Authorization': 'Bearer test-token' } }],
  ]);

  check(responses[0], {
    'health check status is 200': (r) => r.status === 200,
  });

  check(responses[1], {
    'profile API status is 200 or 401': (r) => r.status === 200 || r.status === 401,
  });

  check(responses[2], {
    'metrics API status is 200 or 401': (r) => r.status === 200 || r.status === 401,
  });

  check(responses[3], {
    'device API status is 200 or 401': (r) => r.status === 200 || r.status === 401,
  });

  sleep(1);
}
```

## 🔒 Security Testing

### Vulnerability Testing

```typescript
// src/tests/security/vulnerability.test.ts
import request from 'supertest';
import { HealthGuardianServer } from '../../server/index';

describe('Security Vulnerability Tests', () => {
  let server: any;
  let app: any;

  beforeAll(async () => {
    server = new HealthGuardianServer();
    app = server.app;
  });

  afterAll(async () => {
    if (server) {
      await server.shutdown();
    }
  });

  describe('SQL Injection Prevention', () => {
    it('should prevent SQL injection in user registration', async () => {
      const maliciousData = {
        email: "'; DROP TABLE users; --",
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(maliciousData);

      // Should return validation error, not execute SQL
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should prevent SQL injection in health metrics', async () => {
      const maliciousData = {
        metricType: "'; DROP TABLE health_metrics; --",
        value: 72,
        unit: 'bpm',
        timestamp: new Date().toISOString(),
        source: 'manual_entry'
      };

      const response = await request(app)
        .post('/api/v1/health/metrics')
        .set('Authorization', 'Bearer test-token')
        .send(maliciousData);

      // Should return validation error
      expect(response.status).toBe(400);
    });
  });

  describe('XSS Prevention', () => {
    it('should prevent XSS in user registration', async () => {
      const maliciousData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: '<script>alert("xss")</script>',
        lastName: 'User',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(maliciousData);

      // Should return validation error
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should prevent XSS in health metrics', async () => {
      const maliciousData = {
        metricType: 'heart_rate',
        value: 72,
        unit: '<script>alert("xss")</script>',
        timestamp: new Date().toISOString(),
        source: 'manual_entry'
      };

      const response = await request(app)
        .post('/api/v1/health/metrics')
        .set('Authorization', 'Bearer test-token')
        .send(maliciousData);

      // Should return validation error
      expect(response.status).toBe(400);
    });
  });

  describe('Authentication Security', () => {
    it('should reject requests without token', async () => {
      const response = await request(app)
        .get('/api/v1/user/profile');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTHENTICATION_ERROR');
    });

    it('should reject invalid tokens', async () => {
      const response = await request(app)
        .get('/api/v1/user/profile')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTHENTICATION_ERROR');
    });

    it('should reject expired tokens', async () => {
      // This would require a test token that's expired
      const response = await request(app)
        .get('/api/v1/user/profile')
        .set('Authorization', 'Bearer expired-token');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTHENTICATION_ERROR');
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits', async () => {
      const requests = [];
      const requestCount = 150; // Exceed rate limit

      for (let i = 0; i < requestCount; i++) {
        requests.push(
          request(app)
            .get('/api/v1/user/profile')
            .set('Authorization', 'Bearer test-token')
        );
      }

      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status === 429);

      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });

    it('should enforce login rate limits', async () => {
      const requests = [];
      const requestCount = 10; // Exceed login rate limit

      for (let i = 0; i < requestCount; i++) {
        requests.push(
          request(app)
            .post('/api/v1/auth/login')
            .send({
              email: 'test@example.com',
              password: 'wrong-password'
            })
        );
      }

      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status === 429);

      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  describe('Input Validation', () => {
    it('should validate email format', async () => {
      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'test@',
        'test..test@example.com',
        'test@example..com'
      ];

      for (const email of invalidEmails) {
        const response = await request(app)
          .post('/api/v1/auth/register')
          .send({
            email,
            password: 'TestPassword123!',
            firstName: 'Test',
            lastName: 'User',
            dateOfBirth: '1990-01-01',
            gender: 'male',
            acceptTerms: true,
            acceptPrivacy: true
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('should validate password strength', async () => {
      const weakPasswords = [
        '123',
        'password',
        'qwerty',
        'abc123',
        'Password123' // Missing special character
      ];

      for (const password of weakPasswords) {
        const response = await request(app)
          .post('/api/v1/auth/register')
          .send({
            email: 'test@example.com',
            password,
            firstName: 'Test',
            lastName: 'User',
            dateOfBirth: '1990-01-01',
            gender: 'male',
            acceptTerms: true,
            acceptPrivacy: true
          });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
      }
    });
  });
});
```

## 🧪 Test Utilities

### Test Helpers

```typescript
// src/tests/helpers/test-helpers.ts
import { User, HealthMetric, Device } from '../../types';
import DatabaseService from '../../services/DatabaseService';

export const testUtils = {
  generateTestUser: (overrides: Partial<User> = {}): User => ({
    email: `test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User',
    dateOfBirth: '1990-01-01',
    gender: 'male',
    height: 180,
    weight: 75,
    bloodType: 'O+',
    phoneNumber: '+1234567890',
    emergencyContact: {
      name: 'Emergency Contact',
      relationship: 'Spouse',
      phoneNumber: '+1234567891'
    },
    preferences: {
      notifications: {
        email: true,
        push: true,
        sms: false,
        emergency: true
      },
      privacy: {
        shareDataWithFamily: false,
        shareDataWithDoctors: true,
        anonymousAnalytics: true
      },
      units: {
        weight: 'kg',
        height: 'cm',
        temperature: 'celsius'
      },
      language: 'en'
    },
    isActive: true,
    emailVerified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  }),

  generateTestMetric: (overrides: Partial<HealthMetric> = {}): HealthMetric => ({
    id: `metric-${Date.now()}`,
    userId: `user-${Date.now()}`,
    deviceId: `device-${Date.now()}`,
    metricType: 'heart_rate',
    value: Math.floor(Math.random() * 40) + 60, // 60-100 bpm
    unit: 'bpm',
    timestamp: new Date(),
    source: 'manual_entry',
    metadata: {},
    quality: 'high',
    ...overrides
  }),

  generateTestDevice: (overrides: Partial<Device> = {}): Device => ({
    id: `device-${Date.now()}`,
    userId: `user-${Date.now()}`,
    name: 'Test Device',
    type: 'smartwatch',
    manufacturer: 'TestCorp',
    model: 'TestWatch 1',
    serialNumber: `SN${Date.now()}`,
    firmwareVersion: '1.0.0',
    isConnected: true,
    lastSyncAt: new Date(),
    batteryLevel: 85,
    settings: {
      syncInterval: 5,
      dataRetention: 365,
      alertsEnabled: true,
      batteryAlerts: true,
      customSettings: {}
    },
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  }),

  generateTestToken: (userId: string): string => {
    // This would generate a real JWT token for testing
    return `test-token-${userId}`;
  },

  waitFor: (ms: number): Promise<void> => {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  cleanupTestData: async (): Promise<void> => {
    // Clean up test data
    await DatabaseService.query('DELETE FROM health_metrics WHERE user_id LIKE $1', ['test%']);
    await DatabaseService.query('DELETE FROM devices WHERE user_id LIKE $1', ['test%']);
    await DatabaseService.query('DELETE FROM users WHERE email LIKE $1', ['test%']);
  }
};
```

### Test Fixtures

```typescript
// src/tests/fixtures/test-data.ts
export const testData = {
  users: [
    {
      email: 'user1@example.com',
      password: 'TestPassword123!',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: '1990-01-01',
      gender: 'male'
    },
    {
      email: 'user2@example.com',
      password: 'TestPassword123!',
      firstName: 'Jane',
      lastName: 'Smith',
      dateOfBirth: '1985-05-15',
      gender: 'female'
    }
  ],

  metrics: [
    {
      metricType: 'heart_rate',
      value: 72,
      unit: 'bpm',
      source: 'manual_entry'
    },
    {
      metricType: 'blood_pressure_systolic',
      value: 120,
      unit: 'mmHg',
      source: 'manual_entry'
    },
    {
      metricType: 'weight',
      value: 75,
      unit: 'kg',
      source: 'manual_entry'
    }
  ],

  devices: [
    {
      name: 'Apple Watch',
      type: 'smartwatch',
      manufacturer: 'Apple',
      model: 'Series 8',
      settings: {
        syncInterval: 5,
        dataRetention: 365,
        alertsEnabled: true,
        batteryAlerts: true
      }
    },
    {
      name: 'Fitbit Scale',
      type: 'smart_scale',
      manufacturer: 'Fitbit',
      model: 'Aria Air',
      settings: {
        syncInterval: 10,
        dataRetention: 180,
        alertsEnabled: false,
        batteryAlerts: true
      }
    }
  ]
};
```

## 📊 Test Coverage

### Coverage Configuration

```json
{
  "collectCoverageFrom": [
    "src/**/*.ts",
    "!src/**/*.d.ts",
    "!src/**/*.test.ts",
    "!src/**/*.spec.ts",
    "!src/tests/**/*",
    "!src/server/index.ts"
  ],
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 80,
      "lines": 80,
      "statements": 80
    }
  }
}
```

### Coverage Goals

- **Unit Tests**: 90%+ coverage
- **Integration Tests**: 80%+ coverage
- **Critical Paths**: 100% coverage
- **Security Tests**: 100% coverage

## 🚀 Running Tests

### Test Commands

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- --testPathPattern=auth.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="Authentication"

# Run tests in specific directory
npm test -- --testPathPattern=unit/

# Run E2E tests
npm run test:e2e

# Run performance tests
npm run test:performance

# Run security tests
npm run test:security
```

### CI/CD Integration

```yaml
# .github/workflows/test.yml
name: Tests

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: health_guardian_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
    - uses: actions/checkout@v3

    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'

    - name: Install dependencies
      run: npm ci

    - name: Run unit tests
      run: npm run test:unit
      env:
        NODE_ENV: test
        DB_HOST: localhost
        DB_PORT: 5432
        DB_NAME: health_guardian_test
        DB_USER: postgres
        DB_PASSWORD: postgres
        REDIS_HOST: localhost
        REDIS_PORT: 6379
        JWT_SECRET: test-secret

    - name: Run integration tests
      run: npm run test:integration
      env:
        NODE_ENV: test
        DB_HOST: localhost
        DB_PORT: 5432
        DB_NAME: health_guardian_test
        DB_USER: postgres
        DB_PASSWORD: postgres
        REDIS_HOST: localhost
        REDIS_PORT: 6379
        JWT_SECRET: test-secret

    - name: Run E2E tests
      run: npm run test:e2e
      env:
        NODE_ENV: test
        DB_HOST: localhost
        DB_PORT: 5432
        DB_NAME: health_guardian_test
        DB_USER: postgres
        DB_PASSWORD: postgres
        REDIS_HOST: localhost
        REDIS_PORT: 6379
        JWT_SECRET: test-secret

    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: ./coverage/lcov.info
```

## 🎯 Testing Best Practices

### 1. Test Organization
- Group tests by functionality
- Use descriptive test names
- Keep tests independent
- Use setup and teardown properly

### 2. Test Data Management
- Use test fixtures for consistent data
- Clean up test data after each test
- Use factories for dynamic test data
- Mock external dependencies

### 3. Assertions
- Use specific assertions
- Test both positive and negative cases
- Verify error messages and codes
- Test edge cases and boundary conditions

### 4. Performance
- Keep tests fast
- Use parallel execution where possible
- Mock slow operations
- Use test containers for integration tests

### 5. Maintenance
- Update tests when code changes
- Remove obsolete tests
- Keep test code clean and readable
- Document complex test scenarios

---

## 🎯 Testing Checklist

### Pre-Testing Setup

- [ ] **Test Environment**
  - [ ] Test database configured
  - [ ] Test Redis instance running
  - [ ] Test environment variables set
  - [ ] Test data fixtures created

- [ ] **Test Tools**
  - [ ] Jest configured
  - [ ] Supertest installed
  - [ ] Playwright configured
  - [ ] k6 installed for performance tests

### Test Implementation

- [ ] **Unit Tests**
  - [ ] Service layer tests
  - [ ] Utility function tests
  - [ ] Middleware tests
  - [ ] Model tests

- [ ] **Integration Tests**
  - [ ] API endpoint tests
  - [ ] Database integration tests
  - [ ] External service tests
  - [ ] Authentication tests

- [ ] **E2E Tests**
  - [ ] User workflow tests
  - [ ] Admin workflow tests
  - [ ] Cross-browser tests
  - [ ] Mobile tests

### Test Quality

- [ ] **Coverage**
  - [ ] Unit test coverage > 90%
  - [ ] Integration test coverage > 80%
  - [ ] Critical path coverage 100%
  - [ ] Security test coverage 100%

- [ ] **Performance**
  - [ ] Load tests implemented
  - [ ] Stress tests implemented
  - [ ] Performance benchmarks set
  - [ ] Performance regression tests

---

**Remember**: Testing is not just about finding bugs—it's about ensuring code quality, preventing regressions, and building confidence in your application. Invest time in writing good tests, and they will pay dividends in the long run.

For more information, see the main [README.md](README.md) file.