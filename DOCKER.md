# Health Guardian AI - Docker Deployment Guide

## 🐳 Docker Overview

Comprehensive Docker deployment strategy for Health Guardian AI covering containerization, orchestration, and production deployment.

## 🎯 Docker Strategy

### Container Architecture

```
┌─────────────────────────────────────┐
│           Load Balancer             │
├─────────────────────────────────────┤
│           API Gateway               │
├─────────────────────────────────────┤
│           Microservices             │
├─────────────────────────────────────┤
│           Databases                 │
├─────────────────────────────────────┤
│           Monitoring                │
└─────────────────────────────────────┘
```

### Container Stack

```yaml
Container Stack:
  Application:
    - API Gateway (Node.js)
    - Auth Service (NestJS)
    - Data Service (Python)
    - AI Service (Python)
    - Notification Service (Node.js)
    - Analytics Service (Go)

  Databases:
    - PostgreSQL (main database)
    - Redis (cache and sessions)
    - ClickHouse (analytics)

  Infrastructure:
    - Nginx (reverse proxy)
    - Prometheus (metrics)
    - Grafana (visualization)
    - ELK Stack (logging)
    - Jaeger (tracing)
```

## 🐳 Docker Configuration

### API Gateway Dockerfile

```dockerfile
# Dockerfile.api-gateway
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build the application
RUN npm run build

# Production image, copy all the files and run the app
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

COPY --from=builder /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

USER nodejs

EXPOSE 3000

ENV PORT=3000

CMD ["node", "dist/server/index.js"]
```

### Auth Service Dockerfile

```dockerfile
# Dockerfile.auth-service
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build the application
RUN npm run build

# Production image, copy all the files and run the app
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

COPY --from=builder /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

USER nodejs

EXPOSE 3001

ENV PORT=3001

CMD ["node", "dist/main.js"]
```

### Data Service Dockerfile

```dockerfile
# Dockerfile.data-service
FROM python:3.11-slim AS base

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create non-root user
RUN adduser --disabled-password --gecos '' appuser
RUN chown -R appuser:appuser /app
USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Run the application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### AI Service Dockerfile

```dockerfile
# Dockerfile.ai-service
FROM python:3.11-slim AS base

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create non-root user
RUN adduser --disabled-password --gecos '' appuser
RUN chown -R appuser:appuser /app
USER appuser

# Expose port
EXPOSE 8001

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8001/health || exit 1

# Run the application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
```

### Database Dockerfile

```dockerfile
# Dockerfile.postgres
FROM postgres:15-alpine

# Set environment variables
ENV POSTGRES_DB=health_guardian
ENV POSTGRES_USER=health_guardian
ENV POSTGRES_PASSWORD=health_guardian_password

# Copy initialization scripts
COPY init-scripts/ /docker-entrypoint-initdb.d/

# Expose port
EXPOSE 5432

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD pg_isready -U $POSTGRES_USER -d $POSTGRES_DB
```

## 🐳 Docker Compose

### Development Environment

```yaml
# docker-compose.dev.yml
version: '3.8'

