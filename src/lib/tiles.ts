/**
 * Mapas offline: baixa tiles do OpenStreetMap de uma área pequena e guarda na Cache Storage.
 * Respeita a política de uso do OSM: área limitada, zoom máximo 16, downloads sequenciais
 * com no máximo 2 conexões, atribuição exibida no mapa. Uso pessoal e moderado.
 */
export const TILE_CACHE = 'qf-tiles';
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
export const MAX_TILES = 1500;

export const tileUrl = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

export function lngToTileX(lng: number, z: number) {
  return Math.floor(((lng + 180) / 360) * 2 ** z);
}
export function latToTileY(lat: number, z: number) {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
}

/** Lista de tiles para um raio (km) em torno de um ponto, nos zooms informados. */
export function tilesForArea(lat: number, lng: number, radiusKm: number, zooms: number[]) {
  const dLat = radiusKm / 111.32;
  const dLng = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  const out: { z: number; x: number; y: number }[] = [];
  for (const z of zooms) {
    const x0 = lngToTileX(lng - dLng, z), x1 = lngToTileX(lng + dLng, z);
    const y0 = latToTileY(lat + dLat, z), y1 = latToTileY(lat - dLat, z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push({ z, x, y });
  }
  return out;
}

export async function cachedTileCount(): Promise<number> {
  if (!('caches' in window)) return 0;
  const c = await caches.open(TILE_CACHE);
  return (await c.keys()).length;
}

export async function clearTiles() {
  if ('caches' in window) await caches.delete(TILE_CACHE);
}

export interface DownloadProgress { done: number; total: number; failed: number; skipped: number }

export async function downloadTiles(
  tiles: { z: number; x: number; y: number }[],
  onProgress: (p: DownloadProgress) => void,
  signal: AbortSignal
): Promise<DownloadProgress> {
  if (!('caches' in window)) throw new Error('Este navegador não suporta armazenamento de mapas.');
  if (tiles.length > MAX_TILES) throw new Error(`Área grande demais (${tiles.length} tiles). Limite: ${MAX_TILES}.`);
  const cache = await caches.open(TILE_CACHE);
  const p: DownloadProgress = { done: 0, total: tiles.length, failed: 0, skipped: 0 };
  let i = 0;
  const worker = async () => {
    while (i < tiles.length && !signal.aborted) {
      const t = tiles[i++];
      const url = tileUrl(t.z, t.x, t.y);
      try {
        if (await cache.match(url)) p.skipped++;
        else {
          const res = await fetch(url, { mode: 'cors', signal });
          if (res.ok) await cache.put(url, res);
          else p.failed++;
        }
      } catch {
        if (signal.aborted) break;
        p.failed++;
      }
      p.done++;
      onProgress({ ...p });
    }
  };
  await Promise.all([worker(), worker()]);
  return p;
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (!navigator.storage?.estimate) return null;
  const e = await navigator.storage.estimate();
  return { usage: e.usage ?? 0, quota: e.quota ?? 0 };
}

export const mb = (bytes: number) => `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
