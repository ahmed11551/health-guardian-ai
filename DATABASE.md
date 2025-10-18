# Health Guardian AI - Database Guide

## 🗄️ Database Overview

Comprehensive database management guide for Health Guardian AI PostgreSQL database covering schema, migrations, queries, and maintenance.

## 📊 Database Schema

### Core Tables

```yaml
Core Tables:
  Users:
    - users (user profiles and authentication)
    - user_roles (role-based access control)
    - family_members (family relationships)
    - doctor_patients (doctor-patient relationships)

  Health Data:
    - health_metrics (all health measurements)
    - risk_assessments (AI risk predictions)
    - ai_predictions (ML model predictions)
    - health_insights (derived health insights)

  Devices:
    - devices (connected health devices)
    - device_sync_logs (sync operation logs)

  Recommendations:
    - recommendations (personalized health recommendations)
    - notifications (user notifications)

  Medical:
    - medical_records (medical documentation)
    - vision_analysis (computer vision analysis)

  System:
    - audit_logs (system audit trail)
    - security_events (security monitoring)
```

### Data Types

```sql
-- Custom ENUM types
user_gender: 'male', 'female', 'other', 'prefer_not_to_say'
blood_type: 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'
device_type: 'smartwatch', 'smart_scale', 'blood_pressure_monitor', 'glucose_monitor', 'sleep_tracker', 'fitness_tracker', 'thermometer', 'pulse_oximeter', 'other'
metric_type: 'heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'weight', 'height', 'steps', 'calories_burned', 'sleep_duration', 'sleep_quality', 'glucose', 'oxygen_saturation', 'temperature', 'respiratory_rate', 'stress_level', 'mood', 'energy_level', 'pain_level', 'blood_pressure_mean', 'heart_rate_variability', 'vo2_max', 'body_fat_percentage', 'muscle_mass', 'bone_density', 'hydration_level', 'other'
data_source: 'manual_entry', 'apple_healthkit', 'google_fit', 'fitbit', 'samsung_health', 'garmin', 'oura', 'withings', 'polar', 'suunto', 'xiaomi', 'huawei', 'other'
data_quality: 'high', 'medium', 'low', 'unknown'
risk_level: 'low', 'moderate', 'high', 'critical'
risk_type: 'cardiovascular', 'diabetes', 'hypertension', 'obesity', 'sleep_disorder', 'mental_health', 'respiratory', 'metabolic', 'other'
recommendation_type: 'lifestyle', 'medical', 'nutrition', 'exercise', 'sleep', 'medication', 'monitoring', 'emergency'
recommendation_priority: 'low', 'medium', 'high', 'urgent'
notification_type: 'health_alert', 'reminder', 'achievement', 'recommendation', 'system', 'emergency'
notification_priority: 'low', 'medium', 'high', 'critical'
user_role: 'user', 'premium_user', 'family_admin', 'doctor', 'admin', 'super_admin'
family_relationship: 'spouse', 'parent', 'child', 'sibling', 'grandparent', 'grandchild', 'other'
sync_status: 'pending', 'in_progress', 'completed', 'failed', 'cancelled'
```

## 🚀 Database Setup

### Prerequisites

```bash
# Install PostgreSQL 15+
sudo apt-get install postgresql postgresql-contrib

# Install required extensions
sudo -u postgres psql -c "CREATE EXTENSION IF NOT EXISTS 'uuid-ossp';"
sudo -u postgres psql -c "CREATE EXTENSION IF NOT EXISTS 'pgcrypto';"
sudo -u postgres psql -c "CREATE EXTENSION IF NOT EXISTS 'pg_trgm';"
```

### Environment Variables

```bash
# Database configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=health_guardian
DB_USER=health_guardian
DB_PASSWORD=health_guardian_password
DB_SSL=false
DB_MAX_CONNECTIONS=20
DB_CONNECTION_TIMEOUT=30000
DB_QUERY_TIMEOUT=60000
DB_POOL_SIZE=10
DB_RETRY_ATTEMPTS=3
DB_RETRY_DELAY=1000

# Redis configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# ClickHouse configuration
CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=
CLICKHOUSE_DB=health_guardian_analytics
```

