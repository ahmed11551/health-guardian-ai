import { Router, Request, Response } from 'express';
import { AuthMiddleware } from '../middleware/auth';
import { AppError } from '../utils/errors';
import DatabaseService from '../services/DatabaseService';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const authMiddleware = AuthMiddleware.getInstance();

/**
 * @route GET /api/health/summary
 * @desc Get health summary for dashboard
 * @access Private
 */
router.get('/summary', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Get overall health score
  const healthScoreResult = await DatabaseService.query(
    'SELECT calculate_health_score($1) as overall_score',
    [userId]
  );

  // Get category scores (simplified calculation)
  const categoryScoresResult = await DatabaseService.query(
    `SELECT 
      AVG(CASE WHEN metric_type = 'heart_rate' THEN 
        CASE 
          WHEN value BETWEEN 60 AND 100 THEN 100
          WHEN value BETWEEN 50 AND 60 OR value BETWEEN 100 AND 110 THEN 80
          WHEN value BETWEEN 40 AND 50 OR value BETWEEN 110 AND 120 THEN 60
          ELSE 40
        END
      END) as cardiovascular,
      AVG(CASE WHEN metric_type = 'steps' THEN 
        CASE 
          WHEN value >= 10000 THEN 100
          WHEN value >= 8000 THEN 80
          WHEN value >= 6000 THEN 60
          ELSE 40
        END
      END) as activity,
      AVG(CASE WHEN metric_type = 'sleep_duration' THEN 
        CASE 
          WHEN value BETWEEN 7 AND 9 THEN 100
          WHEN value BETWEEN 6 AND 7 OR value BETWEEN 9 AND 10 THEN 80
          WHEN value BETWEEN 5 AND 6 OR value BETWEEN 10 AND 11 THEN 60
          ELSE 40
        END
      END) as sleep,
      75 as nutrition
    FROM health_metrics 
    WHERE user_id = $1 
      AND timestamp >= CURRENT_DATE - INTERVAL '30 days'`,
    [userId]
  );

  // Get trends (simplified)
  const trendsResult = await DatabaseService.query(
    `SELECT 
      metric_type,
      AVG(value) as avg_value,
      LAG(AVG(value)) OVER (ORDER BY DATE(timestamp)) as prev_avg
    FROM health_metrics 
    WHERE user_id = $1 
      AND timestamp >= CURRENT_DATE - INTERVAL '14 days'
    GROUP BY metric_type, DATE(timestamp)
    ORDER BY metric_type, DATE(timestamp) DESC`,
    [userId]
  );

  // Calculate trends
  const trends: any = {};
  const trendData = trendsResult.rows.reduce((acc: any, row: any) => {
    if (!acc[row.metric_type]) {
      acc[row.metric_type] = { current: row.avg_value, previous: row.prev_avg };
    }
    return acc;
  }, {});

  Object.entries(trendData).forEach(([metric, data]: [string, any]) => {
    if (data.previous) {
      const change = ((data.current - data.previous) / data.previous) * 100;
      if (change > 5) trends[metric] = 'up';
      else if (change < -5) trends[metric] = 'down';
      else trends[metric] = 'stable';
    } else {
      trends[metric] = 'stable';
    }
  });

  // Get recent alerts
  const alertsResult = await DatabaseService.query(
    `SELECT 
      id,
      type,
      priority,
      title,
      message,
      created_at
    FROM notifications 
    WHERE user_id = $1 
      AND created_at >= CURRENT_DATE - INTERVAL '7 days'
    ORDER BY created_at DESC
    LIMIT 5`,
    [userId]
  );

  const alerts = alertsResult.rows.map(alert => ({
    id: alert.id,
    type: alert.priority === 'critical' ? 'warning' : 'info',
    message: alert.message,
    timestamp: alert.created_at
  }));

  res.json({
    success: true,
    message: 'Health summary retrieved successfully',
    data: {
      overallScore: Math.round(healthScoreResult.rows[0]?.overall_score || 0),
      categoryScores: {
        cardiovascular: Math.round(categoryScoresResult.rows[0]?.cardiovascular || 0),
        activity: Math.round(categoryScoresResult.rows[0]?.activity || 0),
        sleep: Math.round(categoryScoresResult.rows[0]?.sleep || 0),
        nutrition: Math.round(categoryScoresResult.rows[0]?.nutrition || 0)
      },
      trends,
      alerts
    }
  });
}));

/**
 * @route GET /api/health/metrics
 * @desc Get health metrics
 * @access Private
 */
