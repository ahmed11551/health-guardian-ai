import { Request, Response, NextFunction } from 'express';
import { AuthService, TokenPayload } from '../services/AuthService';
import { AppError } from '../utils/errors';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        roles: string[];
      };
      requestId?: string;
    }
  }
}

export class AuthMiddleware {
  private static instance: AuthMiddleware;

  public static getInstance(): AuthMiddleware {
    if (!AuthMiddleware.instance) {
      AuthMiddleware.instance = new AuthMiddleware();
    }
    return AuthMiddleware.instance;
  }

  /**
   * JWT Authentication middleware
   */
  authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Authorization header missing or invalid', 401);
      }

      const token = authHeader.substring(7); // Remove 'Bearer ' prefix
      
      if (!token) {
        throw new AppError('Token not provided', 401);
      }

      // Verify token
      const payload: TokenPayload = await AuthService.getInstance().verifyToken(token);
      
      // Add user info to request
      req.user = {
        id: payload.userId,
        email: payload.email,
        roles: payload.roles
      };

      next();
    } catch (error) {
      console.error('Authentication error:', error);
      next(new AppError('Authentication failed', 401));
    }
  };

  /**
   * Optional authentication middleware
   */
  optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        if (token) {
          try {
            const payload: TokenPayload = await AuthService.getInstance().verifyToken(token);
            req.user = {
              id: payload.userId,
              email: payload.email,
              roles: payload.roles
            };
          } catch (error) {
            // Token is invalid, but we don't throw error for optional auth
            console.warn('Invalid token in optional auth:', error);
          }
        }
      }

      next();
    } catch (error) {
      console.error('Optional authentication error:', error);
      next(error);
    }
  };

  /**
   * Role-based authorization middleware
   */
  requireRole = (requiredRoles: string | string[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        if (!req.user) {
          throw new AppError('Authentication required', 401);
        }

        const userRoles = req.user.roles;
        const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
        
        const hasRequiredRole = roles.some(role => userRoles.includes(role));
        
        if (!hasRequiredRole) {
          throw new AppError('Insufficient permissions', 403);
        }

        next();
      } catch (error) {
        console.error('Authorization error:', error);
        next(error);
      }
    };
  };

  /**
   * Admin only middleware
   */
  requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const adminRoles = ['admin', 'super_admin'];
      const hasAdminRole = adminRoles.some(role => req.user!.roles.includes(role));
      
      if (!hasAdminRole) {
        throw new AppError('Admin access required', 403);
      }

      next();
    } catch (error) {
      console.error('Admin authorization error:', error);
      next(error);
    }
  };

  /**
   * Doctor only middleware
   */
  requireDoctor = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const doctorRoles = ['doctor', 'admin', 'super_admin'];
      const hasDoctorRole = doctorRoles.some(role => req.user!.roles.includes(role));
      
      if (!hasDoctorRole) {
        throw new AppError('Doctor access required', 403);
      }

      next();
    } catch (error) {
      console.error('Doctor authorization error:', error);
      next(error);
    }
  };

  /**
   * Premium user middleware
   */
  requirePremium = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const premiumRoles = ['premium_user', 'family_admin', 'doctor', 'admin', 'super_admin'];
      const hasPremiumRole = premiumRoles.some(role => req.user!.roles.includes(role));
      
      if (!hasPremiumRole) {
        throw new AppError('Premium subscription required', 403);
      }

      next();
    } catch (error) {
      console.error('Premium authorization error:', error);
      next(error);
    }
  };

  /**
   * Resource ownership middleware
   */
  requireOwnership = (resourceUserIdField: string = 'user_id') => {
    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        if (!req.user) {
          throw new AppError('Authentication required', 401);
        }

        // Check if user is admin (admins can access any resource)
        const adminRoles = ['admin', 'super_admin'];
        const isAdmin = adminRoles.some(role => req.user!.roles.includes(role));
        
        if (isAdmin) {
          next();
          return;
        }

        // Check resource ownership
        const resourceUserId = req.params[resourceUserIdField] || req.body[resourceUserIdField];
        
        if (!resourceUserId) {
          throw new AppError('Resource user ID not found', 400);
        }

        if (resourceUserId !== req.user.id) {
          throw new AppError('Access denied: Resource ownership required', 403);
        }

        next();
      } catch (error) {
        console.error('Ownership authorization error:', error);
        next(error);
      }
    };
  };

  /**
   * API Key authentication middleware
   */
  apiKeyAuth = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const apiKey = req.headers['x-api-key'] as string;
      
      if (!apiKey) {
        throw new AppError('API key required', 401);
      }

      // Validate API key
      const validApiKeys = process.env.API_KEYS?.split(',') || [];
      
      if (!validApiKeys.includes(apiKey)) {
        throw new AppError('Invalid API key', 401);
      }

      next();
    } catch (error) {
      console.error('API key authentication error:', error);
      next(error);
    }
  };

  /**
   * Rate limiting middleware
   */
  rateLimit = (maxRequests: number = 100, windowMs: number = 15 * 60 * 1000) => {
    const requests = new Map<string, { count: number; resetTime: number }>();

    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        const clientId = req.user?.id || req.ip;
        const now = Date.now();
        
        const clientData = requests.get(clientId);
        
        if (!clientData || now > clientData.resetTime) {
          // Reset or initialize client data
          requests.set(clientId, {
            count: 1,
            resetTime: now + windowMs
          });
          next();
          return;
        }

        if (clientData.count >= maxRequests) {
          throw new AppError('Rate limit exceeded', 429);
        }

        clientData.count++;
        next();
      } catch (error) {
        console.error('Rate limiting error:', error);
        next(error);
      }
    };
  };
}

// Legacy functions for backward compatibility
export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  return AuthMiddleware.getInstance().authenticate(req, res, next);
}

export async function authenticateRefreshToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AppError('Refresh token required', 401);
    }

    // Verify refresh token
    const payload: TokenPayload = await AuthService.getInstance().verifyToken(refreshToken);
    
    // Add user info to request
    req.user = {
      id: payload.userId,
      email: payload.email,
      roles: payload.roles
    };

    next();
  } catch (error) {
    console.error('Refresh token authentication error:', error);
    next(new AppError('Invalid refresh token', 401));
  }
}

export function requireRole(roles: string[]) {
  return AuthMiddleware.getInstance().requireRole(roles);
}

export function requireOwnershipOrAdmin() {
  return AuthMiddleware.getInstance().requireOwnership();
}

export function validateApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  return AuthMiddleware.getInstance().apiKeyAuth(req, res, next);
}

export function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  return AuthMiddleware.getInstance().optionalAuth(req, res, next);
}

export function rateLimitByUser(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  return AuthMiddleware.getInstance().rateLimit(100, 15 * 60 * 1000)(req, res, next);
}

export default AuthMiddleware.getInstance();
