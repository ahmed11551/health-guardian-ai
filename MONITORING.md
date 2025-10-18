# Health Guardian AI - Monitoring Guide

## 📊 Monitoring Overview

Comprehensive monitoring strategy for Health Guardian AI covering application performance, infrastructure health, business metrics, and security events.

## 🎯 Monitoring Strategy

### Monitoring Pyramid

```
        /\
       /  \
      /Business\     <- Business metrics and KPIs
     /__________\
    /            \
   /  Application  \ <- Application performance
  /________________\
 /                  \
/    Infrastructure  \ <- System and infrastructure
/____________________\
```

### Monitoring Layers

```yaml
Monitoring Stack:
  Infrastructure:
    - System metrics (CPU, memory, disk, network)
    - Container metrics (Docker, Kubernetes)
    - Database metrics (PostgreSQL, Redis)
    - Cloud metrics (AWS, Azure, GCP)

  Application:
    - API response times
    - Error rates
    - Throughput
    - User experience metrics

  Business:
    - User engagement
    - Health outcomes
    - Revenue metrics
    - Customer satisfaction

  Security:
    - Authentication events
    - Authorization failures
    - Threat detection
    - Compliance metrics
```

## 🛠️ Monitoring Tools

### Core Monitoring Stack

```yaml
Monitoring Tools:
  Metrics Collection:
    - Prometheus (metrics collection)
    - Grafana (visualization)
    - Node Exporter (system metrics)
    - cAdvisor (container metrics)

  Logging:
    - ELK Stack (Elasticsearch, Logstash, Kibana)
    - Fluentd (log forwarding)
    - Filebeat (log shipping)

  APM:
    - New Relic (application performance)
    - DataDog (full-stack monitoring)
    - Sentry (error tracking)

  Alerting:
    - PagerDuty (incident management)
    - Slack (team notifications)
    - Email (critical alerts)

  Uptime:
    - Pingdom (uptime monitoring)
    - UptimeRobot (availability)
    - StatusCake (performance)
```

## 📈 Metrics Collection

### Application Metrics

```typescript
// src/monitoring/metrics.ts
import { register, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';

// Enable default metrics collection
collectDefaultMetrics();

// Custom metrics
export const metrics = {
  // HTTP request metrics
  httpRequestsTotal: new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code']
  }),

  httpRequestDuration: new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.1, 0.5, 1, 2, 5, 10]
  }),

  // Database metrics
  databaseConnections: new Gauge({
    name: 'database_connections_active',
    help: 'Number of active database connections'
  }),

  databaseQueryDuration: new Histogram({
    name: 'database_query_duration_seconds',
    help: 'Duration of database queries in seconds',
    labelNames: ['query_type', 'table'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5]
  }),

  // Health data metrics
  healthMetricsTotal: new Counter({
    name: 'health_metrics_total',
    help: 'Total number of health metrics processed',
    labelNames: ['metric_type', 'source']
  }),

  healthMetricsProcessingDuration: new Histogram({
    name: 'health_metrics_processing_duration_seconds',
    help: 'Duration of health metrics processing in seconds',
    labelNames: ['metric_type', 'source'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5]
  }),

  // AI model metrics
  aiPredictionsTotal: new Counter({
    name: 'ai_predictions_total',
    help: 'Total number of AI predictions generated',
    labelNames: ['model_type', 'prediction_type']
  }),

  aiModelAccuracy: new Gauge({
    name: 'ai_model_accuracy',
    help: 'Accuracy of AI models',
    labelNames: ['model_type', 'prediction_type']
  }),

  aiModelLatency: new Histogram({
    name: 'ai_model_latency_seconds',
    help: 'Latency of AI model predictions in seconds',
    labelNames: ['model_type', 'prediction_type'],
    buckets: [0.1, 0.5, 1, 2, 5, 10, 30]
  }),

  // User metrics
  activeUsers: new Gauge({
    name: 'active_users_total',
    help: 'Number of active users'
  }),

  userRegistrations: new Counter({
    name: 'user_registrations_total',
    help: 'Total number of user registrations',
    labelNames: ['source']
  }),

  userLogins: new Counter({
    name: 'user_logins_total',
    help: 'Total number of user logins',
    labelNames: ['method']
  }),

  // Device metrics
  connectedDevices: new Gauge({
    name: 'connected_devices_total',
    help: 'Number of connected devices',
    labelNames: ['device_type']
  }),

  deviceSyncDuration: new Histogram({
    name: 'device_sync_duration_seconds',
    help: 'Duration of device sync operations in seconds',
    labelNames: ['device_type', 'manufacturer'],
    buckets: [1, 5, 10, 30, 60, 300]
  }),

  // Error metrics
  errorsTotal: new Counter({
    name: 'errors_total',
    help: 'Total number of errors',
    labelNames: ['error_type', 'severity']
  }),

  // Business metrics
  healthScoreAverage: new Gauge({
    name: 'health_score_average',
    help: 'Average health score of users'
  }),

  riskPredictionsTotal: new Counter({
    name: 'risk_predictions_total',
    help: 'Total number of risk predictions generated',
    labelNames: ['risk_type', 'risk_level']
  }),

  recommendationsGenerated: new Counter({
    name: 'recommendations_generated_total',
    help: 'Total number of recommendations generated',
    labelNames: ['recommendation_type', 'priority']
  })
};

// Export metrics registry
export { register };
```

