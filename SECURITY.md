# Health Guardian AI - Security Guide

## 🔒 Security Overview

Comprehensive security measures for Health Guardian AI to protect user data, ensure compliance with healthcare regulations, and maintain system integrity.

## 🎯 Security Principles

### 1. Defense in Depth
- Multiple layers of security controls
- Fail-safe defaults
- Principle of least privilege
- Separation of concerns

### 2. Zero Trust Architecture
- Never trust, always verify
- Continuous authentication
- Micro-segmentation
- Least privilege access

### 3. Privacy by Design
- Data minimization
- Purpose limitation
- Storage limitation
- Transparency

## 🛡️ Security Architecture

### Security Layers

```
┌─────────────────────────────────────┐
│           Application Layer          │
├─────────────────────────────────────┤
│           API Gateway Layer         │
├─────────────────────────────────────┤
│           Service Layer             │
├─────────────────────────────────────┤
│           Data Layer                │
├─────────────────────────────────────┤
│           Infrastructure Layer      │
└─────────────────────────────────────┘
```

### Security Components

```yaml
Security Stack:
  Authentication:
    - JWT tokens
    - Multi-factor authentication
    - Biometric authentication
    - OAuth 2.0 / OpenID Connect

  Authorization:
    - Role-based access control (RBAC)
    - Attribute-based access control (ABAC)
    - Policy-based access control
    - Dynamic permissions

  Encryption:
    - AES-256 encryption
    - TLS 1.3 for transport
    - AWS KMS for key management
    - End-to-end encryption

  Monitoring:
    - Security Information and Event Management (SIEM)
    - Intrusion Detection System (IDS)
    - Security Orchestration, Automation and Response (SOAR)
    - Threat Intelligence

  Compliance:
    - HIPAA compliance
    - GDPR compliance
    - 152-FZ compliance
    - FDA certification
```

## 🔐 Authentication & Authorization

### Multi-Factor Authentication (MFA)

```typescript
// src/security/mfa.ts
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { User } from '../types';

export class MFAService {
  private static instance: MFAService;

  public static getInstance(): MFAService {
    if (!MFAService.instance) {
      MFAService.instance = new MFAService();
    }
    return MFAService.instance;
  }

  /**
   * Generate MFA secret for user
   */
  async generateMFASecret(userId: string): Promise<{ secret: string; qrCode: string }> {
    const secret = authenticator.generateSecret();
    const qrCode = await QRCode.toDataURL(
      authenticator.keyuri(userId, 'Health Guardian AI', secret)
    );

    // Store secret in database (encrypted)
    await this.storeMFASecret(userId, secret);

    return { secret, qrCode };
  }

  /**
   * Verify MFA token
   */
  async verifyMFAToken(userId: string, token: string): Promise<boolean> {
    const secret = await this.getMFASecret(userId);
    if (!secret) {
      return false;
    }

    return authenticator.verify({ token, secret });
  }

  /**
   * Generate backup codes
   */
  async generateBackupCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: 10 }, () => 
      Math.random().toString(36).substring(2, 8).toUpperCase()
    );

    // Store codes in database (hashed)
    await this.storeBackupCodes(userId, codes);

    return codes;
  }

  /**
   * Verify backup code
   */
  async verifyBackupCode(userId: string, code: string): Promise<boolean> {
    const storedCodes = await this.getBackupCodes(userId);
    if (!storedCodes) {
      return false;
    }

    const hashedCode = await this.hashCode(code);
    const isValid = storedCodes.includes(hashedCode);

    if (isValid) {
      // Remove used code
      await this.removeBackupCode(userId, hashedCode);
    }

    return isValid;
  }

  private async storeMFASecret(userId: string, secret: string): Promise<void> {
    const encryptedSecret = await this.encrypt(secret);
    await DatabaseService.query(
      'INSERT INTO user_mfa_secrets (user_id, secret) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET secret = $2',
      [userId, encryptedSecret]
    );
  }

  private async getMFASecret(userId: string): Promise<string | null> {
    const result = await DatabaseService.query(
      'SELECT secret FROM user_mfa_secrets WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return await this.decrypt(result.rows[0].secret);
  }

  private async storeBackupCodes(userId: string, codes: string[]): Promise<void> {
    const hashedCodes = await Promise.all(codes.map(code => this.hashCode(code)));
    await DatabaseService.query(
      'INSERT INTO user_backup_codes (user_id, codes) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET codes = $2',
      [userId, JSON.stringify(hashedCodes)]
    );
  }

  private async getBackupCodes(userId: string): Promise<string[] | null> {
    const result = await DatabaseService.query(
      'SELECT codes FROM user_backup_codes WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return JSON.parse(result.rows[0].codes);
  }

  private async removeBackupCode(userId: string, hashedCode: string): Promise<void> {
    const codes = await this.getBackupCodes(userId);
    if (!codes) {
      return;
    }

    const updatedCodes = codes.filter(code => code !== hashedCode);
    await DatabaseService.query(
      'UPDATE user_backup_codes SET codes = $1 WHERE user_id = $2',
      [JSON.stringify(updatedCodes), userId]
    );
  }

  private async hashCode(code: string): Promise<string> {
    const crypto = await import('crypto');
    return crypto.createHash('sha256').update(code).digest('hex');
  }

  private async encrypt(data: string): Promise<string> {
    const crypto = await import('crypto');
    const algorithm = 'aes-256-gcm';
    const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipher(algorithm, key);
    cipher.setAAD(Buffer.from('health-guardian-mfa'));
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  }

  private async decrypt(encryptedData: string): Promise<string> {
    const crypto = await import('crypto');
    const algorithm = 'aes-256-gcm';
    const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
    
    const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipher(algorithm, key);
    decipher.setAAD(Buffer.from('health-guardian-mfa'));
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
```