services:
  # API Gateway
  api-gateway:
    build:
      context: .
      dockerfile: Dockerfile.api-gateway
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian_dev
      - DB_USER=health_guardian
      - DB_PASSWORD=health_guardian_password
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - JWT_SECRET=dev-jwt-secret
    depends_on:
      - postgres
      - redis
    volumes:
      - ./src:/app/src
      - ./logs:/app/logs
    networks:
      - health-guardian-network

  # Auth Service
  auth-service:
    build:
      context: ./services/auth
      dockerfile: Dockerfile.auth-service
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=development
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian_dev
      - DB_USER=health_guardian
      - DB_PASSWORD=health_guardian_password
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - JWT_SECRET=dev-jwt-secret
    depends_on:
      - postgres
      - redis
    volumes:
      - ./services/auth/src:/app/src
      - ./logs:/app/logs
    networks:
      - health-guardian-network

  # Data Service
  data-service:
    build:
      context: ./services/data
      dockerfile: Dockerfile.data-service
    ports:
      - "8000:8000"
    environment:
      - ENV=development
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian_dev
      - DB_USER=health_guardian
      - DB_PASSWORD=health_guardian_password
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - postgres
      - redis
    volumes:
      - ./services/data:/app
      - ./logs:/app/logs
    networks:
      - health-guardian-network

  # AI Service
  ai-service:
    build:
      context: ./services/ai
      dockerfile: Dockerfile.ai-service
    ports:
      - "8001:8001"
    environment:
      - ENV=development
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian_dev
      - DB_USER=health_guardian
      - DB_PASSWORD=health_guardian_password
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    depends_on:
      - postgres
      - redis
    volumes:
      - ./services/ai:/app
      - ./logs:/app/logs
    networks:
      - health-guardian-network

  # PostgreSQL Database
  postgres:
    build:
      context: .
      dockerfile: Dockerfile.postgres
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_DB=health_guardian_dev
      - POSTGRES_USER=health_guardian
      - POSTGRES_PASSWORD=health_guardian_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d
    networks:
      - health-guardian-network

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    networks:
      - health-guardian-network

  # ClickHouse Analytics
  clickhouse:
    image: clickhouse/clickhouse-server:latest
    ports:
      - "8123:8123"
      - "9000:9000"
    environment:
      - CLICKHOUSE_DB=health_guardian_analytics
      - CLICKHOUSE_USER=health_guardian
      - CLICKHOUSE_PASSWORD=health_guardian_password
    volumes:
      - clickhouse_data:/var/lib/clickhouse
    networks:
      - health-guardian-network

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
    depends_on:
      - api-gateway
      - auth-service
      - data-service
      - ai-service
    networks:
      - health-guardian-network

  # Prometheus Monitoring
  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--web.console.libraries=/etc/prometheus/console_libraries'
      - '--web.console.templates=/etc/prometheus/consoles'
      - '--storage.tsdb.retention.time=200h'
      - '--web.enable-lifecycle'
    networks:
      - health-guardian-network

  # Grafana Visualization
  grafana:
    image: grafana/grafana:latest
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana_data:/var/lib/grafana
      - ./monitoring/grafana/dashboards:/var/lib/grafana/dashboards
      - ./monitoring/grafana/provisioning:/etc/grafana/provisioning
    networks:
      - health-guardian-network

volumes:
  postgres_data:
  redis_data:
  clickhouse_data:
  prometheus_data:
  grafana_data:

networks:
  health-guardian-network:
    driver: bridge
```

### Production Environment

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  # API Gateway
  api-gateway:
    build:
      context: .
      dockerfile: Dockerfile.api-gateway
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian
      - DB_USER=health_guardian
      - DB_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - JWT_SECRET=${JWT_SECRET}
      - JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
        reservations:
          memory: 256M
          cpus: '0.25'

  # Auth Service
  auth-service:
    build:
      context: ./services/auth
      dockerfile: Dockerfile.auth-service
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian
      - DB_USER=health_guardian
      - DB_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - JWT_SECRET=${JWT_SECRET}
      - JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 256M
          cpus: '0.25'
        reservations:
          memory: 128M
          cpus: '0.1'

  # Data Service
  data-service:
    build:
      context: ./services/data
      dockerfile: Dockerfile.data-service
    ports:
      - "8000:8000"
    environment:
      - ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian
      - DB_USER=health_guardian
      - DB_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
        reservations:
          memory: 256M
          cpus: '0.25'

  # AI Service
  ai-service:
    build:
      context: ./services/ai
      dockerfile: Dockerfile.ai-service
    ports:
      - "8001:8001"
    environment:
      - ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=health_guardian
      - DB_USER=health_guardian
      - DB_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 1G
          cpus: '1.0'
        reservations:
          memory: 512M
          cpus: '0.5'

  # PostgreSQL Database
  postgres:
    build:
      context: .
      dockerfile: Dockerfile.postgres
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_DB=health_guardian
      - POSTGRES_USER=health_guardian
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '2.0'
        reservations:
          memory: 1G
          cpus: '1.0'

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
        reservations:
          memory: 256M
          cpus: '0.25'

  # ClickHouse Analytics
  clickhouse:
    image: clickhouse/clickhouse-server:latest
    ports:
      - "8123:8123"
      - "9000:9000"
    environment:
      - CLICKHOUSE_DB=health_guardian_analytics
      - CLICKHOUSE_USER=health_guardian
      - CLICKHOUSE_PASSWORD=${CLICKHOUSE_PASSWORD}
    volumes:
      - clickhouse_data:/var/lib/clickhouse
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      resources:
        limits:
          memory: 1G
          cpus: '1.0'
        reservations:
          memory: 512M
          cpus: '0.5'

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
    depends_on:
      - api-gateway
      - auth-service
      - data-service
      - ai-service
    restart: unless-stopped
    networks:
      - health-guardian-network
    deploy:
      resources:
        limits:
          memory: 128M
          cpus: '0.1'
        reservations:
          memory: 64M
          cpus: '0.05'

volumes:
  postgres_data:
  redis_data:
  clickhouse_data:

networks:
  health-guardian-network:
    driver: bridge
```

