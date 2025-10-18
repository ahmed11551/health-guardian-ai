import request from 'supertest';
import express from 'express';
import { AuthMiddleware } from '../middleware/auth';
import { AuthService } from '../services/AuthService';
import { AppError } from '../utils/errors';

// Mock dependencies
jest.mock('../services/AuthService');
jest.mock('../services/DatabaseService');

const mockAuthService = AuthService as jest.MockedClass<typeof AuthService>;

describe('AuthMiddleware Integration Tests', () => {
  let app: express.Application;
  let authMiddleware: AuthMiddleware;

  beforeEach(() => {
    app = express();
    authMiddleware = AuthMiddleware.getInstance();
    
    // Setup test routes
    app.get('/protected', authMiddleware.authenticate, (req, res) => {
      res.json({ 
        success: true, 
        user: req.user 
      });
    });

    app.get('/admin-only', authMiddleware.authenticate, authMiddleware.requireAdmin, (req, res) => {
      res.json({ 
        success: true, 
        message: 'Admin access granted' 
      });
    });

    app.get('/doctor-only', authMiddleware.authenticate, authMiddleware.requireDoctor, (req, res) => {
      res.json({ 
        success: true, 
        message: 'Doctor access granted' 
      });
    });

    app.get('/premium-only', authMiddleware.authenticate, authMiddleware.requirePremium, (req, res) => {
      res.json({ 
        success: true, 
        message: 'Premium access granted' 
      });
    });

    app.get('/user/:userId/profile', authMiddleware.authenticate, authMiddleware.requireOwnership('userId'), (req, res) => {
      res.json({ 
        success: true, 
        message: 'Profile access granted',
        userId: req.params.userId
      });
    });

    app.get('/optional-auth', authMiddleware.optionalAuth, (req, res) => {
      res.json({ 
        success: true, 
        authenticated: !!req.user,
        user: req.user || null
      });
    });

    app.get('/rate-limited', authMiddleware.rateLimit(2, 1000), (req, res) => {
      res.json({ 
        success: true, 
        message: 'Rate limit passed' 
      });
    });

    // Error handling middleware
    app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      res.status(error.statusCode || 500).json({
        success: false,
        message: error.message,
        error: error.name
      });
    });

    jest.clearAllMocks();
  });

  describe('authenticate middleware', () => {
    it('should authenticate valid token', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        roles: ['user']
      });
    });

    it('should reject invalid token', async () => {
      const mockVerifyToken = jest.fn().mockRejectedValue(new AppError('Invalid token', 401));

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid token');
    });

    it('should reject missing authorization header', async () => {
      const response = await request(app)
        .get('/protected')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Authorization header missing or invalid');
    });

    it('should reject malformed authorization header', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'InvalidFormat token')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Authorization header missing or invalid');
    });
  });

  describe('requireAdmin middleware', () => {
    it('should allow access for admin user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['admin']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/admin-only')
        .set('Authorization', 'Bearer admin-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Admin access granted');
    });

    it('should allow access for super admin user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'super-admin-123',
        email: 'superadmin@example.com',
        roles: ['super_admin']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/admin-only')
        .set('Authorization', 'Bearer super-admin-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Admin access granted');
    });

    it('should deny access for regular user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/admin-only')
        .set('Authorization', 'Bearer user-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Admin access required');
    });
  });

  describe('requireDoctor middleware', () => {
    it('should allow access for doctor user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'doctor-123',
        email: 'doctor@example.com',
        roles: ['doctor']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/doctor-only')
        .set('Authorization', 'Bearer doctor-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Doctor access granted');
    });

    it('should allow access for admin user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['admin']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/doctor-only')
        .set('Authorization', 'Bearer admin-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Doctor access granted');
    });

    it('should deny access for regular user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/doctor-only')
        .set('Authorization', 'Bearer user-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Doctor access required');
    });
  });

  describe('requirePremium middleware', () => {
    it('should allow access for premium user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'premium-123',
        email: 'premium@example.com',
        roles: ['premium_user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/premium-only')
        .set('Authorization', 'Bearer premium-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Premium access granted');
    });

    it('should allow access for family admin', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'family-admin-123',
        email: 'familyadmin@example.com',
        roles: ['family_admin']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/premium-only')
        .set('Authorization', 'Bearer family-admin-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Premium access granted');
    });

    it('should deny access for regular user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/premium-only')
        .set('Authorization', 'Bearer user-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Premium subscription required');
    });
  });

  describe('requireOwnership middleware', () => {
    it('should allow access for resource owner', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/user/user-123/profile')
        .set('Authorization', 'Bearer user-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Profile access granted');
      expect(response.body.userId).toBe('user-123');
    });

    it('should allow access for admin user', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['admin']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/user/user-123/profile')
        .set('Authorization', 'Bearer admin-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Profile access granted');
    });

    it('should deny access for non-owner', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-456',
        email: 'other@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/user/user-123/profile')
        .set('Authorization', 'Bearer other-user-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Access denied: Resource ownership required');
    });
  });

  describe('optionalAuth middleware', () => {
    it('should authenticate user when valid token provided', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/optional-auth')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.authenticated).toBe(true);
      expect(response.body.user).toEqual({
        id: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });
    });

    it('should allow access without authentication', async () => {
      const response = await request(app)
        .get('/optional-auth')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.authenticated).toBe(false);
      expect(response.body.user).toBeNull();
    });

    it('should allow access with invalid token', async () => {
      const mockVerifyToken = jest.fn().mockRejectedValue(new AppError('Invalid token', 401));

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/optional-auth')
        .set('Authorization', 'Bearer invalid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.authenticated).toBe(false);
      expect(response.body.user).toBeNull();
    });
  });

  describe('rateLimit middleware', () => {
    it('should allow requests within rate limit', async () => {
      const response1 = await request(app)
        .get('/rate-limited')
        .expect(200);

      const response2 = await request(app)
        .get('/rate-limited')
        .expect(200);

      expect(response1.body.success).toBe(true);
      expect(response2.body.success).toBe(true);
    });

    it('should block requests exceeding rate limit', async () => {
      // Make requests up to the limit
      await request(app).get('/rate-limited').expect(200);
      await request(app).get('/rate-limited').expect(200);

      // This should exceed the limit
      const response = await request(app)
        .get('/rate-limited')
        .expect(429);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Rate limit exceeded');
    });

    it('should reset rate limit after window expires', async (done) => {
      // Make requests up to the limit
      await request(app).get('/rate-limited').expect(200);
      await request(app).get('/rate-limited').expect(200);

      // Wait for the window to expire (1 second)
      setTimeout(async () => {
        const response = await request(app)
          .get('/rate-limited')
          .expect(200);

        expect(response.body.success).toBe(true);
        done();
      }, 1100);
    });
  });

  describe('API Key authentication', () => {
    beforeEach(() => {
      process.env.API_KEYS = 'test-api-key,another-api-key';
      
      app.get('/api-key-protected', authMiddleware.apiKeyAuth, (req, res) => {
        res.json({ 
          success: true, 
          message: 'API key access granted' 
        });
      });
    });

    it('should allow access with valid API key', async () => {
      const response = await request(app)
        .get('/api-key-protected')
        .set('x-api-key', 'test-api-key')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('API key access granted');
    });

    it('should deny access without API key', async () => {
      const response = await request(app)
        .get('/api-key-protected')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('API key required');
    });

    it('should deny access with invalid API key', async () => {
      const response = await request(app)
        .get('/api-key-protected')
        .set('x-api-key', 'invalid-api-key')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid API key');
    });
  });

  describe('Error handling', () => {
    it('should handle authentication errors gracefully', async () => {
      const mockVerifyToken = jest.fn().mockRejectedValue(new Error('Database connection failed'));

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer token')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Database connection failed');
    });

    it('should handle authorization errors gracefully', async () => {
      const mockVerifyToken = jest.fn().mockResolvedValue({
        userId: 'user-123',
        email: 'user@example.com',
        roles: ['user']
      });

      mockAuthService.getInstance.mockReturnValue({
        verifyToken: mockVerifyToken
      } as any);

      const response = await request(app)
        .get('/admin-only')
        .set('Authorization', 'Bearer user-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Admin access required');
    });
  });
});
