import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Compass, ShieldCheck, ExternalLink, RefreshCw } from 'lucide-react';
import { realLocations } from '../../data/locationsData';
import { useLanguage } from '../../context/LanguageContext';

export const InteractiveAshramMap = ({ 
  selectedLocationId = null,
  onSelectLocation = null,
  className = 'h-[480px] w-full rounded-2xl overflow-hidden shadow-lg border border-orange-200/60'
}) => {
  const { t } = useLanguage();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});
  const [activeLocId, setActiveLocId] = useState(selectedLocationId || realLocations[0].id);
  const [mapMode, setMapMode] = useState('interactive'); // Default to rock-solid Google Maps embed or interactive

  // Initialize or re-render Leaflet Map
  useEffect(() => {
    if (mapMode !== 'interactive') return;
    if (!mapContainerRef.current) return;

    // Safely cleanup previous leaflet instance on container
    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id;
    }

    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch (e) {
        // ignore cleanup error
      }
      mapInstanceRef.current = null;
    }

    // Center between Kalhat and Nigdi
    const defaultCenter = [18.7553, 73.6888];
    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 11,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      tap: true,
      attributionControl: true
    });

    // Fast, reliable OpenStreetMap tiles with instant rendering on mobile
    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: ['a', 'b', 'c'],
      attribution: '&copy; OpenStreetMap contributors'
    });

    tileLayer.addTo(map);
    mapInstanceRef.current = map;

    // Add markers for both real locations
    const bounds = [];

    realLocations.forEach((loc) => {
      bounds.push([loc.lat, loc.lng]);

      const pinColor = loc.id === 'anandham-hill-view' ? '#ea580c' : '#c2410c';
      const customIcon = L.divIcon({
        className: 'custom-ashram-pin',
        html: `
          <div style="
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            background: ${pinColor};
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 3px solid white;
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
            cursor: pointer;
          ">
            <div style="
              transform: rotate(45deg);
              color: white;
              font-size: 20px;
              font-weight: 800;
              line-height: 1;
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              ${loc.id === 'anandham-hill-view' ? '🏔️' : '🏛️'}
            </div>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 44],
        popupAnchor: [0, -44]
      });

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 font-sans';
      popupContent.innerHTML = `
        <div style="min-width: 250px; font-family: system-ui, -apple-system, sans-serif;">
          <div style="display: inline-block; background: #ffedd5; color: #9a3412; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 9999px; margin-bottom: 6px;">
            ${loc.badge}
          </div>
          <h4 style="font-size: 15px; font-weight: 800; color: #1c1917; margin: 0 0 4px 0;">
            ${loc.name}
          </h4>
          <p style="font-size: 11px; color: #78716c; margin: 0 0 6px 0; font-family: monospace; font-weight: 600;">
            Plus Code: ${loc.plusCode}
          </p>
          <p style="font-size: 12px; color: #44403c; margin: 0 0 10px 0; line-height: 1.4;">
            ${loc.address}
          </p>
          <div style="display: flex; gap: 8px; margin-top: 8px;">
            <a 
              href="${loc.directionsUrl}" 
              target="_blank" 
              rel="noopener noreferrer"
              style="
                flex: 1;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
                background: #ea580c;
                color: white;
                font-size: 11px;
                font-weight: 700;
                padding: 7px 12px;
                border-radius: 8px;
                text-decoration: none;
                box-shadow: 0 2px 4px rgba(234, 88, 12, 0.3);
              "
            >
              Get GPS Directions ↗
            </a>
          </div>
        </div>
      `;

      const marker = L.marker([loc.lat, loc.lng], { icon: customIcon })
        .addTo(map)
        .bindPopup(popupContent);

      marker.on('click', () => {
        setActiveLocId(loc.id);
        if (onSelectLocation) onSelectLocation(loc);
      });

      markersRef.current[loc.id] = marker;
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 13 });
    }

    // Force full tile rendering across mobile viewports
    const timers = [
      setTimeout(() => map.invalidateSize(), 50),
      setTimeout(() => map.invalidateSize(), 150),
      setTimeout(() => map.invalidateSize(), 350),
      setTimeout(() => map.invalidateSize(), 700),
      setTimeout(() => map.invalidateSize(), 1200)
    ];

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        try { map.invalidateSize(); } catch (e) {}
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      timers.forEach(clearTimeout);
      if (resizeObserver) resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {}
        mapInstanceRef.current = null;
      }
    };
  }, [mapMode, onSelectLocation]);

  const focusLocation = (loc) => {
    setActiveLocId(loc.id);
    if (onSelectLocation) onSelectLocation(loc);
    const map = mapInstanceRef.current;
    if (map && mapMode === 'interactive') {
      map.flyTo([loc.lat, loc.lng], 14, { duration: 1.2 });
      const marker = markersRef.current[loc.id];
      if (marker) {
        setTimeout(() => marker.openPopup(), 600);
      }
    }
  };

  const showBoth = () => {
    const map = mapInstanceRef.current;
    if (map) {
      const bounds = realLocations.map(l => [l.lat, l.lng]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 13 });
    }
  };

  const currentLocObj = realLocations.find(l => l.id === activeLocId) || realLocations[0];

  return (
    <div className="space-y-4">
      {/* Location Selector Tabs + Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white p-2.5 sm:p-3 rounded-2xl border border-orange-200/80 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {realLocations.map((loc) => {
            const isActive = activeLocId === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => focusLocation(loc)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 cursor-pointer ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                    : 'bg-orange-50/70 hover:bg-orange-100/80 text-orange-950 border border-orange-200/50'
                }`}
              >
                <span>{loc.id === 'anandham-hill-view' ? '🏔️' : '🏛️'}</span>
                <span className="truncate max-w-[180px] sm:max-w-none">{loc.id === 'anandham-hill-view' ? (t('campuses', 'anandhamTitle') || loc.name) : (t('campuses', 'moniTitle') || loc.name)}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center bg-gray-100 p-0.5 rounded-xl text-xs font-bold border border-gray-200">
            <button
              type="button"
              onClick={() => setMapMode('google')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                mapMode === 'google' ? 'bg-white text-orange-600 shadow-2xs font-extrabold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Google Maps
            </button>
            <button
              type="button"
              onClick={() => setMapMode('interactive')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                mapMode === 'interactive' ? 'bg-white text-orange-600 shadow-2xs font-extrabold' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Interactive Map
            </button>
          </div>

          {mapMode === 'interactive' ? (
            <button
              type="button"
              onClick={showBoth}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 hover:text-orange-600 hover:bg-orange-50 transition-colors flex items-center space-x-1.5 border border-gray-200 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t('locationsPage', 'viewBoth') || 'View Both'}</span>
            </button>
          ) : (
            <a
              href={currentLocObj.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-700 transition-colors flex items-center space-x-1.5 border border-orange-200 cursor-pointer"
            >
              <span>{t('campuses', 'getDirections') || 'GPS Directions'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Map Element */}
      <div className="relative">
        {mapMode === 'interactive' ? (
          <div ref={mapContainerRef} className={className} style={{ minHeight: '460px', height: '480px', width: '100%', touchAction: 'pan-x pan-y', zIndex: 1 }} />
        ) : (
          <div className={`${className} bg-gray-100 relative`} style={{ minHeight: '440px' }}>
            <iframe
              title={`Google Map for ${currentLocObj.name}`}
              src={currentLocObj.mapsEmbedUrl}
              className="w-full h-full border-0 rounded-2xl"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
        
        {/* Real Location Verification Pill */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-md border border-orange-200/80 text-[11px] font-bold text-gray-800 flex items-center space-x-1.5 pointer-events-none">
          <ShieldCheck className="w-3.5 h-3.5 text-green-600 shrink-0" />
          <span>{t('campuses', 'exactCoords') || 'Verified Ashram Campuses • Exact Coordinates'}</span>
        </div>
      </div>
    </div>
  );
};

export default InteractiveAshramMap;
