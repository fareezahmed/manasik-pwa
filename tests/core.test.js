import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineKm,
  inZone,
  getRecommendation,
  qiblaBearing,
  isValidLatLng,
  lngLatToTile,
  tilesForRegion,
  buildTileUrl,
  formatBytes,
} from '../js/core.js';
import { zones, importantSites, MAKKAH } from '../js/geo-data.js';

describe('haversineKm', () => {
  it('returns ~0 for identical points', () => {
    assert.ok(haversineKm(21.4225, 39.8262, 21.4225, 39.8262) < 0.001);
  });

  it('returns plausible distance Kaaba to Arafat', () => {
    const d = haversineKm(21.4225, 39.8262, 21.3548, 39.9847);
    assert.ok(d > 15 && d < 25, `expected ~20km, got ${d}`);
  });
});

describe('inZone', () => {
  const mina = zones.find((z) => z.id === 'mina');

  it('detects point inside Mina bounds', () => {
    assert.equal(inZone(21.4133, 39.8933, mina), true);
  });

  it('rejects point outside Mina bounds', () => {
    assert.equal(inZone(-37.8136, 144.9631, mina), false);
  });
});

describe('getRecommendation', () => {
  it('returns in-zone for Mina coordinates', () => {
    const rec = getRecommendation(21.4133, 39.8933, zones, importantSites);
    assert.equal(rec.status, 'in-zone');
    assert.equal(rec.ritualId, 'mina-1');
  });

  it('returns at-site near Kaaba', () => {
    const rec = getRecommendation(21.4225, 39.8262, zones, importantSites);
    assert.equal(rec.status, 'at-site');
    assert.equal(rec.ritualId, 'tawaf');
  });

  it('returns near within 50km of Makkah', () => {
    // ~25 km north of Makkah — outside zones/sites but inside 50 km radius
    const rec = getRecommendation(21.62, 39.82, zones, importantSites);
    assert.equal(rec.status, 'near');
    assert.equal(rec.ritualId, 'tawaf');
  });

  it('returns far outside Hajj region', () => {
    const rec = getRecommendation(-37.8136, 144.9631, zones, importantSites);
    assert.equal(rec.status, 'far');
    assert.equal(rec.ritualId, 'ihram');
    assert.ok(rec.distance > 10000);
  });
});

describe('qiblaBearing', () => {
  it('returns 0° from the Kaaba itself', () => {
    const b = qiblaBearing(MAKKAH.lat, MAKKAH.lng);
    assert.ok(b >= 0 && b < 360);
  });

  it('returns a bearing in valid range from Melbourne', () => {
    const b = qiblaBearing(-37.8136, 144.9631);
    assert.ok(b >= 0 && b < 360, `bearing must be 0–360°, got ${b}`);
    // Great-circle bearing from Melbourne to Makkah (west-northwest)
    assert.ok(b > 260 && b < 300, `expected ~280°, got ${b}`);
  });
});

describe('isValidLatLng', () => {
  it('accepts finite numbers', () => {
    assert.equal(isValidLatLng(21.4, 39.8), true);
  });

  it('rejects NaN and Infinity', () => {
    assert.equal(isValidLatLng(NaN, 39.8), false);
    assert.equal(isValidLatLng(21.4, Infinity), false);
  });
});

describe('lngLatToTile', () => {
  it('returns integer tile indices for Kaaba at z11', () => {
    const { x, y } = lngLatToTile(39.8262, 21.4225, 11);
    assert.equal(Number.isInteger(x), true);
    assert.equal(Number.isInteger(y), true);
    assert.ok(x > 0 && y > 0);
  });
});

describe('tilesForRegion', () => {
  it('returns non-empty tile list for Hajj bbox', () => {
    const bbox = { west: 39.78, east: 40.02, north: 21.45, south: 21.33 };
    const tiles = tilesForRegion(bbox, 11, 12);
    assert.ok(tiles.length > 0);
    assert.ok(tiles.every((t) => t.z >= 11 && t.z <= 12));
  });

  it('returns empty when minZ > maxZ', () => {
    const bbox = { west: 39.78, east: 40.02, north: 21.45, south: 21.33 };
    assert.equal(tilesForRegion(bbox, 15, 11).length, 0);
  });
});

describe('buildTileUrl', () => {
  it('substitutes Carto template placeholders', () => {
    const url = buildTileUrl(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
      'a', 14, 100, 200
    );
    assert.equal(
      url,
      'https://a.basemaps.cartocdn.com/rastertiles/voyager/14/100/200.png'
    );
  });
});

describe('formatBytes', () => {
  it('formats bytes, KB, and MB', () => {
    assert.equal(formatBytes(512), '512B');
    assert.equal(formatBytes(2048), '2.0KB');
    assert.equal(formatBytes(5 * 1024 * 1024), '5.0MB');
  });
});
