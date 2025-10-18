import request from 'supertest';
import { HealthGuardianServer } from '../server/index';

describe('Health Guardian AI API', () => {
  let server: any;
  let app: any;

  beforeAll(async () => {
    // Mock environment variables for testing
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret';
    process.env.DB_HOST = 'localhost';
    process.env.DB_PORT = '5432';
    process.env.DB_NAME = 'health_guardian_test';
    process.env.DB_USER = 'postgres';
    process.env.DB_PASSWORD = 'test';
    process.env.REDIS_HOST = 'localhost';
    process.env.REDIS_PORT = '6379';

    server = new HealthGuardianServer();
    app = server.app;
  });

  afterAll(async () => {
    // Cleanup
    if (server) {
      await server.shutdown();
    }
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('Authentication', () => {
    it('should register a new user', async () => {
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
        password: 'WrongPassword'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
    });
  });

  describe('User Profile', () => {
    let accessToken: string;

    beforeAll(async () => {
      // Login to get access token
      const loginData = {
        email: 'test@example.com',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData);

      accessToken = response.body.data.tokens.accessToken;
    });

    it('should get user profile', async () => {
      const response = await request(app)
        .get('/api/v1/user/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('email', 'test@example.com');
      expect(response.body.data).toHaveProperty('firstName', 'Test');
      expect(response.body.data).toHaveProperty('lastName', 'User');
    });

    it('should update user profile', async () => {
      const updateData = {
        height: 180,
        weight: 75,
        phoneNumber: '+1234567890'
      };

      const response = await request(app)
        .put('/api/v1/user/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('height', 180);
      expect(response.body.data).toHaveProperty('weight', 75);
      expect(response.body.data).toHaveProperty('phoneNumber', '+1234567890');
    });
  });

  describe('Health Metrics', () => {
    let accessToken: string;

    beforeAll(async () => {
      // Login to get access token
      const loginData = {
        email: 'test@example.com',
        password: 'TestPassword123!'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData);

      accessToken = response.body.data.tokens.accessToken;
    });

    it('should add health metric', async () => {
      const metricData = {
        metricType: 'heart_rate',
        value: 72,
        unit: 'bpm',
        timestamp: new Date().toISOString(),
        source: 'manual_entry',
        quality: 'high'
      };

      const response = await request(app)
        .post('/api/v1/health/metrics')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(metricData)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('metricType', 'heart_rate');
      expect(response.body.data).toHaveProperty('value', 72);
      expect(response.body.data).toHaveProperty('unit', 'bpm');
    });

    it('should get health metrics', async () => {
      const response = await request(app)
        .get('/api/v1/health/metrics')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should get health score', async () => {
      const response = await request(app)
        .get('/api/v1/health/score')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('overallScore');
      expect(response.body.data).toHaveProperty('categoryScores');
      expect(response.body.data).toHaveProperty('trends');
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 errors', async () => {
      const response = await request(app)
        .get('/api/v1/nonexistent')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'NOT_FOUND');
    });

    it('should handle validation errors', async () => {
      const invalidData = {
        email: 'invalid-email',
        password: '123'
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });
});
