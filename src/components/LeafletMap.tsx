import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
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

interface LeafletMapProps {
  markers: MapStopMarker[];
  activePlaceId: string | null;
  originPlaceId?: string | null;
  routes?: RouteLineSpec[];
  onSelectPlace: (placeId: string) => void;
  /** Increment or change key (e.g., day number) to fit all markers cleanly */
  fitAllTrigger?: string | number;
  className?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Beaches: '#0d6e7a',
  'Food & Eats': '#c2410c',
  Cafes: '#92400e',
  'Bars & Nightlife': '#6d28d9',
  Resorts: '#0284c7',
  'Nature & Culture': '#15803d',
  Markets: '#b45309',
};

function createPinIcon(opts: {
  color: string;
  label: string;
  isActive: boolean;
  isOrigin: boolean;
  visited?: boolean;
}) {
  const { color, label, isActive, isOrigin, visited } = opts;
  const size = isActive ? 38 : 30;
  const bg = visited ? '#0f766e' : isOrigin && !isActive ? '#b45309' : color;
  const ring = isActive
    ? `<span class="pin-pulse" style="position:absolute;inset:-4px;border-radius:9999px;background:${bg};"></span>`
    : '';

  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      ${ring}
      <div style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${bg};
        color:#fff;
        font-weight:700;
        font-size:${isActive ? '13px' : '11px'};
        border:${isActive ? '3px solid #ffffff' : '2.5px solid #ffffff'};
        box-shadow:0 4px 12px rgba(15,23,42,${isActive ? '0.38' : '0.24'});
        display:flex;
        align-items:center;
        justify-content:center;
        transition:transform 0.2s ease;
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
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerInstancesRef = useRef<Record<string, L.Marker>>({});
  const onSelectRef = useRef(onSelectPlace);
  onSelectRef.current = onSelectPlace;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [11.163, 123.775],
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    // Keep tiles sharp whenever panel/drawer resizes or mobile view toggles
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markerInstancesRef.current = {};
    };
  }, []);

  // Re-render markers & route polylines
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markerInstancesRef.current = {};

    // Draw routes first so markers sit above lines
    routes.forEach((route) => {
      if (route.points.length < 2) return;
      const line = L.polyline(route.points, {
        color: route.color ?? '#0d6e7a',
        weight: route.dashed ? 3.5 : 4,
        opacity: 0.85,
        dashArray: route.dashed ? '8, 8' : undefined,
        lineJoin: 'round',
      });
      line.addTo(group);

      if (route.label && route.points.length === 2) {
        const midLat = (route.points[0][0] + route.points[1][0]) / 2;
        const midLng = (route.points[0][1] + route.points[1][1]) / 2;
        const labelIcon = L.divIcon({
          className: 'bantayan-marker',
          html: `<div style="
            background:rgba(255,255,255,0.95);
            color:#0f172a;
            border:1px solid rgba(13,110,122,0.3);
            padding:2px 8px;
            border-radius:9999px;
            font-size:11px;
            font-weight:600;
            white-space:nowrap;
            box-shadow:0 3px 10px rgba(15,23,42,0.14);
            transform:translate(-50%,-50%);
            display:inline-block;
          ">${route.label}</div>`,
          iconSize: [0, 0],
        });
        L.marker([midLat, midLng], {
          icon: labelIcon,
          interactive: false,
          zIndexOffset: 200,
        }).addTo(group);
      }
    });

    // Draw place markers
    markers.forEach((item, idx) => {
      const { place, badgeText, visited, subtitle } = item;
      const isActive = place.id === activePlaceId;
      const isOrigin = place.id === originPlaceId;
      const color = CATEGORY_COLORS[place.category] ?? '#0d6e7a';
      const label = badgeText ?? (isOrigin ? '★' : String(idx + 1));

      const marker = L.marker([place.lat, place.lng], {
        icon: createPinIcon({ color, label, isActive, isOrigin, visited }),
        zIndexOffset: isActive ? 1000 : isOrigin ? 600 : 100,
      });

      const ratingText = place.rating
        ? ` • ${place.rating.toFixed(1)}★${
            place.reviewCount ? ` (${place.reviewCount})` : ''
          }`
        : '';

      marker.bindTooltip(
        `<div style="font-weight:600;font-size:12px;">${place.name}</div>${
          subtitle
            ? `<div style="font-size:11px;color:#475569;">${subtitle}${ratingText}</div>`
            : `<div style="font-size:11px;color:#0d6e7a;">${place.feeShort}${ratingText}</div>`
        }`,
        {
          direction: 'top',
          offset: [0, -14],
          opacity: 0.96,
        }
      );

      marker.on('click', () => {
        onSelectRef.current(place.id);
      });

      marker.addTo(group);
      markerInstancesRef.current[place.id] = marker;
    });
  }, [markers, activePlaceId, originPlaceId, routes]);

  // Fit all markers when switching day or resetting view
  useEffect(() => {
    const map = mapRef.current;
    if (!map || markers.length === 0) return;

    const bounds = L.latLngBounds(
      markers.map((m) => [m.place.lat, m.place.lng] as [number, number])
    );

    if (markers.length === 1) {
      map.flyTo([markers[0].place.lat, markers[0].place.lng], 15, {
        duration: 0.7,
      });
    } else {
      map.fitBounds(bounds, {
        padding: [48, 48],
        maxZoom: 15,
        animate: true,
        duration: 0.7,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitAllTrigger]);

  // Smoothly pan/zoom to active pin (or fit origin + active pin if route is drawn)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activePlaceId) return;

    const target = markers.find((m) => m.place.id === activePlaceId);
    if (!target) return;

    const origin = originPlaceId
      ? markers.find((m) => m.place.id === originPlaceId)
      : null;

    if (origin && origin.place.id !== target.place.id) {
      const pairBounds = L.latLngBounds([
        [origin.place.lat, origin.place.lng],
        [target.place.lat, target.place.lng],
      ]);
      map.flyToBounds(pairBounds, {
        padding: [56, 56],
        maxZoom: 15,
        duration: 0.75,
      });
    } else {
      map.flyTo([target.place.lat, target.place.lng], 15, {
        duration: 0.75,
      });
    }
  }, [activePlaceId, originPlaceId, markers]);

  return (
    <div
      ref={containerRef}
      className={className}
      aria-label="Interactive Bantayan Island Map"
    />
  );
};
