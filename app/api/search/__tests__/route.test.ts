import { NextRequest } from 'next/server';
import { GET } from '../route';

jest.mock('@/lib/providers/mapbox', () => ({
  MapboxGeocodingProvider: jest.fn().mockImplementation(() => ({
    search: jest.fn().mockResolvedValue([
      {
        name: 'Paris, France',
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        country: 'France',
        relevance: 1,
        placeType: 'place',
        region: 'Île-de-France',
        context: 'Paris',
      },
    ]),
  })),
}));

describe('/api/search', () => {
  beforeEach(() => {
    process.env.MAPBOX_ACCESS_TOKEN = 'test-token';
    process.env.CACHE_ENABLED = 'false';
    process.env.RATE_LIMIT_ENABLED = 'false';
  });

  it('should return 400 if query parameter is missing', async () => {
    const request = new NextRequest(new URL('http://localhost:3000/api/search'));
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('Query parameter "q" is required');
    expect(data.status).toBe('error');
  });

  it('should return search results for valid query', async () => {
    const request = new NextRequest(
      new URL('http://localhost:3000/api/search?q=paris')
    );
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.status).toBe('success');
    expect(data.query).toBe('paris');
    expect(data.count).toBe(1);
    expect(data.results).toHaveLength(1);
    expect(data.results[0].name).toBe('Paris, France');
  });

  it('should accept optional parameters', async () => {
    const request = new NextRequest(
      new URL('http://localhost:3000/api/search?q=london&limit=5&country=gb&language=en')
    );
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.status).toBe('success');
  });

  it('should return appropriate cache headers', async () => {
    const request = new NextRequest(
      new URL('http://localhost:3000/api/search?q=paris')
    );
    const response = await GET(request);

    const cacheControl = response.headers.get('Cache-Control');
    expect(cacheControl).toContain('public');
    expect(cacheControl).toContain('s-maxage=3600');
  });
});
