/**
 * SmartTrufflePath - Modulo Mappa Geologica ISPRA 1:100.000 (Offline-First)
 * File: js/forecast-geology-map.js
 * Passo 1: Legenda litologica, pedologica e tartufigena completa per tutti i colori ISPRA 100K
 */

(function () {
  'use strict';

  const GEOLOGY_CACHE_NAME = 'smarttruffle-map-offline';
  const CACHED_REGIONS_STORAGE_KEY = 'smarttruffle_geology_cached_regions';
  const ISPRA_WMS_URL = 'https://sinacloud.isprambiente.it/arcgisgeo/services/geo/SGI_ISPRA_geologia100K/MapServer/WMSServer';
  const ISPRA_LAYERS = '0';

  const REAL_CONFINI_PATHS = [
    './limits_IT_regions.geojson.txt',
    './limits_IT_regions.geojson',
    './data/limits_IT_regions.geojson.txt',
    './data/limits_IT_regions.geojson',
    './data/confini_regionali.geojson'
  ];

  const REAL_PARCHI_PATHS = [
    './parchi.geojson',
    './parchi.geojson.txt',
    './data/parchi.geojson',
    './data/parchi_italia.geojson'
  ];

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

  // Classi litologiche, pedologiche e tartufigene complete della Carta Geologica ISPRA 1:100.000
  const ISPRA_LEGEND_ITEMS = [
    {
      color: '#60a5fa',
      pattern: 'solid',
      title: 'Azzurro / Blu — Calcari, Calcari Marnosi e Dolomie (Mesozoico)',
      lithology: 'Rocce carbonatiche compatte o stratificate delle dorsali appenniniche e prealpine.',
      soil: 'Tessitura franco-pietrosa con scheletro calcareo abbondante, drenaggio rapido, suolo calcareo alcalino (pH 7.5–8.5).',
      species: ['★ Nero Pregiato', '★ Scorzone Estivo', 'Uncinato', 'Nero Brumale']
    },
    {
      color: '#4ade80',
      pattern: 'solid',
      title: 'Verde Chiaro / Brillante — Formazioni Flischioidi, Marne e Argille Calcaree',
      lithology: 'Alternanze mioceniche di marne calcaree, argille marnose e livelli arenacei di fondovalle e bassa collina.',
      soil: 'Suolo fresco, soffice e ben aerato con elevata ritenzione idrica estiva e reazione sub-alcalina (pH 7.5–8.1).',
      species: ['★ Bianco Pregiato', '★ Uncinato', 'Nero Brumale']
    },
    {
      color: '#a16207',
      pattern: 'dotted',
      title: 'Marrone / Nocciola Puntinato — Detriti di Falda, Versante e Conoidi Calcarei',
      lithology: 'Accumuli quaternari di brecce sciolte, pietrisco spigoloso e ghiaie staccati dalle pareti carbonatiche.',
      soil: 'Terreno molto sciolto, ricco di scheletro pietroso, estremamente drenante e caldo, con pH calcareo (7.5–8.3).',
      species: ['★ Scorzone Estivo', 'Nero Pregiato (versanti caldi)', 'Nero Liscio']
    },
    {
      color: '#facc15',
      pattern: 'dotted',
      title: 'Giallo / Ocra / Crema — Depositi Alluvionali, Sabbie e Terrazzi Fluviali',
      lithology: 'Sedimenti fluviali recenti e terrazzati (sabbie, limi calcarei e ghiaie fini) lungo corsi d’acqua e piane.',
      soil: 'Tessitura sabbioso-limosa soffice, permeabile e ben ossigenata con falda freatica vicina (pH 7.3–8.0).',
      species: ['★ Bianco Pregiato', '★ Bianchetto (Marzuolo)', 'Scorzone Estivo']
    },
    {
      color: '#78350f',
      pattern: 'solid',
      title: 'Marrone Scuro / Senape — Arenarie, Molasse e Conglomerati Cementati',
      lithology: 'Rocce clastiche stratificate a cemento calcareo o siliceo dei rilievi collinari e montani.',
      soil: 'Suolo franco-sabbioso di medio impasto, buona aerazione e drenaggio moderato, pH neutro o sub-alcalino (6.9–7.7).',
      species: ['Scorzone Estivo', 'Uncinato', 'Bianchetto (su sabbie)']
    },
    {
      color: '#e879f9',
      pattern: 'solid',
      title: 'Viola / Fucsia / Rosa — Tufi, Ignimbriti e Depositi Piroclastici',
      lithology: 'Prodotti vulcanici esplosivi (ceneri, pomici e tufi litoidi) tipici delle fasce vulcaniche laziali e campane.',
      soil: 'Suolo sciolto, poroso, ricco di potassio e fosforo, a reazione sub-acida o neutra (pH 6.2–7.2).',
      species: ['Scorzone Estivo', 'Nero Brumale', 'Bianchetto']
    },
    {
      color: '#fb923c',
      pattern: 'solid',
      title: 'Arancio — Brecce Antiche, Travertini e Depositi Continentali Cementati',
      lithology: 'Placche di travertino poroso e brecce di versante antiche del Pleistocene.',
      soil: 'Suolo molto calcareo, fessurato e drenante, ricco di carbonato di calcio attivo (pH 7.6–8.4).',
      species: ['★ Nero Pregiato', 'Scorzone Estivo', 'Nero Brumale']
    },
    {
      color: '#f87171',
      pattern: 'solid',
      title: 'Rosso / Rosso Mattone — Lave, Basalti e Rocce Magmatiche/Cristalline',
      lithology: 'Colate laviche compatte, basalti, graniti o rocce metamorfiche intrusive.',
      soil: 'Suolo sottile o argilloso-siliceo compatto, povero di calcare libero, spesso sub-acido (pH 5.5–6.7).',
      species: ['Scorzone Estivo (solo su tasche alterate)']
    }
  ];

  let mapInstance = null;
  let ispLayerInstance = null;
  let targetMarker = null;
  let parchiLayer = null;
  let confiniLayer = null;
  let isParchiVisible = false;
  let isConfiniVisible = false;
  let isLegendVisible = false;
  let currentOpacity = 0.72;
  let isDownloadingRegions = false;

  /**
   * Normalizza gli ID regione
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
   * Rileva la regione corrente in base alle coordinate [lat, lng]
   */
  function detectRegionFromCoords(lat, lng) {
    const keys = Object.keys(ITALIAN_REGIONS_BBOX);
    for (let i = 0; i < keys.length; i += 1) {
      const regId = keys[i];
      const [minLat, minLng, maxLat, maxLng] = ITALIAN_REGIONS_BBOX[regId];
      if (lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng) {
        return regId;
      }
    }
    return 'campania';
  }

  /**
   * Legge la specie selezionata nel modulo Previsioni per mostrarla nell'header
   */
  function getActiveSpeciesLabel() {
    const sel = document.querySelector(
      'select[name*="specie"], select[id*="specie"], [data-species-select]'
    );
    if (sel && sel.options && sel.selectedIndex >= 0) {
      return sel.options[sel.selectedIndex].text.trim();
    }
    if (window.selectedTruffleSpecies) {
      return String(window.selectedTruffleSpecies);
    }
    return 'Tuber magnatum Pico (Tartufo Bianco Pregiato)';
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
        'bottom: 72px',
        'left: 50%',
        'transform: translateX(-50%)',
        'z-index: 99999',
        'background: #141b14',
        'color: #f8fafc',
        'padding: 10px 18px',
        'border-radius: 10px',
        'box-shadow: 0 10px 25px rgba(0,0,0,0.55)',
        'font-family: system-ui, -apple-system, sans-serif',
        'font-size: 13px',
        'font-weight: 600',
        'border: 1px solid #3f6212',
        'max-width: 90vw',
        'text-align: center'
      ].join(';');
      document.body.appendChild(banner);
    }
    banner.style.borderColor = isError ? '#ef4444' : '#4ade80';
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
   * Aggiorna lo stato visuale nella legenda dopo il download
   */
  function refreshLegendOfflineStatus(regionId) {
    const statusBox = document.getElementById('st-legend-offline-status');
    const actionBtn = document.getElementById('st-legend-download-region-btn');
    if (!statusBox || !actionBtn) return;

    const regName = REGION_LABELS[regionId] || regionId;
    const isCached = getSavedCachedRegions().includes(regionId);

    if (isCached) {
      statusBox.textContent = `✓ Geologia ${regName} offline (Zoom 10–12)`;
      statusBox.style.color = '#4ade80';
      actionBtn.textContent = `Aggiorna ${regName} offline`;
    } else {
      statusBox.textContent = `Geologia ${regName} non ancora scaricata`;
      statusBox.style.color = '#fbbf24';
      actionBtn.textContent = `Scarica ${regName} offline`;
    }
  }

  /**
   * Scarica in sequenza le tessere WMS ISPRA nella cache 'smarttruffle-map-offline'
   */
  async function downloadRegionsGeologiaOffline(regionIds, forceRefresh) {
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
        const regLabel = REGION_LABELS[regId] || regId.replace(/_/g, ' ');
        const urls = generateRegionTileUrls(regId);
        let downloadedCount = 0;

        for (let i = 0; i < urls.length; i += 1) {
          const tileUrl = urls[i];
          const existing = forceRefresh ? null : await cache.match(tileUrl);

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
              `Geologia ISPRA [${rIdx + 1}/${validRegions.length}] ${regLabel}: ${pct}% (${downloadedCount}/${urls.length})`,
              false
            );
          }
        }

        addSavedCachedRegion(regId);
        refreshLegendOfflineStatus(regId);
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
          downloadRegionsGeologiaOffline(regionsToDownload, false);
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
  function syncLiveGpsPosition(showFeedback) {
    if (!('geolocation' in navigator)) {
      if (showFeedback) {
        updateSyncBanner('GPS non disponibile su questo dispositivo.', true);
        hideSyncBanner(2500);
      }
      return;
    }

    if (showFeedback) {
      updateSyncBanner('Ricerca posizione GPS in corso...', false);
    }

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
        if (showFeedback) {
          updateSyncBanner('Mappa centrata sulla posizione GPS.', false);
          hideSyncBanner(2000);
        }
      },
      () => {
        if (showFeedback) {
          updateSyncBanner('Impossibile ottenere il segnale GPS.', true);
          hideSyncBanner(2500);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 15000
      }
    );
  }

  /**
   * Crea un TileLayer Leaflet con tutti gli zoom disponibili e cache-first offline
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

    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    return new CachedIspraWmsLayer('', {
      opacity: typeof opacity === 'number' ? opacity : currentOpacity,
      tileSize: 256,
      updateWhenIdle: false,
      updateWhenZooming: false,
      keepBuffer: 4,
      minZoom: 6,
      maxZoom: 18,
      maxNativeZoom: isOffline ? 12 : 13
    });
  }

  /**
   * Carica i file GeoJSON reali dai percorsi locali del progetto
   */
  async function loadProjectGeoJson(windowKeys, candidatePaths) {
    for (let i = 0; i < windowKeys.length; i += 1) {
      const key = windowKeys[i];
      if (window[key] && typeof window[key] === 'object' && window[key].features) {
        return window[key];
      }
    }

    for (let p = 0; p < candidatePaths.length; p += 1) {
      const path = candidatePaths[p];
      try {
        const response = await fetch(path);
        if (response && response.ok) {
          const data = await response.json();
          if (data && data.features) {
            return data;
          }
        }
      } catch {
        // Percorso non trovato, prova il successivo
      }
    }

    return null;
  }

  /**
   * Stile ufficiale EUAP per Parchi Nazionali (PNZ) e Regionali (PNR)
   */
  function getStileParco(feature) {
    const tipo = (feature && feature.properties && feature.properties.tipo ? feature.properties.tipo : '').toUpperCase();
    const isNazionale = tipo === 'PNZ';
    return {
      color: isNazionale ? '#15803d' : '#16a34a',
      weight: isNazionale ? 2.5 : 1.8,
      opacity: 0.9,
      dashArray: isNazionale ? null : '5, 5',
      fillColor: isNazionale ? '#22c55e' : '#4ade80',
      fillOpacity: isNazionale ? 0.22 : 0.14
    };
  }

  /**
   * Attiva/Disattiva il layer reale Confini Regionali (./limits_IT_regions.geojson.txt)
   */
  async function toggleConfiniLayer(btnElement) {
    const L = window.L;
    if (!mapInstance || !L) return;

    isConfiniVisible = !isConfiniVisible;
    btnElement.innerHTML = `<span class="st-ico">🗺️</span> Confini: ${isConfiniVisible ? 'ON' : 'OFF'}`;
    btnElement.classList.toggle('active', isConfiniVisible);

    if (!isConfiniVisible) {
      if (confiniLayer && mapInstance.hasLayer(confiniLayer)) {
        mapInstance.removeLayer(confiniLayer);
      }
      return;
    }

    if (!confiniLayer) {
      const geoData = await loadProjectGeoJson(
        ['CONFINI_REGIONALI_GEOJSON', 'REGIONI_ITALIA_GEOJSON', 'ITALY_REGIONS_GEOJSON'],
        REAL_CONFINI_PATHS
      );

      if (!geoData) {
        isConfiniVisible = false;
        btnElement.innerHTML = '<span class="st-ico">🗺️</span> Confini: OFF';
        btnElement.classList.remove('active');
        updateSyncBanner('File confini (limits_IT_regions.geojson.txt) non trovato.', true);
        hideSyncBanner(3500);
        return;
      }

      confiniLayer = L.geoJSON(geoData, {
        interactive: false,
        style: {
          color: '#ef4444',
          weight: 2.5,
          opacity: 0.9,
          dashArray: '6, 6',
          fillOpacity: 0
        }
      });
    }

    confiniLayer.addTo(mapInstance);
  }

  /**
   * Attiva/Disattiva il layer reale Aree Protette / Parchi (./parchi.geojson)
   */
  async function toggleParchiLayer(btnElement) {
    const L = window.L;
    if (!mapInstance || !L) return;

    isParchiVisible = !isParchiVisible;
    btnElement.innerHTML = `<span class="st-ico">🌲</span> Parchi: ${isParchiVisible ? 'ON' : 'OFF'}`;
    btnElement.classList.toggle('active', isParchiVisible);

    if (!isParchiVisible) {
      if (parchiLayer && mapInstance.hasLayer(parchiLayer)) {
        mapInstance.removeLayer(parchiLayer);
      }
      return;
    }

    if (!parchiLayer) {
      const geoData = await loadProjectGeoJson(
        ['PARCHI_ITALIA_GEOJSON', 'AREE_PROTETTE_GEOJSON', 'PARCHI_GEOJSON'],
        REAL_PARCHI_PATHS
      );

      if (!geoData) {
        isParchiVisible = false;
        btnElement.innerHTML = '<span class="st-ico">🌲</span> Parchi: OFF';
        btnElement.classList.remove('active');
        updateSyncBanner('File parchi (parchi.geojson) non trovato.', true);
        hideSyncBanner(3500);
        return;
      }

      parchiLayer = L.geoJSON(geoData, {
        style: getStileParco,
        onEachFeature: (feature, layer) => {
          const props = feature.properties || {};
          const nome = props.nome_gazze || props.name || 'Area Protetta';
          const tipoCode = (props.tipo || '').toUpperCase();
          const etichettaTipo =
            tipoCode === 'PNZ'
              ? 'Parco Nazionale'
              : tipoCode === 'PNR'
                ? 'Parco Regionale'
                : tipoCode;
          layer.bindPopup(
            etichettaTipo
              ? `<strong>🌲 ${nome}</strong><br><small>${etichettaTipo}</small>`
              : `<strong>🌲 ${nome}</strong>`
          );
        }
      });
    }

    parchiLayer.addTo(mapInstance);
  }

  /**
   * Legenda Terreni & Specie Vocate completa per tutti i colori ISPRA 100K
   */
  function toggleLegendPanel(btnElement) {
    let panel = document.getElementById('st-geology-legend-panel');

    if (panel) {
      isLegendVisible = !isLegendVisible;
      panel.style.display = isLegendVisible ? 'flex' : 'none';
      if (btnElement) btnElement.classList.toggle('active', isLegendVisible);
      return;
    }

    isLegendVisible = true;
    if (btnElement) btnElement.classList.toggle('active', true);

    const center = mapInstance ? mapInstance.getCenter() : { lat: 41.0732, lng: 14.3328 };
    const currentRegionId = detectRegionFromCoords(center.lat, center.lng);
    const currentRegionName = REGION_LABELS[currentRegionId] || 'Campania';
    const isAlreadyCached = getSavedCachedRegions().includes(currentRegionId);

    const itemsHtml = ISPRA_LEGEND_ITEMS.map((item) => {
      const badgesHtml = item.species
        .map((sp) => {
          const isStar = sp.startsWith('★');
          return `<span class="st-species-pill ${isStar ? 'star' : ''}">${sp}</span>`;
        })
        .join('');

      const swatchStyle =
        item.pattern === 'dotted'
          ? `background-color:${item.color};background-image:radial-gradient(rgba(0,0,0,0.45) 1.2px, transparent 1.2px);background-size:5px 5px;`
          : `background:${item.color};`;

      return `
        <div class="st-legend-soil-card">
          <div class="st-legend-soil-head">
            <span class="st-soil-swatch" style="${swatchStyle}"></span>
            <span class="st-soil-title">${item.title}</span>
          </div>
          <p class="st-soil-litho"><strong>Litologia:</strong> ${item.lithology}</p>
          <p class="st-soil-desc"><strong>Suolo e pH:</strong> ${item.soil}</p>
          <div class="st-soil-species">
            <span class="st-species-label">Specie vocate:</span>
            ${badgesHtml}
          </div>
        </div>
      `;
    }).join('');

    const regionOptionsHtml = Object.keys(REGION_LABELS)
      .map(
        (k) =>
          `<option value="${k}" ${k === currentRegionId ? 'selected' : ''}>${REGION_LABELS[k]}</option>`
      )
      .join('');

    panel = document.createElement('div');
    panel.id = 'st-geology-legend-panel';
    panel.className = 'st-legend-modal-card';

    panel.innerHTML = `
      <div class="st-legend-modal-header">
        <div>
          <div class="st-legend-modal-title">Legenda Terreni & Specie Vocate</div>
        </div>
        <button type="button" id="st-close-legend-inner" class="st-legend-close-pill">✕ Chiudi</button>
      </div>

      <div class="st-legend-offline-box">
        <div id="st-legend-offline-status" class="st-offline-status-line" style="color:${isAlreadyCached ? '#4ade80' : '#fbbf24'};">
          ${isAlreadyCached ? `✓ Geologia ${currentRegionName} offline (Zoom 10–12)` : `Geologia ${currentRegionName} non ancora scaricata`}
        </div>
        <div class="st-legend-offline-actions">
          <select id="st-legend-region-select" class="st-legend-region-select" aria-label="Regione da scaricare">
            ${regionOptionsHtml}
          </select>
          <button type="button" id="st-legend-download-region-btn" class="st-offline-action-btn">
            ${isAlreadyCached ? `Aggiorna ${currentRegionName} offline` : `Scarica ${currentRegionName} offline`}
          </button>
        </div>
      </div>

      <div class="st-legend-scroll-body">
        ${itemsHtml}
      </div>
    `;

    const container = document.getElementById('st-geology-fullscreen-modal');
    if (container) {
      container.appendChild(panel);

      const closeInner = document.getElementById('st-close-legend-inner');
      if (closeInner) {
        closeInner.addEventListener('click', () => {
          isLegendVisible = false;
          panel.style.display = 'none';
          if (btnElement) btnElement.classList.remove('active');
        });
      }

      const regSelect = document.getElementById('st-legend-region-select');
      const dlBtn = document.getElementById('st-legend-download-region-btn');

      if (regSelect) {
        regSelect.addEventListener('change', () => {
          refreshLegendOfflineStatus(regSelect.value);
        });
      }

      if (dlBtn) {
        dlBtn.addEventListener('click', () => {
          const chosenReg = regSelect ? regSelect.value : currentRegionId;
          const already = getSavedCachedRegions().includes(chosenReg);
          downloadRegionsGeologiaOffline([chosenReg], already);
        });
      }
    }
  }

  /**
   * Inietta gli stili CSS fedeli al tema scuro dorato/verde di SmartTrufflePath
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
        background: #121712;
        display: flex;
        flex-direction: column;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .st-geo-app-header {
        background: #161d16;
        border-bottom: 1px solid #2d382d;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        z-index: 1002;
      }
      .st-geo-header-info {
        min-width: 0;
        flex: 1;
      }
      .st-geo-header-title {
        color: #facc15;
        font-size: 14px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .st-geo-header-sub {
        color: #d1d5db;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }
      .st-geo-close-top-btn {
        background: #6b211f;
        color: #fef2f2;
        border: 1px solid #991b1b;
        border-radius: 10px;
        padding: 8px 14px;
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
        border: 1px solid #3f4d3f;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      }
      #st-geology-leaflet-box .leaflet-top.leaflet-left .leaflet-control-zoom a {
        background: rgba(22, 29, 22, 0.94);
        color: #facc15;
        border-bottom: 1px solid #3f4d3f;
      }
      .st-geo-recenter-btn {
        position: absolute;
        top: 84px;
        left: 10px;
        z-index: 1001;
        background: rgba(22, 29, 22, 0.94);
        color: #facc15;
        border: 1px solid #655318;
        border-radius: 10px;
        padding: 7px 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 4px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      }
      .st-geo-right-stack {
        position: absolute;
        top: 10px;
        right: 10px;
        z-index: 1001;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
      }
      .st-geo-pill-btn {
        background: rgba(22, 29, 22, 0.94);
        color: #f3f4f6;
        border: 1px solid #3f4d3f;
        border-radius: 12px;
        padding: 9px 14px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      }
      .st-geo-pill-btn.active {
        background: #1b2e1b;
        border-color: #4ade80;
        color: #86efac;
      }
      #st-btn-legenda {
        color: #facc15;
        border-color: #655318;
      }
      .st-legend-modal-card {
        position: absolute;
        left: 10px;
        right: 10px;
        bottom: 66px;
        top: 108px;
        max-width: 460px;
        margin: 0 auto;
        z-index: 1003;
        background: rgba(20, 26, 20, 0.98);
        border: 1px solid #3f4d3f;
        border-radius: 16px;
        display: flex;
        flex-direction: column;
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.75);
        overflow: hidden;
      }
      .st-legend-modal-header {
        padding: 12px 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        border-bottom: 1px solid #2d382d;
      }
      .st-legend-modal-title {
        color: #facc15;
        font-size: 15px;
        font-weight: 700;
      }
      .st-legend-close-pill {
        background: #262e26;
        color: #e5e7eb;
        border: 1px solid #4b5563;
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .st-legend-offline-box {
        margin: 10px 12px 6px 12px;
        padding: 10px 12px;
        background: #182318;
        border: 1px solid #2e442e;
        border-radius: 12px;
      }
      .st-offline-status-line {
        font-size: 13px;
        font-weight: 700;
        margin-bottom: 8px;
      }
      .st-legend-offline-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .st-legend-region-select {
        background: #121812;
        color: #f3f4f6;
        border: 1px solid #4b5563;
        border-radius: 8px;
        padding: 6px 8px;
        font-size: 12.5px;
        font-weight: 600;
      }
      .st-offline-action-btn {
        background: #1f291f;
        color: #facc15;
        border: 1px solid #856b1b;
        border-radius: 8px;
        padding: 6px 12px;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .st-legend-scroll-body {
        padding: 8px 12px 14px 12px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .st-legend-soil-card {
        background: #1b221b;
        border: 1px solid #303b30;
        border-radius: 12px;
        padding: 10px 12px;
      }
      .st-legend-soil-head {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-bottom: 6px;
      }
      .st-soil-swatch {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        flex-shrink: 0;
        margin-top: 2px;
        border: 1px solid rgba(255, 255, 255, 0.35);
      }
      .st-soil-title {
        color: #f9fafb;
        font-size: 13.5px;
        font-weight: 700;
        line-height: 1.3;
      }
      .st-soil-litho {
        margin: 0 0 4px 0;
        color: #e5e7eb;
        font-size: 12px;
        line-height: 1.35;
      }
      .st-soil-desc {
        margin: 0 0 8px 0;
        color: #cbd5e1;
        font-size: 12px;
        line-height: 1.35;
      }
      .st-soil-species {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .st-species-label {
        color: #9ca3af;
        font-size: 11.5px;
      }
      .st-species-pill {
        background: #262e26;
        color: #e5e7eb;
        border: 1px solid #3f4a3f;
        border-radius: 999px;
        padding: 3px 9px;
        font-size: 11.5px;
        font-weight: 600;
      }
      .st-species-pill.star {
        background: #2c2814;
        color: #facc15;
        border-color: #856b1b;
      }
      .st-geo-bottombar {
        position: absolute;
        bottom: 14px;
        left: 10px;
        right: 10px;
        max-width: 440px;
        margin: 0 auto;
        z-index: 1001;
        background: rgba(22, 29, 22, 0.95);
        border: 1px solid #3f4d3f;
        border-radius: 12px;
        padding: 9px 14px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #f3f4f6;
        font-size: 13px;
        font-weight: 700;
      }
      .st-geo-bottombar input[type="range"] {
        flex: 1;
        accent-color: #facc15;
      }
      #st-geo-opacity-val {
        color: #facc15;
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
   * Inietta il pulsante nella scheda "Identikit terreno, geologia e quota"
   */
  function ensureGeologyTriggerButton() {
    if (document.getElementById('st-open-geology-map-btn')) return;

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
    isLegendVisible = false;

    const modal = document.getElementById('st-geology-fullscreen-modal');
    if (modal) {
      modal.remove();
    }
  }

  /**
   * Apre la mappa geologica full-screen (100vw x 100vh) con tutti gli zoom disponibili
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
    const speciesLabel = getActiveSpeciesLabel();

    const modal = document.createElement('div');
    modal.id = 'st-geology-fullscreen-modal';

    modal.innerHTML = `
      <div class="st-geo-app-header">
        <div class="st-geo-header-info">
          <div class="st-geo-header-title">Carta Geologica · 📍 ${target.label}</div>
          <div class="st-geo-header-sub">Specie: ${speciesLabel}</div>
        </div>
        <button type="button" id="st-btn-close-geo" class="st-geo-close-top-btn">✕ Chiudi</button>
      </div>
      <div class="st-geo-map-wrapper">
        <div id="st-geology-leaflet-box"></div>
        <button type="button" id="st-btn-recenter-geo" class="st-geo-recenter-btn" title="Centra posizione">🎯</button>
        <div class="st-geo-right-stack">
          <button type="button" id="st-btn-parchi" class="st-geo-pill-btn"><span class="st-ico">🌲</span> Parchi: OFF</button>
          <button type="button" id="st-btn-confini" class="st-geo-pill-btn"><span class="st-ico">🗺️</span> Confini: OFF</button>
          <button type="button" id="st-btn-legenda" class="st-geo-pill-btn"><span class="st-ico">☷</span> Legenda</button>
        </div>
        <div class="st-geo-bottombar">
          <span>Geologia:</span>
          <input type="range" id="st-geo-opacity-slider" min="0" max="1" step="0.02" value="${currentOpacity}">
          <span id="st-geo-opacity-val">${Math.round(currentOpacity * 100)}%</span>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    mapInstance = L.map('st-geology-leaflet-box', {
      center: [target.lat, target.lng],
      zoom: 12,
      minZoom: 6,
      maxZoom: 18,
      zoomControl: true,
      attributionControl: false
    });
    mapInstance._confiniRegionaliCollegati = true;
    mapInstance._parchiNazionaliCollegati = true;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      minZoom: 6,
      maxZoom: 18,
      attribution: ''
    }).addTo(mapInstance);

    ispLayerInstance = createCachedIspraLayer(currentOpacity);
    ispLayerInstance.addTo(mapInstance);

    targetMarker = L.marker([target.lat, target.lng]).addTo(mapInstance);
    targetMarker.bindPopup(target.label);

    if (target.source === 'current_gps') {
      syncLiveGpsPosition(false);
    }

    const btnRecenter = document.getElementById('st-btn-recenter-geo');
    const btnParchi = document.getElementById('st-btn-parchi');
    const btnConfini = document.getElementById('st-btn-confini');
    const btnLegenda = document.getElementById('st-btn-legenda');
    const btnClose = document.getElementById('st-btn-close-geo');
    const sliderOpacity = document.getElementById('st-geo-opacity-slider');
    const labelOpacity = document.getElementById('st-geo-opacity-val');

    if (btnRecenter) {
      btnRecenter.addEventListener('click', () => {
        const latest = resolveTargetCoords();
        if (mapInstance) {
          mapInstance.setView([latest.lat, latest.lng], mapInstance.getZoom());
        }
        if (latest.source === 'current_gps') {
          syncLiveGpsPosition(true);
        }
      });
    }
    if (btnParchi) {
      btnParchi.addEventListener('click', () => toggleParchiLayer(btnParchi));
    }
    if (btnConfini) {
      btnConfini.addEventListener('click', () => toggleConfiniLayer(btnConfini));
    }
    if (btnLegenda) {
      btnLegenda.addEventListener('click', () => toggleLegendPanel(btnLegenda));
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

  function initGeologyModule() {
    bindOfflineDownloadInterceptor();
    startUiObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGeologyModule);
  } else {
    initGeologyModule();
  }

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