### Initial Setup

```bash
# Make script executable
chmod +x scripts/db-init.sh

# Initialize database
./scripts/db-init.sh init

# Verify setup
./scripts/db-init.sh verify

# Show statistics
./scripts/db-init.sh stats
```

## 📝 Migrations

### Migration Structure

```
database/
├── schema.sql                 # Complete schema
├── migrations/
│   ├── 001_initial_schema.sql # Initial schema creation
│   ├── 002_sample_data.sql    # Sample data insertion
│   └── 003_add_indexes.sql    # Additional indexes
├── queries.sql                # Common queries
└── backups/                   # Database backups
```

### Running Migrations

```bash
# Run all pending migrations
./scripts/db-init.sh migrate

# Check migration status
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT * FROM migrations ORDER BY executed_at;"
```

### Creating New Migrations

```sql
-- Example: 003_add_indexes.sql
-- Migration 003: Add additional indexes
-- Created: 2024-01-02
-- Description: Add performance indexes

-- Add composite indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_health_metrics_user_type_timestamp 
ON health_metrics(user_id, metric_type, timestamp);

CREATE INDEX IF NOT EXISTS idx_health_metrics_user_timestamp_type 
ON health_metrics(user_id, timestamp, metric_type);

-- Add partial indexes for active records
CREATE INDEX IF NOT EXISTS idx_users_active_email 
ON users(email) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_devices_connected_user 
ON devices(user_id) WHERE is_connected = true;

-- Add indexes for JSONB fields
CREATE INDEX IF NOT EXISTS idx_health_metrics_metadata_gin 
ON health_metrics USING GIN(metadata);

CREATE INDEX IF NOT EXISTS idx_users_preferences_gin 
ON users USING GIN(preferences);
```

## 🔍 Common Queries

### User Management

```sql
-- Get user with roles
SELECT 
    u.*,
    array_agg(ur.role) as roles
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.user_id
WHERE u.id = $1 AND u.is_active = true
GROUP BY u.id;

-- Get user health summary
SELECT 
    u.id,
    u.email,
    u.first_name,
    u.last_name,
    COUNT(hm.id) as total_metrics,
    MAX(hm.timestamp) as last_metric_date,
    COUNT(DISTINCT d.id) as connected_devices,
    COUNT(r.id) as active_risks,
    COUNT(n.id) as unread_notifications
FROM users u
LEFT JOIN health_metrics hm ON u.id = hm.user_id
LEFT JOIN devices d ON u.id = d.user_id AND d.is_connected = true
LEFT JOIN risk_assessments r ON u.id = r.user_id AND r.risk_level IN ('moderate', 'high', 'critical')
LEFT JOIN notifications n ON u.id = n.user_id AND n.is_read = false
WHERE u.id = $1 AND u.is_active = true
GROUP BY u.id, u.email, u.first_name, u.last_name;
```

### Health Metrics

```sql
-- Get health metrics with device info
SELECT 
    hm.*,
    d.name as device_name,
    d.type as device_type
FROM health_metrics hm
LEFT JOIN devices d ON hm.device_id = d.id
WHERE hm.user_id = $1
ORDER BY hm.timestamp DESC
LIMIT $2 OFFSET $3;

-- Get health metrics summary
SELECT 
    metric_type,
    COUNT(*) as count,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value
FROM health_metrics
WHERE user_id = $1
GROUP BY metric_type
ORDER BY metric_type;

-- Get health trends
SELECT 
    DATE(timestamp) as date,
    metric_type,
    AVG(value) as avg_value,
    COUNT(*) as count
FROM health_metrics
WHERE user_id = $1 
    AND metric_type = $2
    AND timestamp >= $3
GROUP BY DATE(timestamp), metric_type
ORDER BY date;
```

### Risk Assessments

```sql
-- Get user risk assessments
SELECT 
    ra.*,
    u.first_name,
    u.last_name
FROM risk_assessments ra
JOIN users u ON ra.user_id = u.id
WHERE ra.user_id = $1
ORDER BY ra.created_at DESC;

-- Get high-risk assessments
SELECT 
    ra.*,
    u.first_name,
    u.last_name,
    u.email,
    u.phone_number
FROM risk_assessments ra
JOIN users u ON ra.user_id = u.id
WHERE ra.risk_level IN ('high', 'critical')
ORDER BY ra.probability DESC, ra.created_at DESC;
```

