# Manasik — Hajj Companion (PWA)

Offline-first progressive web app for Hajj pilgrims: rites, Miqāt boundaries, smart location guidance, emergency contacts, and FAQs.

**Production:** [https://fareez.dev/manasik/](https://fareez.dev/manasik/)

---

## Table of contents

- [Features](#features)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Run unit tests](#run-unit-tests)
- [Deploy to fareez.dev](#deploy-to-fareezdev-s3--cloudfront)
- [Architecture](#architecture)
- [Content sources](#content-sources)
- [Browser compatibility](#browser-compatibility)

---

## Features

| Area | Description |
|------|-------------|
| **Rites** | 13 Hajj rites with bilingual EN/AR content (Ihram includes Talbiyah, stipulation, prohibitions per Saudi Ministry guide) |
| **Preparing** | Checklists: documents, health, packing, spiritual, finances |
| **Help** | Emergency numbers (911, 937, 920002814, 1966, 997) with tap-to-call |
| **FAQ** | Common questions on Arafah, Hajj types, proxy Hajj, prohibitions, mahram, lunar calendar |
| **Map** | Leaflet + CartoDB Voyager; five Miqāt points; zones for Mina, Arafat, Muzdalifah |
| **Location** | GPS or simulated locations; tap-to-set on map; ritual suggestions by proximity |
| **Qibla** | Live compass bearing to the Kaaba |
| **Offline** | Service worker caches app shell, Leaflet, and map tiles; bulk download (~500 tiles, z11–15) |

---

## Project structure

```
hajj-pwa/
├── index.html              # Main app (ES module)
├── sw.js                   # Service worker (/manasik scope)
├── manifest.webmanifest    # PWA manifest
├── js/
│   ├── core.js             # Pure logic (tested)
│   └── geo-data.js         # Zones & sites (shared with tests)
├── tests/
│   ├── core.test.js        # Geo, recommendation, tiles, formatting
│   └── manifest.test.js    # PWA manifest contract
├── icon-192.png            # App icons
├── icon-512.png
├── icon-maskable.png
├── deploy-s3.sh            # Deploy to s3://fareez.dev/manasik/
├── package.json            # npm test script
└── README.md
```

---

## Requirements

- **Browser:** iOS Safari 14+, Chrome 80+, Firefox 75+, Edge 80+
- **Local dev:** Python 3 (or any static HTTP server)
- **Tests:** Node.js 18+ (`node --test`)
- **Deploy:** AWS CLI configured for bucket `fareez.dev`

Geolocation requires **HTTPS** or **localhost**. Service workers do not work on `file://`.

---

## Run locally

The app is configured for base path **`/manasik/`** (same as production).

```bash
mkdir -p /tmp/fareez-dev/manasik
cp -r . /tmp/fareez-dev/manasik/
cd /tmp/fareez-dev
python3 -m http.server 8000
```

Open **http://localhost:8000/manasik/**

You should see:

1. **Offline Ready** in the header (after the service worker activates)
2. **Offline Cache** footer in the sidebar
3. **Download offline maps** banner to prefetch tiles

---

## Run unit tests

Tests cover pure logic in `js/core.js` (no browser, Leaflet, or DOM required).

```bash
npm test
```

Or without npm:

```bash
node --test tests/
```

Watch mode:

```bash
npm run test:watch
```

### What is tested

| Suite | Coverage |
|-------|----------|
| `tests/core.test.js` | `haversineKm`, `inZone`, `getRecommendation`, `qiblaBearing`, `isValidLatLng`, `lngLatToTile`, `tilesForRegion`, `buildTileUrl`, `formatBytes` |
| `tests/manifest.test.js` | `/manasik/` scope, icons, display mode, theme colors |

---

## Deploy to fareez.dev (S3 + CloudFront)

```bash
chmod +x deploy-s3.sh
./deploy-s3.sh --invalidate E3BVH5HH4S1R5R
```

Uploads to `s3://fareez.dev/manasik/`. Add a link on your main site:

```html
<a href="/manasik/">Manasik — Hajj Companion</a>
```

| Setting | Value |
|---------|--------|
| S3 prefix | `manasik/` |
| Public URL | `https://fareez.dev/manasik/` |
| CloudFront distribution | `E3BVH5HH4S1R5R` |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  index.html (UI, Leaflet, i18n, ritual content)         │
│       │ imports                                         │
│       ▼                                                 │
│  js/core.js + js/geo-data.js                            │
└─────────────────────────────────────────────────────────┘
       │ register
       ▼
┌─────────────────────────────────────────────────────────┐
│  sw.js                                                  │
│  • Shell: /manasik/* (network-first)                    │
│  • Libs: cdnjs Leaflet (cache-first)                    │
│  • Tiles: CartoDB / OSM (cache-first + bulk prefetch)   │
└─────────────────────────────────────────────────────────┘
```

**Recommendation engine** (`getRecommendation`): checks ritual zones → important sites (radius) → within 50 km of Makkah → far (suggests Ihram).

---

## Content sources

Ritual content (especially Ihram) is from **The Ihraam Guide for Pilgrims** (Saudi Ministry of Hajj and Umrah). Emergency numbers are from page 32 of the same guide.

Ritual content should be reviewed by a qualified scholar before any public release.

---

## Browser compatibility

- Service workers and PWA install: modern browsers listed above
- Map tiles: CartoDB public tiles (fine for demo; use a licensed provider for high-traffic production)
- OSM bulk download policy applies if switching tile sources
