-- Health Guardian AI Database Migrations
-- Migration 002: Sample data insertion
-- Created: 2024-01-01
-- Description: Insert sample data for testing and development

-- Insert sample users
INSERT INTO users (id, email, password_hash, first_name, last_name, date_of_birth, gender, height, weight, blood_type, phone_number, emergency_contact, preferences) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'admin@healthguardian.ai', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/4Qz8K2', 'Admin', 'User', '1985-01-01', 'male', 180, 75, 'O+', '+1234567890', '{"name": "Emergency Contact", "relationship": "Spouse", "phoneNumber": "+1234567891"}', '{"notifications": {"email": true, "push": true, "sms": false, "emergency": true}, "privacy": {"shareDataWithFamily": false, "shareDataWithDoctors": true, "anonymousAnalytics": true}, "units": {"weight": "kg", "height": "cm", "temperature": "celsius"}, "language": "en"}'),
('550e8400-e29b-41d4-a716-446655440001', 'doctor@healthguardian.ai', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/4Qz8K2', 'Dr. John', 'Smith', '1975-05-15', 'male', 175, 70, 'A+', '+1234567892', '{"name": "Emergency Contact", "relationship": "Spouse", "phoneNumber": "+1234567893"}', '{"notifications": {"email": true, "push": true, "sms": false, "emergency": true}, "privacy": {"shareDataWithFamily": false, "shareDataWithDoctors": true, "anonymousAnalytics": true}, "units": {"weight": "kg", "height": "cm", "temperature": "celsius"}, "language": "en"}'),
('550e8400-e29b-41d4-a716-446655440002', 'user@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/4Qz8K2', 'Jane', 'Doe', '1990-03-20', 'female', 165, 60, 'B+', '+1234567894', '{"name": "Emergency Contact", "relationship": "Spouse", "phoneNumber": "+1234567895"}', '{"notifications": {"email": true, "push": true, "sms": false, "emergency": true}, "privacy": {"shareDataWithFamily": false, "shareDataWithDoctors": true, "anonymousAnalytics": true}, "units": {"weight": "kg", "height": "cm", "temperature": "celsius"}, "language": "en"}'),
('550e8400-e29b-41d4-a716-446655440003', 'premium@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/4Qz8K2', 'Premium', 'User', '1988-07-10', 'female', 170, 65, 'AB+', '+1234567896', '{"name": "Emergency Contact", "relationship": "Parent", "phoneNumber": "+1234567897"}', '{"notifications": {"email": true, "push": true, "sms": true, "emergency": true}, "privacy": {"shareDataWithFamily": true, "shareDataWithDoctors": true, "anonymousAnalytics": true}, "units": {"weight": "kg", "height": "cm", "temperature": "celsius"}, "language": "en"}'),
('550e8400-e29b-41d4-a716-446655440004', 'family@example.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/4Qz8K2', 'Family', 'Admin', '1982-12-05', 'male', 185, 80, 'O-', '+1234567898', '{"name": "Emergency Contact", "relationship": "Spouse", "phoneNumber": "+1234567899"}', '{"notifications": {"email": true, "push": true, "sms": true, "emergency": true}, "privacy": {"shareDataWithFamily": true, "shareDataWithDoctors": true, "anonymousAnalytics": true}, "units": {"weight": "kg", "height": "cm", "temperature": "celsius"}, "language": "en"}');

-- Insert user roles
INSERT INTO user_roles (user_id, role) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'super_admin'),
('550e8400-e29b-41d4-a716-446655440001', 'doctor'),
('550e8400-e29b-41d4-a716-446655440002', 'user'),
('550e8400-e29b-41d4-a716-446655440003', 'premium_user'),
('550e8400-e29b-41d4-a716-446655440004', 'family_admin');

-- Insert family relationships
INSERT INTO family_members (family_id, user_id, relationship, is_admin, can_view_health_data, can_add_health_data, can_receive_alerts) VALUES
('family-001', '550e8400-e29b-41d4-a716-446655440004', 'spouse', true, true, true, true),
('family-001', '550e8400-e29b-41d4-a716-446655440002', 'spouse', false, true, false, true),
('family-001', '550e8400-e29b-41d4-a716-446655440003', 'child', false, true, false, false);