### Metrics Middleware

```typescript
// src/middleware/metrics.ts
import { Request, Response, NextFunction } from 'express';
import { metrics } from '../monitoring/metrics';

export class MetricsMiddleware {
  private static instance: MetricsMiddleware;

  public static getInstance(): MetricsMiddleware {
    if (!MetricsMiddleware.instance) {
      MetricsMiddleware.instance = new MetricsMiddleware();
    }
    return MetricsMiddleware.instance;
  }

  /**
   * HTTP request metrics middleware
   */
  httpMetrics = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();

    // Override res.end to capture metrics
    const originalEnd = res.end;
    res.end = function(chunk?: any, encoding?: any) {
      const duration = (Date.now() - startTime) / 1000;
      const route = req.route?.path || req.path;
      
      // Record metrics
      metrics.httpRequestsTotal.inc({
        method: req.method,
        route: route,
        status_code: res.statusCode.toString()
      });

      metrics.httpRequestDuration.observe({
        method: req.method,
        route: route,
        status_code: res.statusCode.toString()
      }, duration);

      originalEnd.call(this, chunk, encoding);
    };

    next();
  };

  /**
   * Database metrics middleware
   */
  async recordDatabaseMetrics<T>(
    queryType: string,
    table: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await operation();
      const duration = (Date.now() - startTime) / 1000;
      
      metrics.databaseQueryDuration.observe({
        query_type: queryType,
        table: table
      }, duration);
      
      return result;
    } catch (error) {
      const duration = (Date.now() - startTime) / 1000;
      
      metrics.databaseQueryDuration.observe({
        query_type: queryType,
        table: table
      }, duration);
      
      throw error;
    }
  };

  /**
   * Health metrics processing middleware
   */
  async recordHealthMetricsProcessing<T>(
    metricType: string,
    source: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await operation();
      const duration = (Date.now() - startTime) / 1000;
      
      metrics.healthMetricsTotal.inc({
        metric_type: metricType,
        source: source
      });
      
      metrics.healthMetricsProcessingDuration.observe({
        metric_type: metricType,
        source: source
      }, duration);
      
      return result;
    } catch (error) {
      const duration = (Date.now() - startTime) / 1000;
      
      metrics.healthMetricsProcessingDuration.observe({
        metric_type: metricType,
        source: source
      }, duration);
      
      throw error;
    }
  };

  /**
   * AI model metrics middleware
   */
  async recordAIModelMetrics<T>(
    modelType: string,
    predictionType: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await operation();
      const duration = (Date.now() - startTime) / 1000;
      
      metrics.aiPredictionsTotal.inc({
        model_type: modelType,
        prediction_type: predictionType
      });
      
      metrics.aiModelLatency.observe({
        model_type: modelType,
        prediction_type: predictionType
      }, duration);
      
      return result;
    } catch (error) {
      const duration = (Date.now() - startTime) / 1000;
      
      metrics.aiModelLatency.observe({
        model_type: modelType,
        prediction_type: predictionType
      }, duration);
      
      throw error;
    }
  };

  /**
   * Error metrics middleware
   */
  recordError(errorType: string, severity: string): void {
    metrics.errorsTotal.inc({
      error_type: errorType,
      severity: severity
    });
  };

  /**
   * Business metrics middleware
   */
  updateBusinessMetrics(data: {
    healthScoreAverage?: number;
    riskPredictions?: { riskType: string; riskLevel: string }[];
    recommendations?: { type: string; priority: string }[];
  }): void {
    if (data.healthScoreAverage !== undefined) {
      metrics.healthScoreAverage.set(data.healthScoreAverage);
    }

    if (data.riskPredictions) {
      data.riskPredictions.forEach(prediction => {
        metrics.riskPredictionsTotal.inc({
          risk_type: prediction.riskType,
          risk_level: prediction.riskLevel
        });
      });
    }

    if (data.recommendations) {
      data.recommendations.forEach(recommendation => {
        metrics.recommendationsGenerated.inc({
          recommendation_type: recommendation.type,
          priority: recommendation.priority
        });
      });
    }
  };
}
```

