import { SearchQuery, SearchResult, SearchServiceConfig } from '../types/search';
import { CacheManager } from '../cache/cache-manager';
import { RateLimiter } from '../rate-limiter/rate-limiter';
import logger from '../logger';

export class SearchService {
  private provider;
  private cache: CacheManager | null;
  private cacheTtl: number;
  private rateLimiter: RateLimiter | null;

  constructor(config: SearchServiceConfig) {
    this.provider = config.provider;
    
    if (config.cache.enabled) {
      const { createCacheManager } = require('../cache/cache-manager');
      this.cache = createCacheManager(config.cache.redisUrl);
      this.cacheTtl = config.cache.ttl;
      logger.info('Search service initialized with caching enabled', {
        ttl: this.cacheTtl,
        redisEnabled: !!config.cache.redisUrl,
      });
    } else {
      this.cache = null;
      this.cacheTtl = 0;
      logger.info('Search service initialized without caching');
    }

    if (config.rateLimit.enabled) {
      this.rateLimiter = new RateLimiter(
        true,
        config.rateLimit.points,
        config.rateLimit.duration
      );
    } else {
      this.rateLimiter = null;
    }
  }

  async search(params: SearchQuery, clientId: string = 'anonymous'): Promise<SearchResult[]> {
    const { query, limit = 10, country, language } = params;

    if (this.rateLimiter) {
      try {
        await this.rateLimiter.consume(clientId);
      } catch (error) {
        logger.warn('Rate limit exceeded for client', { clientId });
        throw new Error('Rate limit exceeded. Please try again later.');
      }
    }

    const cacheKey = this.generateCacheKey(query, limit, country, language);

    if (this.cache) {
      const cachedResults = await this.cache.get(cacheKey);
      if (cachedResults) {
        logger.info('Returning cached results', { query, resultCount: cachedResults.length });
        return cachedResults;
      }
    }

    try {
      const results = await this.provider.search(params);

      if (this.cache && results.length > 0) {
        await this.cache.set(cacheKey, results, this.cacheTtl);
      }

      logger.info('Search completed successfully', {
        query,
        resultCount: results.length,
        clientId,
      });

      return results;
    } catch (error) {
      logger.error('Search failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        query,
        clientId,
      });
      throw error;
    }
  }

  private generateCacheKey(
    query: string,
    limit: number,
    country?: string,
    language?: string
  ): string {
    const parts = [
      'search',
      query.toLowerCase().trim(),
      `limit:${limit}`,
    ];

    if (country) {
      parts.push(`country:${country}`);
    }

    if (language) {
      parts.push(`lang:${language}`);
    }

    return parts.join(':');
  }

  async clearCache(): Promise<void> {
    if (this.cache) {
      await this.cache.clear();
      logger.info('Search cache cleared');
    }
  }
}
