-- Health Guardian AI Database Queries
-- Common queries for the application

-- 1. User Management Queries

-- Get user by email
SELECT * FROM users WHERE email = $1 AND is_active = true;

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
WHERE u.id = $1 AND u.is_active = true
GROUP BY u.id, u.email, u.first_name, u.last_name, u.date_of_birth, u.gender, u.height, u.weight, u.blood_type;

-- 2. Health Metrics Queries

-- Get health metrics for user
SELECT 
    hm.*,
    d.name as device_name,
    d.type as device_type
FROM health_metrics hm
LEFT JOIN devices d ON hm.device_id = d.id
WHERE hm.user_id = $1
ORDER BY hm.timestamp DESC
LIMIT $2 OFFSET $3;

-- Get health metrics by type
SELECT 
    hm.*,
    d.name as device_name,
    d.type as device_type
FROM health_metrics hm
LEFT JOIN devices d ON hm.device_id = d.id
WHERE hm.user_id = $1 AND hm.metric_type = $2
ORDER BY hm.timestamp DESC
LIMIT $3 OFFSET $4;

-- Get health metrics in date range
SELECT 
    hm.*,
    d.name as device_name,
    d.type as device_type
FROM health_metrics hm
LEFT JOIN devices d ON hm.device_id = d.id
WHERE hm.user_id = $1 
    AND hm.timestamp >= $2 
    AND hm.timestamp <= $3
ORDER BY hm.timestamp DESC;

-- Get health metrics summary
SELECT 
    metric_type,
    COUNT(*) as count,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    MIN(timestamp) as first_record,
    MAX(timestamp) as last_record
FROM health_metrics
WHERE user_id = $1
GROUP BY metric_type
ORDER BY metric_type;

-- Get health metrics trend
SELECT 
    DATE(timestamp) as date,
    metric_type,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    COUNT(*) as count
FROM health_metrics
WHERE user_id = $1 
    AND metric_type = $2
    AND timestamp >= $3
GROUP BY DATE(timestamp), metric_type
ORDER BY date;

-- 3. Device Management Queries

-- Get user devices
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
    dsl.metrics_synced as last_sync_count,
    dsl.errors as last_sync_errors
FROM devices d
LEFT JOIN device_sync_logs dsl ON d.id = dsl.device_id
WHERE d.user_id = $1
ORDER BY dsl.started_at DESC;

-- 4. Risk Assessment Queries

-- Get user risk assessments
SELECT 
    ra.*,
    u.first_name,
    u.last_name
FROM risk_assessments ra
JOIN users u ON ra.user_id = u.id
WHERE ra.user_id = $1
ORDER BY ra.created_at DESC;

-- Get risk assessments by type
SELECT 
    ra.*,
    u.first_name,
    u.last_name
FROM risk_assessments ra
JOIN users u ON ra.user_id = u.id
WHERE ra.user_id = $1 AND ra.risk_type = $2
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

-- 5. AI Predictions Queries

-- Get user AI predictions
SELECT 
    ap.*,
    u.first_name,
    u.last_name
FROM ai_predictions ap
JOIN users u ON ap.user_id = u.id
WHERE ap.user_id = $1
ORDER BY ap.created_at DESC;

-- Get predictions by type
SELECT 
    ap.*,
    u.first_name,
    u.last_name
FROM ai_predictions ap
JOIN users u ON ap.user_id = u.id
WHERE ap.user_id = $1 AND ap.prediction_type = $2
ORDER BY ap.created_at DESC;

-- Get high-probability predictions
SELECT 
    ap.*,
    u.first_name,
    u.last_name,
    u.email
FROM ai_predictions ap
JOIN users u ON ap.user_id = u.id
WHERE ap.probability > 0.7
ORDER BY ap.probability DESC, ap.created_at DESC;

-- 6. Recommendations Queries

-- Get user recommendations
SELECT 
    r.*,
    u.first_name,
    u.last_name
FROM recommendations r
JOIN users u ON r.user_id = u.id
WHERE r.user_id = $1
ORDER BY r.priority DESC, r.created_at DESC;

-- Get unread recommendations
SELECT 
    r.*,
    u.first_name,
    u.last_name
FROM recommendations r
JOIN users u ON r.user_id = u.id
WHERE r.user_id = $1 AND r.is_read = false
ORDER BY r.priority DESC, r.created_at DESC;

-- Get recommendations by type
SELECT 
    r.*,
    u.first_name,
    u.last_name
FROM recommendations r
JOIN users u ON r.user_id = u.id
WHERE r.user_id = $1 AND r.type = $2
ORDER BY r.priority DESC, r.created_at DESC;

-- 7. Notifications Queries

-- Get user notifications
SELECT 
    n.*,
    u.first_name,
    u.last_name
FROM notifications n
JOIN users u ON n.user_id = u.id
WHERE n.user_id = $1
ORDER BY n.priority DESC, n.created_at DESC;

-- Get unread notifications
SELECT 
    n.*,
    u.first_name,
    u.last_name
FROM notifications n
JOIN users u ON n.user_id = u.id
WHERE n.user_id = $1 AND n.is_read = false
ORDER BY n.priority DESC, n.created_at DESC;

-- Get notifications by type
SELECT 
    n.*,
    u.first_name,
    u.last_name
FROM notifications n
JOIN users u ON n.user_id = u.id
WHERE n.user_id = $1 AND n.type = $2
ORDER BY n.priority DESC, n.created_at DESC;

-- 8. Health Insights Queries

-- Get user health insights
SELECT 
    hi.*,
    u.first_name,
    u.last_name