## 📊 Grafana Dashboards

### Application Performance Dashboard

```json
{
  "dashboard": {
    "id": null,
    "title": "Health Guardian AI - Application Performance",
    "tags": ["health-guardian", "application", "performance"],
    "timezone": "browser",
    "panels": [
      {
        "id": 1,
        "title": "HTTP Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])",
            "legendFormat": "{{method}} {{route}}"
          }
        ],
        "yAxes": [
          {
            "label": "Requests/sec",
            "min": 0
          }
        ]
      },
      {
        "id": 2,
        "title": "HTTP Request Duration",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "95th percentile"
          },
          {
            "expr": "histogram_quantile(0.50, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "50th percentile"
          }
        ],
        "yAxes": [
          {
            "label": "Duration (seconds)",
            "min": 0
          }
        ]
      },
      {
        "id": 3,
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(errors_total[5m])",
            "legendFormat": "{{error_type}}"
          }
        ],
        "yAxes": [
          {
            "label": "Errors/sec",
            "min": 0
          }
        ]
      },
      {
        "id": 4,
        "title": "Database Query Duration",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(database_query_duration_seconds_bucket[5m]))",
            "legendFormat": "95th percentile"
          }
        ],
        "yAxes": [
          {
            "label": "Duration (seconds)",
            "min": 0
          }
        ]
      }
    ],
    "time": {
      "from": "now-1h",
      "to": "now"
    },
    "refresh": "30s"
  }
}
```

### Infrastructure Dashboard

```json
{
  "dashboard": {
    "id": null,
    "title": "Health Guardian AI - Infrastructure",
    "tags": ["health-guardian", "infrastructure", "system"],
    "timezone": "browser",
    "panels": [
      {
        "id": 1,
        "title": "CPU Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "100 - (avg(rate(node_cpu_seconds_total{mode=\"idle\"}[5m])) * 100)",
            "legendFormat": "CPU Usage %"
          }
        ],
        "yAxes": [
          {
            "label": "Percentage",
            "min": 0,
            "max": 100
          }
        ]
      },
      {
        "id": 2,
        "title": "Memory Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100",
            "legendFormat": "Memory Usage %"
          }
        ],
        "yAxes": [
          {
            "label": "Percentage",
            "min": 0,
            "max": 100
          }
        ]
      },
      {
        "id": 3,
        "title": "Disk Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "100 - ((node_filesystem_avail_bytes * 100) / node_filesystem_size_bytes)",
            "legendFormat": "Disk Usage %"
          }
        ],
        "yAxes": [
          {
            "label": "Percentage",
            "min": 0,
            "max": 100
          }
        ]
      },
      {
        "id": 4,
        "title": "Network Traffic",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(node_network_receive_bytes_total[5m])",
            "legendFormat": "Receive {{device}}"
          },
          {
            "expr": "rate(node_network_transmit_bytes_total[5m])",
            "legendFormat": "Transmit {{device}}"
          }
        ],
        "yAxes": [
          {
            "label": "Bytes/sec",
            "min": 0
          }
        ]
      }
    ],
    "time": {
      "from": "now-1h",
      "to": "now"
    },
    "refresh": "30s"
  }
}
```

### Business Metrics Dashboard

