# Health Guardian AI - Development Dependencies

## Required Software

### Core Requirements
- **Node.js**: 18.0.0+ (LTS recommended)
- **npm**: 8.0.0+ (comes with Node.js)
- **PostgreSQL**: 13.0+ 
- **Redis**: 6.0+

### Development Tools
- **TypeScript**: 5.3.2+
- **ESLint**: 8.54.0+
- **Jest**: 29.7.0+
- **Nodemon**: 3.0.2+

### Database Tools
- **pg**: PostgreSQL client for Node.js
- **redis**: Redis client for Node.js

### Security & Validation
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT token handling
- **joi**: Data validation
- **helmet**: Security headers
- **cors**: Cross-origin resource sharing

### API & Server
- **express**: Web framework
- **socket.io**: WebSocket support
- **compression**: Response compression
- **express-rate-limit**: Rate limiting
- **multer**: File upload handling

### Utilities
- **dotenv**: Environment variables
- **axios**: HTTP client
- **node-cron**: Scheduled tasks
- **concurrently**: Run multiple commands

## Installation Commands

### Install all dependencies
```bash
npm install
```

### Install specific dependency
```bash
npm install <package-name>
```

### Install development dependency
```bash
npm install --save-dev <package-name>
```

## Environment Setup

### 1. Install Node.js
```bash
# Using Node Version Manager (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18
```

### 2. Install PostgreSQL
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# macOS (using Homebrew)
brew install postgresql
brew services start postgresql

# Windows
# Download from https://www.postgresql.org/download/windows/
```

### 3. Install Redis
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install redis-server

# macOS (using Homebrew)
brew install redis
brew services start redis

# Windows
# Download from https://github.com/microsoftarchive/redis/releases
```

### 4. Create Database
```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE health_guardian;
CREATE USER health_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE health_guardian TO health_user;
\q
```

## Development Workflow

### 1. Clone Repository
```bash
git clone <repository-url>
cd health-guardian-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Environment
```bash
cp env.example .env
# Edit .env with your configuration
```

### 4. Start Development Server
```bash
npm run dev
```

### 5. Run Tests
```bash
npm test
```

### 6. Lint Code
```bash
npm run lint
npm run lint:fix
```

## Package Scripts

```json
{
  "scripts": {
    "dev": "concurrently \"npm run dev:server\" \"npm run dev:client\"",
    "dev:server": "nodemon src/server/index.ts",
    "dev:client": "cd client && npm run dev",
    "build": "npm run build:server && npm run build:client",
    "build:server": "tsc -p tsconfig.server.json",
    "build:client": "cd client && npm run build",
    "start": "node dist/server/index.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src/**/*.ts",
    "lint:fix": "eslint src/**/*.ts --fix"
  }
}
```

## Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Find process using port 3000
   lsof -i :3000
   # Kill process
   kill -9 <PID>
   ```

2. **Database connection failed**
   ```bash
   # Check PostgreSQL status
   sudo systemctl status postgresql
   # Start PostgreSQL
   sudo systemctl start postgresql
   ```

3. **Redis connection failed**
   ```bash
   # Check Redis status
   sudo systemctl status redis
   # Start Redis
   sudo systemctl start redis
   ```

4. **Permission denied**
   ```bash
   # Fix npm permissions
   sudo chown -R $(whoami) ~/.npm
   ```

### Debug Mode

```bash
# Enable debug logging
DEBUG=* npm run dev

# Enable specific debug
DEBUG=health-guardian:* npm run dev
```

## Performance Optimization

### 1. Database Indexing
```sql
-- Add indexes for better performance
CREATE INDEX idx_health_metrics_user_timestamp ON health_metrics(user_id, timestamp);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);
```

### 2. Redis Caching
```javascript
// Cache frequently accessed data
await RedisService.set('user_profile:123', userData, 300); // 5 minutes
```

### 3. Connection Pooling
```javascript
// Configure PostgreSQL connection pool
const pool = new Pool({
  min: 2,
  max: 10,
  idle: 30000
});
```

## Security Checklist

- [ ] Change default JWT secret
- [ ] Use strong database passwords
- [ ] Enable SSL/TLS in production
- [ ] Configure CORS properly
- [ ] Set up rate limiting
- [ ] Validate all input data
- [ ] Use environment variables for secrets
- [ ] Regular security updates

## Monitoring & Logging

### 1. Application Logs
```javascript
// Structured logging
console.log('User login', { userId, timestamp, ip });
```

### 2. Error Tracking
```javascript
// Error handling
try {
  // risky operation
} catch (error) {
  console.error('Operation failed', { error, context });
}
```

### 3. Performance Monitoring
```javascript
// Request timing
const start = Date.now();
// ... operation
const duration = Date.now() - start;
console.log('Operation completed', { duration, operation });
```

## Next Steps

1. **Set up CI/CD pipeline**
2. **Add comprehensive testing**
3. **Implement monitoring**
4. **Add API documentation**
5. **Set up staging environment**
6. **Configure production deployment**

---

For more information, see the main [README.md](README.md) file.
