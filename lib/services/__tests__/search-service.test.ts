import { SearchService } from '../search-service';
import { GeocodingProvider, SearchQuery, SearchResult } from '../../types/search';

class MockGeocodingProvider implements GeocodingProvider {
  async search(params: SearchQuery): Promise<SearchResult[]> {
    return [
      {
        name: `Result for ${params.query}`,
        coordinates: { latitude: 0, longitude: 0 },
        country: 'Test Country',
        relevance: 1,
      },
    ];
  }
}

class FailingGeocodingProvider implements GeocodingProvider {
  async search(params: SearchQuery): Promise<SearchResult[]> {
    throw new Error('Provider error');
  }
}

describe('SearchService', () => {
  it('should perform search without caching or rate limiting', async () => {
    const service = new SearchService({
      provider: new MockGeocodingProvider(),
      cache: { enabled: false, ttl: 0 },
      rateLimit: { enabled: false, points: 0, duration: 0 },
    });

    const results = await service.search({ query: 'test' });

    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Result for test');
  });

  it('should cache results when caching is enabled', async () => {
    const mockProvider = new MockGeocodingProvider();
    const searchSpy = jest.spyOn(mockProvider, 'search');

    const service = new SearchService({
      provider: mockProvider,
      cache: { enabled: true, ttl: 3600 },
      rateLimit: { enabled: false, points: 0, duration: 0 },
    });

    await service.search({ query: 'test' });
    await service.search({ query: 'test' });

    expect(searchSpy).toHaveBeenCalledTimes(1);
  });

  it('should enforce rate limiting when enabled', async () => {
    const service = new SearchService({
      provider: new MockGeocodingProvider(),
      cache: { enabled: false, ttl: 0 },
      rateLimit: { enabled: true, points: 2, duration: 60 },
    });

    await service.search({ query: 'test1' }, 'client-1');
    await service.search({ query: 'test2' }, 'client-1');

    await expect(
      service.search({ query: 'test3' }, 'client-1')
    ).rejects.toThrow('Rate limit exceeded');
  });

  it('should handle provider errors', async () => {
    const service = new SearchService({
      provider: new FailingGeocodingProvider(),
      cache: { enabled: false, ttl: 0 },
      rateLimit: { enabled: false, points: 0, duration: 0 },
    });

    await expect(service.search({ query: 'test' })).rejects.toThrow('Provider error');
  });

  it('should generate different cache keys for different parameters', async () => {
    const mockProvider = new MockGeocodingProvider();
    const searchSpy = jest.spyOn(mockProvider, 'search');

    const service = new SearchService({
      provider: mockProvider,
      cache: { enabled: true, ttl: 3600 },
      rateLimit: { enabled: false, points: 0, duration: 0 },
    });

    await service.search({ query: 'paris' });
    await service.search({ query: 'paris', country: 'fr' });
    await service.search({ query: 'london' });

    expect(searchSpy).toHaveBeenCalledTimes(3);
  });

  it('should not cache empty results', async () => {
    class EmptyResultProvider implements GeocodingProvider {
      callCount = 0;
      async search(params: SearchQuery): Promise<SearchResult[]> {
        this.callCount++;
        return [];
      }
    }

    const emptyProvider = new EmptyResultProvider();

    const service = new SearchService({
      provider: emptyProvider,
      cache: { enabled: true, ttl: 3600 },
      rateLimit: { enabled: false, points: 0, duration: 0 },
    });

    await service.search({ query: 'nonexistent' });
    await service.search({ query: 'nonexistent' });

    expect(emptyProvider.callCount).toBe(2);
  });

  it('should clear cache', async () => {
    const mockProvider = new MockGeocodingProvider();
    const searchSpy = jest.spyOn(mockProvider, 'search');

    const service = new SearchService({
      provider: mockProvider,
      cache: { enabled: true, ttl: 3600 },
      rateLimit: { enabled: false, points: 0, duration: 0 },
    });

    await service.search({ query: 'test' });
    await service.clearCache();
    await service.search({ query: 'test' });

    expect(searchSpy).toHaveBeenCalledTimes(2);
  });
});