### Role-Based Access Control (RBAC)

```typescript
// src/security/rbac.ts
export enum Role {
  USER = 'user',
  PREMIUM_USER = 'premium_user',
  FAMILY_ADMIN = 'family_admin',
  DOCTOR = 'doctor',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin'
}

export enum Permission {
  // User permissions
  READ_OWN_PROFILE = 'read_own_profile',
  UPDATE_OWN_PROFILE = 'update_own_profile',
  READ_OWN_HEALTH_DATA = 'read_own_health_data',
  ADD_OWN_HEALTH_DATA = 'add_own_health_data',
  UPDATE_OWN_HEALTH_DATA = 'update_own_health_data',
  DELETE_OWN_HEALTH_DATA = 'delete_own_health_data',
  
  // Family permissions
  READ_FAMILY_PROFILES = 'read_family_profiles',
  UPDATE_FAMILY_PROFILES = 'update_family_profiles',
  READ_FAMILY_HEALTH_DATA = 'read_family_health_data',
  ADD_FAMILY_HEALTH_DATA = 'add_family_health_data',
  
  // Doctor permissions
  READ_PATIENT_PROFILES = 'read_patient_profiles',
  READ_PATIENT_HEALTH_DATA = 'read_patient_health_data',
  ADD_PATIENT_HEALTH_DATA = 'add_patient_health_data',
  UPDATE_PATIENT_HEALTH_DATA = 'update_patient_health_data',
  
  // Admin permissions
  READ_ALL_PROFILES = 'read_all_profiles',
  UPDATE_ALL_PROFILES = 'update_all_profiles',
  READ_ALL_HEALTH_DATA = 'read_all_health_data',
  UPDATE_ALL_HEALTH_DATA = 'update_all_health_data',
  DELETE_ALL_HEALTH_DATA = 'delete_all_health_data',
  MANAGE_USERS = 'manage_users',
  MANAGE_DEVICES = 'manage_devices',
  MANAGE_AI_MODELS = 'manage_ai_models',
  VIEW_SYSTEM_LOGS = 'view_system_logs',
  MANAGE_SYSTEM_SETTINGS = 'manage_system_settings'
}

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.USER]: [
    Permission.READ_OWN_PROFILE,
    Permission.UPDATE_OWN_PROFILE,
    Permission.READ_OWN_HEALTH_DATA,
    Permission.ADD_OWN_HEALTH_DATA,
    Permission.UPDATE_OWN_HEALTH_DATA,
    Permission.DELETE_OWN_HEALTH_DATA
  ],
  
  [Role.PREMIUM_USER]: [
    ...ROLE_PERMISSIONS[Role.USER],
    Permission.READ_FAMILY_PROFILES,
    Permission.UPDATE_FAMILY_PROFILES,
    Permission.READ_FAMILY_HEALTH_DATA,
    Permission.ADD_FAMILY_HEALTH_DATA
  ],
  
  [Role.FAMILY_ADMIN]: [
    ...ROLE_PERMISSIONS[Role.PREMIUM_USER]
  ],
  
  [Role.DOCTOR]: [
    Permission.READ_PATIENT_PROFILES,
    Permission.READ_PATIENT_HEALTH_DATA,
    Permission.ADD_PATIENT_HEALTH_DATA,
    Permission.UPDATE_PATIENT_HEALTH_DATA
  ],
  
  [Role.ADMIN]: [
    Permission.READ_ALL_PROFILES,
    Permission.UPDATE_ALL_PROFILES,
    Permission.READ_ALL_HEALTH_DATA,
    Permission.UPDATE_ALL_HEALTH_DATA,
    Permission.DELETE_ALL_HEALTH_DATA,
    Permission.MANAGE_USERS,
    Permission.MANAGE_DEVICES,
    Permission.MANAGE_AI_MODELS,
    Permission.VIEW_SYSTEM_LOGS
  ],
  
  [Role.SUPER_ADMIN]: [
    ...ROLE_PERMISSIONS[Role.ADMIN],
    Permission.MANAGE_SYSTEM_SETTINGS
  ]
};

export class RBACService {
  private static instance: RBACService;

  public static getInstance(): RBACService {
    if (!RBACService.instance) {
      RBACService.instance = new RBACService();
    }
    return RBACService.instance;
  }

  /**
   * Check if user has permission
   */
  async hasPermission(userId: string, permission: Permission): Promise<boolean> {
    const userRoles = await this.getUserRoles(userId);
    
    for (const role of userRoles) {
      if (ROLE_PERMISSIONS[role]?.includes(permission)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Check if user has any of the specified permissions
   */
  async hasAnyPermission(userId: string, permissions: Permission[]): Promise<boolean> {
    for (const permission of permissions) {
      if (await this.hasPermission(userId, permission)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Check if user has all of the specified permissions
   */
  async hasAllPermissions(userId: string, permissions: Permission[]): Promise<boolean> {
    for (const permission of permissions) {
      if (!(await this.hasPermission(userId, permission))) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Get user roles
   */
  async getUserRoles(userId: string): Promise<Role[]> {
    const result = await DatabaseService.query(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [userId]
    );

    return result.rows.map(row => row.role as Role);
  }

  /**
   * Assign role to user
   */
  async assignRole(userId: string, role: Role): Promise<void> {
    await DatabaseService.query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT (user_id, role) DO NOTHING',
      [userId, role]
    );
  }

  /**
   * Remove role from user
   */
  async removeRole(userId: string, role: Role): Promise<void> {
    await DatabaseService.query(
      'DELETE FROM user_roles WHERE user_id = $1 AND role = $2',
      [userId, role]
    );
  }

  /**
   * Check if user can access resource
   */
  async canAccessResource(userId: string, resourceType: string, resourceId: string): Promise<boolean> {
    // Check if user owns the resource
    if (await this.isResourceOwner(userId, resourceType, resourceId)) {
      return true;
    }

    // Check family access
    if (await this.hasFamilyAccess(userId, resourceType, resourceId)) {
      return true;
    }

    // Check doctor access
    if (await this.hasDoctorAccess(userId, resourceType, resourceId)) {
      return true;
    }

    // Check admin access
    if (await this.hasPermission(userId, Permission.READ_ALL_HEALTH_DATA)) {
      return true;
    }

    return false;
  }

  private async isResourceOwner(userId: string, resourceType: string, resourceId: string): Promise<boolean> {
    const result = await DatabaseService.query(
      `SELECT 1 FROM ${resourceType} WHERE id = $1 AND user_id = $2`,
      [resourceId, userId]
    );

    return result.rows.length > 0;
  }

  private async hasFamilyAccess(userId: string, resourceType: string, resourceId: string): Promise<boolean> {
    // Check if user is in the same family
    const result = await DatabaseService.query(
      `SELECT 1 FROM ${resourceType} r 
       JOIN users u ON r.user_id = u.id 
       JOIN family_members fm ON u.id = fm.user_id 
       WHERE r.id = $1 AND fm.family_id IN (
         SELECT family_id FROM family_members WHERE user_id = $2
       )`,
      [resourceId, userId]
    );

    return result.rows.length > 0;
  }

  private async hasDoctorAccess(userId: string, resourceType: string, resourceId: string): Promise<boolean> {
    // Check if user is a doctor and has access to the patient
    const result = await DatabaseService.query(
      `SELECT 1 FROM ${resourceType} r 
       JOIN users u ON r.user_id = u.id 
       JOIN doctor_patients dp ON u.id = dp.patient_id 
       WHERE r.id = $1 AND dp.doctor_id = $2`,
      [resourceId, userId]
    );

    return result.rows.length > 0;
  }
}
```

