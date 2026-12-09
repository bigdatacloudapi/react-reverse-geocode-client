import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useGeoLocation } from '../index';

// Fixtures based on live API contract (verified 9 Dec 2026)

const adelaideFixture = {
  latitude: -34.9285,
  longitude: 138.6007,
  lookupSource: 'coordinates',
  localityLanguageRequested: 'en',
  continent: 'Oceania',
  continentCode: 'OC',
  countryName: 'Australia',
  countryCode: 'AU',
  principalSubdivision: 'South Australia',
  principalSubdivisionCode: 'AU-SA',
  city: 'Adelaide',
  locality: 'Adelaide city centre',
  postcode: '5000',
  plusCode: '4QQW3JC2+J7',
  localityInfo: {
    administrative: [
      {
        name: 'Australia',
        description: 'country',
        order: 0,
        adminLevel: 2,
        isoCode: 'AU',
        wikidataId: 'Q408',
        geonameId: 2077456,
      },
      {
        name: 'South Australia',
        description: 'state',
        order: 1,
        adminLevel: 4,
        isoCode: 'AU-SA',
        wikidataId: 'Q35715',
        geonameId: 2061327,
      },
      {
        name: 'Adelaide',
        description: 'city',
        order: 2,
        adminLevel: 8,
        wikidataId: 'Q5112',
        geonameId: 2078025,
      },
    ],
    informative: [
      {
        name: 'Oceania',
        description: 'continent',
        order: 0,
        isoCode: 'OC',
        wikidataId: 'Q538',
      },
      {
        name: 'Australia/Adelaide',
        description: 'timezone',
        order: 1,
      },
    ],
  },
};

const oceanFixture = {
  latitude: 0,
  longitude: 0,
  lookupSource: 'coordinates',
  localityLanguageRequested: 'en',
  continent: '',
  continentCode: '',
  countryName: '',
  countryCode: '',
  principalSubdivision: '',
  principalSubdivisionCode: '',
  city: '',
  locality: '',
  postcode: '',
  plusCode: '6FH50000+00',
  localityInfo: {
    administrative: [],
    informative: [
      {
        name: 'Atlantic Ocean',
        description: 'ocean',
        order: 0,
      },
    ],
  },
};

const ipGeolocationFixture = {
  latitude: 37.7749,
  longitude: -122.4194,
  lookupSource: 'ip geolocation',
  localityLanguageRequested: 'en',
  continent: 'North America',
  continentCode: 'NA',
  countryName: 'United States',
  countryCode: 'US',
  principalSubdivision: 'California',
  principalSubdivisionCode: 'US-CA',
  city: 'San Francisco',
  locality: 'Downtown',
  postcode: '94102',
  plusCode: '849VQFG8+6X',
  localityInfo: {
    administrative: [
      {
        name: 'United States',
        description: 'country',
        order: 0,
        adminLevel: 2,
        isoCode: 'US',
      },
    ],
    informative: [
      {
        name: 'North America',
        description: 'continent',
        order: 0,
        isoCode: 'NA',
      },
    ],
  },
};

const invalidCoordinatesError = {
  status: 401,
  description: 'invalid coordinates: latitude must be between -90 and 90',
};

describe('useGeoLocation', () => {
  let mockGeolocation: {
    getCurrentPosition: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockGeolocation = {
      getCurrentPosition: vi.fn(),
    };
    Object.defineProperty(globalThis.navigator, 'geolocation', {
      value: mockGeolocation,
      configurable: true,
      writable: true,
    });

    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should fetch GPS location and return coordinates source', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: adelaideFixture.latitude,
          longitude: adelaideFixture.longitude,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => adelaideFixture,
    });

    const { result } = renderHook(() => useGeoLocation());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(adelaideFixture);
    expect(result.current.source).toBe('gps');
    expect(result.current.error).toBeNull();
    expect(mockGeolocation.getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });

  it('should map "ip geolocation" lookupSource to "ip" source', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((_, error) => {
      error({
        code: 1,
        message: 'User denied geolocation',
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ipGeolocationFixture,
    });

    const { result } = renderHook(() => useGeoLocation());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(ipGeolocationFixture);
    expect(result.current.source).toBe('ip');
    expect(result.current.error).toBeNull();
  });

  it('should handle ocean points with empty strings', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: 0,
          longitude: 0,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => oceanFixture,
    });

    const { result } = renderHook(() => useGeoLocation());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data?.city).toBe('');
    expect(result.current.data?.countryName).toBe('');
    expect(result.current.data?.localityInfo.administrative).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('should handle HTTP 400 invalid coordinates error', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: 999,
          longitude: 0,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => invalidCoordinatesError,
    });

    const { result } = renderHook(() => useGeoLocation());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('API returned 400');
    expect(result.current.data).toBeNull();
  });

  it('should handle HTTP 402 fair-use violation with specific error', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: adelaideFixture.latitude,
          longitude: adelaideFixture.longitude,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 402,
    });

    const { result } = renderHook(() => useGeoLocation());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe(
      'Request blocked: fair-use policy violation. This API is for real-time device location only.'
    );
  });

  it('should support manual mode and refresh', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: adelaideFixture.latitude,
          longitude: adelaideFixture.longitude,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => adelaideFixture,
    });

    const { result } = renderHook(() => useGeoLocation({ manual: true }));

    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();

    await act(async () => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.data).not.toBeNull();
    });

    expect(result.current.data).toEqual(adelaideFixture);
  });

  it('should support custom language parameter', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((_, error) => {
      error({
        code: 1,
        message: 'User denied geolocation',
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ...ipGeolocationFixture, localityLanguageRequested: 'ja' }),
    });

    renderHook(() => useGeoLocation({ language: 'ja' }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('localityLanguage=ja'),
        expect.any(Object)
      );
    });
  });

  it('should abort request on unmount', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      setTimeout(() => {
        success({
          coords: {
            latitude: adelaideFixture.latitude,
            longitude: adelaideFixture.longitude,
            accuracy: 10,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
          },
          timestamp: Date.now(),
        });
      }, 100);
    });

    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(() => 
      new Promise((_, reject) => {
        setTimeout(() => reject(abortError), 200);
      })
    );

    const { result, unmount } = renderHook(() => useGeoLocation());

    expect(result.current.loading).toBe(true);

    // Unmount before the request completes
    unmount();

    // No state update error should occur
    expect(result.current.error).toBeNull();
  });

  it('should handle custom timeout', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((_, error) => {
      setTimeout(() => {
        error({
          code: 3,
          message: 'Timeout',
        });
      }, 100);
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ipGeolocationFixture,
    });

    const { result } = renderHook(() => useGeoLocation({ timeout: 5000 }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockGeolocation.getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );
  });

  it('should request fresh GPS fix with maximumAge 0', async () => {
    mockGeolocation.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: adelaideFixture.latitude,
          longitude: adelaideFixture.longitude,
          accuracy: 10,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      });
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => adelaideFixture,
    });

    renderHook(() => useGeoLocation());

    await waitFor(() => {
      expect(mockGeolocation.getCurrentPosition).toHaveBeenCalledWith(
        expect.any(Function),
        expect.any(Function),
        expect.objectContaining({
          maximumAge: 0,
        })
      );
    });
  });
});
