export interface SearchResult {
  name: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  country: string;
  relevance: number;
  placeType?: string;
  region?: string;
  context?: string;
}

export interface SearchQuery {
  query: string;
  limit?: number;
  country?: string;
  language?: string;
}

export interface GeocodingProvider {
  search(params: SearchQuery): Promise<SearchResult[]>;
}

export interface CacheConfig {
  enabled: boolean;
  ttl: number;
  redisUrl?: string;
}

export interface RateLimitConfig {
  enabled: boolean;
  points: number;
  duration: number;
}

export interface SearchServiceConfig {
  provider: GeocodingProvider;
  cache: CacheConfig;
  rateLimit: RateLimitConfig;
}