```json
{
  "dashboard": {
    "id": null,
    "title": "Health Guardian AI - Business Metrics",
    "tags": ["health-guardian", "business", "kpi"],
    "timezone": "browser",
    "panels": [
      {
        "id": 1,
        "title": "Active Users",
        "type": "singlestat",
        "targets": [
          {
            "expr": "active_users_total",
            "legendFormat": "Active Users"
          }
        ],
        "valueName": "current"
      },
      {
        "id": 2,
        "title": "User Registrations",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(user_registrations_total[1h])",
            "legendFormat": "Registrations/hour"
          }
        ],
        "yAxes": [
          {
            "label": "Registrations/hour",
            "min": 0
          }
        ]
      },
      {
        "id": 3,
        "title": "Health Score Average",
        "type": "singlestat",
        "targets": [
          {
            "expr": "health_score_average",
            "legendFormat": "Average Health Score"
          }
        ],
        "valueName": "current"
      },
      {
        "id": 4,
        "title": "Risk Predictions",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(risk_predictions_total[1h])",
            "legendFormat": "{{risk_type}} - {{risk_level}}"
          }
        ],
        "yAxes": [
          {
            "label": "Predictions/hour",
            "min": 0
          }
        ]
      },
      {
        "id": 5,
        "title": "Recommendations Generated",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(recommendations_generated_total[1h])",
            "legendFormat": "{{recommendation_type}} - {{priority}}"
          }
        ],
        "yAxes": [
          {
            "label": "Recommendations/hour",
            "min": 0
          }
        ]
      },
      {
        "id": 6,
        "title": "Connected Devices",
        "type": "graph",
        "targets": [
          {
            "expr": "connected_devices_total",
            "legendFormat": "{{device_type}}"
          }
        ],
        "yAxes": [
          {
            "label": "Devices",
            "min": 0
          }
        ]
      }
    ],
    "time": {
      "from": "now-24h",
      "to": "now"
    },
    "refresh": "1m"
  }
}
```

## 🚨 Alerting Rules

### Prometheus Alert Rules

```yaml
# alerts.yml
groups:
  - name: health-guardian-application
    rules:
      - alert: HighErrorRate
        expr: rate(errors_total[5m]) > 0.1
        for: 2m
        labels:
          severity: warning
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }} errors/sec"

      - alert: HighResponseTime
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 2
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High response time detected"
          description: "95th percentile response time is {{ $value }}s"

      - alert: DatabaseConnectionHigh
        expr: database_connections_active > 80
        for: 2m
        labels:
          severity: warning
        annotations:
          summary: "High database connection count"
          description: "Database connections: {{ $value }}"

      - alert: HealthMetricsProcessingSlow
        expr: histogram_quantile(0.95, rate(health_metrics_processing_duration_seconds_bucket[5m])) > 5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Slow health metrics processing"
          description: "95th percentile processing time: {{ $value }}s"

  - name: health-guardian-infrastructure
    rules:
      - alert: HighCPUUsage
        expr: 100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High CPU usage"
          description: "CPU usage is {{ $value }}%"

      - alert: HighMemoryUsage
        expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100 > 85
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High memory usage"
          description: "Memory usage is {{ $value }}%"

      - alert: HighDiskUsage
        expr: 100 - ((node_filesystem_avail_bytes * 100) / node_filesystem_size_bytes) > 90
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High disk usage"
          description: "Disk usage is {{ $value }}%"

      - alert: ServiceDown
        expr: up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Service is down"
          description: "Service {{ $labels.instance }} is down"

  - name: health-guardian-business
    rules:
      - alert: LowUserRegistration
        expr: rate(user_registrations_total[1h]) < 1
        for: 30m
        labels:
          severity: warning
        annotations:
          summary: "Low user registration rate"
          description: "Registration rate is {{ $value }} users/hour"

      - alert: LowHealthScore
        expr: health_score_average < 60
        for: 1h
        labels:
          severity: warning
        annotations:
          summary: "Low average health score"
          description: "Average health score is {{ $value }}"

      - alert: HighRiskPredictions
        expr: rate(risk_predictions_total{risk_level="high"}[1h]) > 10
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "High number of high-risk predictions"
          description: "High-risk predictions: {{ $value }}/hour"

  - name: health-guardian-security
    rules:
      - alert: HighFailedLogins
        expr: rate(user_logins_total{method="failed"}[5m]) > 0.5
        for: 2m
        labels:
          severity: warning
        annotations:
          summary: "High failed login rate"
          description: "Failed login rate: {{ $value }}/sec"

      - alert: SuspiciousActivity
        expr: rate(errors_total{error_type="security"}[5m]) > 0.1
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Suspicious activity detected"
          description: "Security error rate: {{ $value }}/sec"
```