### API Security Middleware

```typescript
// src/middleware/security.ts
import { Request, Response, NextFunction } from 'express';
import { RBACService, Permission } from '../security/rbac';
import { MFAService } from '../security/mfa';
import { RateLimitService } from '../security/rateLimit';
import { AuditService } from '../security/audit';

export class SecurityMiddleware {
  private static instance: SecurityMiddleware;

  public static getInstance(): SecurityMiddleware {
    if (!SecurityMiddleware.instance) {
      SecurityMiddleware.instance = new SecurityMiddleware();
    }
    return SecurityMiddleware.instance;
  }

  /**
   * Rate limiting middleware
   */
  rateLimit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientId = this.getClientId(req);
      const endpoint = req.path;
      
      const isAllowed = await RateLimitService.getInstance().checkRateLimit(clientId, endpoint);
      
      if (!isAllowed) {
        res.status(429).json({
          success: false,
          error: {
            code: 'RATE_LIMIT_ERROR',
            message: 'Rate limit exceeded',
            details: [
              {
                field: 'limit',
                message: 'Too many requests'
              }
            ],
            timestamp: new Date().toISOString(),
            requestId: req.headers['x-request-id'] as string
          }
        });
        return;
      }
      
      next();
    } catch (error) {
      console.error('Rate limit error:', error);
      next(error);
    }
  };

  /**
   * Permission check middleware
   */
  requirePermission = (permission: Permission) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const userId = req.user?.id;
        if (!userId) {
          res.status(401).json({
            success: false,
            error: {
              code: 'AUTHENTICATION_ERROR',
              message: 'Authentication required',
              details: [],
              timestamp: new Date().toISOString(),
              requestId: req.headers['x-request-id'] as string
            }
          });
          return;
        }

        const hasPermission = await RBACService.getInstance().hasPermission(userId, permission);
        
        if (!hasPermission) {
          res.status(403).json({
            success: false,
            error: {
              code: 'AUTHORIZATION_ERROR',
              message: 'Insufficient permissions',
              details: [
                {
                  field: 'permission',
                  message: `Required permission: ${permission}`
                }
              ],
              timestamp: new Date().toISOString(),
              requestId: req.headers['x-request-id'] as string
            }
          });
          return;
        }

        next();
      } catch (error) {
        console.error('Permission check error:', error);
        next(error);
      }
    };
  };

  /**
   * MFA verification middleware
   */
  requireMFA = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: 'Authentication required',
            details: [],
            timestamp: new Date().toISOString(),
            requestId: req.headers['x-request-id'] as string
          }
        });
        return;
      }

      const mfaToken = req.headers['x-mfa-token'] as string;
      if (!mfaToken) {
        res.status(401).json({
          success: false,
          error: {
            code: 'MFA_REQUIRED',
            message: 'MFA token required',
            details: [],
            timestamp: new Date().toISOString(),
            requestId: req.headers['x-request-id'] as string
          }
        });
        return;
      }

      const isValid = await MFAService.getInstance().verifyMFAToken(userId, mfaToken);
      
      if (!isValid) {
        res.status(401).json({
          success: false,
          error: {
            code: 'MFA_INVALID',
            message: 'Invalid MFA token',
            details: [],
            timestamp: new Date().toISOString(),
            requestId: req.headers['x-request-id'] as string
          }
        });
        return;
      }

      next();
    } catch (error) {
      console.error('MFA verification error:', error);
      next(error);
    }
  };

  /**
   * Input validation middleware
   */
  validateInput = (schema: any) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { error, value } = schema.validate(req.body);
        
        if (error) {
          res.status(400).json({
            success: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Input validation failed',
              details: error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
              })),
              timestamp: new Date().toISOString(),
              requestId: req.headers['x-request-id'] as string
            }
          });
          return;
        }

        req.body = value;
        next();
      } catch (error) {
        console.error('Input validation error:', error);
        next(error);
      }
    };
  };

  /**
   * SQL injection prevention middleware
   */
  preventSQLInjection = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Check for SQL injection patterns in request body
      const sqlPatterns = [
        /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
        /(;|\-\-|\/\*|\*\/)/,
        /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
        /(\b(OR|AND)\s+['"]\s*=\s*['"])/i
      ];

      const checkForSQLInjection = (obj: any): boolean => {
        if (typeof obj === 'string') {
          return sqlPatterns.some(pattern => pattern.test(obj));
        }
        
        if (typeof obj === 'object' && obj !== null) {
          return Object.values(obj).some(value => checkForSQLInjection(value));
        }
        
        return false;
      };

      if (checkForSQLInjection(req.body) || checkForSQLInjection(req.query) || checkForSQLInjection(req.params)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'SECURITY_ERROR',
            message: 'Potential SQL injection detected',
            details: [],
            timestamp: new Date().toISOString(),
            requestId: req.headers['x-request-id'] as string
          }
        });
        return;
      }

      next();
    } catch (error) {
      console.error('SQL injection prevention error:', error);
      next(error);
    }
  };

  /**
   * XSS prevention middleware
   */
  preventXSS = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const xssPatterns = [
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
        /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
        /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
        /<link\b[^<]*(?:(?!<\/link>)<[^<]*)*<\/link>/gi,
        /<meta\b[^<]*(?:(?!<\/meta>)<[^<]*)*<\/meta>/gi,
        /<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi,
        /javascript:/gi,
        /vbscript:/gi,
        /onload\s*=/gi,
        /onerror\s*=/gi,
        /onclick\s*=/gi,
        /onmouseover\s*=/gi
      ];

      const checkForXSS = (obj: any): boolean => {
        if (typeof obj === 'string') {
          return xssPatterns.some(pattern => pattern.test(obj));
        }
        
        if (typeof obj === 'object' && obj !== null) {
          return Object.values(obj).some(value => checkForXSS(value));
        }
        
        return false;
      };

      if (checkForXSS(req.body) || checkForXSS(req.query) || checkForXSS(req.params)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'SECURITY_ERROR',
            message: 'Potential XSS attack detected',
            details: [],
            timestamp: new Date().toISOString(),
            requestId: req.headers['x-request-id'] as string
          }
        });
        return;
      }

      next();
    } catch (error) {
      console.error('XSS prevention error:', error);
      next(error);
    }
  };

  /**
   * Audit logging middleware
   */
  auditLog = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const startTime = Date.now();
      
      // Log request
      await AuditService.getInstance().logRequest({
        userId: req.user?.id,
        method: req.method,
        url: req.url,
        userAgent: req.headers['user-agent'],
        ip: req.ip,
        timestamp: new Date(),
        requestId: req.headers['x-request-id'] as string
      });

      // Override res.end to log response
      const originalEnd = res.end;
      res.end = function(chunk?: any, encoding?: any) {
        const duration = Date.now() - startTime;
        
        AuditService.getInstance().logResponse({
          userId: req.user?.id,
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          duration,
          timestamp: new Date(),
          requestId: req.headers['x-request-id'] as string
        });

        originalEnd.call(this, chunk, encoding);
      };

      next();
    } catch (error) {
      console.error('Audit logging error:', error);
      next(error);
    }
  };

  private getClientId(req: Request): string {
    // Use user ID if authenticated, otherwise use IP
    return req.user?.id || req.ip;
  }
}
```

