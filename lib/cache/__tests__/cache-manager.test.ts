import { InMemoryCache } from '../cache-manager';
import { SearchResult } from '../../types/search';

describe('InMemoryCache', () => {
  let cache: InMemoryCache;

  const mockResults: SearchResult[] = [
    {
      name: 'Paris, France',
      coordinates: { latitude: 48.8566, longitude: 2.3522 },
      country: 'France',
      relevance: 1,
    },
  ];

  beforeEach(() => {
    cache = new InMemoryCache();
  });

  it('should return null for non-existent key', async () => {
    const result = await cache.get('non-existent');
    expect(result).toBeNull();
  });

  it('should store and retrieve values', async () => {
    await cache.set('test-key', mockResults, 3600);
    const result = await cache.get('test-key');
    expect(result).toEqual(mockResults);
  });

  it('should expire values after TTL', async () => {
    await cache.set('test-key', mockResults, 1);
    
    await new Promise((resolve) => setTimeout(resolve, 1100));
    
    const result = await cache.get('test-key');
    expect(result).toBeNull();
  });

  it('should delete values', async () => {
    await cache.set('test-key', mockResults, 3600);
    await cache.delete('test-key');
    const result = await cache.get('test-key');
    expect(result).toBeNull();
  });

  it('should clear all values', async () => {
    await cache.set('key1', mockResults, 3600);
    await cache.set('key2', mockResults, 3600);
    
    await cache.clear();
    
    const result1 = await cache.get('key1');
    const result2 = await cache.get('key2');
    
    expect(result1).toBeNull();
    expect(result2).toBeNull();
  });

  it('should not return expired values', async () => {
    await cache.set('test-key', mockResults, 0);
    
    await new Promise((resolve) => setTimeout(resolve, 100));
    
    const result = await cache.get('test-key');
    expect(result).toBeNull();
  });
});
