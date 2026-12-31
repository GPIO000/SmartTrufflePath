/**
 * SmartTrufflePath - Modulo Esplorazione Geologica & Segnaposti "Posti da Visitare"
 * File: js/map-geology-explore-poi.js (da copiare anche in public/js/map-geology-explore-poi.js)
 *
 * Funzionalità:
 * 1. Aggiunge un pulsante compatto sulla mappa principale per attivare/disattivare il layer
 *    geologico ISPRA 1:100.000 (cache-first offline 'smarttruffle-map-offline').
 * 2. Abilita la pressione prolungata (long-press ~650ms / tasto destro) sia sulla mappa
 *    principale che sulla mappa geologica per salvare "Posti da visitare in futuro".
 * 3. Visualizza i segnaposti futuri con un'icona SVG dedicata (pin azzurro/ambra con bussola/bandierina)
 *    e li salva direttamente nell'elenco principale `poi_list` in localStorage.
 */

(function () {
  'use strict';

  const GEOLOGY_CACHE_NAME = 'smarttruffle-map-offline';
  const ISPRA_WMS_URL = 'https://sinacloud.isprambiente.it/arcgisgeo/services/geo/SGI_ISPRA_geologia100K/MapServer/WMSServer';
  const ISPRA_LAYERS = '0';
  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const FUTURE_VISIT_MARKER = '🧭';
  const LONG_PRESS_DURATION_MS = 650;
  const MOVE_TOLERANCE_PX = 12;

  let mainMapRef = null;
  let mainGeologyLayer = null;
  let isMainGeologyActive = false;
  let mainGeologyOpacity = 0.68;
  let futureVisitLayerGroup = null;
  let lastLongPressHandled = { timestamp: 0, lat: 0, lng: 0 };

  // Icona SVG dedicata per i "Posti da visitare in futuro"
  const FUTURE_VISIT_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42" fill="none">
      <defs>
        <filter id="stVisitShadow" x="0" y="0" width="34" height="42" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.55"/>
        </filter>
      </defs>
      <path d="M17 2C9.82 2 4 7.82 4 15C4 24.25 17 38 17 38C17 38 30 24.25 30 15C30 7.82 24.18 2 17 2Z"
            fill="#0284c7" stroke="#facc15" stroke-width="2.2" filter="url(#stVisitShadow)"/>
      <circle cx="17" cy="14.5" r="7.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
      <polygon points="17,9 19.3,14.5 17,20 14.7,14.5" fill="#facc15"/>
      <circle cx="17" cy="14.5" r="1.4" fill="#ffffff"/>
    </svg>
  `.trim();

  function readPoiList() {
    try {
      const raw = localStorage.getItem(POI_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // Errore lettura localStorage
      return [];
    }
  }

  function writePoiList(list) {
    try {
      localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora errori di quota storage
    }
  }

  function formatDisplayDate(isoString) {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function latLngToMercator(lat, lng) {
    const x = (lng * 20037508.34) / 180;
    let y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / (Math.PI / 180);
    y = (y * 20037508.34) / 180;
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

  /**
   * Crea o riutilizza il layer geologico ISPRA cache-first
   */
  function getOrCreateMainGeologyLayer() {
    if (mainGeologyLayer) return mainGeologyLayer;

    if (window.SmartTruffleGeologyMap && typeof window.SmartTruffleGeologyMap.createCachedIspraLayer === 'function') {
      mainGeologyLayer = window.SmartTruffleGeologyMap.createCachedIspraLayer(mainGeologyOpacity);
      return mainGeologyLayer;
    }

    const L = window.L;
    const CachedWms = L.TileLayer.extend({
      createTile: function (coords, done) {
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');
        tile.crossOrigin = 'anonymous';

        const bbox3857 = tileToMercatorBbox(coords.x, coords.y, coords.z);
        const tileUrl = buildIspraWmsUrl(bbox3857);

        const loadNet = () => {
          tile.onload = () => done(null, tile);
          tile.onerror = (err) => done(err, tile);
          tile.src = tileUrl;
        };

        if (!('caches' in window)) {
          loadNet();
          return tile;
        }

        caches
          .open(GEOLOGY_CACHE_NAME)
          .then((cache) => cache.match(tileUrl))
          .then((cached) => {
            if (cached) {
              return cached.blob().then((blob) => {
                const objUrl = URL.createObjectURL(blob);
                tile.onload = () => {
                  URL.revokeObjectURL(objUrl);
                  done(null, tile);
                };
                tile.onerror = (err) => {
                  URL.revokeObjectURL(objUrl);
                  done(err, tile);
                };
                tile.src = objUrl;
              });
            }
            loadNet();
            return null;
          })
          .catch(() => {
            // Fallback su rete se Cache API non risponde
            loadNet();
          });

        return tile;
      }
    });

    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    mainGeologyLayer = new CachedWms('', {
      opacity: mainGeologyOpacity,
      tileSize: 256,
      updateWhenIdle: false,
      updateWhenZooming: false,
      keepBuffer: 4,
      minZoom: 6,
      maxZoom: 18,
      maxNativeZoom: isOffline ? 12 : 13
    });

    return mainGeologyLayer;
  }

  /**
   * Crea l'icona Leaflet DivIcon con l'SVG dedicato per i posti da visitare
   */
  function createFutureVisitDivIcon() {
    const L = window.L;
    return L.divIcon({
      className: 'st-future-visit-svg-icon',
      html: FUTURE_VISIT_SVG,
      iconSize: [34, 42],
      iconAnchor: [17, 40],
      popupAnchor: [0, -36]
    });
  }

  /**
   * Disegna/aggiorna tutti i marker "Posto da visitare" su una mappa Leaflet
   */
  function renderFutureVisitMarkersOnMap(mapInstance) {
    const L = window.L;
    if (!mapInstance || !L) return;

    if (!mapInstance._stFutureVisitGroup) {
      mapInstance._stFutureVisitGroup = L.layerGroup().addTo(mapInstance);
    }

    const group = mapInstance._stFutureVisitGroup;
    group.clearLayers();

    const pois = readPoiList();
    const icon = createFutureVisitDivIcon();

    pois.forEach((poi) => {
      if (!poi || poi.type !== FUTURE_VISIT_TYPE) return;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const marker = L.marker([lat, lng], { icon });
      const title = escapeHtml(poi.note || 'Posto da visitare');
      const altText = Number.isFinite(Number(poi.altitude)) ? `<br><small>⛰️ Quota: ${Math.round(Number(poi.altitude))} m</small>` : '';
      const dateText = poi.date ? `<br><small>📅 ${escapeHtml(poi.date)}</small>` : '';

      marker.bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:170px;">
          <strong style="color:#0284c7;">🧭 Posto da visitare</strong><br>
          <span>${title}</span>
          ${altText}
          ${dateText}
          <br><small style="color:#64748b;">Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}</small>
        </div>
      `);

      marker.addTo(group);
    });
  }

  function refreshAllMapsFutureMarkers() {
    if (mainMapRef) {
      renderFutureVisitMarkersOnMap(mainMapRef);
    }
    const geoBox = document.getElementById('st-geology-leaflet-box');
    if (geoBox && geoBox._leaflet_map_ref) {
      renderFutureVisitMarkersOnMap(geoBox._leaflet_map_ref);
    }
  }

  /**
   * Salva un nuovo punto "Posto da visitare in futuro" nell'elenco principale `poi_list`
   */
  function saveFutureVisitPoi(lat, lng, customNote) {
    const nowIso = new Date().toISOString();
    const cleanNote = (customNote || '').trim() || `Da visitare (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    const formattedNote = cleanNote.toLowerCase().includes('da visitare')
      ? cleanNote
      : `${cleanNote} — Da visitare`;

    const newPoi = {
      id: `poi-visit-${Date.now()}`,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      note: formattedNote,
      savedAt: nowIso,
      date: formatDisplayDate(nowIso),
      marker: FUTURE_VISIT_MARKER,
      type: FUTURE_VISIT_TYPE
    };

    const currentList = readPoiList();
    currentList.push(newPoi);
    writePoiList(currentList);

    refreshAllMapsFutureMarkers();
    showToast(`🧭 "${cleanNote}" salvato nell'elenco POI!`);
    return newPoi;
  }

  function showToast(message) {
    let toast = document.getElementById('st-explore-poi-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'st-explore-poi-toast';
      toast.style.cssText = [
        'position: fixed',
        'bottom: 84px',
        'left: 50%',
        'transform: translateX(-50%)',
        'z-index: 100005',
        'background: #0f172a',
        'color: #f8fafc',
        'border: 1px solid #38bdf8',
        'border-radius: 10px',
        'padding: 10px 16px',
        'font-family: system-ui, -apple-system, sans-serif',
        'font-size: 13px',
        'font-weight: 700',
        'box-shadow: 0 10px 24px rgba(0,0,0,0.5)',
        'max-width: 90vw',
        'text-align: center'
      ].join(';');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = 'block';
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
      toast.style.display = 'none';
    }, 3200);
  }

  /**
   * Modale compatta per inserire il nome del posto da visitare alla pressione prolungata
   */
  function openFutureVisitDialog(lat, lng) {
    const now = Date.now();
    const isDuplicate =
      now - lastLongPressHandled.timestamp < 1500 &&
      Math.abs(lastLongPressHandled.lat - lat) < 0.00002 &&
      Math.abs(lastLongPressHandled.lng - lng) < 0.00002;

    if (isDuplicate) return;
    lastLongPressHandled = { timestamp: now, lat, lng };

    const existing = document.getElementById('st-future-visit-dialog');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'st-future-visit-dialog';
    overlay.style.cssText = [
      'position: fixed',
      'inset: 0',
      'z-index: 100002',
      'background: rgba(0, 0, 0, 0.65)',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 16px',
      'font-family: system-ui, -apple-system, sans-serif'
    ].join(';');

    overlay.innerHTML = `
      <div style="background:#161d16;border:1px solid #38bdf8;border-radius:16px;padding:18px;width:100%;max-width:360px;box-shadow:0 18px 40px rgba(0,0,0,0.75);color:#f8fafc;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
          <div style="width:28px;height:34px;flex-shrink:0;">${FUTURE_VISIT_SVG}</div>
          <div>
            <div style="font-size:15px;font-weight:700;color:#38bdf8;">Nuovo Posto da Visitare</div>
            <div style="font-size:11.5px;color:#94a3b8;">Lat: ${lat.toFixed(5)} · Lng: ${lng.toFixed(5)}</div>
          </div>
        </div>
        <label for="st-visit-note-input" style="display:block;font-size:12.5px;color:#cbd5e1;margin-bottom:6px;">
          Nome zona o riferimento (verrà aggiunto all'elenco POI):
        </label>
        <input id="st-visit-note-input" type="text" placeholder="Es. Vallone querce / Costa sud..."
               style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:14px;margin-bottom:14px;">
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="st-visit-cancel-btn"
                  style="padding:9px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:700;font-size:13px;cursor:pointer;">
            Annulla
          </button>
          <button type="button" id="st-visit-save-btn"
                  style="padding:9px 16px;border-radius:10px;border:1px solid #38bdf8;background:#0284c7;color:#ffffff;font-weight:700;font-size:13px;cursor:pointer;">
            Salva nei POI
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const inputEl = document.getElementById('st-visit-note-input');
    const cancelBtn = document.getElementById('st-visit-cancel-btn');
    const saveBtn = document.getElementById('st-visit-save-btn');

    if (inputEl) {
      setTimeout(() => inputEl.focus(), 40);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveFutureVisitPoi(lat, lng, inputEl.value);
          overlay.remove();
        }
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => overlay.remove());
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        saveFutureVisitPoi(lat, lng, inputEl ? inputEl.value : '');
        overlay.remove();
      });
    }
  }

  /**
   * Collega la pressione prolungata (touch ~650ms + contextmenu desktop) a una mappa Leaflet
   */
  function attachLongPressHandler(mapInstance) {
    if (!mapInstance || mapInstance._stLongPressAttached) return;
    mapInstance._stLongPressAttached = true;

    const container = mapInstance.getContainer();
    if (!container) return;

    let pressTimer = null;
    let startPoint = null;

    const clearPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      startPoint = null;
    };

    container.addEventListener(
      'touchstart',
      (e) => {
        if (!e.touches || e.touches.length !== 1) {
          clearPress();
          return;
        }
        const touch = e.touches[0];
        const rect = container.getBoundingClientRect();
        startPoint = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top
        };

        pressTimer = setTimeout(() => {
          if (!startPoint) return;
          const latlng = mapInstance.containerPointToLatLng([startPoint.x, startPoint.y]);
          clearPress();
          if (latlng) {
            openFutureVisitDialog(latlng.lat, latlng.lng);
          }
        }, LONG_PRESS_DURATION_MS);
      },
      { passive: true }
    );

    container.addEventListener(
      'touchmove',
      (e) => {
        if (!startPoint || !e.touches || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const rect = container.getBoundingClientRect();
        const dx = touch.clientX - rect.left - startPoint.x;
        const dy = touch.clientY - rect.top - startPoint.y;
        if (dx * dx + dy * dy > MOVE_TOLERANCE_PX * MOVE_TOLERANCE_PX) {
          clearPress();
        }
      },
      { passive: true }
    );

    container.addEventListener('touchend', clearPress, { passive: true });
    container.addEventListener('touchcancel', clearPress, { passive: true });

    // Supporto anche su desktop/browser tramite tasto destro (contextmenu) sulla mappa geologica
    if (container.id === 'st-geology-leaflet-box') {
      mapInstance.on('contextmenu', (e) => {
        if (e && e.latlng) {
          openFutureVisitDialog(e.latlng.lat, e.latlng.lng);
        }
      });
    }
  }

  /**
   * Aggiunge il pulsante di attivazione Geologia ISPRA sulla mappa principale
   */
  function attachGeologyToggleToMainMap(mapInstance) {
    const L = window.L;
    if (!mapInstance || !L || mapInstance._stMainGeologyControlAdded) return;

    const container = mapInstance.getContainer();
    if (!container || container.id === 'st-geology-leaflet-box') return;

    mapInstance._stMainGeologyControlAdded = true;
    mainMapRef = mapInstance;

    const GeologyControl = L.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        const wrapper = L.DomUtil.create('div', 'st-main-geo-control-wrap');
        wrapper.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:6px;margin-top:6px;';

        const btn = L.DomUtil.create('button', '', wrapper);
        btn.type = 'button';
        btn.id = 'st-main-map-geology-btn';
        btn.innerHTML = '🪨 Geologia: OFF';
        btn.style.cssText = [
          'background: rgba(22, 29, 22, 0.94)',
          'color: #f3f4f6',
          'border: 1px solid #4b5563',
          'border-radius: 10px',
          'padding: 8px 12px',
          'font-size: 12.5px',
          'font-weight: 700',
          'cursor: pointer',
          'box-shadow: 0 3px 10px rgba(0,0,0,0.45)'
        ].join(';');

        const opacityBox = L.DomUtil.create('div', '', wrapper);
        opacityBox.style.cssText = [
          'display: none',
          'align-items: center',
          'gap: 6px',
          'background: rgba(22, 29, 22, 0.94)',
          'border: 1px solid #3f4d3f',
          'border-radius: 8px',
          'padding: 5px 8px',
          'color: #facc15',
          'font-size: 11px',
          'font-weight: 700'
        ].join(';');
        opacityBox.innerHTML = `
          <span>Opacità</span>
          <input type="range" min="0.2" max="1" step="0.05" value="${mainGeologyOpacity}" style="width:74px;accent-color:#facc15;">
        `;

        const slider = opacityBox.querySelector('input');

        L.DomEvent.disableClickPropagation(wrapper);

        btn.addEventListener('click', () => {
          isMainGeologyActive = !isMainGeologyActive;
          const layer = getOrCreateMainGeologyLayer();

          if (isMainGeologyActive) {
            if (!mapInstance.hasLayer(layer)) {
              layer.addTo(mapInstance);
            }
            btn.innerHTML = '🪨 Geologia: ON';
            btn.style.background = '#14532d';
            btn.style.color = '#4ade80';
            btn.style.borderColor = '#22c55e';
            opacityBox.style.display = 'flex';
          } else {
            if (mapInstance.hasLayer(layer)) {
              mapInstance.removeLayer(layer);
            }
            btn.innerHTML = '🪨 Geologia: OFF';
            btn.style.background = 'rgba(22, 29, 22, 0.94)';
            btn.style.color = '#f3f4f6';
            btn.style.borderColor = '#4b5563';
            opacityBox.style.display = 'none';
          }
        });

        if (slider) {
          slider.addEventListener('input', (e) => {
            mainGeologyOpacity = parseFloat(e.target.value);
            if (mainGeologyLayer) {
              mainGeologyLayer.setOpacity(mainGeologyOpacity);
            }
          });
        }

        return wrapper;
      }
    });

    mapInstance.addControl(new GeologyControl());
    renderFutureVisitMarkersOnMap(mapInstance);
    attachLongPressHandler(mapInstance);
  }

  /**
   * Aggancia automaticamente sia la mappa principale che la modale geologica
   */
  function registerLeafletHooks() {
    if (!window.L || !window.L.Map || window.L.Map._stExplorePoiHooked) return false;
    window.L.Map._stExplorePoiHooked = true;

    window.L.Map.addInitHook(function () {
      const mapRef = this;
      setTimeout(() => {
        const container = mapRef.getContainer();
        if (container && container.id === 'st-geology-leaflet-box') {
          container._leaflet_map_ref = mapRef;
          renderFutureVisitMarkersOnMap(mapRef);
          attachLongPressHandler(mapRef);
        } else {
          attachGeologyToggleToMainMap(mapRef);
        }
      }, 60);
    });

    return true;
  }

  // Intercetta modifiche esterne a `poi_list` (es. eliminazioni dall'elenco POI) per aggiornare i marker
  function hookStorageSync() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stExplorePoiSyncHooked) return;

    const wrapped = function (key) {
      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY) {
        setTimeout(refreshAllMapsFutureMarkers, 80);
      }
    };
    wrapped._stExplorePoiSyncHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    hookStorageSync();
    if (!registerLeafletHooks()) {
      const timer = setInterval(() => {
        if (registerLeafletHooks()) {
          clearInterval(timer);
        }
      }, 100);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.SmartTruffleExplorePoi = {
    saveFutureVisitPoi,
    openFutureVisitDialog,
    refreshMarkers: refreshAllMapsFutureMarkers,
    getFutureVisitSvg: () => FUTURE_VISIT_SVG
  };
})();