### Alert Manager Configuration

```yaml
# alertmanager.yml
global:
  smtp_smarthost: 'localhost:587'
  smtp_from: 'alerts@healthguardian.ai'

route:
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'web.hook'

receivers:
  - name: 'web.hook'
    webhook_configs:
      - url: 'http://localhost:5001/webhook'
        send_resolved: true

  - name: 'slack'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK'
        channel: '#alerts'
        title: 'Health Guardian AI Alert'
        text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'

  - name: 'email'
    email_configs:
      - to: 'alerts@healthguardian.ai'
        subject: 'Health Guardian AI Alert: {{ .GroupLabels.alertname }}'
        body: |
          {{ range .Alerts }}
          Alert: {{ .Annotations.summary }}
          Description: {{ .Annotations.description }}
          {{ end }}

  - name: 'pagerduty'
    pagerduty_configs:
      - service_key: 'YOUR_PAGERDUTY_SERVICE_KEY'
        description: '{{ .GroupLabels.alertname }}'
        details:
          summary: '{{ .Annotations.summary }}'
          description: '{{ .Annotations.description }}'
```

## 📝 Logging Strategy

### Structured Logging

```typescript
// src/monitoring/logging.ts
import winston from 'winston';
import { Request, Response } from 'express';

export class LoggingService {
  private static instance: LoggingService;
  private logger: winston.Logger;

  public static getInstance(): LoggingService {
    if (!LoggingService.instance) {
      LoggingService.instance = new LoggingService();
    }
    return LoggingService.instance;
  }

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: {
        service: 'health-guardian-api',
        version: process.env.npm_package_version
      },
      transports: [
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error'
        }),
        new winston.transports.File({
          filename: 'logs/combined.log'
        }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ]
    });
  }

  /**
   * Log HTTP request
   */
  logRequest(req: Request, res: Response, duration: number): void {
    this.logger.info('HTTP Request', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: duration,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      userId: req.user?.id,
      requestId: req.headers['x-request-id']
    });
  }

  /**
   * Log HTTP response
   */
  logResponse(req: Request, res: Response, duration: number): void {
    this.logger.info('HTTP Response', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: duration,
      userId: req.user?.id,
      requestId: req.headers['x-request-id']
    });
  }

  /**
   * Log error
   */
  logError(error: Error, context?: any): void {
    this.logger.error('Application Error', {
      message: error.message,
      stack: error.stack,
      context: context
    });
  }

  /**
   * Log security event
   */
  logSecurityEvent(event: {
    type: string;
    severity: string;
    userId?: string;
    ip: string;
    userAgent: string;
    description: string;
    metadata?: any;
  }): void {
    this.logger.warn('Security Event', {
      type: event.type,
      severity: event.severity,
      userId: event.userId,
      ip: event.ip,
      userAgent: event.userAgent,
      description: event.description,
      metadata: event.metadata
    });
  }

  /**
   * Log business event
   */
  logBusinessEvent(event: {
    type: string;
    userId: string;
    data: any;
  }): void {
    this.logger.info('Business Event', {
      type: event.type,
      userId: event.userId,
      data: event.data
    });
  }

  /**
   * Log AI model event
   */
  logAIModelEvent(event: {
    modelType: string;
    predictionType: string;
    accuracy?: number;
    latency: number;
    userId: string;
  }): void {
    this.logger.info('AI Model Event', {
      modelType: event.modelType,
      predictionType: event.predictionType,
      accuracy: event.accuracy,
      latency: event.latency,
      userId: event.userId
    });
  }

  /**
   * Log health metrics event
   */
  logHealthMetricsEvent(event: {
    metricType: string;
    source: string;
    userId: string;
    processingTime: number;
  }): void {
    this.logger.info('Health Metrics Event', {
      metricType: event.metricType,
      source: event.source,
      userId: event.userId,
      processingTime: event.processingTime
    });
  }
}
```