-- Insert sample devices
INSERT INTO devices (id, user_id, name, type, manufacturer, model, serial_number, firmware_version, is_connected, last_sync_at, battery_level, settings) VALUES
('660e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Apple Watch Series 8', 'smartwatch', 'Apple', 'Series 8', 'ABC123456789', '9.0.1', true, CURRENT_TIMESTAMP, 85, '{"syncInterval": 5, "dataRetention": 365, "alertsEnabled": true, "batteryAlerts": true, "customSettings": {"heartRateMonitoring": true, "sleepTracking": true, "activityTracking": true}}'),
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'Fitbit Scale', 'smart_scale', 'Fitbit', 'Aria Air', 'DEF123456789', '1.0.0', true, CURRENT_TIMESTAMP, 90, '{"syncInterval": 10, "dataRetention": 180, "alertsEnabled": false, "batteryAlerts": true, "customSettings": {"weightTracking": true, "bodyFatTracking": true}}'),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'Garmin Venu 2', 'smartwatch', 'Garmin', 'Venu 2', 'GHI123456789', '8.0.0', true, CURRENT_TIMESTAMP, 75, '{"syncInterval": 15, "dataRetention": 365, "alertsEnabled": true, "batteryAlerts": true, "customSettings": {"heartRateMonitoring": true, "sleepTracking": true, "activityTracking": true, "stressMonitoring": true}}'),
('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440004', 'Withings Blood Pressure Monitor', 'blood_pressure_monitor', 'Withings', 'BPM Core', 'JKL123456789', '2.0.0', true, CURRENT_TIMESTAMP, 95, '{"syncInterval": 30, "dataRetention": 365, "alertsEnabled": true, "batteryAlerts": true, "customSettings": {"bloodPressureMonitoring": true, "irregularHeartbeatDetection": true}}'),
('660e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', 'Oura Ring Gen 3', 'sleep_tracker', 'Oura', 'Gen 3', 'MNO123456789', '2.0.0', true, CURRENT_TIMESTAMP, 80, '{"syncInterval": 60, "dataRetention": 365, "alertsEnabled": true, "batteryAlerts": true, "customSettings": {"sleepTracking": true, "recoveryTracking": true, "activityTracking": true}}');

-- Insert sample health metrics
INSERT INTO health_metrics (user_id, device_id, metric_type, value, unit, timestamp, source, metadata, quality) VALUES
-- Jane Doe's metrics
('550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440000', 'heart_rate', 72, 'bpm', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'apple_healthkit', '{"notes": "Measured after exercise", "location": "home"}', 'high'),
('550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440000', 'steps', 8500, 'steps', CURRENT_TIMESTAMP - INTERVAL '2 hours', 'apple_healthkit', '{"activityType": "walking", "location": "outdoor"}', 'high'),
('550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001', 'weight', 60, 'kg', CURRENT_TIMESTAMP - INTERVAL '3 hours', 'fitbit', '{"bodyFatPercentage": 22.5, "muscleMass": 45.2}', 'high'),
('550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440000', 'sleep_duration', 7.5, 'hours', CURRENT_TIMESTAMP - INTERVAL '8 hours', 'apple_healthkit', '{"sleepStages": {"deep": 1.5, "light": 4.0, "rem": 2.0}, "sleepQuality": "good"}', 'high'),
('550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440000', 'heart_rate', 68, 'bpm', CURRENT_TIMESTAMP - INTERVAL '2 hours', 'apple_healthkit', '{"notes": "Resting heart rate", "location": "home"}', 'high'),
('550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440000', 'steps', 12000, 'steps', CURRENT_TIMESTAMP - INTERVAL '1 day', 'apple_healthkit', '{"activityType": "mixed", "location": "outdoor"}', 'high'),

-- Premium User's metrics
('550e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440002', 'heart_rate', 75, 'bpm', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'garmin', '{"notes": "During workout", "location": "gym"}', 'high'),
('550e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440002', 'steps', 15000, 'steps', CURRENT_TIMESTAMP - INTERVAL '2 hours', 'garmin', '{"activityType": "running", "location": "park"}', 'high'),
('550e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440002', 'sleep_duration', 8.0, 'hours', CURRENT_TIMESTAMP - INTERVAL '8 hours', 'garmin', '{"sleepStages": {"deep": 2.0, "light": 4.5, "rem": 1.5}, "sleepQuality": "excellent"}', 'high'),
('550e8400-e29b-41d4-a716-446655440003', '660e8400-e29b-41d4-a716-446655440002', 'stress_level', 3, 'scale', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'garmin', '{"stressType": "physical", "context": "post-workout"}', 'high'),

