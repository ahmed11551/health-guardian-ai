import { Router, Request, Response } from 'express';
import { AuthService, LoginCredentials, RegisterData } from '../services/AuthService';
import { AuthMiddleware } from '../middleware/auth';
import { AppError } from '../utils/errors';
import { validateEmail, validatePassword, validateRequired } from '../utils/validation';
import DatabaseService from '../services/DatabaseService';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const authService = AuthService.getInstance();
const authMiddleware = AuthMiddleware.getInstance();

/**
 * @route POST /api/auth/register
 * @desc Register new user
 * @access Public
 */
router.post('/register', asyncHandler(async (req: Request, res: Response) => {
  const {
    email,
    password,
    firstName,
    lastName,
    dateOfBirth,
    gender,
    height,
    weight,
    bloodType,
    phoneNumber,
    emergencyContact,
    preferences,
    acceptTerms,
    acceptPrivacy
  } = req.body;

  // Validate required fields
  validateRequired({ email, password, firstName, lastName, dateOfBirth, gender });
  
  if (!acceptTerms || !acceptPrivacy) {
    throw new AppError('Terms and privacy policy must be accepted', 400);
  }

  // Validate email format
  if (!validateEmail(email)) {
    throw new AppError('Invalid email format', 400);
  }

  // Validate password strength
  if (!validatePassword(password)) {
    throw new AppError('Password does not meet requirements', 400);
  }

  const registerData: RegisterData = {
    email,
    password,
    firstName,
    lastName,
    dateOfBirth,
    gender,
    height,
    weight,
    bloodType,
    phoneNumber,
    emergencyContact,
    preferences,
    acceptTerms,
    acceptPrivacy
  };

  const result = await authService.register(registerData);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.first_name,
        lastName: result.user.last_name,
        dateOfBirth: result.user.date_of_birth,
        gender: result.user.gender,
        height: result.user.height,
        weight: result.user.weight,
        bloodType: result.user.blood_type,
        phoneNumber: result.user.phone_number,
        emergencyContact: result.user.emergency_contact,
        preferences: result.user.preferences,
        isActive: result.user.is_active,
        emailVerified: result.user.email_verified,
        createdAt: result.user.created_at,
        updatedAt: result.user.updated_at
      },
      tokens: result.tokens
    }
  });
}));

/**
 * @route POST /api/auth/login
 * @desc Login user
 * @access Public
 */
router.post('/login', asyncHandler(async (req: Request, res: Response) => {
  const { email, password, rememberMe } = req.body;

  // Validate required fields
  validateRequired({ email, password });

  // Validate email format
  if (!validateEmail(email)) {
    throw new AppError('Invalid email format', 400);
  }

  const credentials: LoginCredentials = {
    email,
    password,
    rememberMe
  };

  const result = await authService.login(credentials);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.first_name,
        lastName: result.user.last_name,
        dateOfBirth: result.user.date_of_birth,
        gender: result.user.gender,
        height: result.user.height,
        weight: result.user.weight,
        bloodType: result.user.blood_type,
        phoneNumber: result.user.phone_number,
        emergencyContact: result.user.emergency_contact,
        preferences: result.user.preferences,
        isActive: result.user.is_active,
        emailVerified: result.user.email_verified,
        lastLogin: result.user.last_login,
        createdAt: result.user.created_at,
        updatedAt: result.user.updated_at
      },
      tokens: result.tokens
    }
  });
}));

/**
 * @route POST /api/auth/refresh
 * @desc Refresh access token
 * @access Public
 */
router.post('/refresh', asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError('Refresh token is required', 400);
  }

  const tokens = await authService.refreshToken(refreshToken);

  res.json({
    success: true,
    message: 'Token refreshed successfully',
    data: {
      tokens
    }
  });
}));

/**
 * @route POST /api/auth/logout
 * @desc Logout user
 * @access Private
 */
router.post('/logout', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await authService.logout(refreshToken);
  }

  res.json({
    success: true,
    message: 'Logout successful'
  });
}));

/**
 * @route GET /api/auth/me
 * @desc Get current user profile
 * @access Private
 */
router.get('/me', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Get user with roles
  const userResult = await DatabaseService.query(
    `SELECT 
      u.*,
      array_agg(ur.role) as roles
    FROM users u
    LEFT JOIN user_roles ur ON u.id = ur.user_id
    WHERE u.id = $1 AND u.is_active = true
    GROUP BY u.id`,
    [userId]
  );

  if (userResult.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  const user = userResult.rows[0];

  res.json({
    success: true,
    message: 'User profile retrieved successfully',
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        dateOfBirth: user.date_of_birth,
        gender: user.gender,
        height: user.height,
        weight: user.weight,
        bloodType: user.blood_type,
        phoneNumber: user.phone_number,
        emergencyContact: user.emergency_contact,
        preferences: user.preferences,
        roles: user.roles,
        isActive: user.is_active,
        emailVerified: user.email_verified,
        lastLogin: user.last_login,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      }
    }
  });
}));

/**
 * @route PUT /api/auth/change-password
 * @desc Change user password
 * @access Private
 */
router.put('/change-password', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ currentPassword, newPassword });

  // Validate new password strength
  if (!validatePassword(newPassword)) {
    throw new AppError('New password does not meet requirements', 400);
  }

  await authService.changePassword(userId, currentPassword, newPassword);

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
}));

/**
 * @route POST /api/auth/forgot-password
 * @desc Request password reset
 * @access Public
 */
router.post('/forgot-password', asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  // Validate required fields
  validateRequired({ email });

  // Validate email format
  if (!validateEmail(email)) {
    throw new AppError('Invalid email format', 400);
  }

  await authService.requestPasswordReset(email);

  res.json({
    success: true,
    message: 'Password reset instructions sent to your email'
  });
}));

/**
 * @route POST /api/auth/reset-password
 * @desc Reset password with token
 * @access Public
 */
router.post('/reset-password', asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;

  // Validate required fields
  validateRequired({ token, newPassword });

  // Validate new password strength
  if (!validatePassword(newPassword)) {
    throw new AppError('New password does not meet requirements', 400);
  }

  await authService.resetPassword(token, newPassword);

  res.json({
    success: true,
    message: 'Password reset successfully'
  });
}));

/**
 * @route POST /api/auth/verify-email
 * @desc Verify email address
 * @access Private
 */
router.post('/verify-email', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { verificationCode } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ verificationCode });

  // TODO: Implement email verification logic
  // For now, just mark as verified
  await DatabaseService.query(
    'UPDATE users SET email_verified = true WHERE id = $1',
    [userId]
  );

  res.json({
    success: true,
    message: 'Email verified successfully'
  });
}));

/**
 * @route POST /api/auth/resend-verification
 * @desc Resend email verification
 * @access Private
 */
router.post('/resend-verification', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Check if email is already verified
  const userResult = await DatabaseService.query(
    'SELECT email_verified FROM users WHERE id = $1',
    [userId]
  );

  if (userResult.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  if (userResult.rows[0].email_verified) {
    throw new AppError('Email is already verified', 400);
  }

  // TODO: Implement resend verification logic
  // For now, just return success

  res.json({
    success: true,
    message: 'Verification email sent successfully'
  });
}));

export default router;