### Device Management

```sql
-- Get user devices with metrics
SELECT 
    d.*,
    COUNT(hm.id) as total_metrics,
    MAX(hm.timestamp) as last_metric_date
FROM devices d
LEFT JOIN health_metrics hm ON d.id = hm.device_id
WHERE d.user_id = $1
GROUP BY d.id
ORDER BY d.created_at DESC;

-- Get device sync status
SELECT 
    d.*,
    dsl.status as last_sync_status,
    dsl.started_at as last_sync_started,
    dsl.completed_at as last_sync_completed,
    dsl.metrics_synced as last_sync_count
FROM devices d
LEFT JOIN device_sync_logs dsl ON d.id = dsl.device_id
WHERE d.user_id = $1
ORDER BY dsl.started_at DESC;
```

## 📊 Analytics Queries

### Health Score Calculation

```sql
-- Calculate health score for user
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    calculate_health_score(u.id) as health_score
FROM users u
WHERE u.id = $1;
```

### Trend Analysis

```sql
-- Get health trends over time
SELECT 
    DATE_TRUNC('week', hm.timestamp) as week,
    hm.metric_type,
    AVG(hm.value) as avg_value,
    MIN(hm.value) as min_value,
    MAX(hm.value) as max_value,
    COUNT(*) as count
FROM health_metrics hm
WHERE hm.user_id = $1
    AND hm.metric_type = $2
    AND hm.timestamp >= $3
GROUP BY DATE_TRUNC('week', hm.timestamp), hm.metric_type
ORDER BY week;
```

### Device Usage Statistics

```sql
-- Get device usage statistics
SELECT 
    d.name,
    d.type,
    d.manufacturer,
    COUNT(hm.id) as total_metrics,
    COUNT(DISTINCT hm.metric_type) as metric_types,
    MIN(hm.timestamp) as first_use,
    MAX(hm.timestamp) as last_use
FROM devices d
LEFT JOIN health_metrics hm ON d.id = hm.device_id
WHERE d.user_id = $1
GROUP BY d.id, d.name, d.type, d.manufacturer
ORDER BY total_metrics DESC;
```

## 🔧 Database Functions

### Health Score Function

```sql
CREATE OR REPLACE FUNCTION calculate_health_score(p_user_id UUID)
RETURNS DECIMAL(5,2) AS $$
DECLARE
    score DECIMAL(5,2) := 0;
    total_weight INTEGER := 0;
    metric_weight INTEGER;
    metric_avg DECIMAL(10,4);
    metric_score DECIMAL(5,2);
BEGIN
    -- Heart rate score (weight: 20)
    SELECT AVG(value) INTO metric_avg
    FROM health_metrics
    WHERE user_id = p_user_id 
        AND metric_type = 'heart_rate'
        AND timestamp >= CURRENT_DATE - INTERVAL '30 days';
    
    IF metric_avg IS NOT NULL THEN
        metric_weight := 20;
        total_weight := total_weight + metric_weight;
        
        -- Normal heart rate: 60-100 bpm
        IF metric_avg BETWEEN 60 AND 100 THEN
            metric_score := 100;
        ELSIF metric_avg BETWEEN 50 AND 60 OR metric_avg BETWEEN 100 AND 110 THEN
            metric_score := 80;
        ELSIF metric_avg BETWEEN 40 AND 50 OR metric_avg BETWEEN 110 AND 120 THEN
            metric_score := 60;
        ELSE
            metric_score := 40;
        END IF;
        
        score := score + (metric_score * metric_weight);
    END IF;
    
    -- Steps score (weight: 15)
    SELECT AVG(value) INTO metric_avg
    FROM health_metrics
    WHERE user_id = p_user_id 
        AND metric_type = 'steps'
        AND timestamp >= CURRENT_DATE - INTERVAL '7 days';
    
    IF metric_avg IS NOT NULL THEN
        metric_weight := 15;
        total_weight := total_weight + metric_weight;
        
        -- Target: 10,000 steps per day
        IF metric_avg >= 10000 THEN
            metric_score := 100;
        ELSIF metric_avg >= 8000 THEN
            metric_score := 80;
        ELSIF metric_avg >= 6000 THEN
            metric_score := 60;
        ELSE
            metric_score := 40;
        END IF;
        
        score := score + (metric_score * metric_weight);
    END IF;
    
    -- Sleep score (weight: 25)
    SELECT AVG(value) INTO metric_avg
    FROM health_metrics
    WHERE user_id = p_user_id 
        AND metric_type = 'sleep_duration'
        AND timestamp >= CURRENT_DATE - INTERVAL '7 days';
    
    IF metric_avg IS NOT NULL THEN
        metric_weight := 25;
        total_weight := total_weight + metric_weight;
        
        -- Target: 7-9 hours per night
        IF metric_avg BETWEEN 7 AND 9 THEN
            metric_score := 100;
        ELSIF metric_avg BETWEEN 6 AND 7 OR metric_avg BETWEEN 9 AND 10 THEN
            metric_score := 80;
        ELSIF metric_avg BETWEEN 5 AND 6 OR metric_avg BETWEEN 10 AND 11 THEN
            metric_score := 60;
        ELSE
            metric_score := 40;
        END IF;
        
        score := score + (metric_score * metric_weight);
    END IF;
    
    -- Return final score
    IF total_weight > 0 THEN
        RETURN score / total_weight;
    ELSE
        RETURN 0;
    END IF;
END;
$$ LANGUAGE plpgsql;
```

