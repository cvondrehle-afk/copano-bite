# Copano Bite Forecast

Installable web app (PWA) with a 7-day fishing forecast for Copano, Aransas and Redfish Bays and Port Aransas, TX.

- **Live data, fetched on the phone each time it opens:** NOAA CO-OPS tides and water temperature (Rockport 8774770, Port Aransas 8775237, Copano Bay 8774513) and the NWS forecast for 28.10,-97.05.
- **Offline:** the app shell is cached by `sw.js`, and the last data pull is saved on the device.
- **Scoring:** each spot has a late-season rating per species, adjusted for wind exposure, post-front cold water, front timing for flounder, and cloud cover. See `score()` in `app.js`.

## Files
- `index.html`: layout, styles, and the map (shorelines from OpenStreetMap)
- `app.js`: spots, species, bait, scoring and rendering
- `live.js`: data loader and day-by-day conditions
- `chart/`: saved NOAA ENC chart tiles for the bays (zoom 10-16), because NOAA's live chart server is too slow and uneven. Rebuild them with `python3 tools/build_chart.py` to pick up new chart editions. Outside the area, the map asks NOAA live.
- `sw.js`, `manifest.json`, `icon-*.png`: install and offline support

## Install on Android
Open the site in Chrome, tap the menu, then **Install app** (or **Add to Home screen**).

Map data © OpenStreetMap contributors. Chart data from NOAA ENC, not for navigation. Tide and weather data from NOAA and the National Weather Service.
