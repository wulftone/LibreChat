import { useState, useCallback } from 'react';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
const STORAGE_KEY = 'user_location_cache';

interface CachedLocation {
  city: string;
  lat: number;
  lon: number;
  timestamp: number;
}

const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

function getCachedLocation(): CachedLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const cached: CachedLocation = JSON.parse(raw);
    if (Date.now() - cached.timestamp > CACHE_TTL) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return cached;
  } catch {
    return null;
  }
}

function setCachedLocation(city: string, lat: number, lon: number) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ city, lat, lon, timestamp: Date.now() }),
    );
  } catch {
    // localStorage full or unavailable
  }
}

function extractCity(data: { address: Record<string, string> }): string {
  const fields = ['city', 'town', 'village', 'municipality', 'county', 'state'];
  for (const field of fields) {
    const value = data.address[field];
    if (value) return value;
  }
  return '';
}

export function useGeolocation() {
  const [location, setLocation] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLocation = useCallback(async (): Promise<string | null> => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return null;
    }

    const cached = getCachedLocation();
    if (cached) {
      setLocation(cached.city);
      return cached.city;
    }

    setLoading(true);
    setError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      const { latitude, longitude } = position.coords;
      const roundedLat = Math.round(latitude * 10000) / 10000;
      const roundedLon = Math.round(longitude * 10000) / 10000;

      const response = await fetch(
        `${NOMINATIM_URL}?format=json&lat=${roundedLat}&lon=${roundedLon}&zoom=10`,
        { headers: { 'User-Agent': 'LibreChat Homelab' } },
      );

      if (!response.ok) {
        throw new Error('Failed to reverse geocode location.');
      }

      const data = await response.json();
      const city = extractCity(data);
      if (!city) {
        setError('Could not determine your location.');
        setLoading(false);
        return null;
      }

      setLocation(city);
      setCachedLocation(city, roundedLat, roundedLon);
      return city;
    } catch (err) {
      if (err instanceof GeolocationPositionError) {
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied.'
            : 'Location request timed out.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Failed to fetch location.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearLocation = useCallback(() => {
    setLocation('');
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { location, loading, error, fetchLocation, setLocation, clearLocation };
}
