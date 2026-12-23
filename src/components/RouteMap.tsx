import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { RoutePoint } from '../lib/types';
import { TILE_ATTRIBUTION, TILE_CACHE, TILE_URL } from '../lib/tiles';

/** Tiles: primeiro do cache de mapas offline, depois da rede. */
const CachedTileLayer = L.TileLayer.extend({
  createTile(this: L.TileLayer, coords: L.Coords, done: L.DoneCallback) {
    const img = document.createElement('img');
    img.alt = '';
    img.setAttribute('role', 'presentation');
    img.crossOrigin = 'anonymous';
    img.onload = () => done(undefined, img);
    img.onerror = () => done(new Error('tile'), img);
    const url = this.getTileUrl(coords);
    const fromNet = () => (img.src = url);
    if (!('caches' in window)) fromNet();
    else
      caches
        .open(TILE_CACHE)
        .then((c) => c.match(url))
        .then((res) => (res ? res.blob().then((b) => (img.src = URL.createObjectURL(b))) : fromNet()))
        .catch(fromNet);
    return img;
  },
});

/**
 * Mapa com o trajeto real. Os tiles vêm do cache offline (service worker) quando disponíveis;
 * sem tiles, o trajeto continua visível sobre o fundo neutro.
 */
export function RouteMap({
  points, current, follow = false, className, interactive = true,
}: {
  points: RoutePoint[];
  current?: { lat: number; lng: number; acc: number } | null;
  follow?: boolean;
  className?: string;
  interactive?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef<L.LayerGroup | null>(null);
  const userMoved = useRef(false);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      zoomControl: interactive,
      attributionControl: true,
      dragging: interactive,
      scrollWheelZoom: interactive,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: false,
      keyboard: false,
    }).setView([-15.78, -47.93], 3);
    const tiles = new (CachedTileLayer as unknown as typeof L.TileLayer)(TILE_URL, { maxZoom: 19, maxNativeZoom: 19, attribution: TILE_ATTRIBUTION });
    tiles.on('tileunload', (e: L.TileEvent) => {
      const src = (e.tile as HTMLImageElement).src;
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
    });
    tiles.addTo(m);
    m.attributionControl.setPrefix(false);
    layers.current = L.layerGroup().addTo(m);
    m.on('dragstart', () => (userMoved.current = true));
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, [interactive]);

  useEffect(() => {
    const m = map.current, g = layers.current;
    if (!m || !g) return;
    g.clearLayers();
    // um traço por segmento (pausas não são ligadas)
    const segs = new Map<number, [number, number][]>();
    for (const p of points) {
      if (!segs.has(p.seg)) segs.set(p.seg, []);
      segs.get(p.seg)!.push([p.lat, p.lng]);
    }
    for (const latlngs of segs.values()) {
      L.polyline(latlngs, { color: '#151917', weight: 8, opacity: 0.6 }).addTo(g);
      L.polyline(latlngs, { color: '#70B58A', weight: 4.5, opacity: 1, lineJoin: 'round' }).addTo(g);
    }
    if (points.length) {
      const s = points[0];
      L.circleMarker([s.lat, s.lng], { radius: 6, color: '#151917', weight: 2, fillColor: '#FFFFFF', fillOpacity: 1 }).addTo(g);
      if (!current) {
        const e = points[points.length - 1];
        L.circleMarker([e.lat, e.lng], { radius: 6, color: '#151917', weight: 2, fillColor: '#70B58A', fillOpacity: 1 }).addTo(g);
      }
    }
    if (current) {
      L.circle([current.lat, current.lng], { radius: current.acc, color: '#70B58A', weight: 1, opacity: 0.4, fillOpacity: 0.08 }).addTo(g);
      L.circleMarker([current.lat, current.lng], { radius: 7, color: '#FFFFFF', weight: 2.5, fillColor: '#70B58A', fillOpacity: 1 }).addTo(g);
    }
    if (follow && current && !userMoved.current) {
      m.setView([current.lat, current.lng], Math.max(m.getZoom(), 16), { animate: false });
    } else if (!follow && points.length > 1) {
      m.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [24, 24], maxZoom: 17 });
    } else if (points.length === 1 || (current && m.getZoom() < 10)) {
      const c = current ?? points[0];
      m.setView([c.lat, c.lng], 16);
    }
  }, [points, current, follow]);

  return <div ref={el} className={className} />;
}
