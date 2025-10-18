-- Health Guardian AI Database Migrations
-- PostgreSQL 15+ compatible

-- Migration 001: Initial schema creation
-- Created: 2024-01-01
-- Description: Create initial database schema with all core tables

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create custom types
CREATE TYPE user_gender AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
CREATE TYPE blood_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
CREATE TYPE device_type AS ENUM ('smartwatch', 'smart_scale', 'blood_pressure_monitor', 'glucose_monitor', 'sleep_tracker', 'fitness_tracker', 'thermometer', 'pulse_oximeter', 'other');
CREATE TYPE metric_type AS ENUM ('heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'weight', 'height', 'steps', 'calories_burned', 'sleep_duration', 'sleep_quality', 'glucose', 'oxygen_saturation', 'temperature', 'respiratory_rate', 'stress_level', 'mood', 'energy_level', 'pain_level', 'blood_pressure_mean', 'heart_rate_variability', 'vo2_max', 'body_fat_percentage', 'muscle_mass', 'bone_density', 'hydration_level', 'other');
CREATE TYPE data_source AS ENUM ('manual_entry', 'apple_healthkit', 'google_fit', 'fitbit', 'samsung_health', 'garmin', 'oura', 'withings', 'polar', 'suunto', 'xiaomi', 'huawei', 'other');
CREATE TYPE data_quality AS ENUM ('high', 'medium', 'low', 'unknown');
CREATE TYPE risk_level AS ENUM ('low', 'moderate', 'high', 'critical');
CREATE TYPE risk_type AS ENUM ('cardiovascular', 'diabetes', 'hypertension', 'obesity', 'sleep_disorder', 'mental_health', 'respiratory', 'metabolic', 'other');
CREATE TYPE recommendation_type AS ENUM ('lifestyle', 'medical', 'nutrition', 'exercise', 'sleep', 'medication', 'monitoring', 'emergency');
CREATE TYPE recommendation_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE notification_type AS ENUM ('health_alert', 'reminder', 'achievement', 'recommendation', 'system', 'emergency');
CREATE TYPE notification_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE user_role AS ENUM ('user', 'premium_user', 'family_admin', 'doctor', 'admin', 'super_admin');
CREATE TYPE family_relationship AS ENUM ('spouse', 'parent', 'child', 'sibling', 'grandparent', 'grandchild', 'other');
CREATE TYPE sync_status AS ENUM ('pending', 'in_progress', 'completed', 'failed', 'cancelled');

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender user_gender NOT NULL,
    height INTEGER, -- in cm
    weight DECIMAL(5,2), -- in kg
    blood_type blood_type,
    phone_number VARCHAR(20),
    emergency_contact JSONB,
    preferences JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    email_verification_token VARCHAR(255),
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User roles table
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'user',
    granted_by UUID REFERENCES users(id),
    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    UNIQUE(user_id, role)
);

-- Family members table
CREATE TABLE family_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    relationship family_relationship NOT NULL,
    is_admin BOOLEAN DEFAULT false,
    can_view_health_data BOOLEAN DEFAULT false,
    can_add_health_data BOOLEAN DEFAULT false,
    can_receive_alerts BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(family_id, user_id)
);

-- Devices table
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type device_type NOT NULL,
    manufacturer VARCHAR(100),
    model VARCHAR(100),
    serial_number VARCHAR(255),
    firmware_version VARCHAR(50),
    is_connected BOOLEAN DEFAULT false,
    last_sync_at TIMESTAMP,
    battery_level INTEGER, -- percentage
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Health metrics table
CREATE TABLE health_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
    metric_type metric_type NOT NULL,
    value DECIMAL(10,4) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    source data_source NOT NULL DEFAULT 'manual_entry',
    metadata JSONB DEFAULT '{}',
    quality data_quality DEFAULT 'unknown',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Risk assessments table
CREATE TABLE risk_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    risk_type risk_type NOT NULL,
    risk_level risk_level NOT NULL,
    probability DECIMAL(5,4) NOT NULL, -- 0.0000 to 1.0000
    timeframe VARCHAR(20) NOT NULL, -- e.g., "2y", "5y", "10y"
    factors JSONB DEFAULT '[]',
    recommendations JSONB DEFAULT '[]',
    model_version VARCHAR(50),
    confidence_score DECIMAL(5,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI predictions table
CREATE TABLE ai_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    prediction_type VARCHAR(100) NOT NULL,
    target VARCHAR(100) NOT NULL,
    probability DECIMAL(5,4) NOT NULL,
    timeframe VARCHAR(20) NOT NULL,
    confidence DECIMAL(5,4),
    factors JSONB DEFAULT '[]',
    recommendations JSONB DEFAULT '[]',
    model_version VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Recommendations table
CREATE TABLE recommendations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type recommendation_type NOT NULL,
    category VARCHAR(100),
    priority recommendation_priority NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    action TEXT,
    expected_impact VARCHAR(50),
    timeframe VARCHAR(50),
    resources JSONB DEFAULT '[]',
    is_read BOOLEAN DEFAULT false,
    is_applied BOOLEAN DEFAULT false,
    applied_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    priority notification_priority NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Device sync logs table
CREATE TABLE device_sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sync_id VARCHAR(255) NOT NULL,
    status sync_status NOT NULL,
    started_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP,
    metrics_synced INTEGER DEFAULT 0,
    errors JSONB DEFAULT '[]',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Health insights table
CREATE TABLE health_insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    insight_type VARCHAR(100) NOT NULL,
    metric VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    confidence DECIMAL(5,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Doctor-patient relationships table
CREATE TABLE doctor_patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    relationship_type VARCHAR(100) DEFAULT 'doctor_patient',
    can_view_health_data BOOLEAN DEFAULT true,
    can_add_notes BOOLEAN DEFAULT true,
    can_prescribe BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(doctor_id, patient_id)
);

-- Medical records table
CREATE TABLE medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    record_type VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    attachments JSONB DEFAULT '[]',
    is_confidential BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Security events table
CREATE TABLE security_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_is_active ON users(is_active);

CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role);

