import request from 'supertest';
import { Express } from 'express';
import { AuthService } from '../services/AuthService';
import { EncryptionService } from '../security/encryption';
import DatabaseService from '../services/DatabaseService';
import { AppError } from '../utils/errors';

// Mock dependencies
jest.mock('../services/DatabaseService');
jest.mock('../security/encryption');

const mockDatabaseService = DatabaseService as jest.Mocked<typeof DatabaseService>;
const mockEncryptionService = EncryptionService as jest.MockedClass<typeof EncryptionService>;

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = AuthService.getInstance();
    jest.clearAllMocks();
  });

  describe('register', () => {
    const validRegisterData = {
      email: 'test@example.com',
      password: 'TestPassword123!',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: '1990-01-01',
      gender: 'male',
      height: 180,
      weight: 75,
      bloodType: 'A+',
      phoneNumber: '+1234567890',
      emergencyContact: { name: 'Jane Doe', phone: '+1234567891' },
      preferences: { notifications: true },
      acceptTerms: true,
      acceptPrivacy: true
    };

    it('should register a new user successfully', async () => {
      // Mock database responses
      mockDatabaseService.query
        .mockResolvedValueOnce({ rows: [] }) // No existing user
        .mockResolvedValueOnce({ 
          rows: [{ 
            id: 'user-123',
            email: 'encrypted-email',
            first_name: 'John',
            last_name: 'Doe',
            date_of_birth: '1990-01-01',
            gender: 'male',
            height: 180,
            weight: 75,
            blood_type: 'A+',
            phone_number: 'encrypted-phone',
            emergency_contact: 'encrypted-contact',
            preferences: '{"notifications":true}',
            is_active: true,
            email_verified: false,
            created_at: new Date(),
            updated_at: new Date()
          }] 
        })
        .mockResolvedValueOnce({ rows: [] }); // Role assignment

      // Mock encryption service
      const mockEncryptionInstance = {
        encrypt: jest.fn().mockResolvedValue('encrypted-data'),
        encryptHealthData: jest.fn().mockResolvedValue('encrypted-health-data')
      };
      mockEncryptionService.getInstance.mockReturnValue(mockEncryptionInstance as any);

      const result = await authService.register(validRegisterData);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('tokens');
      expect(result.user.id).toBe('user-123');
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.tokens).toHaveProperty('refreshToken');
    });

    it('should throw error if user already exists', async () => {
      mockDatabaseService.query.mockResolvedValueOnce({ 
        rows: [{ id: 'existing-user' }] 
      });

      await expect(authService.register(validRegisterData))
        .rejects
        .toThrow('User with this email already exists');
    });

    it('should throw error for invalid email format', async () => {
      const invalidData = { ...validRegisterData, email: 'invalid-email' };

      await expect(authService.register(invalidData))
        .rejects
        .toThrow('Invalid email format');
    });

    it('should throw error for weak password', async () => {
      const invalidData = { ...validRegisterData, password: 'weak' };

      await expect(authService.register(invalidData))
        .rejects
        .toThrow('Password must be at least 8 characters long');
    });

    it('should throw error if terms not accepted', async () => {
      const invalidData = { ...validRegisterData, acceptTerms: false };

      await expect(authService.register(invalidData))
        .rejects
        .toThrow('Terms and privacy policy must be accepted');
    });
  });

  describe('login', () => {
    const validCredentials = {
      email: 'test@example.com',
      password: 'TestPassword123!',
      rememberMe: false
    };

    it('should login user successfully', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'encrypted-email',
        password_hash: 'hashed-password',
        first_name: 'John',
        last_name: 'Doe',
        date_of_birth: '1990-01-01',
        gender: 'male',
        height: 180,
        weight: 75,
        blood_type: 'A+',
        phone_number: 'encrypted-phone',
        emergency_contact: 'encrypted-contact',
        preferences: '{"notifications":true}',
        is_active: true,
        email_verified: true,
        last_login: null,
        created_at: new Date(),
        updated_at: new Date()
      };

      mockDatabaseService.query
        .mockResolvedValueOnce({ rows: [mockUser] }) // Find user
        .mockResolvedValueOnce({ rows: [{ role: 'user' }] }) // Get roles
        .mockResolvedValueOnce({ rows: [] }); // Update last login

      // Mock encryption service
      const mockEncryptionInstance = {
        encrypt: jest.fn().mockResolvedValue('encrypted-email')
      };
      mockEncryptionService.getInstance.mockReturnValue(mockEncryptionInstance as any);

      const result = await authService.login(validCredentials);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('tokens');
      expect(result.user.id).toBe('user-123');
    });

    it('should throw error for invalid credentials', async () => {
      mockDatabaseService.query.mockResolvedValueOnce({ rows: [] });

      await expect(authService.login(validCredentials))
        .rejects
        .toThrow('Invalid credentials');
    });

    it('should throw error for invalid email format', async () => {
      const invalidCredentials = { ...validCredentials, email: 'invalid-email' };

      await expect(authService.login(invalidCredentials))
        .rejects
        .toThrow('Invalid email format');
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const mockRefreshToken = 'valid-refresh-token';
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        is_active: true
      };

      mockDatabaseService.query
        .mockResolvedValueOnce({ rows: [{ user_id: 'user-123' }] }) // Token exists
        .mockResolvedValueOnce({ rows: [mockUser] }) // User exists
        .mockResolvedValueOnce({ rows: [{ role: 'user' }] }) // Get roles
        .mockResolvedValueOnce({ rows: [] }); // Remove old token

      const result = await authService.refreshToken(mockRefreshToken);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('expiresIn');
      expect(result).toHaveProperty('tokenType');
    });

    it('should throw error for invalid refresh token', async () => {
      mockDatabaseService.query.mockResolvedValueOnce({ rows: [] });

      await expect(authService.refreshToken('invalid-token'))
        .rejects
        .toThrow('Invalid refresh token');
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const userId = 'user-123';
      const currentPassword = 'OldPassword123!';
      const newPassword = 'NewPassword123!';

      mockDatabaseService.query
        .mockResolvedValueOnce({ 
          rows: [{ password_hash: 'hashed-old-password' }] 
        })
        .mockResolvedValueOnce({ rows: [] }); // Update password

      const result = await authService.changePassword(userId, currentPassword, newPassword);

      expect(result).toBeUndefined(); // No return value
    });

    it('should throw error for incorrect current password', async () => {
      const userId = 'user-123';
      const currentPassword = 'WrongPassword123!';
      const newPassword = 'NewPassword123!';

      mockDatabaseService.query.mockResolvedValueOnce({ 
        rows: [{ password_hash: 'hashed-old-password' }] 
      });

      await expect(authService.changePassword(userId, currentPassword, newPassword))
        .rejects
        .toThrow('Current password is incorrect');
    });

    it('should throw error for weak new password', async () => {
      const userId = 'user-123';
      const currentPassword = 'OldPassword123!';
      const newPassword = 'weak';

      mockDatabaseService.query.mockResolvedValueOnce({ 
        rows: [{ password_hash: 'hashed-old-password' }] 
      });

      await expect(authService.changePassword(userId, currentPassword, newPassword))
        .rejects
        .toThrow('Password must be at least 8 characters long');
    });
  });

  describe('requestPasswordReset', () => {
    it('should request password reset successfully', async () => {
      const email = 'test@example.com';

      mockDatabaseService.query.mockResolvedValueOnce({ 
        rows: [{ id: 'user-123' }] 
      });

      const result = await authService.requestPasswordReset(email);

      expect(result).toBeUndefined(); // No return value
    });

    it('should not reveal if user does not exist', async () => {
      const email = 'nonexistent@example.com';

      mockDatabaseService.query.mockResolvedValueOnce({ rows: [] });

      const result = await authService.requestPasswordReset(email);

      expect(result).toBeUndefined(); // No error thrown
    });
  });

  describe('resetPassword', () => {
    it('should reset password successfully', async () => {
      const token = 'valid-reset-token';
      const newPassword = 'NewPassword123!';

      mockDatabaseService.query
        .mockResolvedValueOnce({ 
          rows: [{ id: 'user-123' }] 
        })
        .mockResolvedValueOnce({ rows: [] }); // Update password

      const result = await authService.resetPassword(token, newPassword);

      expect(result).toBeUndefined(); // No return value
    });

    it('should throw error for invalid token', async () => {
      const token = 'invalid-token';
      const newPassword = 'NewPassword123!';

      mockDatabaseService.query.mockResolvedValueOnce({ rows: [] });

      await expect(authService.resetPassword(token, newPassword))
        .rejects
        .toThrow('Invalid or expired reset token');
    });

    it('should throw error for weak new password', async () => {
      const token = 'valid-reset-token';
      const newPassword = 'weak';

      await expect(authService.resetPassword(token, newPassword))
        .rejects
        .toThrow('Password must be at least 8 characters long');
    });
  });
});

