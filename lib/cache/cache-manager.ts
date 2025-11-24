import Redis from 'ioredis';
import { SearchResult } from '../types/search';
import logger from '../logger';

export interface CacheManager {
  get(key: string): Promise<SearchResult[] | null>;
  set(key: string, value: SearchResult[], ttl: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}

export class InMemoryCache implements CacheManager {
  private cache: Map<string, { value: SearchResult[]; expiresAt: number }> = new Map();

  async get(key: string): Promise<SearchResult[] | null> {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    logger.debug('Cache hit (in-memory)', { key });
    return entry.value;
  }

  async set(key: string, value: SearchResult[], ttl: number): Promise<void> {
    const expiresAt = Date.now() + ttl * 1000;
    this.cache.set(key, { value, expiresAt });
    logger.debug('Cache set (in-memory)', { key, ttl });
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
    logger.debug('Cache delete (in-memory)', { key });
  }

  async clear(): Promise<void> {
    this.cache.clear();
    logger.debug('Cache cleared (in-memory)');
  }
}

export class RedisCache implements CacheManager {
  private client: Redis;

  constructor(redisUrl: string) {
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    this.client.on('error', (error) => {
      logger.error('Redis connection error', { error: error.message });
    });

    this.client.on('connect', () => {
      logger.info('Redis connected successfully');
    });
  }

  async get(key: string): Promise<SearchResult[] | null> {
    try {
      const value = await this.client.get(key);

      if (!value) {
        return null;
      }

      logger.debug('Cache hit (Redis)', { key });
      return JSON.parse(value) as SearchResult[];
    } catch (error) {
      logger.error('Redis get error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        key,
      });
      return null;
    }
  }

  async set(key: string, value: SearchResult[], ttl: number): Promise<void> {
    try {
      await this.client.setex(key, ttl, JSON.stringify(value));
      logger.debug('Cache set (Redis)', { key, ttl });
    } catch (error) {
      logger.error('Redis set error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        key,
      });
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.del(key);
      logger.debug('Cache delete (Redis)', { key });
    } catch (error) {
      logger.error('Redis delete error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        key,
      });
    }
  }

  async clear(): Promise<void> {
    try {
      await this.client.flushdb();
      logger.debug('Cache cleared (Redis)');
    } catch (error) {
      logger.error('Redis clear error', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  async disconnect(): Promise<void> {
    await this.client.quit();
  }
}

export function createCacheManager(redisUrl?: string): CacheManager {
  if (redisUrl) {
    try {
      logger.info('Initializing Redis cache', { redisUrl: redisUrl.replace(/:[^:@]+@/, ':****@') });
      return new RedisCache(redisUrl);
    } catch (error) {
      logger.warn('Failed to initialize Redis, falling back to in-memory cache', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return new InMemoryCache();
    }
  }

  logger.info('Initializing in-memory cache');
  return new InMemoryCache();
}