### Health Trend Function

```sql
CREATE OR REPLACE FUNCTION get_user_health_trend(
    p_user_id UUID,
    p_metric_type metric_type,
    p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
    date DATE,
    avg_value DECIMAL(10,4),
    min_value DECIMAL(10,4),
    max_value DECIMAL(10,4),
    count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        DATE(hm.timestamp) as date,
        AVG(hm.value) as avg_value,
        MIN(hm.value) as min_value,
        MAX(hm.value) as max_value,
        COUNT(*) as count
    FROM health_metrics hm
    WHERE hm.user_id = p_user_id
        AND hm.metric_type = p_metric_type
        AND hm.timestamp >= CURRENT_DATE - INTERVAL '%s days' % p_days
    GROUP BY DATE(hm.timestamp)
    ORDER BY date;
END;
$$ LANGUAGE plpgsql;
```

## 📈 Performance Optimization

### Indexes

```sql
-- Primary indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active);
CREATE INDEX idx_health_metrics_user_id ON health_metrics(user_id);
CREATE INDEX idx_health_metrics_timestamp ON health_metrics(timestamp);
CREATE INDEX idx_health_metrics_type ON health_metrics(metric_type);

-- Composite indexes
CREATE INDEX idx_health_metrics_user_type_timestamp 
ON health_metrics(user_id, metric_type, timestamp);

CREATE INDEX idx_health_metrics_user_timestamp_type 
ON health_metrics(user_id, timestamp, metric_type);

-- Partial indexes
CREATE INDEX idx_users_active_email 
ON users(email) WHERE is_active = true;

CREATE INDEX idx_devices_connected_user 
ON devices(user_id) WHERE is_connected = true;

-- JSONB indexes
CREATE INDEX idx_health_metrics_metadata_gin 
ON health_metrics USING GIN(metadata);

CREATE INDEX idx_users_preferences_gin 
ON users USING GIN(preferences);
```

### Query Optimization

```sql
-- Use EXPLAIN ANALYZE to analyze query performance
EXPLAIN ANALYZE 
SELECT * FROM health_metrics 
WHERE user_id = $1 
    AND metric_type = $2 
    AND timestamp >= $3;

-- Use appropriate data types
-- Use UUID for primary keys
-- Use TIMESTAMP WITH TIME ZONE for timestamps
-- Use JSONB for flexible data structures

-- Optimize JSONB queries
SELECT * FROM health_metrics 
WHERE metadata @> '{"location": "home"}';

SELECT * FROM health_metrics 
WHERE metadata ? 'notes';
```