### Log Aggregation

```yaml
# docker-compose.logging.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:7.15.0
    environment:
      - discovery.type=single-node
      - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
    ports:
      - "9200:9200"
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data

  logstash:
    image: docker.elastic.co/logstash/logstash:7.15.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    ports:
      - "5044:5044"
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:7.15.0
    ports:
      - "5601:5601"
    environment:
      - ELASTICSEARCH_HOSTS=http://elasticsearch:9200
    depends_on:
      - elasticsearch

  filebeat:
    image: docker.elastic.co/beats/filebeat:7.15.0
    user: root
    volumes:
      - ./filebeat.yml:/usr/share/filebeat/filebeat.yml
      - /var/lib/docker/containers:/var/lib/docker/containers:ro
      - /var/run/docker.sock:/var/run/docker.sock:ro
    depends_on:
      - logstash

volumes:
  elasticsearch_data:
```

## 🔍 Health Checks

### Application Health Checks

```typescript
// src/monitoring/health.ts
import { Request, Response } from 'express';
import DatabaseService from '../services/DatabaseService';
import RedisService from '../services/RedisService';

export class HealthCheckService {
  private static instance: HealthCheckService;

  public static getInstance(): HealthCheckService {
    if (!HealthCheckService.instance) {
      HealthCheckService.instance = new HealthCheckService();
    }
    return HealthCheckService.instance;
  }

  /**
   * Basic health check
   */
  async basicHealthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    timestamp: string;
    uptime: number;
    version: string;
  }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || 'unknown'
    };
  }

  /**
   * Detailed health check
   */
  async detailedHealthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    timestamp: string;
    uptime: number;
    version: string;
    services: {
      database: {
        status: 'healthy' | 'unhealthy';
        responseTime: number;
        error?: string;
      };
      redis: {
        status: 'healthy' | 'unhealthy';
        responseTime: number;
        error?: string;
      };
      ai: {
        status: 'healthy' | 'unhealthy';
        responseTime: number;
        error?: string;
      };
    };
  }> {
    const startTime = Date.now();
    const services: any = {};

    // Check database
    try {
      const dbStartTime = Date.now();
      await DatabaseService.query('SELECT 1');
      services.database = {
        status: 'healthy',
        responseTime: Date.now() - dbStartTime
      };
    } catch (error) {
      services.database = {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    // Check Redis
    try {
      const redisStartTime = Date.now();
      await RedisService.getInstance().ping();
      services.redis = {
        status: 'healthy',
        responseTime: Date.now() - redisStartTime
      };
    } catch (error) {
      services.redis = {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    // Check AI service
    try {
      const aiStartTime = Date.now();
      // Simple AI health check - could be a lightweight model test
      await this.checkAIService();
      services.ai = {
        status: 'healthy',
        responseTime: Date.now() - aiStartTime
      };
    } catch (error) {
      services.ai = {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    const overallStatus = Object.values(services).every(
      (service: any) => service.status === 'healthy'
    ) ? 'healthy' : 'unhealthy';

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || 'unknown',
      services
    };
  }

  /**
   * Check AI service health
   */
  private async checkAIService(): Promise<void> {
    // This could be a simple model inference test
    // For now, just check if the AI service is responding
    const response = await fetch('http://ai-service:8000/health', {
      method: 'GET',
      timeout: 5000
    });

    if (!response.ok) {
      throw new Error(`AI service health check failed: ${response.status}`);
    }
  }

  /**
   * Health check endpoint handler
   */
  healthCheckHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const health = await this.basicHealthCheck();
      res.status(200).json(health);
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  /**
   * Detailed health check endpoint handler
   */
  detailedHealthCheckHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const health = await this.detailedHealthCheck();
      const statusCode = health.status === 'healthy' ? 200 : 503;
      res.status(statusCode).json(health);
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };
}
```

## 📊 Performance Monitoring

### Performance Metrics