## 🐳 Kubernetes Deployment

### Namespace

```yaml
# k8s/namespace.yml
apiVersion: v1
kind: Namespace
metadata:
  name: health-guardian
  labels:
    name: health-guardian
```

### ConfigMap

```yaml
# k8s/configmap.yml
apiVersion: v1
kind: ConfigMap
metadata:
  name: health-guardian-config
  namespace: health-guardian
data:
  NODE_ENV: "production"
  DB_HOST: "postgres-service"
  DB_PORT: "5432"
  DB_NAME: "health_guardian"
  REDIS_HOST: "redis-service"
  REDIS_PORT: "6379"
  JWT_SECRET: "your-jwt-secret"
  JWT_REFRESH_SECRET: "your-jwt-refresh-secret"
```

### Secrets

```yaml
# k8s/secrets.yml
apiVersion: v1
kind: Secret
metadata:
  name: health-guardian-secrets
  namespace: health-guardian
type: Opaque
data:
  DB_PASSWORD: <base64-encoded-password>
  REDIS_PASSWORD: <base64-encoded-redis-password>
  CLICKHOUSE_PASSWORD: <base64-encoded-clickhouse-password>
  OPENAI_API_KEY: <base64-encoded-openai-key>
  ANTHROPIC_API_KEY: <base64-encoded-anthropic-key>
```

### API Gateway Deployment

```yaml
# k8s/api-gateway-deployment.yml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
  namespace: health-guardian
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api-gateway
  template:
    metadata:
      labels:
        app: api-gateway
    spec:
      containers:
      - name: api-gateway
        image: health-guardian/api-gateway:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          valueFrom:
            configMapKeyRef:
              name: health-guardian-config
              key: NODE_ENV
        - name: DB_HOST
          valueFrom:
            configMapKeyRef:
              name: health-guardian-config
              key: DB_HOST
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: health-guardian-secrets
              key: DB_PASSWORD
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: api-gateway-service
  namespace: health-guardian
spec:
  selector:
    app: api-gateway
  ports:
  - port: 3000
    targetPort: 3000
  type: ClusterIP
```

### Database Deployment

```yaml
# k8s/postgres-deployment.yml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: health-guardian
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_DB
          valueFrom:
            configMapKeyRef:
              name: health-guardian-config
              key: DB_NAME
        - name: POSTGRES_USER
          value: "health_guardian"
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: health-guardian-secrets
              key: DB_PASSWORD
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
        resources:
          requests:
            memory: "1Gi"
            cpu: "1"
          limits:
            memory: "2Gi"
            cpu: "2"
        livenessProbe:
          exec:
            command:
            - pg_isready
            - -U
            - health_guardian
            - -d
            - health_guardian
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          exec:
            command:
            - pg_isready
            - -U
            - health_guardian
            - -d
            - health_guardian
          initialDelaySeconds: 5
          periodSeconds: 5
      volumes:
      - name: postgres-storage
        persistentVolumeClaim:
          claimName: postgres-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: postgres-service
  namespace: health-guardian
spec:
  selector:
    app: postgres
  ports:
  - port: 5432
    targetPort: 5432
  type: ClusterIP
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-pvc
  namespace: health-guardian
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 20Gi
```

