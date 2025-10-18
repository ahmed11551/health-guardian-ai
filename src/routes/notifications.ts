import { Router, Request, Response } from 'express';
import { AuthMiddleware } from '../middleware/auth';
import { AppError } from '../utils/errors';
import NotificationService from '../services/NotificationService';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const authMiddleware = AuthMiddleware.getInstance();
const notificationService = NotificationService.getInstance();

/**
 * @route GET /api/notifications
 * @desc Get user notifications
 * @access Private
 */
router.get('/', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { 
    limit = 50, 
    offset = 0, 
    type, 
    priority, 
    isRead,
    includeExpired = false 
  } = req.query;

  const result = await notificationService.getUserNotifications(userId, {
    limit: parseInt(limit as string),
    offset: parseInt(offset as string),
    type: type as string,
    priority: priority as string,
    isRead: isRead === 'true' ? true : isRead === 'false' ? false : undefined,
    includeExpired: includeExpired === 'true'
  });

  res.json({
    success: true,
    message: 'Notifications retrieved successfully',
    data: {
      notifications: result.notifications.map(notification => ({
        id: notification.id,
        type: notification.type,
        priority: notification.priority,
        title: notification.title,
        message: notification.message,
        category: notification.category,
        metadata: notification.metadata,
        isRead: notification.isRead,
        isActionable: notification.isActionable,
        actionUrl: notification.actionUrl,
        expiresAt: notification.expiresAt,
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt
      })),
      pagination: {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        total: result.total
      }
    }
  });
}));

/**
 * @route GET /api/notifications/stats
 * @desc Get notification statistics
 * @access Private
 */
router.get('/stats', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const stats = await notificationService.getNotificationStats(userId);

  res.json({
    success: true,
    message: 'Notification statistics retrieved successfully',
    data: stats
  });
}));

/**
 * @route GET /api/notifications/unread
 * @desc Get unread notifications count
 * @access Private
 */
router.get('/unread', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const result = await notificationService.getUserNotifications(userId, {
    limit: 1,
    offset: 0,
    isRead: false
  });

  res.json({
    success: true,
    message: 'Unread count retrieved successfully',
    data: {
      unreadCount: result.total
    }
  });
}));

/**
 * @route PUT /api/notifications/:id/read
 * @desc Mark notification as read
 * @access Private
 */
router.put('/:id/read', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  await notificationService.markAsRead(id, userId);

  res.json({
    success: true,
    message: 'Notification marked as read'
  });
}));

/**
 * @route PUT /api/notifications/read-all
 * @desc Mark all notifications as read
 * @access Private
 */
router.put('/read-all', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  await notificationService.markAllAsRead(userId);

  res.json({
    success: true,
    message: 'All notifications marked as read'
  });
}));

/**
 * @route DELETE /api/notifications/:id
 * @desc Delete notification
 * @access Private
 */
router.delete('/:id', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  await notificationService.deleteNotification(id, userId);

  res.json({
    success: true,
    message: 'Notification deleted successfully'
  });
}));

/**
 * @route POST /api/notifications/generate-alerts
 * @desc Generate AI-based health alerts
 * @access Private
 */
router.post('/generate-alerts', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  await notificationService.generateHealthAlerts(userId);

  res.json({
    success: true,
    message: 'Health alerts generated successfully'
  });
}));

/**
 * @route POST /api/notifications/reminder
 * @desc Create a reminder notification
 * @access Private
 */
router.post('/reminder', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { title, message, scheduledAt, category, metadata } = req.body;

  if (!title || !message || !scheduledAt || !category) {
    throw new AppError('Title, message, scheduledAt, and category are required', 400);
  }

  await notificationService.createReminder(userId, {
    title,
    message,
    scheduledAt: new Date(scheduledAt),
    category,
    metadata
  });

  res.json({
    success: true,
    message: 'Reminder created successfully'
  });
}));

/**
 * @route GET /api/notifications/settings
 * @desc Get notification settings
 * @access Private
 */
router.get('/settings', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const settings = await notificationService.getNotificationSettings(userId);

  res.json({
    success: true,
    message: 'Notification settings retrieved successfully',
    data: settings
  });
}));

/**
 * @route PUT /api/notifications/settings
 * @desc Update notification settings
 * @access Private
 */
