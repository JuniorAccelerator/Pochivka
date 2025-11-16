/**
 * Geocoding utilities for converting addresses to coordinates using Google Geocoding API
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Geocode an address to get its coordinates
 * @param address - The address to geocode
 * @returns Promise with coordinates or null if geocoding fails
 */
export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.error('Google Maps API key not configured');
    return null;
  }

  if (!address || address.trim() === '') {
    console.error('Address is required for geocoding');
    return null;
  }

  try {
    // Use Google Geocoding API
    const encodedAddress = encodeURIComponent(address);
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        latitude: location.lat,
        longitude: location.lng
      };
    } else if (data.status === 'ZERO_RESULTS') {
      console.warn(`No results found for address: ${address}`);
      return null;
    } else {
      console.error(`Geocoding failed with status: ${data.status}`, data.error_message);
      return null;
    }
  } catch (error) {
    console.error('Error geocoding address:', error);
    return null;
  }
}

/**
 * Geocode multiple addresses in batch
 * @param addresses - Array of addresses to geocode
 * @param delayMs - Delay between requests to avoid rate limiting (default: 200ms)
 * @returns Promise with array of coordinates (null for failed geocoding)
 */
export async function geocodeAddressesBatch(
  addresses: string[],
  delayMs: number = 200
): Promise<(Coordinates | null)[]> {
  const results: (Coordinates | null)[] = [];

  for (const address of addresses) {
    const coords = await geocodeAddress(address);
    results.push(coords);

    // Add delay to avoid hitting rate limits
    if (delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  return results;
}

/**
 * Reverse geocode coordinates to get an address
 * @param latitude - Latitude
 * @param longitude - Longitude
 * @returns Promise with formatted address or null if reverse geocoding fails
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string | null> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.error('Google Maps API key not configured');
    return null;
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      return data.results[0].formatted_address;
    } else {
      console.error(`Reverse geocoding failed with status: ${data.status}`);
      return null;
    }
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    return null;
  }
}

/**
 * Calculate distance between two coordinates (in kilometers)
 * Uses the Haversine formula
 * @param coord1 - First coordinate
 * @param coord2 - Second coordinate
 * @returns Distance in kilometers
 */
export function calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = toRadians(coord2.latitude - coord1.latitude);
  const dLon = toRadians(coord2.longitude - coord1.longitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1.latitude)) *
      Math.cos(toRadians(coord2.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Get the center point of multiple coordinates
 * @param coordinates - Array of coordinates
 * @returns Center coordinate or null if array is empty
 */
export function getCenterOfCoordinates(coordinates: Coordinates[]): Coordinates | null {
  if (coordinates.length === 0) return null;

  const avgLat = coordinates.reduce((sum, coord) => sum + coord.latitude, 0) / coordinates.length;
  const avgLng = coordinates.reduce((sum, coord) => sum + coord.longitude, 0) / coordinates.length;

  return {
    latitude: avgLat,
    longitude: avgLng
  };
}
