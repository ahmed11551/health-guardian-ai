# Health Guardian AI - Deployment Guide

## 🚀 Production Deployment

### Prerequisites

- Node.js 18+ (LTS recommended)
- PostgreSQL 13+
- Redis 6+
- PM2 (for process management)
- Nginx (for reverse proxy)
- SSL certificate

### 1. Server Setup

#### Ubuntu/Debian
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Install Redis
sudo apt install redis-server -y

# Install Nginx
sudo apt install nginx -y

# Install PM2
sudo npm install -g pm2
```

#### CentOS/RHEL
```bash
# Update system
sudo yum update -y

# Install Node.js
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Install PostgreSQL
sudo yum install postgresql-server postgresql-contrib -y
sudo postgresql-setup initdb
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Install Redis
sudo yum install redis -y
sudo systemctl enable redis
sudo systemctl start redis

# Install Nginx
sudo yum install nginx -y
sudo systemctl enable nginx
sudo systemctl start nginx

# Install PM2
sudo npm install -g pm2
```

### 2. Database Setup

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE DATABASE health_guardian;
CREATE USER health_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE health_guardian TO health_user;

# Exit psql
\q
```

### 3. Application Deployment

#### Clone and Setup
```bash
# Clone repository
git clone <repository-url>
cd health-guardian-ai

# Install dependencies
npm install

# Build application
npm run build

# Create production environment file
cp env.example .env.production
```

#### Production Environment Configuration
```env
# .env.production
NODE_ENV=production
PORT=3000
API_VERSION=v1

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=health_guardian
DB_USER=health_user
DB_PASSWORD=your_secure_password
DB_SSL=true

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT
JWT_SECRET=your_super_secure_jwt_secret_key
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# External APIs
APPLE_HEALTHKIT_API_KEY=your_apple_key
GOOGLE_FIT_API_KEY=your_google_key
OPENWEATHER_API_KEY=your_weather_key

# AI/ML Services
OPENAI_API_KEY=your_openai_key
ML_MODEL_ENDPOINT=https://your-ml-service.com

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=/var/www/health-guardian/uploads

# Monitoring
SENTRY_DSN=your_sentry_dsn
LOG_LEVEL=info

# Email
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=noreply@healthguardian.ai
SMTP_PASS=your_smtp_password
FROM_EMAIL=noreply@healthguardian.ai

# WebSocket
WS_PORT=3001
WS_CORS_ORIGIN=https://healthguardian.ai
```

### 4. PM2 Configuration

#### Create PM2 Ecosystem File
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'health-guardian-api',
    script: './dist/server/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024',
    watch: false,
    ignore_watch: ['node_modules', 'logs'],
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
```

#### Start Application with PM2
```bash
# Start application
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u $USER --hp $HOME

