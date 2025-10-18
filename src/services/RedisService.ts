import { createClient, RedisClientType } from 'redis';
import { CacheConfig } from '../types/database';
import { AppError } from '../utils/errors';

export class RedisService {
  private static instance: RedisService;
  private client: RedisClientType;
  private isInitialized = false;

  private constructor() {
    const config: CacheConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
      db: 0,
      ttl: 3600 // 1 hour default
    };

    this.client = createClient({
      socket: {
        host: config.host,
        port: config.port,
      },
      password: config.password,
      database: config.db,
    });

    this.client.on('error', (err) => {
      console.error('❌ Redis Client Error:', err);
    });

    this.client.on('connect', () => {
      console.log('🔌 Redis Client Connected');
    });

    this.client.on('ready', () => {
      console.log('✅ Redis Client Ready');
    });

    this.client.on('end', () => {
      console.log('🔌 Redis Client Disconnected');
    });
  }

  public static getInstance(): RedisService {
    if (!RedisService.instance) {
      RedisService.instance = new RedisService();
    }
    return RedisService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      await this.client.connect();
      this.isInitialized = true;
      console.log('✅ Redis service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Redis service:', error);
      throw new AppError('Redis initialization failed', 500, true);
    }
  }

  public async get<T = any>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('❌ Redis GET error:', error);
      return null;
    }
  }

  public async set<T = any>(
    key: string, 
    value: T, 
    ttl?: number
  ): Promise<boolean> {
    try {
      const serializedValue = JSON.stringify(value);
      if (ttl) {
        await this.client.setEx(key, ttl, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }
      return true;
    } catch (error) {
      console.error('❌ Redis SET error:', error);
      return false;
    }
  }

  public async del(key: string): Promise<boolean> {
    try {
      const result = await this.client.del(key);
      return result > 0;
    } catch (error) {
      console.error('❌ Redis DEL error:', error);
      return false;
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('❌ Redis EXISTS error:', error);
      return false;
    }
  }

  public async expire(key: string, ttl: number): Promise<boolean> {
    try {
      const result = await this.client.expire(key, ttl);
      return result;
    } catch (error) {
      console.error('❌ Redis EXPIRE error:', error);
      return false;
    }
  }

  public async keys(pattern: string): Promise<string[]> {
    try {
      return await this.client.keys(pattern);
    } catch (error) {
      console.error('❌ Redis KEYS error:', error);
      return [];
    }
  }

  public async hGet(key: string, field: string): Promise<string | null> {
    try {
      return await this.client.hGet(key, field);
    } catch (error) {
      console.error('❌ Redis HGET error:', error);
      return null;
    }
  }

  public async hSet(key: string, field: string, value: string): Promise<boolean> {
    try {
      await this.client.hSet(key, field, value);
      return true;
    } catch (error) {
      console.error('❌ Redis HSET error:', error);
      return false;
    }
  }

  public async hGetAll(key: string): Promise<Record<string, string>> {
    try {
      return await this.client.hGetAll(key);
    } catch (error) {
      console.error('❌ Redis HGETALL error:', error);
      return {};
    }
  }

  public async hDel(key: string, field: string): Promise<boolean> {
    try {
      const result = await this.client.hDel(key, field);
      return result > 0;
    } catch (error) {
      console.error('❌ Redis HDEL error:', error);
      return false;
    }
  }

  public async lPush(key: string, ...values: string[]): Promise<number> {
    try {
      return await this.client.lPush(key, ...values);
    } catch (error) {
      console.error('❌ Redis LPUSH error:', error);
      return 0;
    }
  }

  public async rPop(key: string): Promise<string | null> {
    try {
      return await this.client.rPop(key);
    } catch (error) {
      console.error('❌ Redis RPOP error:', error);
      return null;
    }
  }

  public async lRange(key: string, start: number, stop: number): Promise<string[]> {
    try {
      return await this.client.lRange(key, start, stop);
    } catch (error) {
      console.error('❌ Redis LRANGE error:', error);
      return [];
    }
  }

  public async sAdd(key: string, ...members: string[]): Promise<number> {
    try {
      return await this.client.sAdd(key, ...members);
    } catch (error) {
      console.error('❌ Redis SADD error:', error);
      return 0;
    }
  }

  public async sMembers(key: string): Promise<string[]> {
    try {
      return await this.client.sMembers(key);
    } catch (error) {
      console.error('❌ Redis SMEMBERS error:', error);
      return [];
    }
  }

  public async sRem(key: string, ...members: string[]): Promise<number> {
    try {
      return await this.client.sRem(key, ...members);
    } catch (error) {
      console.error('❌ Redis SREM error:', error);
      return 0;
    }
  }

  // Health-specific cache methods
  public async cacheUserSession(userId: string, sessionData: any, ttl = 3600): Promise<void> {
    await this.set(`user_session:${userId}`, sessionData, ttl);
  }

  public async getUserSession(userId: string): Promise<any> {
    return await this.get(`user_session:${userId}`);
  }

  public async cacheHealthMetrics(userId: string, metrics: any[], ttl = 300): Promise<void> {
    await this.set(`health_metrics:${userId}`, metrics, ttl);
  }

  public async getCachedHealthMetrics(userId: string): Promise<any[]> {
    return await this.get(`health_metrics:${userId}`) || [];
  }

  public async cacheRiskAssessment(userId: string, assessment: any, ttl = 1800): Promise<void> {
    await this.set(`risk_assessment:${userId}`, assessment, ttl);
  }

  public async getCachedRiskAssessment(userId: string): Promise<any> {
    return await this.get(`risk_assessment:${userId}`);
  }

  public async cacheDeviceData(deviceId: string, data: any, ttl = 60): Promise<void> {
    await this.set(`device_data:${deviceId}`, data, ttl);
  }

  public async getCachedDeviceData(deviceId: string): Promise<any> {
    return await this.get(`device_data:${deviceId}`);
  }

  public async addToHealthQueue(userId: string, data: any): Promise<void> {
    await this.lPush(`health_queue:${userId}`, JSON.stringify(data));
  }

  public async processHealthQueue(userId: string): Promise<any[]> {
    const items = await this.lRange(`health_queue:${userId}`, 0, -1);
    return items.map(item => JSON.parse(item));
  }

  public async clearHealthQueue(userId: string): Promise<void> {
    await this.del(`health_queue:${userId}`);
  }

  public async addActiveUser(userId: string): Promise<void> {
    await this.sAdd('active_users', userId);
  }

  public async removeActiveUser(userId: string): Promise<void> {
    await this.sRem('active_users', userId);
  }

  public async getActiveUsers(): Promise<string[]> {
    return await this.sMembers('active_users');
  }

  public async isUserActive(userId: string): Promise<boolean> {
    const members = await this.sMembers('active_users');
    return members.includes(userId);
  }

  public async close(): Promise<void> {
    if (this.client && this.isInitialized) {
      await this.client.quit();
      console.log('✅ Redis connection closed');
    }
  }

  public getClient(): RedisClientType {
    return this.client;
  }
}

export default RedisService.getInstance();
