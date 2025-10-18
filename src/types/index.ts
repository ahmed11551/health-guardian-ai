// Core User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: 'male' | 'female' | 'other';
  height: number; // in cm
  weight: number; // in kg
  bloodType?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  phoneNumber?: string;
  emergencyContact?: EmergencyContact;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phoneNumber: string;
  email?: string;
}

export interface UserPreferences {
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    emergency: boolean;
  };
  privacy: {
    shareDataWithFamily: boolean;
    shareDataWithDoctors: boolean;
    anonymousAnalytics: boolean;
  };
  units: {
    weight: 'kg' | 'lbs';
    height: 'cm' | 'ft';
    temperature: 'celsius' | 'fahrenheit';
  };
  language: 'en' | 'ru' | 'es' | 'fr' | 'de';
}

// Health Metrics Types
export interface HealthMetric {
  id: string;
  userId: string;
  deviceId?: string;
  metricType: MetricType;
  value: number;
  unit: string;
  timestamp: Date;
  source: DataSource;
  metadata?: Record<string, any>;
  quality?: 'high' | 'medium' | 'low';
}

export type MetricType = 
  | 'heart_rate'
  | 'blood_pressure_systolic'
  | 'blood_pressure_diastolic'
  | 'body_temperature'
  | 'blood_oxygen'
  | 'weight'
  | 'body_fat_percentage'
  | 'muscle_mass'
  | 'bone_density'
  | 'steps'
  | 'calories_burned'
  | 'sleep_duration'
  | 'sleep_quality'
  | 'stress_level'
  | 'mood'
  | 'energy_level'
  | 'blood_glucose'
  | 'cholesterol'
  | 'blood_ph'
  | 'hydration_level';

export type DataSource = 
  | 'apple_healthkit'
  | 'google_fit'
  | 'fitbit'
  | 'oura_ring'
  | 'withings'
  | 'garmin'
  | 'manual_entry'
  | 'computer_vision'
  | 'lab_results'
  | 'medical_device';

// Device Types
export interface Device {
  id: string;
  userId: string;
  name: string;
  type: DeviceType;
  manufacturer: string;
  model: string;
  serialNumber?: string;
  firmwareVersion?: string;
  isConnected: boolean;
  lastSyncAt?: Date;
  batteryLevel?: number;
  settings: DeviceSettings;
  createdAt: Date;
  updatedAt: Date;
}

export type DeviceType = 
  | 'smartwatch'
  | 'fitness_tracker'
  | 'smart_scale'
  | 'blood_pressure_monitor'
  | 'thermometer'
  | 'pulse_oximeter'
  | 'glucose_meter'
  | 'smart_mirror'
  | 'iot_sensor'
  | 'mobile_app';

export interface DeviceSettings {
  syncInterval: number; // in minutes
  dataRetention: number; // in days
  alertsEnabled: boolean;
  batteryAlerts: boolean;
  customSettings?: Record<string, any>;
}

// AI Analysis Types
export interface RiskAssessment {
  id: string;
  userId: string;
  riskType: RiskType;
  probability: number; // 0-1
  confidence: number; // 0-1
  timeline: string; // e.g., "2-3 years"
  factors: RiskFactor[];
  recommendations: Recommendation[];
  createdAt: Date;
  updatedAt: Date;
}

export type RiskType = 
  | 'diabetes_type_2'
  | 'cardiovascular_disease'
  | 'hypertension'
  | 'obesity'
  | 'sleep_apnea'
  | 'depression'
  | 'anxiety'
  | 'osteoporosis'
  | 'cancer_breast'
  | 'cancer_prostate'
  | 'cancer_lung'
  | 'alzheimers'
  | 'stroke'
  | 'kidney_disease'
  | 'liver_disease';

export interface RiskFactor {
  name: string;
  impact: 'high' | 'medium' | 'low';
  description: string;
  currentValue?: number;
  normalRange?: { min: number; max: number };
  trend?: 'increasing' | 'decreasing' | 'stable';
}

export interface Recommendation {
  id: string;
  category: RecommendationCategory;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  estimatedImpact: number; // 0-1
  difficulty: 'easy' | 'medium' | 'hard';
  timeframe: string; // e.g., "2-4 weeks"
  resources?: Resource[];
  trackingMetrics?: MetricType[];
}

export type RecommendationCategory = 
  | 'nutrition'
  | 'exercise'
  | 'sleep'
  | 'stress_management'
  | 'medication'
  | 'supplements'
  | 'lifestyle'
  | 'medical_checkup';

export interface Resource {
  type: 'article' | 'video' | 'app' | 'book' | 'course' | 'tool';
  title: string;
  url?: string;
  description: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: Date;
  scheduledFor?: Date;
  expiresAt?: Date;
}

export type NotificationType = 
  | 'health_alert'
  | 'risk_warning'
  | 'recommendation'
  | 'device_alert'
  | 'medication_reminder'
  | 'appointment_reminder'
  | 'goal_achievement'
  | 'data_sync'
  | 'emergency';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    requestId: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    timestamp: string;
    requestId: string;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

// Authentication Types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

// Health Score Types
export interface HealthScore {
  userId: string;
  overallScore: number; // 0-100
  categoryScores: {
    cardiovascular: number;
    metabolic: number;
    neurological: number;
    immune: number;
    musculoskeletal: number;
  };
  trends: {
    overall: 'improving' | 'stable' | 'declining';
    cardiovascular: 'improving' | 'stable' | 'declining';
    metabolic: 'improving' | 'stable' | 'declining';
    neurological: 'improving' | 'stable' | 'declining';
    immune: 'improving' | 'stable' | 'declining';
    musculoskeletal: 'improving' | 'stable' | 'declining';
  };
  lastUpdated: Date;
  nextUpdate: Date;
}

// Computer Vision Types
export interface VisionAnalysis {
  id: string;
  userId: string;
  imageType: 'face' | 'eye' | 'tongue' | 'skin';
  imageUrl: string;
  analysis: {
    heartRate?: number;
    oxygenSaturation?: number;
    stressLevel?: number;
    skinCondition?: string;
    eyeCondition?: string;
    tongueCondition?: string;
  };
  confidence: number;
  timestamp: Date;
}

// Export all types
export * from './database';
export * from './ai';
export * from './external';
