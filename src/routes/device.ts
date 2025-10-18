import { Router, Request, Response } from 'express';
import { validateData, deviceSchema, paginationSchema } from '../utils/validation';
import { NotFoundError, ValidationError } from '../utils/errors';
import DatabaseService from '../services/DatabaseService';
import RedisService from '../services/RedisService';
import NotificationService from '../services/NotificationService';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticateToken, requireOwnershipOrAdmin } from '../middleware/auth';

const router = Router();

// Get user's devices
router.get('/', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20 } = validateData(paginationSchema, req.query);

  const offset = (page - 1) * limit;

  const result = await DatabaseService.query(
    `SELECT * FROM devices 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const countResult = await DatabaseService.query(
    'SELECT COUNT(*) FROM devices WHERE user_id = $1',
    [userId]
  );

  const total = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: result.rows.map(device => ({
      id: device.id,
      userId: device.user_id,
      name: device.name,
      type: device.type,
      manufacturer: device.manufacturer,
      model: device.model,
      serialNumber: device.serial_number,
      firmwareVersion: device.firmware_version,
      isConnected: device.is_connected,
      lastSyncAt: device.last_sync_at,
      batteryLevel: device.battery_level,
      settings: device.settings,
      createdAt: device.created_at,
      updatedAt: device.updated_at
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
}));

// Add new device
router.post('/', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceData = validateData(deviceSchema, req.body);

  const result = await DatabaseService.query(
    `INSERT INTO devices 
     (user_id, name, type, manufacturer, model, serial_number, firmware_version, settings)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      userId,
      deviceData.name,
      deviceData.type,
      deviceData.manufacturer,
      deviceData.model,
      deviceData.serialNumber || null,
      deviceData.firmwareVersion || null,
      JSON.stringify(deviceData.settings)
    ]
  );

  const device = result.rows[0];

  // Cache device data
  await RedisService.cacheDeviceData(device.id, {
    id: device.id,
    userId: device.user_id,
    name: device.name,
    type: device.type,
    manufacturer: device.manufacturer,
    model: device.model,
    isConnected: device.is_connected,
    lastSyncAt: device.last_sync_at,
    batteryLevel: device.battery_level,
    settings: device.settings
  });

  res.status(201).json({
    success: true,
    data: {
      id: device.id,
      userId: device.user_id,
      name: device.name,
      type: device.type,
      manufacturer: device.manufacturer,
      model: device.model,
      serialNumber: device.serial_number,
      firmwareVersion: device.firmware_version,
      isConnected: device.is_connected,
      lastSyncAt: device.last_sync_at,
      batteryLevel: device.battery_level,
      settings: device.settings,
      createdAt: device.created_at,
      updatedAt: device.updated_at
    }
  });
}));

// Get specific device
router.get('/:deviceId', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;

  // Check cache first
  const cached = await RedisService.getCachedDeviceData(deviceId);
  if (cached && cached.userId === userId) {
    return res.json({
      success: true,
      data: cached
    });
  }

  const result = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  const device = result.rows[0];

  res.json({
    success: true,
    data: {
      id: device.id,
      userId: device.user_id,
      name: device.name,
      type: device.type,
      manufacturer: device.manufacturer,
      model: device.model,
      serialNumber: device.serial_number,
      firmwareVersion: device.firmware_version,
      isConnected: device.is_connected,
      lastSyncAt: device.last_sync_at,
      batteryLevel: device.battery_level,
      settings: device.settings,
      createdAt: device.created_at,
      updatedAt: device.updated_at
    }
  });
}));

// Update device
router.put('/:deviceId', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;
  const updateData = validateData(deviceSchema, req.body);

  const result = await DatabaseService.query(
    `UPDATE devices 
     SET name = $1, type = $2, manufacturer = $3, model = $4, 
         serial_number = $5, firmware_version = $6, settings = $7, updated_at = NOW()
     WHERE id = $8 AND user_id = $9
     RETURNING *`,
    [
      updateData.name,
      updateData.type,
      updateData.manufacturer,
      updateData.model,
      updateData.serialNumber || null,
      updateData.firmwareVersion || null,
      JSON.stringify(updateData.settings),
      deviceId,
      userId
    ]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  const device = result.rows[0];

  // Update cache
  await RedisService.cacheDeviceData(device.id, {
    id: device.id,
    userId: device.user_id,
    name: device.name,
    type: device.type,
    manufacturer: device.manufacturer,
    model: device.model,
    isConnected: device.is_connected,
    lastSyncAt: device.last_sync_at,
    batteryLevel: device.battery_level,
    settings: device.settings
  });

  res.json({
    success: true,
    data: {
      id: device.id,
      userId: device.user_id,
      name: device.name,
      type: device.type,
      manufacturer: device.manufacturer,
      model: device.model,
      serialNumber: device.serial_number,
      firmwareVersion: device.firmware_version,
      isConnected: device.is_connected,
      lastSyncAt: device.last_sync_at,
      batteryLevel: device.battery_level,
      settings: device.settings,
      updatedAt: device.updated_at
    }
  });
}));

// Delete device
router.delete('/:deviceId', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;

  const result = await DatabaseService.query(
    'DELETE FROM devices WHERE id = $1 AND user_id = $2 RETURNING *',
    [deviceId, userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  // Clear cache
  await RedisService.del(`device_data:${deviceId}`);

  res.json({
    success: true,
    message: 'Device deleted successfully'
  });
}));

