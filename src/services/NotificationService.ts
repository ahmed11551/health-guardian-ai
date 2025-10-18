import { Pool } from 'pg';
import { DatabaseService } from './DatabaseService';
import { AppError } from '../utils/errors';
import AIModelService from './AIModelService';

export interface Notification {
  id: string;
  userId: string;
  type: 'alert' | 'recommendation' | 'reminder' | 'insight' | 'system';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  category: string;
  metadata: any;
  isRead: boolean;
  isActionable: boolean;
  actionUrl?: string;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationTemplate {
  id: string;
  type: string;
  priority: string;
  title: string;
  message: string;
  category: string;
  conditions: any;
  isActive: boolean;
}

export interface NotificationSettings {
  userId: string;
  emailEnabled: boolean;
  pushEnabled: boolean;
  smsEnabled: boolean;
  categories: {
    alerts: boolean;
    recommendations: boolean;
    reminders: boolean;
    insights: boolean;
    system: boolean;
  };
  frequency: 'immediate' | 'daily' | 'weekly';
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
}

export class NotificationService {
  private static instance: NotificationService;
  private databaseService: DatabaseService;
  private aiModelService: AIModelService;

  private constructor() {
    this.databaseService = DatabaseService.getInstance();
    this.aiModelService = AIModelService.getInstance();
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Create a new notification
   */
  async createNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'updatedAt'>): Promise<Notification> {
    try {
      const result = await this.databaseService.query(
        `INSERT INTO notifications 
         (user_id, type, priority, title, message, category, metadata, is_read, is_actionable, action_url, expires_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
         RETURNING *`,
        [
          notification.userId,
          notification.type,
          notification.priority,
          notification.title,
          notification.message,
          notification.category,
          JSON.stringify(notification.metadata || {}),
          notification.isRead,
          notification.isActionable,
          notification.actionUrl,
          notification.expiresAt
        ]
      );

      const createdNotification = result.rows[0];
      
      // Send notification through appropriate channels
      await this.sendNotification(createdNotification);

      return {
        id: createdNotification.id,
        userId: createdNotification.user_id,
        type: createdNotification.type,
        priority: createdNotification.priority,
        title: createdNotification.title,
        message: createdNotification.message,
        category: createdNotification.category,
        metadata: JSON.parse(createdNotification.metadata || '{}'),
        isRead: createdNotification.is_read,
        isActionable: createdNotification.is_actionable,
        actionUrl: createdNotification.action_url,
        expiresAt: createdNotification.expires_at,
        createdAt: createdNotification.created_at,
        updatedAt: createdNotification.updated_at
      };
    } catch (error) {
      console.error('Error creating notification:', error);
      throw new AppError('Failed to create notification', 500);
    }
  }

