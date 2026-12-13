# TrAvel_Journal
A travel Journal that logs your trips with photos, notes and a map of places visited.
# Dear Travels — scrapbook edition with CARTO Voyager

## Run it
1. Request a free CARTO Basemaps API key at https://carto.com/basemaps/apikey/ . CARTO emails the key to you.
2. Paste the key into the **CARTO API KEY** field above the map and choose **Save map key**.
3. Press **Refresh map** if necessary. The map uses CARTO Voyager raster tiles.

## CARTO key and usage
- CARTO currently requires an API key for its basemaps outside the CARTO platform. Without it, tiles show an “API KEY REQUIRED” watermark.
- CARTO advertises up to 5 million requests per month free for non-commercial use and up to 1 million for commercial use. Check CARTO's current terms for your use case.
- The key is stored in localStorage in this browser only. It is not included in the project files or ZIP.
- Because a browser-side map key is visible to users of the app, restrict it to your deployed website's allowed referrer once the app is hosted. For local development, follow CARTO's current guidance for localhost / local-file testing; you may need an unrestricted development key and should not reuse it as a production key.
- Keep the map attribution visible: © OpenStreetMap contributors, © CARTO.

## Features
- Responsive desktop, tablet and mobile layout
- Five African sample destinations
- Individual scrapbook pages with cover photo, handwritten-style notes, dates and photo gallery
- Add, edit and delete personal travel entries
- Leaflet map with CARTO Voyager basemap, destination markers, popup links, refresh and automatic zoom
- Browser-local IndexedDB storage for journal entries and uploaded photos

## Map notes
The map requires an internet connection to load Leaflet and CARTO tiles. New memories appear on the map when both latitude and longitude are supplied. The basemap is refreshed by CARTO; this is not an offline map or a live GPS tracker.

## Storage and privacy
Memories and uploaded photos are stored in IndexedDB in the current browser profile. The CARTO key is stored in localStorage in the same browser. They do not automatically sync to other devices. Clearing browser site data can remove the journal and key.

