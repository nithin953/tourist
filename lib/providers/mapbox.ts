import { GeocodingProvider, SearchQuery, SearchResult } from '../types/search';
import logger from '../logger';

interface MapboxFeature {
  id: string;
  type: string;
  place_type: string[];
  relevance: number;
  properties: {
    mapbox_id?: string;
  };
  text: string;
  place_name: string;
  center: [number, number];
  geometry: {
    type: string;
    coordinates: [number, number];
  };
  context?: Array<{
    id: string;
    text: string;
    short_code?: string;
  }>;
}

interface MapboxResponse {
  type: string;
  query: string[];
  features: MapboxFeature[];
  attribution: string;
}

export class MapboxGeocodingProvider implements GeocodingProvider {
  private apiKey: string;
  private baseUrl: string = 'https://api.mapbox.com/geocoding/v5/mapbox.places';

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Mapbox API key is required');
    }
    this.apiKey = apiKey;
  }

  async search(params: SearchQuery): Promise<SearchResult[]> {
    const { query, limit = 10, country, language = 'en' } = params;

    if (!query || query.trim().length === 0) {
      throw new Error('Search query cannot be empty');
    }

    const url = new URL(`${this.baseUrl}/${encodeURIComponent(query)}.json`);
    url.searchParams.append('access_token', this.apiKey);
    url.searchParams.append('limit', Math.min(limit, 10).toString());
    url.searchParams.append('language', language);

    if (country) {
      url.searchParams.append('country', country);
    }

    try {
      logger.info('Fetching results from Mapbox', { query, limit, country });

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Mapbox API error', {
          status: response.status,
          statusText: response.statusText,
          error: errorText,
        });
        throw new Error(`Mapbox API error: ${response.status} ${response.statusText}`);
      }

      const data: MapboxResponse = await response.json();
      
      logger.info('Received results from Mapbox', {
        query,
        resultCount: data.features.length,
      });

      return this.normalizeResults(data.features);
    } catch (error) {
      logger.error('Error fetching from Mapbox', {
        error: error instanceof Error ? error.message : 'Unknown error',
        query,
      });
      throw error;
    }
  }

  private normalizeResults(features: MapboxFeature[]): SearchResult[] {
    return features.map((feature) => {
      const country = this.extractCountry(feature);
      const region = this.extractRegion(feature);

      return {
        name: feature.place_name,
        coordinates: {
          latitude: feature.center[1],
          longitude: feature.center[0],
        },
        country: country || 'Unknown',
        relevance: feature.relevance,
        placeType: feature.place_type[0],
        region,
        context: feature.text,
      };
    });
  }

  private extractCountry(feature: MapboxFeature): string | null {
    if (!feature.context) {
      return null;
    }

    const countryContext = feature.context.find((ctx) =>
      ctx.id.startsWith('country.')
    );

    return countryContext?.text || null;
  }

  private extractRegion(feature: MapboxFeature): string | null {
    if (!feature.context) {
      return null;
    }

    const regionContext = feature.context.find((ctx) =>
      ctx.id.startsWith('region.')
    );

    return regionContext?.text || null;
  }
}