router.put('/settings', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const settings = req.body;

  await notificationService.updateNotificationSettings(userId, settings);

  res.json({
    success: true,
    message: 'Notification settings updated successfully'
  });
}));

/**
 * @route POST /api/notifications/test
 * @desc Send test notification
 * @access Private
 */
router.post('/test', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { type = 'system', priority = 'low', title, message } = req.body;

  if (!title || !message) {
    throw new AppError('Title and message are required', 400);
  }

  const notification = await notificationService.createNotification({
    userId,
    type,
    priority,
    title,
    message,
    category: 'test',
    metadata: { test: true },
    isRead: false,
    isActionable: false
  });

  res.json({
    success: true,
    message: 'Test notification sent successfully',
    data: {
      notification: {
        id: notification.id,
        type: notification.type,
        priority: notification.priority,
        title: notification.title,
        message: notification.message,
        createdAt: notification.createdAt
      }
    }
  });
}));

/**
 * @route GET /api/notifications/templates
 * @desc Get notification templates
 * @access Public (for admin)
 */
router.get('/templates', authMiddleware.authenticate, authMiddleware.requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement notification templates
  const templates = [
    {
      id: 'health_risk_alert',
      type: 'alert',
      priority: 'high',
      title: 'Health Risk Detected',
      message: 'A potential health risk has been identified based on your recent health data.',
      category: 'health_risk',
      conditions: {
        riskLevel: ['high', 'critical'],
        probability: { min: 0.6 }
      },
      isActive: true
    },
    {
      id: 'trend_alert',
      type: 'alert',
      priority: 'medium',
      title: 'Concerning Health Trend',
      message: 'A concerning trend has been detected in your health metrics.',
      category: 'trend_alert',
      conditions: {
        confidence: { min: 0.7 },
        changeRate: { min: 10 }
      },
      isActive: true
    },
    {
      id: 'recommendation',
      type: 'recommendation',
      priority: 'medium',
      title: 'Health Recommendation',
      message: 'Based on your health data, we recommend the following actions.',
      category: 'health_recommendation',
      conditions: {
        confidence: { min: 0.6 }
      },
      isActive: true
    },
    {
      id: 'reminder_checkup',
      type: 'reminder',
      priority: 'low',
      title: 'Health Checkup Reminder',
      message: 'It\'s time to schedule your regular health checkup.',
      category: 'health_reminder',
      conditions: {
        lastCheckup: { days: 365 }
      },
      isActive: true
    }
  ];

  res.json({
    success: true,
    message: 'Notification templates retrieved successfully',
    data: { templates }
  });
}));

/**
 * @route POST /api/notifications/bulk
 * @desc Create multiple notifications
 * @access Private (for admin)
 */
router.post('/bulk', authMiddleware.authenticate, authMiddleware.requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { notifications } = req.body;

  if (!Array.isArray(notifications)) {
    throw new AppError('Notifications must be an array', 400);
  }

  const createdNotifications = [];

  for (const notificationData of notifications) {
    const notification = await notificationService.createNotification({
      userId: notificationData.userId,
      type: notificationData.type,
      priority: notificationData.priority,
      title: notificationData.title,
      message: notificationData.message,
      category: notificationData.category,
      metadata: notificationData.metadata || {},
      isRead: false,
      isActionable: notificationData.isActionable || false,
      actionUrl: notificationData.actionUrl,
      expiresAt: notificationData.expiresAt ? new Date(notificationData.expiresAt) : undefined
    });

    createdNotifications.push({
      id: notification.id,
      userId: notification.userId,
      type: notification.type,
      priority: notification.priority,
      title: notification.title,
      message: notification.message,
      createdAt: notification.createdAt
    });
  }

  res.json({
    success: true,
    message: 'Bulk notifications created successfully',
    data: {
      notifications: createdNotifications,
      count: createdNotifications.length
    }
  });
}));

/**
 * @route DELETE /api/notifications/cleanup
 * @desc Clean up expired notifications
 * @access Private (for admin)
 */
router.delete('/cleanup', authMiddleware.authenticate, authMiddleware.requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  await notificationService.cleanupExpiredNotifications();

  res.json({
    success: true,
    message: 'Expired notifications cleaned up successfully'
  });
}));

export default router;
