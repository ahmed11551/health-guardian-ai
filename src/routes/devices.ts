import { Router, Request, Response } from 'express';
import { HealthIntegrationService, DeviceCredentials } from '../services/HealthIntegrationService';
import { AuthMiddleware } from '../middleware/auth';
import { AppError } from '../utils/errors';
import { validateRequired } from '../utils/validation';
import DatabaseService from '../services/DatabaseService';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const healthIntegrationService = HealthIntegrationService.getInstance();
const authMiddleware = AuthMiddleware.getInstance();

/**
 * @route POST /api/devices/connect/apple-healthkit
 * @desc Connect Apple HealthKit
 * @access Private
 */
router.post('/connect/apple-healthkit', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, expiresAt, deviceId } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ accessToken, deviceId });

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const credentials: DeviceCredentials = {
    accessToken,
    refreshToken,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    userId,
    deviceId
  };

  await healthIntegrationService.connectAppleHealthKit(credentials);

  res.json({
    success: true,
    message: 'Apple HealthKit connected successfully'
  });
}));

/**
 * @route POST /api/devices/connect/google-fit
 * @desc Connect Google Fit
 * @access Private
 */
router.post('/connect/google-fit', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, expiresAt, deviceId } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ accessToken, deviceId });

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const credentials: DeviceCredentials = {
    accessToken,
    refreshToken,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    userId,
    deviceId
  };

  await healthIntegrationService.connectGoogleFit(credentials);

  res.json({
    success: true,
    message: 'Google Fit connected successfully'
  });
}));

/**
 * @route POST /api/devices/connect/fitbit
 * @desc Connect Fitbit
 * @access Private
 */
router.post('/connect/fitbit', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, expiresAt, deviceId } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ accessToken, deviceId });

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const credentials: DeviceCredentials = {
    accessToken,
    refreshToken,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    userId,
    deviceId
  };

  await healthIntegrationService.connectFitbit(credentials);

  res.json({
    success: true,
    message: 'Fitbit connected successfully'
  });
}));

/**
 * @route POST /api/devices/connect/samsung-health
 * @desc Connect Samsung Health
 * @access Private
 */
router.post('/connect/samsung-health', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, expiresAt, deviceId } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ accessToken, deviceId });

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const credentials: DeviceCredentials = {
    accessToken,
    refreshToken,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    userId,
    deviceId
  };

  await healthIntegrationService.connectSamsungHealth(credentials);

  res.json({
    success: true,
    message: 'Samsung Health connected successfully'
  });
}));

/**
 * @route POST /api/devices/sync
 * @desc Sync all connected devices
 * @access Private
 */
router.post('/sync', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const result = await healthIntegrationService.syncAllDevices(userId);

  res.json({
    success: true,
    message: 'Device sync completed',
    data: {
      synced: result.synced,
      errors: result.errors
    }
  });
}));

/**
 * @route POST /api/devices/:deviceId/sync
 * @desc Sync specific device
 * @access Private
 */
router.post('/:deviceId/sync', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { deviceId } = req.params;
  const userId = req.user!.id;

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const device = deviceResult.rows[0];

  if (!device.is_connected) {
    throw new AppError('Device is not connected', 400);
  }

  await healthIntegrationService.syncDeviceData(device);

  res.json({
    success: true,
    message: 'Device sync completed'
  });
}));

/**
 * @route GET /api/devices/connected
 * @desc Get connected devices
 * @access Private
 */
router.get('/connected', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const devices = await healthIntegrationService.getConnectedDevices(userId);

  res.json({
    success: true,
    message: 'Connected devices retrieved successfully',
    data: {
      devices: devices.map(device => ({
        id: device.id,
        name: device.name,
        type: device.type,
        manufacturer: device.manufacturer,
        model: device.model,
        isConnected: device.is_connected,
        lastSyncAt: device.last_sync_at,
        batteryLevel: device.battery_level,
        createdAt: device.created_at,
        updatedAt: device.updated_at
      }))
    }
  });
}));

/**
 * @route DELETE /api/devices/:deviceId/disconnect
 * @desc Disconnect device
 * @access Private
 */
router.delete('/:deviceId/disconnect', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { deviceId } = req.params;
  const userId = req.user!.id;

  await healthIntegrationService.disconnectDevice(userId, deviceId);

  res.json({
    success: true,
    message: 'Device disconnected successfully'
  });
}));

/**
 * @route GET /api/devices
 * @desc Get all user devices
 * @access Private
 */
router.get('/', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const devicesResult = await DatabaseService.query(
    `SELECT 
      d.*,
      COUNT(hm.id) as total_metrics,
      MAX(hm.timestamp) as last_metric_date
    FROM devices d
    LEFT JOIN health_metrics hm ON d.id = hm.device_id
    WHERE d.user_id = $1
    GROUP BY d.id
    ORDER BY d.created_at DESC`,
    [userId]
  );

  res.json({
    success: true,
    message: 'Devices retrieved successfully',
    data: {
      devices: devicesResult.rows.map(device => ({
        id: device.id,
        name: device.name,
        type: device.type,
        manufacturer: device.manufacturer,
        model: device.model,
        serialNumber: device.serial_number,
        firmwareVersion: device.firmware_version,
        isConnected: device.is_connected,
        lastSyncAt: device.last_sync_at,
        batteryLevel: device.battery_level,
        totalMetrics: parseInt(device.total_metrics) || 0,
        lastMetricDate: device.last_metric_date,
        createdAt: device.created_at,
        updatedAt: device.updated_at
      }))
    }
  });
}));

