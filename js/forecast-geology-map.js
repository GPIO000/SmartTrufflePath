/**
 * SmartTrufflePath - Mappa Geologica Full-Screen ISPRA, Parchi/Confini & Cache Offline
 */
(function () {
  'use strict';

  const GEOLOGY_CACHE_NAME = 'smarttruffle-geology-offline';
  const GEOLOGY_REGIONS_KEY = 'smarttruffle_geology_cached_regions';
  const PROXY_SELECT_ID = 'st-truffle-forecast-location-proxy';
  const NATIVE_SELECT_ID = 'truffle-forecast-location';

  const REGION_BBOX = {
    valle_daosta: { label: "Valle d'Aosta", minLat: 45.46, maxLat: 45.99, minLon: 6.80, maxLon: 7.95 },
    piemonte: { label: 'Piemonte', minLat: 44.06, maxLat: 46.46, minLon: 6.62, maxLon: 9.22 },
    liguria: { label: 'Liguria', minLat: 43.77, maxLat: 44.68, minLon: 7.49, maxLon: 10.08 },
    lombardia: { label: 'Lombardia', minLat: 44.68, maxLat: 46.64, minLon: 8.49, maxLon: 11.43 },
    trentino: { label: 'Trentino-Alto Adige', minLat: 45.67, maxLat: 47.09, minLon: 10.38, maxLon: 12.48 },
    veneto: { label: 'Veneto', minLat: 44.79, maxLat: 46.68, minLon: 10.62, maxLon: 13.10 },
    friuli: { label: 'Friuli-Venezia Giulia', minLat: 45.58, maxLat: 46.65, minLon: 12.32, maxLon: 13.92 },
    emilia: { label: 'Emilia-Romagna', minLat: 43.73, maxLat: 45.14, minLon: 9.19, maxLon: 12.76 },
    toscana: { label: 'Toscana', minLat: 42.22, maxLat: 44.48, minLon: 9.68, maxLon: 12.42 },
    umbria: { label: 'Umbria', minLat: 42.36, maxLat: 43.62, minLon: 11.88, maxLon: 13.28 },
    marche: { label: 'Marche', minLat: 42.68, maxLat: 43.98, minLon: 12.18, maxLon: 13.92 },
    lazio: { label: 'Lazio', minLat: 41.18, maxLat: 42.85, minLon: 11.45, maxLon: 14.03 },
    abruzzo: { label: 'Abruzzo', minLat: 41.68, maxLat: 42.90, minLon: 13.02, maxLon: 14.78 },
    molise: { label: 'Molise', minLat: 41.35, maxLat: 42.08, minLon: 13.92, maxLon: 15.18 },
    campania: { label: 'Campania', minLat: 39.98, maxLat: 41.52, minLon: 13.75, maxLon: 15.82 },
    puglia: { label: 'Puglia', minLat: 39.78, maxLat: 42.22, minLon: 14.92, maxLon: 18.52 },
    basilicata: { label: 'Basilicata', minLat: 39.88, maxLat: 41.15, minLon: 15.32, maxLon: 16.88 },
    calabria: { label: 'Calabria', minLat: 37.90, maxLat: 40.15, minLon: 15.62, maxLon: 17.22 },
    sicilia: { label: 'Sicilia', minLat: 36.64, maxLat: 38.30, minLon: 12.42, maxLon: 15.66 },
    sardegna: { label: 'Sardegna', minLat: 38.85, maxLat: 41.26, minLon: 8.12, maxLon: 9.84 }
  };

  const GENERIC_COORDS = {
    matese: { lat: 41.445, lon: 14.375, zoom: 12 },
    taburno: { lat: 41.125, lon: 14.615, zoom: 12 },
    camposauro: { lat: 41.155, lon: 14.605, zoom: 12 },
    trebulani: { lat: 41.235, lon: 14.235, zoom: 12 },
    roccamonfina: { lat: 41.295, lon: 13.985, zoom: 12 },
    partenio: { lat: 40.945, lon: 14.705, zoom: 12 },
    picentini: { lat: 40.785, lon: 15.055, zoom: 12 },
    terminio: { lat: 40.845, lon: 14.935, zoom: 12 },
    cervialto: { lat: 40.785, lon: 15.125, zoom: 12 },
    cilento: { lat: 40.285, lon: 15.325, zoom: 11 },
    alburni: { lat: 40.535, lon: 15.335, zoom: 12 },
    sannita: { lat: 41.355, lon: 14.685, zoom: 11 },
    irpinia: { lat: 40.915, lon: 15.085, zoom: 11 },
    'alta irpinia': { lat: 40.885, lon: 15.225, zoom: 11 },
    bagnoli: { lat: 40.835, lon: 15.075, zoom: 12 },
    molise: { lat: 41.585, lon: 14.485, zoom: 11 },
    mainarde: { lat: 41.615, lon: 14.035, zoom: 12 },
    abruzzo: { lat: 42.155, lon: 13.855, zoom: 11 },
    norcia: { lat: 42.795, lon: 13.095, zoom: 12 },
    alba: { lat: 44.695, lon: 8.035, zoom: 12 },
    langhe: { lat: 44.615, lon: 8.015, zoom: 11 },
    acqualagna: { lat: 43.615, lon: 12.675, zoom: 12 }
  };

  const GEO_LEGEND = [
    {
      color: '#60a5fa',
      title: 'Azzurro / Blu — Calcari e Dolomie (roccia carbonatica)',
      desc: 'Terreni calcarei chiari, drenanti e pietrosi (pH 7.4–8.5).',
      speciesList: ['Nero Pregiato', 'Scorzone Estivo', 'Uncinato', 'Nero Brumale'],
      speciesKeys: ['melanosporum', 'nero pregiato', 'aestivum', 'scorzone', 'uncinatum', 'uncinato', 'brumale']
    },
    {
      color: '#fbbf24',
      title: 'Giallo / Ocra — Depositi Alluvionali, Sabbie e Terrazzi Fluviali',
      desc: 'Suoli soffici, sabbiosi o franco-limosi di fondovalle e sponde.',
      speciesList: ['Bianco Pregiato', 'Nero Liscio', 'Bianchetto / Marzuolo'],
      speciesKeys: ['magnatum', 'bianco pregiato', 'macrosporum', 'nero liscio', 'borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      color: '#34d399',
      title: 'Verde / Oliva — Marne, Flysch e Calcari Marnosi',
      desc: 'Suoli calcareo-argillosi freschi, porosi e fertili.',
      speciesList: ['Bianco Pregiato', 'Uncinato', 'Nero Brumale', 'Brumale Moscato'],
      speciesKeys: ['magnatum', 'bianco pregiato', 'uncinatum', 'uncinato', 'brumale', 'moschatum', 'moscato']
    },
    {
      color: '#f87171',
      title: 'Rosa / Rosso / Viola — Piroclastiti e Rocce Vulcaniche su Calcare',
      desc: 'Suoli scuri, andosolici, soffici e ricchi di humus (Appennino campano).',
      speciesList: ['Nero Ordinario / Bagnolese', 'Uncinato', 'Nero Brumale'],
      speciesKeys: ['mesentericum', 'bagnol', 'nero ordinario', 'uncinatum', 'uncinato', 'brumale']
    }
  ];

  const SVG_ICONS = {
    map: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
    parchi: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L5 12h4l-3 6h12l-3-6h4L12 3z"/><line x1="12" y1="18" x2="12" y2="22"/></svg>',
    confini: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    labels: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    legend: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>'
  };

  let activeMap = null;
  let parchiLayer = null;
  let confiniLayer = null;
  let labelsLayer = null;
  let cachedParchiData = null;
  let cachedConfiniData = null;
  let btnTimer = null;
  let isDownloadingGeo = false;

  function getIspraWmsBase() {
    return 'https://sinacloud.' + 'isprambiente.it/arcgisgeo/services/geo/SGI_ISPRA_geologia100K/MapServer/WMSServer';
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage error
    }
  }

  function lonLatToWebMercator(lon, lat) {
    const x = (lon * 20037508.34) / 180;
    const rad = (lat * Math.PI) / 180;
    const y = (Math.log(Math.tan(Math.PI / 4 + rad / 2)) * 20037508.34) / Math.PI;
    return [x, y];
  }

  function tileToMercatorBBox(x, y, z) {
    const n = 2 ** z;
    const lon1 = (x / n) * 360 - 180;
    const lon2 = ((x + 1) / n) * 360 - 180;
    const lat1 = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 1)) / n))) * 180) / Math.PI;
    const lat2 = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
    const [minX, minY] = lonLatToWebMercator(lon1, lat1);
    const [maxX, maxY] = lonLatToWebMercator(lon2, lat2);
    return `${minX},${minY},${maxX},${maxY}`;
  }

  function buildIspraTileUrl(x, y, z) {
    const bbox = tileToMercatorBBox(x, y, z);
    return `${getIspraWmsBase()}?service=WMS&request=GetMap&layers=0&styles=&format=image%2Fpng&transparent=true&version=1.1.1&width=256&height=256&srs=EPSG%3A3857&bbox=${bbox}`;
  }

  function collectBBoxTileUrls(bbox, zooms) {
    const urls = [];
    zooms.forEach((z) => {
      const n = 2 ** z;
      const xMin = Math.floor(((bbox.minLon + 180) / 360) * n);
      const xMax = Math.floor(((bbox.maxLon + 180) / 360) * n);
      const latMaxRad = (bbox.maxLat * Math.PI) / 180;
      const latMinRad = (bbox.minLat * Math.PI) / 180;
      const yMin = Math.floor(((1 - Math.log(Math.tan(latMaxRad) + 1 / Math.cos(latMaxRad)) / Math.PI) / 2) * n);
      const yMax = Math.floor(((1 - Math.log(Math.tan(latMinRad) + 1 / Math.cos(latMinRad)) / Math.PI) / 2) * n);
      for (let x = xMin; x <= xMax; x += 1) {
        for (let y = yMin; y <= yMax; y += 1) {
          urls.push(buildIspraTileUrl(x, y, z));
        }
      }
    });
    return urls;
  }

  async function downloadGeologyTiles(urls, onProgress) {
    if (!('caches' in window) || !urls.length) return 0;
    const cache = await caches.open(GEOLOGY_CACHE_NAME);
    let saved = 0;
    const batchSize = 6;
    for (let i = 0; i < urls.length; i += batchSize) {
      const slice = urls.slice(i, i + batchSize);
      await Promise.all(
        slice.map(async (url) => {
          try {
            const hit = await cache.match(url);
            if (hit) {
              saved += 1;
              return;
            }
            const res = await fetch(url, { mode: 'no-cors' });
            if (res && (res.ok || res.type === 'opaque')) {
              await cache.put(url, res.clone());
              saved += 1;
            }
          } catch {
            // skip single failed tile
          }
        })
      );
      if (typeof onProgress === 'function') onProgress(Math.min(urls.length, i + slice.length), urls.length);
    }
    return saved;
  }

  function findInMemoryGeoJson(keywords) {
    const candidates = [
      window.PARCHI_DATA,
      window.CONFINI_DATA,
      window.REGIONI_DATA,
      window.COMUNI_DATA,
      window.PROVINCE_DATA,
      window.GEOJSON_DATA,
      window.APP_DATA,
      window.mapData
    ];
    for (let i = 0; i < candidates.length; i += 1) {
      const c = candidates[i];
      if (!c) continue;
      if (c.type === 'FeatureCollection' && Array.isArray(c.features)) {
        return c;
      }
      if (typeof c === 'object') {
        for (const [k, val] of Object.entries(c)) {
          if (keywords.some((kw) => k.toLowerCase().includes(kw)) && val?.type === 'FeatureCollection') {
            return val;
          }
        }
      }
    }
    for (const key of Object.keys(window)) {
      const low = key.toLowerCase();
      if (keywords.some((kw) => low.includes(kw))) {
        const val = window[key];
        if (val && val.type === 'FeatureCollection' && Array.isArray(val.features)) {
          return val;
        }
      }
    }
    return null;
  }

  async function loadLocalGeoJson(paths, memoryKeywords) {
    const memData = findInMemoryGeoJson(memoryKeywords);
    if (memData) return memData;

    for (let i = 0; i < paths.length; i += 1) {
      try {
        const res = await fetch(paths[i], { cache: 'force-cache' });
        if (res.ok) {
          const json = await res.json();
          if (json && (json.type === 'FeatureCollection' || json.type === 'Feature')) {
            return json;
          }
        }
      } catch {
        // try next local asset path
      }
    }
    return null;
  }

  function extractValidLatLon(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const lat = Number(obj.lat ?? obj.latitude ?? obj.coords?.lat ?? obj.coords?.latitude);
    const lon = Number(obj.lon ?? obj.lng ?? obj.longitude ?? obj.coords?.lon ?? obj.coords?.lng ?? obj.coords?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) > 1 && Math.abs(lon) > 1) {
      return { lat, lon };
    }
    return null;
  }

  function findStoredGpsCoords() {
    const knownKeys = ['smarttruffle_last_gps', 'last_gps', 'user_location', 'current_gps', 'gps_coords', 'st_user_coords'];
    for (let i = 0; i < knownKeys.length; i += 1) {
      const parsed = extractValidLatLon(readJSON(knownKeys[i], null));
      if (parsed) return parsed;
    }
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (!k || (!k.includes('gps') && !k.includes('loc') && !k.includes('pos') && !k.includes('coord'))) continue;
        const parsed = extractValidLatLon(readJSON(k, null));
        if (parsed) return parsed;
      }
    } catch {
      // ignore storage scan error
    }
    return null;
  }

  function resolveTargetCoords() {
    const activeSel = document.getElementById(PROXY_SELECT_ID) || document.getElementById(NATIVE_SELECT_ID);
    const val = activeSel ? activeSel.value : 'current_gps';
    const label = activeSel && activeSel.selectedOptions && activeSel.selectedOptions.length > 0
      ? String(activeSel.selectedOptions.item(0).textContent || '').trim()
      : '';
    const pois = readJSON('poi_list', []);

    if (val && val.startsWith('poi_')) {
      const idx = parseInt(val.split('_')[1], 10);
      const p = pois[idx];
      const pCoords = extractValidLatLon(p);
      if (pCoords) {
        return {
          lat: pCoords.lat,
          lon: pCoords.lon,
          zoom: 14,
          isGps: false,
          title: p.name || label || 'Postazione Tartufaia'
        };
      }
    }

    const low = label.toLowerCase();
    const isCurrentGps = val === 'current_gps' || low.includes('posizione') || low.includes('gps');

    if (!isCurrentGps) {
      for (const [k, coords] of Object.entries(GENERIC_COORDS)) {
        if (low.includes(k)) {
          return {
            lat: coords.lat,
            lon: coords.lon,
            zoom: coords.zoom,
            isGps: false,
            title: label.split('·')[0].trim()
          };
        }
      }
    }

    const storedGps = findStoredGpsCoords();
    if (storedGps) {
      return {
        lat: storedGps.lat,
        lon: storedGps.lon,
        zoom: 14,
        isGps: true,
        title: label || 'Posizione GPS corrente'
      };
    }

    return { lat: 41.0746, lon: 14.3324, zoom: 12, isGps: isCurrentGps, title: label || 'Area di ricerca' };
  }

  function detectRegionKeyFromText(text) {
    const low = String(text || '').toLowerCase().replace(/['’]/g, '');
    if (!low) return null;
    if (low.includes('aosta')) return 'valle_daosta';
    if (low.includes('trentino') || low.includes('alto adige')) return 'trentino';
    if (low.includes('friuli') || low.includes('venezia giulia')) return 'friuli';
    if (low.includes('emilia')) return 'emilia';
    return Object.keys(REGION_BBOX).find((k) => low.includes(k)) || null;
  }

  function detectAllSelectedRegions(container) {
    const found = new Set();
    if (!container) return [];

    container.querySelectorAll('input[type="checkbox"]:checked').forEach((cb) => {
      const parent = cb.closest('label') || cb.parentElement;
      const txt = `${cb.value || ''} ${cb.name || ''} ${cb.id || ''} ${parent?.textContent || ''}`;
      const key = detectRegionKeyFromText(txt);
      if (key) found.add(key);
    });

    container.querySelectorAll('select').forEach((sel) => {
      Array.from(sel.selectedOptions || []).forEach((opt) => {
        const key = detectRegionKeyFromText(`${opt.value || ''} ${opt.textContent || ''}`);
        if (key) found.add(key);
      });
    });

    return Array.from(found);
  }

  function detectRegionFromCoords(lat, lon) {
    for (const [key, b] of Object.entries(REGION_BBOX)) {
      if (lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon) {
        return key;
      }
    }
    return null;
  }

  async function triggerMultipleRegionsGeologyDownload(regionKeys, statusEl) {
    const validKeys = regionKeys.filter((k) => Boolean(REGION_BBOX[k]));
    if (!validKeys.length || isDownloadingGeo) return;
    isDownloadingGeo = true;

    try {
      const cachedList = readJSON(GEOLOGY_REGIONS_KEY, []);
      for (let idx = 0; idx < validKeys.length; idx += 1) {
        const regionKey = validKeys[idx];
        const region = REGION_BBOX[regionKey];
        const urls = collectBBoxTileUrls(region, [10, 11, 12]);
        const prefix = validKeys.length > 1 ? `[${idx + 1}/${validKeys.length}] ` : '';

        if (statusEl) {
          statusEl.style.display = 'block';
          statusEl.textContent = `${prefix}Scaricamento Geologia ${region.label} (0/${urls.length})...`;
        }

        const saved = await downloadGeologyTiles(urls, (done, total) => {
          if (statusEl) {
            statusEl.textContent = `${prefix}Geologia ${region.label}: ${done}/${total} tessere...`;
          }
        });

        if (!cachedList.includes(regionKey)) {
          cachedList.push(regionKey);
          writeJSON(GEOLOGY_REGIONS_KEY, cachedList);
        }

        if (statusEl && idx === validKeys.length - 1) {
          const summaryLabels = validKeys.map((k) => REGION_BBOX[k].label).join(', ');
          statusEl.textContent = `✓ Geologia offline completata: ${summaryLabels} (${saved} tessere ultima reg.)`;
        }
      }
    } finally {
      isDownloadingGeo = false;
    }
  }

  function createCachedIspraLayer(opacity) {
    const CachedWmsLayer = window.L.TileLayer.extend({
      createTile: function (coords, done) {
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');
        const url = buildIspraTileUrl(coords.x, coords.y, coords.z);

        const loadFromNetwork = () => {
          tile.onload = () => done(null, tile);
          tile.onerror = (err) => done(err, tile);
          tile.src = url;
          if ('caches' in window && navigator.onLine) {
            caches.open(GEOLOGY_CACHE_NAME).then((cache) => {
              cache.match(url).then((hit) => {
                if (!hit) {
                  fetch(url, { mode: 'no-cors' })
                    .then((res) => {
                      if (res && (res.ok || res.type === 'opaque')) cache.put(url, res.clone());
                    })
                    .catch(() => { /* ignore cache write error */ });
                }
              });
            }).catch(() => { /* ignore cache open error */ });
          }
        };

        if ('caches' in window) {
          caches.open(GEOLOGY_CACHE_NAME)
            .then((cache) => cache.match(url))
            .then((cachedRes) => {
              if (cachedRes) {
                cachedRes.blob().then((blob) => {
                  const objUrl = URL.createObjectURL(blob);
                  tile.onload = () => {
                    URL.revokeObjectURL(objUrl);
                    done(null, tile);
                  };
                  tile.onerror = () => {
                    URL.revokeObjectURL(objUrl);
                    loadFromNetwork();
                  };
                  tile.src = objUrl;
                }).catch(loadFromNetwork);
              } else {
                loadFromNetwork();
              }
            })
            .catch(loadFromNetwork);
        } else {
          loadFromNetwork();
        }

        return tile;
      }
    });

    return new CachedWmsLayer('', {
      opacity,
      tileSize: 256,
      updateWhenIdle: false,
      updateWhenZooming: false,
      keepBuffer: 4,
      attribution: 'ISPRA Servizio Geologico d’Italia (1:100.000)'
    });
  }

  async function toggleParchiOverlay(btn) {
    if (!activeMap || !window.L) return;
    if (parchiLayer) {
      activeMap.removeLayer(parchiLayer);
      parchiLayer = null;
      btn.dataset.active = '0';
      btn.style.background = 'rgba(26,36,27,0.94)';
      btn.style.borderColor = '#344636';
      btn.querySelector('span:last-child').textContent = 'Parchi: OFF';
      return;
    }

    btn.querySelector('span:last-child').textContent = 'Parchi...';
    if (!cachedParchiData) {
      cachedParchiData = await loadLocalGeoJson(
        [
          './data/parchi_nazionali_regionali.geojson',
          './data/parchi.geojson',
          './data/aree_protette.geojson',
          './parchi_nazionali_regionali.geojson',
          './parchi.geojson'
        ],
        ['parchi', 'aree_protette', 'parks']
      );
    }
    if (!cachedParchiData || !activeMap) {
      btn.querySelector('span:last-child').textContent = 'Parchi: N/D';
      return;
    }

    parchiLayer = window.L.geoJSON(cachedParchiData, {
      style: {
        color: '#22c55e',
        weight: 2,
        fillColor: '#16a34a',
        fillOpacity: 0.14
      },
      onEachFeature: (feature, layer) => {
        const name = feature?.properties?.NOME || feature?.properties?.name || feature?.properties?.DENOM || 'Area Protetta / Parco';
        layer.bindPopup(`<strong>🌲 ${name}</strong>`);
      }
    }).addTo(activeMap);

    btn.dataset.active = '1';
    btn.style.background = 'linear-gradient(180deg, #4b6e42 0%, #375330 100%)';
    btn.style.borderColor = '#e6b83a';
    btn.querySelector('span:last-child').textContent = 'Parchi: ON';
  }

  async function toggleConfiniOverlay(btn) {
    if (!activeMap || !window.L) return;
    if (confiniLayer) {
      activeMap.removeLayer(confiniLayer);
      confiniLayer = null;
      btn.dataset.active = '0';
      btn.style.background = 'rgba(26,36,27,0.94)';
      btn.style.borderColor = '#344636';
      btn.querySelector('span:last-child').textContent = 'Confini: OFF';
      return;
    }

    btn.querySelector('span:last-child').textContent = 'Confini...';
    if (!cachedConfiniData) {
      cachedConfiniData = await loadLocalGeoJson(
        [
          './data/confini_amministrativi.geojson',
          './data/confini_comunali.geojson',
          './data/confini_provinciali.geojson',
          './data/confini_regionali.geojson',
          './data/regioni_italia.geojson',
          './data/province_italia.geojson',
          './data/comuni_campania.geojson',
          './data/comuni_italia.geojson',
          './data/regioni.geojson',
          './data/province.geojson',
          './data/comuni.geojson',
          './data/confini.geojson',
          './data/limits_IT_regions.geojson',
          './data/limits_IT_provinces.geojson',
          './data/limits_IT_municipalities.geojson',
          './regioni_italia.geojson',
          './regioni.geojson',
          './province.geojson',
          './comuni.geojson',
          './confini.geojson'
        ],
        ['confini', 'regioni', 'province', 'comuni', 'limits']
      );
    }

    if (!cachedConfiniData || !activeMap) {
      btn.querySelector('span:last-child').textContent = 'Confini: N/D';
      return;
    }

    confiniLayer = window.L.geoJSON(cachedConfiniData, {
      style: {
        color: '#f59e0b',
        weight: 2.2,
        dashArray: '5, 5',
        fillOpacity: 0
      },
      onEachFeature: (feature, layer) => {
        const p = feature?.properties || {};
        const name = p.COMUNE || p.DEN_CM || p.DEN_UTS || p.DEN_PROV || p.DEN_REG || p.reg_name || p.prov_name || p.name || 'Confine Amministrativo';
        layer.bindPopup(`<strong>🗺️ ${name}</strong>`);
      }
    }).addTo(activeMap);

    btn.dataset.active = '1';
    btn.style.background = 'linear-gradient(180deg, #4b6e42 0%, #375330 100%)';
    btn.style.borderColor = '#e6b83a';
    btn.querySelector('span:last-child').textContent = 'Confini: ON';
  }

  function closeGeologyModal() {
    parchiLayer = null;
    confiniLayer = null;
    labelsLayer = null;
    if (activeMap) {
      try {
        activeMap.remove();
      } catch {
        // ignore cleanup error
      }
      activeMap = null;
    }
    const existing = document.getElementById('st-geology-modal-overlay');
    if (existing) existing.remove();
  }

  function openGeologyModal() {
    closeGeologyModal();

    const target = resolveTargetCoords();
    const speciesSel = document.getElementById('truffle-forecast-species');
    const spLabel = speciesSel && speciesSel.selectedOptions && speciesSel.selectedOptions.length > 0
      ? String(speciesSel.selectedOptions.item(0).textContent || '').trim()
      : 'Specie selezionata';
    const spLow = spLabel.toLowerCase();

    const regionKey = detectRegionFromCoords(target.lat, target.lon) || 'campania';
    const regionInfo = REGION_BBOX[regionKey];
    const cachedRegions = readJSON(GEOLOGY_REGIONS_KEY, []);
    const isRegionCached = cachedRegions.includes(regionKey);

    const overlay = document.createElement('div');
    overlay.id = 'st-geology-modal-overlay';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'width:100vw',
      'height:100vh',
      'z-index:2147483640',
      'background:#0b140e',
      'display:flex',
      'flex-direction:column',
      'overflow:hidden',
      'color:#f1f5f9'
    ].join(';');

    const legendHtml = GEO_LEGEND.map((item) => {
      const isMatch = item.speciesKeys.some((k) => spLow.includes(k));
      const badges = item.speciesList.map((spName) => {
        const activeBadge = spLow.includes(spName.toLowerCase().split('/')[0].trim());
        const badgeStyle = activeBadge
          ? 'background:rgba(230,184,58,0.28);border:1px solid #e6b83a;color:#fde047;'
          : 'background:rgba(255,255,255,0.08);border:1px solid rgba(148,163,184,0.3);color:#e2e8f0;';
        return '<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:0.74rem;font-weight:700;margin:2px 4px 0 0;' + badgeStyle + '">' + (activeBadge ? '★ ' : '') + spName + '</span>';
      }).join('');

      const rowStyle = isMatch
        ? 'background:rgba(212,175,55,0.14);border:1px solid rgba(212,175,55,0.5);'
        : 'background:rgba(255,255,255,0.03);border:1px solid rgba(148,163,184,0.15);';

      return (
        '<div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:8px;padding:7px 8px;border-radius:8px;font-size:0.8rem;line-height:1.35;' + rowStyle + '">' +
          '<span style="width:14px;height:14px;border-radius:4px;background:' + item.color + ';flex-shrink:0;margin-top:2px;border:1px solid rgba(255,255,255,0.45);"></span>' +
          '<div style="flex:1;">' +
            '<div style="font-weight:700;color:#f8fafc;">' + item.title + '</div>' +
            '<div style="color:#cbd5e1;margin-bottom:4px;">' + item.desc + '</div>' +
            '<div><span style="font-size:0.72rem;color:#94a3b8;margin-right:4px;">Specie adatte:</span>' + badges + '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    overlay.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:linear-gradient(180deg,#1a241b 0%,#141c15 100%);border-bottom:1px solid #344636;flex-shrink:0;">
        <div style="min-width:0;flex:1;">
          <div style="font-weight:700;font-size:0.92rem;color:#e6b83a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Carta Geologica · ${target.title}</div>
          <div style="font-size:0.74rem;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Specie: <strong style="color:#fef08a;">${spLabel}</strong></div>
        </div>
        <button type="button" id="st-geology-modal-close" style="background:rgba(165,68,56,0.92);border:1px solid rgba(239,68,68,0.65);color:#fecaca;border-radius:10px;padding:7px 12px;font-weight:700;font-size:0.82rem;cursor:pointer;flex-shrink:0;">✕ Chiudi</button>
      </div>

      <div style="position:relative;flex:1;width:100%;height:100%;">
        <div id="st-geology-leaflet-box" style="position:absolute;inset:0;width:100%;height:100%;background:#13261b;"></div>

        <div style="position:absolute;top:10px;right:10px;z-index:1000;display:flex;flex-direction:column;gap:7px;">
          <button type="button" id="st-geo-btn-parchi" data-active="0" style="display:inline-flex;align-items:center;gap:6px;padding:8px 11px;border-radius:11px;background:rgba(26,36,27,0.94);border:1px solid #344636;color:#f8fafc;font-weight:700;font-size:0.78rem;box-shadow:0 3px 10px rgba(0,0,0,0.35);cursor:pointer;">
            <span style="color:#e6b83a;display:inline-flex;">${SVG_ICONS.parchi}</span>
            <span>Parchi: OFF</span>
          </button>
          <button type="button" id="st-geo-btn-confini" data-active="0" style="display:inline-flex;align-items:center;gap:6px;padding:8px 11px;border-radius:11px;background:rgba(26,36,27,0.94);border:1px solid #344636;color:#f8fafc;font-weight:700;font-size:0.78rem;box-shadow:0 3px 10px rgba(0,0,0,0.35);cursor:pointer;">
            <span style="color:#e6b83a;display:inline-flex;">${SVG_ICONS.confini}</span>
            <span>Confini: OFF</span>
          </button>
          <button type="button" id="st-geo-btn-labels" data-active="1" style="display:inline-flex;align-items:center;gap:6px;padding:8px 11px;border-radius:11px;background:linear-gradient(180deg,#4b6e42 0%,#375330 100%);border:1px solid #e6b83a;color:#f8fafc;font-weight:700;font-size:0.78rem;box-shadow:0 3px 10px rgba(0,0,0,0.35);cursor:pointer;">
            <span style="color:#e6b83a;display:inline-flex;">${SVG_ICONS.labels}</span>
            <span>Nomi Comuni: ON</span>
          </button>
          <button type="button" id="st-geo-btn-legend" style="display:inline-flex;align-items:center;gap:6px;padding:8px 11px;border-radius:11px;background:linear-gradient(180deg,#283529 0%,#1f2a20 100%);border:1px solid #e6b83a;color:#fef08a;font-weight:700;font-size:0.78rem;box-shadow:0 3px 10px rgba(0,0,0,0.35);cursor:pointer;">
            <span style="color:#e6b83a;display:inline-flex;">${SVG_ICONS.legend}</span>
            <span>Legenda</span>
          </button>
        </div>

        <div id="st-geology-legend-drawer" style="display:none;position:absolute;left:10px;right:10px;bottom:62px;z-index:1001;max-height:58vh;overflow-y:auto;background:rgba(15,28,20,0.97);border:1px solid #e6b83a;border-radius:14px;padding:12px;box-shadow:0 12px 32px rgba(0,0,0,0.72);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-weight:700;font-size:0.88rem;color:#e6b83a;">Legenda Terreni & Specie Vocate</span>
            <button type="button" id="st-geo-legend-close" style="background:#243025;border:1px solid #344636;color:#e8ede8;border-radius:8px;padding:4px 9px;font-size:0.76rem;font-weight:700;cursor:pointer;">Chiudi</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;padding:6px 8px;border-radius:8px;background:rgba(22,101,52,0.28);border:1px solid rgba(74,222,128,0.35);font-size:0.76rem;">
            <span id="st-geology-offline-badge" style="color:${isRegionCached ? '#86efac' : '#fde047'};font-weight:700;">
              ${isRegionCached ? `✓ Geologia ${regionInfo.label} offline` : `Geologia ${regionInfo.label}: online`}
            </span>
            <button type="button" id="st-geology-download-region-btn" style="background:#243025;border:1px solid #e6b83a;color:#e6b83a;border-radius:7px;padding:4px 8px;font-weight:700;font-size:0.74rem;cursor:pointer;">
              ${isRegionCached ? 'Aggiorna' : 'Salva'} ${regionInfo.label} offline
            </button>
          </div>
          ${legendHtml}
          <div style="font-size:0.72rem;color:#94a3b8;">Fonte: Servizio Geologico d’Italia – ISPRA (1:100.000).</div>
        </div>

        <div style="position:absolute;left:10px;right:10px;bottom:10px;z-index:1000;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:rgba(26,36,27,0.94);border:1px solid #344636;font-size:0.78rem;box-shadow:0 4px 12px rgba(0,0,0,0.4);">
          <label for="st-geology-opacity" style="white-space:nowrap;font-weight:700;color:#e8ede8;">Geologia:</label>
          <input id="st-geology-opacity" type="range" min="0.15" max="1" step="0.05" value="0.62" style="flex:1;accent-color:#e6b83a;" />
          <span id="st-geology-opacity-val" style="min-width:34px;text-align:right;color:#e6b83a;font-weight:700;">62%</span>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById('st-geology-modal-close')?.addEventListener('click', closeGeologyModal);
    const legendDrawer = document.getElementById('st-geology-legend-drawer');
    document.getElementById('st-geo-btn-legend')?.addEventListener('click', () => {
      if (!legendDrawer) return;
      legendDrawer.style.display = legendDrawer.style.display === 'none' ? 'block' : 'none';
    });
    document.getElementById('st-geo-legend-close')?.addEventListener('click', () => {
      if (legendDrawer) legendDrawer.style.display = 'none';
    });

    const btnParchi = document.getElementById('st-geo-btn-parchi');
    btnParchi?.addEventListener('click', () => toggleParchiOverlay(btnParchi));

    const btnConfini = document.getElementById('st-geo-btn-confini');
    btnConfini?.addEventListener('click', () => toggleConfiniOverlay(btnConfini));

    const dlBtn = document.getElementById('st-geology-download-region-btn');
    const badgeEl = document.getElementById('st-geology-offline-badge');
    dlBtn?.addEventListener('click', () => {
      triggerMultipleRegionsGeologyDownload([regionKey], badgeEl);
    });

    const hideDuplicateStyle = document.createElement('style');
    hideDuplicateStyle.textContent = [
      '#st-geology-leaflet-box .leaflet-bottom.leaflet-left { display: none !important; }',
      '.st-geology-top-labels { mix-blend-mode: multiply; }',
      '.st-geology-top-labels img { filter: contrast(1.45) brightness(0.95); }'
    ].join('\n');
    overlay.appendChild(hideDuplicateStyle);

    if (window.L) {
      const mapEl = document.getElementById('st-geology-leaflet-box');
      activeMap = window.L.map(mapEl, { zoomControl: true }).setView([target.lat, target.lon], target.zoom);

      // Pane dedicata ai toponimi della base OpenTopoMap SOPRA lo strato geologico (senza alcuna chiamata API esterna)
      activeMap.createPane('stTopLabelsPane');
      activeMap.getPane('stTopLabelsPane').style.zIndex = 650;
      activeMap.getPane('stTopLabelsPane').style.pointerEvents = 'none';

      window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        attribution: '&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap'
      }).addTo(activeMap);

      const ispraLayer = createCachedIspraLayer(0.62).addTo(activeMap);

      // Replica sopra la geologia le stesse tessere già presenti in cache locale di OpenTopoMap in fusione multiply per far emergere scritte e strade senza API
      labelsLayer = window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        opacity: 0.42,
        pane: 'stTopLabelsPane',
        className: 'st-geology-top-labels',
        attribution: ''
      }).addTo(activeMap);

      const btnLabels = document.getElementById('st-geo-btn-labels');
      btnLabels?.addEventListener('click', () => {
        if (!activeMap) return;
        if (labelsLayer) {
          activeMap.removeLayer(labelsLayer);
          labelsLayer = null;
          btnLabels.style.background = 'rgba(26,36,27,0.94)';
          btnLabels.style.borderColor = '#344636';
          btnLabels.querySelector('span:last-child').textContent = 'Nomi Comuni: OFF';
        } else {
          labelsLayer = window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
            maxZoom: 17,
            opacity: 0.42,
            pane: 'stTopLabelsPane',
            className: 'st-geology-top-labels',
            attribution: ''
          }).addTo(activeMap);
          btnLabels.style.background = 'linear-gradient(180deg,#4b6e42 0%,#375330 100%)';
          btnLabels.style.borderColor = '#e6b83a';
          btnLabels.querySelector('span:last-child').textContent = 'Nomi Comuni: ON';
        }
      });

      const marker = window.L.circleMarker([target.lat, target.lon], {
        radius: 8,
        color: '#e6b83a',
        weight: 2.5,
        fillColor: '#16a34a',
        fillOpacity: 0.9
      }).addTo(activeMap).bindPopup(`<strong>${target.title}</strong><br>${spLabel}`).openPopup();

      if (target.isGps && 'geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const liveLat = pos.coords.latitude;
            const liveLon = pos.coords.longitude;
            writeJSON('smarttruffle_last_gps', { lat: liveLat, lon: liveLon, ts: Date.now() });
            if (activeMap) {
              activeMap.setView([liveLat, liveLon], 14);
              marker.setLatLng([liveLat, liveLon]);
            }
          },
          () => { /* mantiene ultimo GPS salvato se permesso negato */ },
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
        );
      }

      const slider = document.getElementById('st-geology-opacity');
      const valLabel = document.getElementById('st-geology-opacity-val');
      slider?.addEventListener('input', () => {
        const op = parseFloat(slider.value);
        ispraLayer.setOpacity(op);
        if (valLabel) valLabel.textContent = `${Math.round(op * 100)}%`;
      });

      setTimeout(() => {
        if (activeMap) activeMap.invalidateSize();
      }, 150);
    }
  }

  function setupOfflineMapRegionHook() {
    document.addEventListener('click', (e) => {
      const btn = e.target?.closest('button');
      if (!btn) return;
      const activeView = document.getElementById('active-module-view');
      if (!activeView || activeView.dataset.activeModule !== 'mappa_offline') return;

      const txt = (btn.textContent || '').toLowerCase();
      if (!txt.includes('scarica') && !txt.includes('avvia') && !txt.includes('download')) return;

      let detectedKeys = detectAllSelectedRegions(activeView);
      if (!detectedKeys.length) {
        const single = detectRegionKeyFromText(btn.textContent || '');
        if (single) detectedKeys = [single];
      }
      if (!detectedKeys.length) return;

      let statusBanner = activeView.querySelector('#st-geology-offline-sync-banner');
      if (!statusBanner) {
        statusBanner = document.createElement('div');
        statusBanner.id = 'st-geology-offline-sync-banner';
        statusBanner.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:9px;background:rgba(22,101,52,0.28);border:1px solid rgba(74,222,128,0.4);color:#bbf7d0;font-size:0.8rem;font-weight:600;';
        btn.parentElement?.appendChild(statusBanner);
      }

      triggerMultipleRegionsGeologyDownload(detectedKeys, statusBanner);
    }, true);
  }

  function injectGeologyButton() {
    const speciesSel = document.getElementById('truffle-forecast-species');
    if (!speciesSel) return;

    const root = document.getElementById('active-module-view') || document.body;
    const cards = Array.from(root.querySelectorAll('.module-card'));
    if (!cards.length) return;

    const targetCard =
      cards.find((c) => (c.querySelector('h3')?.textContent || '').includes('Parametri previsione')) || cards.at(0);
    if (!targetCard) return;

    if (targetCard.querySelector('#st-forecast-open-geology-btn')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'st-forecast-open-geology-btn';
    btn.style.cssText = [
      'margin-top:9px',
      'width:100%',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'gap:8px',
      'padding:10px 12px',
      'border-radius:10px',
      'background:linear-gradient(135deg, rgba(22,101,52,0.55), rgba(20,83,45,0.75))',
      'border:1px solid rgba(212,175,55,0.45)',
      'color:#f8fafc',
      'font-weight:700',
      'font-size:0.86rem',
      'cursor:pointer'
    ].join(';');
    btn.innerHTML = SVG_ICONS.map + '<span>Consulta Carta Geologica & Terreni qui</span>';
    btn.addEventListener('click', openGeologyModal);

    const soilBox = targetCard.querySelector('#st-forecast-soil-guide-box');
    if (soilBox && soilBox.parentNode === targetCard) {
      soilBox.insertAdjacentElement('afterend', btn);
    } else {
      targetCard.appendChild(btn);
    }
  }

  function scheduleBtn() {
    if (btnTimer) clearTimeout(btnTimer);
    btnTimer = setTimeout(injectGeologyButton, 180);
  }

  function init() {
    setupOfflineMapRegionHook();
    scheduleBtn();
    setInterval(injectGeologyButton, 1000);
    document.addEventListener('change', scheduleBtn, true);
    const obs = new MutationObserver(scheduleBtn);
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
