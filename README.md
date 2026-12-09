# @bigdatacloudapi/react-reverse-geocode-client

React hook for **free reverse geocoding** — detect your user's city, country, and locality from GPS coordinates with automatic IP geolocation fallback. **No API key needed.**

Powered by [BigDataCloud](https://www.bigdatacloud.com)'s free client-side reverse geocoding API.

## Install

```bash
npm install @bigdatacloudapi/react-reverse-geocode-client
```

## Quick Start

```tsx
import { useGeoLocation } from '@bigdatacloudapi/react-reverse-geocode-client';

function App() {
  const { data, loading, error, source } = useGeoLocation();

  if (loading) return <p>Detecting location...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h1>📍 {data?.city}, {data?.countryName}</h1>
      <p>Region: {data?.principalSubdivision}</p>
      <p>Locality: {data?.locality}</p>
      <p>Postcode: {data?.postcode}</p>
      <p>Detected via: {source}</p>
    </div>
  );
}
```

That's it. No API key, no account, no configuration.

> **Note:** `useLocation` is also available as an alias for backward compatibility.

## How It Works

1. **GPS first** — requests the browser's geolocation (user sees a permission prompt)
2. **IP fallback** — if GPS is denied or unavailable, automatically falls back to IP geolocation
3. **Same response** — identical JSON structure regardless of detection method

## API

### `useGeoLocation(options?)`

React hook that detects the user's location on mount.

```tsx
const { data, loading, error, source, refresh } = useGeoLocation({
  language: 'en',           // Locality language (ISO 639-1). Default: 'en'
  manual: false,            // Don't fetch on mount. Default: false
  timeout: 10000,           // GPS timeout in ms. Default: 10000
});
```

**Returns:**

| Field | Type | Description |
|-------|------|-------------|
| `data` | `LocationData \| null` | Location data (see below) |
| `loading` | `boolean` | True while detecting |
| `error` | `string \| null` | Error message if failed |
| `source` | `'gps' \| 'ip' \| null` | How location was determined |
| `refresh` | `() => void` | Manually trigger a new detection |

### Response Data

```ts
{
  latitude: number;
  longitude: number;
  lookupSource: 'coordinates' | 'ip geolocation';
  localityLanguageRequested?: string;
  continent: string;
  continentCode: string;
  countryName: string;
  countryCode: string;
  principalSubdivision: string;      // State/province
  principalSubdivisionCode: string;  // e.g. "AU-SA"
  city: string;
  locality: string;                  // Neighbourhood/suburb
  postcode?: string;
  plusCode?: string;                 // Google Plus Code
  fips?: string;                     // US FIPS code
  csdCode?: string;                  // Canada CSD code
  localityInfo: {
    administrative: [...],           // Country → state → city hierarchy
    informative: [...]               // Continent, timezone, etc.
  }
}
```

## Examples

### Multi-language

```tsx
// Get location names in Japanese
const { data } = useGeoLocation({ language: 'ja' });
// data.countryName → "日本"
// data.city → "東京"
```

### Manual Trigger

```tsx
function SearchButton() {
  const { data, loading, refresh } = useGeoLocation({ manual: true });

  return (
    <button onClick={refresh} disabled={loading}>
      {loading ? 'Detecting...' : 'Detect My Location'}
    </button>
  );
}
```

### Next.js / SSR

The hook is client-side only — it checks for `navigator` before accessing geolocation. For SSR frameworks, use it in client components:

```tsx
'use client';
import { useGeoLocation } from '@bigdatacloudapi/react-reverse-geocode-client';
```

## Error Handling

The hook handles common errors:

```tsx
const { error } = useGeoLocation();

if (error) {
  // GPS permission denied → falls back to IP automatically
  // Network error → "Failed to detect location"
  // HTTP 402 → "Request blocked: fair-use policy violation..."
}
```

A **402 error** means your IP address was temporarily blocked for violating the fair-use policy (e.g., attempting to geocode pre-stored coordinates or making requests from a server). You can request a review. See [Fair Use Policy](#fair-use-policy) below.

## Fair Use Policy

This library uses BigDataCloud's free client-side reverse geocoding API, which is governed by a [Fair Use Policy](https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api).

**They resolve the current device's real-time GPS location only.** See the full policy at: https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api

Key requirements:
- **Client-side only** — requests must originate directly from the device being located (browser or mobile app), not from a server or automated script
- **Real-time coordinates only** — only fresh GPS/WiFi coordinates obtained at the moment of the call are permitted. Pre-stored, cached, or externally-sourced coordinates are not allowed
- **User consent required** — coordinates must be obtained via platform geolocation APIs with permission

This library enforces these requirements by:
- Requesting fresh location fixes (`maximumAge: 0`)
- Not caching or persisting coordinates
- Automatically falling back to IP geolocation if GPS permission is denied

Violations may result in a **temporary IP-level ban (402 error)** that you can request a review for.

### For Server-Side or Bulk Geocoding

If you need to geocode coordinates you already have, or need server-side geocoding, use BigDataCloud's keyed APIs instead:
- [Reverse Geocoding API](https://www.bigdatacloud.com/docs/reverse-geocoding/reverse-geocode-to-city-api) — keyed server-side API
- [BigDataCloud SDKs](https://www.bigdatacloud.com/docs/sdks) — includes SDKs for Node.js, Python, Java, Go, PHP, and more
- Free tier: 50,000 queries per month

## Documentation

Full API documentation: https://www.bigdatacloud.com/docs/api/free-reverse-geocode-to-city-api

## Need More?

- **Server-side geocoding** — [BigDataCloud SDKs](https://www.bigdatacloud.com/docs/sdks)
- **Full IP geolocation** — [IP Geolocation API](https://www.bigdatacloud.com/ip-geolocation)
- **AI integration** — [MCP Server](https://www.npmjs.com/package/@bigdatacloudapi/mcp-server)
- **Node.js client** — [`@bigdatacloudapi/client`](https://www.npmjs.com/package/@bigdatacloudapi/client)

## Privacy

Requests to this free endpoint carry no API key, so BigDataCloud cannot link them to any app, website or person. BigDataCloud does not log requests in full; it keeps only limited samples of request data for service monitoring and abuse prevention. See the [BigDataCloud Privacy and Cookie Policy](https://www.bigdatacloud.com/privacy-and-cookie-policy).

This library itself does not log or store location data on the device.

## License

MIT