## 🔒 Data Encryption

### Encryption Service

```typescript
// src/security/encryption.ts
import { createCipher, createDecipher, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

export class EncryptionService {
  private static instance: EncryptionService;
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32;
  private readonly ivLength = 16;
  private readonly tagLength = 16;

  public static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }

  /**
   * Encrypt data
   */
  async encrypt(data: string, password?: string): Promise<string> {
    try {
      const key = password ? await this.deriveKey(password) : await this.getMasterKey();
      const iv = randomBytes(this.ivLength);
      
      const cipher = createCipher(this.algorithm, key);
      cipher.setAAD(Buffer.from('health-guardian-encryption'));
      
      let encrypted = cipher.update(data, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Encryption failed');
    }
  }

  /**
   * Decrypt data
   */
  async decrypt(encryptedData: string, password?: string): Promise<string> {
    try {
      const key = password ? await this.deriveKey(password) : await this.getMasterKey();
      
      const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      
      const decipher = createDecipher(this.algorithm, key);
      decipher.setAAD(Buffer.from('health-guardian-encryption'));
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Decryption failed');
    }
  }

  /**
   * Encrypt health data
   */
  async encryptHealthData(data: any): Promise<string> {
    const jsonData = JSON.stringify(data);
    return await this.encrypt(jsonData);
  }

  /**
   * Decrypt health data
   */
  async decryptHealthData(encryptedData: string): Promise<any> {
    const decrypted = await this.decrypt(encryptedData);
    return JSON.parse(decrypted);
  }

  /**
   * Hash password
   */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await scryptAsync(password, salt, 64) as Buffer;
    return salt.toString('hex') + ':' + hash.toString('hex');
  }

  /**
   * Verify password
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    const [saltHex, hashHex] = hash.split(':');
    const salt = Buffer.from(saltHex, 'hex');
    const hashBuffer = Buffer.from(hashHex, 'hex');
    
    const derivedHash = await scryptAsync(password, salt, 64) as Buffer;
    return derivedHash.equals(hashBuffer);
  }

  /**
   * Generate secure random string
   */
  generateSecureRandom(length: number = 32): string {
    return randomBytes(length).toString('hex');
  }

  /**
   * Generate secure random number
   */
  generateSecureRandomNumber(min: number, max: number): number {
    const range = max - min + 1;
    const bytesNeeded = Math.ceil(Math.log2(range) / 8);
    const maxValidValue = Math.floor(256 ** bytesNeeded / range) * range - 1;
    
    let randomValue: number;
    do {
      const randomBytes = randomBytes(bytesNeeded);
      randomValue = randomBytes.readUIntBE(0, bytesNeeded);
    } while (randomValue > maxValidValue);
    
    return min + (randomValue % range);
  }

  private async deriveKey(password: string): Promise<Buffer> {
    const salt = Buffer.from(process.env.ENCRYPTION_SALT!, 'hex');
    return await scryptAsync(password, salt, this.keyLength) as Buffer;
  }

  private async getMasterKey(): Promise<Buffer> {
    return Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
  }
}
```