```typescript
// src/monitoring/performance.ts
import { performance } from 'perf_hooks';

export class PerformanceMonitoringService {
  private static instance: PerformanceMonitoringService;

  public static getInstance(): PerformanceMonitoringService {
    if (!PerformanceMonitoringService.instance) {
      PerformanceMonitoringService.instance = new PerformanceMonitoringService();
    }
    return PerformanceMonitoringService.instance;
  }

  /**
   * Measure function execution time
   */
  async measureExecutionTime<T>(
    name: string,
    fn: () => Promise<T>
  ): Promise<{ result: T; duration: number }> {
    const startTime = performance.now();
    
    try {
      const result = await fn();
      const duration = performance.now() - startTime;
      
      this.recordPerformanceMetric(name, duration);
      
      return { result, duration };
    } catch (error) {
      const duration = performance.now() - startTime;
      this.recordPerformanceMetric(name, duration, error);
      throw error;
    }
  }

  /**
   * Record performance metric
   */
  private recordPerformanceMetric(
    name: string,
    duration: number,
    error?: any
  ): void {
    const metric = {
      name,
      duration,
      timestamp: new Date(),
      error: error ? error.message : undefined
    };

    // Send to monitoring system
    this.sendToMonitoring(metric);
  }

  /**
   * Send metric to monitoring system
   */
  private sendToMonitoring(metric: any): void {
    // Implementation depends on the monitoring system
    // Could send to Prometheus, DataDog, New Relic, etc.
  }

  /**
   * Get performance summary
   */
  async getPerformanceSummary(): Promise<{
    averageResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    errorRate: number;
    throughput: number;
  }> {
    // This would typically query the monitoring system
    // For now, return mock data
    return {
      averageResponseTime: 150,
      p95ResponseTime: 500,
      p99ResponseTime: 1000,
      errorRate: 0.01,
      throughput: 1000
    };
  }
}
```

## 🎯 Monitoring Checklist

### Pre-Deployment Monitoring

- [ ] **Metrics Collection**
  - [ ] Prometheus configured
  - [ ] Custom metrics implemented
  - [ ] System metrics collected
  - [ ] Application metrics collected
  - [ ] Business metrics collected

- [ ] **Logging**
  - [ ] Structured logging implemented
  - [ ] Log aggregation configured
  - [ ] Log retention policies set
  - [ ] Log analysis tools configured
  - [ ] Security event logging

- [ ] **Alerting**
  - [ ] Alert rules configured
  - [ ] Alert channels set up
  - [ ] Escalation procedures defined
  - [ ] Alert testing completed
  - [ ] On-call rotation configured

### Runtime Monitoring

- [ ] **Dashboard Monitoring**
  - [ ] Application performance dashboard
  - [ ] Infrastructure dashboard
  - [ ] Business metrics dashboard
  - [ ] Security dashboard
  - [ ] Custom dashboards

- [ ] **Health Checks**
  - [ ] Basic health check endpoint
  - [ ] Detailed health check endpoint
  - [ ] Service dependency checks
  - [ ] External service checks
  - [ ] Automated health monitoring

- [ ] **Performance Monitoring**
  - [ ] Response time monitoring
  - [ ] Throughput monitoring
  - [ ] Error rate monitoring
  - [ ] Resource utilization monitoring
  - [ ] User experience monitoring

### Maintenance & Optimization

- [ ] **Monitoring Maintenance**
  - [ ] Regular metric review
  - [ ] Alert rule optimization
  - [ ] Dashboard updates
  - [ ] Log analysis
  - [ ] Performance optimization

- [ ] **Capacity Planning**
  - [ ] Resource usage trends
  - [ ] Growth projections
  - [ ] Scaling requirements
  - [ ] Cost optimization
  - [ ] Performance benchmarks

---

## 🎯 Monitoring Best Practices

### 1. Metrics
- Collect relevant metrics
- Use appropriate metric types
- Set meaningful thresholds
- Regular metric review
- Clean up unused metrics

### 2. Logging
- Use structured logging
- Include relevant context
- Set appropriate log levels
- Implement log rotation
- Monitor log volume

### 3. Alerting
- Set meaningful thresholds
- Avoid alert fatigue
- Test alert procedures
- Regular alert review
- Clear escalation paths

### 4. Dashboards
- Keep dashboards focused
- Use appropriate visualizations
- Regular dashboard updates
- Share with stakeholders
- Monitor dashboard performance

---

**Remember**: Monitoring is essential for maintaining system health, performance, and reliability. Regular monitoring, alerting, and optimization are key to ensuring a successful production system. For more information, see the main [README.md](README.md) file.