// Update device connection status
router.patch('/:deviceId/connection', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;
  const { isConnected, batteryLevel, lastSyncAt } = req.body;

  if (typeof isConnected !== 'boolean') {
    throw new ValidationError('isConnected must be a boolean');
  }

  const result = await DatabaseService.query(
    `UPDATE devices 
     SET is_connected = $1, battery_level = $2, last_sync_at = $3, updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING *`,
    [
      isConnected,
      batteryLevel || null,
      lastSyncAt || new Date(),
      deviceId,
      userId
    ]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  const device = result.rows[0];

  // Update cache
  await RedisService.cacheDeviceData(device.id, {
    id: device.id,
    userId: device.user_id,
    name: device.name,
    type: device.type,
    manufacturer: device.manufacturer,
    model: device.model,
    isConnected: device.is_connected,
    lastSyncAt: device.last_sync_at,
    batteryLevel: device.battery_level,
    settings: device.settings
  });

  // Send notification if device disconnected
  if (!isConnected) {
    await NotificationService.sendDeviceAlert(
      userId,
      device.name,
      'connection_lost',
      `${device.name} has been disconnected. Please check the connection.`
    );
  }

  res.json({
    success: true,
    data: {
      id: device.id,
      isConnected: device.is_connected,
      batteryLevel: device.battery_level,
      lastSyncAt: device.last_sync_at,
      updatedAt: device.updated_at
    }
  });
}));

// Sync device data
router.post('/:deviceId/sync', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;
  const { metrics } = req.body;

  if (!Array.isArray(metrics)) {
    throw new ValidationError('Metrics must be an array');
  }

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  const device = deviceResult.rows[0];

  // Insert metrics
  const insertedMetrics = [];
  for (const metric of metrics) {
    const metricData = validateData(healthMetricSchema, {
      ...metric,
      deviceId,
      source: device.type === 'mobile_app' ? 'manual_entry' : device.type,
      userId
    });

    const result = await DatabaseService.query(
      `INSERT INTO health_metrics 
       (user_id, device_id, metric_type, value, unit, timestamp, source, metadata, quality)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        userId,
        deviceId,
        metricData.metricType,
        metricData.value,
        metricData.unit,
        metricData.timestamp,
        metricData.source,
        JSON.stringify(metricData.metadata || {}),
        metricData.quality || 'high'
      ]
    );

    insertedMetrics.push(result.rows[0]);
  }

  // Update device sync time
  await DatabaseService.query(
    'UPDATE devices SET last_sync_at = NOW(), updated_at = NOW() WHERE id = $1',
    [deviceId]
  );

  // Clear health metrics cache
  await RedisService.del(`health_metrics:${userId}`);

  res.json({
    success: true,
    data: {
      syncedMetrics: insertedMetrics.length,
      lastSyncAt: new Date(),
      metrics: insertedMetrics.map(metric => ({
        id: metric.id,
        metricType: metric.metric_type,
        value: metric.value,
        unit: metric.unit,
        timestamp: metric.timestamp
      }))
    }
  });
}));

// Get device metrics
router.get('/:deviceId/metrics', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;
  const { page = 1, limit = 50, startDate, endDate } = validateData(paginationSchema, req.query);

  const offset = (page - 1) * limit;

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT id FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  let whereClause = 'WHERE device_id = $1';
  const params: any[] = [deviceId];
  let paramIndex = 2;

  if (startDate) {
    whereClause += ` AND timestamp >= $${paramIndex}`;
    params.push(startDate);
    paramIndex++;
  }

  if (endDate) {
    whereClause += ` AND timestamp <= $${paramIndex}`;
    params.push(endDate);
    paramIndex++;
  }

  const result = await DatabaseService.query(
    `SELECT * FROM health_metrics 
     ${whereClause}
     ORDER BY timestamp DESC 
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...params, limit, offset]
  );

  const countResult = await DatabaseService.query(
    `SELECT COUNT(*) FROM health_metrics ${whereClause}`,
    params
  );

  const total = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: result.rows.map(metric => ({
      id: metric.id,
      metricType: metric.metric_type,
      value: metric.value,
      unit: metric.unit,
      timestamp: metric.timestamp,
      source: metric.source,
      metadata: metric.metadata,
      quality: metric.quality
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
}));

// Update device settings
router.patch('/:deviceId/settings', authenticateToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const deviceId = req.params.deviceId;
  const settings = req.body;

  if (!settings || typeof settings !== 'object') {
    throw new ValidationError('Settings must be a valid object');
  }

  const result = await DatabaseService.query(
    `UPDATE devices 
     SET settings = $1, updated_at = NOW()
     WHERE id = $2 AND user_id = $3
     RETURNING *`,
    [JSON.stringify(settings), deviceId, userId]
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Device');
  }

  const device = result.rows[0];

  // Update cache
  await RedisService.cacheDeviceData(device.id, {
    id: device.id,
    userId: device.user_id,
    name: device.name,
    type: device.type,
    manufacturer: device.manufacturer,
    model: device.model,
    isConnected: device.is_connected,
    lastSyncAt: device.last_sync_at,
    batteryLevel: device.battery_level,
    settings: device.settings
  });

  res.json({
    success: true,
    data: {
      id: device.id,
      settings: device.settings,
      updatedAt: device.updated_at
    }
  });
}));

export default router;