router.get('/metrics', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { limit = 50, offset = 0, metricType, startDate, endDate } = req.query;

  let query = `
    SELECT 
      hm.*,
      d.name as device_name,
      d.type as device_type
    FROM health_metrics hm
    LEFT JOIN devices d ON hm.device_id = d.id
    WHERE hm.user_id = $1
  `;
  
  const params: any[] = [userId];
  let paramIndex = 2;

  if (metricType) {
    query += ` AND hm.metric_type = $${paramIndex}`;
    params.push(metricType);
    paramIndex++;
  }

  if (startDate) {
    query += ` AND hm.timestamp >= $${paramIndex}`;
    params.push(new Date(startDate as string));
    paramIndex++;
  }

  if (endDate) {
    query += ` AND hm.timestamp <= $${paramIndex}`;
    params.push(new Date(endDate as string));
    paramIndex++;
  }

  query += ` ORDER BY hm.timestamp DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(parseInt(limit as string), parseInt(offset as string));

  const metricsResult = await DatabaseService.query(query, params);

  res.json({
    success: true,
    message: 'Health metrics retrieved successfully',
    data: {
      metrics: metricsResult.rows.map(metric => ({
        id: metric.id,
        metricType: metric.metric_type,
        value: metric.value,
        unit: metric.unit,
        timestamp: metric.timestamp,
        source: metric.source,
        metadata: metric.metadata,
        quality: metric.quality,
        deviceName: metric.device_name,
        deviceType: metric.device_type,
        createdAt: metric.created_at
      })),
      pagination: {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        total: metricsResult.rows.length
      }
    }
  });
}));

/**
 * @route GET /api/health/trends
 * @desc Get health trends
 * @access Private
 */
router.get('/trends', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { metricType, days = 30 } = req.query;

  if (!metricType) {
    throw new AppError('Metric type is required', 400);
  }

  const trendsResult = await DatabaseService.query(
    `SELECT 
      DATE(timestamp) as date,
      AVG(value) as avg_value,
      MIN(value) as min_value,
      MAX(value) as max_value,
      COUNT(*) as count
    FROM health_metrics
    WHERE user_id = $1 
      AND metric_type = $2
      AND timestamp >= CURRENT_DATE - INTERVAL '${days} days'
    GROUP BY DATE(timestamp)
    ORDER BY date`,
    [userId, metricType]
  );

  res.json({
    success: true,
    message: 'Health trends retrieved successfully',
    data: {
      trends: trendsResult.rows.map(trend => ({
        date: trend.date,
        avgValue: trend.avg_value,
        minValue: trend.min_value,
        maxValue: trend.max_value,
        count: trend.count
      }))
    }
  });
}));

/**
 * @route GET /api/health/insights
 * @desc Get AI health insights
 * @access Private
 */
router.get('/insights', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  // Get recent health insights
  const insightsResult = await DatabaseService.query(
    `SELECT 
      hi.*,
      u.first_name,
      u.last_name
    FROM health_insights hi
    JOIN users u ON hi.user_id = u.id
    WHERE hi.user_id = $1
    ORDER BY hi.created_at DESC
    LIMIT 10`,
    [userId]
  );

  res.json({
    success: true,
    message: 'Health insights retrieved successfully',
    data: {
      insights: insightsResult.rows.map(insight => ({
        id: insight.id,
        title: insight.title,
        description: insight.description,
        insightType: insight.insight_type,
        confidence: insight.confidence,
        recommendations: insight.recommendations,
        createdAt: insight.created_at
      }))
    }
  });
}));

/**
 * @route POST /api/health/metrics
 * @desc Add manual health metric
 * @access Private
 */
router.post('/metrics', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const {
    metricType,
    value,
    unit,
    timestamp,
    metadata
  } = req.body;

  // Validate required fields
  if (!metricType || value === undefined || !unit) {
    throw new AppError('Metric type, value, and unit are required', 400);
  }

  const metricResult = await DatabaseService.query(
    `INSERT INTO health_metrics 
     (user_id, metric_type, value, unit, timestamp, source, metadata, quality)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      userId,
      metricType,
      value,
      unit,
      timestamp ? new Date(timestamp) : new Date(),
      'manual_entry',
      JSON.stringify(metadata || {}),
      'high'
    ]
  );

  const metric = metricResult.rows[0];

  res.status(201).json({
    success: true,
    message: 'Health metric added successfully',
    data: {
      metric: {
        id: metric.id,
        metricType: metric.metric_type,
        value: metric.value,
        unit: metric.unit,
        timestamp: metric.timestamp,
        source: metric.source,
        metadata: metric.metadata,
        quality: metric.quality,
        createdAt: metric.created_at
      }
    }
  });
}));

/**
 * @route GET /api/health/recommendations
 * @desc Get health recommendations
 * @access Private
 */
router.get('/recommendations', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const recommendationsResult = await DatabaseService.query(
    `SELECT 
      r.*,
      u.first_name,
      u.last_name
    FROM recommendations r
    JOIN users u ON r.user_id = u.id
    WHERE r.user_id = $1
    ORDER BY r.priority DESC, r.created_at DESC`,
    [userId]
  );

  res.json({
    success: true,
    message: 'Health recommendations retrieved successfully',
    data: {
      recommendations: recommendationsResult.rows.map(rec => ({
        id: rec.id,
        type: rec.type,
        description: rec.description,
        priority: rec.priority,
        status: rec.status,
        startDate: rec.start_date,
        endDate: rec.end_date,
        createdAt: rec.created_at,
        updatedAt: rec.updated_at
      }))
    }
  });
}));

export default router;