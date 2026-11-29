# BIT Patna Campus Map

An interactive map and walking navigator for the BIT Patna campus and the Main Academic Building (ground and 1st floor). Built with React, TypeScript, Tailwind CSS and lucide-react.

## Features

- **Campus map and floor plans** with search (accent-insensitive, any word order) and filters for library, food, washrooms, faculty and lecture halls
- **Walking directions** along real corridors and walkways (shortest path), with distance, walking time and turn-by-turn steps
- **Live GPS** on the campus map, with an accuracy ring; tells you how far you are when you're off campus
- **Pan, pinch and zoom** on touch screens, wheel zoom towards the cursor, double-tap to zoom
- **Shareable links** for every place, e.g. `#/floor/main-G/lh-03`; the browser Back button moves between floors
- **Open now / Closed** status from each place's hours (Indian time)
- **Keyboard shortcuts**: `/` search, `Enter` open top result, `Esc` close, `+` / `-` zoom, `0` fit, arrow keys pan
- Works on phones (bottom sheet for details and directions), tablets and desktops

## Run it locally

Requires Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-checks, then builds to dist/
npm run preview    # serves the production build
```

## Editing the map

Everything lives in `src/App.tsx`:

| What | Where |
| --- | --- |
| Buildings and rooms (name, hours, position, size, colour) | `CAMPUS_ITEMS`, `GROUND_FLOOR_ITEMS`, `FIRST_FLOOR_ITEMS` |
| Walkways and corridors used for directions | `CORRIDORS` |
| GPS calibration (campus centre and map scale) | `BIT_PATNA_GEO_BOUNDS` |
| Filter pills | `CATEGORIES` |

Positions are in map units on a 1200 × 1000 canvas. When you add or move a room, make sure it sits next to a corridor in `CORRIDORS` (or give it `doors`) so directions can reach it.

## Deploying

The build uses relative paths (`base: './'` in `vite.config.ts`), so `dist/` can be served from a domain root (Vercel, Netlify) or a GitHub Pages sub-folder as is.

GPS only works over HTTPS (or on `localhost`). To test it away from campus, set a location near 25.5956° N, 85.0864° E in Chrome DevTools → More tools → Sensors.

## Notes

- Distances are approximate. Campus distances use the GPS calibration (about 0.38 m per map unit); floor plans use about 0.28 m per unit.
- The crest and campus photos load from Wikimedia; if they fail, the app shows a built-in fallback.