### Database Encryption

```typescript
// src/security/databaseEncryption.ts
import { EncryptionService } from './encryption';

export class DatabaseEncryptionService {
  private static instance: DatabaseEncryptionService;
  private encryptionService: EncryptionService;

  public static getInstance(): DatabaseEncryptionService {
    if (!DatabaseEncryptionService.instance) {
      DatabaseEncryptionService.instance = new DatabaseEncryptionService();
    }
    return DatabaseEncryptionService.instance;
  }

  constructor() {
    this.encryptionService = EncryptionService.getInstance();
  }

  /**
   * Encrypt sensitive fields before storing
   */
  async encryptSensitiveData(data: any): Promise<any> {
    const encryptedData = { ...data };
    
    // Encrypt sensitive fields
    if (data.email) {
      encryptedData.email = await this.encryptionService.encrypt(data.email);
    }
    
    if (data.phoneNumber) {
      encryptedData.phoneNumber = await this.encryptionService.encrypt(data.phoneNumber);
    }
    
    if (data.emergencyContact) {
      encryptedData.emergencyContact = await this.encryptionService.encryptHealthData(data.emergencyContact);
    }
    
    if (data.healthData) {
      encryptedData.healthData = await this.encryptionService.encryptHealthData(data.healthData);
    }
    
    return encryptedData;
  }

  /**
   * Decrypt sensitive fields after retrieving
   */
  async decryptSensitiveData(data: any): Promise<any> {
    const decryptedData = { ...data };
    
    // Decrypt sensitive fields
    if (data.email) {
      decryptedData.email = await this.encryptionService.decrypt(data.email);
    }
    
    if (data.phoneNumber) {
      decryptedData.phoneNumber = await this.encryptionService.decrypt(data.phoneNumber);
    }
    
    if (data.emergencyContact) {
      decryptedData.emergencyContact = await this.encryptionService.decryptHealthData(data.emergencyContact);
    }
    
    if (data.healthData) {
      decryptedData.healthData = await this.encryptionService.decryptHealthData(data.healthData);
    }
    
    return decryptedData;
  }

  /**
   * Encrypt health metrics
   */
  async encryptHealthMetrics(metrics: any[]): Promise<any[]> {
    return Promise.all(metrics.map(async (metric) => {
      const encryptedMetric = { ...metric };
      
      if (metric.metadata) {
        encryptedMetric.metadata = await this.encryptionService.encryptHealthData(metric.metadata);
      }
      
      return encryptedMetric;
    }));
  }

  /**
   * Decrypt health metrics
   */
  async decryptHealthMetrics(metrics: any[]): Promise<any[]> {
    return Promise.all(metrics.map(async (metric) => {
      const decryptedMetric = { ...metric };
      
      if (metric.metadata) {
        decryptedMetric.metadata = await this.encryptionService.decryptHealthData(metric.metadata);
      }
      
      return decryptedMetric;
    }));
  }
}
```

## 🚨 Security Monitoring

### Security Event Monitoring

