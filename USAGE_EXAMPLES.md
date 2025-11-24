# Usage Examples

This document provides practical examples of using the Global Search Service API.

## Table of Contents

- [Basic Usage](#basic-usage)
- [Frontend Integration](#frontend-integration)
- [Advanced Queries](#advanced-queries)
- [Error Handling](#error-handling)
- [Performance Optimization](#performance-optimization)

## Basic Usage

### Simple Search

Search for a location by name:

```bash
curl "http://localhost:3000/api/search?q=Paris"
```

Response:
```json
{
  "status": "success",
  "query": "Paris",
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

### Search with Multiple Results

```bash
curl "http://localhost:3000/api/search?q=Springfield&limit=5"
```

This returns up to 5 results for "Springfield" (which exists in multiple locations).

### Country-Specific Search

Limit search results to a specific country:

```bash
curl "http://localhost:3000/api/search?q=Cambridge&country=uk"
```

## Frontend Integration

### React Hook Example

```typescript
import { useState, useEffect } from 'react';

interface SearchResult {
  name: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  country: string;
  relevance: number;
}

function useSearch(query: string, debounceMs: number = 300) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, limit: '5' });
        const response = await fetch(`/api/search?${params}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error);
        }

        const data = await response.json();
        setResults(data.results);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  return { results, loading, error };
}

// Usage in component
function SearchComponent() {
  const [query, setQuery] = useState('');
  const { results, loading, error } = useSearch(query);

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a place..."
      />
      
      {loading && <div>Loading...</div>}
      {error && <div>Error: {error}</div>}
      
      <ul>
        {results.map((result, index) => (
          <li key={index}>
            <strong>{result.name}</strong>
            <br />
            Lat: {result.coordinates.latitude}, Lng: {result.coordinates.longitude}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### Vue.js Example

```vue
<template>
  <div>
    <input
      v-model="query"
      type="text"
      placeholder="Search for a place..."
    />
    
    <div v-if="loading">Loading...</div>
    <div v-if="error">Error: {{ error }}</div>
    
    <ul v-if="results.length">
      <li v-for="(result, index) in results" :key="index">
        <strong>{{ result.name }}</strong>
        <br />
        {{ result.coordinates.latitude }}, {{ result.coordinates.longitude }}
      </li>
    </ul>
  </div>
</template>

<script>
import { ref, watch } from 'vue';

export default {
  setup() {
    const query = ref('');
    const results = ref([]);
    const loading = ref(false);
    const error = ref(null);
    
    let timeoutId;

    watch(query, (newQuery) => {
      clearTimeout(timeoutId);
      
      if (newQuery.length < 2) {
        results.value = [];
        return;
      }

      loading.value = true;
      error.value = null;

      timeoutId = setTimeout(async () => {
        try {
          const params = new URLSearchParams({ q: newQuery, limit: '5' });
          const response = await fetch(`/api/search?${params}`);
          
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error);
          }

          const data = await response.json();
          results.value = data.results;
        } catch (err) {
          error.value = err.message;
          results.value = [];
        } finally {
          loading.value = false;
        }
      }, 300);
    });

    return { query, results, loading, error };
  }
};
</script>
```

### Vanilla JavaScript Example

```javascript
class SearchAutocomplete {
  constructor(inputElement, resultsElement) {
    this.input = inputElement;
    this.results = resultsElement;
    this.debounceTimer = null;
    
    this.input.addEventListener('input', this.handleInput.bind(this));
  }

  handleInput(event) {
    const query = event.target.value;
    
    clearTimeout(this.debounceTimer);
    
    if (query.length < 2) {
      this.clearResults();
      return;
    }

    this.debounceTimer = setTimeout(() => {
      this.search(query);
    }, 300);
  }

  async search(query) {
    try {
      const params = new URLSearchParams({ q: query, limit: '5' });
      const response = await fetch(`/api/search?${params}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error);
      }

      const data = await response.json();
      this.displayResults(data.results);
    } catch (error) {
      this.displayError(error.message);
    }
  }

  displayResults(results) {
    this.results.innerHTML = results.map(result => `
      <li data-lat="${result.coordinates.latitude}" data-lng="${result.coordinates.longitude}">
        <strong>${result.name}</strong>
        <br>
        <small>${result.country}</small>
      </li>
    `).join('');
  }

  displayError(message) {
    this.results.innerHTML = `<li class="error">${message}</li>`;
  }

  clearResults() {
    this.results.innerHTML = '';
  }
}

// Usage
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
new SearchAutocomplete(searchInput, searchResults);
```

## Advanced Queries

### Search with Map Integration

```typescript
// Example using Leaflet or Mapbox GL JS
async function searchAndDisplayOnMap(query: string, map: any) {
  const params = new URLSearchParams({ q: query, limit: '10' });
  const response = await fetch(`/api/search?${params}`);
  const data = await response.json();

  // Clear existing markers
  map.eachLayer((layer: any) => {
    if (layer instanceof L.Marker) {
      map.removeLayer(layer);
    }
  });

  // Add markers for each result
  data.results.forEach((result: any) => {
    L.marker([result.coordinates.latitude, result.coordinates.longitude])
      .addTo(map)
      .bindPopup(result.name);
  });

  // Fit map to show all markers
  if (data.results.length > 0) {
    const bounds = L.latLngBounds(
      data.results.map((r: any) => [
        r.coordinates.latitude,
        r.coordinates.longitude
      ])
    );
    map.fitBounds(bounds);
  }
}
```

### Batch Search

```typescript
async function batchSearch(queries: string[]) {
  const results = await Promise.all(
    queries.map(async (query) => {
      const params = new URLSearchParams({ q: query, limit: '1' });
      const response = await fetch(`/api/search?${params}`);
      return response.json();
    })
  );

  return results
    .filter(r => r.status === 'success' && r.results.length > 0)
    .map(r => r.results[0]);
}

// Usage
const queries = ['Paris', 'London', 'New York'];
const locations = await batchSearch(queries);
```

### Proximity Search

```typescript
// Find places near a specific location
async function searchNearby(
  query: string,
  centerLat: number,
  centerLng: number,
  maxDistanceKm: number
) {
  const params = new URLSearchParams({ q: query, limit: '10' });
  const response = await fetch(`/api/search?${params}`);
  const data = await response.json();

  // Filter results by distance
  return data.results.filter((result: any) => {
    const distance = calculateDistance(
      centerLat,
      centerLng,
      result.coordinates.latitude,
      result.coordinates.longitude
    );
    return distance <= maxDistanceKm;
  });
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number) {
  return degrees * (Math.PI / 180);
}
```

## Error Handling

### Comprehensive Error Handling

```typescript
async function robustSearch(query: string) {
  try {
    const params = new URLSearchParams({ q: query });
    const response = await fetch(`/api/search?${params}`);
    
    if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please wait a moment.');
    }
    
    if (response.status === 500) {
      throw new Error('Server error. Please try again later.');
    }
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Search failed');
    }
    
    const data = await response.json();
    return data.results;
  } catch (error) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
}
```

### Retry Logic

```typescript
async function searchWithRetry(
  query: string,
  maxRetries: number = 3,
  delayMs: number = 1000
) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const params = new URLSearchParams({ q: query });
      const response = await fetch(`/api/search?${params}`);
      
      if (response.ok) {
        const data = await response.json();
        return data.results;
      }
      
      if (response.status === 429) {
        // Rate limited, wait and retry
        await new Promise(resolve => setTimeout(resolve, delayMs * (i + 1)));
        continue;
      }
      
      // Other errors, don't retry
      const errorData = await response.json();
      throw new Error(errorData.error);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}
```

## Performance Optimization

### Request Caching (Client-Side)

```typescript
class SearchCache {
  private cache: Map<string, { results: any[]; timestamp: number }>;
  private ttl: number;

  constructor(ttlMinutes: number = 5) {
    this.cache = new Map();
    this.ttl = ttlMinutes * 60 * 1000;
  }

  async search(query: string): Promise<any[]> {
    const cached = this.cache.get(query);
    
    if (cached && Date.now() - cached.timestamp < this.ttl) {
      return cached.results;
    }

    const params = new URLSearchParams({ q: query });
    const response = await fetch(`/api/search?${params}`);
    const data = await response.json();

    this.cache.set(query, {
      results: data.results,
      timestamp: Date.now(),
    });

    return data.results;
  }

  clear() {
    this.cache.clear();
  }
}

// Usage
const searchCache = new SearchCache(5); // 5 minutes TTL
const results = await searchCache.search('Paris');
```

### Request Deduplication

```typescript
class SearchDeduplicator {
  private pending: Map<string, Promise<any[]>>;

  constructor() {
    this.pending = new Map();
  }

  async search(query: string): Promise<any[]> {
    if (this.pending.has(query)) {
      return this.pending.get(query)!;
    }

    const promise = this.fetchSearch(query);
    this.pending.set(query, promise);

    try {
      const results = await promise;
      return results;
    } finally {
      this.pending.delete(query);
    }
  }

  private async fetchSearch(query: string): Promise<any[]> {
    const params = new URLSearchParams({ q: query });
    const response = await fetch(`/api/search?${params}`);
    const data = await response.json();
    return data.results;
  }
}

// Usage
const deduplicator = new SearchDeduplicator();

// Multiple simultaneous calls with same query will only make one request
Promise.all([
  deduplicator.search('Paris'),
  deduplicator.search('Paris'),
  deduplicator.search('Paris'),
]).then(([results1, results2, results3]) => {
  // All three will have the same results from a single API call
});
```

### Progressive Loading

```typescript
async function searchWithProgressive(query: string) {
  // First, try to get cached results quickly
  const params = new URLSearchParams({ q: query, limit: '3' });
  const quickResponse = await fetch(`/api/search?${params}`);
  const quickData = await quickResponse.json();
  
  // Display quick results immediately
  displayResults(quickData.results);
  
  // Then, fetch full results in background
  const fullParams = new URLSearchParams({ q: query, limit: '10' });
  const fullResponse = await fetch(`/api/search?${fullParams}`);
  const fullData = await fullResponse.json();
  
  // Update with full results
  displayResults(fullData.results);
}
```

## Testing

### Mock for Unit Tests

```typescript
// Mock the search API for testing
function mockSearchAPI() {
  global.fetch = jest.fn((url: string) => {
    const urlObj = new URL(url);
    const query = urlObj.searchParams.get('q');
    
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        query,
        count: 1,
        results: [
          {
            name: `${query} Result`,
            coordinates: { latitude: 0, longitude: 0 },
            country: 'Test Country',
            relevance: 1,
          },
        ],
      }),
    });
  }) as jest.Mock;
}

// Usage in tests
describe('Search Component', () => {
  beforeEach(() => {
    mockSearchAPI();
  });

  it('should display search results', async () => {
    // Your test code
  });
});
```