/**
 * @route POST /api/devices
 * @desc Register new device
 * @access Private
 */
router.post('/', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const {
    name,
    type,
    manufacturer,
    model,
    serialNumber,
    firmwareVersion,
    batteryLevel
  } = req.body;
  const userId = req.user!.id;

  // Validate required fields
  validateRequired({ name, type, manufacturer, model });

  // Check if device already exists
  const existingDeviceResult = await DatabaseService.query(
    'SELECT id FROM devices WHERE user_id = $1 AND serial_number = $2',
    [userId, serialNumber]
  );

  if (existingDeviceResult.rows.length > 0) {
    throw new AppError('Device with this serial number already exists', 409);
  }

  const deviceResult = await DatabaseService.query(
    `INSERT INTO devices 
     (user_id, name, type, manufacturer, model, serial_number, firmware_version, battery_level, is_connected, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
     RETURNING *`,
    [
      userId,
      name,
      type,
      manufacturer,
      model,
      serialNumber,
      firmwareVersion,
      batteryLevel,
      false
    ]
  );

  const device = deviceResult.rows[0];

  res.status(201).json({
    success: true,
    message: 'Device registered successfully',
    data: {
      device: {
        id: device.id,
        name: device.name,
        type: device.type,
        manufacturer: device.manufacturer,
        model: device.model,
        serialNumber: device.serial_number,
        firmwareVersion: device.firmware_version,
        isConnected: device.is_connected,
        batteryLevel: device.battery_level,
        createdAt: device.created_at,
        updatedAt: device.updated_at
      }
    }
  });
}));

/**
 * @route PUT /api/devices/:deviceId
 * @desc Update device
 * @access Private
 */
router.put('/:deviceId', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { deviceId } = req.params;
  const userId = req.user!.id;
  const {
    name,
    type,
    manufacturer,
    model,
    serialNumber,
    firmwareVersion,
    batteryLevel
  } = req.body;

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  // Check if serial number is already used by another device
  if (serialNumber) {
    const existingDeviceResult = await DatabaseService.query(
      'SELECT id FROM devices WHERE user_id = $1 AND serial_number = $2 AND id != $3',
      [userId, serialNumber, deviceId]
    );

    if (existingDeviceResult.rows.length > 0) {
      throw new AppError('Device with this serial number already exists', 409);
    }
  }

  const updateResult = await DatabaseService.query(
    `UPDATE devices 
     SET 
       name = COALESCE($1, name),
       type = COALESCE($2, type),
       manufacturer = COALESCE($3, manufacturer),
       model = COALESCE($4, model),
       serial_number = COALESCE($5, serial_number),
       firmware_version = COALESCE($6, firmware_version),
       battery_level = COALESCE($7, battery_level),
       updated_at = NOW()
     WHERE id = $8 AND user_id = $9
     RETURNING *`,
    [
      name,
      type,
      manufacturer,
      model,
      serialNumber,
      firmwareVersion,
      batteryLevel,
      deviceId,
      userId
    ]
  );

  const device = updateResult.rows[0];

  res.json({
    success: true,
    message: 'Device updated successfully',
    data: {
      device: {
        id: device.id,
        name: device.name,
        type: device.type,
        manufacturer: device.manufacturer,
        model: device.model,
        serialNumber: device.serial_number,
        firmwareVersion: device.firmware_version,
        isConnected: device.is_connected,
        batteryLevel: device.battery_level,
        createdAt: device.created_at,
        updatedAt: device.updated_at
      }
    }
  });
}));

/**
 * @route DELETE /api/devices/:deviceId
 * @desc Delete device
 * @access Private
 */
router.delete('/:deviceId', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { deviceId } = req.params;
  const userId = req.user!.id;

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  // Delete device (cascade will handle health metrics)
  await DatabaseService.query(
    'DELETE FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  res.json({
    success: true,
    message: 'Device deleted successfully'
  });
}));

/**
 * @route GET /api/devices/:deviceId/metrics
 * @desc Get device metrics
 * @access Private
 */
router.get('/:deviceId/metrics', authMiddleware.authenticate, asyncHandler(async (req: Request, res: Response) => {
  const { deviceId } = req.params;
  const userId = req.user!.id;
  const { limit = 100, offset = 0, metricType, startDate, endDate } = req.query;

  // Verify device belongs to user
  const deviceResult = await DatabaseService.query(
    'SELECT * FROM devices WHERE id = $1 AND user_id = $2',
    [deviceId, userId]
  );

  if (deviceResult.rows.length === 0) {
    throw new AppError('Device not found', 404);
  }

  let query = `
    SELECT 
      hm.*,
      d.name as device_name,
      d.type as device_type
    FROM health_metrics hm
    JOIN devices d ON hm.device_id = d.id
    WHERE hm.user_id = $1 AND hm.device_id = $2
  `;
  
  const params: any[] = [userId, deviceId];
  let paramIndex = 3;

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
    message: 'Device metrics retrieved successfully',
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

export default router;
