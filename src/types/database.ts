// Database Types
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  ssl: boolean;
  pool: {
    min: number;
    max: number;
    idle: number;
  };
}

export interface QueryResult<T = any> {
  rows: T[];
  rowCount: number;
  command: string;
}

export interface DatabaseTransaction {
  query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

// AI/ML Types
export interface MLModel {
  id: string;
  name: string;
  version: string;
  type: 'classification' | 'regression' | 'time_series' | 'anomaly_detection';
  status: 'training' | 'ready' | 'deployed' | 'deprecated';
  accuracy?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PredictionRequest {
  userId: string;
  modelId: string;
  inputData: Record<string, any>;
  timestamp: Date;
}

export interface PredictionResponse {
  predictionId: string;
  userId: string;
  modelId: string;
  predictions: {
    riskType: string;
    probability: number;
    confidence: number;
    timeline: string;
  }[];
  metadata: {
    processingTime: number;
    modelVersion: string;
    inputFeatures: string[];
  };
  timestamp: Date;
}

export interface ModelTrainingData {
  userId: string;
  features: Record<string, any>;
  labels?: Record<string, any>;
  timestamp: Date;
}

// External API Types
export interface HealthKitData {
  userId: string;
  dataType: string;
  value: number;
  unit: string;
  startDate: Date;
  endDate: Date;
  source: string;
}

export interface GoogleFitData {
  userId: string;
  dataType: string;
  value: number;
  unit: string;
  startTime: Date;
  endTime: Date;
  dataSource: string;
}

export interface WeatherData {
  location: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  temperature: number;
  humidity: number;
  pressure: number;
  uvIndex: number;
  airQuality: {
    pm25: number;
    pm10: number;
    aqi: number;
  };
  timestamp: Date;
}

export interface NutritionData {
  foodId: string;
  name: string;
  calories: number;
  macronutrients: {
    protein: number;
    carbohydrates: number;
    fat: number;
    fiber: number;
  };
  micronutrients: Record<string, number>;
  servingSize: number;
  servingUnit: string;
}

// Error Types
export interface AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  code?: string;
  details?: any;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface DatabaseError extends AppError {
  query?: string;
  parameters?: any[];
}

// Configuration Types
export interface ServerConfig {
  port: number;
  environment: 'development' | 'staging' | 'production';
  cors: {
    origin: string[];
    credentials: boolean;
  };
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
  bcrypt: {
    rounds: number;
  };
}

export interface ExternalServiceConfig {
  appleHealthKit: {
    apiKey: string;
    baseUrl: string;
  };
  googleFit: {
    apiKey: string;
    baseUrl: string;
  };
  openWeather: {
    apiKey: string;
    baseUrl: string;
  };
  openAI: {
    apiKey: string;
    baseUrl: string;
  };
}

// Event Types
export interface HealthEvent {
  id: string;
  userId: string;
  eventType: 'metric_update' | 'risk_assessment' | 'recommendation' | 'alert' | 'goal_achieved';
  data: Record<string, any>;
  timestamp: Date;
  processed: boolean;
}

export interface SystemEvent {
  id: string;
  eventType: 'user_registered' | 'device_connected' | 'model_trained' | 'error_occurred';
  data: Record<string, any>;
  timestamp: Date;
  severity: 'info' | 'warning' | 'error' | 'critical';
}

// Cache Types
export interface CacheConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
  ttl: number; // default TTL in seconds
}

export interface CacheEntry<T = any> {
  key: string;
  value: T;
  ttl: number;
  createdAt: Date;
  expiresAt: Date;
}

// File Upload Types
export interface FileUpload {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination: string;
  filename: string;
  path: string;
}

export interface ImageAnalysisRequest {
  userId: string;
  imageType: 'face' | 'eye' | 'tongue' | 'skin';
  imageFile: FileUpload;
  metadata?: Record<string, any>;
}

// WebSocket Types
export interface WebSocketMessage {
  type: 'health_update' | 'risk_alert' | 'recommendation' | 'emergency' | 'device_status';
  userId: string;
  data: any;
  timestamp: Date;
}

export interface WebSocketConnection {
  id: string;
  userId?: string;
  connectedAt: Date;
  lastActivity: Date;
  rooms: string[];
}
