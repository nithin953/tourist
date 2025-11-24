import { NextRequest, NextResponse } from 'next/server';
import { SearchService } from '@/lib/services/search-service';
import { MapboxGeocodingProvider } from '@/lib/providers/mapbox';
import logger from '@/lib/logger';

let searchService: SearchService | null = null;

function getSearchService(): SearchService {
  if (!searchService) {
    const apiKey = process.env.MAPBOX_ACCESS_TOKEN;

    if (!apiKey) {
      throw new Error('MAPBOX_ACCESS_TOKEN environment variable is required');
    }

    const provider = new MapboxGeocodingProvider(apiKey);

    searchService = new SearchService({
      provider,
      cache: {
        enabled: process.env.CACHE_ENABLED !== 'false',
        ttl: parseInt(process.env.CACHE_TTL || '3600', 10),
        redisUrl: process.env.REDIS_URL,
      },
      rateLimit: {
        enabled: process.env.RATE_LIMIT_ENABLED !== 'false',
        points: parseInt(process.env.RATE_LIMIT_POINTS || '10', 10),
        duration: parseInt(process.env.RATE_LIMIT_DURATION || '60', 10),
      },
    });
  }

  return searchService;
}

function getClientId(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : 
             request.headers.get('x-real-ip') || 
             'anonymous';
  return ip;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q');

    if (!query) {
      return NextResponse.json(
        {
          error: 'Query parameter "q" is required',
          status: 'error',
        },
        { status: 400 }
      );
    }

    const limit = searchParams.get('limit');
    const country = searchParams.get('country');
    const language = searchParams.get('language');

    const service = getSearchService();
    const clientId = getClientId(request);

    const results = await service.search(
      {
        query,
        limit: limit ? parseInt(limit, 10) : 10,
        country: country || undefined,
        language: language || 'en',
      },
      clientId
    );

    return NextResponse.json(
      {
        status: 'success',
        query,
        count: results.length,
        results,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (error) {
    logger.error('API error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });

    if (error instanceof Error) {
      if (error.message.includes('Rate limit exceeded')) {
        return NextResponse.json(
          {
            error: error.message,
            status: 'error',
          },
          { status: 429 }
        );
      }

      if (error.message.includes('API key')) {
        return NextResponse.json(
          {
            error: 'Service configuration error',
            status: 'error',
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      {
        error: 'An unexpected error occurred',
        status: 'error',
      },
      { status: 500 }
    );
  }
}
