# Health Guardian AI - API Documentation

## 🚀 API Overview

The Health Guardian AI API provides comprehensive endpoints for managing health data, user authentication, device integration, and AI-powered health insights.

## 📋 Table of Contents

- [Authentication](#authentication)
- [User Management](#user-management)
- [Health Data](#health-data)
- [Device Management](#device-management)
- [AI Services](#ai-services)
- [Notifications](#notifications)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [SDKs](#sdks)

## 🔐 Authentication

### Overview

The API uses JWT (JSON Web Tokens) for authentication. All protected endpoints require a valid JWT token in the Authorization header.

### Authentication Flow

1. **Register** - Create a new user account
2. **Login** - Authenticate and receive tokens
3. **Refresh** - Get new access token using refresh token
4. **Logout** - Invalidate tokens

### Headers

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

### Endpoints

#### Register User

```http
POST /api/v1/auth/register
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe",
  "dateOfBirth": "1990-01-01",
  "gender": "male",
  "height": 180,
  "weight": 75,
  "bloodType": "O+",
  "phoneNumber": "+1234567890",
  "emergencyContact": {
    "name": "Jane Doe",
    "relationship": "Spouse",
    "phoneNumber": "+1234567891"
  },
  "preferences": {
    "notifications": {
      "email": true,
      "push": true,
      "sms": false,
      "emergency": true
    },
    "privacy": {
      "shareDataWithFamily": false,
      "shareDataWithDoctors": true,
      "anonymousAnalytics": true
    },
    "units": {
      "weight": "kg",
      "height": "cm",
      "temperature": "celsius"
    },
    "language": "en"
  },
  "acceptTerms": true,
  "acceptPrivacy": true
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-123",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "dateOfBirth": "1990-01-01",
      "gender": "male",
      "height": 180,
      "weight": 75,
      "bloodType": "O+",
      "phoneNumber": "+1234567890",
      "emergencyContact": {
        "name": "Jane Doe",
        "relationship": "Spouse",
        "phoneNumber": "+1234567891"
      },
      "preferences": {
        "notifications": {
          "email": true,
          "push": true,
          "sms": false,
          "emergency": true
        },
        "privacy": {
          "shareDataWithFamily": false,
          "shareDataWithDoctors": true,
          "anonymousAnalytics": true
        },
        "units": {
          "weight": "kg",
          "height": "cm",
          "temperature": "celsius"
        },
        "language": "en"
      },
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "expiresIn": 3600,
      "tokenType": "Bearer"
    }
  }
}
```

#### Login User

```http
POST /api/v1/auth/login
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "rememberMe": false
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-123",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "dateOfBirth": "1990-01-01",
      "gender": "male",
      "height": 180,
      "weight": 75,
      "bloodType": "O+",
      "phoneNumber": "+1234567890",
      "emergencyContact": {
        "name": "Jane Doe",
        "relationship": "Spouse",
        "phoneNumber": "+1234567891"
      },
      "preferences": {
        "notifications": {
          "email": true,
          "push": true,
          "sms": false,
          "emergency": true
        },
        "privacy": {
          "shareDataWithFamily": false,
          "shareDataWithDoctors": true,
          "anonymousAnalytics": true
        },
        "units": {
          "weight": "kg",
          "height": "cm",
          "temperature": "celsius"
        },
        "language": "en"
      },
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "expiresIn": 3600,
      "tokenType": "Bearer"
    }
  }
}
```

#### Refresh Token

```http
POST /api/v1/auth/refresh
```

**Request Body:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 3600,
    "tokenType": "Bearer"
  }
}
```

#### Logout

```http
POST /api/v1/auth/logout
```

**Request Body:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**

```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

## 👤 User Management

### Get User Profile

```http
GET /api/v1/user/profile
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-123",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "dateOfBirth": "1990-01-01",
      "gender": "male",
      "height": 180,
      "weight": 75,
      "bloodType": "O+",
      "phoneNumber": "+1234567890",
      "emergencyContact": {
        "name": "Jane Doe",
        "relationship": "Spouse",
        "phoneNumber": "+1234567891"
      },
      "preferences": {
        "notifications": {
          "email": true,
          "push": true,
          "sms": false,
          "emergency": true
        },
        "privacy": {
          "shareDataWithFamily": false,
          "shareDataWithDoctors": true,
          "anonymousAnalytics": true
        },
        "units": {
          "weight": "kg",
          "height": "cm",
          "temperature": "celsius"
        },
        "language": "en"
      },
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Update User Profile

```http
PUT /api/v1/user/profile
```

**Request Body:**

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "height": 180,
  "weight": 75,
  "bloodType": "O+",
  "phoneNumber": "+1234567890",
  "emergencyContact": {
    "name": "Jane Doe",
    "relationship": "Spouse",
    "phoneNumber": "+1234567891"
  },
  "preferences": {
    "notifications": {
      "email": true,
      "push": true,
      "sms": false,
      "emergency": true
    },
    "privacy": {
      "shareDataWithFamily": false,
      "shareDataWithDoctors": true,
      "anonymousAnalytics": true
    },
    "units": {
      "weight": "kg",
      "height": "cm",
      "temperature": "celsius"
    },
    "language": "en"
  }
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-123",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "dateOfBirth": "1990-01-01",
      "gender": "male",
      "height": 180,
      "weight": 75,
      "bloodType": "O+",
      "phoneNumber": "+1234567890",
      "emergencyContact": {
        "name": "Jane Doe",
        "relationship": "Spouse",
        "phoneNumber": "+1234567891"
      },
      "preferences": {
        "notifications": {
          "email": true,
          "push": true,
          "sms": false,
          "emergency": true
        },
        "privacy": {
          "shareDataWithFamily": false,
          "shareDataWithDoctors": true,
          "anonymousAnalytics": true
        },
        "units": {
          "weight": "kg",
          "height": "cm",
          "temperature": "celsius"
        },
        "language": "en"
      },
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Change Password

```http
PUT /api/v1/user/password
```

**Request Body:**

```json
{
  "currentPassword": "CurrentPassword123!",
  "newPassword": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

### Delete Account

```http
DELETE /api/v1/user/account
```

**Request Body:**

```json
{
  "password": "CurrentPassword123!",
  "reason": "No longer needed"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Account deleted successfully"
}
```

## 🏥 Health Data

### Add Health Metric

```http
POST /api/v1/health/metrics
```

**Request Body:**

```json
{
  "metricType": "heart_rate",
  "value": 72,
  "unit": "bpm",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "source": "manual_entry",
  "metadata": {
    "notes": "Measured after exercise",
    "location": "home"
  },
  "quality": "high"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "metric": {
      "id": "metric-123",
      "userId": "user-123",
      "deviceId": null,
      "metricType": "heart_rate",
      "value": 72,
      "unit": "bpm",
      "timestamp": "2024-01-01T12:00:00.000Z",
      "source": "manual_entry",
      "metadata": {
        "notes": "Measured after exercise",
        "location": "home"
      },
      "quality": "high",
      "createdAt": "2024-01-01T12:00:00.000Z",
      "updatedAt": "2024-01-01T12:00:00.000Z"
    }
  }
}
```

### Get Health Metrics

```http
GET /api/v1/health/metrics?metricType=heart_rate&startDate=2024-01-01&endDate=2024-01-31&limit=100&offset=0
```

**Query Parameters:**

- `metricType` (optional) - Filter by metric type
- `startDate` (optional) - Start date (ISO 8601)
- `endDate` (optional) - End date (ISO 8601)
- `limit` (optional) - Number of records to return (default: 100, max: 1000)
- `offset` (optional) - Number of records to skip (default: 0)

**Response:**

```json
{
  "success": true,
  "data": {
    "metrics": [
      {
        "id": "metric-123",
        "userId": "user-123",
        "deviceId": null,
        "metricType": "heart_rate",
        "value": 72,
        "unit": "bpm",
        "timestamp": "2024-01-01T12:00:00.000Z",
        "source": "manual_entry",
        "metadata": {
          "notes": "Measured after exercise",
          "location": "home"
        },
        "quality": "high",
        "createdAt": "2024-01-01T12:00:00.000Z",
        "updatedAt": "2024-01-01T12:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 1,
      "limit": 100,
      "offset": 0,
      "hasMore": false
    }
  }
}
```

### Get Health Summary

```http
GET /api/v1/health/summary?startDate=2024-01-01&endDate=2024-01-31
```

**Query Parameters:**

- `startDate` (optional) - Start date (ISO 8601)
- `endDate` (optional) - End date (ISO 8601)

**Response:**

```json
{
  "success": true,
  "data": {
    "summary": {
      "heartRate": {
        "average": 72,
        "min": 60,
        "max": 85,
        "count": 30
      },
      "bloodPressure": {
        "systolic": {
          "average": 120,
          "min": 110,
          "max": 130,
          "count": 15
        },
        "diastolic": {
          "average": 80,
          "min": 70,
          "max": 90,
          "count": 15
        }
      },
      "weight": {
        "average": 75,
        "min": 74,
        "max": 76,
        "count": 7
      },
      "steps": {
        "average": 8500,
        "min": 5000,
        "max": 12000,
        "count": 30
      }
    }
  }
}
```

### Get Health Trends

```http
GET /api/v1/health/trends?metricType=heart_rate&period=7d
```

**Query Parameters:**

- `metricType` (required) - Metric type to analyze
- `period` (optional) - Time period (1d, 7d, 30d, 90d, 1y)

**Response:**

```json
{
  "success": true,
  "data": {
    "trends": {
      "metricType": "heart_rate",
      "period": "7d",
      "trend": "stable",
      "change": 0.5,
      "changePercent": 0.7,
      "data": [
        {
          "date": "2024-01-01",
          "value": 72,
          "unit": "bpm"
        },
        {
          "date": "2024-01-02",
          "value": 73,
          "unit": "bpm"
        }
      ],
      "insights": [
        "Heart rate is within normal range",
        "Slight increase over the past week"
      ]
    }
  }
}
```

### Get Risk Assessment

```http
GET /api/v1/health/risks
```

**Response:**

```json
{
  "success": true,
  "data": {
    "risks": [
      {
        "id": "risk-123",
        "userId": "user-123",
        "riskType": "cardiovascular",
        "riskLevel": "low",
        "probability": 0.15,
        "timeframe": "2y",
        "factors": [
          {
            "factor": "age",
            "impact": "moderate",
            "description": "Age 34 increases cardiovascular risk"
          },
          {
            "factor": "blood_pressure",
            "impact": "low",
            "description": "Blood pressure within normal range"
          }
        ],
        "recommendations": [
          {
            "type": "lifestyle",
            "priority": "medium",
            "description": "Maintain regular exercise routine",
            "action": "Continue current exercise program"
          }
        ],
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

## 📱 Device Management

### Register Device

```http
POST /api/v1/device
```

**Request Body:**

```json
{
  "name": "Apple Watch Series 8",
  "type": "smartwatch",
  "manufacturer": "Apple",
  "model": "Series 8",
  "serialNumber": "ABC123456789",
  "firmwareVersion": "9.0.1",
  "settings": {
    "syncInterval": 5,
    "dataRetention": 365,
    "alertsEnabled": true,
    "batteryAlerts": true,
    "customSettings": {
      "heartRateMonitoring": true,
      "sleepTracking": true,
      "activityTracking": true
    }
  }
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "device": {
      "id": "device-123",
      "userId": "user-123",
      "name": "Apple Watch Series 8",
      "type": "smartwatch",
      "manufacturer": "Apple",
      "model": "Series 8",
      "serialNumber": "ABC123456789",
      "firmwareVersion": "9.0.1",
      "isConnected": true,
      "lastSyncAt": "2024-01-01T12:00:00.000Z",
      "batteryLevel": 85,
      "settings": {
        "syncInterval": 5,
        "dataRetention": 365,
        "alertsEnabled": true,
        "batteryAlerts": true,
        "customSettings": {
          "heartRateMonitoring": true,
          "sleepTracking": true,
          "activityTracking": true
        }
      },
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Get Devices

```http
GET /api/v1/device
```

**Response:**

```json
{
  "success": true,
  "data": {
    "devices": [
      {
        "id": "device-123",
        "userId": "user-123",
        "name": "Apple Watch Series 8",
        "type": "smartwatch",
        "manufacturer": "Apple",
        "model": "Series 8",
        "serialNumber": "ABC123456789",
        "firmwareVersion": "9.0.1",
        "isConnected": true,
        "lastSyncAt": "2024-01-01T12:00:00.000Z",
        "batteryLevel": 85,
        "settings": {
          "syncInterval": 5,
          "dataRetention": 365,
          "alertsEnabled": true,
          "batteryAlerts": true,
          "customSettings": {
            "heartRateMonitoring": true,
            "sleepTracking": true,
            "activityTracking": true
          }
        },
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Update Device Settings

```http
PUT /api/v1/device/:deviceId/settings
```

**Request Body:**

```json
{
  "syncInterval": 10,
  "dataRetention": 180,
  "alertsEnabled": false,
  "batteryAlerts": true,
  "customSettings": {
    "heartRateMonitoring": true,
    "sleepTracking": false,
    "activityTracking": true
  }
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "device": {
      "id": "device-123",
      "userId": "user-123",
      "name": "Apple Watch Series 8",
      "type": "smartwatch",
      "manufacturer": "Apple",
      "model": "Series 8",
      "serialNumber": "ABC123456789",
      "firmwareVersion": "9.0.1",
      "isConnected": true,
      "lastSyncAt": "2024-01-01T12:00:00.000Z",
      "batteryLevel": 85,
      "settings": {
        "syncInterval": 10,
        "dataRetention": 180,
        "alertsEnabled": false,
        "batteryAlerts": true,
        "customSettings": {
          "heartRateMonitoring": true,
          "sleepTracking": false,
          "activityTracking": true
        }
      },
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Sync Device Data

```http
POST /api/v1/device/:deviceId/sync
```

**Response:**

```json
{
  "success": true,
  "data": {
    "sync": {
      "deviceId": "device-123",
      "syncId": "sync-123",
      "status": "in_progress",
      "startedAt": "2024-01-01T12:00:00.000Z",
      "estimatedCompletion": "2024-01-01T12:05:00.000Z"
    }
  }
}
```

### Get Sync Status

```http
GET /api/v1/device/:deviceId/sync/:syncId
```

**Response:**

```json
{
  "success": true,
  "data": {
    "sync": {
      "deviceId": "device-123",
      "syncId": "sync-123",
      "status": "completed",
      "startedAt": "2024-01-01T12:00:00.000Z",
      "completedAt": "2024-01-01T12:03:00.000Z",
      "metricsSynced": 150,
      "errors": []
    }
  }
}
```

## 🤖 AI Services

### Get AI Predictions

```http
GET /api/v1/ai/predictions
```

**Response:**

```json
{
  "success": true,
  "data": {
    "predictions": [
      {
        "id": "prediction-123",
        "userId": "user-123",
        "predictionType": "health_risk",
        "target": "cardiovascular_disease",
        "probability": 0.15,
        "timeframe": "2y",
        "confidence": 0.85,
        "factors": [
          {
            "factor": "age",
            "weight": 0.3,
            "value": 34,
            "impact": "moderate"
          },
          {
            "factor": "blood_pressure",
            "weight": 0.4,
            "value": 120,
            "impact": "low"
          }
        ],
        "recommendations": [
          {
            "type": "lifestyle",
            "priority": "high",
            "description": "Maintain regular exercise routine",
            "action": "Continue current exercise program",
            "expectedImpact": "moderate"
          }
        ],
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Get AI Recommendations

```http
GET /api/v1/ai/recommendations
```

**Response:**

```json
{
  "success": true,
  "data": {
    "recommendations": [
      {
        "id": "recommendation-123",
        "userId": "user-123",
        "type": "lifestyle",
        "category": "exercise",
        "priority": "high",
        "title": "Increase Daily Steps",
        "description": "Your daily step count is below the recommended 10,000 steps",
        "action": "Take a 30-minute walk during lunch break",
        "expectedImpact": "moderate",
        "timeframe": "immediate",
        "resources": [
          {
            "type": "article",
            "title": "Benefits of Walking",
            "url": "https://example.com/walking-benefits"
          }
        ],
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Get AI Insights

```http
GET /api/v1/ai/insights
```

**Response:**

```json
{
  "success": true,
  "data": {
    "insights": [
      {
        "id": "insight-123",
        "userId": "user-123",
        "type": "trend",
        "metric": "heart_rate",
        "title": "Heart Rate Trend Analysis",
        "description": "Your heart rate has been stable over the past month",
        "data": {
          "trend": "stable",
          "change": 0.5,
          "changePercent": 0.7,
          "average": 72,
          "min": 60,
          "max": 85
        },
        "confidence": 0.9,
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

## 🔔 Notifications

### Get Notifications

```http
GET /api/v1/notifications
```

**Response:**

```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notification-123",
        "userId": "user-123",
        "type": "health_alert",
        "title": "High Heart Rate Alert",
        "message": "Your heart rate is above normal range",
        "priority": "high",
        "isRead": false,
        "metadata": {
          "metricType": "heart_rate",
          "value": 95,
          "unit": "bpm",
          "threshold": 90
        },
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Mark Notification as Read

```http
PUT /api/v1/notifications/:notificationId/read
```

**Response:**

```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

### Mark All Notifications as Read

```http
PUT /api/v1/notifications/read-all
```

**Response:**

```json
{
  "success": true,
  "message": "All notifications marked as read"
}
```

## ❌ Error Handling

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ],
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "req-123"
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Input validation failed |
| `AUTHENTICATION_ERROR` | 401 | Authentication required or failed |
| `AUTHORIZATION_ERROR` | 403 | Insufficient permissions |
| `NOT_FOUND_ERROR` | 404 | Resource not found |
| `CONFLICT_ERROR` | 409 | Resource conflict (e.g., duplicate email) |
| `RATE_LIMIT_ERROR` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Internal server error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable |

### Common Error Scenarios

#### Validation Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters long"
      }
    ],
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "req-123"
  }
}
```

#### Authentication Error

```json
{
  "success": false,
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "Invalid credentials",
    "details": [],
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "req-123"
  }
}
```

#### Rate Limit Error

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_ERROR",
    "message": "Rate limit exceeded",
    "details": [
      {
        "field": "limit",
        "message": "100 requests per hour"
      },
      {
        "field": "resetTime",
        "message": "2024-01-01T01:00:00.000Z"
      }
    ],
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "req-123"
  }
}
```

## 🚦 Rate Limiting

### Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| Authentication | 10 requests | 1 hour |
| Health Metrics | 1000 requests | 1 hour |
| Device Sync | 10 requests | 1 hour |
| AI Predictions | 100 requests | 1 hour |
| General API | 1000 requests | 1 hour |

### Rate Limit Headers

```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640995200
```

### Rate Limit Exceeded Response

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_ERROR",
    "message": "Rate limit exceeded",
    "details": [
      {
        "field": "limit",
        "message": "1000 requests per hour"
      },
      {
        "field": "resetTime",
        "message": "2024-01-01T01:00:00.000Z"
      }
    ],
    "timestamp": "2024-01-01T00:00:00.000Z",
    "requestId": "req-123"
  }
}
```

## 📚 SDKs

### JavaScript/TypeScript SDK

```typescript
import { HealthGuardianClient } from '@healthguardian/sdk';

const client = new HealthGuardianClient({
  apiKey: 'your-api-key',
  baseUrl: 'https://api.healthguardian.ai'
});

// Register user
const user = await client.auth.register({
  email: 'user@example.com',
  password: 'SecurePassword123!',
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '1990-01-01',
  gender: 'male',
  acceptTerms: true,
  acceptPrivacy: true
});

// Add health metric
const metric = await client.health.addMetric({
  metricType: 'heart_rate',
  value: 72,
  unit: 'bpm',
  timestamp: new Date(),
  source: 'manual_entry'
});

// Get AI predictions
const predictions = await client.ai.getPredictions();
```

### Python SDK

```python
from healthguardian import HealthGuardianClient

client = HealthGuardianClient(
    api_key='your-api-key',
    base_url='https://api.healthguardian.ai'
)

# Register user
user = client.auth.register(
    email='user@example.com',
    password='SecurePassword123!',
    first_name='John',
    last_name='Doe',
    date_of_birth='1990-01-01',
    gender='male',
    accept_terms=True,
    accept_privacy=True
)

# Add health metric
metric = client.health.add_metric(
    metric_type='heart_rate',
    value=72,
    unit='bpm',
    timestamp=datetime.now(),
    source='manual_entry'
)

# Get AI predictions
predictions = client.ai.get_predictions()
```

### Swift SDK

```swift
import HealthGuardianSDK

let client = HealthGuardianClient(
    apiKey: "your-api-key",
    baseURL: URL(string: "https://api.healthguardian.ai")!
)

// Register user
let user = try await client.auth.register(
    email: "user@example.com",
    password: "SecurePassword123!",
    firstName: "John",
    lastName: "Doe",
    dateOfBirth: "1990-01-01",
    gender: "male",
    acceptTerms: true,
    acceptPrivacy: true
)

// Add health metric
let metric = try await client.health.addMetric(
    metricType: "heart_rate",
    value: 72,
    unit: "bpm",
    timestamp: Date(),
    source: "manual_entry"
)

// Get AI predictions
let predictions = try await client.ai.getPredictions()
```

## 🔧 Development

### Local Development

```bash
# Start development server
npm run dev

# Run tests
npm test

# Run linting
npm run lint

# Build for production
npm run build
```

### Environment Variables

```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=health_guardian
DB_USER=postgres
DB_PASSWORD=password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=3600
JWT_REFRESH_EXPIRES_IN=604800

# API Keys
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
```

### Testing

```bash
# Run unit tests
npm run test:unit

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e

# Run all tests
npm test
```

---

## 🎯 API Checklist

### Authentication

- [ ] **JWT Implementation**
  - [ ] Access token generation
  - [ ] Refresh token generation
  - [ ] Token validation
  - [ ] Token expiration handling

- [ ] **Security**
  - [ ] Password hashing (bcrypt)
  - [ ] Rate limiting
  - [ ] Input validation
  - [ ] SQL injection prevention

### User Management

- [ ] **User Operations**
  - [ ] User registration
  - [ ] User login
  - [ ] User profile management
  - [ ] Password change
  - [ ] Account deletion

- [ ] **Data Validation**
  - [ ] Email format validation
  - [ ] Password strength validation
  - [ ] Required field validation
  - [ ] Data type validation

### Health Data

- [ ] **Health Metrics**
  - [ ] Add health metric
  - [ ] Get health metrics
  - [ ] Update health metric
  - [ ] Delete health metric

- [ ] **Health Analysis**
  - [ ] Health summary
  - [ ] Health trends
  - [ ] Risk assessment
  - [ ] Anomaly detection

### Device Management

- [ ] **Device Operations**
  - [ ] Device registration
  - [ ] Device settings
  - [ ] Device sync
  - [ ] Device status

- [ ] **Data Sync**
  - [ ] Sync status tracking
  - [ ] Error handling
  - [ ] Retry logic
  - [ ] Data validation

### AI Services

- [ ] **AI Predictions**
  - [ ] Risk prediction
  - [ ] Health trend analysis
  - [ ] Anomaly detection
  - [ ] Recommendation generation

- [ ] **AI Insights**
  - [ ] Health insights
  - [ ] Trend analysis
  - [ ] Pattern recognition
  - [ ] Predictive analytics

---

**Remember**: The API is designed to be RESTful, secure, and scalable. Always validate input data, handle errors gracefully, and provide clear error messages. For more information, see the main [README.md](README.md) file.