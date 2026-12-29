# Copano Bite Forecast

Installable web app (PWA) with a 7-day fishing forecast for Copano, Aransas and Redfish Bays and Port Aransas, TX.

- **Live data, fetched on the phone each time it opens:** NOAA CO-OPS tides and water temperature (Rockport 8774770, Port Aransas 8775237, Copano Bay 8774513) and the NWS forecast for 28.10,-97.05.
- **Depth:** `depth.png` is a 25 m bottom grid from NOAA BlueTopo and NCEI CUDEM. The map adds the live gauge level to it, so depths follow wind and tide. Rebuild it with `tools/build_depth.py`. Not for navigation.
- **Catch log:** photos and GPS pins stay in the phone's own storage (IndexedDB). Nothing is uploaded.
- **GPS trips:** the map shows your live position and can record a trip: route, distance, and each place you stayed 10 minutes or more. Trips stay on the phone, and can be shared one at a time as GPX. Phones pause GPS for web apps when the screen locks or the app is in the background, so recording holds the screen on. Those breaks are drawn as dashed lines.
- **House pin:** open the site with `#home=LAT,LON` to preset it. Never commit the location, since this repo is public.
- **Alerts:** NWS bay advisories, incoming fronts and hot bite windows. Background checks need the installed app on Android Chrome.
- **Offline:** the app shell is cached by `sw.js`, and the last data pull is saved on the device.
- **Scoring:** each spot has a late-season rating per species, adjusted for wind exposure, post-front cold water, front timing for flounder, and cloud cover. See `score()` in `app.js`.

## Files
- `chart/`: saved NOAA ENC chart tiles for the bays (zoom 10-16), because NOAA's live chart server is too slow and uneven. Rebuild them with `python3 tools/build_chart.py` to pick up new chart editions. Outside the area, the map asks NOAA live.
- `index.html`: layout, styles, and the map (shorelines from OpenStreetMap)
- `app.js`: spots, species, bait, scoring and rendering
- `live.js`: data loader and day-by-day conditions
- `depth.js`: water level, depth layer and readings
- `catches.js`, `db.js`: catch log and on-device storage
- `tracks.js`: live position, trip recording, trip list and GPX
- `alerts.js`, `alerts-ui.js`: alert rules (shared with `sw.js`) and the alerts card
- `sw.js`, `manifest.json`, `icon-*.png`: install and offline support

## Install on Android
Open the site in Chrome, tap the menu, then **Install app** (or **Add to Home screen**).

Map data © OpenStreetMap contributors. Chart data from NOAA ENC, not for navigation. Tide and weather data from NOAA and the National Weather Service.
