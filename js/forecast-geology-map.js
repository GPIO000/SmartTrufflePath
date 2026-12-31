/**
 * SmartTrufflePath - Modulo Mappa Geologica ISPRA 1:100.000 (Offline-First)
 * File: js/forecast-geology-map.js
 */

(function () {
  'use strict';

  const GEOLOGY_CACHE_NAME = 'smarttruffle-map-offline';
  const CACHED_REGIONS_STORAGE_KEY = 'smarttruffle_geology_cached_regions';
  const ISPRA_WMS_URL = 'https://sinacloud.isprambiente.it/arcgisgeo/services/geo/SGI_ISPRA_geologia100K/MapServer/WMSServer';
  const ISPRA_LAYERS = '0';

  // Bounding Box geografici [minLat, minLng, maxLat, maxLng] per le regioni italiane
  const ITALIAN_REGIONS_BBOX = {
    abruzzo: [41.68, 13.01, 42.90, 14.79],
    basilicata: [39.89, 15.33, 41.14, 16.87],
    calabria: [37.91, 15.62, 40.14, 17.21],
    campania: [39.99, 13.76, 41.51, 15.81],
    emilia_romagna: [43.73, 9.19, 45.14, 12.76],
    friuli_venezia_giulia: [45.58, 12.31, 46.65, 13.92],
    lazio: [41.19, 11.44, 42.84, 14.03],
    liguria: [43.77, 7.49, 44.68, 10.07],
    lombardia: [44.68, 8.49, 46.64, 11.43],
    marche: [42.68, 12.18, 43.98, 13.92],
    molise: [41.36, 13.94, 42.07, 15.16],
    piemonte: [44.06, 6.62, 46.47, 9.22],
    puglia: [39.79, 14.93, 42.23, 18.53],
    sardegna: [38.86, 8.13, 41.32, 9.84],
    sicilia: [36.64, 12.42, 38.82, 15.66],
    toscana: [42.23, 9.68, 44.48, 12.38],
    trentino_alto_adige: [45.67, 10.38, 47.09, 12.48],
    umbria: [42.36, 11.89, 43.62, 13.27],
    valle_daosta: [45.46, 6.80, 45.99, 7.95],
    veneto: [44.79, 10.62, 46.68, 13.10]
  };

  let mapInstance = null;
  let ispLayerInstance = null;
  let targetMarker = null;
  let parchiLayer = null;
  let confiniLayer = null;
  let isParchiVisible = false;
  let isConfiniVisible = false;
  let currentOpacity = 0.75;
  let isDownloadingRegions = false;

  /**
   * Normalizza gli ID regione per gestire varianti di scrittura (es. "Valle d'Aosta" -> "valle_daosta")
   */
  function normalizeRegionId(rawId) {
    if (!rawId) return '';
    return String(rawId)
      .toLowerCase()
      .trim()
      .replace(/['’]/g, '')
      .replace(/[\s-]+/g, '_');
  }

  /**
   * Recupera l'elenco delle regioni già salvate in localStorage
   */
  function getSavedCachedRegions() {
    try {
      const raw = localStorage.getItem(CACHED_REGIONS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // Errore di parsing localStorage: ritorna array vuoto
      return [];
    }
  }

  /**
   * Aggiorna l'elenco delle regioni scaricate in localStorage
   */
  function addSavedCachedRegion(regionId) {
    const current = getSavedCachedRegions();
    if (!current.includes(regionId)) {
      current.push(regionId);
      try {
        localStorage.setItem(CACHED_REGIONS_STORAGE_KEY, JSON.stringify(current));
      } catch {
        // Ignora errori di quota storage piena
      }
    }
  }

  /**
   * Conversione coordinate WGS84 -> Web Mercator EPSG:3857
   */
  function latLngToMercator(lat, lng) {
    const x = (lng * 20037508.34) / 180;
    let y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / (Math.PI / 180);
    y = (y * 20037508.34) / 180;
    return { x, y };
  }

  /**
   * Calcola indici tile XYZ per un dato zoom
   */
  function latLngToTile(lat, lng, zoom) {
    const n = Math.pow(2, zoom);
    const x = Math.floor(((lng + 180) / 360) * n);
    const latRad = (lat * Math.PI) / 180;
    const y = Math.floor(
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
    );
    return { x, y };
  }

  /**
   * Calcola il bounding box EPSG:3857 per una specifica tile XYZ
   */
  function tileToMercatorBbox(x, y, z) {
    const n = Math.pow(2, z);
    const minLng = (x / n) * 360 - 180;
    const maxLng = ((x + 1) / n) * 360 - 180;

    const n1 = Math.PI - (2 * Math.PI * y) / n;
    const maxLat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n1) - Math.exp(-n1)));

    const n2 = Math.PI - (2 * Math.PI * (y + 1)) / n;
    const minLat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n2) - Math.exp(-n2)));

    const minM = latLngToMercator(minLat, minLng);
    const maxM = latLngToMercator(maxLat, maxLng);
    return `${minM.x},${minM.y},${maxM.x},${maxM.y}`;
  }

  /**
   * Costruisce l'URL WMS ISPRA identico a quello richiesto dal TileLayer
   */
  function buildIspraWmsUrl(bbox3857) {
    const params = new URLSearchParams({
      service: 'WMS',
      request: 'GetMap',
      layers: ISPRA_LAYERS,
      styles: '',
      format: 'image/png',
      transparent: 'true',
      version: '1.1.1',
      width: '256',
      height: '256',
      srs: 'EPSG:3857',
      bbox: bbox3857
    });
    return `${ISPRA_WMS_URL}?${params.toString()}`;
  }

  /**
   * Mostra o aggiorna il banner di avanzamento download offline
   */
  function updateSyncBanner(text, isError) {
    let banner = document.getElementById('st-geology-offline-sync-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'st-geology-offline-sync-banner';
      banner.style.cssText = [
        'position: fixed',
        'bottom: 16px',
        'left: 50%',
        'transform: translateX(-50%)',
        'z-index: 99999',
        'background: #1e293b',
        'color: #f8fafc',
        'padding: 12px 20px',
        'border-radius: 10px',
        'box-shadow: 0 10px 25px rgba(0,0,0,0.4)',
        'font-family: system-ui, -apple-system, sans-serif',
        'font-size: 14px',
        'font-weight: 500',
        'border: 1px solid #334155',
        'max-width: 90vw',
        'text-align: center'
      ].join(';');
      document.body.appendChild(banner);
    }
    banner.style.borderColor = isError ? '#ef4444' : '#10b981';
    banner.textContent = text;
    banner.style.display = 'block';
  }

  function hideSyncBanner(delayMs) {
    setTimeout(() => {
      const banner = document.getElementById('st-geology-offline-sync-banner');
      if (banner) {
        banner.style.display = 'none';
      }
    }, delayMs || 3500);
  }

  /**
   * Genera la lista di URL WMS ISPRA per una regione nei livelli di zoom 10-12
   */
  function generateRegionTileUrls(regionId) {
    const bbox = ITALIAN_REGIONS_BBOX[regionId];
    if (!bbox) return [];

    const [minLat, minLng, maxLat, maxLng] = bbox;
    const urls = [];

    for (let z = 10; z <= 12; z += 1) {
      const topLeft = latLngToTile(maxLat, minLng, z);
      const bottomRight = latLngToTile(minLat, maxLng, z);

      for (let x = topLeft.x; x <= bottomRight.x; x += 1) {
        for (let y = topLeft.y; y <= bottomRight.y; y += 1) {
          const bbox3857 = tileToMercatorBbox(x, y, z);
          urls.push(buildIspraWmsUrl(bbox3857));
        }
      }
    }
    return urls;
  }

  /**
   * Scarica in sequenza le tessere WMS ISPRA nella cache 'smarttruffle-map-offline'
   */
  async function downloadRegionsGeologiaOffline(regionIds) {
    if (isDownloadingRegions) return;
    if (!('caches' in window)) {
      updateSyncBanner('Cache API non supportata su questo browser.', true);
      hideSyncBanner(4000);
      return;
    }

    const validRegions = regionIds
      .map(normalizeRegionId)
      .filter((id) => Boolean(ITALIAN_REGIONS_BBOX[id]));

    if (validRegions.length === 0) {
      updateSyncBanner('Seleziona almeno una regione valida prima di scaricare.', true);
      hideSyncBanner(3000);
      return;
    }

    isDownloadingRegions = true;

    try {
      const cache = await caches.open(GEOLOGY_CACHE_NAME);

      for (let rIdx = 0; rIdx < validRegions.length; rIdx += 1) {
        const regId = validRegions[rIdx];
        const regLabel = regId.replace(/_/g, ' ').toUpperCase();
        const urls = generateRegionTileUrls(regId);
        let downloadedCount = 0;

        for (let i = 0; i < urls.length; i += 1) {
          const tileUrl = urls[i];
          const existing = await cache.match(tileUrl);

          if (!existing) {
            try {
              const response = await fetch(tileUrl, { mode: 'cors' });
              if (response && response.ok) {
                await cache.put(tileUrl, response.clone());
              }
            } catch {
              // Ignora singola tessera fallita e continua con la sequenza
            }
          }

          downloadedCount += 1;
          if (downloadedCount % 5 === 0 || downloadedCount === urls.length) {
            const pct = Math.round((downloadedCount / urls.length) * 100);
            updateSyncBanner(
              `Geologia ISPRA [${rIdx + 1}/${validRegions.length}] ${regLabel}: ${pct}% (${downloadedCount}/${urls.length} tessere)`,
              false
            );
          }
        }

        addSavedCachedRegion(regId);
      }

      updateSyncBanner(
        `Download completato per ${validRegions.length} region${validRegions.length === 1 ? 'e' : 'i'}. Dati pronti offline.`,
        false
      );
    } catch {
      // Errore generale durante il salvataggio delle mappe offline
      updateSyncBanner('Errore durante il salvataggio delle mappe geologiche offline.', true);
    } finally {
      isDownloadingRegions = false;
      hideSyncBanner(4000);
    }
  }

  /**
   * Legge le regioni selezionate dalle checkbox o dal fallback in localStorage
   */
  function getSelectedRegionsForDownload() {
    const checkboxes = document.querySelectorAll('.offline-region-cb:checked');
    const selected = [];

    checkboxes.forEach((cb) => {
      const val = cb.dataset.regionId || cb.value;
      if (val) {
        selected.push(val);
      }
    });

    if (selected.length > 0) {
      return selected;
    }

    // Fallback da localStorage
    try {
      const fallbackRaw = localStorage.getItem('offline_regioni_preferite');
      if (!fallbackRaw) return [];
      const parsed = JSON.parse(fallbackRaw);
      if (Array.isArray(parsed)) return parsed;
      if (typeof parsed === 'string') return parsed.split(',').map((s) => s.trim());
    } catch {
      // Fallback stringa separata da virgola se JSON.parse fallisce
      const rawStr = localStorage.getItem('offline_regioni_preferite') || '';
      return rawStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    return [];
  }

  /**
   * Intercettazione globale click per il modulo Mappa Offline e pulsanti apertura mappa
   */
  function bindOfflineDownloadInterceptor() {
    document.addEventListener(
      'click',
      (event) => {
        const btn = event.target.closest('button, [data-action]');
        if (!btn) return;

        const action = btn.dataset.action || '';
        const btnText = (btn.textContent || '').trim().toLowerCase();

        // Apertura mappa geologica se cliccato il pulsante iniettato o nativo
        if (
          btn.id === 'st-open-geology-map-btn' ||
          action === 'apriMappaGeologica' ||
          action === 'openGeologyMap'
        ) {
          event.preventDefault();
          openGeologyMapModal();
          return;
        }

        const isActionMatch = action === 'scaricaRegioniOffline';
        const isTextMatch = btnText.includes('scarica regioni selezionate');

        if (!isActionMatch && !isTextMatch) return;

        const activeMod = window.activeModule || (window.appState && window.appState.activeModule);
        if (activeMod && activeMod !== 'mappa_offline' && !isActionMatch) {
          return;
        }

        const regionsToDownload = getSelectedRegionsForDownload();
        if (regionsToDownload.length > 0) {
          downloadRegionsGeologiaOffline(regionsToDownload);
        }
      },
      true
    );
  }

  /**
   * Risolve le coordinate target in base a POI selezionato o GPS reale
   */
  function resolveTargetCoords() {
    const defaultCoords = { lat: 41.0732, lng: 14.3328, source: 'default', label: 'Area Ricerca' };

    const selector =
      document.querySelector('[data-poi-select], #forecast-poi-select, #geology-poi-select') ||
      document.querySelector('select[name="target_poi"]');

    const selectedValue =
      (selector && selector.value) ||
      window.selectedForecastTarget ||
      localStorage.getItem('selected_target_poi') ||
      'current_gps';

    // 1. Tartufaia specifica (poi_X)
    if (String(selectedValue).startsWith('poi_')) {
      try {
        const rawPoiList = localStorage.getItem('poi_list');
        const poiList = rawPoiList ? JSON.parse(rawPoiList) : [];
        const targetId = String(selectedValue).replace('poi_', '');

        const found = poiList.find(
          (item, index) =>
            String(item.id) === targetId ||
            String(item.id) === String(selectedValue) ||
            String(index) === targetId
        );

        if (found && Number.isFinite(Number(found.lat)) && Number.isFinite(Number(found.lng))) {
          return {
            lat: Number(found.lat),
            lng: Number(found.lng),
            source: 'poi',
            label: found.name || found.nome || `Tartufaia #${targetId}`
          };
        }
      } catch {
        // Fallback se poi_list non è leggibile
      }
    }

    // 2. Posizione GPS salvata (current_gps)
    try {
      const rawGps = localStorage.getItem('gps_last_known_position');
      if (rawGps) {
        const parsedGps = JSON.parse(rawGps);
        if (
          parsedGps &&
          Number.isFinite(Number(parsedGps.lat)) &&
          Number.isFinite(Number(parsedGps.lng))
        ) {
          return {
            lat: Number(parsedGps.lat),
            lng: Number(parsedGps.lng),
            source: 'current_gps',
            label: 'Posizione GPS'
          };
        }
      }
    } catch {
      // Fallback alle coordinate di default
    }

    return defaultCoords;
  }

  /**
   * Aggiorna posizione mappa e marker con la posizione GPS live dal dispositivo
   */
  function syncLiveGpsPosition() {
    if (!('geolocation' in navigator)) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        try {
          localStorage.setItem(
            'gps_last_known_position',
            JSON.stringify({ lat, lng, timestamp: Date.now() })
          );
        } catch {
          // Ignora errore salvataggio GPS
        }

        if (mapInstance) {
          mapInstance.setView([lat, lng], mapInstance.getZoom());
        }
        if (targetMarker) {
          targetMarker.setLatLng([lat, lng]);
          targetMarker.setPopupContent('Posizione GPS Live');
        }
      },
      () => {
        // Permesso negato o timeout GPS: mantiene l'ultima posizione nota
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 15000
      }
    );
  }

  /**
   * Crea un TileLayer Leaflet che legge prioritariamente dalla cache 'smarttruffle-map-offline'
   */
  function createCachedIspraLayer(opacity) {
    const L = window.L;

    const CachedIspraWmsLayer = L.TileLayer.extend({
      createTile: function (coords, done) {
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');
        tile.crossOrigin = 'anonymous';

        const bbox3857 = tileToMercatorBbox(coords.x, coords.y, coords.z);
        const tileUrl = buildIspraWmsUrl(bbox3857);

        const loadFromNetwork = () => {
          tile.onload = () => done(null, tile);
          tile.onerror = (err) => done(err, tile);
          tile.src = tileUrl;
        };

        if (!('caches' in window)) {
          loadFromNetwork();
          return tile;
        }

        caches
          .open(GEOLOGY_CACHE_NAME)
          .then((cache) => cache.match(tileUrl))
          .then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse.blob().then((blob) => {
                const objectUrl = URL.createObjectURL(blob);
                tile.onload = () => {
                  URL.revokeObjectURL(objectUrl);
                  done(null, tile);
                };
                tile.onerror = (err) => {
                  URL.revokeObjectURL(objectUrl);
                  done(err, tile);
                };
                tile.src = objectUrl;
              });
            }
            loadFromNetwork();
            return null;
          })
          .catch(() => {
            // Fallback su rete se l'accesso alla Cache API fallisce
            loadFromNetwork();
          });

        return tile;
      }
    });

    return new CachedIspraWmsLayer('', {
      opacity: typeof opacity === 'number' ? opacity : currentOpacity,
      tileSize: 256,
      updateWhenIdle: false,
      updateWhenZooming: false,
      keepBuffer: 4,
      maxZoom: 16,
      minZoom: 6
    });
  }

  /**
   * Cerca dati GeoJSON solo localmente (window.*, caches locale, cartella ./data/)
   */
  async function loadLocalGeoJson(windowKeys, localPaths) {
    // 1. Ricerca in memoria su window.*
    for (let i = 0; i < windowKeys.length; i += 1) {
      const key = windowKeys[i];
      if (window[key] && typeof window[key] === 'object') {
        return window[key];
      }
    }

    // 2. Ricerca nelle cache locali del Service Worker
    if ('caches' in window) {
      try {
        const cacheNames = await caches.keys();
        for (let c = 0; c < cacheNames.length; c += 1) {
          const cache = await caches.open(cacheNames[c]);
          for (let p = 0; p < localPaths.length; p += 1) {
            const match = await cache.match(localPaths[p]);
            if (match && match.ok) {
              return await match.json();
            }
          }
        }
      } catch {
        // Prosegue con fetch locale
      }
    }

    // 3. Fetch strettamente locale nella cartella ./data/
    for (let p = 0; p < localPaths.length; p += 1) {
      const path = localPaths[p];
      if (!path.startsWith('./data/')) continue;

      try {
        const resp = await fetch(path, { cache: 'force-cache' });
        if (resp && resp.ok) {
          return await resp.json();
        }
      } catch {
        // File locale non presente, prova il percorso successivo
      }
    }

    return null;
  }

  /**
   * Attiva/Disattiva il layer locale Confini Regionali (linea rossa tratteggiata)
   */
  async function toggleConfiniLayer(btnElement) {
    const L = window.L;
    if (!mapInstance || !L) return;

    isConfiniVisible = !isConfiniVisible;
    btnElement.textContent = `Confini: ${isConfiniVisible ? 'ON' : 'OFF'}`;
    btnElement.classList.toggle('active', isConfiniVisible);

    if (!isConfiniVisible) {
      if (confiniLayer && mapInstance.hasLayer(confiniLayer)) {
        mapInstance.removeLayer(confiniLayer);
      }
      return;
    }

    if (!confiniLayer) {
      const geoData = await loadLocalGeoJson(
        ['CONFINI_REGIONALI_GEOJSON', 'REGIONI_ITALIA_GEOJSON', 'ITALY_REGIONS_GEOJSON'],
        [
          './data/confini_regionali.geojson',
          './data/regioni_italia.geojson',
          './data/regioni.geojson',
          './data/limits_IT_regions.geojson'
        ]
      );

      if (!geoData) {
        isConfiniVisible = false;
        btnElement.textContent = 'Confini: OFF';
        btnElement.classList.remove('active');
        updateSyncBanner('Dati confini regionali non presenti in cache locale.', true);
        hideSyncBanner(3000);
        return;
      }

      confiniLayer = L.geoJSON(geoData, {
        style: {
          color: '#ef4444',
          weight: 2,
          dashArray: '6, 6',
          fillOpacity: 0
        },
        interactive: false
      });
    }

    confiniLayer.addTo(mapInstance);
  }

  /**
   * Attiva/Disattiva il layer locale Aree Protette / Parchi
   */
  async function toggleParchiLayer(btnElement) {
    const L = window.L;
    if (!mapInstance || !L) return;

    isParchiVisible = !isParchiVisible;
    btnElement.textContent = `Parchi: ${isParchiVisible ? 'ON' : 'OFF'}`;
    btnElement.classList.toggle('active', isParchiVisible);

    if (!isParchiVisible) {
      if (parchiLayer && mapInstance.hasLayer(parchiLayer)) {
        mapInstance.removeLayer(parchiLayer);
      }
      return;
    }

    if (!parchiLayer) {
      const geoData = await loadLocalGeoJson(
        ['PARCHI_ITALIA_GEOJSON', 'AREE_PROTETTE_GEOJSON', 'PARCHI_GEOJSON'],
        [
          './data/parchi_italia.geojson',
          './data/aree_protette.geojson',
          './data/parchi.geojson',
          './data/euap_parchi.geojson'
        ]
      );

      if (!geoData) {
        isParchiVisible = false;
        btnElement.textContent = 'Parchi: OFF';
        btnElement.classList.remove('active');
        updateSyncBanner('Dati parchi non presenti in cache locale.', true);
        hideSyncBanner(3000);
        return;
      }

      parchiLayer = L.geoJSON(geoData, {
        style: {
          color: '#16a34a',
          weight: 1.5,
          fillColor: '#22c55e',
          fillOpacity: 0.18
        }
      });
    }

    parchiLayer.addTo(mapInstance);
  }

  /**
   * Mostra/Nasconde la legenda litostratigrafica sintetica ISPRA
   */
  function toggleLegendPanel() {
    let panel = document.getElementById('st-geology-legend-panel');
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }

    panel = document.createElement('div');
    panel.id = 'st-geology-legend-panel';
    panel.style.cssText = [
      'position: absolute',
      'top: 64px',
      'right: 12px',
      'z-index: 1002',
      'background: rgba(15, 23, 42, 0.94)',
      'color: #f8fafc',
      'padding: 12px 14px',
      'border-radius: 10px',
      'border: 1px solid #334155',
      'font-size: 12px',
      'max-width: 240px',
      'line-height: 1.45',
      'box-shadow: 0 8px 20px rgba(0,0,0,0.45)'
    ].join(';');

    panel.innerHTML = [
      '<div style="font-weight:700;margin-bottom:6px;border-bottom:1px solid #334155;padding-bottom:4px;">Legenda Geologica ISPRA 100K</div>',
      '<div><span style="display:inline-block;width:10px;height:10px;background:#fef08a;margin-right:6px;border-radius:2px;"></span>Depositi alluvionali / Quaternario</div>',
      '<div><span style="display:inline-block;width:10px;height:10px;background:#fdba74;margin-right:6px;border-radius:2px;"></span>Arenarie, marne e flysch</div>',
      '<div><span style="display:inline-block;width:10px;height:10px;background:#93c5fd;margin-right:6px;border-radius:2px;"></span>Calcari e dolomie mesozoiche</div>',
      '<div><span style="display:inline-block;width:10px;height:10px;background:#fca5a5;margin-right:6px;border-radius:2px;"></span>Rocce vulcaniche / ignee</div>'
    ].join('');

    const container = document.getElementById('st-geology-fullscreen-modal');
    if (container) {
      container.appendChild(panel);
    }
  }

  /**
   * Inietta gli stili CSS per il layout full-screen e per nascondere controlli duplicati
   */
  function injectGeologyModalStyles() {
    if (document.getElementById('st-geology-map-styles')) return;

    const style = document.createElement('style');
    style.id = 'st-geology-map-styles';
    style.textContent = `
      #st-geology-fullscreen-modal {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        z-index: 99990;
        background: #0f172a;
        display: flex;
        flex-direction: column;
      }
      #st-geology-leaflet-box {
        width: 100vw;
        height: 100vh;
        flex: 1;
      }
      #st-geology-leaflet-box .leaflet-bottom.leaflet-left {
        display: none !important;
      }
      .st-geo-topbar {
        position: absolute;
        top: 12px;
        left: 12px;
        right: 12px;
        z-index: 1001;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
      }
      .st-geo-controls-group {
        display: flex;
        align-items: center;
        gap: 6px;
        pointer-events: auto;
        flex-wrap: wrap;
      }
      .st-geo-btn {
        background: rgba(15, 23, 42, 0.9);
        color: #f8fafc;
        border: 1px solid #475569;
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        backdrop-filter: blur(4px);
      }
      .st-geo-btn.active {
        background: #0284c7;
        border-color: #38bdf8;
      }
      .st-geo-close-btn {
        background: rgba(220, 38, 38, 0.92);
        border-color: #f87171;
      }
      .st-geo-bottombar {
        position: absolute;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 1001;
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid #475569;
        border-radius: 12px;
        padding: 8px 16px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #f8fafc;
        font-size: 13px;
        width: min(92vw, 360px);
      }
      .st-geo-bottombar input[type="range"] {
        flex: 1;
        accent-color: #38bdf8;
      }
      #st-open-geology-map-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        margin-top: 12px;
        padding: 12px 16px;
        border-radius: 10px;
        border: 1px solid #65a30d;
        background: linear-gradient(135deg, #365314 0%, #3f6212 100%);
        color: #ecfccb;
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Inietta automaticamente il pulsante di apertura Mappa Geologica nella scheda "Identikit terreno, geologia e quota"
   */
  function ensureGeologyTriggerButton() {
    if (document.getElementById('st-open-geology-map-btn')) return;

    // Cerca il contenitore della scheda "Identikit terreno, geologia e quota"
    const candidates = document.querySelectorAll('div, section, article, aside');
    let targetCard = null;

    for (let i = 0; i < candidates.length; i += 1) {
      const el = candidates[i];
      const text = (el.textContent || '').toLowerCase();
      if (
        text.includes('identikit terreno, geologia e quota') &&
        text.includes('geologia e pedologia') &&
        el.querySelectorAll('div, section').length < 15
      ) {
        targetCard = el;
      }
    }

    if (!targetCard) return;

    injectGeologyModalStyles();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'st-open-geology-map-btn';
    btn.dataset.action = 'apriMappaGeologica';
    btn.innerHTML = '<span>🗺️ Apri Mappa Geologica (ISPRA 100K)</span>';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openGeologyMapModal();
    });

    targetCard.appendChild(btn);
  }

  /**
   * Osserva il rendering dinamico della SPA per reinserire il pulsante quando si apre il modulo Previsioni/Identikit
   */
  function startUiObserver() {
    ensureGeologyTriggerButton();

    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        ensureGeologyTriggerButton();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  /**
   * Chiude e distrugge pulitamente l'istanza della mappa full-screen
   */
  function closeGeologyMapModal() {
    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
    }
    ispLayerInstance = null;
    targetMarker = null;
    parchiLayer = null;
    confiniLayer = null;
    isParchiVisible = false;
    isConfiniVisible = false;

    const modal = document.getElementById('st-geology-fullscreen-modal');
    if (modal) {
      modal.remove();
    }
  }

  /**
   * Apre la mappa geologica full-screen (100vw x 100vh)
   */
  function openGeologyMapModal() {
    const L = window.L;
    if (!L) {
      updateSyncBanner('Libreria Leaflet non caricata.', true);
      hideSyncBanner(3000);
      return;
    }

    closeGeologyMapModal();
    injectGeologyModalStyles();

    const target = resolveTargetCoords();

    const modal = document.createElement('div');
    modal.id = 'st-geology-fullscreen-modal';

    modal.innerHTML = `
      <div class="st-geo-topbar">
        <div class="st-geo-controls-group">
          <button type="button" id="st-btn-parchi" class="st-geo-btn">Parchi: OFF</button>
          <button type="button" id="st-btn-confini" class="st-geo-btn">Confini: OFF</button>
          <button type="button" id="st-btn-legenda" class="st-geo-btn">Legenda</button>
        </div>
        <div class="st-geo-controls-group">
          <button type="button" id="st-btn-close-geo" class="st-geo-btn st-geo-close-btn">Chiudi</button>
        </div>
      </div>
      <div id="st-geology-leaflet-box"></div>
      <div class="st-geo-bottombar">
        <span>Geologia</span>
        <input type="range" id="st-geo-opacity-slider" min="0" max="1" step="0.05" value="${currentOpacity}">
        <span id="st-geo-opacity-val">${Math.round(currentOpacity * 100)}%</span>
      </div>
    `;

    document.body.appendChild(modal);

    mapInstance = L.map('st-geology-leaflet-box', {
      center: [target.lat, target.lng],
      zoom: 12,
      zoomControl: false
    });

    // Base layer topografico/cartografico leggero se presente in cache o rete
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: ''
    }).addTo(mapInstance);

    // Layer geologico ISPRA 1:100.000 cache-first
    ispLayerInstance = createCachedIspraLayer(currentOpacity);
    ispLayerInstance.addTo(mapInstance);

    // Marker posizione target
    targetMarker = L.marker([target.lat, target.lng]).addTo(mapInstance);
    targetMarker.bindPopup(target.label);

    // Se è selezionata la posizione GPS, aggiorna in tempo reale con navigator.geolocation
    if (target.source === 'current_gps') {
      syncLiveGpsPosition();
    }

    // Eventi UI controlli
    const btnParchi = document.getElementById('st-btn-parchi');
    const btnConfini = document.getElementById('st-btn-confini');
    const btnLegenda = document.getElementById('st-btn-legenda');
    const btnClose = document.getElementById('st-btn-close-geo');
    const sliderOpacity = document.getElementById('st-geo-opacity-slider');
    const labelOpacity = document.getElementById('st-geo-opacity-val');

    if (btnParchi) {
      btnParchi.addEventListener('click', () => toggleParchiLayer(btnParchi));
    }
    if (btnConfini) {
      btnConfini.addEventListener('click', () => toggleConfiniLayer(btnConfini));
    }
    if (btnLegenda) {
      btnLegenda.addEventListener('click', toggleLegendPanel);
    }
    if (btnClose) {
      btnClose.addEventListener('click', closeGeologyMapModal);
    }
    if (sliderOpacity) {
      sliderOpacity.addEventListener('input', (e) => {
        currentOpacity = parseFloat(e.target.value);
        if (labelOpacity) {
          labelOpacity.textContent = `${Math.round(currentOpacity * 100)}%`;
        }
        if (ispLayerInstance) {
          ispLayerInstance.setOpacity(currentOpacity);
        }
      });
    }
  }

  // Avvio listener per intercettazione download regioni e osservatore UI
  function initGeologyModule() {
    bindOfflineDownloadInterceptor();
    startUiObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGeologyModule);
  } else {
    initGeologyModule();
  }

  // Esposizione API pubblica sul namespace globale (inclusi alias retrocompatibili)
  window.SmartTruffleGeologyMap = {
    open: openGeologyMapModal,
    close: closeGeologyMapModal,
    downloadRegions: downloadRegionsGeologiaOffline,
    getCachedRegions: getSavedCachedRegions,
    resolveTargetCoords: resolveTargetCoords,
    createCachedIspraLayer: createCachedIspraLayer
  };
  window.openGeologyMapModal = openGeologyMapModal;
  window.openForecastGeologyMap = openGeologyMapModal;
})();