### Ingress

```yaml
# k8s/ingress.yml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: health-guardian-ingress
  namespace: health-guardian
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
spec:
  tls:
  - hosts:
    - api.healthguardian.ai
    secretName: health-guardian-tls
  rules:
  - host: api.healthguardian.ai
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api-gateway-service
            port:
              number: 3000
```

## 🐳 Docker Build Scripts

### Build Script

```bash
#!/bin/bash
# scripts/build.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker and try again."
    exit 1
fi

# Get version from package.json
VERSION=$(node -p "require('./package.json').version")
print_status "Building Health Guardian AI version $VERSION"

# Build API Gateway
print_status "Building API Gateway..."
docker build -f Dockerfile.api-gateway -t health-guardian/api-gateway:$VERSION .
docker tag health-guardian/api-gateway:$VERSION health-guardian/api-gateway:latest

# Build Auth Service
print_status "Building Auth Service..."
docker build -f services/auth/Dockerfile.auth-service -t health-guardian/auth-service:$VERSION ./services/auth
docker tag health-guardian/auth-service:$VERSION health-guardian/auth-service:latest

# Build Data Service
print_status "Building Data Service..."
docker build -f services/data/Dockerfile.data-service -t health-guardian/data-service:$VERSION ./services/data
docker tag health-guardian/data-service:$VERSION health-guardian/data-service:latest

# Build AI Service
print_status "Building AI Service..."
docker build -f services/ai/Dockerfile.ai-service -t health-guardian/ai-service:$VERSION ./services/ai
docker tag health-guardian/ai-service:$VERSION health-guardian/ai-service:latest

print_status "All images built successfully!"

# List built images
print_status "Built images:"
docker images | grep health-guardian
```

### Deploy Script

```bash
#!/bin/bash
# scripts/deploy.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed. Please install Docker Compose and try again."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    print_error ".env file not found. Please create .env file with required environment variables."
    exit 1
fi

# Get environment
ENVIRONMENT=${1:-dev}
print_status "Deploying Health Guardian AI in $ENVIRONMENT environment"

# Deploy based on environment
if [ "$ENVIRONMENT" = "prod" ]; then
    print_status "Deploying production environment..."
    docker-compose -f docker-compose.prod.yml up -d
elif [ "$ENVIRONMENT" = "dev" ]; then
    print_status "Deploying development environment..."
    docker-compose -f docker-compose.dev.yml up -d
else
    print_error "Invalid environment. Use 'dev' or 'prod'."
    exit 1
fi

# Wait for services to be ready
print_status "Waiting for services to be ready..."
sleep 30

# Check service health
print_status "Checking service health..."
docker-compose ps

# Show logs
print_status "Showing recent logs..."
docker-compose logs --tail=50

print_status "Deployment completed successfully!"
```

### Cleanup Script

```bash
#!/bin/bash
# scripts/cleanup.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Get environment
ENVIRONMENT=${1:-dev}
print_status "Cleaning up Health Guardian AI in $ENVIRONMENT environment"

# Stop and remove containers
if [ "$ENVIRONMENT" = "prod" ]; then
    print_status "Stopping production containers..."
    docker-compose -f docker-compose.prod.yml down
elif [ "$ENVIRONMENT" = "dev" ]; then
    print_status "Stopping development containers..."
    docker-compose -f docker-compose.dev.yml down
else
    print_error "Invalid environment. Use 'dev' or 'prod'."
    exit 1
fi

# Remove unused images
print_status "Removing unused images..."
docker image prune -f

# Remove unused volumes
print_status "Removing unused volumes..."
docker volume prune -f

# Remove unused networks
print_status "Removing unused networks..."
docker network prune -f

print_status "Cleanup completed successfully!"
```

## 🐳 Monitoring & Logging

### Prometheus Configuration

