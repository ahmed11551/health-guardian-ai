# Health Guardian AI - Development Configuration

## Environment Variables

### Server Configuration
```env
NODE_ENV=development
PORT=3000
API_VERSION=v1
```

### Database Configuration
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=health_guardian
DB_USER=postgres
DB_PASSWORD=your_password_here
DB_SSL=false
```

### Redis Configuration
```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
```

### JWT Configuration
```env
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
```

### External APIs
```env
APPLE_HEALTHKIT_API_KEY=
GOOGLE_FIT_API_KEY=
OPENWEATHER_API_KEY=
```

### AI/ML Services
```env
OPENAI_API_KEY=
ML_MODEL_ENDPOINT=http://localhost:8000
```

### Security
```env
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### File Upload
```env
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
```

### Monitoring
```env
SENTRY_DSN=
LOG_LEVEL=info
```

### Email Configuration
```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
FROM_EMAIL=noreply@healthguardian.ai
```

### WebSocket Configuration
```env
WS_PORT=3001
WS_CORS_ORIGIN=http://localhost:3000
```

## Development Scripts

### Package.json Scripts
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
    "test:coverage": "jest --coverage",
    "test:ci": "jest --ci --coverage --watchAll=false",
    "lint": "eslint src/**/*.ts",
    "lint:fix": "eslint src/**/*.ts --fix",
    "type-check": "tsc --noEmit",
    "clean": "rimraf dist coverage",
    "prebuild": "npm run clean",
    "prestart": "npm run build"
  }
}
```

## Database Setup

### PostgreSQL Setup
```sql
-- Create database
CREATE DATABASE health_guardian;

-- Create user
CREATE USER health_user WITH PASSWORD 'your_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE health_guardian TO health_user;

-- Connect to database
\c health_guardian;

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO health_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO health_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO health_user;
```

### Redis Setup
```bash
# Start Redis server
redis-server

# Test connection
redis-cli ping
```

## Development Workflow

### 1. Initial Setup
```bash
# Clone repository
git clone <repository-url>
cd health-guardian-ai

# Install dependencies
npm install

# Setup environment
cp env.example .env
# Edit .env with your configuration

# Setup database
createdb health_guardian
# Tables will be created automatically on first run
```

### 2. Development
```bash
# Start development server
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Type check
npm run type-check
```

### 3. Building
```bash
# Build for production
npm run build

# Start production server
npm start
```

## Testing

### Test Configuration
```json
{
  "preset": "ts-jest",
  "testEnvironment": "node",
  "roots": ["<rootDir>/src"],
  "testMatch": [
    "**/__tests__/**/*.ts",
    "**/?(*.)+(spec|test).ts"
  ],
  "transform": {
    "^.+\\.ts$": "ts-jest"
  },
  "collectCoverageFrom": [
    "src/**/*.ts",
    "!src/**/*.d.ts",
    "!src/**/*.test.ts",
    "!src/**/*.spec.ts"
  ],
  "coverageDirectory": "coverage",
  "coverageReporters": [
    "text",
    "lcov",
    "html"
  ],
  "setupFilesAfterEnv": ["<rootDir>/src/tests/setup.ts"],
  "testTimeout": 10000,
  "verbose": true,
  "forceExit": true,
  "clearMocks": true,
  "resetMocks": true,
  "restoreMocks": true
}
```

### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run tests for CI
npm run test:ci
```

## Linting

### ESLint Configuration
```json
{
  "env": {
    "node": true,
    "es2020": true,
    "jest": true
  },
  "extends": [
    "eslint:recommended",
    "@typescript-eslint/recommended"
  ],
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "ecmaVersion": 2020,
    "sourceType": "module",
    "project": "./tsconfig.json"
  },
  "plugins": [
    "@typescript-eslint"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/explicit-function-return-type": "off",
    "@typescript-eslint/explicit-module-boundary-types": "off",
    "@typescript-eslint/no-inferrable-types": "off",
    "@typescript-eslint/no-non-null-assertion": "warn",
    "@typescript-eslint/prefer-const": "error",
    "@typescript-eslint/no-var-requires": "error",
    "no-console": "warn",
    "no-debugger": "error",
    "prefer-const": "error",
    "no-var": "error",
    "eqeqeq": "error",
    "curly": "error",
    "indent": ["error", 2],
    "quotes": ["error", "single"],
    "semi": ["error", "always"],
    "comma-dangle": ["error", "never"],
    "object-curly-spacing": ["error", "always"],
    "array-bracket-spacing": ["error", "never"],
    "space-before-function-paren": ["error", "never"],
    "keyword-spacing": "error",
    "space-infix-ops": "error",
    "space-before-blocks": "error",
    "brace-style": ["error", "1tbs"],
    "camelcase": "error",
    "eol-last": "error",
    "no-trailing-spaces": "error",
    "no-multiple-empty-lines": ["error", { "max": 2 }],
    "no-mixed-spaces-and-tabs": "error",
    "no-unused-expressions": "error",
    "no-duplicate-imports": "error",
    "sort-imports": ["error", {
      "ignoreCase": false,
      "ignoreDeclarationSort": true,
      "ignoreMemberSort": false,
      "memberSyntaxSortOrder": ["none", "all", "multiple", "single"]
    }]
  },
  "ignorePatterns": [
    "dist/",
    "node_modules/",
    "*.js",
    "*.d.ts"
  ]
}
```

## TypeScript Configuration

### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "removeComments": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitThis": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "moduleResolution": "node",
    "baseUrl": "./",
    "paths": {
      "@/*": ["src/*"],
      "@/types/*": ["src/types/*"],
      "@/utils/*": ["src/utils/*"],
      "@/services/*": ["src/services/*"],
      "@/models/*": ["src/models/*"],
      "@/controllers/*": ["src/controllers/*"],
      "@/middleware/*": ["src/middleware/*"]
    },
    "allowSyntheticDefaultImports": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  },
  "include": [
    "src/**/*"
  ],
  "exclude": [
    "node_modules",
    "dist",
    "client",
    "**/*.test.ts",
    "**/*.spec.ts"
  ]
}
```

## Debugging

### VS Code Configuration
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Server",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/src/server/index.ts",
      "outFiles": ["${workspaceFolder}/dist/**/*.js"],
      "env": {
        "NODE_ENV": "development"
      },
      "console": "integratedTerminal",
      "restart": true,
      "protocol": "inspector"
    },
    {
      "name": "Debug Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen",
      "disableOptimisticBPs": true,
      "windows": {
        "program": "${workspaceFolder}/node_modules/jest/bin/jest"
      }
    }
  ]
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

5. **TypeScript compilation errors**
   ```bash
   # Check TypeScript configuration
   npx tsc --noEmit
   ```

6. **Test failures**
   ```bash
   # Run tests with verbose output
   npm test -- --verbose
   # Run specific test
   npm test -- --testNamePattern="Authentication"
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
CREATE INDEX idx_devices_user_connected ON devices(user_id, is_connected);
```

### 2. Redis Caching
```javascript
// Cache frequently accessed data
await RedisService.set('user_profile:123', userData, 300); // 5 minutes
await RedisService.set('health_metrics:123', metrics, 300); // 5 minutes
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
- [ ] Implement proper error handling
- [ ] Add request logging
- [ ] Set up monitoring and alerting

## Monitoring & Logging

### 1. Application Logs
```javascript
// Structured logging
console.log('User login', { userId, timestamp, ip });
console.error('Database error', { error, query, params });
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
7. **Add health checks**
8. **Implement backup strategies**
9. **Set up monitoring and alerting**
10. **Add performance optimization**
