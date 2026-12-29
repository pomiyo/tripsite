import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers } from 'lucide-react';
import { Place } from '../types';

export interface MapStopMarker {
  place: Place;
  badgeText?: string; // e.g., "1", "2", "3" in itinerary mode
  visited?: boolean;
  subtitle?: string;
}

export interface RouteLineSpec {
  points: [number, number][];
  dashed?: boolean;
  color?: string;
  label?: string;
}

type MapStyleId = 'modern' | 'dark' | 'satellite';

/**
 * 100% free, zero-API-key tile layers verified for desktop & mobile Retina screens.
 * - Modern & Midnight use OpenStreetMap directly (styled cleanly via CSS filters, no CARTO key issues).
 * - Satellite uses Esri World Imagery (no API key required).
 */
const MAP_TILES: Record<
  MapStyleId,
  { label: string; url: string; attribution: string; cssClass: string }
> = {
  modern: {
    label: 'Map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    cssClass: 'map-style-modern',
  },
  dark: {
    label: 'Dark',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    cssClass: 'map-style-dark',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri — World Imagery',
    cssClass: '',
  },
};

interface LeafletMapProps {
  markers: MapStopMarker[];
  activePlaceId: string | null;
  originPlaceId?: string | null;
  routes?: RouteLineSpec[];
  onSelectPlace: (placeId: string) => void;
  fitAllTrigger?: string | number;
  className?: string;
  overlayPadding?: { left?: number; right?: number; top?: number; bottom?: number };
  showStyleSwitcher?: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  Beaches: '#0284c7',
  'Food & Eats': '#e11d48',
  Cafes: '#4f46e5',
  'Bars & Nightlife': '#7c3aed',
  Resorts: '#0891b2',
  'Nature & Culture': '#059669',
  Markets: '#0f766e',
};