```yaml
# monitoring/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "alerts.yml"

scrape_configs:
  - job_name: 'api-gateway'
    static_configs:
      - targets: ['api-gateway:3000']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'auth-service'
    static_configs:
      - targets: ['auth-service:3001']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'data-service'
    static_configs:
      - targets: ['data-service:8000']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'ai-service'
    static_configs:
      - targets: ['ai-service:8001']
    metrics_path: '/metrics'
    scrape_interval: 5s

  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres:5432']
    metrics_path: '/metrics'
    scrape_interval: 15s

  - job_name: 'redis'
    static_configs:
      - targets: ['redis:6379']
    metrics_path: '/metrics'
    scrape_interval: 15s

  - job_name: 'clickhouse'
    static_configs:
      - targets: ['clickhouse:8123']
    metrics_path: '/metrics'
    scrape_interval: 15s
```

### Grafana Dashboard

```yaml
# monitoring/grafana/provisioning/dashboards/dashboard.yml
apiVersion: 1

providers:
  - name: 'default'
    orgId: 1
    folder: ''
    type: file
    disableDeletion: false
    updateIntervalSeconds: 10
    allowUiUpdates: true
    options:
      path: /var/lib/grafana/dashboards
```

### Logging Configuration

```yaml
# monitoring/logging/fluentd.conf
<source>
  @type forward
  port 24224
  bind 0.0.0.0
</source>

<match health-guardian.**>
  @type elasticsearch
  host elasticsearch
  port 9200
  index_name health-guardian
  type_name _doc
  include_tag_key true
  tag_key @log_name
  flush_interval 1s
</match>
```

## 🐳 Security

### Security Scanning

```bash
#!/bin/bash
# scripts/security-scan.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Trivy is installed
if ! command -v trivy &> /dev/null; then
    print_error "Trivy is not installed. Please install Trivy and try again."
    exit 1
fi

print_status "Starting security scan of Health Guardian AI images..."

# Scan API Gateway
print_status "Scanning API Gateway image..."
trivy image health-guardian/api-gateway:latest

# Scan Auth Service
print_status "Scanning Auth Service image..."
trivy image health-guardian/auth-service:latest

# Scan Data Service
print_status "Scanning Data Service image..."
trivy image health-guardian/data-service:latest

# Scan AI Service
print_status "Scanning AI Service image..."
trivy image health-guardian/ai-service:latest

print_status "Security scan completed!"
```

## 📋 Docker Checklist

### Pre-Deployment

- [ ] **Docker Setup**
  - [ ] Docker installed and running
  - [ ] Docker Compose installed
  - [ ] Docker images built
  - [ ] Environment variables configured
  - [ ] SSL certificates configured

- [ ] **Security**
  - [ ] Images scanned for vulnerabilities
  - [ ] Secrets properly configured
  - [ ] Network security configured
  - [ ] Access controls implemented
  - [ ] Security monitoring enabled

### Deployment

- [ ] **Container Deployment**
  - [ ] Containers deployed successfully
  - [ ] Services running and healthy
  - [ ] Load balancer configured
  - [ ] SSL/TLS configured
  - [ ] Monitoring enabled

- [ ] **Database Setup**
  - [ ] Database initialized
  - [ ] Migrations applied
  - [ ] Backup configured
  - [ ] Replication configured
  - [ ] Performance optimized

### Post-Deployment

- [ ] **Monitoring**
  - [ ] Health checks passing
  - [ ] Metrics collection working
  - [ ] Logging configured
  - [ ] Alerts configured
  - [ ] Dashboards created

- [ ] **Maintenance**
  - [ ] Backup procedures tested
  - [ ] Update procedures documented
  - [ ] Scaling procedures tested
  - [ ] Disaster recovery tested
  - [ ] Performance monitoring active

---

## 🎯 Docker Best Practices

### 1. Container Design
- Use multi-stage builds
- Minimize image size
- Use specific base images
- Implement health checks
- Use non-root users

### 2. Security
- Scan images for vulnerabilities
- Use secrets management
- Implement network policies
- Regular security updates
- Access control

### 3. Performance
- Optimize resource usage
- Implement caching
- Use connection pooling
- Monitor performance
- Scale horizontally

### 4. Reliability
- Implement health checks
- Use circuit breakers
- Implement retry logic
- Monitor service health
- Implement graceful shutdown

---

**Remember**: Docker deployment requires careful planning and testing. Regular monitoring, updates, and security scans are essential for maintaining a reliable production environment. For more information, see the main [README.md](README.md) file.