import { MapboxGeocodingProvider } from '../mapbox';

global.fetch = jest.fn();

describe('MapboxGeocodingProvider', () => {
  let provider: MapboxGeocodingProvider;
  const mockApiKey = 'test-api-key';

  beforeEach(() => {
    provider = new MapboxGeocodingProvider(mockApiKey);
    jest.clearAllMocks();
  });

  it('should throw error if API key is not provided', () => {
    expect(() => new MapboxGeocodingProvider('')).toThrow('Mapbox API key is required');
  });

  it('should throw error for empty query', async () => {
    await expect(provider.search({ query: '' })).rejects.toThrow(
      'Search query cannot be empty'
    );
  });

  it('should successfully search and normalize results', async () => {
    const mockResponse = {
      type: 'FeatureCollection',
      query: ['paris'],
      features: [
        {
          id: 'place.1',
          type: 'Feature',
          place_type: ['place'],
          relevance: 1,
          properties: {},
          text: 'Paris',
          place_name: 'Paris, France',
          center: [2.3522, 48.8566],
          geometry: {
            type: 'Point',
            coordinates: [2.3522, 48.8566],
          },
          context: [
            {
              id: 'region.1',
              text: 'Île-de-France',
            },
            {
              id: 'country.1',
              text: 'France',
              short_code: 'fr',
            },
          ],
        },
      ],
      attribution: 'Mapbox',
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const results = await provider.search({ query: 'paris' });

    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      name: 'Paris, France',
      coordinates: {
        latitude: 48.8566,
        longitude: 2.3522,
      },
      country: 'France',
      relevance: 1,
      placeType: 'place',
      region: 'Île-de-France',
      context: 'Paris',
    });
  });

  it('should handle API errors gracefully', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => 'Invalid token',
    });

    await expect(provider.search({ query: 'paris' })).rejects.toThrow(
      'Mapbox API error: 401 Unauthorized'
    );
  });

  it('should handle network errors', async () => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    await expect(provider.search({ query: 'paris' })).rejects.toThrow('Network error');
  });

  it('should pass query parameters correctly', async () => {
    const mockResponse = {
      type: 'FeatureCollection',
      query: ['london'],
      features: [],
      attribution: 'Mapbox',
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await provider.search({
      query: 'london',
      limit: 5,
      country: 'gb',
      language: 'en',
    });

    const calledUrl = (global.fetch as jest.Mock).mock.calls[0][0];
    expect(calledUrl).toContain('london');
    expect(calledUrl).toContain('limit=5');
    expect(calledUrl).toContain('country=gb');
    expect(calledUrl).toContain('language=en');
    expect(calledUrl).toContain('access_token=test-api-key');
  });

  it('should handle results without context', async () => {
    const mockResponse = {
      type: 'FeatureCollection',
      query: ['test'],
      features: [
        {
          id: 'place.1',
          type: 'Feature',
          place_type: ['place'],
          relevance: 0.8,
          properties: {},
          text: 'Test Place',
          place_name: 'Test Place',
          center: [0, 0],
          geometry: {
            type: 'Point',
            coordinates: [0, 0],
          },
        },
      ],
      attribution: 'Mapbox',
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const results = await provider.search({ query: 'test' });

    expect(results).toHaveLength(1);
    expect(results[0].country).toBe('Unknown');
    expect(results[0].region).toBeNull();
  });
});
