import { setOptions, importLibrary } from '@googlemaps/js-api-loader';

let isInitialized = false;

/**
 * Initialize Google Maps API options (should only be called once)
 */
export function initializeGoogleMaps() {
  if (isInitialized) {
    return;
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.warn('Google Maps API key not found. Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your environment variables.');
    return;
  }

  // Set options only once
  setOptions({
    key: apiKey,
    v: 'weekly'
  });

  isInitialized = true;
}

/**
 * Load a Google Maps library
 */
export async function loadGoogleMapsLibrary<T = unknown>(library: string): Promise<T> {
  // Ensure options are set before loading
  initializeGoogleMaps();

  return await importLibrary(library) as T;
}
