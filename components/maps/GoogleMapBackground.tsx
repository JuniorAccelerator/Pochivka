'use client';

import { useEffect, useRef } from 'react';
import { loadGoogleMapsLibrary } from '@/lib/google-maps-loader';
import { DbObject } from '@/types';

interface GoogleMapBackgroundProps {
  locations: DbObject[];
}

export default function GoogleMapBackground({ locations }: GoogleMapBackgroundProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const isInitializedRef = useRef(false);
  const latestLocationsRef = useRef<DbObject[]>(locations);
  latestLocationsRef.current = locations;

  useEffect(() => {
    // Skip if already initialized - only initialize once
    if (isInitializedRef.current) {
      return;
    }
    const initMap = async () => {
      try {
        // Add timeout to prevent infinite hanging
        const MAPS_LOAD_TIMEOUT = 10000; // 10 seconds
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Google Maps loading timeout')), MAPS_LOAD_TIMEOUT)
        );

        // Load the Maps library (setOptions is called automatically in the utility)
        const mapsLibraryPromise = loadGoogleMapsLibrary<google.maps.MapsLibrary>('maps');
        const { Map } = await Promise.race([
          mapsLibraryPromise,
          timeoutPromise
        ]) as google.maps.MapsLibrary;

        if (!mapRef.current) return;

        // Calculate center point from locations with coordinates
        const locationsWithCoords = latestLocationsRef.current.filter(
          (loc) => loc.latitude && loc.longitude
        );

        let center: google.maps.LatLngLiteral;
        if (locationsWithCoords.length > 0) {
          // Calculate average center
          const avgLat = locationsWithCoords.reduce((sum, loc) => sum + (loc.latitude || 0), 0) / locationsWithCoords.length;
          const avgLng = locationsWithCoords.reduce((sum, loc) => sum + (loc.longitude || 0), 0) / locationsWithCoords.length;
          center = { lat: avgLat, lng: avgLng };
        } else {
          // Default to Sofia, Bulgaria if no coordinates
          center = { lat: 42.6977, lng: 23.3219 };
        }

        // Create dark-themed map styles - ultra dark mode
        const mapStyles: google.maps.MapTypeStyle[] = [
          // Base map styling
          {
            "elementType": "geometry",
            "stylers": [{ "color": "#0a0f1a" }]
          },
          {
            "elementType": "labels",
            "stylers": [{ "visibility": "on" }]
          },
          {
            "elementType": "labels.icon",
            "stylers": [{ "visibility": "off" }]
          },
          {
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#64748b" }]
          },
          {
            "elementType": "labels.text.stroke",
            "stylers": [{ "color": "#0a0f1a" }, { "weight": 2 }]
          },
          // Administrative areas
          {
            "featureType": "administrative",
            "elementType": "geometry",
            "stylers": [{ "color": "#1e293b" }]
          },
          {
            "featureType": "administrative.country",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#94a3b8" }]
          },
          {
            "featureType": "administrative.locality",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#94a3b8" }]
          },
          {
            "featureType": "administrative.neighborhood",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#64748b" }]
          },
          // Points of Interest
          {
            "featureType": "poi",
            "elementType": "geometry",
            "stylers": [{ "color": "#1e293b" }]
          },
          {
            "featureType": "poi",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#475569" }]
          },
          {
            "featureType": "poi.park",
            "elementType": "geometry",
            "stylers": [{ "color": "#1a3a2e" }]
          },
          // Roads
          {
            "featureType": "road",
            "elementType": "geometry",
            "stylers": [{ "color": "#1e293b" }]
          },
          {
            "featureType": "road",
            "elementType": "geometry.stroke",
            "stylers": [{ "color": "#0f172a" }]
          },
          {
            "featureType": "road",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#64748b" }]
          },
          {
            "featureType": "road.arterial",
            "elementType": "geometry",
            "stylers": [{ "color": "#334155" }]
          },
          {
            "featureType": "road.highway",
            "elementType": "geometry",
            "stylers": [{ "color": "#475569" }]
          },
          {
            "featureType": "road.highway",
            "elementType": "geometry.stroke",
            "stylers": [{ "color": "#1e293b" }]
          },
          {
            "featureType": "road.highway",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#94a3b8" }]
          },
          {
            "featureType": "road.local",
            "elementType": "geometry",
            "stylers": [{ "color": "#1e293b" }]
          },
          // Transit
          {
            "featureType": "transit",
            "elementType": "geometry",
            "stylers": [{ "color": "#1e293b" }]
          },
          {
            "featureType": "transit.station",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#64748b" }]
          },
          // Water
          {
            "featureType": "water",
            "elementType": "geometry",
            "stylers": [{ "color": "#0c4a6e" }]
          },
          {
            "featureType": "water",
            "elementType": "labels.text.fill",
            "stylers": [{ "color": "#334155" }]
          },
          {
            "featureType": "water",
            "elementType": "labels.text.stroke",
            "stylers": [{ "color": "#0c4a6e" }]
          }
        ];

        // Create map instance
        mapInstanceRef.current = new Map(mapRef.current, {
          center,
          zoom: locationsWithCoords.length > 0 ? 12 : 11,
          disableDefaultUI: true,
          gestureHandling: 'none',
          keyboardShortcuts: false,
          styles: mapStyles,
          backgroundColor: '#020617'
        });

        // Mark as successfully initialized
        isInitializedRef.current = true;

      } catch (error: unknown) {
        console.error('Error loading Google Maps:', error);

        // Provide helpful error messages
        if (error instanceof Error && error.message.includes('ApiProjectMapError')) {
          console.error(`
Google Maps API Project Error:
1. Verify Maps JavaScript API is enabled: https://console.cloud.google.com/apis/library/maps-backend.googleapis.com
2. Ensure Billing is enabled: https://console.cloud.google.com/billing
3. Check API key restrictions allow localhost: https://console.cloud.google.com/apis/credentials
4. Verify API key is from the correct project
          `);
        }
        // Don't mark as initialized on error so it can retry
      }
    };

    initMap();

    return () => {
      // Cleanup on unmount
      if (mapInstanceRef.current) {
        mapInstanceRef.current = null;
      }
      isInitializedRef.current = false;
    };
  }, []); // Empty dependency array - only initialize once on mount

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Map container with blur effect */}
      <div
        ref={mapRef}
        className="absolute inset-0 w-full h-full"
        style={{
          filter: 'blur(4px)',
          transform: 'scale(1.1)' // Prevent blur from showing edges
        }}
      />

      {/* Gradient overlay for better contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/40 to-slate-950/80 pointer-events-none" />

      {/* Blue tint overlay */}
      <div className="absolute inset-0 bg-blue-950/20 pointer-events-none" />
    </div>
  );
}
