import { useState, useEffect, useCallback, useRef } from "react";

const API_URL =
  "https://api.bigdatacloud.net/data/reverse-geocode-client";

export interface LocationData {
  latitude: number;
  longitude: number;
  lookupSource: "coordinates" | "ip geolocation";
  localityLanguageRequested?: string;
  continent: string;
  continentCode: string;
  countryName: string;
  countryCode: string;
  principalSubdivision: string;
  principalSubdivisionCode: string;
  city: string;
  locality: string;
  postcode?: string;
  plusCode?: string;
  fips?: string;
  csdCode?: string;
  localityInfo: {
    administrative: Array<{
      name: string;
      description: string;
      order: number;
      adminLevel?: number;
      isoName?: string;
      isoCode?: string;
      wikidataId?: string;
      geonameId?: number;
    }>;
    informative: Array<{
      name: string;
      description: string;
      order: number;
      isoName?: string;
      isoCode?: string;
      wikidataId?: string;
      geonameId?: number;
    }>;
  };
}

export interface UseLocationOptions {
  /** Language for locality names (ISO 639-1). Default: "en" */
  language?: string;
  /** Don't fetch automatically on mount. Use refresh() instead. Default: false */
  manual?: boolean;
  /** GPS timeout in milliseconds. Default: 10000 */
  timeout?: number;
}

export interface UseLocationResult {
  /** Location data from BigDataCloud */
  data: LocationData | null;
  /** Loading state */
  loading: boolean;
  /** Error if location fetch failed */
  error: string | null;
  /** How the location was determined */
  source: "gps" | "ip" | null;
  /** Manually trigger a location refresh */
  refresh: () => void;
}

/**
 * React hook for free reverse geocoding with BigDataCloud.
 * No API key needed. Uses GPS with automatic IP geolocation fallback.
 *
 * @example
 * ```tsx
 * import { useLocation } from '@bigdatacloudapi/react-reverse-geocode-client';
 *
 * function App() {
 *   const { data, loading, error } = useLocation();
 *
 *   if (loading) return <p>Detecting location...</p>;
 *   if (error) return <p>Error: {error}</p>;
 *
 *   return (
 *     <p>
 *       You're in {data?.city}, {data?.countryName}
 *     </p>
 *   );
 * }
 * ```
 */
export function useGeoLocation(
  options: UseLocationOptions = {}
): UseLocationResult {
  const {
    language = "en",
    manual = false,
    timeout = 10000,
  } = options;

  const [data, setData] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(!manual);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"gps" | "ip" | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchLocation = useCallback(async () => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setLoading(true);
    setError(null);

    try {
      let lat: number | undefined;
      let lng: number | undefined;

      // Try GPS first
      if (typeof navigator !== "undefined" && navigator.geolocation) {
        try {
          const position = await new Promise<GeolocationPosition>(
            (resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout,
                maximumAge: 0,
              });
            }
          );
          lat = position.coords.latitude;
          lng = position.coords.longitude;
        } catch {
          // GPS failed or denied — fall through to IP
        }
      }

      // Build URL
      let url = `${API_URL}?localityLanguage=${encodeURIComponent(language)}`;
      if (lat !== undefined && lng !== undefined) {
        url += `&latitude=${lat}&longitude=${lng}`;
      }

      const res = await fetch(url, { signal });
      if (!res.ok) {
        if (res.status === 402) {
          throw new Error("Request blocked: fair-use policy violation. This API is for real-time device location only.");
        }
        throw new Error(`API returned ${res.status}`);
      }

      const locationData: LocationData = await res.json();

      setData(locationData);
      setSource(
        locationData.lookupSource === "ip geolocation" ? "ip" : "gps"
      );
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to detect location"
      );
    } finally {
      // Only update loading state if this request wasn't superseded
      if (!signal.aborted && abortControllerRef.current?.signal === signal) {
        setLoading(false);
      }
    }
  }, [language, timeout]);

  useEffect(() => {
    if (!manual) {
      fetchLocation();
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [manual, fetchLocation]);

  return { data, loading, error, source, refresh: fetchLocation };
}


export { useGeoLocation as useLocation };
export default useGeoLocation;