-- Family Admin's metrics
('550e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440003', 'blood_pressure_systolic', 120, 'mmHg', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'withings', '{"position": "sitting", "arm": "left"}', 'high'),
('550e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440003', 'blood_pressure_diastolic', 80, 'mmHg', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'withings', '{"position": "sitting", "arm": "left"}', 'high'),
('550e8400-e29b-41d4-a716-446655440004', '660e8400-e29b-41d4-a716-446655440003', 'heart_rate', 65, 'bpm', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'withings', '{"notes": "Resting heart rate", "location": "home"}', 'high'),

-- Doctor's metrics
('550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440004', 'sleep_duration', 6.5, 'hours', CURRENT_TIMESTAMP - INTERVAL '8 hours', 'oura', '{"sleepStages": {"deep": 1.0, "light": 4.0, "rem": 1.5}, "sleepQuality": "fair"}', 'high'),
('550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440004', 'heart_rate', 70, 'bpm', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'oura', '{"notes": "Resting heart rate", "location": "home"}', 'high');

-- Insert sample risk assessments
INSERT INTO risk_assessments (user_id, risk_type, risk_level, probability, timeframe, factors, recommendations, model_version, confidence_score) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'cardiovascular', 'low', 0.15, '2y', '[{"factor": "age", "impact": "moderate", "description": "Age 34 increases cardiovascular risk"}, {"factor": "blood_pressure", "impact": "low", "description": "Blood pressure within normal range"}]', '[{"type": "lifestyle", "priority": "medium", "description": "Maintain regular exercise routine", "action": "Continue current exercise program"}]', '1.0.0', 0.85),
('550e8400-e29b-41d4-a716-446655440003', 'diabetes', 'moderate', 0.25, '5y', '[{"factor": "family_history", "impact": "high", "description": "Family history of diabetes"}, {"factor": "weight", "impact": "moderate", "description": "BMI slightly above normal"}]', '[{"type": "lifestyle", "priority": "high", "description": "Improve diet and increase physical activity", "action": "Follow Mediterranean diet and exercise 150 minutes per week"}]', '1.0.0', 0.78),
('550e8400-e29b-41d4-a716-446655440004', 'hypertension', 'high', 0.45, '3y', '[{"factor": "age", "impact": "high", "description": "Age 42 increases hypertension risk"}, {"factor": "stress", "impact": "high", "description": "High stress levels detected"}, {"factor": "family_history", "impact": "moderate", "description": "Family history of hypertension"}]', '[{"type": "lifestyle", "priority": "urgent", "description": "Reduce stress and monitor blood pressure", "action": "Practice meditation and regular blood pressure monitoring"}]', '1.0.0', 0.92);

-- Insert sample AI predictions
INSERT INTO ai_predictions (user_id, prediction_type, target, probability, timeframe, confidence, factors, recommendations, model_version) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'health_risk', 'cardiovascular_disease', 0.15, '2y', 0.85, '[{"factor": "age", "weight": 0.3, "value": 34, "impact": "moderate"}, {"factor": "blood_pressure", "weight": 0.4, "value": 120, "impact": "low"}]', '[{"type": "lifestyle", "priority": "high", "description": "Maintain regular exercise routine", "action": "Continue current exercise program", "expectedImpact": "moderate"}]', '1.0.0'),
('550e8400-e29b-41d4-a716-446655440003', 'health_risk', 'type_2_diabetes', 0.25, '5y', 0.78, '[{"factor": "family_history", "weight": 0.5, "value": "positive", "impact": "high"}, {"factor": "weight", "weight": 0.3, "value": 65, "impact": "moderate"}]', '[{"type": "lifestyle", "priority": "high", "description": "Improve diet and increase physical activity", "action": "Follow Mediterranean diet and exercise 150 minutes per week", "expectedImpact": "high"}]', '1.0.0'),
('550e8400-e29b-41d4-a716-446655440004', 'health_risk', 'hypertension', 0.45, '3y', 0.92, '[{"factor": "age", "weight": 0.4, "value": 42, "impact": "high"}, {"factor": "stress", "weight": 0.3, "value": "high", "impact": "high"}]', '[{"type": "lifestyle", "priority": "urgent", "description": "Reduce stress and monitor blood pressure", "action": "Practice meditation and regular blood pressure monitoring", "expectedImpact": "high"}]', '1.0.0');

