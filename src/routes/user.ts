import { Router, Request, Response } from 'express';
import { validateData, updateProfileSchema, paginationSchema } from '../utils/validation';
import { NotFoundError, ValidationError } from '../utils/errors';
import DatabaseService from '../services/DatabaseService';
import RedisService from '../services/RedisService';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticateToken, requireOwnershipOrAdmin } from '../middleware/auth';

const router = Router();

// Get current user profile
router.get('/profile', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Check cache first
  const cacheKey = `user_profile:${userId}`;
  const cached = await RedisService.get(cacheKey);
  
  if (cached) {
    return res.json({
      success: true,
      data: cached
    });
  }

  const result = await DatabaseService.query(
    `SELECT id, email, first_name, last_name, date_of_birth, gender, 
            height, weight, blood_type, phone_number, emergency_contact,
            preferences, is_active, email_verified, created_at, updated_at
     FROM users WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  const user = result.rows[0];
  const userProfile = {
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
    isActive: user.is_active,
    emailVerified: user.email_verified,
    createdAt: user.created_at,
    updatedAt: user.updated_at
  };

  // Cache for 5 minutes
  await RedisService.set(cacheKey, userProfile, 300);

  res.json({
    success: true,
    data: userProfile
  });
}));

// Update user profile
router.put('/profile', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const updateData = validateData(updateProfileSchema, req.body);

  // Build dynamic update query
  const fields = [];
  const values = [];
  let paramIndex = 1;

  Object.entries(updateData).forEach(([key, value]) => {
    if (value !== undefined) {
      const dbField = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${dbField} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  });

  if (fields.length === 0) {
    throw new ValidationError('No valid fields to update');
  }

  fields.push(`updated_at = NOW()`);
  values.push(userId);

  const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  
  const result = await DatabaseService.query(query, values);

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  const updatedUser = result.rows[0];

  // Clear cache
  await RedisService.del(`user_profile:${userId}`);

  res.json({
    success: true,
    data: {
      id: updatedUser.id,
      email: updatedUser.email,
      firstName: updatedUser.first_name,
      lastName: updatedUser.last_name,
      dateOfBirth: updatedUser.date_of_birth,
      gender: updatedUser.gender,
      height: updatedUser.height,
      weight: updatedUser.weight,
      bloodType: updatedUser.blood_type,
      phoneNumber: updatedUser.phone_number,
      emergencyContact: updatedUser.emergency_contact,
      preferences: updatedUser.preferences,
      updatedAt: updatedUser.updated_at
    }
  });
}));

// Get user by ID (admin or own profile)
router.get('/:userId', authenticateToken, requireOwnershipOrAdmin, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.params.userId;

  const result = await DatabaseService.query(
    `SELECT id, email, first_name, last_name, date_of_birth, gender, 
            height, weight, blood_type, phone_number, emergency_contact,
            preferences, is_active, email_verified, created_at, updated_at
     FROM users WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  const user = result.rows[0];

  res.json({
    success: true,
    data: {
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
      isActive: user.is_active,
      emailVerified: user.email_verified,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    }
  });
}));

// Delete user account
router.delete('/account', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Soft delete - mark as inactive
  await DatabaseService.query(
    'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1',
    [userId]
  );

  // Remove from active users
  await RedisService.removeActiveUser(userId);

  // Clear all user cache
  const patterns = [
    `user_profile:${userId}`,
    `user_session:${userId}`,
    `health_metrics:${userId}`,
    `risk_assessment:${userId}`,
    `notifications:${userId}:*`,
    `unread_count:${userId}`
  ];

  for (const pattern of patterns) {
    const keys = await RedisService.keys(pattern);
    for (const key of keys) {
      await RedisService.del(key);
    }
  }

  res.json({
    success: true,
    message: 'Account deleted successfully'
  });
}));

// Get user statistics
router.get('/stats/overview', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Get various statistics
  const [
    metricsCount,
    devicesCount,
    notificationsCount,
    riskAssessmentsCount
  ] = await Promise.all([
    DatabaseService.query('SELECT COUNT(*) FROM health_metrics WHERE user_id = $1', [userId]),
    DatabaseService.query('SELECT COUNT(*) FROM devices WHERE user_id = $1', [userId]),
    DatabaseService.query('SELECT COUNT(*) FROM notifications WHERE user_id = $1', [userId]),
    DatabaseService.query('SELECT COUNT(*) FROM risk_assessments WHERE user_id = $1', [userId])
  ]);

  // Get recent activity
  const recentMetrics = await DatabaseService.query(
    `SELECT metric_type, value, unit, timestamp 
     FROM health_metrics 
     WHERE user_id = $1 
     ORDER BY timestamp DESC 
     LIMIT 5`,
    [userId]
  );

  const recentNotifications = await DatabaseService.query(
    `SELECT type, priority, title, created_at 
     FROM notifications 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT 5`,
    [userId]
  );

  res.json({
    success: true,
    data: {
      overview: {
        totalMetrics: parseInt(metricsCount.rows[0].count),
        totalDevices: parseInt(devicesCount.rows[0].count),
        totalNotifications: parseInt(notificationsCount.rows[0].count),
        totalRiskAssessments: parseInt(riskAssessmentsCount.rows[0].count)
      },
      recentActivity: {
        metrics: recentMetrics.rows.map(m => ({
          metricType: m.metric_type,
          value: m.value,
          unit: m.unit,
          timestamp: m.timestamp
        })),
        notifications: recentNotifications.rows.map(n => ({
          type: n.type,
          priority: n.priority,
          title: n.title,
          createdAt: n.created_at
        }))
      }
    }
  });
}));

// Update user preferences
router.put('/preferences', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const preferences = req.body;

  if (!preferences || typeof preferences !== 'object') {
    throw new ValidationError('Preferences must be a valid object');
  }

  await DatabaseService.query(
    'UPDATE users SET preferences = $1, updated_at = NOW() WHERE id = $2',
    [JSON.stringify(preferences), userId]
  );

  // Clear cache
  await RedisService.del(`user_profile:${userId}`);

  res.json({
    success: true,
    data: preferences
  });
}));

// Get user activity log
router.get('/activity/log', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, startDate, endDate } = validateData(paginationSchema, req.query);

  const offset = (page - 1) * limit;
  let whereClause = 'WHERE user_id = $1';
  const params: any[] = [userId];
  let paramIndex = 2;

  if (startDate) {
    whereClause += ` AND created_at >= $${paramIndex}`;
    params.push(startDate);
    paramIndex++;
  }

  if (endDate) {
    whereClause += ` AND created_at <= $${paramIndex}`;
    params.push(endDate);
    paramIndex++;
  }

  const result = await DatabaseService.query(
    `SELECT 'metric' as type, metric_type as subtype, timestamp, metadata
     FROM health_metrics 
     ${whereClause}
     UNION ALL
     SELECT 'notification' as type, type as subtype, created_at as timestamp, data as metadata
     FROM notifications 
     ${whereClause}
     ORDER BY timestamp DESC 
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    data: result.rows,
    meta: {
      page,
      limit,
      total: result.rowCount || 0
    }
  });
}));

export default router;