## 🔒 Security

### Access Control

```sql
-- Create application user
CREATE USER health_guardian_app WITH PASSWORD 'secure_password';

-- Grant necessary permissions
GRANT CONNECT ON DATABASE health_guardian TO health_guardian_app;
GRANT USAGE ON SCHEMA public TO health_guardian_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO health_guardian_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO health_guardian_app;

-- Create read-only user for analytics
CREATE USER health_guardian_analytics WITH PASSWORD 'analytics_password';
GRANT CONNECT ON DATABASE health_guardian TO health_guardian_analytics;
GRANT USAGE ON SCHEMA public TO health_guardian_analytics;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO health_guardian_analytics;
```

### Data Encryption

```sql
-- Enable encryption at rest
-- Configure in postgresql.conf
ssl = on
ssl_cert_file = 'server.crt'
ssl_key_file = 'server.key'

-- Use encrypted connections
-- Configure in pg_hba.conf
hostssl all all 0.0.0.0/0 md5
```

## 📊 Monitoring

### Database Statistics

```sql
-- Get database size
SELECT 
    pg_size_pretty(pg_database_size('health_guardian')) as database_size;

-- Get table sizes
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Get index usage statistics
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_tup_read DESC;
```

### Performance Monitoring

```sql
-- Get slow queries
SELECT 
    query,
    calls,
    total_time,
    mean_time,
    rows
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Get connection statistics
SELECT 
    state,
    count(*)
FROM pg_stat_activity
GROUP BY state;
```

## 🔄 Backup and Recovery

### Backup Strategy

```bash
# Full database backup
pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME > backup_full.sql

# Schema only backup
pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME --schema-only > backup_schema.sql

# Data only backup
pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME --data-only > backup_data.sql

# Compressed backup
pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME | gzip > backup_compressed.sql.gz
```

### Recovery

```bash
# Restore from backup
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < backup_full.sql

# Restore compressed backup
gunzip -c backup_compressed.sql.gz | psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME
```

## 📋 Database Checklist

### Pre-Deployment

- [ ] **Database Setup**
  - [ ] PostgreSQL 15+ installed
  - [ ] Required extensions installed
  - [ ] Database user created
  - [ ] Database created
  - [ ] Environment variables configured

- [ ] **Schema Deployment**
  - [ ] Initial schema created
  - [ ] Migrations executed
  - [ ] Indexes created
  - [ ] Functions created
  - [ ] Views created

- [ ] **Security**
  - [ ] User permissions configured
  - [ ] SSL enabled
  - [ ] Access controls implemented
  - [ ] Encryption configured
  - [ ] Audit logging enabled

### Runtime

- [ ] **Performance**
  - [ ] Indexes optimized
  - [ ] Query performance monitored
  - [ ] Connection pooling configured
  - [ ] Statistics collected
  - [ ] Slow queries identified

- [ ] **Monitoring**
  - [ ] Database size monitored
  - [ ] Connection count monitored
  - [ ] Query performance tracked
  - [ ] Error logs reviewed
  - [ ] Backup status verified

### Maintenance

- [ ] **Regular Tasks**
  - [ ] Database backups scheduled
  - [ ] Statistics updated
  - [ ] Vacuum operations scheduled
  - [ ] Index maintenance performed
  - [ ] Performance tuning applied

---

## 🎯 Database Best Practices

### 1. Design
- Use appropriate data types
- Normalize data structure
- Use UUIDs for primary keys
- Implement proper constraints
- Use JSONB for flexible data

### 2. Performance
- Create appropriate indexes
- Use composite indexes
- Monitor query performance
- Optimize slow queries
- Use connection pooling

### 3. Security
- Use least privilege principle
- Encrypt sensitive data
- Implement access controls
- Monitor security events
- Regular security audits

### 4. Maintenance
- Regular backups
- Monitor database size
- Update statistics
- Vacuum regularly
- Performance tuning

---

**Remember**: A well-designed and maintained database is crucial for the success of Health Guardian AI. Regular monitoring, optimization, and security practices are essential for maintaining data integrity and performance. For more information, see the main [README.md](README.md) file.