```typescript
// src/security/monitoring.ts
import { EventEmitter } from 'events';
import { DatabaseService } from '../services/DatabaseService';

export interface SecurityEvent {
  id: string;
  type: 'authentication' | 'authorization' | 'data_access' | 'system' | 'threat';
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  ip: string;
  userAgent: string;
  description: string;
  metadata: any;
  timestamp: Date;
  requestId: string;
}

export class SecurityMonitoringService extends EventEmitter {
  private static instance: SecurityMonitoringService;

  public static getInstance(): SecurityMonitoringService {
    if (!SecurityMonitoringService.instance) {
      SecurityMonitoringService.instance = new SecurityMonitoringService();
    }
    return SecurityMonitoringService.instance;
  }

  constructor() {
    super();
    this.setupEventHandlers();
  }

  /**
   * Log security event
   */
  async logSecurityEvent(event: Omit<SecurityEvent, 'id' | 'timestamp'>): Promise<void> {
    try {
      const securityEvent: SecurityEvent = {
        ...event,
        id: this.generateEventId(),
        timestamp: new Date()
      };

      // Store in database
      await DatabaseService.query(
        `INSERT INTO security_events 
         (id, type, severity, user_id, ip, user_agent, description, metadata, timestamp, request_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          securityEvent.id,
          securityEvent.type,
          securityEvent.severity,
          securityEvent.userId,
          securityEvent.ip,
          securityEvent.userAgent,
          securityEvent.description,
          JSON.stringify(securityEvent.metadata),
          securityEvent.timestamp,
          securityEvent.requestId
        ]
      );

      // Emit event for real-time monitoring
      this.emit('securityEvent', securityEvent);

      // Check for security patterns
      await this.checkSecurityPatterns(securityEvent);

    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  /**
   * Log authentication event
   */
  async logAuthenticationEvent(
    type: 'login' | 'logout' | 'failed_login' | 'password_change' | 'mfa_enabled' | 'mfa_disabled',
    userId: string,
    ip: string,
    userAgent: string,
    metadata: any = {},
    requestId: string
  ): Promise<void> {
    const severity = type === 'failed_login' ? 'high' : 'medium';
    
    await this.logSecurityEvent({
      type: 'authentication',
      severity,
      userId,
      ip,
      userAgent,
      description: `Authentication event: ${type}`,
      metadata: { eventType: type, ...metadata },
      requestId
    });
  }

  /**
   * Log authorization event
   */
  async logAuthorizationEvent(
    type: 'access_granted' | 'access_denied' | 'permission_changed' | 'role_changed',
    userId: string,
    ip: string,
    userAgent: string,
    resource: string,
    metadata: any = {},
    requestId: string
  ): Promise<void> {
    const severity = type === 'access_denied' ? 'high' : 'medium';
    
    await this.logSecurityEvent({
      type: 'authorization',
      severity,
      userId,
      ip,
      userAgent,
      description: `Authorization event: ${type} for resource ${resource}`,
      metadata: { eventType: type, resource, ...metadata },
      requestId
    });
  }

  /**
   * Log data access event
   */
  async logDataAccessEvent(
    type: 'read' | 'write' | 'delete' | 'export',
    userId: string,
    ip: string,
    userAgent: string,
    resourceType: string,
    resourceId: string,
    metadata: any = {},
    requestId: string
  ): Promise<void> {
    const severity = type === 'delete' ? 'high' : 'low';
    
    await this.logSecurityEvent({
      type: 'data_access',
      severity,
      userId,
      ip,
      userAgent,
      description: `Data access event: ${type} ${resourceType} ${resourceId}`,
      metadata: { eventType: type, resourceType, resourceId, ...metadata },
      requestId
    });
  }

  /**
   * Log threat event
   */
  async logThreatEvent(
    type: 'sql_injection' | 'xss' | 'brute_force' | 'suspicious_activity' | 'malware',
    userId: string,
    ip: string,
    userAgent: string,
    description: string,
    metadata: any = {},
    requestId: string
  ): Promise<void> {
    await this.logSecurityEvent({
      type: 'threat',
      severity: 'critical',
      userId,
      ip,
      userAgent,
      description: `Threat detected: ${description}`,
      metadata: { threatType: type, ...metadata },
      requestId
    });
  }

  /**
   * Get security events
   */
  async getSecurityEvents(
    filters: {
      type?: string;
      severity?: string;
      userId?: string;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<SecurityEvent[]> {
    const {
      type,
      severity,
      userId,
      startDate,
      endDate,
      limit = 100,
      offset = 0
    } = filters;

    let query = 'SELECT * FROM security_events WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (type) {
      query += ` AND type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    if (severity) {
      query += ` AND severity = $${paramIndex}`;
      params.push(severity);
      paramIndex++;
    }

    if (userId) {
      query += ` AND user_id = $${paramIndex}`;
      params.push(userId);
      paramIndex++;
    }

    if (startDate) {
      query += ` AND timestamp >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      query += ` AND timestamp <= $${paramIndex}`;
      params.push(endDate);
      paramIndex++;
    }

    query += ` ORDER BY timestamp DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await DatabaseService.query(query, params);

    return result.rows.map(row => ({
      id: row.id,
      type: row.type,
      severity: row.severity,
      userId: row.user_id,
      ip: row.ip,
      userAgent: row.user_agent,
      description: row.description,
      metadata: JSON.parse(row.metadata),
      timestamp: row.timestamp,
      requestId: row.request_id
    }));
  }

  /**
   * Check for security patterns
   */
  private async checkSecurityPatterns(event: SecurityEvent): Promise<void> {
    // Check for brute force attacks
    if (event.type === 'authentication' && event.severity === 'high') {
      await this.checkBruteForcePattern(event);
    }

    // Check for suspicious activity
    if (event.type === 'threat') {
      await this.checkSuspiciousActivityPattern(event);
    }

    // Check for data access patterns
    if (event.type === 'data_access') {
      await this.checkDataAccessPattern(event);
    }
  }

  /**
   * Check for brute force attack pattern
   */
  private async checkBruteForcePattern(event: SecurityEvent): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    const result = await DatabaseService.query(
      `SELECT COUNT(*) as count FROM security_events 
       WHERE type = 'authentication' AND severity = 'high' 
       AND ip = $1 AND timestamp >= $2`,
      [event.ip, oneHourAgo]
    );

    const failedAttempts = parseInt(result.rows[0].count);
    
    if (failedAttempts >= 5) {
      await this.logThreatEvent(
        'brute_force',
        event.userId || 'anonymous',
        event.ip,
        event.userAgent,
        `Brute force attack detected: ${failedAttempts} failed attempts in 1 hour`,
        { failedAttempts, timeWindow: '1 hour' },
        event.requestId
      );
    }
  }

  /**
   * Check for suspicious activity pattern
   */
  private async checkSuspiciousActivityPattern(event: SecurityEvent): Promise<void> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const result = await DatabaseService.query(
      `SELECT COUNT(*) as count FROM security_events 
       WHERE type = 'threat' AND ip = $1 AND timestamp >= $2`,
      [event.ip, oneDayAgo]
    );

    const threatCount = parseInt(result.rows[0].count);
    
    if (threatCount >= 3) {
      await this.logThreatEvent(
        'suspicious_activity',
        event.userId || 'anonymous',
        event.ip,
        event.userAgent,
        `Suspicious activity detected: ${threatCount} threats in 24 hours`,
        { threatCount, timeWindow: '24 hours' },
        event.requestId
      );
    }
  }

  /**
   * Check for data access pattern
   */
  private async checkDataAccessPattern(event: SecurityEvent): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    const result = await DatabaseService.query(
      `SELECT COUNT(*) as count FROM security_events 
       WHERE type = 'data_access' AND user_id = $1 AND timestamp >= $2`,
      [event.userId, oneHourAgo]
    );

    const accessCount = parseInt(result.rows[0].count);
    
    if (accessCount >= 100) {
      await this.logThreatEvent(
        'suspicious_activity',
        event.userId || 'anonymous',
        event.ip,
        event.userAgent,
        `Excessive data access detected: ${accessCount} accesses in 1 hour`,
        { accessCount, timeWindow: '1 hour' },
        event.requestId
      );
    }
  }

  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  private setupEventHandlers(): void {
    this.on('securityEvent', (event: SecurityEvent) => {
      // Send to external monitoring systems
      this.sendToExternalMonitoring(event);
      
      // Send alerts for critical events
      if (event.severity === 'critical') {
        this.sendCriticalAlert(event);
      }
    });
  }

  private async sendToExternalMonitoring(event: SecurityEvent): Promise<void> {
    // Send to external SIEM systems
    // Implementation depends on the SIEM system being used
  }

  private async sendCriticalAlert(event: SecurityEvent): Promise<void> {
    // Send critical alerts to security team
    // Implementation depends on the alerting system being used
  }
}
```

## 🔍 Security Testing

### Security Test Suite

```typescript
// src/tests/security/security.test.ts
import { test, expect } from '@playwright/test';
import { HealthGuardianServer } from '../../server/index';
import { SecurityMonitoringService } from '../../security/monitoring';

describe('Security Tests', () => {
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

  describe('Authentication Security', () => {
    test('should prevent brute force attacks', async ({ page }) => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrong-password'
      };

      // Attempt multiple failed logins
      for (let i = 0; i < 6; i++) {
        const response = await page.request.post('/api/v1/auth/login', {
          data: loginData
        });
        
        if (i < 5) {
          expect(response.status()).toBe(401);
        } else {
          // Should be rate limited after 5 attempts
          expect(response.status()).toBe(429);
        }
      }
    });

    test('should require MFA for sensitive operations', async ({ page }) => {
      // Login first
      await page.request.post('/api/v1/auth/login', {
        data: {
          email: 'test@example.com',
          password: 'TestPassword123!'
        }
      });

      // Try to access sensitive endpoint without MFA
      const response = await page.request.get('/api/v1/user/delete-account');
      expect(response.status()).toBe(401);
      expect(await response.json()).toHaveProperty('error.code', 'MFA_REQUIRED');
    });

    test('should validate JWT tokens', async ({ page }) => {
      const response = await page.request.get('/api/v1/user/profile', {
        headers: {
          'Authorization': 'Bearer invalid-token'
        }
      });
      
      expect(response.status()).toBe(401);
      expect(await response.json()).toHaveProperty('error.code', 'AUTHENTICATION_ERROR');
    });
  });

  describe('Input Validation Security', () => {
    test('should prevent SQL injection', async ({ page }) => {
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

      const response = await page.request.post('/api/v1/auth/register', {
        data: maliciousData
      });

      expect(response.status()).toBe(400);
      expect(await response.json()).toHaveProperty('error.code', 'SECURITY_ERROR');
    });

    test('should prevent XSS attacks', async ({ page }) => {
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

      const response = await page.request.post('/api/v1/auth/register', {
        data: maliciousData
      });

      expect(response.status()).toBe(400);
      expect(await response.json()).toHaveProperty('error.code', 'SECURITY_ERROR');
    });

    test('should validate input data types', async ({ page }) => {
      const invalidData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        dateOfBirth: 'invalid-date',
        gender: 'invalid-gender',
        acceptTerms: 'not-boolean',
        acceptPrivacy: true
      };

      const response = await page.request.post('/api/v1/auth/register', {
        data: invalidData
      });

      expect(response.status()).toBe(400);
      expect(await response.json()).toHaveProperty('error.code', 'VALIDATION_ERROR');
    });
  });

  describe('Authorization Security', () => {
    test('should enforce role-based access control', async ({ page }) => {
      // Login as regular user
      await page.request.post('/api/v1/auth/login', {
        data: {
          email: 'user@example.com',
          password: 'TestPassword123!'
        }
      });

      // Try to access admin endpoint
      const response = await page.request.get('/api/v1/admin/users');
      expect(response.status()).toBe(403);
      expect(await response.json()).toHaveProperty('error.code', 'AUTHORIZATION_ERROR');
    });

    test('should prevent unauthorized data access', async ({ page }) => {
      // Login as user 1
      await page.request.post('/api/v1/auth/login', {
        data: {
          email: 'user1@example.com',
          password: 'TestPassword123!'
        }
      });

      // Try to access user 2's data
      const response = await page.request.get('/api/v1/user/profile', {
        headers: {
          'X-User-ID': 'user-2-id'
        }
      });
      
      expect(response.status()).toBe(403);
      expect(await response.json()).toHaveProperty('error.code', 'AUTHORIZATION_ERROR');
    });
  });

  describe('Data Protection Security', () => {
    test('should encrypt sensitive data', async ({ page }) => {
      // Register user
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

      await page.request.post('/api/v1/auth/register', {
        data: userData
      });

      // Check that sensitive data is encrypted in database
      const result = await DatabaseService.query(
        'SELECT email FROM users WHERE email = $1',
        [userData.email]
      );

      expect(result.rows[0].email).not.toBe(userData.email);
      expect(result.rows[0].email).toMatch(/^[a-f0-9:]+$/); // Encrypted format
    });

    test('should protect against data leakage', async ({ page }) => {
      // Login
      await page.request.post('/api/v1/auth/login', {
        data: {
          email: 'test@example.com',
          password: 'TestPassword123!'
        }
      });

      // Try to access health data
      const response = await page.request.get('/api/v1/health/metrics');
      expect(response.status()).toBe(200);

      const data = await response.json();
      
      // Verify sensitive data is not exposed
      expect(data.data.metrics).toBeDefined();
      data.data.metrics.forEach((metric: any) => {
        expect(metric).not.toHaveProperty('password');
        expect(metric).not.toHaveProperty('ssn');
        expect(metric).not.toHaveProperty('creditCard');
      });
    });
  });

  describe('Rate Limiting Security', () => {
    test('should enforce rate limits', async ({ page }) => {
      const requests = [];
      const requestCount = 150; // Exceed rate limit

      for (let i = 0; i < requestCount; i++) {
        requests.push(
          page.request.get('/api/v1/user/profile')
        );
      }

      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status() === 429);

      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });

    test('should enforce login rate limits', async ({ page }) => {
      const requests = [];
      const requestCount = 10; // Exceed login rate limit

      for (let i = 0; i < requestCount; i++) {
        requests.push(
          page.request.post('/api/v1/auth/login', {
            data: {
              email: 'test@example.com',
              password: 'wrong-password'
            }
          })
        );
      }

      const responses = await Promise.all(requests);
      const rateLimitedResponses = responses.filter(r => r.status() === 429);

      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });
});
```

## 📋 Security Checklist

### Pre-Deployment Security

- [ ] **Authentication & Authorization**
  - [ ] JWT implementation with secure secrets
  - [ ] Multi-factor authentication enabled
  - [ ] Role-based access control implemented
  - [ ] Password strength requirements enforced
  - [ ] Session management configured

- [ ] **Data Protection**
  - [ ] Encryption at rest implemented
  - [ ] Encryption in transit (TLS 1.3)
  - [ ] Sensitive data encryption
  - [ ] Key management system configured
  - [ ] Data backup encryption

- [ ] **Input Validation**
  - [ ] SQL injection prevention
  - [ ] XSS prevention
  - [ ] CSRF protection
  - [ ] Input sanitization
  - [ ] File upload validation

- [ ] **Security Monitoring**
  - [ ] Security event logging
  - [ ] Intrusion detection
  - [ ] Threat monitoring
  - [ ] Security alerts configured
  - [ ] Audit trail implementation

### Runtime Security

- [ ] **Access Control**
  - [ ] Authentication middleware active
  - [ ] Authorization checks enforced
  - [ ] Rate limiting active
  - [ ] IP whitelisting configured
  - [ ] Session timeout configured

- [ ] **Data Security**
  - [ ] Database encryption active
  - [ ] API encryption active
  - [ ] Backup encryption active
  - [ ] Key rotation scheduled
  - [ ] Data retention policies enforced

- [ ] **Network Security**
  - [ ] Firewall configured
  - [ ] DDoS protection active
  - [ ] VPN access configured
  - [ ] Network segmentation
  - [ ] SSL/TLS certificates valid

### Compliance & Auditing

- [ ] **HIPAA Compliance**
  - [ ] Administrative safeguards
  - [ ] Physical safeguards
  - [ ] Technical safeguards
  - [ ] Business associate agreements
  - [ ] Risk assessment completed

- [ ] **GDPR Compliance**
  - [ ] Data processing consent
  - [ ] Right to be forgotten
  - [ ] Data portability
  - [ ] Privacy by design
  - [ ] Data protection impact assessment

- [ ] **Security Auditing**
  - [ ] Regular security assessments
  - [ ] Penetration testing
  - [ ] Vulnerability scanning
  - [ ] Code security review
  - [ ] Third-party security audit

---

## 🎯 Security Best Practices

### 1. Authentication
- Use strong, unique passwords
- Implement multi-factor authentication
- Use secure session management
- Implement account lockout policies
- Regular password rotation

### 2. Authorization
- Principle of least privilege
- Role-based access control
- Resource-level permissions
- Regular access reviews
- Privilege escalation controls

### 3. Data Protection
- Encrypt sensitive data
- Use secure key management
- Implement data classification
- Regular security updates
- Secure data disposal

### 4. Monitoring
- Continuous security monitoring
- Real-time threat detection
- Security event correlation
- Incident response procedures
- Regular security training

---

**Remember**: Security is not a one-time implementation but an ongoing process. Regular security assessments, updates, and training are essential to maintain a secure system. For more information, see the main [README.md](README.md) file.