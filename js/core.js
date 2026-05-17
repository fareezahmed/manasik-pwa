/**
 * Pure logic for Manasik — safe to unit test in Node without DOM/Leaflet.
 */
import { MAKKAH } from './geo-data.js';

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function inZone(lat, lng, zone) {
  const b = zone.bounds;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

export function getRecommendation(lat, lng, zones, importantSites, makkah = MAKKAH) {
  for (const z of zones) {
    if (inZone(lat, lng, z)) {
      return { status: 'in-zone', zone: z, ritualId: z.primary };
    }
  }
  for (const s of importantSites) {
    const d = haversineKm(lat, lng, s.lat, s.lng);
    if (d <= s.radius) {
      return { status: 'at-site', site: s, distance: d, ritualId: s.primary };
    }
  }
  const dMakkah = haversineKm(lat, lng, makkah.lat, makkah.lng);
  if (dMakkah < 50) {
    return { status: 'near', distance: dMakkah, ritualId: 'tawaf' };
  }
  return { status: 'far', distance: dMakkah, ritualId: 'ihram' };
}

export function qiblaBearing(lat, lng, kaaba = MAKKAH) {
  const kLat = kaaba.lat * Math.PI / 180;
  const kLng = kaaba.lng * Math.PI / 180;
  const uLat = lat * Math.PI / 180;
  const uLng = lng * Math.PI / 180;
  const dLng = kLng - uLng;
  const y = Math.sin(dLng) * Math.cos(kLat);
  const x = Math.cos(uLat) * Math.sin(kLat) -
    Math.sin(uLat) * Math.cos(kLat) * Math.cos(dLng);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

export function isValidLatLng(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng);
}

export function lngLatToTile(lng, lat, z) {
  const n = 2 ** z;
  const x = Math.floor((lng + 180) / 360 * n);
  const y = Math.floor(
    (1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * n
  );
  return { x, y };
}

export function tilesForRegion(bbox, minZ, maxZ) {
  const tiles = [];
  for (let z = minZ; z <= maxZ; z++) {
    const tl = lngLatToTile(bbox.west, bbox.north, z);
    const br = lngLatToTile(bbox.east, bbox.south, z);
    for (let x = tl.x; x <= br.x; x++) {
      for (let y = tl.y; y <= br.y; y++) {
        tiles.push({ z, x, y });
      }
    }
  }
  return tiles;
}

export function buildTileUrl(template, sub, z, x, y) {
  return template
    .replace('{s}', sub)
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}
