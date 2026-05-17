/** Shared geo constants for Manasik (browser + tests). */
export const MAKKAH = { lat: 21.4225, lng: 39.8262 };

export const zones = [
  { id: 'mina', name: { en: 'Mina', ar: 'منى' },
    bounds: { south: 21.405, north: 21.425, west: 39.870, east: 39.917 },
    primary: 'mina-1', all: ['mina-1', 'rami-aqaba', 'qurbani', 'halq', 'tashreeq'] },
  { id: 'arafat', name: { en: 'Arafat', ar: 'عرفات' },
    bounds: { south: 21.336, north: 21.376, west: 39.965, east: 40.012 },
    primary: 'arafat', all: ['arafat'] },
  { id: 'muzdalifah', name: { en: 'Muzdalifah', ar: 'مزدلفة' },
    bounds: { south: 21.376, north: 21.396, west: 39.910, east: 39.945 },
    primary: 'muzdalifah', all: ['muzdalifah'] },
];

export const importantSites = [
  { name: { en: 'Masjid al-Haram', ar: 'المسجد الحرام' },
    lat: 21.4225, lng: 39.8262, radius: 0.6,
    primary: 'tawaf', all: ['tawaf', 'tawaf-ifada', 'wada', 'sai'] },
  { name: { en: 'Jamarat', ar: 'الجمرات' },
    lat: 21.4232, lng: 39.8723, radius: 0.4,
    primary: 'rami-aqaba', all: ['rami-aqaba', 'tashreeq'] },
];