  /**
   * Get notifications for a user
   */
  async getUserNotifications(userId: string, options: {
    limit?: number;
    offset?: number;
    type?: string;
    priority?: string;
    isRead?: boolean;
    includeExpired?: boolean;
  } = {}): Promise<{ notifications: Notification[]; total: number }> {
    try {
      const { limit = 50, offset = 0, type, priority, isRead, includeExpired = false } = options;

      let query = `
        SELECT 
          n.*,
          COUNT(*) OVER() as total_count
        FROM notifications n
        WHERE n.user_id = $1
      `;
      
      const params: any[] = [userId];
      let paramIndex = 2;

      if (!includeExpired) {
        query += ` AND (n.expires_at IS NULL OR n.expires_at > NOW())`;
      }

      if (type) {
        query += ` AND n.type = $${paramIndex}`;
        params.push(type);
        paramIndex++;
      }

      if (priority) {
        query += ` AND n.priority = $${paramIndex}`;
        params.push(priority);
        paramIndex++;
      }

      if (isRead !== undefined) {
        query += ` AND n.is_read = $${paramIndex}`;
        params.push(isRead);
        paramIndex++;
      }

      query += ` ORDER BY n.priority DESC, n.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await this.databaseService.query(query, params);

      const notifications = result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        type: row.type,
        priority: row.priority,
        title: row.title,
        message: row.message,
        category: row.category,
        metadata: JSON.parse(row.metadata || '{}'),
        isRead: row.is_read,
        isActionable: row.is_actionable,
        actionUrl: row.action_url,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));

      return {
        notifications,
        total: result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0
      };
    } catch (error) {
      console.error('Error getting user notifications:', error);
      throw new AppError('Failed to get notifications', 500);
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      await this.databaseService.query(
        'UPDATE notifications SET is_read = true, updated_at = NOW() WHERE id = $1 AND user_id = $2',
        [notificationId, userId]
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw new AppError('Failed to mark notification as read', 500);
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      await this.databaseService.query(
        'UPDATE notifications SET is_read = true, updated_at = NOW() WHERE user_id = $1 AND is_read = false',
        [userId]
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw new AppError('Failed to mark all notifications as read', 500);
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    try {
      await this.databaseService.query(
        'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
        [notificationId, userId]
      );
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw new AppError('Failed to delete notification', 500);
    }
  }

  /**
   * Generate AI-based health alerts
   */
  async generateHealthAlerts(userId: string): Promise<void> {
    try {
      const analysis = await this.aiModelService.getComprehensiveAnalysis(userId);
      
      // Generate alerts based on predictions
      for (const prediction of analysis.predictions) {
        if (prediction.riskLevel === 'critical' || prediction.riskLevel === 'high') {
          await this.createNotification({
            userId,
            type: 'alert',
            priority: prediction.riskLevel === 'critical' ? 'critical' : 'high',
            title: `${prediction.riskType} Risk Alert`,
            message: `High risk detected for ${prediction.riskType}. Probability: ${Math.round(prediction.probability * 100)}%. Timeframe: ${prediction.timeframe}.`,
            category: 'health_risk',
            metadata: { prediction },
            isRead: false,
            isActionable: true,
            actionUrl: '/dashboard/health-insights'
          });
        }
      }

      // Generate alerts based on concerning trends
      for (const trend of analysis.trends) {
        if (trend.confidence > 0.7 && this.isConcerningTrend(trend)) {
          await this.createNotification({
            userId,
            type: 'alert',
            priority: 'medium',
            title: `Concerning ${this.formatMetricName(trend.metricType)} Trend`,
            message: `${this.formatMetricName(trend.metricType)} is ${trend.trend} by ${trend.changeRate.toFixed(1)}% over the past ${trend.period}.`,
            category: 'trend_alert',
            metadata: { trend },
            isRead: false,
            isActionable: true,
            actionUrl: '/dashboard/metrics'
          });
        }
      }

      // Generate recommendation notifications
      for (const insight of analysis.insights) {
        if (insight.insightType === 'recommendation' && insight.confidence > 0.6) {
          await this.createNotification({
            userId,
            type: 'recommendation',
            priority: 'medium',
            title: insight.title,
            message: insight.description,
            category: 'health_recommendation',
            metadata: { insight },
            isRead: false,
            isActionable: true,
            actionUrl: '/dashboard/recommendations'
          });
        }
      }
    } catch (error) {
      console.error('Error generating health alerts:', error);
      throw new AppError('Failed to generate health alerts', 500);
    }
  }

  /**
   * Create reminder notifications
   */
  async createReminder(userId: string, reminder: {
    title: string;
    message: string;
    scheduledAt: Date;
    category: string;
    metadata?: any;
  }): Promise<void> {
    try {
      await this.createNotification({
        userId,
        type: 'reminder',
        priority: 'low',
        title: reminder.title,
        message: reminder.message,
        category: reminder.category,
        metadata: reminder.metadata || {},
        isRead: false,
        isActionable: false,
        expiresAt: new Date(reminder.scheduledAt.getTime() + 24 * 60 * 60 * 1000) // Expire after 24 hours
      });
    } catch (error) {
      console.error('Error creating reminder:', error);
      throw new AppError('Failed to create reminder', 500);
    }
  }

  /**
   * Get notification settings for a user
   */
  async getNotificationSettings(userId: string): Promise<NotificationSettings> {
    try {
      const result = await this.databaseService.query(
        'SELECT * FROM notification_settings WHERE user_id = $1',
        [userId]
      );

      if (result.rows.length === 0) {
        // Return default settings
        return {
          userId,
          emailEnabled: true,
          pushEnabled: true,
          smsEnabled: false,
          categories: {
            alerts: true,
            recommendations: true,
            reminders: true,
            insights: true,
            system: true
          },
          frequency: 'immediate',
          quietHours: {
            enabled: false,
            start: '22:00',
            end: '08:00'
          }
        };
      }

      const settings = result.rows[0];
      return {
        userId: settings.user_id,
        emailEnabled: settings.email_enabled,
        pushEnabled: settings.push_enabled,
        smsEnabled: settings.sms_enabled,
        categories: JSON.parse(settings.categories || '{}'),
        frequency: settings.frequency,
        quietHours: JSON.parse(settings.quiet_hours || '{}')
      };
    } catch (error) {
      console.error('Error getting notification settings:', error);
      throw new AppError('Failed to get notification settings', 500);
    }
  }

  /**
   * Update notification settings
   */
  async updateNotificationSettings(userId: string, settings: Partial<NotificationSettings>): Promise<void> {
    try {
      await this.databaseService.query(
        `INSERT INTO notification_settings 
         (user_id, email_enabled, push_enabled, sms_enabled, categories, frequency, quiet_hours, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           email_enabled = EXCLUDED.email_enabled,
           push_enabled = EXCLUDED.push_enabled,
           sms_enabled = EXCLUDED.sms_enabled,
           categories = EXCLUDED.categories,
           frequency = EXCLUDED.frequency,
           quiet_hours = EXCLUDED.quiet_hours,
           updated_at = NOW()`,
        [
          userId,
          settings.emailEnabled,
          settings.pushEnabled,
          settings.smsEnabled,
          JSON.stringify(settings.categories || {}),
          settings.frequency,
          JSON.stringify(settings.quietHours || {})
        ]
      );
    } catch (error) {
      console.error('Error updating notification settings:', error);
      throw new AppError('Failed to update notification settings', 500);
    }
  }

  /**
   * Send notification through appropriate channels
   */
  private async sendNotification(notification: any): Promise<void> {
    try {
      const settings = await this.getNotificationSettings(notification.user_id);
      
      // Check if notification should be sent based on settings
      if (!this.shouldSendNotification(notification, settings)) {
        return;
      }

      // Send email notification
      if (settings.emailEnabled && settings.categories[notification.type]) {
        await this.sendEmailNotification(notification);
      }

      // Send push notification
      if (settings.pushEnabled && settings.categories[notification.type]) {
        await this.sendPushNotification(notification);
      }

      // Send SMS notification (for critical alerts only)
      if (settings.smsEnabled && notification.priority === 'critical') {
        await this.sendSMSNotification(notification);
      }
    } catch (error) {
      console.error('Error sending notification:', error);
      // Don't throw error to avoid breaking the main flow
    }
  }

  /**
   * Check if notification should be sent based on settings
   */
  private shouldSendNotification(notification: any, settings: NotificationSettings): boolean {
    // Check category settings
    if (!settings.categories[notification.type]) {
      return false;
    }

    // Check quiet hours
    if (settings.quietHours.enabled) {
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();
      const startTime = this.parseTime(settings.quietHours.start);
      const endTime = this.parseTime(settings.quietHours.end);

      if (startTime <= endTime) {
        if (currentTime >= startTime && currentTime <= endTime) {
          return notification.priority === 'critical';
        }
      } else {
        if (currentTime >= startTime || currentTime <= endTime) {
          return notification.priority === 'critical';
        }
      }
    }

    return true;
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(notification: any): Promise<void> {
    // TODO: Implement email sending using nodemailer or similar service
    console.log(`Email notification sent: ${notification.title}`);
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(notification: any): Promise<void> {
    // TODO: Implement push notification using FCM or similar service
    console.log(`Push notification sent: ${notification.title}`);
  }

  /**
   * Send SMS notification
   */
  private async sendSMSNotification(notification: any): Promise<void> {
    // TODO: Implement SMS sending using Twilio or similar service
    console.log(`SMS notification sent: ${notification.title}`);
  }

  /**
   * Parse time string to minutes
   */
  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Check if trend is concerning
   */
  private isConcerningTrend(trend: any): boolean {
    const concerningMetrics = ['heart_rate', 'blood_pressure_systolic', 'weight'];
    const concerningTrends = ['increasing'];
    
    return concerningMetrics.includes(trend.metricType) && 
           concerningTrends.includes(trend.trend) && 
           trend.changeRate > 10;
  }

  /**
   * Format metric name for display
   */
  private formatMetricName(metricType: string): string {
    return metricType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  /**
   * Clean up expired notifications
   */
  async cleanupExpiredNotifications(): Promise<void> {
    try {
      await this.databaseService.query(
        'DELETE FROM notifications WHERE expires_at IS NOT NULL AND expires_at < NOW()'
      );
    } catch (error) {
      console.error('Error cleaning up expired notifications:', error);
    }
  }

  /**
   * Get notification statistics for a user
   */
  async getNotificationStats(userId: string): Promise<{
    total: number;
    unread: number;
    byType: Record<string, number>;
    byPriority: Record<string, number>;
  }> {
    try {
      const statsResult = await this.databaseService.query(
        `SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN is_read = false THEN 1 END) as unread,
          type,
          priority
        FROM notifications 
        WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > NOW())
        GROUP BY type, priority`,
        [userId]
      );

      const stats = {
        total: 0,
        unread: 0,
        byType: {} as Record<string, number>,
        byPriority: {} as Record<string, number>
      };

      statsResult.rows.forEach(row => {
        stats.total += parseInt(row.total);
        stats.unread += parseInt(row.unread);
        
        if (!stats.byType[row.type]) stats.byType[row.type] = 0;
        stats.byType[row.type] += parseInt(row.total);
        
        if (!stats.byPriority[row.priority]) stats.byPriority[row.priority] = 0;
        stats.byPriority[row.priority] += parseInt(row.total);
      });

      return stats;
    } catch (error) {
      console.error('Error getting notification stats:', error);
      throw new AppError('Failed to get notification stats', 500);
    }
  }
}

export default NotificationService.getInstance();