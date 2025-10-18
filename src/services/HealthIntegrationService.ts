import axios, { AxiosInstance } from 'axios';
import { HealthMetric, Device } from '../types/database';
import { AppError } from '../utils/errors';
import DatabaseService from './DatabaseService';
import { EncryptionService } from '../security/encryption';

export interface HealthKitData {
  heartRate?: number;
  steps?: number;
  distance?: number;
  calories?: number;
  sleepHours?: number;
  bloodPressure?: { systolic: number; diastolic: number };
  weight?: number;
  height?: number;
  bodyTemperature?: number;
  oxygenSaturation?: number;
  respiratoryRate?: number;
  timestamp: Date;
}

export interface GoogleFitData {
  steps?: number;
  distance?: number;
  calories?: number;
  heartRate?: number;
  sleep?: number;
  weight?: number;
  timestamp: Date;
}

export interface FitbitData {
  steps?: number;
  distance?: number;
  calories?: number;
  heartRate?: number;
  sleep?: number;
  weight?: number;
  timestamp: Date;
}

export interface SamsungHealthData {
  steps?: number;
  distance?: number;
  calories?: number;
  heartRate?: number;
  sleep?: number;
  weight?: number;
  timestamp: Date;
}

export interface DeviceCredentials {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  userId: string;
  deviceId: string;
}

export class HealthIntegrationService {
  private static instance: HealthIntegrationService;
  private encryptionService: EncryptionService;
  private httpClient: AxiosInstance;