-- Insert sample recommendations
INSERT INTO recommendations (user_id, type, category, priority, title, description, action, expected_impact, timeframe, resources) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'lifestyle', 'exercise', 'high', 'Increase Daily Steps', 'Your daily step count is below the recommended 10,000 steps', 'Take a 30-minute walk during lunch break', 'moderate', 'immediate', '[{"type": "article", "title": "Benefits of Walking", "url": "https://example.com/walking-benefits"}]'),
('550e8400-e29b-41d4-a716-446655440002', 'nutrition', 'diet', 'medium', 'Improve Hydration', 'Your hydration levels could be improved', 'Drink 8 glasses of water throughout the day', 'moderate', '1 week', '[{"type": "article", "title": "Hydration Benefits", "url": "https://example.com/hydration-benefits"}]'),
('550e8400-e29b-41d4-a716-446655440003', 'lifestyle', 'exercise', 'high', 'Increase Cardio Activity', 'Your cardiovascular fitness could be improved', 'Add 30 minutes of cardio exercise 3 times per week', 'high', '2 weeks', '[{"type": "article", "title": "Cardio Exercise Benefits", "url": "https://example.com/cardio-benefits"}]'),
('550e8400-e29b-41d4-a716-446655440003', 'nutrition', 'diet', 'high', 'Reduce Sugar Intake', 'Your sugar consumption is above recommended levels', 'Limit added sugars to less than 25g per day', 'high', '1 week', '[{"type": "article", "title": "Sugar Reduction Tips", "url": "https://example.com/sugar-reduction"}]'),
('550e8400-e29b-41d4-a716-446655440004', 'lifestyle', 'stress', 'urgent', 'Reduce Stress Levels', 'Your stress levels are consistently high', 'Practice 10 minutes of meditation daily', 'high', 'immediate', '[{"type": "article", "title": "Meditation Benefits", "url": "https://example.com/meditation-benefits"}]'),
('550e8400-e29b-41d4-a716-446655440004', 'medical', 'monitoring', 'high', 'Regular Blood Pressure Monitoring', 'Monitor your blood pressure more frequently', 'Check blood pressure twice daily', 'high', 'immediate', '[{"type": "article", "title": "Blood Pressure Monitoring", "url": "https://example.com/bp-monitoring"}]');

-- Insert sample notifications
INSERT INTO notifications (user_id, type, priority, title, message, metadata) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'health_alert', 'high', 'High Heart Rate Alert', 'Your heart rate is above normal range', '{"metricType": "heart_rate", "value": 95, "unit": "bpm", "threshold": 90}'),
('550e8400-e29b-41d4-a716-446655440002', 'reminder', 'medium', 'Daily Check-in Reminder', 'Time for your daily health check-in', '{"reminderType": "daily_checkin", "scheduledTime": "09:00"}'),
('550e8400-e29b-41d4-a716-446655440003', 'achievement', 'low', 'Step Goal Achieved', 'Congratulations! You reached your daily step goal', '{"achievementType": "steps", "value": 15000, "goal": 15000}'),
('550e8400-e29b-41d4-a716-446655440003', 'recommendation', 'medium', 'New Health Recommendation', 'You have a new personalized health recommendation', '{"recommendationType": "lifestyle", "category": "exercise"}'),
('550e8400-e29b-41d4-a716-446655440004', 'health_alert', 'critical', 'High Blood Pressure Alert', 'Your blood pressure is significantly elevated', '{"metricType": "blood_pressure", "systolic": 150, "diastolic": 95, "unit": "mmHg"}'),
('550e8400-e29b-41d4-a716-446655440004', 'emergency', 'critical', 'Emergency Contact Required', 'Please contact your healthcare provider immediately', '{"alertType": "medical_emergency", "reason": "critical_blood_pressure"}');

