export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Global Search Service</h1>
        <p className="text-lg mb-8">
          Backend search module with geocoding and place search functionality
        </p>
        <div className="bg-gray-100 p-6 rounded-lg text-left max-w-2xl">
          <h2 className="text-xl font-semibold mb-4">API Endpoint</h2>
          <code className="block bg-white p-3 rounded mb-4">
            GET /api/search?q=paris
          </code>
          <h3 className="font-semibold mb-2">Example Response:</h3>
          <pre className="bg-white p-3 rounded overflow-auto text-sm">
{`{
  "status": "success",
  "query": "paris",
  "count": 1,
  "results": [
    {
      "name": "Paris, France",
      "coordinates": {
        "latitude": 48.8566,
        "longitude": 2.3522
      },
      "country": "France",
      "relevance": 1
    }
  ]
}`}
          </pre>
          <p className="mt-4 text-sm text-gray-600">
            See the <a href="https://github.com" className="text-blue-600 underline">README</a> for full documentation.
          </p>
        </div>
      </div>
    </main>
  );
}