  private constructor() {
    this.encryptionService = EncryptionService.getInstance();
    this.httpClient = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'HealthGuardianAI/1.0.0'
      }
    });
  }

  public static getInstance(): HealthIntegrationService {
    if (!HealthIntegrationService.instance) {
      HealthIntegrationService.instance = new HealthIntegrationService();
    }
    return HealthIntegrationService.instance;
  }

  /**
   * Connect Apple HealthKit
   */
  async connectAppleHealthKit(credentials: DeviceCredentials): Promise<void> {
    try {
      // Validate credentials
      if (!credentials.accessToken) {
        throw new AppError('Apple HealthKit access token is required', 400);
      }

      // Test connection
      const testData = await this.fetchAppleHealthKitData(credentials.accessToken, new Date());
      
      if (!testData) {
        throw new AppError('Failed to connect to Apple HealthKit', 400);
      }

      // Store encrypted credentials
      const encryptedAccessToken = await this.encryptionService.encrypt(credentials.accessToken);
      const encryptedRefreshToken = credentials.refreshToken 
        ? await this.encryptionService.encrypt(credentials.refreshToken)
        : null;

      // Update device in database
      await DatabaseService.query(
        `UPDATE devices 
         SET 
           is_connected = true,
           last_sync_at = NOW(),
           settings = $1
         WHERE id = $2 AND user_id = $3`,
        [
          JSON.stringify({
            accessToken: encryptedAccessToken,
            refreshToken: encryptedRefreshToken,
            expiresAt: credentials.expiresAt,
            connectedAt: new Date()
          }),
          credentials.deviceId,
          credentials.userId
        ]
      );

      // Log connection
      await this.logIntegrationEvent('apple_healthkit_connected', credentials.userId, credentials.deviceId);
    } catch (error) {
      console.error('Apple HealthKit connection error:', error);
      throw error;
    }
  }

  /**
   * Connect Google Fit
   */
  async connectGoogleFit(credentials: DeviceCredentials): Promise<void> {
    try {
      // Validate credentials
      if (!credentials.accessToken) {
        throw new AppError('Google Fit access token is required', 400);
      }

      // Test connection
      const testData = await this.fetchGoogleFitData(credentials.accessToken, new Date());
      
      if (!testData) {
        throw new AppError('Failed to connect to Google Fit', 400);
      }

      // Store encrypted credentials
      const encryptedAccessToken = await this.encryptionService.encrypt(credentials.accessToken);
      const encryptedRefreshToken = credentials.refreshToken 
        ? await this.encryptionService.encrypt(credentials.refreshToken)
        : null;

      // Update device in database
      await DatabaseService.query(
        `UPDATE devices 
         SET 
           is_connected = true,
           last_sync_at = NOW(),
           settings = $1
         WHERE id = $2 AND user_id = $3`,
        [
          JSON.stringify({
            accessToken: encryptedAccessToken,
            refreshToken: encryptedRefreshToken,
            expiresAt: credentials.expiresAt,
            connectedAt: new Date()
          }),
          credentials.deviceId,
          credentials.userId
        ]
      );

      // Log connection
      await this.logIntegrationEvent('google_fit_connected', credentials.userId, credentials.deviceId);
    } catch (error) {
      console.error('Google Fit connection error:', error);
      throw error;
    }
  }

  /**
   * Connect Fitbit
   */
  async connectFitbit(credentials: DeviceCredentials): Promise<void> {
    try {
      // Validate credentials
      if (!credentials.accessToken) {
        throw new AppError('Fitbit access token is required', 400);
      }

      // Test connection
      const testData = await this.fetchFitbitData(credentials.accessToken, new Date());
      
      if (!testData) {
        throw new AppError('Failed to connect to Fitbit', 400);
      }

      // Store encrypted credentials
      const encryptedAccessToken = await this.encryptionService.encrypt(credentials.accessToken);
      const encryptedRefreshToken = credentials.refreshToken 
        ? await this.encryptionService.encrypt(credentials.refreshToken)
        : null;

      // Update device in database
      await DatabaseService.query(
        `UPDATE devices 
         SET 
           is_connected = true,
           last_sync_at = NOW(),
           settings = $1
         WHERE id = $2 AND user_id = $3`,
        [
          JSON.stringify({
            accessToken: encryptedAccessToken,
            refreshToken: encryptedRefreshToken,
            expiresAt: credentials.expiresAt,
            connectedAt: new Date()
          }),
          credentials.deviceId,
          credentials.userId
        ]
      );

      // Log connection
      await this.logIntegrationEvent('fitbit_connected', credentials.userId, credentials.deviceId);
    } catch (error) {
      console.error('Fitbit connection error:', error);
      throw error;
    }
  }

  /**
   * Connect Samsung Health
   */
  async connectSamsungHealth(credentials: DeviceCredentials): Promise<void> {
    try {
      // Validate credentials
      if (!credentials.accessToken) {
        throw new AppError('Samsung Health access token is required', 400);
      }

      // Test connection
      const testData = await this.fetchSamsungHealthData(credentials.accessToken, new Date());
      
      if (!testData) {
        throw new AppError('Failed to connect to Samsung Health', 400);
      }

      // Store encrypted credentials
      const encryptedAccessToken = await this.encryptionService.encrypt(credentials.accessToken);
      const encryptedRefreshToken = credentials.refreshToken 
        ? await this.encryptionService.encrypt(credentials.refreshToken)
        : null;

      // Update device in database
      await DatabaseService.query(
        `UPDATE devices 
         SET 
           is_connected = true,
           last_sync_at = NOW(),
           settings = $1
         WHERE id = $2 AND user_id = $3`,
        [
          JSON.stringify({
            accessToken: encryptedAccessToken,
            refreshToken: encryptedRefreshToken,
            expiresAt: credentials.expiresAt,
            connectedAt: new Date()
          }),
          credentials.deviceId,
          credentials.userId
        ]
      );

      // Log connection
      await this.logIntegrationEvent('samsung_health_connected', credentials.userId, credentials.deviceId);
    } catch (error) {
      console.error('Samsung Health connection error:', error);
      throw error;
    }
  }

  /**
   * Sync data from all connected devices
   */
  async syncAllDevices(userId: string): Promise<{ synced: number; errors: number }> {
    try {
      // Get all connected devices for user
      const devicesResult = await DatabaseService.query(
        'SELECT * FROM devices WHERE user_id = $1 AND is_connected = true',
        [userId]
      );

      let synced = 0;
      let errors = 0;

      for (const device of devicesResult.rows) {
        try {
          await this.syncDeviceData(device);
          synced++;
        } catch (error) {
          console.error(`Error syncing device ${device.id}:`, error);
          errors++;
        }
      }

      return { synced, errors };
    } catch (error) {
      console.error('Sync all devices error:', error);
      throw error;
    }
  }

  /**
   * Sync data from specific device
   */
  async syncDeviceData(device: Device): Promise<void> {
    try {
      const settings = JSON.parse(device.settings || '{}');
      const accessToken = await this.encryptionService.decrypt(settings.accessToken);
      
      let healthData: any = null;

      // Fetch data based on device type
      switch (device.type) {
        case 'apple_watch':
        case 'iphone':
          healthData = await this.fetchAppleHealthKitData(accessToken, device.last_sync_at || new Date());
          break;
        case 'android_wear':
        case 'android_phone':
          healthData = await this.fetchGoogleFitData(accessToken, device.last_sync_at || new Date());
          break;
        case 'fitbit':
          healthData = await this.fetchFitbitData(accessToken, device.last_sync_at || new Date());
          break;
        case 'samsung_watch':
        case 'samsung_phone':
          healthData = await this.fetchSamsungHealthData(accessToken, device.last_sync_at || new Date());
          break;
        default:
          throw new AppError(`Unsupported device type: ${device.type}`, 400);
      }

      if (healthData && healthData.length > 0) {
        // Store health metrics
        await this.storeHealthMetrics(device.user_id, device.id, healthData);
        
        // Update device sync time
        await DatabaseService.query(
          'UPDATE devices SET last_sync_at = NOW() WHERE id = $1',
          [device.id]
        );

        // Log sync event
        await this.logIntegrationEvent('device_sync', device.user_id, device.id, {
          metricsCount: healthData.length
        });
      }
    } catch (error) {
      console.error(`Device sync error for device ${device.id}:`, error);
      throw error;
    }
  }

  /**
   * Fetch Apple HealthKit data
   */
  private async fetchAppleHealthKitData(accessToken: string, since: Date): Promise<HealthKitData[]> {
    try {
      // Apple HealthKit API integration
      // Note: This is a simplified implementation
      // In reality, you would use Apple's HealthKit framework or HealthKit API
      
      const response = await this.httpClient.get('https://api.apple.com/healthkit/data', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          since: since.toISOString(),
          types: 'heartRate,steps,distance,calories,sleep,bloodPressure,weight,height,bodyTemperature,oxygenSaturation,respiratoryRate'
        }
      });

      return this.parseAppleHealthKitData(response.data);
    } catch (error) {
      console.error('Apple HealthKit fetch error:', error);
      throw new AppError('Failed to fetch Apple HealthKit data', 500);
    }
  }

  /**
   * Fetch Google Fit data
   */
  private async fetchGoogleFitData(accessToken: string, since: Date): Promise<GoogleFitData[]> {
    try {
      const response = await this.httpClient.get('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          startTimeMillis: since.getTime(),
          endTimeMillis: Date.now()
        }
      });

      return this.parseGoogleFitData(response.data);
    } catch (error) {
      console.error('Google Fit fetch error:', error);
      throw new AppError('Failed to fetch Google Fit data', 500);
    }
  }

  /**
   * Fetch Fitbit data
   */
  private async fetchFitbitData(accessToken: string, since: Date): Promise<FitbitData[]> {
    try {
      const response = await this.httpClient.get('https://api.fitbit.com/1/user/-/activities/date/today.json', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      return this.parseFitbitData(response.data);
    } catch (error) {
      console.error('Fitbit fetch error:', error);
      throw new AppError('Failed to fetch Fitbit data', 500);
    }
  }

  /**
   * Fetch Samsung Health data
   */
  private async fetchSamsungHealthData(accessToken: string, since: Date): Promise<SamsungHealthData[]> {
    try {
      const response = await this.httpClient.get('https://api.samsunghealth.com/v1/data', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          since: since.toISOString(),
          types: 'steps,distance,calories,heartRate,sleep,weight'
        }
      });

      return this.parseSamsungHealthData(response.data);
    } catch (error) {
      console.error('Samsung Health fetch error:', error);
      throw new AppError('Failed to fetch Samsung Health data', 500);
    }
  }

  /**
   * Parse Apple HealthKit data
   */
  private parseAppleHealthKitData(data: any): HealthKitData[] {
    const healthData: HealthKitData[] = [];

    // Parse heart rate data
    if (data.heartRate) {
      data.heartRate.forEach((item: any) => {
        healthData.push({
          heartRate: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse steps data
    if (data.steps) {
      data.steps.forEach((item: any) => {
        healthData.push({
          steps: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse distance data
    if (data.distance) {
      data.distance.forEach((item: any) => {
        healthData.push({
          distance: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse calories data
    if (data.calories) {
      data.calories.forEach((item: any) => {
        healthData.push({
          calories: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse sleep data
    if (data.sleep) {
      data.sleep.forEach((item: any) => {
        healthData.push({
          sleepHours: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse blood pressure data
    if (data.bloodPressure) {
      data.bloodPressure.forEach((item: any) => {
        healthData.push({
          bloodPressure: {
            systolic: item.systolic,
            diastolic: item.diastolic
          },
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse weight data
    if (data.weight) {
      data.weight.forEach((item: any) => {
        healthData.push({
          weight: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse height data
    if (data.height) {
      data.height.forEach((item: any) => {
        healthData.push({
          height: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse body temperature data
    if (data.bodyTemperature) {
      data.bodyTemperature.forEach((item: any) => {
        healthData.push({
          bodyTemperature: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse oxygen saturation data
    if (data.oxygenSaturation) {
      data.oxygenSaturation.forEach((item: any) => {
        healthData.push({
          oxygenSaturation: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    // Parse respiratory rate data
    if (data.respiratoryRate) {
      data.respiratoryRate.forEach((item: any) => {
        healthData.push({
          respiratoryRate: item.value,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    return healthData;
  }

  /**
   * Parse Google Fit data
   */
  private parseGoogleFitData(data: any): GoogleFitData[] {
    const healthData: GoogleFitData[] = [];

    // Parse aggregated data
    if (data.bucket) {
      data.bucket.forEach((bucket: any) => {
        const timestamp = new Date(parseInt(bucket.startTimeMillis));
        
        bucket.dataset.forEach((dataset: any) => {
          dataset.point.forEach((point: any) => {
            const value = point.value[0]?.intVal || point.value[0]?.fpVal;
            
            if (value !== undefined) {
              healthData.push({
                steps: dataset.dataSourceId.includes('steps') ? value : undefined,
                distance: dataset.dataSourceId.includes('distance') ? value : undefined,
                calories: dataset.dataSourceId.includes('calories') ? value : undefined,
                heartRate: dataset.dataSourceId.includes('heart') ? value : undefined,
                sleep: dataset.dataSourceId.includes('sleep') ? value : undefined,
                weight: dataset.dataSourceId.includes('weight') ? value : undefined,
                timestamp
              });
            }
          });
        });
      });
    }

    return healthData;
  }

  /**
   * Parse Fitbit data
   */
  private parseFitbitData(data: any): FitbitData[] {
    const healthData: FitbitData[] = [];

    // Parse activities data
    if (data.summary) {
      const summary = data.summary;
      const timestamp = new Date(data.date);
      
      healthData.push({
        steps: summary.steps,
        distance: summary.distances?.[0]?.distance,
        calories: summary.caloriesOut,
        timestamp
      });
    }

    // Parse heart rate data
    if (data.heartRate) {
      data.heartRate.forEach((item: any) => {
        healthData.push({
          heartRate: item.value,
          timestamp: new Date(item.time)
        });
      });
    }

    // Parse sleep data
    if (data.sleep) {
      data.sleep.forEach((item: any) => {
        healthData.push({
          sleep: item.minutesAsleep / 60, // Convert minutes to hours
          timestamp: new Date(item.dateOfSleep)
        });
      });
    }

    return healthData;
  }

  /**
   * Parse Samsung Health data
   */
  private parseSamsungHealthData(data: any): SamsungHealthData[] {
    const healthData: SamsungHealthData[] = [];

    // Parse data based on Samsung Health API response format
    if (data.data) {
      data.data.forEach((item: any) => {
        healthData.push({
          steps: item.steps,
          distance: item.distance,
          calories: item.calories,
          heartRate: item.heartRate,
          sleep: item.sleep,
          weight: item.weight,
          timestamp: new Date(item.timestamp)
        });
      });
    }

    return healthData;
  }

  /**
   * Store health metrics in database
   */
  private async storeHealthMetrics(userId: string, deviceId: string, healthData: any[]): Promise<void> {
    try {
      for (const data of healthData) {
        // Store heart rate
        if (data.heartRate) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'heart_rate', data.heartRate, 'bpm', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store steps
        if (data.steps) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'steps', data.steps, 'steps', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store distance
        if (data.distance) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'distance', data.distance, 'meters', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store calories
        if (data.calories) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'calories_burned', data.calories, 'calories', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store sleep
        if (data.sleep || data.sleepHours) {
          const sleepHours = data.sleep || data.sleepHours;
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'sleep_duration', sleepHours, 'hours', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store blood pressure
        if (data.bloodPressure) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'blood_pressure_systolic', data.bloodPressure.systolic, 'mmHg', data.timestamp, 'device_sync', JSON.stringify({ diastolic: data.bloodPressure.diastolic })]
          );
          
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'blood_pressure_diastolic', data.bloodPressure.diastolic, 'mmHg', data.timestamp, 'device_sync', JSON.stringify({ systolic: data.bloodPressure.systolic })]
          );
        }

        // Store weight
        if (data.weight) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'weight', data.weight, 'kg', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store height
        if (data.height) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'height', data.height, 'cm', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store body temperature
        if (data.bodyTemperature) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'temperature', data.bodyTemperature, 'celsius', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store oxygen saturation
        if (data.oxygenSaturation) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'oxygen_saturation', data.oxygenSaturation, '%', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }

        // Store respiratory rate
        if (data.respiratoryRate) {
          await DatabaseService.query(
            'INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [userId, deviceId, 'respiratory_rate', data.respiratoryRate, 'breaths/min', data.timestamp, 'device_sync', JSON.stringify({})]
          );
        }
      }
    } catch (error) {
      console.error('Store health metrics error:', error);
      throw error;
    }
  }

  /**
   * Log integration event
   */
  private async logIntegrationEvent(
    eventType: string,
    userId: string,
    deviceId: string,
    metadata?: any
  ): Promise<void> {
    try {
      await DatabaseService.query(
        'INSERT INTO audit_logs (user_id, action, resource_type, resource_id, metadata) VALUES ($1, $2, $3, $4, $5)',
        [userId, eventType, 'device', deviceId, JSON.stringify(metadata || {})]
      );
    } catch (error) {
      console.error('Failed to log integration event:', error);
    }
  }

  /**
   * Disconnect device
   */
  async disconnectDevice(userId: string, deviceId: string): Promise<void> {
    try {
      // Update device status
      await DatabaseService.query(
        'UPDATE devices SET is_connected = false, settings = NULL WHERE id = $1 AND user_id = $2',
        [deviceId, userId]
      );

      // Log disconnection
      await this.logIntegrationEvent('device_disconnected', userId, deviceId);
    } catch (error) {
      console.error('Device disconnection error:', error);
      throw error;
    }
  }

  /**
   * Get connected devices for user
   */
  async getConnectedDevices(userId: string): Promise<Device[]> {
    try {
      const result = await DatabaseService.query(
        'SELECT * FROM devices WHERE user_id = $1 AND is_connected = true ORDER BY created_at DESC',
        [userId]
      );

      return result.rows;
    } catch (error) {
      console.error('Get connected devices error:', error);
      throw error;
    }
  }
}

export default HealthIntegrationService.getInstance();