-- Insert sample device sync logs
INSERT INTO device_sync_logs (device_id, user_id, sync_id, status, started_at, completed_at, metrics_synced, errors, metadata) VALUES
('660e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'sync-001', 'completed', CURRENT_TIMESTAMP - INTERVAL '1 hour', CURRENT_TIMESTAMP - INTERVAL '58 minutes', 25, '[]', '{"syncDuration": 120, "dataQuality": "high"}'),
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'sync-002', 'completed', CURRENT_TIMESTAMP - INTERVAL '2 hours', CURRENT_TIMESTAMP - INTERVAL '1 hour 58 minutes', 5, '[]', '{"syncDuration": 120, "dataQuality": "high"}'),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440003', 'sync-003', 'completed', CURRENT_TIMESTAMP - INTERVAL '3 hours', CURRENT_TIMESTAMP - INTERVAL '2 hours 58 minutes', 30, '[]', '{"syncDuration": 120, "dataQuality": "high"}'),
('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440004', 'sync-004', 'failed', CURRENT_TIMESTAMP - INTERVAL '4 hours', NULL, 0, '[{"error": "Connection timeout", "code": "CONNECTION_ERROR"}]', '{"syncDuration": 0, "dataQuality": "none"}'),
('660e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', 'sync-005', 'completed', CURRENT_TIMESTAMP - INTERVAL '5 hours', CURRENT_TIMESTAMP - INTERVAL '4 hours 58 minutes', 15, '[]', '{"syncDuration": 120, "dataQuality": "high"}');

-- Insert sample health insights
INSERT INTO health_insights (user_id, insight_type, metric, title, description, data, confidence) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'trend', 'heart_rate', 'Heart Rate Trend Analysis', 'Your heart rate has been stable over the past month', '{"trend": "stable", "change": 0.5, "changePercent": 0.7, "average": 72, "min": 60, "max": 85}', 0.9),
('550e8400-e29b-41d4-a716-446655440003', 'trend', 'steps', 'Activity Level Improvement', 'Your daily step count has increased by 20% over the past week', '{"trend": "increasing", "change": 3000, "changePercent": 20, "average": 15000, "min": 12000, "max": 18000}', 0.85),
('550e8400-e29b-41d4-a716-446655440004', 'anomaly', 'blood_pressure', 'Blood Pressure Spike Detected', 'An unusual spike in blood pressure was detected', '{"anomaly": "spike", "value": 150, "normalRange": "120-140", "severity": "high", "context": "stressful_day"}', 0.95);

-- Insert sample doctor-patient relationships
INSERT INTO doctor_patients (doctor_id, patient_id, relationship_type, can_view_health_data, can_add_notes, can_prescribe) VALUES
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440002', 'doctor_patient', true, true, true),
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440003', 'doctor_patient', true, true, true),
('550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440004', 'doctor_patient', true, true, true);

-- Insert sample medical records
INSERT INTO medical_records (user_id, doctor_id, record_type, title, content, attachments, is_confidential) VALUES
('550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'consultation', 'Annual Health Checkup', 'Patient shows good overall health with stable vital signs. Recommended to continue current exercise routine and maintain healthy diet.', '[]', false),
('550e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 'lab_results', 'Blood Test Results', 'Cholesterol levels slightly elevated. Recommend dietary changes and increased physical activity.', '[]', false),
('550e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', 'consultation', 'Blood Pressure Consultation', 'Patient shows signs of pre-hypertension. Recommend stress management and regular monitoring.', '[]', false);

-- Insert sample audit logs
INSERT INTO audit_logs (user_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'create', 'health_metric', '550e8400-e29b-41d4-a716-446655440002', NULL, '{"metricType": "heart_rate", "value": 72, "unit": "bpm"}', '192.168.1.100', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)'),
('550e8400-e29b-41d4-a716-446655440003', 'update', 'user_profile', '550e8400-e29b-41d4-a716-446655440003', '{"weight": 65}', '{"weight": 64}', '192.168.1.101', 'Mozilla/5.0 (Android 12; Mobile; rv:91.0)'),
('550e8400-e29b-41d4-a716-446655440004', 'delete', 'health_metric', '550e8400-e29b-41d4-a716-446655440004', '{"metricType": "heart_rate", "value": 95, "unit": "bpm"}', NULL, '192.168.1.102', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)');

-- Insert sample security events
INSERT INTO security_events (user_id, event_type, severity, ip_address, user_agent, description, metadata) VALUES
('550e8400-e29b-41d4-a716-446655440002', 'authentication', 'medium', '192.168.1.100', 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)', 'User logged in successfully', '{"loginMethod": "password", "success": true}'),
('550e8400-e29b-41d4-a716-446655440003', 'authentication', 'high', '192.168.1.101', 'Mozilla/5.0 (Android 12; Mobile; rv:91.0)', 'Failed login attempt', '{"loginMethod": "password", "success": false, "reason": "invalid_password"}'),
('550e8400-e29b-41d4-a716-446655440004', 'data_access', 'low', '192.168.1.102', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'User accessed health metrics', '{"resourceType": "health_metrics", "action": "read", "count": 25}');

COMMIT;
