'use client';

import { useEffect, useRef, useState } from 'react';
import { loadGoogleMapsLibrary } from '@/lib/google-maps-loader';
import { X, MapPin, Building2 } from 'lucide-react';
import { DbObject } from '@/types';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    viewLocationDetails?: (locationId: string) => void;
  }
}

interface GoogleMapInteractiveProps {
  locations: DbObject[];
  selectedLocationId?: string;
  onLocationSelect?: (locationId: string) => void;
  onClose?: () => void;
  isInteractive?: boolean;
}

export default function GoogleMapInteractive({
  locations,
  selectedLocationId,
  onLocationSelect,
  onClose,
  isInteractive = true
}: GoogleMapInteractiveProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initMap = async () => {
      try {
        // Add timeout to prevent infinite hanging
        const MAPS_LOAD_TIMEOUT = 10000; // 10 seconds
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Google Maps loading timeout')), MAPS_LOAD_TIMEOUT)
        );

        // Load the Maps library (setOptions is called automatically in the utility)
        const mapsLibraryPromise = loadGoogleMapsLibrary<google.maps.MapsLibrary>('maps');
        const { Map, InfoWindow } = await Promise.race([
          mapsLibraryPromise,
          timeoutPromise
        ]) as google.maps.MapsLibrary;

        if (!mapRef.current) return;

        // Calculate center and bounds from locations with coordinates
        const locationsWithCoords = locations.filter(loc => loc.latitude && loc.longitude);

        let center: google.maps.LatLngLiteral;
        let zoom = 11;

        if (locationsWithCoords.length > 0) {
          const avgLat = locationsWithCoords.reduce((sum, loc) => sum + (loc.latitude || 0), 0) / locationsWithCoords.length;
          const avgLng = locationsWithCoords.reduce((sum, loc) => sum + (loc.longitude || 0), 0) / locationsWithCoords.length;
          center = { lat: avgLat, lng: avgLng };
          zoom = locationsWithCoords.length === 1 ? 15 : 12;
        } else {
          // Default to Sofia, Bulgaria
          center = { lat: 42.6977, lng: 23.3219 };
        }

        // Dark theme map styles - ultra dark mode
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

        // Create map
        mapInstanceRef.current = new Map(mapRef.current, {
          center,
          zoom,
          disableDefaultUI: true,
          zoomControl: isInteractive,
          gestureHandling: isInteractive ? 'auto' : 'none',
          keyboardShortcuts: isInteractive,
          styles: mapStyles,
          backgroundColor: '#020617'
        });

        // Create InfoWindow
        infoWindowRef.current = new InfoWindow({
          headerDisabled: true,
          maxWidth: 300
        });

        // Clear existing markers
        markersRef.current.forEach(marker => {
          marker.setMap(null);
        });
        markersRef.current = [];

        // Create markers for locations with coordinates (only when interactive)
        if (isInteractive) {
          locationsWithCoords.forEach(location => {
            if (!location.latitude || !location.longitude) return;

            // Create custom marker icon
            const markerIcon = {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: '#0ea5e9',
              fillOpacity: 1,
              strokeColor: '#38bdf8',
              strokeWeight: 2,
              scale: 10
            };

            // Create marker
            const marker = new google.maps.Marker({
              map: mapInstanceRef.current,
              position: { lat: location.latitude, lng: location.longitude },
              title: location.name,
              icon: markerIcon
            });

            // Add click listener
            marker.addListener('click', () => {
            // Show info window
            const contentString = `
              <div class="p-4 bg-slate-900 text-white rounded-lg min-w-[250px]">
                <div class="flex items-start gap-3 mb-3">
                  <div class="flex-shrink-0 w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                  </div>
                  <div class="flex-1">
                    <h3 class="font-semibold text-base mb-1">${location.name}</h3>
                    ${location.address ? `<p class="text-sm text-slate-400">${location.address}</p>` : ''}
                  </div>
                </div>
                <div class="flex gap-2">
                  <button
                    onclick="window.viewLocationDetails('${location.id}')"
                    class="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    Виж детайли
                  </button>
                </div>
              </div>
            `;

            if (infoWindowRef.current && mapInstanceRef.current) {
              infoWindowRef.current.setContent(contentString);
              infoWindowRef.current.open(mapInstanceRef.current, marker);
            }
            });

            markersRef.current.push(marker);
          });
        }

        // If a specific location is selected, center on it
        if (selectedLocationId && mapInstanceRef.current) {
          const selectedLocation = locationsWithCoords.find(loc => loc.id === selectedLocationId);
          if (selectedLocation && selectedLocation.latitude && selectedLocation.longitude) {
            mapInstanceRef.current.setCenter({
              lat: selectedLocation.latitude,
              lng: selectedLocation.longitude
            });
            mapInstanceRef.current.setZoom(16);

            // Open its info window
            const selectedMarker = markersRef.current.find((_, index) =>
              locationsWithCoords[index]?.id === selectedLocationId
            );
            if (selectedMarker) {
              google.maps.event.trigger(selectedMarker, 'click');
            }
          }
        }

        setIsLoading(false);

      } catch (error: unknown) {
        console.error('Error loading Google Maps:', error);

        // Set user-friendly error message
        let errorMessage = 'Грешка при зареждане на картата';
        const errorText = error instanceof Error ? error.message : '';

        if (errorText.includes('ApiProjectMapError')) {
          errorMessage = 'Google Maps API не е правилно конфигуриран';
          console.error(`
Google Maps API Project Error - необходими стъпки:
1. Активирайте Maps JavaScript API: https://console.cloud.google.com/apis/library/maps-backend.googleapis.com
2. Активирайте Billing: https://console.cloud.google.com/billing
3. Проверете API key restrictions: https://console.cloud.google.com/apis/credentials
4. Уверете се че API key е от правилния проект
          `);
        } else if (errorText.includes('timeout')) {
          errorMessage = 'Изтекло време за зареждане на картата';
        }

        setError(errorMessage);
        setIsLoading(false);
      }
    };

    initMap();

    // Expose function to window for info window buttons
    window.viewLocationDetails = (locationId: string) => {
      if (onLocationSelect) {
        onLocationSelect(locationId);
      }
    };

    return () => {
      // Cleanup markers
      markersRef.current.forEach(marker => {
        marker.setMap(null);
      });
      markersRef.current = [];

      // Cleanup info window
      if (infoWindowRef.current) {
        infoWindowRef.current.close();
      }

      // Remove window function to prevent memory leaks
      delete window.viewLocationDetails;
    };
  }, [locations, selectedLocationId, onLocationSelect, isInteractive]);

  return (
    <div className={cn(
      "absolute inset-0 bg-slate-950",
      isInteractive ? "pointer-events-auto" : "pointer-events-none"
    )}>
      {/* Custom InfoWindow Styles */}
      <style jsx global>{`
        .gm-style-iw {
          background-color: transparent !important;
          box-shadow: none !important;
          border-radius: 0.75rem !important;
          padding: 0 !important;
        }
        .gm-style-iw-d {
          overflow: hidden !important;
          border-radius: 0.75rem !important;
        }
        .gm-style-iw-t::after {
          background: transparent !important;
          box-shadow: none !important;
        }
        .gm-style .gm-style-iw-c {
          background-color: #0f172a !important;
          border: 2px solid #000000 !important;
          border-radius: 0.75rem !important;
          padding: 0 !important;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5) !important;
        }
        .gm-ui-hover-effect {
          opacity: 0.8 !important;
          background-color: #000000 !important;
        }
        .gm-ui-hover-effect > span {
          background-color: #ffffff !important;
        }
      `}</style>

      {/* Header - only show when interactive */}
      {isInteractive && (
        <div className="absolute top-0 left-0 right-0 z-30 bg-gradient-to-b from-slate-950 via-slate-950/95 to-transparent backdrop-blur-sm pointer-events-auto">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Карта на локации</h2>
                <p className="text-sm text-slate-400">
                  {locations.filter(l => l.latitude && l.longitude).length} от {locations.length} локации с координати
                </p>
              </div>
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors border border-white/10"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Map */}
      <div ref={mapRef} className={cn(
        "w-full h-full",
        isInteractive ? "pointer-events-auto" : "pointer-events-none"
      )} />

      {/* Loading state */}
      {isLoading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
          <div className="text-center">
            <div className="inline-block w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" />
            <p className="text-slate-400">Зареждане на картата...</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950 p-6">
          <div className="max-w-md text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">{error}</h3>
            <p className="text-sm text-slate-400 mb-4">
              Моля, проверете конзолата за повече информация или се свържете с администратор.
            </p>
            {onClose && (
              <button
                onClick={onClose}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Затвори
              </button>
            )}
          </div>
        </div>
      )}

      {/* Legend - only show when interactive */}
      {isInteractive && (
        <div className="absolute bottom-6 left-6 bg-slate-900/90 backdrop-blur-xl rounded-xl border border-white/10 p-4 max-w-xs z-30 pointer-events-auto">
          <h3 className="text-sm font-semibold text-white mb-3">Легенда</h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-400" />
              <span className="text-slate-300">Наблюдаван обект</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
