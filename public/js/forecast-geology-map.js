/**
 * SmartTrufflePath - Modulo Mappa Geologica ISPRA 1:100.000 (Offline-First)
 * File: js/forecast-geology-map.js (da copiare anche in public/js/forecast-geology-map.js)
 *
 * Caratteristiche:
 * - Base cartografica OpenTopoMap (`https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png`)
 *   con `L.tileLayer` nativo + `crossOrigin: false` (evita il blocco CORS su tile.opentopomap.org
 *   che impediva il caricamento della mappa sottostante) e ricerca prioritaria nella
 *   cache offline `smarttruffle-map-offline` (su tutti i sottodomini `a/b/c` e `ignoreSearch: true`).
 * - Sovrapposizione geologica ISPRA 1:100.000 cache-first (`smarttruffle-map-offline`)
 *   con tutti i livelli di zoom (6–18) e `maxNativeZoom` anti-tessere bianche.
 */

(function () {
  'use strict';

  const GEOLOGY_CACHE_NAME = 'smarttruffle-map-offline';
  const CACHED_REGIONS_STORAGE_KEY = 'smarttruffle_geology_cached_regions';
  const ISPRA_WMS_URL = 'https://sinacloud.isprambiente.it/arcgisgeo/services/geo/SGI_ISPRA_geologia100K/MapServer/WMSServer';
  const ISPRA_LAYERS = '0';
  const OPENTOPO_URL_TEMPLATE = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
  const OPENTOPO_SUBDOMAINS = ['a', 'b', 'c'];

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

  const REGION_LABELS = {
    abruzzo: 'Abruzzo',
    basilicata: 'Basilicata',
    calabria: 'Calabria',
    campania: 'Campania',
    emilia_romagna: 'Emilia-Romagna',
    friuli_venezia_giulia: 'Friuli-Venezia Giulia',
    lazio: 'Lazio',
    liguria: 'Liguria',
    lombardia: 'Lombardia',
    marche: 'Marche',
    molise: 'Molise',
    piemonte: 'Piemonte',
    puglia: 'Puglia',
    sardegna: 'Sardegna',
    sicilia: 'Sicilia',
    toscana: 'Toscana',
    trentino_alto_adige: 'Trentino-Alto Adige',
    umbria: 'Umbria',
    valle_daosta: "Valle d'Aosta",
    veneto: 'Veneto'
  };

  const GEOLOGY_LEGEND_ITEMS = [
    {
      title: 'Verde Chiaro / Verde Brillante — Marne, Argille Marnose e Flysch',
      swatchBg: '#86efac',
      dotted: false,
      lithology: 'Alternanze marnoso-arenacee, argille marnose calcaree e formazioni flischioidi.',
      soil: 'Suolo fresco, soffice, ben strutturato con ottima ritenzione idrica estiva. pH 7.5–8.2.',
      species: [
        { name: 'Bianco Pregiato', star: true },
        { name: 'Uncinato', star: true },
        { name: 'Nero Brumale', star: false }
      ]
    },
    {
      title: 'Giallo / Ocra / Puntinato — Depositi Alluvionali, Sabbie e Terrazzi',
      swatchBg: '#fde047',
      dotted: true,
      lithology: 'Alluvioni recenti e terrazzate, sabbie limose, ghiaie fluviali e colluvi di fondovalle.',
      soil: 'Molto poroso, soffice e aerato lungo impluvi e corsi d’acqua. pH 7.2–8.0.',
      species: [
        { name: 'Bianco Pregiato', star: true },
        { name: 'Bianchetto', star: true },
        { name: 'Nero Liscio', star: false }
      ]
    },
    {
      title: 'Marrone / Nocciola Puntinato — Detriti di Falda e Versante Calcarei',
      swatchBg: '#a16207',
      dotted: true,
      lithology: 'Detriti calcarei e calcareo-dolomitici di versante, brecce sciolte e conoidi.',
      soil: 'Drenante e pietroso sui versanti; lungo i fossi e nei margini di contatto con alluvioni/marne trattiene freschezza ideale anche per il Bianco Pregiato. pH 7.6–8.3.',
      species: [
        { name: 'Scorzone Estivo', star: true },
        { name: 'Nero Pregiato', star: true },
        { name: 'Bianco Pregiato (margini/fossi)', star: false }
      ]
    },
    {
      title: 'Azzurro / Blu — Calcari e Dolomie Mesozoiche',
      swatchBg: '#7dd3fc',
      dotted: false,
      lithology: 'Calcari compatti, calcari oolitici e dolomie stratificate dei massicci appenninici.',
      soil: 'Suolo sottile, ricco di scheletro carbonatico, caldo e asciutto. pH 7.8–8.4.',
      species: [
        { name: 'Nero Pregiato', star: true },
        { name: 'Scorzone Estivo', star: true },
        { name: 'Nero Ordinario', star: false }
      ]
    },
    {
      title: 'Viola / Fucsia / Rosa — Depositi Piroclastici, Tufi e Ignimbriti',
      swatchBg: '#f472b6',
      dotted: false,
      lithology: 'Tufi vulcanici, pozzolane, cineriti e ignimbriti campano-laziali.',
      soil: 'Sciolto, leggero, molto permeabile e ricco di potassio/silice. pH 6.4–7.3.',
      species: [
        { name: 'Bianchetto', star: true },
        { name: 'Scorzone Estivo', star: false }
      ]
    },
    {
      title: 'Arancio / Rosso Mattone — Arenarie Quarzo-Feldspatiche e Argille Varicolori',
      swatchBg: '#fb923c',
      dotted: false,
      lithology: 'Arenarie quarzose, conglomerati poligenici e argille scagliose/varicolori.',
      soil: 'Da sabbioso-acido (arenarie) a pesante e poco aerato (argille). pH 6.2–7.5.',
      species: [
        { name: 'Uncinato', star: false },
        { name: 'Bianchetto', star: false }
      ]
    }
  ];

  let mapInstance = null;
  let ispLayerInstance = null;
  let targetMarker = null;
  let parchiLayer = null;
  let confiniLayer = null;
  let isParchiVisible = false;
  let isConfiniVisible = false;
  let currentOpacity = 0.75;
  let isDownloadingRegions = false;

  function normalizeRegionId(rawId) {
    if (!rawId) return '';
    return String(rawId)
      .toLowerCase()
      .trim()
      .replace(/['’]/g, '')
      .replace(/[\s-]+/g, '_');
  }

  function getSavedCachedRegions() {
    try {
      const raw = localStorage.getItem(CACHED_REGIONS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // Errore lettura localStorage
      return [];
    }
  }

  function addSavedCachedRegion(regionId) {
    const current = getSavedCachedRegions();
    if (!current.includes(regionId)) {
      current.push(regionId);
      try {
        localStorage.setItem(CACHED_REGIONS_STORAGE_KEY, JSON.stringify(current));
      } catch {
        // Ignora errore quota storage
      }
    }
  }

  function latLngToMercator(lat, lng) {
    const x = (lng * 20037508.34) / 180;
    let y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / (Math.PI / 180);
    y = (y * 20037508.34) / 180;
    return { x, y };
  }

  function latLngToTile(lat, lng, zoom) {
    const n = Math.pow(2, zoom);
    const x = Math.floor(((lng + 180) / 360) * n);
    const latRad = (lat * Math.PI) / 180;
    const y = Math.floor(
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
    );
    return { x, y };
  }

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
        'z-index: 100001',
        'background: #1e293b',
        'color: #f8fafc',
        'padding: 12px 20px',
        'border-radius: 10px',
        'box-shadow: 0 10px 25px rgba(0,0,0,0.45)',
        'font-family: system-ui, -apple-system, sans-serif',
        'font-size: 13.5px',
        'font-weight: 600',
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
        const regLabel = REGION_LABELS[regId] || regId.replace(/_/g, ' ').toUpperCase();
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
              // Ignora singola tessera fallita e continua
            }
          }

          downloadedCount += 1;
          if (downloadedCount % 6 === 0 || downloadedCount === urls.length) {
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
      refreshLegendOfflineStatus();
    } catch {
      updateSyncBanner('Errore durante il salvataggio delle mappe geologiche offline.', true);
    } finally {
      isDownloadingRegions = false;
      hideSyncBanner(4000);
    }
  }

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

    try {
      const fallbackRaw = localStorage.getItem('offline_regioni_preferite');
      if (!fallbackRaw) return [];
      const parsed = JSON.parse(fallbackRaw);
      if (Array.isArray(parsed)) return parsed;
      if (typeof parsed === 'string') return parsed.split(',').map((s) => s.trim());
    } catch {
      const rawStr = localStorage.getItem('offline_regioni_preferite') || '';
      return rawStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    return [];
  }

  function bindOfflineDownloadInterceptor() {
    document.addEventListener(
      'click',
      (event) => {
        const btn = event.target.closest('button, [data-action]');
        if (!btn) return;

        const isActionMatch = btn.dataset.action === 'scaricaRegioniOffline';
        const btnText = (btn.textContent || '').trim().toLowerCase();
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

  function resolveTargetCoords() {
    const defaultCoords = { lat: 41.0732, lng: 14.3328, source: 'default', label: 'Posizione' };

    const selector =
      document.querySelector('[data-poi-select], #forecast-poi-select, #geology-poi-select') ||
      document.querySelector('select[name="target_poi"]');

    const selectedValue =
      (selector && selector.value) ||
      window.selectedForecastTarget ||
      localStorage.getItem('selected_target_poi') ||
      'current_gps';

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
            label: found.note || found.name || found.nome || `Tartufaia #${targetId}`
          };
        }
      } catch {
        // Fallback se poi_list non leggibile
      }
    }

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
            label: 'Posizione'
          };
        }
      }
    } catch {
      // Fallback alle coordinate di default
    }

    return defaultCoords;
  }

  function getActiveSpeciesLabel() {
    const speciesSelect = document.querySelector(
      '#forecast-species-select, [data-species-select], select[name="species"], select[name="specie"]'
    );
    if (speciesSelect && speciesSelect.selectedOptions && speciesSelect.selectedOptions[0]) {
      return speciesSelect.selectedOptions[0].textContent.trim();
    }
    return localStorage.getItem('selected_truffle_species') || 'Tuber magnatum Pico (Bianco Pregiato)';
  }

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
   * Crea il base layer OpenTopoMap con curve di livello e quote:
   * - NON imposta `tile.crossOrigin = 'anonymous'` (che causava il blocco CORS di OpenTopoMap
   *   e lasciava lo schermo grigio vuoto visto nello screenshot!)
   * - Cerca prima nelle cache offline (`smarttruffle-map-offline` e tutte le cache SW)
   *   su tutti i sottodomini `a/b/c`, e se non trovata carica direttamente l'immagine `<img>`.
   */
  function createCachedTopoBaseLayer() {
    const L = window.L;

    const CachedOpenTopoLayer = L.TileLayer.extend({
      createTile: function (coords, done) {
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');

        const sub = OPENTOPO_SUBDOMAINS[Math.abs(coords.x + coords.y) % OPENTOPO_SUBDOMAINS.length];
        const primaryUrl = OPENTOPO_URL_TEMPLATE
          .replace('{s}', sub)
          .replace('{z}', String(coords.z))
          .replace('{x}', String(coords.x))
          .replace('{y}', String(coords.y));

        const candidateUrls = [
          primaryUrl,
          OPENTOPO_URL_TEMPLATE.replace('{s}', 'a').replace('{z}', String(coords.z)).replace('{x}', String(coords.x)).replace('{y}', String(coords.y)),
          OPENTOPO_URL_TEMPLATE.replace('{s}', 'b').replace('{z}', String(coords.z)).replace('{x}', String(coords.x)).replace('{y}', String(coords.y)),
          OPENTOPO_URL_TEMPLATE.replace('{s}', 'c').replace('{z}', String(coords.z)).replace('{x}', String(coords.x)).replace('{y}', String(coords.y))
        ];

        const loadFromNetwork = () => {
          tile.onload = () => done(null, tile);
          tile.onerror = (err) => done(err, tile);
          tile.src = primaryUrl;
        };

        if (!('caches' in window)) {
          loadFromNetwork();
          return tile;
        }

        caches
          .open(GEOLOGY_CACHE_NAME)
          .then(async (cache) => {
            for (let i = 0; i < candidateUrls.length; i += 1) {
              const hit = await cache.match(candidateUrls[i], { ignoreSearch: true });
              if (hit) return hit;
            }
            // Cerca anche in eventuali altre cache offline del Service Worker
            for (let i = 0; i < candidateUrls.length; i += 1) {
              const anyHit = await caches.match(candidateUrls[i], { ignoreSearch: true });
              if (anyHit) return anyHit;
            }
            return null;
          })
          .then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse.blob().then((blob) => {
                const objectUrl = URL.createObjectURL(blob);
                tile.onload = () => {
                  URL.revokeObjectURL(objectUrl);
                  done(null, tile);
                };
                tile.onerror = () => {
                  URL.revokeObjectURL(objectUrl);
                  loadFromNetwork();
                };
                tile.src = objectUrl;
              });
            }
            loadFromNetwork();
            return null;
          })
          .catch(() => {
            // Fallback diretto su rete
            loadFromNetwork();
          });

        return tile;
      }
    });

    return new CachedOpenTopoLayer(OPENTOPO_URL_TEMPLATE, {
      subdomains: OPENTOPO_SUBDOMAINS,
      tileSize: 256,
      maxZoom: 18,
      minZoom: 6,
      maxNativeZoom: 15,
      updateWhenIdle: false,
      updateWhenZooming: false,
      keepBuffer: 4,
      attribution: ''
    });
  }

  function createCachedIspraLayer(opacity) {
    const L = window.L;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    const CachedIspraWmsLayer = L.TileLayer.extend({
      createTile: function (coords, done) {
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');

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
                tile.onerror = () => {
                  URL.revokeObjectURL(objectUrl);
                  loadFromNetwork();
                };
                tile.src = objectUrl;
              });
            }
            loadFromNetwork();
            return null;
          })
          .catch(() => {
            // Fallback su rete se Cache API non risponde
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
      maxZoom: 18,
      minZoom: 6,
      maxNativeZoom: isOffline ? 12 : 13
    });
  }

  async function loadLocalGeoJson(windowKeys, localPaths) {
    for (let i = 0; i < windowKeys.length; i += 1) {
      const key = windowKeys[i];
      if (window[key] && typeof window[key] === 'object') {
        return window[key];
      }
    }

    for (let p = 0; p < localPaths.length; p += 1) {
      const path = localPaths[p];
      if (path.startsWith('http://') || path.startsWith('https://')) continue;

      try {
        const resp = await fetch(path);
        if (resp && resp.ok) {
          const text = await resp.text();
          return JSON.parse(text);
        }
      } catch {
        // File locale non trovato su questo percorso, prova il successivo
      }
    }

    return null;
  }

  async function toggleConfiniLayer(btnElement) {
    const L = window.L;
    if (!mapInstance || !L) return;

    isConfiniVisible = !isConfiniVisible;
    btnElement.innerHTML = `🗺️ Confini: ${isConfiniVisible ? 'ON' : 'OFF'}`;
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
          './limits_IT_regions.geojson.txt',
          './limits_IT_regions.geojson',
          './data/limits_IT_regions.geojson.txt',
          './data/limits_IT_regions.geojson',
          './data/confini_regionali.geojson',
          './data/regioni_italia.geojson',
          './data/regioni.geojson'
        ]
      );

      if (!geoData) {
        isConfiniVisible = false;
        btnElement.innerHTML = '🗺️ Confini: OFF';
        btnElement.classList.remove('active');
        updateSyncBanner('File locale limits_IT_regions.geojson non trovato.', true);
        hideSyncBanner(3000);
        return;
      }

      confiniLayer = L.geoJSON(geoData, {
        style: {
          color: '#ef4444',
          weight: 2.2,
          dashArray: '6, 6',
          fillOpacity: 0
        },
        interactive: false
      });
    }

    confiniLayer.addTo(mapInstance);
  }

  async function toggleParchiLayer(btnElement) {
    const L = window.L;
    if (!mapInstance || !L) return;

    isParchiVisible = !isParchiVisible;
    btnElement.innerHTML = `🌲 Parchi: ${isParchiVisible ? 'ON' : 'OFF'}`;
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
          './parchi.geojson',
          './data/parchi.geojson',
          './data/parchi_italia.geojson',
          './data/aree_protette.geojson',
          './data/euap_parchi.geojson'
        ]
      );

      if (!geoData) {
        isParchiVisible = false;
        btnElement.innerHTML = '🌲 Parchi: OFF';
        btnElement.classList.remove('active');
        updateSyncBanner('File locale parchi.geojson non trovato.', true);
        hideSyncBanner(3000);
        return;
      }

      parchiLayer = L.geoJSON(geoData, {
        style: (feature) => {
          const props = (feature && feature.properties) || {};
          const code = String(props.tipo || props.codice_euap || '').toUpperCase();
          const isNazionale = code.includes('PNZ') || String(props.nome_gazze || '').toLowerCase().includes('nazionale');
          return {
            color: isNazionale ? '#15803d' : '#16a34a',
            weight: isNazionale ? 2.2 : 1.6,
            fillColor: isNazionale ? '#22c55e' : '#4ade80',
            fillOpacity: 0.2
          };
        },
        onEachFeature: (feature, layer) => {
          const props = (feature && feature.properties) || {};
          const nome = props.nome_gazze || props.denominazione || props.name || 'Area Protetta';
          layer.bindPopup(`<strong>🌲 ${nome}</strong>`);
        }
      });
    }

    parchiLayer.addTo(mapInstance);
  }

  function refreshLegendOfflineStatus() {
    const statusBox = document.getElementById('st-legend-offline-status');
    if (!statusBox) return;

    const cached = getSavedCachedRegions();
    if (cached.length === 0) {
      statusBox.textContent = 'Nessuna regione geologica scaricata offline';
      return;
    }
    const names = cached.map((id) => REGION_LABELS[id] || id).join(', ');
    statusBox.textContent = `✓ Geologia ${names} offline`;
  }

  function toggleLegendPanel() {
    let modal = document.getElementById('st-geology-legend-modal');
    if (modal) {
      modal.style.display = modal.style.display === 'none' ? 'flex' : 'none';
      if (modal.style.display === 'flex') {
        refreshLegendOfflineStatus();
      }
      return;
    }

    modal = document.createElement('div');
    modal.id = 'st-geology-legend-modal';
    modal.style.cssText = [
      'position: fixed',
      'inset: 0',
      'z-index: 100000',
      'background: rgba(0, 0, 0, 0.72)',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 14px',
      'font-family: system-ui, -apple-system, sans-serif'
    ].join(';');

    const regionOptionsHtml = Object.keys(REGION_LABELS)
      .map((regId) => `<option value="${regId}">${REGION_LABELS[regId]}</option>`)
      .join('');

    const cardsHtml = GEOLOGY_LEGEND_ITEMS.map((item) => {
      const dotPattern = item.dotted
        ? 'background-image: radial-gradient(rgba(0,0,0,0.42) 1.2px, transparent 1.2px); background-size: 5px 5px;'
        : '';
      const badgesHtml = item.species
        .map(
          (sp) => `
          <span style="
            display:inline-flex;align-items:center;gap:4px;
            padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;
            background:${sp.star ? 'rgba(250, 204, 21, 0.16)' : 'rgba(148, 163, 184, 0.16)'};
            color:${sp.star ? '#fde047' : '#e2e8f0'};
            border:1px solid ${sp.star ? 'rgba(250, 204, 21, 0.45)' : 'rgba(148, 163, 184, 0.35)'};
          ">${sp.star ? '★ ' : ''}${sp.name}</span>
        `
        )
        .join('');

      return `
        <div style="background:#141b14;border:1px solid #2b382b;border-radius:12px;padding:11px 12px;margin-bottom:9px;">
          <div style="display:flex;align-items:center;gap:9px;margin-bottom:5px;">
            <span style="display:inline-block;width:18px;height:18px;border-radius:5px;flex-shrink:0;background-color:${item.swatchBg};${dotPattern}border:1px solid rgba(255,255,255,0.4);"></span>
            <strong style="font-size:12.5px;color:#f8fafc;line-height:1.25;">${item.title}</strong>
          </div>
          <div style="font-size:11.5px;color:#cbd5e1;margin-bottom:3px;"><strong>Litologia:</strong> ${item.lithology}</div>
          <div style="font-size:11.5px;color:#9cb39e;margin-bottom:7px;"><strong>Suolo &amp; pH:</strong> ${item.soil}</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">${badgesHtml}</div>
        </div>
      `;
    }).join('');

    modal.innerHTML = `
      <div style="background:#182018;border:1px solid #385138;border-radius:16px;width:100%;max-width:440px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.8);color:#f8fafc;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 16px;border-bottom:1px solid #2b382b;background:#121812;">
          <strong style="font-size:14.5px;color:#e8f5e9;">🪨 Legenda Terreni &amp; Specie Vocate</strong>
          <button type="button" id="st-close-legend-btn" style="background:#7f1d1d;color:#fecaca;border:1px solid #ef4444;border-radius:8px;padding:5px 10px;font-weight:700;font-size:12px;cursor:pointer;">✕ Chiudi</button>
        </div>

        <div style="padding:12px 16px;background:#112316;border-bottom:1px solid #23472d;">
          <div id="st-legend-offline-status" style="font-size:12px;font-weight:700;color:#4ade80;margin-bottom:8px;"></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <select id="st-legend-region-select" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #385138;background:#0f1710;color:#f8fafc;font-size:12.5px;">
              ${regionOptionsHtml}
            </select>
            <button type="button" id="st-legend-download-btn" style="padding:8px 12px;border-radius:8px;border:1px solid #22c55e;background:#15803d;color:#ffffff;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap;">
              ⬇️ Scarica
            </button>
          </div>
        </div>

        <div style="padding:12px 14px;overflow-y:auto;flex:1;">
          ${cardsHtml}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    refreshLegendOfflineStatus();

    const closeBtn = document.getElementById('st-close-legend-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
      });
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });

    const dlBtn = document.getElementById('st-legend-download-btn');
    const regSelect = document.getElementById('st-legend-region-select');
    if (dlBtn && regSelect) {
      dlBtn.addEventListener('click', () => {
        downloadRegionsGeologiaOffline([regSelect.value]);
      });
    }
  }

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
        font-family: system-ui, -apple-system, sans-serif;
      }
      .st-geo-header {
        background: #141a14;
        border-bottom: 1px solid #2a362a;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        z-index: 1002;
      }
      .st-geo-header-info {
        min-width: 0;
        flex: 1;
      }
      .st-geo-header-title {
        font-size: 14px;
        font-weight: 700;
        color: #facc15;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .st-geo-header-sub {
        font-size: 11.5px;
        color: #cbd5e1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }
      .st-geo-close-btn {
        background: #5c1919;
        color: #fecaca;
        border: 1px solid #991b1b;
        border-radius: 10px;
        padding: 8px 13px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
      }
      .st-geo-map-wrapper {
        position: relative;
        flex: 1;
        width: 100vw;
        overflow: hidden;
      }
      #st-geology-leaflet-box {
        width: 100%;
        height: 100%;
      }
      #st-geology-leaflet-box .leaflet-bottom.leaflet-left,
      #st-geology-leaflet-box .leaflet-bottom.leaflet-right {
        display: none !important;
      }
      #st-geology-leaflet-box .leaflet-top.leaflet-left .leaflet-control-zoom {
        border: 1px solid #334155;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      }
      #st-geology-leaflet-box .leaflet-top.leaflet-left .leaflet-control-zoom a {
        background: rgba(20, 26, 20, 0.92);
        color: #f8fafc;
        border-bottom-color: #334155;
        width: 34px;
        height: 34px;
        line-height: 34px;
        font-weight: 700;
      }
      .st-geo-recenter-btn {
        position: absolute;
        top: 92px;
        left: 10px;
        z-index: 1001;
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: rgba(20, 26, 20, 0.92);
        color: #f8fafc;
        border: 1px solid #334155;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      }
      .st-geo-right-stack {
        position: absolute;
        top: 10px;
        right: 10px;
        z-index: 1001;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .st-geo-pill-btn {
        background: rgba(20, 26, 20, 0.92);
        color: #f8fafc;
        border: 1px solid #384638;
        border-radius: 10px;
        padding: 9px 14px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        text-align: left;
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      }
      .st-geo-pill-btn.active {
        background: #14532d;
        border-color: #4ade80;
        color: #dcfce7;
      }
      .st-geo-legend-btn {
        color: #fde047;
      }
      .st-geo-bottombar {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 1001;
        background: rgba(20, 26, 20, 0.94);
        border: 1px solid #384638;
        border-radius: 14px;
        padding: 10px 16px;
        display: flex;
        align-items: center;
        gap: 12px;
        color: #f8fafc;
        font-size: 13px;
        font-weight: 700;
        width: min(92vw, 400px);
        box-shadow: 0 8px 24px rgba(0,0,0,0.55);
      }
      .st-geo-bottombar input[type="range"] {
        flex: 1;
        accent-color: #facc15;
      }
    `;
    document.head.appendChild(style);
  }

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

    const legendModal = document.getElementById('st-geology-legend-modal');
    if (legendModal) legendModal.remove();

    const modal = document.getElementById('st-geology-fullscreen-modal');
    if (modal) {
      modal.remove();
    }
  }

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
    const activeSpecies = getActiveSpeciesLabel();

    const modal = document.createElement('div');
    modal.id = 'st-geology-fullscreen-modal';

    modal.innerHTML = `
      <div class="st-geo-header">
        <div class="st-geo-header-info">
          <div class="st-geo-header-title">Carta Geologica · 📍 ${target.label}</div>
          <div class="st-geo-header-sub">Specie: ${activeSpecies}</div>
        </div>
        <button type="button" id="st-btn-close-geo" class="st-geo-close-btn">✕ Chiudi</button>
      </div>
      <div class="st-geo-map-wrapper">
        <div id="st-geology-leaflet-box"></div>
        <button type="button" id="st-btn-recenter-geo" class="st-geo-recenter-btn" title="Centra posizione">🎯</button>
        <div class="st-geo-right-stack">
          <button type="button" id="st-btn-parchi" class="st-geo-pill-btn">🌲 Parchi: OFF</button>
          <button type="button" id="st-btn-confini" class="st-geo-pill-btn">🗺️ Confini: OFF</button>
          <button type="button" id="st-btn-legenda" class="st-geo-pill-btn st-geo-legend-btn">☷ Legenda</button>
        </div>
        <div class="st-geo-bottombar">
          <span>Geologia:</span>
          <input type="range" id="st-geo-opacity-slider" min="0" max="1" step="0.05" value="${currentOpacity}">
          <span id="st-geo-opacity-val" style="color:#facc15;">${Math.round(currentOpacity * 100)}%</span>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    mapInstance = L.map('st-geology-leaflet-box', {
      center: [target.lat, target.lng],
      zoom: 12,
      minZoom: 6,
      maxZoom: 18,
      zoomControl: true
    });

    mapInstance._confiniRegionaliCollegati = true;
    mapInstance._parchiNazionaliCollegati = true;

    const topoBaseLayer = createCachedTopoBaseLayer();
    topoBaseLayer.addTo(mapInstance);

    ispLayerInstance = createCachedIspraLayer(currentOpacity);
    ispLayerInstance.addTo(mapInstance);

    targetMarker = L.marker([target.lat, target.lng]).addTo(mapInstance);
    targetMarker.bindPopup(target.label);

    if (target.source === 'current_gps') {
      syncLiveGpsPosition();
    }

    const btnParchi = document.getElementById('st-btn-parchi');
    const btnConfini = document.getElementById('st-btn-confini');
    const btnLegenda = document.getElementById('st-btn-legenda');
    const btnClose = document.getElementById('st-btn-close-geo');
    const btnRecenter = document.getElementById('st-btn-recenter-geo');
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
    if (btnRecenter) {
      btnRecenter.addEventListener('click', () => {
        const latest = resolveTargetCoords();
        if (mapInstance) {
          mapInstance.setView([latest.lat, latest.lng], mapInstance.getZoom());
        }
        if (targetMarker) {
          targetMarker.setLatLng([latest.lat, latest.lng]);
        }
        if (latest.source === 'current_gps') {
          syncLiveGpsPosition();
        }
      });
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

  function injectOpenMapButtonInIdentikitCard() {
    if (document.getElementById('st-open-geology-map-btn')) return;

    const root = document.getElementById('active-module-view') || document.body;
    if (!root) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let titleElement = null;
    let node = walker.nextNode();

    while (node) {
      const txt = (node.nodeValue || '').toLowerCase();
      if (txt.includes('identikit terreno') || txt.includes('geologia e quota')) {
        titleElement = node.parentElement;
        break;
      }
      node = walker.nextNode();
    }

    if (!titleElement) return;

    let targetCard = titleElement.closest('.module-card, .card, .panel, .box, section');
    if (!targetCard) {
      let current = titleElement;
      while (current && current !== root) {
        const fullTxt = (current.textContent || '').toLowerCase();
        if (fullTxt.includes('fascia di quota') && fullTxt.includes('piante e micro-ambiente')) {
          targetCard = current;
          break;
        }
        current = current.parentElement;
      }
    }

    if (!targetCard) {
      targetCard = titleElement.parentElement;
    }

    if (!targetCard || targetCard.querySelector('#st-open-geology-map-btn')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'st-open-geology-map-btn';
    btn.textContent = '🗺️ Apri Carta Geologica (ISPRA 100K)';
    btn.style.cssText = [
      'margin-top: 14px',
      'width: 100%',
      'padding: 12px 14px',
      'border-radius: 10px',
      'border: 1px solid #385138',
      'background: linear-gradient(135deg, #1b2e1b 0%, #243c24 100%)',
      'color: #fde047',
      'font-size: 13.5px',
      'font-weight: 700',
      'cursor: pointer',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'gap: 8px',
      'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35)'
    ].join(';');

    btn.addEventListener('click', openGeologyMapModal);
    targetCard.appendChild(btn);
  }

  function initObservers() {
    bindOfflineDownloadInterceptor();
    injectOpenMapButtonInIdentikitCard();

    if (typeof MutationObserver !== 'undefined' && document.body) {
      const observer = new MutationObserver(() => {
        injectOpenMapButtonInIdentikitCard();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObservers);
  } else {
    initObservers();
  }

  window.openGeologyMapModal = openGeologyMapModal;
  window.openForecastGeologyMap = openGeologyMapModal;
  window.SmartTruffleGeologyMap = {
    open: openGeologyMapModal,
    close: closeGeologyMapModal,
    downloadRegions: downloadRegionsGeologiaOffline,
    getCachedRegions: getSavedCachedRegions,
    resolveTargetCoords: resolveTargetCoords,
    createCachedIspraLayer: createCachedIspraLayer,
    createCachedTopoBaseLayer: createCachedTopoBaseLayer
  };
})();
