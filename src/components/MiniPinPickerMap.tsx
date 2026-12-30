import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface MiniPinPickerMapProps {
  lat: number | null;
  lng: number | null;
  onPick: (lat: number, lng: number) => void;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [11.1558, 123.8035];

function createPickerIcon() {
  return L.divIcon({
    className: 'bantayan-marker',
    html: `
      <div style="position:relative;width:28px;height:28px;">
        <span class="pin-pulse" style="position:absolute;inset:0;border-radius:9999px;background:#FF9398;"></span>
        <span style="
          position:absolute;inset:3px;border-radius:9999px;
          background:#000000;border:2.5px solid #ECD06F;
          box-shadow:0 6px 16px rgba(0,0,0,0.42);
          display:flex;align-items:center;justify-content:center;
          color:#ECD06F;font-size:10px;font-weight:800;
        ">★</span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

/**
 * Compact interactive Bantayan Island mini-map for dropping or dragging an exact
 * GPS pin inside the Custom Place form (works offline via cached OSM tiles).
 */
export const MiniPinPickerMap: React.FC<MiniPinPickerMapProps> = ({
  lat,
  lng,
  onPick,
  className = 'h-48 w-full',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      lat !== null && lng !== null ? [lat, lng] : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: lat !== null && lng !== null ? 15 : 13,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OSM',
      maxNativeZoom: 19,
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const pickedLat = Number(ev.latlng.lat.toFixed(6));
      const pickedLng = Number(ev.latlng.lng.toFixed(6));
      onPickRef.current(pickedLat, pickedLng);
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker position whenever lat/lng updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (lat === null || lng === null) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const marker = L.marker([lat, lng], {
        icon: createPickerIcon(),
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onPickRef.current(
          Number(pos.lat.toFixed(6)),
          Number(pos.lng.toFixed(6))
        );
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }

    map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
  }, [lat, lng]);

  const jumpTo = (center: [number, number], zoom: number) => {
    mapRef.current?.setView(center, zoom, { animate: true });
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-black/15 bg-[#EFECE4]">
      <div
        ref={containerRef}
        className={className}
        aria-label="Tap map to drop pin on Bantayan Island"
      />

      {/* Top-right quick island focus pills */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-2 top-2 z-[400] flex items-center gap-1"
      >
        <button
          type="button"
          onClick={() => jumpTo([11.1555, 123.8065], 15)}
          className="rounded-full bg-black/82 px-2.5 py-1 text-[10px] font-semibold text-[#ECD06F] shadow backdrop-blur-md hover:bg-black"
        >
          Santa Fe
        </button>
        <button
          type="button"
          onClick={() => jumpTo([11.1667, 123.7194], 15)}
          className="rounded-full bg-black/82 px-2.5 py-1 text-[10px] font-semibold text-[#ECD06F] shadow backdrop-blur-md hover:bg-black"
        >
          Bantayan
        </button>
        <button
          type="button"
          onClick={() => jumpTo([11.2994, 123.73], 15)}
          className="rounded-full bg-black/82 px-2.5 py-1 text-[10px] font-semibold text-[#FF9398] shadow backdrop-blur-md hover:bg-black"
        >
          Madridejos
        </button>
      </div>

      {/* Bottom instruction pill */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-[400] flex justify-center px-2">
        <span className="rounded-full bg-black/80 px-2.5 py-1 text-[10px] font-semibold text-white shadow backdrop-blur-md">
          {lat !== null && lng !== null
            ? 'Tap anywhere or drag the pin to adjust'
            : 'Tap anywhere on the map to drop your pin'}
        </span>
      </div>
    </div>
  );
};