# Monitor application
pm2 monit
```

### 5. Nginx Configuration

#### Create Nginx Configuration
```nginx
# /etc/nginx/sites-available/health-guardian
server {
    listen 80;
    server_name healthguardian.ai www.healthguardian.ai;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name healthguardian.ai www.healthguardian.ai;

    # SSL Configuration
    ssl_certificate /etc/ssl/certs/healthguardian.ai.crt;
    ssl_certificate_key /etc/ssl/private/healthguardian.ai.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security Headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

    # API Routes
    location /api/ {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # WebSocket Support
    location /socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Static Files
    location /static/ {
        alias /var/www/health-guardian/public/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Health Check
    location /health {
        proxy_pass http://localhost:3000;
        access_log off;
    }

    # Login Rate Limiting
    location /api/v1/auth/login {
        limit_req zone=login burst=5 nodelay;
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # File Upload Size Limit
    client_max_body_size 10M;

    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/json
        application/javascript
        application/xml+rss
        application/atom+xml
        image/svg+xml;
}
```

#### Enable Nginx Configuration
```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/health-guardian /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### 6. SSL Certificate Setup

#### Using Let's Encrypt (Recommended)
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain certificate
sudo certbot --nginx -d healthguardian.ai -d www.healthguardian.ai

# Test auto-renewal
sudo certbot renew --dry-run
```

#### Manual SSL Certificate
```bash
# Generate private key
sudo openssl genrsa -out /etc/ssl/private/healthguardian.ai.key 2048

# Generate certificate signing request
sudo openssl req -new -key /etc/ssl/private/healthguardian.ai.key -out /etc/ssl/certs/healthguardian.ai.csr

# Generate self-signed certificate (for testing)
sudo openssl x509 -req -days 365 -in /etc/ssl/certs/healthguardian.ai.csr -signkey /etc/ssl/private/healthguardian.ai.key -out /etc/ssl/certs/healthguardian.ai.crt
```

### 7. Firewall Configuration

```bash
# Configure UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw enable

# Check status
sudo ufw status
```

### 8. Monitoring and Logging

#### Setup Log Rotation
```bash
# Create logrotate configuration
sudo nano /etc/logrotate.d/health-guardian

# Add configuration
/var/www/health-guardian/logs/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reload health-guardian-api
    endscript
}
```

#### Setup Monitoring
```bash
# Install monitoring tools
sudo apt install htop iotop nethogs -y

# Setup PM2 monitoring
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
pm2 set pm2-logrotate:compress true
```

### 9. Backup Strategy

#### Database Backup
```bash
# Create backup script
sudo nano /usr/local/bin/backup-health-guardian.sh

#!/bin/bash
BACKUP_DIR="/var/backups/health-guardian"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="health_guardian"
DB_USER="health_user"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
pg_dump -h localhost -U $DB_USER -d $DB_NAME > $BACKUP_DIR/health_guardian_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/health_guardian_$DATE.sql

# Remove backups older than 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

# Make executable
sudo chmod +x /usr/local/bin/backup-health-guardian.sh

# Add to crontab
sudo crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-health-guardian.sh
```

#### Application Backup
```bash
# Create application backup script
sudo nano /usr/local/bin/backup-app.sh

#!/bin/bash
APP_DIR="/var/www/health-guardian"
BACKUP_DIR="/var/backups/health-guardian/app"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup application
tar -czf $BACKUP_DIR/health_guardian_app_$DATE.tar.gz -C $APP_DIR .

# Remove backups older than 7 days
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

# Make executable
sudo chmod +x /usr/local/bin/backup-app.sh

# Add to crontab
sudo crontab -e
# Add: 0 3 * * * /usr/local/bin/backup-app.sh
```

### 10. Health Checks

#### Create Health Check Script
```bash
# Create health check script
sudo nano /usr/local/bin/health-check.sh

#!/bin/bash
API_URL="https://healthguardian.ai/health"
LOG_FILE="/var/log/health-check.log"

# Check API health
response=$(curl -s -o /dev/null -w "%{http_code}" $API_URL)

if [ $response -eq 200 ]; then
    echo "$(date): API is healthy" >> $LOG_FILE
else
    echo "$(date): API is unhealthy (HTTP $response)" >> $LOG_FILE
    # Restart PM2 process
    pm2 restart health-guardian-api
fi

# Make executable
sudo chmod +x /usr/local/bin/health-check.sh

# Add to crontab
sudo crontab -e
# Add: */5 * * * * /usr/local/bin/health-check.sh
```

### 11. Performance Optimization

#### PostgreSQL Optimization
```bash
# Edit PostgreSQL configuration
sudo nano /etc/postgresql/13/main/postgresql.conf

# Add optimizations
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100

# Restart PostgreSQL
sudo systemctl restart postgresql
```

#### Redis Optimization
```bash
# Edit Redis configuration
sudo nano /etc/redis/redis.conf

# Add optimizations
maxmemory 256mb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000

# Restart Redis
sudo systemctl restart redis
```

### 12. Security Hardening

#### System Security
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install fail2ban
sudo apt install fail2ban -y

# Configure fail2ban
sudo nano /etc/fail2ban/jail.local

[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 3

[sshd]
enabled = true
port = ssh
logpath = /var/log/auth.log

[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/error.log

# Start fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

#### Application Security
```bash
# Set proper permissions
sudo chown -R www-data:www-data /var/www/health-guardian
sudo chmod -R 755 /var/www/health-guardian
sudo chmod -R 600 /var/www/health-guardian/.env.production

# Create uploads directory
sudo mkdir -p /var/www/health-guardian/uploads
sudo chown www-data:www-data /var/www/health-guardian/uploads
sudo chmod 755 /var/www/health-guardian/uploads
```

### 13. Deployment Checklist

- [ ] Server setup completed
- [ ] Database configured and secured
- [ ] Redis configured and secured
- [ ] Application built and deployed
- [ ] PM2 configured and running
- [ ] Nginx configured and running
- [ ] SSL certificate installed
- [ ] Firewall configured
- [ ] Monitoring setup
- [ ] Backup strategy implemented
- [ ] Health checks configured
- [ ] Performance optimized
- [ ] Security hardened
- [ ] Logs configured
- [ ] Error tracking setup

### 14. Troubleshooting

#### Common Issues

1. **Application won't start**
   ```bash
   # Check PM2 logs
   pm2 logs health-guardian-api
   
   # Check application logs
   tail -f /var/www/health-guardian/logs/combined.log
   ```

2. **Database connection failed**
   ```bash
   # Check PostgreSQL status
   sudo systemctl status postgresql
   
   # Check connection
   psql -h localhost -U health_user -d health_guardian
   ```

3. **Redis connection failed**
   ```bash
   # Check Redis status
   sudo systemctl status redis
   
   # Test connection
   redis-cli ping
   ```

4. **Nginx errors**
   ```bash
   # Check Nginx status
   sudo systemctl status nginx
   
   # Check configuration
   sudo nginx -t
   
   # Check error logs
   sudo tail -f /var/log/nginx/error.log
   ```

5. **SSL certificate issues**
   ```bash
   # Check certificate
   sudo certbot certificates
   
   # Renew certificate
   sudo certbot renew
   ```

### 15. Maintenance

#### Regular Maintenance Tasks

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Update Node.js packages
cd /var/www/health-guardian
npm update

# Restart services
sudo systemctl restart postgresql
sudo systemctl restart redis
sudo systemctl restart nginx
pm2 restart health-guardian-api

# Check disk space
df -h

# Check memory usage
free -h

# Check process status
pm2 status
```

#### Monitoring Commands

```bash
# Check system resources
htop

# Check disk I/O
iotop

# Check network usage
nethogs

# Check PM2 status
pm2 monit

# Check logs
pm2 logs health-guardian-api
```

---

## 🎉 Deployment Complete!

Your Health Guardian AI application is now deployed and ready for production use. Monitor the application regularly and perform maintenance tasks as needed.

For support and troubleshooting, refer to the main [README.md](README.md) file or contact the development team.