describe('AuthMiddleware', () => {
  let app: Express;
  let authMiddleware: any;

  beforeEach(() => {
    // Mock Express app
    app = {
      use: jest.fn(),
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn()
    } as any;

    authMiddleware = require('../middleware/auth').AuthMiddleware.getInstance();
  });

  describe('authenticate', () => {
    it('should authenticate valid token', async () => {
      const mockReq = {
        headers: {
          authorization: 'Bearer valid-token'
        },
        user: undefined
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      // Mock AuthService
      const mockAuthService = {
        verifyToken: jest.fn().mockResolvedValue({
          userId: 'user-123',
          email: 'test@example.com',
          roles: ['user']
        })
      };
      jest.doMock('../services/AuthService', () => ({
        AuthService: {
          getInstance: () => mockAuthService
        }
      }));

      await authMiddleware.authenticate(mockReq, mockRes, mockNext);

      expect(mockReq.user).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        roles: ['user']
      });
      expect(mockNext).toHaveBeenCalled();
    });

    it('should reject invalid token', async () => {
      const mockReq = {
        headers: {
          authorization: 'Bearer invalid-token'
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      // Mock AuthService to throw error
      const mockAuthService = {
        verifyToken: jest.fn().mockRejectedValue(new AppError('Invalid token', 401))
      };
      jest.doMock('../services/AuthService', () => ({
        AuthService: {
          getInstance: () => mockAuthService
        }
      }));

      await authMiddleware.authenticate(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should reject missing authorization header', async () => {
      const mockReq = {
        headers: {}
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      await authMiddleware.authenticate(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });
  });

  describe('requireRole', () => {
    it('should allow access for user with required role', () => {
      const mockReq = {
        user: {
          id: 'user-123',
          roles: ['user', 'premium_user']
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      const middleware = authMiddleware.requireRole(['user']);
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny access for user without required role', () => {
      const mockReq = {
        user: {
          id: 'user-123',
          roles: ['user']
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      const middleware = authMiddleware.requireRole(['admin']);
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should deny access for unauthenticated user', () => {
      const mockReq = {} as any;
      const mockRes = {} as any;
      const mockNext = jest.fn();

      const middleware = authMiddleware.requireRole(['user']);
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });
  });

  describe('requireAdmin', () => {
    it('should allow access for admin user', () => {
      const mockReq = {
        user: {
          id: 'admin-123',
          roles: ['admin']
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      authMiddleware.requireAdmin(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny access for non-admin user', () => {
      const mockReq = {
        user: {
          id: 'user-123',
          roles: ['user']
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      authMiddleware.requireAdmin(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });
  });

  describe('requireOwnership', () => {
    it('should allow access for resource owner', () => {
      const mockReq = {
        user: {
          id: 'user-123',
          roles: ['user']
        },
        params: {
          userId: 'user-123'
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      const middleware = authMiddleware.requireOwnership('userId');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should allow access for admin user', () => {
      const mockReq = {
        user: {
          id: 'admin-123',
          roles: ['admin']
        },
        params: {
          userId: 'user-123'
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      const middleware = authMiddleware.requireOwnership('userId');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should deny access for non-owner', () => {
      const mockReq = {
        user: {
          id: 'user-123',
          roles: ['user']
        },
        params: {
          userId: 'other-user-123'
        }
      } as any;

      const mockRes = {} as any;
      const mockNext = jest.fn();

      const middleware = authMiddleware.requireOwnership('userId');
      middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });
  });
});

describe('Auth Routes', () => {
  let app: Express;

  beforeEach(() => {
    app = {
      use: jest.fn(),
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn()
    } as any;
  });

  describe('POST /api/auth/register', () => {
    it('should register user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: true,
        acceptPrivacy: true
      };

      // Mock AuthService
      const mockAuthService = {
        register: jest.fn().mockResolvedValue({
          user: {
            id: 'user-123',
            email: 'test@example.com',
            first_name: 'John',
            last_name: 'Doe',
            date_of_birth: '1990-01-01',
            gender: 'male',
            is_active: true,
            email_verified: false,
            created_at: new Date(),
            updated_at: new Date()
          },
          tokens: {
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
            expiresIn: 3600,
            tokenType: 'Bearer'
          }
        })
      };

      jest.doMock('../services/AuthService', () => ({
        AuthService: {
          getInstance: () => mockAuthService
        }
      }));

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe('user-123');
      expect(response.body.data.tokens.accessToken).toBe('access-token');
    });

    it('should return error for invalid data', async () => {
      const invalidData = {
        email: 'invalid-email',
        password: 'weak',
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-01',
        gender: 'male',
        acceptTerms: false,
        acceptPrivacy: true
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user successfully', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'TestPassword123!'
      };

      // Mock AuthService
      const mockAuthService = {
        login: jest.fn().mockResolvedValue({
          user: {
            id: 'user-123',
            email: 'test@example.com',
            first_name: 'John',
            last_name: 'Doe',
            is_active: true,
            email_verified: true,
            created_at: new Date(),
            updated_at: new Date()
          },
          tokens: {
            accessToken: 'access-token',
            refreshToken: 'refresh-token',
            expiresIn: 3600,
            tokenType: 'Bearer'
          }
        })
      };

      jest.doMock('../services/AuthService', () => ({
        AuthService: {
          getInstance: () => mockAuthService
        }
      }));

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe('user-123');
      expect(response.body.data.tokens.accessToken).toBe('access-token');
    });

    it('should return error for invalid credentials', async () => {
      const invalidData = {
        email: 'test@example.com',
        password: 'wrong-password'
      };

      // Mock AuthService to throw error
      const mockAuthService = {
        login: jest.fn().mockRejectedValue(new AppError('Invalid credentials', 401))
      };

      jest.doMock('../services/AuthService', () => ({
        AuthService: {
          getInstance: () => mockAuthService
        }
      }));

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidData)
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return user profile for authenticated user', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        roles: ['user']
      };

      // Mock DatabaseService
      mockDatabaseService.query.mockResolvedValueOnce({ 
        rows: [mockUser] 
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe('user-123');
    });

    it('should return error for unauthenticated user', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });
});