CREATE INDEX idx_family_members_family_id ON family_members(family_id);
CREATE INDEX idx_family_members_user_id ON family_members(user_id);

CREATE INDEX idx_devices_user_id ON devices(user_id);
CREATE INDEX idx_devices_type ON devices(type);
CREATE INDEX idx_devices_is_connected ON devices(is_connected);

CREATE INDEX idx_health_metrics_user_id ON health_metrics(user_id);
CREATE INDEX idx_health_metrics_device_id ON health_metrics(device_id);
CREATE INDEX idx_health_metrics_type ON health_metrics(metric_type);
CREATE INDEX idx_health_metrics_timestamp ON health_metrics(timestamp);
CREATE INDEX idx_health_metrics_source ON health_metrics(source);
CREATE INDEX idx_health_metrics_user_timestamp ON health_metrics(user_id, timestamp);

CREATE INDEX idx_risk_assessments_user_id ON risk_assessments(user_id);
CREATE INDEX idx_risk_assessments_type ON risk_assessments(risk_type);
CREATE INDEX idx_risk_assessments_level ON risk_assessments(risk_level);
CREATE INDEX idx_risk_assessments_created_at ON risk_assessments(created_at);

CREATE INDEX idx_ai_predictions_user_id ON ai_predictions(user_id);
CREATE INDEX idx_ai_predictions_type ON ai_predictions(prediction_type);
CREATE INDEX idx_ai_predictions_created_at ON ai_predictions(created_at);

CREATE INDEX idx_recommendations_user_id ON recommendations(user_id);
CREATE INDEX idx_recommendations_type ON recommendations(type);
CREATE INDEX idx_recommendations_priority ON recommendations(priority);
CREATE INDEX idx_recommendations_is_read ON recommendations(is_read);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_priority ON notifications(priority);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

CREATE INDEX idx_device_sync_logs_device_id ON device_sync_logs(device_id);
CREATE INDEX idx_device_sync_logs_user_id ON device_sync_logs(user_id);
CREATE INDEX idx_device_sync_logs_status ON device_sync_logs(status);
CREATE INDEX idx_device_sync_logs_started_at ON device_sync_logs(started_at);

CREATE INDEX idx_health_insights_user_id ON health_insights(user_id);
CREATE INDEX idx_health_insights_type ON health_insights(insight_type);
CREATE INDEX idx_health_insights_created_at ON health_insights(created_at);

CREATE INDEX idx_doctor_patients_doctor_id ON doctor_patients(doctor_id);
CREATE INDEX idx_doctor_patients_patient_id ON doctor_patients(patient_id);

CREATE INDEX idx_medical_records_user_id ON medical_records(user_id);
CREATE INDEX idx_medical_records_doctor_id ON medical_records(doctor_id);
CREATE INDEX idx_medical_records_type ON medical_records(record_type);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

CREATE INDEX idx_security_events_user_id ON security_events(user_id);
CREATE INDEX idx_security_events_type ON security_events(event_type);
CREATE INDEX idx_security_events_severity ON security_events(severity);
CREATE INDEX idx_security_events_created_at ON security_events(created_at);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_family_members_updated_at BEFORE UPDATE ON family_members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_health_metrics_updated_at BEFORE UPDATE ON health_metrics FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_risk_assessments_updated_at BEFORE UPDATE ON risk_assessments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_predictions_updated_at BEFORE UPDATE ON ai_predictions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_recommendations_updated_at BEFORE UPDATE ON recommendations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_health_insights_updated_at BEFORE UPDATE ON health_insights FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_doctor_patients_updated_at BEFORE UPDATE ON doctor_patients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_medical_records_updated_at BEFORE UPDATE ON medical_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create views for common queries
CREATE VIEW user_health_summary AS
SELECT 
    u.id,
    u.email,
    u.first_name,
    u.last_name,
    u.date_of_birth,
    u.gender,
    u.height,
    u.weight,
    u.blood_type,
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
WHERE u.is_active = true
GROUP BY u.id, u.email, u.first_name, u.last_name, u.date_of_birth, u.gender, u.height, u.weight, u.blood_type;

CREATE VIEW device_health_summary AS
SELECT 
    d.id,
    d.user_id,
    d.name,
    d.type,
    d.manufacturer,
    d.model,
    d.is_connected,
    d.last_sync_at,
    d.battery_level,
    COUNT(hm.id) as total_metrics,
    MAX(hm.timestamp) as last_metric_date,
    COUNT(DISTINCT hm.metric_type) as metric_types_count
FROM devices d
LEFT JOIN health_metrics hm ON d.id = hm.device_id
GROUP BY d.id, d.user_id, d.name, d.type, d.manufacturer, d.model, d.is_connected, d.last_sync_at, d.battery_level;

-- Create functions for common operations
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
    
    -- Weight score (weight: 10)
    SELECT AVG(value) INTO metric_avg
    FROM health_metrics
    WHERE user_id = p_user_id 
        AND metric_type = 'weight'
        AND timestamp >= CURRENT_DATE - INTERVAL '30 days';
    
    IF metric_avg IS NOT NULL THEN
        metric_weight := 10;
        total_weight := total_weight + metric_weight;
        
        -- This would need BMI calculation, simplified for now
        metric_score := 80; -- Default score
        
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
