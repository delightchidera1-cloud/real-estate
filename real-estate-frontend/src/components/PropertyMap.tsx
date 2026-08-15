/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, useMapsLibrary, useMap } from '@vis.gl/react-google-maps';
import { MapPin, AlertTriangle } from 'lucide-react';

// Removed process.env to prevent Vite runtime crashes
const API_KEY = (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY || '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY' && API_KEY.trim() !== '';

// Precise static coordinates for standard seed properties to save geolocation quota
const PREDEFINED_COORDINATES: Record<string, { lat: number; lng: number }> = {
  "924 Bel Air Road, Los Angeles, CA": { lat: 34.0885, lng: -118.4411 },
  "400 Wall Street, Penthouse B, New York, NY": { lat: 40.7060, lng: -74.0088 },
  "22408 Pacific Coast Highway, Malibu, CA": { lat: 34.0381, lng: -118.6677 },
  "88 Yamanaka Forest, Hakone, Japan": { lat: 35.2324, lng: 139.0617 },
  "1844 Laurel Canyon Blvd, Los Angeles, CA": { lat: 34.1039, lng: -118.3621 },
  "3-15 Shibuya Crossing, Tokyo, Japan": { lat: 35.6595, lng: 139.7006 },
  "12 Bramble Lane, Sussex, United Kingdom": { lat: 50.9500, lng: 0.1333 },
  "333 Wacker Drive, Chicago, IL": { lat: 41.8863, lng: -87.6367 },
};

interface PropertyMapProps {
  address: string;
  title: string;
}

function MapInner({ address, title }: PropertyMapProps) {
  const map = useMap();
  const geocodingLibrary = useMapsLibrary('geocoding');
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(() => {
    return PREDEFINED_COORDINATES[address] || null;
  });
  const [geocodingError, setGeocodingError] = useState(false);

  useEffect(() => {
    if (PREDEFINED_COORDINATES[address]) {
      const coords = PREDEFINED_COORDINATES[address];
      setPosition(coords);
      if (map) {
        map.panTo(coords);
        map.setZoom(15);
      }
      return;
    }

    if (!geocodingLibrary || !address) return;

    const geocoder = new geocodingLibrary.Geocoder();
    geocoder.geocode({ address }, (results: any, status: string) => {
      if (status === 'OK' && results && results[0]) {
        const loc = results[0].geometry.location;
        const coords = { lat: loc.lat(), lng: loc.lng() };
        setPosition(coords);
        if (map) {
          map.panTo(coords);
          map.setZoom(15);
        }
      } else {
        console.warn('Geocoding failed for address: ' + address, status);
        setPosition({ lat: 34.0522, lng: -118.2437 });
        setGeocodingError(true);
      }
    });
  }, [address, geocodingLibrary, map]);

  const activePosition = position || { lat: 34.0522, lng: -118.2437 };

  return (
    <div className="relative w-full h-full">
      <Map
        defaultCenter={activePosition}
        defaultZoom={15}
        center={activePosition}
        mapId="DEMO_MAP_ID"
        gestureHandling="cooperative"
        disableDefaultUI={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <AdvancedMarker position={activePosition} title={title}>
          <Pin background="#4f46e5" borderColor="#3730a3" glyphColor="#ffffff">
            <MapPin className="w-4 h-4 text-white" />
          </Pin>
        </AdvancedMarker>
      </Map>

      {geocodingError && (
        <div className="absolute top-2 left-2 right-2 bg-amber-50 border border-amber-200 rounded-lg p-2 text-xs text-amber-800 flex items-center gap-2 shadow z-10">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>Using default fallback location because geocoding failed for this address.</span>
        </div>
      )}
    </div>
  );
}

export default function PropertyMap({ address, title }: PropertyMapProps) {
  // Removed the showSetupInstructions state and the popup entirely.
  
  if (!hasValidKey) {
    const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

    return (
      <div className="w-full h-full min-h-[220px] rounded-xl overflow-hidden border border-slate-200 shadow-sm relative bg-slate-50 flex flex-col">
        <div className="relative flex-1 w-full h-full">
          <iframe
            title={`Map of ${title}`}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            src={embedUrl}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[220px] rounded-xl overflow-hidden border border-slate-200 shadow-sm relative">
      <APIProvider apiKey={API_KEY} version="weekly">
        <MapInner address={address} title={title} />
      </APIProvider>
    </div>
  );
}