function createPinIcon(opts: {
  color: string;
  label: string;
  isActive: boolean;
  isOrigin: boolean;
  visited?: boolean;
  placeName: string;
}) {
  const { color, label, isActive, isOrigin, visited, placeName } = opts;
  const bg = visited ? '#10b981' : isOrigin && !isActive ? '#4f46e5' : color;

  if (isActive) {
    const shortName =
      placeName.length > 22 ? placeName.slice(0, 20).trimEnd() + '…' : placeName;
    const html = `
      <div style="position:relative;display:inline-flex;align-items:center;gap:6px;transform:translate(-50%,-50%);white-space:nowrap;">
        <span class="pin-pulse" style="position:absolute;left:2px;width:30px;height:30px;border-radius:9999px;background:${bg};"></span>
        <div style="
          position:relative;
          display:inline-flex;
          align-items:center;
          gap:6px;
          padding:4px 11px 4px 5px;
          border-radius:9999px;
          background:#091120;
          color:#ffffff;
          border:2px solid #22d3ee;
          box-shadow:0 10px 24px rgba(2,6,23,0.45);
          font-size:11px;
          font-weight:700;
        ">
          <span style="
            width:22px;height:22px;border-radius:9999px;background:${bg};
            display:inline-flex;align-items:center;justify-content:center;
            font-size:11px;font-weight:800;color:#fff;
          ">${visited ? '✓' : label}</span>
          <span>${shortName}</span>
        </div>
      </div>
    `;
    return L.divIcon({
      className: 'bantayan-marker',
      html,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }

  const size = 30;
  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      <div style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${bg};
        color:#fff;
        font-weight:700;
        font-size:11px;
        border:2.5px solid #ffffff;
        box-shadow:0 6px 14px rgba(15,23,42,0.28);
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        ${visited ? '✓' : label}
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'bantayan-marker',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  markers,
  activePlaceId,
  originPlaceId,
  routes = [],
  onSelectPlace,
  fitAllTrigger,
  className = 'h-full w-full',
  overlayPadding,
  showStyleSwitcher = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectPlace);
  onSelectRef.current = onSelectPlace;

  const [mapStyle, setMapStyle] = useState<MapStyleId>('modern');

  const getEffectivePadding = (): {
    tl: [number, number];
    br: [number, number];
  } => {
    const map = mapRef.current;
    const width = map ? map.getSize().x : window.innerWidth;
    // Only apply desktop floating-panel padding on lg+ viewports (>= 1024px)
    if (width < 1024) {
      return {
        tl: [28, 165],
        br: [28, 185],
      };
    }
    return {
      tl: [overlayPadding?.left ?? 40, overlayPadding?.top ?? 56],
      br: [overlayPadding?.right ?? 40, overlayPadding?.bottom ?? 100],
    };
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [11.161, 123.78],
      zoom: 13,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    const tile = L.tileLayer(MAP_TILES.modern.url, {
      attribution: MAP_TILES.modern.attribution,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = tile;

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Switch tile style dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const spec = MAP_TILES[mapStyle];
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [mapStyle]);

  // Re-render markers & route polylines
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    routes.forEach((route) => {
      if (route.points.length < 2) return;
      const lineColor = route.color ?? '#0284c7';

      L.polyline(route.points, {
        color: lineColor,
        weight: 8,
        opacity: 0.24,
        lineJoin: 'round',
      }).addTo(group);

      L.polyline(route.points, {
        color: lineColor,
        weight: route.dashed ? 3.5 : 4,
        opacity: 0.94,
        dashArray: route.dashed ? '8, 8' : undefined,
        lineJoin: 'round',
      }).addTo(group);

      if (route.label && route.points.length === 2) {
        const midLat = (route.points[0][0] + route.points[1][0]) / 2;
        const midLng = (route.points[0][1] + route.points[1][1]) / 2;
        const labelIcon = L.divIcon({
          className: 'bantayan-marker',
          html: `<div style="
            background:rgba(9,17,32,0.88);
            color:#f8fafc;
            border:1px solid rgba(56,189,248,0.45);
            padding:3px 9px;
            border-radius:9999px;
            font-size:10px;
            font-weight:700;
            white-space:nowrap;
            box-shadow:0 6px 16px rgba(2,6,23,0.3);
            transform:translate(-50%,-50%);
            display:inline-block;
            backdrop-filter:blur(8px);
          ">${route.label}</div>`,
          iconSize: [0, 0],
        });
        L.marker([midLat, midLng], {
          icon: labelIcon,
          interactive: false,
          zIndexOffset: 250,
        }).addTo(group);
      }
    });

    markers.forEach((item, idx) => {
      const { place, badgeText, visited, subtitle } = item;
      const isActive = place.id === activePlaceId;
      const isOrigin = place.id === originPlaceId;
      const color = CATEGORY_COLORS[place.category] ?? '#0284c7';
      const label = badgeText ?? (isOrigin ? '★' : String(idx + 1));

      const marker = L.marker([place.lat, place.lng], {
        icon: createPinIcon({
          color,
          label,
          isActive,
          isOrigin,
          visited,
          placeName: place.name,
        }),
        zIndexOffset: isActive ? 1000 : isOrigin ? 600 : 100,
      });

      const ratingText = place.rating
        ? ` • ${place.rating.toFixed(1)}★${
            place.reviewCount ? ` (${place.reviewCount})` : ''
          }`
        : '';

      if (!isActive) {
        marker.bindTooltip(
          `<div style="font-weight:700;font-size:12px;color:#0f172a;">${place.name}</div>${
            subtitle
              ? `<div style="font-size:11px;color:#475569;">${subtitle}${ratingText}</div>`
              : `<div style="font-size:11px;color:#0284c7;">${place.feeShort}${ratingText}</div>`
          }`,
          {
            direction: 'top',
            offset: [0, -14],
            opacity: 0.96,
          }
        );
      }

      marker.on('click', () => {
        onSelectRef.current(place.id);
      });

      marker.addTo(group);
    });
  }, [markers, activePlaceId, originPlaceId, routes]);

  // Fit all markers when switching day or resetting view
  useEffect(() => {
    const map = mapRef.current;
    if (!map || markers.length === 0) return;

    const bounds = L.latLngBounds(
      markers.map((m) => [m.place.lat, m.place.lng] as [number, number])
    );

    const { tl, br } = getEffectivePadding();

    if (markers.length === 1) {
      map.flyTo([markers[0].place.lat, markers[0].place.lng], 15, {
        duration: 0.7,
      });
    } else {
      map.fitBounds(bounds, {
        paddingTopLeft: tl,
        paddingBottomRight: br,
        maxZoom: 15,
        animate: true,
        duration: 0.7,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitAllTrigger]);

  // Smoothly pan/zoom to active pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activePlaceId) return;

    const target = markers.find((m) => m.place.id === activePlaceId);
    if (!target) return;

    const origin = originPlaceId
      ? markers.find((m) => m.place.id === originPlaceId)
      : null;

    const { tl, br } = getEffectivePadding();

    if (origin && origin.place.id !== target.place.id) {
      const pairBounds = L.latLngBounds([
        [origin.place.lat, origin.place.lng],
        [target.place.lat, target.place.lng],
      ]);
      map.flyToBounds(pairBounds, {
        paddingTopLeft: tl,
        paddingBottomRight: br,
        maxZoom: 15,
        duration: 0.75,
      });
    } else {
      map.flyTo([target.place.lat, target.place.lng], 15, {
        duration: 0.75,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlaceId, originPlaceId, markers]);

  return (
    <div className={`relative ${className}`}>
      <div
        ref={containerRef}
        className={`h-full w-full ${MAP_TILES[mapStyle].cssClass}`}
        aria-label="Interactive Bantayan Island Map"
      />

      {/* Floating Map Layer Switcher — positioned cleanly on mobile (above peek card) & desktop (top-right) */}
      {showStyleSwitcher && (
        <div className="glass-dark absolute bottom-[174px] right-3 z-[400] flex items-center gap-1 rounded-full p-1 text-[10px] font-bold text-slate-300 lg:bottom-auto lg:right-4 lg:top-[72px]">
          <Layers className="ml-1.5 h-3 w-3 text-cyan-300" />
          {(['modern', 'dark', 'satellite'] as MapStyleId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setMapStyle(id)}
              className={`rounded-full px-2.5 py-1 transition ${
                mapStyle === id
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {MAP_TILES[id].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
