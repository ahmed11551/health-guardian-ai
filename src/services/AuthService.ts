import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, UserRole } from '../types/database';
import DatabaseService from './DatabaseService';
import { AppError } from '../utils/errors';
import { EncryptionService } from '../security/encryption';

export interface TokenPayload {
  userId: string;
  email: string;
  roles: string[];
  iat?: number;
  exp?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  height?: number;
  weight?: number;
  bloodType?: string;
  phoneNumber?: string;
  emergencyContact?: any;
  preferences?: any;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export class AuthService {
  private static instance: AuthService;
  private encryptionService: EncryptionService;

  private constructor() {
    this.encryptionService = EncryptionService.getInstance();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Register new user
   */
  async register(data: RegisterData): Promise<{ user: User; tokens: AuthTokens }> {
    try {
      // Validate input data
      await this.validateRegistrationData(data);

      // Check if user already exists
      const existingUser = await DatabaseService.query(
        'SELECT id FROM users WHERE email = $1',
        [data.email]
      );

      if (existingUser.rows.length > 0) {
        throw new AppError('User with this email already exists', 409);
      }

      // Hash password
      const passwordHash = await this.hashPassword(data.password);

      // Encrypt sensitive data
      const encryptedEmail = await this.encryptionService.encrypt(data.email);
      const encryptedPhoneNumber = data.phoneNumber 
        ? await this.encryptionService.encrypt(data.phoneNumber)
        : null;
      const encryptedEmergencyContact = data.emergencyContact
        ? await this.encryptionService.encryptHealthData(data.emergencyContact)
        : null;

      // Create user
      const userResult = await DatabaseService.query(
        `INSERT INTO users 
         (email, password_hash, first_name, last_name, date_of_birth, gender, height, weight, 
          blood_type, phone_number, emergency_contact, preferences, is_active, email_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *`,
        [
          encryptedEmail,
          passwordHash,
          data.firstName,
          data.lastName,
          data.dateOfBirth,
          data.gender,
          data.height,
          data.weight,
          data.bloodType,
          encryptedPhoneNumber,
          encryptedEmergencyContact,
          JSON.stringify(data.preferences || {}),
          true,
          false
        ]
      );

      const user = userResult.rows[0];

      // Assign default role
      await DatabaseService.query(
        'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
        [user.id, 'user']
      );

      // Generate tokens
      const tokens = await this.generateTokens(user.id, data.email, ['user']);

      // Log registration event
      await this.logAuthEvent('register', user.id, 'Registration successful');

      return { user, tokens };
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(credentials: LoginCredentials): Promise<{ user: User; tokens: AuthTokens }> {
    try {
      // Validate input
      if (!credentials.email || !credentials.password) {
        throw new AppError('Email and password are required', 400);
      }

      // Find user by email
      const userResult = await DatabaseService.query(
        'SELECT * FROM users WHERE email = $1 AND is_active = true',
        [await this.encryptionService.encrypt(credentials.email)]
      );

      if (userResult.rows.length === 0) {
        await this.logAuthEvent('failed_login', null, 'User not found', credentials.email);
        throw new AppError('Invalid credentials', 401);
      }

      const user = userResult.rows[0];

      // Verify password
      const isValidPassword = await this.verifyPassword(credentials.password, user.password_hash);
      if (!isValidPassword) {
        await this.logAuthEvent('failed_login', user.id, 'Invalid password', credentials.email);
        throw new AppError('Invalid credentials', 401);
      }

      // Get user roles
      const rolesResult = await DatabaseService.query(
        'SELECT role FROM user_roles WHERE user_id = $1',
        [user.id]
      );

      const roles = rolesResult.rows.map(row => row.role);

      // Generate tokens
      const tokens = await this.generateTokens(user.id, credentials.email, roles);

      // Update last login
      await DatabaseService.query(
        'UPDATE users SET last_login = NOW() WHERE id = $1',
        [user.id]
      );

      // Log successful login
      await this.logAuthEvent('login', user.id, 'Login successful', credentials.email);

      return { user, tokens };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      // Verify refresh token
      const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as TokenPayload;

      // Check if refresh token exists in database
      const tokenResult = await DatabaseService.query(
        'SELECT * FROM refresh_tokens WHERE token_hash = $1 AND expires_at > NOW()',
        [await this.hashToken(refreshToken)]
      );

      if (tokenResult.rows.length === 0) {
        throw new AppError('Invalid refresh token', 401);
      }

      // Get user and roles
      const userResult = await DatabaseService.query(
        'SELECT * FROM users WHERE id = $1 AND is_active = true',
        [payload.userId]
      );

      if (userResult.rows.length === 0) {
        throw new AppError('User not found', 401);
      }

      const rolesResult = await DatabaseService.query(
        'SELECT role FROM user_roles WHERE user_id = $1',
        [payload.userId]
      );

      const roles = rolesResult.rows.map(row => row.role);

      // Generate new tokens
      const tokens = await this.generateTokens(payload.userId, payload.email, roles);

      // Remove old refresh token
      await DatabaseService.query(
        'DELETE FROM refresh_tokens WHERE token_hash = $1',
        [await this.hashToken(refreshToken)]
      );

      return tokens;
    } catch (error) {
      console.error('Token refresh error:', error);
      throw new AppError('Invalid refresh token', 401);
    }
  }

  /**
   * Logout user
   */
  async logout(refreshToken: string): Promise<void> {
    try {
      // Remove refresh token from database
      await DatabaseService.query(
        'DELETE FROM refresh_tokens WHERE token_hash = $1',
        [await this.hashToken(refreshToken)]
      );
    } catch (error) {
      console.error('Logout error:', error);
      // Don't throw error for logout
    }
  }

  /**
   * Verify JWT token
   */
  async verifyToken(token: string): Promise<TokenPayload> {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as TokenPayload;
      
      // Check if user still exists and is active
      const userResult = await DatabaseService.query(
        'SELECT id FROM users WHERE id = $1 AND is_active = true',
        [payload.userId]
      );

      if (userResult.rows.length === 0) {
        throw new AppError('User not found', 401);
      }

      return payload;
    } catch (error) {
      console.error('Token verification error:', error);
      throw new AppError('Invalid token', 401);
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    try {
      // Get user
      const userResult = await DatabaseService.query(
        'SELECT password_hash FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        throw new AppError('User not found', 404);
      }

      const user = userResult.rows[0];

      // Verify current password
      const isValidPassword = await this.verifyPassword(currentPassword, user.password_hash);
      if (!isValidPassword) {
        throw new AppError('Current password is incorrect', 400);
      }

      // Validate new password
      await this.validatePassword(newPassword);

      // Hash new password
      const newPasswordHash = await this.hashPassword(newPassword);

      // Update password
      await DatabaseService.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [newPasswordHash, userId]
      );

      // Log password change
      await this.logAuthEvent('password_change', userId, 'Password changed successfully');
    } catch (error) {
      console.error('Password change error:', error);
      throw error;
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<void> {
    try {
      // Find user
      const userResult = await DatabaseService.query(
        'SELECT id FROM users WHERE email = $1 AND is_active = true',
        [await this.encryptionService.encrypt(email)]
      );

      if (userResult.rows.length === 0) {
        // Don't reveal if user exists
        return;
      }

      const userId = userResult.rows[0].id;

      // Generate reset token
      const resetToken = jwt.sign(
        { userId, type: 'password_reset' },
        process.env.JWT_SECRET!,
        { expiresIn: '1h' }
      );

      // Store reset token
      await DatabaseService.query(
        'UPDATE users SET password_reset_token = $1, password_reset_expires = NOW() + INTERVAL \'1 hour\' WHERE id = $2',
        [resetToken, userId]
      );

      // TODO: Send email with reset link
      console.log(`Password reset token for user ${userId}: ${resetToken}`);

      // Log password reset request
      await this.logAuthEvent('password_reset_request', userId, 'Password reset requested');
    } catch (error) {
      console.error('Password reset request error:', error);
      throw error;
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      // Verify token
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      if (payload.type !== 'password_reset') {
        throw new AppError('Invalid reset token', 400);
      }

      // Check if token is still valid in database
      const userResult = await DatabaseService.query(
        'SELECT id FROM users WHERE id = $1 AND password_reset_token = $2 AND password_reset_expires > NOW()',
        [payload.userId, token]
      );

      if (userResult.rows.length === 0) {
        throw new AppError('Invalid or expired reset token', 400);
      }

      // Validate new password
      await this.validatePassword(newPassword);

      // Hash new password
      const newPasswordHash = await this.hashPassword(newPassword);

      // Update password and clear reset token
      await DatabaseService.query(
        'UPDATE users SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL, updated_at = NOW() WHERE id = $2',
        [newPasswordHash, payload.userId]
      );

      // Log password reset
      await this.logAuthEvent('password_reset', payload.userId, 'Password reset successfully');
    } catch (error) {
      console.error('Password reset error:', error);
      throw error;
    }
  }

  /**
   * Generate JWT tokens
   */
  private async generateTokens(userId: string, email: string, roles: string[]): Promise<AuthTokens> {
    const accessTokenPayload: TokenPayload = {
      userId,
      email,
      roles
    };

    const refreshTokenPayload: TokenPayload = {
      userId,
      email,
      roles
    };

    const accessToken = jwt.sign(accessTokenPayload, process.env.JWT_SECRET!, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });

    const refreshToken = jwt.sign(refreshTokenPayload, process.env.JWT_REFRESH_SECRET!, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    });

    // Store refresh token in database
    const refreshTokenExpiry = new Date();
    refreshTokenExpiry.setDate(refreshTokenExpiry.getDate() + 7); // 7 days

    await DatabaseService.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [userId, await this.hashToken(refreshToken), refreshTokenExpiry]
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: parseInt(process.env.JWT_EXPIRES_IN || '3600'),
      tokenType: 'Bearer'
    };
  }

  /**
   * Hash password
   */
  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  /**
   * Verify password
   */
  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  /**
   * Hash token for storage
   */
  private async hashToken(token: string): Promise<string> {
    return await bcrypt.hash(token, 10);
  }

  /**
   * Validate registration data
   */
  private async validateRegistrationData(data: RegisterData): Promise<void> {
    if (!data.email || !data.password || !data.firstName || !data.lastName) {
      throw new AppError('Required fields are missing', 400);
    }

    if (!data.acceptTerms || !data.acceptPrivacy) {
      throw new AppError('Terms and privacy policy must be accepted', 400);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      throw new AppError('Invalid email format', 400);
    }

    // Validate password
    await this.validatePassword(data.password);

    // Validate date of birth
    const birthDate = new Date(data.dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    
    if (age < 13 || age > 120) {
      throw new AppError('Invalid age', 400);
    }

    // Validate gender
    const validGenders = ['male', 'female', 'other', 'prefer_not_to_say'];
    if (!validGenders.includes(data.gender)) {
      throw new AppError('Invalid gender', 400);
    }
  }

  /**
   * Validate password strength
   */
  private async validatePassword(password: string): Promise<void> {
    if (password.length < 8) {
      throw new AppError('Password must be at least 8 characters long', 400);
    }

    if (password.length > 128) {
      throw new AppError('Password must be no more than 128 characters long', 400);
    }

    // Check for at least one uppercase letter
    if (!/[A-Z]/.test(password)) {
      throw new AppError('Password must contain at least one uppercase letter', 400);
    }

    // Check for at least one lowercase letter
    if (!/[a-z]/.test(password)) {
      throw new AppError('Password must contain at least one lowercase letter', 400);
    }

    // Check for at least one number
    if (!/\d/.test(password)) {
      throw new AppError('Password must contain at least one number', 400);
    }

    // Check for at least one special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      throw new AppError('Password must contain at least one special character', 400);
    }
  }

  /**
   * Log authentication event
   */
  private async logAuthEvent(
    eventType: string,
    userId: string | null,
    description: string,
    email?: string
  ): Promise<void> {
    try {
      await DatabaseService.query(
        'INSERT INTO security_events (user_id, event_type, severity, description) VALUES ($1, $2, $3, $4)',
        [userId, eventType, 'medium', description]
      );
    } catch (error) {
      console.error('Failed to log auth event:', error);
    }
  }
}

export default AuthService.getInstance();
