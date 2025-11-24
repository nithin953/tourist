import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible';
import logger from '../logger';

export class RateLimiter {
  private limiter: RateLimiterMemory;
  private enabled: boolean;

  constructor(enabled: boolean, points: number, duration: number) {
    this.enabled = enabled;
    this.limiter = new RateLimiterMemory({
      points,
      duration,
    });

    logger.info('Rate limiter initialized', { enabled, points, duration });
  }

  async consume(key: string, points: number = 1): Promise<RateLimiterRes> {
    if (!this.enabled) {
      return {
        msBeforeNext: 0,
        remainingPoints: Infinity,
        consumedPoints: 0,
        isFirstInDuration: true,
      } as RateLimiterRes;
    }

    try {
      const result = await this.limiter.consume(key, points);
      logger.debug('Rate limit consumed', {
        key,
        remainingPoints: result.remainingPoints,
        consumedPoints: result.consumedPoints,
      });
      return result;
    } catch (error) {
      if (error instanceof Error) {
        logger.warn('Rate limit exceeded', { key });
        throw error;
      }
      throw error;
    }
  }

  async getRemainingPoints(key: string): Promise<number> {
    if (!this.enabled) {
      return Infinity;
    }

    try {
      const result = await this.limiter.get(key);
      return result ? result.remainingPoints : Infinity;
    } catch (error) {
      logger.error('Error getting remaining points', {
        error: error instanceof Error ? error.message : 'Unknown error',
        key,
      });
      return 0;
    }
  }

  async reset(key: string): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      await this.limiter.delete(key);
      logger.debug('Rate limit reset', { key });
    } catch (error) {
      logger.error('Error resetting rate limit', {
        error: error instanceof Error ? error.message : 'Unknown error',
        key,
      });
    }
  }
}
