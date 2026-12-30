import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Loader2, LocateFixed } from 'lucide-react';
import { Place } from '../types';
import {
  buildCurvedSeaPath,
  fetchRoadGeometry,
  getCachedRoadGeometry,
  getPointAlongPolyline,
  LatLngPoint,
  makeRouteKey,
} from '../utils/routing';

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
  {
    label: string;
    url: string;
    attribution: string;
    cssClass: string;
    maxNativeZoom: number;
  }
> = {
  modern: {
    label: 'Map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    cssClass: 'map-style-modern',
    maxNativeZoom: 19,
  },
  dark: {
    label: 'Dark',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    cssClass: 'map-style-dark',
    maxNativeZoom: 19,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri — World Imagery',
    cssClass: 'map-style-satellite',
    maxNativeZoom: 17,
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
  Beaches: '#ECD06F',
  'Food & Eats': '#FF9398',
  Cafes: '#000000',
  'Bars & Nightlife': '#FF9398',
  Resorts: '#ECD06F',
  'Nature & Culture': '#000000',
  Markets: '#ECD06F',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createPinIcon(opts: {
  color: string;
  label: string;
  isActive: boolean;
  isOrigin: boolean;
  visited?: boolean;
  placeName: string;
}) {
  const { color, label, isActive, isOrigin, visited, placeName } = opts;
  const bg = visited ? '#157F53' : isOrigin && !isActive ? '#000000' : color;
  const textOnBg = bg === '#ECD06F' || bg === '#FF9398' ? '#000000' : '#ffffff';

  if (isActive) {
    const shortName =
      placeName.length > 22 ? placeName.slice(0, 20).trimEnd() + '…' : placeName;
    const html = `
      <div style="position:relative;display:inline-flex;align-items:center;gap:6px;transform:translate(-50%,-50%);white-space:nowrap;">
        <span class="pin-pulse" style="position:absolute;left:2px;width:30px;height:30px;border-radius:9999px;background:#FF9398;"></span>
        <div style="
          position:relative;
          display:inline-flex;
          align-items:center;
          gap:6px;
          padding:4px 11px 4px 5px;
          border-radius:9999px;
          background:rgba(0,0,0,0.88);
          backdrop-filter:blur(14px);
          color:#ffffff;
          border:2px solid #ECD06F;
          box-shadow:0 12px 28px rgba(0,0,0,0.42), 0 0 18px rgba(236,208,111,0.38);
          font-size:11px;
          font-weight:700;
        ">
          <span style="
            width:22px;height:22px;border-radius:9999px;background:${bg};
            display:inline-flex;align-items:center;justify-content:center;
            font-size:11px;font-weight:800;color:${textOnBg};
          ">${visited ? '✓' : escapeHtml(label)}</span>
          <span>${escapeHtml(shortName)}</span>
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
        color:${textOnBg};
        font-weight:700;
        font-size:11px;
        border:2.5px solid #ffffff;
        box-shadow:0 6px 14px rgba(0,0,0,0.28), 0 0 0 1px rgba(0,0,0,0.12);
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        ${visited ? '✓' : escapeHtml(label)}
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
  const activeTileUrlRef = useRef<string>('');
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const userLocationLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectPlace);
  onSelectRef.current = onSelectPlace;

  const [mapStyle, setMapStyle] = useState<MapStyleId>('modern');
  const [locating, setLocating] = useState<boolean>(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [visibleTick, setVisibleTick] = useState<number>(0);
  const [roadGeometries, setRoadGeometries] = useState<
    Record<string, LatLngPoint[]>
  >({});
  const lastFitHandledRef = useRef<string>('');

  const getEffectivePadding = (): {
    tl: [number, number];
    br: [number, number];
  } => {
    const map = mapRef.current;
    const width = map ? map.getSize().x : window.innerWidth;
    // Only apply mobile full-screen HUD padding on full-screen maps (showStyleSwitcher=true)
    if (showStyleSwitcher && width < 1024) {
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
      maxNativeZoom: MAP_TILES.modern.maxNativeZoom,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = tile;
    activeTileUrlRef.current = MAP_TILES.modern.url;

    const group = L.layerGroup().addTo(map);
    const userGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;
    userLocationLayerRef.current = userGroup;

    let wasHidden =
      !containerRef.current || containerRef.current.clientWidth === 0;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      const isNowVisible = Boolean(rect && rect.width > 0 && rect.height > 0);
      if (isNowVisible) {
        map.invalidateSize({ animate: false });
        if (wasHidden) {
          wasHidden = false;
          setVisibleTick((n) => n + 1);
        }
      } else {
        wasHidden = true;
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      activeTileUrlRef.current = '';
      layerGroupRef.current = null;
      userLocationLayerRef.current = null;
    };
  }, []);

  const handleLocateMe = (e: React.MouseEvent) => {
    e.stopPropagation();
    const map = mapRef.current;
    const userGroup = userLocationLayerRef.current;
    if (!map || !userGroup) return;

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationNotice('GPS not supported on this browser');
      setTimeout(() => setLocationNotice(null), 2600);
      return;
    }

    setLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude, accuracy } = pos.coords;
        userGroup.clearLayers();

        if (accuracy && accuracy < 1500) {
          L.circle([latitude, longitude], {
            radius: accuracy,
            color: '#000000',
            weight: 1,
            fillColor: '#ECD06F',
            fillOpacity: 0.22,
            interactive: false,
          }).addTo(userGroup);
        }

        const youIcon = L.divIcon({
          className: 'bantayan-marker',
          html: `
            <div style="position:relative;width:18px;height:18px;transform:translate(-50%,-50%);">
              <span class="pin-pulse" style="position:absolute;inset:0;border-radius:9999px;background:#FF9398;"></span>
              <span style="position:absolute;inset:2px;border-radius:9999px;background:#000000;border:2.5px solid #ECD06F;box-shadow:0 4px 12px rgba(0,0,0,0.4);"></span>
            </div>
          `,
          iconSize: [0, 0],
        });

        L.marker([latitude, longitude], {
          icon: youIcon,
          zIndexOffset: 1200,
        })
          .bindTooltip(
            `<div style="font-weight:700;font-size:11px;color:#000000;">You are here</div><div style="font-size:10px;color:#4A4A4A;">±${Math.round(
              accuracy || 0
            )} m GPS</div>`,
            { direction: 'top', offset: [0, -10] }
          )
          .addTo(userGroup);

        map.flyTo([latitude, longitude], 15, { duration: 0.8 });
      },
      () => {
        setLocating(false);
        setLocationNotice('Enable location access to see yourself on the map');
        setTimeout(() => setLocationNotice(null), 3000);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  // Switch tile layer only when URL changes (Map <-> Dark swaps instantly via CSS with zero flicker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const spec = MAP_TILES[mapStyle];
    if (activeTileUrlRef.current === spec.url) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const nextTile = L.tileLayer(spec.url, {
      attribution: spec.attribution,
      maxNativeZoom: spec.maxNativeZoom,
      maxZoom: 19,
    }).addTo(map);
    nextTile.bringToBack();
    tileLayerRef.current = nextTile;
    activeTileUrlRef.current = spec.url;
  }, [mapStyle]);

  // Fetch real road-following polylines from OSRM for non-dashed road legs
  useEffect(() => {
    let cancelled = false;

    const pairsToFetch: Array<{
      key: string;
      from: LatLngPoint;
      to: LatLngPoint;
    }> = [];
    const syncHits: Record<string, LatLngPoint[]> = {};

    routes.forEach((route) => {
      if (route.dashed || route.points.length !== 2) return;
      const from = route.points[0];
      const to = route.points[1];
      const key = makeRouteKey(from, to);

      if (roadGeometries[key]) return;

      const cached = getCachedRoadGeometry(from, to);
      if (cached) {
        syncHits[key] = cached;
      } else if (!pairsToFetch.some((p) => p.key === key)) {
        pairsToFetch.push({ key, from, to });
      }
    });

    if (Object.keys(syncHits).length > 0) {
      setRoadGeometries((prev) => ({ ...prev, ...syncHits }));
    }

    if (pairsToFetch.length === 0) return;

    pairsToFetch.forEach(({ key, from, to }) => {
      fetchRoadGeometry(from, to).then((pts) => {
        if (cancelled || !pts || pts.length < 2) return;
        setRoadGeometries((prev) => {
          if (prev[key]) return prev;
          return { ...prev, [key]: pts };
        });
      });
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routes]);

  // Re-render markers & route polylines
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const placedLabelPts: LatLngPoint[] = [];

    routes.forEach((route) => {
      if (route.points.length < 2) return;
      const lineColor = route.color ?? '#000000';

      let drawnPoints: LatLngPoint[] = route.points;
      if (route.points.length === 2) {
        const [from, to] = route.points;
        if (route.dashed) {
          drawnPoints = buildCurvedSeaPath(from, to);
        } else {
          const key = makeRouteKey(from, to);
          drawnPoints =
            roadGeometries[key] ?? getCachedRoadGeometry(from, to) ?? route.points;
        }
      }

      L.polyline(drawnPoints, {
        color: '#ECD06F',
        weight: route.dashed ? 8 : 9,
        opacity: 0.52,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      L.polyline(drawnPoints, {
        color: lineColor,
        weight: route.dashed ? 3.5 : 4,
        opacity: 0.94,
        dashArray: route.dashed ? '8, 8' : undefined,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      if (route.label) {
        // Place the label ON the actual road/sea path and avoid stacking duplicate overlaps
        const candidateFractions = [0.5, 0.34, 0.66, 0.24, 0.76];
        let bestPt = getPointAlongPolyline(drawnPoints, 0.5);
        for (const frac of candidateFractions) {
          const pt = getPointAlongPolyline(drawnPoints, frac);
          const collides = placedLabelPts.some(
            (existing) =>
              Math.hypot(existing[0] - pt[0], existing[1] - pt[1]) < 0.0085
          );
          if (!collides) {
            bestPt = pt;
            break;
          }
        }
        placedLabelPts.push(bestPt);

        const labelIcon = L.divIcon({
          className: 'bantayan-marker',
          html: `<div style="
            background:rgba(0,0,0,0.86);
            backdrop-filter:blur(12px);
            color:#ECD06F;
            border:1px solid rgba(236,208,111,0.55);
            padding:3px 10px;
            border-radius:9999px;
            font-size:10px;
            font-weight:700;
            white-space:nowrap;
            box-shadow:0 8px 18px rgba(0,0,0,0.3);
            transform:translate(-50%,-50%);
            display:inline-block;
          ">${escapeHtml(route.label)}</div>`,
          iconSize: [0, 0],
        });
        L.marker(bestPt, {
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
        const safeName = escapeHtml(place.name);
        const safeDetail = escapeHtml(
          `${subtitle || place.feeShort}${ratingText}`
        );
        marker.bindTooltip(
          `<div style="font-weight:700;font-size:12px;color:#000000;">${safeName}</div><div style="font-size:11px;color:#4A4A4A;">${safeDetail}</div>`,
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
  }, [markers, activePlaceId, originPlaceId, routes, roadGeometries]);

  // Fit all markers when switching day, resetting view, or becoming visible on mobile
  useEffect(() => {
    const map = mapRef.current;
    if (!map || markers.length === 0) return;
    const size = map.getSize();
    if (size.x === 0 || size.y === 0) return;

    lastFitHandledRef.current = `${fitAllTrigger ?? ''}|${visibleTick}`;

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
  }, [fitAllTrigger, visibleTick]);

  // Smoothly pan/zoom to active pin (skipped on the same render as fitAllTrigger so day switches/Fit Route aren't cancelled)
  useEffect(() => {
    const currentFitSig = `${fitAllTrigger ?? ''}|${visibleTick}`;
    if (lastFitHandledRef.current === currentFitSig) {
      // Clear guard so subsequent manual clicks on a pin fly smoothly as expected
      lastFitHandledRef.current = '';
      return;
    }

    const map = mapRef.current;
    if (!map || !activePlaceId) return;
    const size = map.getSize();
    if (size.x === 0 || size.y === 0) return;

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
  }, [activePlaceId, originPlaceId]);

  return (
    <div className={`relative ${MAP_TILES[mapStyle].cssClass} ${className}`}>
      {/* Keep className static on containerRef so React never overwrites Leaflet's .leaflet-container classes */}
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive Bantayan Island Map"
      />

      {/* Floating Map Layer Switcher + Offline GPS Locate Me */}
      {showStyleSwitcher && (
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="safe-mapctrl-bottom absolute right-3 z-[400] flex items-center gap-1.5 lg:bottom-auto lg:right-4 lg:top-[72px]"
        >
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            title="Show my live GPS location on the map (works offline)"
            aria-label="Locate me via GPS"
            className="glass-dark flex h-8 w-8 items-center justify-center rounded-full text-[#ECD06F] transition hover:bg-[#000000] hover:text-[#FF9398] disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" />
            )}
          </button>

          <div className="glass-dark flex items-center gap-1 rounded-full p-1 text-[10px] font-bold text-white/70">
            <Layers className="ml-1.5 h-3 w-3 text-[#ECD06F]" />
            {(['modern', 'dark', 'satellite'] as MapStyleId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMapStyle(id);
                }}
                className={`rounded-full px-2.5 py-1 transition ${
                  mapStyle === id
                    ? 'pharrell-yellow-pill'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {MAP_TILES[id].label}
              </button>
            ))}
          </div>
        </div>
      )}

      {locationNotice && (
        <div className="glass-dark pointer-events-none absolute bottom-[214px] right-3 z-[410] rounded-full px-3 py-1.5 text-[10.5px] font-medium text-[#FF9398] lg:bottom-auto lg:right-4 lg:top-[114px]">
          {locationNotice}
        </div>
      )}
    </div>
  );
};
