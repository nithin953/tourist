# Global Search Service

A robust backend search module that provides real-time geocoding and place search functionality using the Mapbox Places API. This service includes rate limiting, caching (in-memory or Redis), comprehensive error handling, and logging.

## Features

- 🌍 **Global Place Search**: Search for locations worldwide using free-text queries
- ⚡ **Real-time Results**: Fast responses with normalized data format
- 🚦 **Rate Limiting**: Built-in rate limiting to prevent abuse
- 💾 **Smart Caching**: In-memory or Redis caching for popular queries
- 📊 **Comprehensive Logging**: Detailed logging with Winston
- 🛡️ **Error Handling**: Graceful error handling with appropriate HTTP status codes
- ✅ **Well Tested**: Unit tests with mocked providers
- 🔧 **Configurable**: Environment-based configuration

## Prerequisites

- Node.js 18+ or later
- A Mapbox account and API token (get one at [mapbox.com](https://www.mapbox.com/))
- Redis (optional, for distributed caching)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd global-search-service
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file in the root directory:
```bash
cp .env.example .env.local
```

4. Add your environment variables (see [Environment Variables](#environment-variables) section)

## Environment Variables

Create a `.env.local` file with the following variables:

```env
# Required: Mapbox API Access Token
MAPBOX_ACCESS_TOKEN=your_mapbox_token_here

# Optional: Cache Configuration
CACHE_ENABLED=true           # Enable/disable caching (default: true)
CACHE_TTL=3600              # Cache time-to-live in seconds (default: 3600)
REDIS_URL=                   # Redis connection URL (optional, uses in-memory if not provided)

# Optional: Rate Limiting Configuration
RATE_LIMIT_ENABLED=true      # Enable/disable rate limiting (default: true)
RATE_LIMIT_POINTS=10         # Number of requests allowed (default: 10)
RATE_LIMIT_DURATION=60       # Time window in seconds (default: 60)

# Optional: Logging Configuration
LOG_LEVEL=info              # Log level: error, warn, info, debug (default: info)
```

### Getting a Mapbox Token

1. Sign up for a free account at [mapbox.com](https://www.mapbox.com/)
2. Navigate to your [Account page](https://account.mapbox.com/)
3. Create a new access token with the `geocoding` scope
4. Copy the token to your `.env.local` file

## Usage

### Development

Start the development server:

```bash
npm run dev
```

The API will be available at `http://localhost:3000/api/search`

### Production

Build and start the production server:

```bash
npm run build
npm start
```

## API Reference

### `GET /api/search`

Search for places worldwide using free-text queries.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | Yes | Search query (e.g., "Paris", "New York City") |
| `limit` | number | No | Maximum number of results (1-10, default: 10) |
| `country` | string | No | ISO 3166-1 alpha-2 country code to limit results (e.g., "us", "fr") |
| `language` | string | No | Language code for results (default: "en") |

#### Response Format

**Success Response (200 OK)**

```json
{
  "status": "success",
  "query": "paris",
  "count": 1,
  "results": [
    {
      "name": "Paris, Île-de-France, France",
      "coordinates": {
        "latitude": 48.8566,
        "longitude": 2.3522
      },
      "country": "France",
      "relevance": 1,
      "placeType": "place",
      "region": "Île-de-France",
      "context": "Paris"
    }
  ]
}
```

**Error Response (400 Bad Request)**

```json
{
  "error": "Query parameter \"q\" is required",
  "status": "error"
}
```

**Error Response (429 Too Many Requests)**

```json
{
  "error": "Rate limit exceeded. Please try again later.",
  "status": "error"
}
```

**Error Response (500 Internal Server Error)**

```json
{
  "error": "An unexpected error occurred",
  "status": "error"
}
```

### Example Requests

#### Basic Search

```bash
curl "http://localhost:3000/api/search?q=paris"
```

#### Search with Country Filter

```bash
curl "http://localhost:3000/api/search?q=springfield&country=us"
```

#### Search with Limit

```bash
curl "http://localhost:3000/api/search?q=london&limit=5"
```

#### Search with Language

```bash
curl "http://localhost:3000/api/search?q=tokyo&language=ja"
```

### Frontend Integration Example

```typescript
async function searchPlaces(query: string) {
  const params = new URLSearchParams({
    q: query,
    limit: '5',
  });

  const response = await fetch(`/api/search?${params}`);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }

  const data = await response.json();
  return data.results;
}

// Usage in React component
const [query, setQuery] = useState('');
const [results, setResults] = useState([]);

useEffect(() => {
  if (query.length < 2) return;

  const timer = setTimeout(async () => {
    try {
      const places = await searchPlaces(query);
      setResults(places);
    } catch (error) {
      console.error('Search failed:', error);
    }
  }, 300); // Debounce

  return () => clearTimeout(timer);
}, [query]);
```

## Architecture

### Components

- **API Route Handler** (`app/api/search/route.ts`): Next.js Route Handler that processes HTTP requests
- **Search Service** (`lib/services/search-service.ts`): Core business logic coordinating caching, rate limiting, and provider calls
- **Geocoding Provider** (`lib/providers/mapbox.ts`): Mapbox API client with result normalization
- **Cache Manager** (`lib/cache/cache-manager.ts`): Abstraction for in-memory or Redis caching
- **Rate Limiter** (`lib/rate-limiter/rate-limiter.ts`): Request rate limiting
- **Logger** (`lib/logger.ts`): Winston-based logging

### Data Flow

```
Client Request
    ↓
API Route Handler (/api/search)
    ↓
Search Service
    ├─→ Rate Limiter (check limits)
    ├─→ Cache Manager (check cache)
    ├─→ Geocoding Provider (Mapbox API)
    └─→ Cache Manager (store results)
    ↓
Normalized Results
    ↓
JSON Response
```

## Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

The test suite includes:
- Provider tests with mocked API calls
- Cache manager tests
- Search service integration tests
- Rate limiting tests

## Type Checking

```bash
npm run type-check
```

## Linting

```bash
npm run lint
```

## Performance Considerations

### Caching Strategy

- **In-Memory Cache**: Fast, but limited to single instance and lost on restart
- **Redis Cache**: Distributed, persistent, recommended for production
- **Default TTL**: 3600 seconds (1 hour) - adjust based on your needs

### Rate Limiting

Default rate limit: 10 requests per 60 seconds per IP address

Adjust based on your expected traffic:
- Higher limits for authenticated users
- Lower limits for anonymous users
- Consider implementing tiered rate limits

### Optimization Tips

1. **Enable Caching**: Significantly reduces API calls for popular queries
2. **Use Redis**: For multi-instance deployments
3. **Adjust Cache TTL**: Balance freshness vs. API usage
4. **Monitor Logs**: Track cache hit rates and API usage
5. **Implement Query Debouncing**: On the frontend to reduce unnecessary requests

## Error Handling

The service handles various error scenarios:

- **Missing API Key**: Returns 500 with configuration error
- **Rate Limit Exceeded**: Returns 429 with retry message
- **Invalid Query**: Returns 400 with validation error
- **Provider Errors**: Returns 500 with generic error message
- **Network Errors**: Logged and returns 500

All errors are logged with context for debugging.

## Logging

Logs are written to:
- **Console**: All environments
- **combined.log**: Non-production environments
- **error.log**: Error level only, non-production environments

Log levels: `error`, `warn`, `info`, `debug`

Set via `LOG_LEVEL` environment variable.

## Extending the Service

### Adding a New Provider

1. Implement the `GeocodingProvider` interface:

```typescript
import { GeocodingProvider, SearchQuery, SearchResult } from '@/lib/types/search';

export class CustomProvider implements GeocodingProvider {
  async search(params: SearchQuery): Promise<SearchResult[]> {
    // Your implementation
  }
}
```

2. Update the API route to use your provider:

```typescript
const provider = new CustomProvider(apiKey);
```

### Adding Custom Middleware

You can extend the API route with custom middleware for authentication, additional rate limiting, etc.

## License

MIT

## Support

For issues and questions, please open an issue on the repository.
