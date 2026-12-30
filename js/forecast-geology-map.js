/**
 * SmartTrufflePath - Mappa Geologica Full-Screen ISPRA, Parchi/Confini & Cache Offline
 */
(function () {
  'use strict';

  const ISPRA_WMS_100K = 'https://isprambiente.it';
  const GEOLOGY_CACHE_NAME = 'smarttruffle-geology-offline';
  const GEOLOGY_REGIONS_KEY = 'smarttruffle_geology_cached_regions';
  const PROXY_SELECT_ID = 'st-truffle-forecast-location-proxy';
  const NATIVE_SELECT_ID = 'truffle-forecast-location';

  const REGION_BBOX = {
    campania: { label: 'Campania', minLat: 39.98, maxLat: 41.52, minLon: 13.75, maxLon: 15.82 },
    molise: { label: 'Molise', minLat: 41.35, maxLat: 42.08, minLon: 13.92, maxLon: 15.18 },
    abruzzo: { label: 'Abruzzo', minLat: 41.68, maxLat: 42.90, minLon: 13.02, maxLon: 14.78 },
    lazio: { label: 'Lazio', minLat: 41.18, maxLat: 42.85, minLon: 11.45, maxLon: 14.03 },
    puglia: { label: 'Puglia', minLat: 39.78, maxLat: 42.22, minLon: 14.92, maxLon: 18.52 },
    basilicata: { label: 'Basilicata', minLat: 39.88, maxLat: 41.15, minLon: 15.32, maxLon: 16.88 },
    calabria: { label: 'Calabria', minLat: 37.90, maxLat: 40.15, minLon: 15.62, maxLon: 17.22 },
    umbria: { label: 'Umbria', minLat: 42.36, maxLat: 43.62, minLon: 11.88, maxLon: 13.28 },
    marche: { label: 'Marche', minLat: 42.68, maxLat: 43.98, minLon: 12.18, maxLon: 13.92 },
    toscana: { label: 'Toscana', minLat: 42.22, maxLat: 44.48, minLon: 9.68, maxLon: 12.42 },
    emilia: { label: 'Emilia-Romagna', minLat: 43.73, maxLat: 45.14, minLon: 9.19, maxLon: 12.76 },
    piemonte: { label: 'Piemonte', minLat: 44.06, maxLat: 46.46, minLon: 6.62, maxLon: 9.22 },
    lombardia: { label: 'Lombardia', minLat: 44.68, maxLat: 46.64, minLon: 8.49, maxLon: 11.43 },
    veneto: { label: 'Veneto', minLat: 44.79, maxLat: 46.68, minLon: 10.62, maxLon: 13.10 },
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
  const ISPRA_WMS_URL = 'https://isprambiente.it';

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
    legend: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>'
  };

  let activeMap = null;
  let parchiLayer = null;
  let confiniLayer = null;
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

  async function loadFirstAvailableGeoJson(paths) {
    for (let i = 0; i < paths.length; i += 1) {
      try {
        const res = await fetch(paths[i]);
        if (res.ok) return await res.json();
      } catch {
        // try next path
      }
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
      if (p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon || p.lng))) {
        return {
          lat: Number(p.lat),
          lon: Number(p.lon ?? p.lng),
          zoom: 14,
          title: p.name || label || 'Postazione Tartufaia'
        };
      }
    }

    const low = label.toLowerCase();
    for (const [k, coords] of Object.entries(GENERIC_COORDS)) {
      if (low.includes(k)) {
        return {
          lat: coords.lat,
          lon: coords.lon,
          zoom: coords.zoom,
          title: label.split('·')[0].trim()
        };
      }
    }

    const lastGps = readJSON('smarttruffle_last_gps', null);
    if (lastGps && Number.isFinite(Number(lastGps.lat)) && Number.isFinite(Number(lastGps.lon))) {
      return {
        lat: Number(lastGps.lat),
        lon: Number(lastGps.lon),
        zoom: 13,
        title: label || 'Posizione GPS corrente'
      };
    }

    return { lat: 41.125, lon: 14.615, zoom: 11, title: label || 'Area di ricerca' };
  }

  function detectRegionKeyFromText(text) {
    const low = String(text || '').toLowerCase();
    if (!low) return null;
    if (low.includes('emilia')) return 'emilia';
    return Object.keys(REGION_BBOX).find((k) => low.includes(k)) || null;
  }

  function detectRegionFromCoords(lat, lon) {
    for (const [key, b] of Object.entries(REGION_BBOX)) {
      if (lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon) {
        return key;
      }
    }
    return null;
  }

  async function triggerRegionGeologyDownload(regionKey, statusEl) {
    const region = REGION_BBOX[regionKey];
    if (!region || isDownloadingGeo) return;
    isDownloadingGeo = true;

    try {
      const urls = collectBBoxTileUrls(region, [10, 11, 12]);
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.textContent = `Scaricamento Geologia ${region.label} (0/${urls.length})...`;
      }

      const saved = await downloadGeologyTiles(urls, (done, total) => {
        if (statusEl) {
          statusEl.textContent = `Geologia ${region.label}: ${done}/${total} tessere...`;
        }
      });

      const cachedList = readJSON(GEOLOGY_REGIONS_KEY, []);
      if (!cachedList.includes(regionKey)) {
        cachedList.push(regionKey);
        writeJSON(GEOLOGY_REGIONS_KEY, cachedList);
      }

      if (statusEl) {
        statusEl.textContent = `✓ Geologia ${region.label} offline (${saved} tessere)`;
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
                    .catch(() => {});
                }
              });
            }).catch(() => {});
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
      cachedParchiData = await loadFirstAvailableGeoJson([
        './data/parchi_nazionali_regionali.geojson',
        './data/parchi.geojson',
        './parchi_nazionali_regionali.geojson',
        './parchi.geojson'
      ]);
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
      cachedConfiniData = await loadFirstAvailableGeoJson([
        './data/regioni_italia.geojson',
        './data/confini_regionali.geojson',
        './regioni_italia.geojson',
        './confini_regionali.geojson'
      ]);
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
        const name = feature?.properties?.DEN_REG || feature?.properties?.reg_name || feature?.properties?.name || 'Confine Amministrativo';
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
        return `<span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:0.74rem;font-weight:700;margin:2px 4px 0 0;${
          activeBadge
            ? 'background:rgba(230,184,58,0.28);border:1px solid #e6b83a;color:#fde047;'
            : 'background:rgba(255,255,255,0.08);border:1px solid rgba(148,163,184,0.3);color:#e2e8f0;'
        }">${activeBadge ? '★ ' : ''}${spName}</span>`;
      }).join('');

      return `
        <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:8px;padding:7px 8px;border-radius:8px;font-size:0.8rem;line-height:1.35;${
          isMatch
            ? 'background:rgba(212,175,55,0.14);border:1px solid rgba(212,175,55,0.5);'
            : 'background:rgba(255,255,255,0.03);border:1px solid rgba(148,163,184,0.15);'
        }">
          <span style="width:14px;height:14px;border-radius:4px;background:${item.color};flex-shrink:0;margin-top:2px;border:1px solid rgba(255,255,255,0.45);"></span>
          <div style="flex:1;">
            <div style="font-weight:700;color:#f8fafc;">${item.title}</div>
            <div style="color:#cbd5e1;margin-bottom:4px;">${item.desc}</div>
            <div><span style="font-size:0.72rem;color:#94a3b8;margin-right:4px;">Specie adatte:</span>${badges}</div>
          </div>
        </div>
      `;
    }).join('');