FROM health_insights hi
JOIN users u ON hi.user_id = u.id
WHERE hi.user_id = $1
ORDER BY hi.created_at DESC;

-- Get insights by type
SELECT 
    hi.*,
    u.first_name,
    u.last_name
FROM health_insights hi
JOIN users u ON hi.user_id = u.id
WHERE hi.user_id = $1 AND hi.insight_type = $2
ORDER BY hi.created_at DESC;

-- 9. Family Management Queries

-- Get family members
SELECT 
    fm.*,
    u.first_name,
    u.last_name,
    u.email,
    u.phone_number
FROM family_members fm
JOIN users u ON fm.user_id = u.id
WHERE fm.family_id = $1
ORDER BY fm.is_admin DESC, fm.created_at;

-- Get user's family
SELECT 
    fm.*,
    u.first_name,
    u.last_name,
    u.email,
    u.phone_number
FROM family_members fm
JOIN users u ON fm.user_id = u.id
WHERE fm.family_id IN (
    SELECT family_id FROM family_members WHERE user_id = $1
)
ORDER BY fm.is_admin DESC, fm.created_at;

-- 10. Doctor-Patient Queries

-- Get doctor's patients
SELECT 
    dp.*,
    u.first_name,
    u.last_name,
    u.email,
    u.phone_number,
    u.date_of_birth,
    u.gender
FROM doctor_patients dp
JOIN users u ON dp.patient_id = u.id
WHERE dp.doctor_id = $1
ORDER BY dp.created_at DESC;

-- Get patient's doctors
SELECT 
    dp.*,
    u.first_name,
    u.last_name,
    u.email,
    u.phone_number
FROM doctor_patients dp
JOIN users u ON dp.doctor_id = u.id
WHERE dp.patient_id = $1
ORDER BY dp.created_at DESC;

-- 11. Medical Records Queries

-- Get user medical records
SELECT 
    mr.*,
    u.first_name,
    u.last_name,
    d.first_name as doctor_first_name,
    d.last_name as doctor_last_name
FROM medical_records mr
JOIN users u ON mr.user_id = u.id
LEFT JOIN users d ON mr.doctor_id = d.id
WHERE mr.user_id = $1
ORDER BY mr.created_at DESC;

-- Get medical records by type
SELECT 
    mr.*,
    u.first_name,
    u.last_name,
    d.first_name as doctor_first_name,
    d.last_name as doctor_last_name
FROM medical_records mr
JOIN users u ON mr.user_id = u.id
LEFT JOIN users d ON mr.doctor_id = d.id
WHERE mr.user_id = $1 AND mr.record_type = $2
ORDER BY mr.created_at DESC;

-- 12. Analytics Queries

-- Get user activity summary
SELECT 
    DATE(hm.timestamp) as date,
    COUNT(*) as total_metrics,
    COUNT(DISTINCT hm.metric_type) as metric_types,
    COUNT(DISTINCT hm.device_id) as devices_used
FROM health_metrics hm
WHERE hm.user_id = $1
    AND hm.timestamp >= $2
    AND hm.timestamp <= $3
GROUP BY DATE(hm.timestamp)
ORDER BY date;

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

-- 13. Security and Audit Queries

-- Get user audit logs
SELECT 
    al.*,
    u.first_name,
    u.last_name
FROM audit_logs al
LEFT JOIN users u ON al.user_id = u.id
WHERE al.user_id = $1
ORDER BY al.created_at DESC
LIMIT $2 OFFSET $3;

-- Get security events
SELECT 
    se.*,
    u.first_name,
    u.last_name
FROM security_events se
LEFT JOIN users u ON se.user_id = u.id
WHERE se.user_id = $1
ORDER BY se.created_at DESC
LIMIT $2 OFFSET $3;

-- Get security events by type
SELECT 
    se.*,
    u.first_name,
    u.last_name
FROM security_events se
LEFT JOIN users u ON se.user_id = u.id
WHERE se.user_id = $1 AND se.event_type = $2
ORDER BY se.created_at DESC;

-- 14. Complex Analytics Queries

-- Get user health score calculation
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    calculate_health_score(u.id) as health_score
FROM users u
WHERE u.id = $1;

-- Get user health trend analysis
SELECT 
    date,
    avg_value,
    min_value,
    max_value,
    count
FROM get_user_health_trend($1, $2, $3);

-- Get comprehensive user dashboard data
SELECT 
    u.id,
    u.first_name,
    u.last_name,
    u.email,
    u.date_of_birth,
    u.gender,
    u.height,
    u.weight,
    u.blood_type,
    calculate_health_score(u.id) as health_score,
    COUNT(hm.id) as total_metrics,
    MAX(hm.timestamp) as last_metric_date,
    COUNT(DISTINCT d.id) as connected_devices,
    COUNT(r.id) as active_risks,
    COUNT(n.id) as unread_notifications,
    COUNT(rec.id) as unread_recommendations
FROM users u
LEFT JOIN health_metrics hm ON u.id = hm.user_id
LEFT JOIN devices d ON u.id = d.user_id AND d.is_connected = true
LEFT JOIN risk_assessments r ON u.id = r.user_id AND r.risk_level IN ('moderate', 'high', 'critical')
LEFT JOIN notifications n ON u.id = n.user_id AND n.is_read = false
LEFT JOIN recommendations rec ON u.id = rec.user_id AND rec.is_read = false
WHERE u.id = $1 AND u.is_active = true
GROUP BY u.id, u.first_name, u.last_name, u.email, u.date_of_birth, u.gender, u.height, u.weight, u.blood_type;
