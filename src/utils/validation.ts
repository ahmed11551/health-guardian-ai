import Joi from 'joi';
import { ValidationError } from './errors';

// User validation schemas
export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(100).required(),
  dateOfBirth: Joi.date().max('now').required(),
  gender: Joi.string().valid('male', 'female', 'other').required(),
  acceptTerms: Joi.boolean().valid(true).required(),
  acceptPrivacy: Joi.boolean().valid(true).required()
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  rememberMe: Joi.boolean().optional()
});

export const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).optional(),
  lastName: Joi.string().min(1).max(100).optional(),
  height: Joi.number().min(50).max(300).optional(),
  weight: Joi.number().min(10).max(500).optional(),
  bloodType: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-').optional(),
  phoneNumber: Joi.string().pattern(/^\+?[\d\s\-\(\)]+$/).optional(),
  emergencyContact: Joi.object({
    name: Joi.string().required(),
    relationship: Joi.string().required(),
    phoneNumber: Joi.string().required(),
    email: Joi.string().email().optional()
  }).optional()
});

// Health metric validation schemas
export const healthMetricSchema = Joi.object({
  metricType: Joi.string().valid(
    'heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic',
    'body_temperature', 'blood_oxygen', 'weight', 'body_fat_percentage',
    'muscle_mass', 'bone_density', 'steps', 'calories_burned',
    'sleep_duration', 'sleep_quality', 'stress_level', 'mood',
    'energy_level', 'blood_glucose', 'cholesterol', 'blood_ph',
    'hydration_level'
  ).required(),
  value: Joi.number().required(),
  unit: Joi.string().max(20).required(),
  timestamp: Joi.date().max('now').required(),
  source: Joi.string().valid(
    'apple_healthkit', 'google_fit', 'fitbit', 'oura_ring',
    'withings', 'garmin', 'manual_entry', 'computer_vision',
    'lab_results', 'medical_device'
  ).required(),
  metadata: Joi.object().optional(),
  quality: Joi.string().valid('high', 'medium', 'low').optional()
});

// Device validation schemas
export const deviceSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  type: Joi.string().valid(
    'smartwatch', 'fitness_tracker', 'smart_scale',
    'blood_pressure_monitor', 'thermometer', 'pulse_oximeter',
    'glucose_meter', 'smart_mirror', 'iot_sensor', 'mobile_app'
  ).required(),
  manufacturer: Joi.string().min(1).max(100).required(),
  model: Joi.string().min(1).max(100).required(),
  serialNumber: Joi.string().max(100).optional(),
  firmwareVersion: Joi.string().max(50).optional(),
  settings: Joi.object({
    syncInterval: Joi.number().min(1).max(1440).required(),
    dataRetention: Joi.number().min(1).max(3650).required(),
    alertsEnabled: Joi.boolean().required(),
    batteryAlerts: Joi.boolean().required(),
    customSettings: Joi.object().optional()
  }).required()
});

// Notification validation schemas
export const notificationSchema = Joi.object({
  type: Joi.string().valid(
    'health_alert', 'risk_warning', 'recommendation',
    'device_alert', 'medication_reminder', 'appointment_reminder',
    'goal_achievement', 'data_sync', 'emergency'
  ).required(),
  priority: Joi.string().valid('low', 'medium', 'high', 'critical').required(),
  title: Joi.string().min(1).max(200).required(),
  message: Joi.string().min(1).max(1000).required(),
  data: Joi.object().optional(),
  scheduledFor: Joi.date().min('now').optional(),
  expiresAt: Joi.date().min('now').optional()
});

// Query parameter validation schemas
export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().optional(),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

export const dateRangeSchema = Joi.object({
  startDate: Joi.date().optional(),
  endDate: Joi.date().min(Joi.ref('startDate')).optional()
});

export const healthMetricsQuerySchema = paginationSchema.concat(dateRangeSchema).concat(
  Joi.object({
    metricType: Joi.string().optional(),
    source: Joi.string().optional(),
    quality: Joi.string().valid('high', 'medium', 'low').optional()
  })
);

// Validation helper function
export function validateData<T>(schema: Joi.ObjectSchema, data: any): T {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
    convert: true
  });

  if (error) {
    const errorDetails = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message,
      value: detail.context?.value
    }));

    throw new ValidationError('Validation failed', errorDetails);
  }

  return value as T;
}

// Sanitization helpers
export function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

export function sanitizeString(str: string): string {
  return str.trim().replace(/\s+/g, ' ');
}

export function sanitizePhoneNumber(phone: string): string {
  return phone.replace(/[^\d\+\-\(\)\s]/g, '').trim();
}

// Password validation
export function validatePassword(password: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (password.length > 128) {
    errors.push('Password must be no more than 128 characters long');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// Health metric value validation
export function validateHealthMetricValue(
  metricType: string,
  value: number,
  unit: string
): { isValid: boolean; error?: string } {
  const validations: Record<string, { min: number; max: number; validUnits: string[] }> = {
    heart_rate: { min: 30, max: 220, validUnits: ['bpm', 'beats/min'] },
    blood_pressure_systolic: { min: 70, max: 250, validUnits: ['mmHg', 'mm Hg'] },
    blood_pressure_diastolic: { min: 40, max: 150, validUnits: ['mmHg', 'mm Hg'] },
    body_temperature: { min: 30, max: 45, validUnits: ['°C', '°F', 'celsius', 'fahrenheit'] },
    blood_oxygen: { min: 70, max: 100, validUnits: ['%', 'percent'] },
    weight: { min: 10, max: 500, validUnits: ['kg', 'lbs', 'pounds'] },
    steps: { min: 0, max: 100000, validUnits: ['steps', 'count'] },
    sleep_duration: { min: 0, max: 24, validUnits: ['hours', 'hrs', 'h'] }
  };

  const validation = validations[metricType];
  if (!validation) {
    return { isValid: false, error: 'Unknown metric type' };
  }

  if (!validation.validUnits.includes(unit)) {
    return { isValid: false, error: `Invalid unit for ${metricType}. Valid units: ${validation.validUnits.join(', ')}` };
  }

  if (value < validation.min || value > validation.max) {
    return { isValid: false, error: `Value must be between ${validation.min} and ${validation.max}` };
  }

  return { isValid: true };
}
