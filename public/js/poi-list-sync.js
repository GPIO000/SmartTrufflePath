/**
 * SmartTrufflePath - Modulo Dedicato Punti "Da visitare" e Sincronizzazione Elenco Principale
 * File: js/poi-list-sync.js (da copiare anche in public/js/poi-list-sync.js)
 *
 * Risolve il doppio punto visto nello screenshot:
 * - Quando tieni premuto sulla Carta Geologica, l'evento `contextmenu` / `pointerdown` si propagava
 *   anche al sottostante listener della mappa principale di `app.js` (che salvava un secondo punto
 *   con le coordinate del centro della mappa principale, es. 41.1556 / 14.3506 "Segnaposto generico"
 *   con il pin giallo, mentre il nostro salvava quello reale 41.1781 / 14.3506 con il pin azzurro/oro!).
 * - Ora:
 *   1. Blocca `stopPropagation` / `stopImmediatePropagation` quando il modale `#st-geology-fullscreen-modal`
 *      è aperto, impedendo ad `app.js` di creare il falso punto "Segnaposto generico".
 *   2. Ripulisce e converte automaticamente in `localStorage` eventuali residui con "Segnaposto generico"
 *      o pin giallo, e li unifica con il punto "Da visitare" reale.
 *   3. Mantiene l'icona SVG azzurra/oro e la navigazione immediata con `🎯 Vai` senza riavviare l'app.
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const SAFE_VALID_POI_MARKER = '📍';
  const FIXED_PREFIX = 'Da visitare';
  const SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';
  const SECONDARY_MODAL_ID = 'st-geology-fullscreen-modal';
  const LONG_PRESS_DURATION_MS = 650;
  const MOVE_TOLERANCE_PX = 14;
  const DUPLICATE_RADIUS_DEG = 0.0003; // ~30 metri

  let registeredMaps = [];
  let isMutatingListDom = false;
  let isDeduplicatingStorage = false;
  let syncDebounceTimer = null;
  let lastLongPressHandled = { timestamp: 0, lat: 0, lng: 0 };
  let activeNavLayer = null;
  let activeNavWatcherId = null;

  const sessionCreatedKeys = new Set();

  const FUTURE_VISIT_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42" fill="none">
      <defs>
        <filter id="stSyncVisitShadow" x="0" y="0" width="34" height="42" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.55"/>
        </filter>
      </defs>
      <path d="M17 2C9.82 2 4 7.82 4 15C4 24.25 17 38 17 38C17 38 30 24.25 30 15C30 7.82 24.18 2 17 2Z"
            fill="#0284c7" stroke="#facc15" stroke-width="2.2" filter="url(#stSyncVisitShadow)"/>
      <circle cx="17" cy="14.5" r="7.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
      <polygon points="17,9 19.3,14.5 17,20 14.7,14.5" fill="#facc15"/>
      <circle cx="17" cy="14.5" r="1.4" fill="#ffffff"/>
    </svg>
  `.trim();

  const FUTURE_VISIT_SVG_INLINE = `
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="26" viewBox="0 0 34 42" fill="none" style="vertical-align:middle;flex-shrink:0;">
      <path d="M17 2C9.82 2 4 7.82 4 15C4 24.25 17 38 17 38C17 38 30 24.25 30 15C30 7.82 24.18 2 17 2Z"
            fill="#0284c7" stroke="#facc15" stroke-width="2.4"/>
      <circle cx="17" cy="14.5" r="7.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>
      <polygon points="17,9 19.3,14.5 17,20 14.7,14.5" fill="#facc15"/>
      <circle cx="17" cy="14.5" r="1.4" fill="#ffffff"/>
    </svg>
  `.trim();

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === FUTURE_VISIT_TYPE) return true;
    const noteStr = String(poi.note || '').trim().toLowerCase();
    return noteStr.startsWith('da visitare');
  }

  function isSecondaryGeologyMap(mapInstance) {
    if (!mapInstance || typeof mapInstance.getContainer !== 'function') return false;
    const container = mapInstance.getContainer();
    return Boolean(container && container.id === SECONDARY_MAP_CONTAINER_ID);
  }

  function isSecondaryModalOpen() {
    const modal = document.getElementById(SECONDARY_MODAL_ID);
    const box = document.getElementById(SECONDARY_MAP_CONTAINER_ID);
    return Boolean((modal && modal.offsetParent !== null) || (box && box.offsetParent !== null));
  }

  function isCloseCoords(lat1, lng1, lat2, lng2) {
    const dLat = Math.abs(Number(lat1) - Number(lat2));
    const dLng = Math.abs(Number(lng1) - Number(lng2));
    if (!Number.isFinite(dLat) || !Number.isFinite(dLng)) return false;
    return dLat <= DUPLICATE_RADIUS_DEG && dLng <= DUPLICATE_RADIUS_DEG;
  }

  function getCoordKey(lat, lng) {
    return `${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
  }

  function areSamePlacePois(a, b) {
    if (!a || !b) return false;
    if (a.id && b.id && a.id === b.id) return true;

    const aVisit = isFutureVisitPoi(a);
    const bVisit = isFutureVisitPoi(b);

    // Se entrambi sono "Da visitare" e sono stati creati nello stesso secondo (doppio evento
    // da mappa secondaria + mappa principale sottostante), unifica tenendo il più recente!
    if (aVisit && bVisit) {
      const tA = a.savedAt ? new Date(a.savedAt).getTime() : 0;
      const tB = b.savedAt ? new Date(b.savedAt).getTime() : 0;
      if (tA && tB && Math.abs(tA - tB) < 4000) {
        return true;
      }
      if (isCloseCoords(a.lat, a.lng, b.lat, b.lng)) {
        return true;
      }
    }

    if (!isCloseCoords(a.lat, a.lng, b.lat, b.lng)) return false;

    if (!aVisit && !bVisit && String(a.marker || '') === String(b.marker || '')) {
      const tA = a.savedAt ? new Date(a.savedAt).getTime() : 0;
      const tB = b.savedAt ? new Date(b.savedAt).getTime() : 0;
      if (tA && tB && Math.abs(tA - tB) < 15000) {
        return true;
      }
    }

    return false;
  }

  function syncRuntimeArrays(list) {
    const targets = [
      window.poiList,
      window.appState && window.appState.poiList,
      window.state && window.state.poiList
    ];

    targets.forEach((arr) => {
      if (Array.isArray(arr)) {
        arr.length = 0;
        list.forEach((item) => arr.push(item));
      }
    });
  }

  function sanitizeAndDeduplicatePoiArray(list) {
    if (!Array.isArray(list)) return { list: [], changed: false };
    const result = [];
    let changed = false;

    for (let i = 0; i < list.length; i += 1) {
      const rawItem = list[i];
      if (!rawItem || !Number.isFinite(Number(rawItem.lat)) || !Number.isFinite(Number(rawItem.lng))) {
        changed = true;
        continue;
      }

      let item = rawItem;

      // Normalizza eventuali residui "Segnaposto generico" creati da app.js come "Da visitare"
      if (isFutureVisitPoi(item)) {
        const cleanedNote = String(item.note || '')
          .replace(/\s*—\s*Bianco Pregiato\s*\([^)]+\)/gi, '')
          .replace(/\s*—\s*Segnaposto generico/gi, '')
          .replace(/\s*—\s*Segnaposto/gi, '')
          .trim() || FIXED_PREFIX;

        if (
          item.type !== FUTURE_VISIT_TYPE ||
          item.marker !== SAFE_VALID_POI_MARKER ||
          cleanedNote !== item.note
        ) {
          item = {
            ...item,
            type: FUTURE_VISIT_TYPE,
            marker: SAFE_VALID_POI_MARKER,
            note: cleanedNote
          };
          changed = true;
        }
      }

      const existingIdx = result.findIndex((kept) => areSamePlacePois(kept, item));
      if (existingIdx === -1) {
        result.push(item);
      } else {
        changed = true;
        const kept = result[existingIdx];
        // Preferisce l'item salvato direttamente dal nostro modulo (id che inizia con poi-visit-)
        const preferNew =
          String(item.id || '').startsWith('poi-visit-') &&
          !String(kept.id || '').startsWith('poi-visit-');
        const chosen = preferNew ? item : kept;
        const other = preferNew ? kept : item;
        const mergedAlt = Number.isFinite(Number(chosen.altitude))
          ? Number(chosen.altitude)
          : other.altitude;

        result[existingIdx] = {
          ...chosen,
          altitude: mergedAlt
        };
      }
    }

    return { list: result, changed };
  }

  function readStoredPois() {
    let rawList = [];
    try {
      const raw = localStorage.getItem(POI_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        rawList = parsed;
      }
    } catch {
      return [];
    }

    const { list: cleanList, changed } = sanitizeAndDeduplicatePoiArray(rawList);
    if (changed && !isDeduplicatingStorage) {
      isDeduplicatingStorage = true;
      try {
        localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(cleanList));
      } catch {
        // Ignora errori storage
      } finally {
        isDeduplicatingStorage = false;
      }
    }

    return cleanList;
  }

  function writeStoredPois(list) {
    const { list: cleanList } = sanitizeAndDeduplicatePoiArray(list);
    isDeduplicatingStorage = true;
    try {
      localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(cleanList));
    } catch {
      // Ignora errori quota storage
    } finally {
      isDeduplicatingStorage = false;
    }
    syncRuntimeArrays(cleanList);
  }

  function isLeafletMapInstance(obj) {
    const L = window.L;
    if (!obj || typeof obj !== 'object') return false;
    if (L && L.Map && obj instanceof L.Map) return true;
    return (
      typeof obj.setView === 'function' &&
      typeof obj.eachLayer === 'function' &&
      typeof obj.getContainer === 'function' &&
      Boolean(obj._container)
    );
  }

  function trackMapInstance(mapRef) {
    if (!isLeafletMapInstance(mapRef)) return;
    if (!registeredMaps.includes(mapRef)) {
      registeredMaps.push(mapRef);
    }
    if (mapRef._container) {
      mapRef._container._stLeafletMapInstance = mapRef;
    }
  }

  function discoverAllMaps() {
    registeredMaps = registeredMaps.filter(
      (m) => m && m._container && document.body.contains(m._container)
    );

    const commonNames = ['map', 'mainMap', 'leafletMap', 'truffleMap', 'appMap', 'mappa'];
    commonNames.forEach((name) => {
      if (isLeafletMapInstance(window[name])) {
        trackMapInstance(window[name]);
      }
    });

    if (window.appState && typeof window.appState === 'object') {
      Object.values(window.appState).forEach((val) => {
        if (isLeafletMapInstance(val)) trackMapInstance(val);
      });
    }

    document.querySelectorAll('.leaflet-container').forEach((el) => {
      if (el._stLeafletMapInstance) {
        trackMapInstance(el._stLeafletMapInstance);
      } else if (el._stGeologyOverlayMapRef) {
        trackMapInstance(el._stGeologyOverlayMapRef);
      } else if (el._leaflet_map_ref) {
        trackMapInstance(el._leaflet_map_ref);
      }
    });

    return registeredMaps.slice();
  }

  function findMainMap() {
    const candidates = discoverAllMaps();
    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      const m = candidates[i];
      if (
        m &&
        m._container &&
        m._container.id !== SECONDARY_MAP_CONTAINER_ID &&
        document.body.contains(m._container)
      ) {
        return m;
      }
    }
    return null;
  }

  function getActiveSecondaryMap() {
    const geoBox = document.getElementById(SECONDARY_MAP_CONTAINER_ID);
    if (!geoBox) return null;

    if (geoBox._stLeafletMapInstance && geoBox._stLeafletMapInstance._container === geoBox) {
      return geoBox._stLeafletMapInstance;
    }

    const candidates = discoverAllMaps();
    const found = candidates.find(
      (m) => m && m._container && m._container.id === SECONDARY_MAP_CONTAINER_ID
    );
    if (found) {
      geoBox._stLeafletMapInstance = found;
      return found;
    }

    return null;
  }

  function hideDuplicatePinMarkersOnMap(targetMap, visitPois) {
    if (!targetMap || !visitPois || visitPois.length === 0) return;

    const ourGroup = targetMap._stSyncFutureVisitGroup;
    const truffleGroup = targetMap._stGeologyTruffleGroup;

    targetMap.eachLayer((layer) => {
      if (!layer || typeof layer.getLatLng !== 'function') return;
      if (ourGroup && ourGroup.hasLayer(layer)) return;
      if (truffleGroup && truffleGroup.hasLayer(layer)) return;

      const ll = layer.getLatLng();
      if (!ll) return;

      const matchesVisitCoord = visitPois.some((vp) =>
        isCloseCoords(vp.lat, vp.lng, ll.lat, ll.lng)
      );
      if (!matchesVisitCoord) return;

      if (layer._icon && !layer._icon.classList.contains('st-sync-own-visit-icon')) {
        layer._icon.style.display = 'none';
        if (layer._shadow) {
          layer._shadow.style.display = 'none';
        }
        try {
          targetMap.removeLayer(layer);
        } catch {
          // Resta nascosto con display: none
        }
      }
    });
  }

  function attachMarkerPaneCleaner(targetMap) {
    if (!targetMap || targetMap._stSyncPaneCleanerAttached) return;
    const panes = typeof targetMap.getPanes === 'function' ? targetMap.getPanes() : null;
    const markerPane = panes && panes.markerPane;
    if (!markerPane || typeof MutationObserver === 'undefined') return;

    targetMap._stSyncPaneCleanerAttached = true;
    const paneObserver = new MutationObserver(() => {
      const visitPois = readStoredPois().filter(isFutureVisitPoi);
      if (visitPois.length > 0) {
        hideDuplicatePinMarkersOnMap(targetMap, visitPois);
      }
    });
    paneObserver.observe(markerPane, { childList: true });
  }

  function buildVisitSignature(pois) {
    return pois
      .map(
        (p) =>
          `${p.id || ''}:${Number(p.lat).toFixed(5)}:${Number(p.lng).toFixed(5)}:${p.note || ''}:${p.altitude || ''}`
      )
      .join('|');
  }

  function renderFutureVisitMarkersOnMap(targetMap, forceRedraw) {
    const L = window.L;
    if (!targetMap || !L) return;

    attachMarkerPaneCleaner(targetMap);

    const visitPois = readStoredPois().filter(isFutureVisitPoi);
    const sig = buildVisitSignature(visitPois);

    hideDuplicatePinMarkersOnMap(targetMap, visitPois);

    if (
      !forceRedraw &&
      targetMap._stSyncFutureVisitGroup &&
      targetMap._stSyncFutureVisitSig === sig &&
      targetMap.hasLayer(targetMap._stSyncFutureVisitGroup)
    ) {
      return;
    }

    if (!targetMap._stSyncFutureVisitGroup) {
      targetMap._stSyncFutureVisitGroup = L.layerGroup();
    }
    if (!targetMap.hasLayer(targetMap._stSyncFutureVisitGroup)) {
      targetMap._stSyncFutureVisitGroup.addTo(targetMap);
    }

    const group = targetMap._stSyncFutureVisitGroup;
    group.clearLayers();
    targetMap._stSyncFutureVisitSig = sig;

    const visitIcon = L.divIcon({
      className: 'st-future-visit-svg-icon st-sync-own-visit-icon',
      html: FUTURE_VISIT_SVG,
      iconSize: [34, 42],
      iconAnchor: [17, 40],
      popupAnchor: [0, -36]
    });

    visitPois.forEach((poi) => {
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const title = escapeHtml(
        String(poi.note || FIXED_PREFIX)
          .replace(/\s*—\s*Segnaposto generico/gi, '')
          .replace(/\s*—\s*Segnaposto/gi, '')
          .trim()
      );
      const altText = Number.isFinite(Number(poi.altitude))
        ? `<br><small>⛰️ Quota: ${Math.round(Number(poi.altitude))} m</small>`
        : '';
      const dateText = poi.date ? `<br><small>📅 ${escapeHtml(poi.date)}</small>` : '';

      const m = L.marker([lat, lng], { icon: visitIcon, zIndexOffset: 950 }).bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:175px;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            ${FUTURE_VISIT_SVG_INLINE}
            <strong style="color:#0284c7;">${title}</strong>
          </div>
          ${altText}
          ${dateText}
          <br><small style="color:#64748b;">Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}</small>
        </div>
      `);

      m.addTo(group);
    });

    setTimeout(() => hideDuplicatePinMarkersOnMap(targetMap, visitPois), 100);
    setTimeout(() => hideDuplicatePinMarkersOnMap(targetMap, visitPois), 400);
  }

  function refreshVisitMarkersOnAllMaps(forceRedraw) {
    discoverAllMaps();

    const mainMap = findMainMap();
    if (mainMap) {
      renderFutureVisitMarkersOnMap(mainMap, Boolean(forceRedraw));
    }

    const secMap = getActiveSecondaryMap();
    if (secMap) {
      attachLongPressHandler(secMap);
      renderFutureVisitMarkersOnMap(secMap, Boolean(forceRedraw));
    }
  }

  function computeDistanceAndBearing(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const toDeg = (rad) => (rad * 180) / Math.PI;

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    const y = Math.sin(dLng) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
    const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;

    return { distance, bearing };
  }

  function formatDistanceLabel(meters) {
    if (!Number.isFinite(meters)) return '--';
    if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
    return `${Math.round(meters)} m`;
  }

  function stopCustomNavigation() {
    if (activeNavWatcherId !== null && 'geolocation' in navigator) {
      try {
        navigator.geolocation.clearWatch(activeNavWatcherId);
      } catch {
        // Ignora errori clearWatch
      }
      activeNavWatcherId = null;
    }

    const mainMap = findMainMap();
    if (mainMap && activeNavLayer) {
      try {
        mainMap.removeLayer(activeNavLayer);
      } catch {
        // Ignora errori rimozione layer
      }
    }
    activeNavLayer = null;

    const banner = document.getElementById('st-custom-visit-nav-banner');
    if (banner) banner.remove();
  }

  function startDirectNavigationToVisitPoi(poi) {
    const L = window.L;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const label = String(poi.note || poi.name || FIXED_PREFIX)
      .replace(/\s*—\s*Segnaposto generico/gi, '')
      .replace(/\s*—\s*Segnaposto/gi, '')
      .trim();

    try {
      localStorage.setItem(
        'active_navigation_target',
        JSON.stringify({
          id: poi.id || `poi-visit-${Date.now()}`,
          lat,
          lng,
          name: label,
          note: label
        })
      );
    } catch {
      // Ignora errori storage
    }

    const closeGeo = document.getElementById('st-btn-close-geo');
    if (closeGeo) closeGeo.click();

    const allButtons = Array.from(document.querySelectorAll('button, a, [data-action]'));
    const backMapBtn = allButtons.find((el) => {
      if (el.offsetParent === null) return false;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      return t === '← mappa' || t === 'mappa';
    });
    if (backMapBtn) backMapBtn.click();

    stopCustomNavigation();
    const navBanner = document.createElement('div');
    navBanner.id = 'st-custom-visit-nav-banner';
    navBanner.style.cssText = [
      'position: fixed',
      'top: 66px',
      'left: 50%',
      'transform: translateX(-50%)',
      'z-index: 99980',
      'background: rgba(15, 23, 42, 0.94)',
      'color: #f8fafc',
      'border: 1.5px solid #38bdf8',
      'border-radius: 14px',
      'padding: 10px 14px',
      'display: flex',
      'align-items: center',
      'gap: 10px',
      'box-shadow: 0 10px 25px rgba(0,0,0,0.55)',
      'font-family: system-ui, -apple-system, sans-serif',
      'width: min(92vw, 390px)'
    ].join(';');

    navBanner.innerHTML = `
      <div id="st-nav-arrow" style="width:32px;height:32px;border-radius:50%;background:#0284c7;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;transition:transform 0.2s;">🧭</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:700;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(label)}</div>
        <div id="st-nav-dist-text" style="font-size:12px;color:#cbd5e1;">Calcolo distanza GPS...</div>
      </div>
      <button type="button" id="st-nav-stop-btn" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;">Stop</button>
    `;
    document.body.appendChild(navBanner);

    const stopBtn = document.getElementById('st-nav-stop-btn');
    if (stopBtn) {
      stopBtn.addEventListener('click', stopCustomNavigation);
    }

    const updateRouteLineAndCenter = (shouldCenter) => {
      const mainMap = findMainMap();
      if (!mainMap || !mainMap._container || !document.body.contains(mainMap._container)) {
        return;
      }
      if (typeof mainMap.invalidateSize === 'function') {
        mainMap.invalidateSize();
      }
      renderFutureVisitMarkersOnMap(mainMap, true);

      if (shouldCenter) {
        mainMap.setView([lat, lng], 16, { animate: false });
      }

      try {
        const rawGps = localStorage.getItem('gps_last_known_position');
        if (rawGps && L) {
          const gps = JSON.parse(rawGps);
          if (gps && Number.isFinite(Number(gps.lat)) && Number.isFinite(Number(gps.lng))) {
            const { distance, bearing } = computeDistanceAndBearing(
              Number(gps.lat),
              Number(gps.lng),
              lat,
              lng
            );
            const distEl = document.getElementById('st-nav-dist-text');
            if (distEl) {
              distEl.textContent = `Distanza: ${formatDistanceLabel(distance)} · Direzione: ${Math.round(bearing)}°`;
            }
            const arrowEl = document.getElementById('st-nav-arrow');
            if (arrowEl) {
              arrowEl.style.transform = `rotate(${Math.round(bearing)}deg)`;
            }

            if (activeNavLayer) {
              try {
                mainMap.removeLayer(activeNavLayer);
              } catch {
                // Ignora
              }
            }
            activeNavLayer = L.polyline(
              [
                [Number(gps.lat), Number(gps.lng)],
                [lat, lng]
              ],
              { color: '#38bdf8', weight: 4, dashArray: '8, 8' }
            ).addTo(mainMap);
          }
        }
      } catch {
        // Ignora
      }
    };

    [0, 120, 300, 600].forEach((ms, idx) =>
      setTimeout(() => updateRouteLineAndCenter(idx <= 2), ms)
    );

    if ('geolocation' in navigator) {
      activeNavWatcherId = navigator.geolocation.watchPosition(
        (pos) => {
          const uLat = pos.coords.latitude;
          const uLng = pos.coords.longitude;
          try {
            localStorage.setItem(
              'gps_last_known_position',
              JSON.stringify({ lat: uLat, lng: uLng, timestamp: Date.now() })
            );
          } catch {
            // Ignora
          }
          updateRouteLineAndCenter(false);
        },
        () => {
          // Mantiene ultima posizione nota
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    }
  }

  function isRealPoiCard(card) {
    if (!card || !card.classList || !card.classList.contains('module-card')) return false;
    const txt = card.textContent || '';
    if (txt.includes('Come funziona la navigazione') || txt.includes('Come orientarti:')) {
      return false;
    }
    return txt.includes('Lat:') && Boolean(card.querySelector('[data-action="deletePoi"], .btn-danger'));
  }

  function parseCardCoords(card) {
    const match = (card.textContent || '').match(/Lat:\s*(-?\d+\.\d+),\s*Lng:\s*(-?\d+\.\d+)/i);
    if (!match) return null;
    const lat = parseFloat(match[1]);
    const lng = parseFloat(match[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  }

  function stripLeadingEmojis(str) {
    let out = String(str || '').trimStart();
    let changed = true;
    while (changed && out.length > 0) {
      changed = false;
      if (out.startsWith('📍')) {
        out = out.slice('📍'.length).trimStart();
        changed = true;
      } else if (out.startsWith('🧭')) {
        out = out.slice('🧭'.length).trimStart();
        changed = true;
      }
    }
    return out;
  }

  function formatPoiTitleForCard(poi) {
    const rawNote = String(poi.note || poi.name || '').trim();
    if (isFutureVisitPoi(poi)) {
      return (
        rawNote
          .replace(/\s*—\s*Bianco Pregiato\s*\([^)]+\)/gi, '')
          .replace(/\s*—\s*Segnaposto generico/gi, '')
          .replace(/\s*—\s*Segnaposto/gi, '')
          .trim() || FIXED_PREFIX
      );
    }
    const marker = String(poi.marker || '').trim();
    if (rawNote && marker && !rawNote.includes(marker) && marker !== '📍') {
      return `${rawNote} — ${marker}`;
    }
    return rawNote || marker || 'Tartufaia';
  }

  function reconcileCardWithStoredPoi(card, poi, realIndex) {
    if (!card || !poi) return;

    const heading =
      card.querySelector('h3, h4, strong, .poi-title, .card-title') || card.firstElementChild;
    const expectedTitle = formatPoiTitleForCard(poi);

    if (heading) {
      if (isFutureVisitPoi(poi)) {
        heading.querySelectorAll('img, svg, span').forEach((el) => {
          if (!el.classList.contains('st-sync-visit-svg')) {
            el.remove();
          }
        });
        heading.textContent = stripLeadingEmojis(expectedTitle);
        const iconWrap = document.createElement('span');
        iconWrap.className = 'st-sync-visit-svg';
        iconWrap.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
        iconWrap.innerHTML = FUTURE_VISIT_SVG_INLINE;
        heading.insertBefore(iconWrap, heading.firstChild);

        heading.style.color = '#e8f5e9';
        heading.style.display = 'flex';
        heading.style.alignItems = 'center';
        heading.style.gap = '8px';
        heading.style.fontSize = '1.08rem';
        heading.style.fontWeight = '700';
        heading.style.margin = '0 0 8px 0';
      } else {
        const currentHeadingText = (heading.textContent || '').trim();
        if (
          expectedTitle &&
          !currentHeadingText.includes(expectedTitle) &&
          (currentHeadingText.toLowerCase().includes('san martino') ||
            (poi.note && !currentHeadingText.includes(poi.note)))
        ) {
          heading.textContent = expectedTitle;
        }
      }
    }

    const leafNodes = Array.from(card.querySelectorAll('p, div, span')).filter(
      (el) => el.children.length === 0 && (el.textContent || '').trim().length > 0
    );
    leafNodes.forEach((el) => {
      const t = (el.textContent || '').trim();
      if (/^Data:/i.test(t) && poi.date) {
        el.textContent = `Data: ${poi.date}`;
      } else if (/^Quota:/i.test(t) && Number.isFinite(Number(poi.altitude))) {
        el.textContent = `Quota: ${Math.round(Number(poi.altitude))} m`;
      }
    });

    card.querySelectorAll('[data-action-args]').forEach((btn) => {
      btn.setAttribute('data-action-args', JSON.stringify([realIndex]));
    });

    const goBtn = card.querySelector('[data-action="goToPoi"], .btn-primary');
    if (goBtn) {
      goBtn.dataset.stPoiId = String(poi.id || '');
      goBtn.dataset.stPoiLat = String(poi.lat);
      goBtn.dataset.stPoiLng = String(poi.lng);

      if (goBtn.dataset.stListSyncGoBound !== '1') {
        goBtn.dataset.stListSyncGoBound = '1';
        goBtn.addEventListener(
          'click',
          (e) => {
            const latestList = readStoredPois();
            syncRuntimeArrays(latestList);

            const isNewInSession =
              sessionCreatedKeys.has(getCoordKey(poi.lat, poi.lng)) ||
              card.dataset.stSyncInjectedCard === '1';

            if (isNewInSession || isFutureVisitPoi(poi)) {
              e.preventDefault();
              e.stopImmediatePropagation();
              startDirectNavigationToVisitPoi(poi);
              return;
            }

            setTimeout(() => {
              if (document.body.contains(card) && card.offsetParent !== null) {
                startDirectNavigationToVisitPoi(poi);
              }
            }, 90);
          },
          true
        );
      }
    }

    const delBtn = card.querySelector('[data-action="deletePoi"], .btn-danger');
    if (delBtn && delBtn.dataset.stListSyncDelBound !== '1') {
      delBtn.dataset.stListSyncDelBound = '1';
      delBtn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          sessionCreatedKeys.delete(getCoordKey(poi.lat, poi.lng));
          const updated = readStoredPois().filter(
            (item) =>
              !((poi.id && item.id === poi.id) || isCloseCoords(item.lat, item.lng, poi.lat, poi.lng))
          );
          writeStoredPois(updated);
          card.remove();
          refreshVisitMarkersOnAllMaps(true);
          if (
            window.SmartTruffleGeologyPoiOverlay &&
            typeof window.SmartTruffleGeologyPoiOverlay.refresh === 'function'
          ) {
            window.SmartTruffleGeologyPoiOverlay.refresh();
          }
        },
        true
      );
    }
  }

  function findVisiblePoiListContainer() {
    const deleteBtns = document.querySelectorAll('button[data-action="deletePoi"], .btn-danger');
    for (let i = 0; i < deleteBtns.length; i += 1) {
      const btn = deleteBtns[i];
      if (btn.offsetParent === null) continue;
      const card = btn.closest('.module-card');
      if (card && card.parentElement && isRealPoiCard(card)) {
        return card.parentElement;
      }
    }

    const activeView = document.getElementById('active-module-view');
    if (activeView && activeView.offsetParent !== null) {
      const txt = activeView.textContent || '';
      if (txt.includes('Elenco Punti') || txt.includes('Lat:')) {
        return activeView;
      }
    }

    return null;
  }

  function syncPoiListNow() {
    if (isMutatingListDom) return;
    const storedPois = readStoredPois();
    syncRuntimeArrays(storedPois);

    const container = findVisiblePoiListContainer();
    if (!container) return;

    isMutatingListDom = true;
    try {
      const seenCoordsList = [];
      const claimedPoiIndices = new Set();
      const cards = Array.from(container.querySelectorAll('.module-card'));

      cards.forEach((card) => {
        if (!isRealPoiCard(card)) return;
        const coords = parseCardCoords(card);
        if (!coords) return;

        const alreadyInDom = seenCoordsList.some((c) =>
          isCloseCoords(c.lat, c.lng, coords.lat, coords.lng)
        );
        if (alreadyInDom) {
          card.remove();
          return;
        }

        const realIndex = storedPois.findIndex((p) =>
          p && isCloseCoords(p.lat, p.lng, coords.lat, coords.lng)
        );

        // Se questa card non corrisponde più a nessun POI in localStorage (es. ripulito duplicato)
        if (realIndex === -1 && (card.textContent || '').toLowerCase().includes('da visitare')) {
          card.remove();
          return;
        }

        if (realIndex !== -1 && claimedPoiIndices.has(realIndex)) {
          card.remove();
          return;
        }

        seenCoordsList.push(coords);
        if (realIndex !== -1) {
          claimedPoiIndices.add(realIndex);
          reconcileCardWithStoredPoi(card, storedPois[realIndex], realIndex);
        }
      });

      const templateCard =
        Array.from(container.querySelectorAll('.module-card')).find(isRealPoiCard) || null;

      storedPois.forEach((poi, realIndex) => {
        if (!poi || claimedPoiIndices.has(realIndex)) return;
        const alreadyInDom = seenCoordsList.some((c) =>
          isCloseCoords(c.lat, c.lng, poi.lat, poi.lng)
        );
        if (alreadyInDom) return;

        seenCoordsList.push({ lat: Number(poi.lat), lng: Number(poi.lng) });
        claimedPoiIndices.add(realIndex);

        const lat4 = Number(poi.lat).toFixed(4);
        const lng4 = Number(poi.lng).toFixed(4);
        const titleText = formatPoiTitleForCard(poi);

        const newCard = templateCard
          ? templateCard.cloneNode(true)
          : document.createElement('div');

        if (templateCard) {
          newCard.dataset.stSyncInjectedCard = '1';
          newCard.querySelectorAll('[data-st-list-sync-go-bound], [data-st-list-sync-del-bound]').forEach((el) => {
            delete el.dataset.stListSyncGoBound;
            delete el.dataset.stListSyncDelBound;
          });

          const leafNodes = Array.from(newCard.querySelectorAll('p, div, span')).filter(
            (el) => el.children.length === 0 && (el.textContent || '').trim().length > 0
          );
          leafNodes.forEach((el) => {
            const t = (el.textContent || '').trim();
            if (/^Data:/i.test(t)) {
              el.textContent = `Data: ${poi.date || ''}`;
            } else if (/^Lat:/i.test(t)) {
              el.textContent = `Lat: ${lat4}, Lng: ${lng4}`;
            } else if (/^Quota:/i.test(t)) {
              el.textContent = Number.isFinite(Number(poi.altitude))
                ? `Quota: ${Math.round(Number(poi.altitude))} m`
                : 'Quota: -- m';
            }
          });
        } else {
          newCard.className = 'module-card';
          newCard.dataset.stSyncInjectedCard = '1';
          newCard.innerHTML = `
            <h3>${escapeHtml(titleText)}</h3>
            <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0;">Data: ${escapeHtml(poi.date || '')}</p>
            <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0;">Lat: ${lat4}, Lng: ${lng4}</p>
            <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0 8px 0;">Quota: -- m</p>
            <div style="display:flex;gap:8px;margin-bottom:8px;">
              <button type="button" class="btn-primary" style="flex:1;" data-action="goToPoi" data-action-args='[${realIndex}]'>🎯 Vai</button>
              <button type="button" class="btn-secondary" style="flex:1;" data-action="sharePoi" data-action-args='[${realIndex}]'>🔗 Condividi</button>
              <button type="button" class="btn-secondary" style="flex:1;" data-action="editPoi" data-action-args='[${realIndex}]'>✏️ Modifica</button>
            </div>
            <button type="button" class="btn-danger" style="width:100%;" data-action="deletePoi" data-action-args='[${realIndex}]'>🗑️ Elimina</button>
          `;
        }

        reconcileCardWithStoredPoi(newCard, poi, realIndex);

        const currentCards = container.querySelectorAll('.module-card');
        if (currentCards.length > 0) {
          currentCards[currentCards.length - 1].insertAdjacentElement('afterend', newCard);
        } else {
          container.appendChild(newCard);
        }
      });
    } finally {
      isMutatingListDom = false;
    }
  }

  function showToast(message) {
    let toast = document.getElementById('st-visit-sync-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'st-visit-sync-toast';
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

  function saveVisitPoint(lat, lng, userNote) {
    const list = readStoredPois();
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    const alreadyExists = list.some(
      (p) => isFutureVisitPoi(p) && isCloseCoords(p.lat, p.lng, roundedLat, roundedLng)
    );
    if (alreadyExists) {
      showToast("Punto già presente nell'elenco POI.");
      return;
    }

    const trimmed = String(userNote || '').trim();
    const formattedNote = trimmed
      ? trimmed.toLowerCase().startsWith('da visitare')
        ? trimmed
        : `${FIXED_PREFIX} — ${trimmed}`
      : FIXED_PREFIX;

    const nowIso = new Date().toISOString();
    const d = new Date(nowIso);
    const displayDate = Number.isNaN(d.getTime())
      ? ''
      : `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const newPoi = {
      id: `poi-visit-${Date.now()}`,
      lat: roundedLat,
      lng: roundedLng,
      note: formattedNote,
      savedAt: nowIso,
      date: displayDate,
      marker: SAFE_VALID_POI_MARKER,
      type: FUTURE_VISIT_TYPE
    };

    sessionCreatedKeys.add(getCoordKey(roundedLat, roundedLng));
    list.push(newPoi);
    writeStoredPois(list);

    refreshVisitMarkersOnAllMaps(true);
    syncPoiListNow();
    showToast(`Salvato in elenco POI: "${formattedNote}"`);
  }

  function openVisitPointDialog(lat, lng) {
    const now = Date.now();
    const isDuplicate =
      now - lastLongPressHandled.timestamp < 1500 &&
      Math.abs(lastLongPressHandled.lat - lat) < 0.00003 &&
      Math.abs(lastLongPressHandled.lng - lng) < 0.00003;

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
          <div style="width:30px;height:36px;flex-shrink:0;">${FUTURE_VISIT_SVG}</div>
          <div>
            <div style="font-size:15px;font-weight:700;color:#38bdf8;">${FIXED_PREFIX}</div>
            <div style="font-size:11.5px;color:#94a3b8;">Lat: ${lat.toFixed(5)} · Lng: ${lng.toFixed(5)}</div>
          </div>
        </div>
        <label for="st-sync-visit-note-input" style="display:block;font-size:12.5px;color:#cbd5e1;margin-bottom:6px;">
          Nota (verrà salvata come <strong>"${FIXED_PREFIX} — Nota"</strong> nell'elenco principale):
        </label>
        <input id="st-sync-visit-note-input" type="text" placeholder="Es. Contatto marne/alluvioni fosso..."
               style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:14px;margin-bottom:14px;">
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="st-sync-visit-cancel-btn"
                  style="padding:9px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:700;font-size:13px;cursor:pointer;">
            Annulla
          </button>
          <button type="button" id="st-sync-visit-save-btn"
                  style="padding:9px 16px;border-radius:10px;border:1px solid #38bdf8;background:#0284c7;color:#ffffff;font-weight:700;font-size:13px;cursor:pointer;">
            Salva in Elenco
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const inputEl = document.getElementById('st-sync-visit-note-input');
    const cancelBtn = document.getElementById('st-sync-visit-cancel-btn');
    const saveBtn = document.getElementById('st-sync-visit-save-btn');
    let isSaving = false;

    const handleConfirmSave = () => {
      if (isSaving) return;
      isSaving = true;
      saveVisitPoint(lat, lng, inputEl ? inputEl.value : '');
      overlay.remove();
    };

    if (inputEl) {
      setTimeout(() => inputEl.focus(), 40);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleConfirmSave();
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
      saveBtn.addEventListener('click', handleConfirmSave);
    }
  }

  function attachLongPressHandler(secMap) {
    if (!isSecondaryGeologyMap(secMap) || secMap._stSyncLongPressAttached) return;
    secMap._stSyncLongPressAttached = true;

    const container = secMap.getContainer();
    let pressTimer = null;
    let startPoint = null;

    const clearPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      startPoint = null;
    };

    const startPressAtClientCoords = (clientX, clientY) => {
      clearPress();
      const rect = container.getBoundingClientRect();
      startPoint = {
        x: clientX - rect.left,
        y: clientY - rect.top
      };

      pressTimer = setTimeout(() => {
        if (!startPoint) return;
        const latlng = secMap.containerPointToLatLng([startPoint.x, startPoint.y]);
        clearPress();
        if (latlng) {
          openVisitPointDialog(latlng.lat, latlng.lng);
        }
      }, LONG_PRESS_DURATION_MS);
    };

    const checkMoveClientCoords = (clientX, clientY) => {
      if (!startPoint) return;
      const rect = container.getBoundingClientRect();
      const dx = clientX - rect.left - startPoint.x;
      const dy = clientY - rect.top - startPoint.y;
      if (dx * dx + dy * dy > MOVE_TOLERANCE_PX * MOVE_TOLERANCE_PX) {
        clearPress();
      }
    };

    container.addEventListener(
      'pointerdown',
      (e) => {
        e.stopPropagation();
        if (e.isPrimary === false) {
          clearPress();
          return;
        }
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startPressAtClientCoords(e.clientX, e.clientY);
      },
      true
    );

    container.addEventListener(
      'pointermove',
      (e) => {
        if (e.isPrimary === false) return;
        checkMoveClientCoords(e.clientX, e.clientY);
      },
      true
    );

    container.addEventListener('pointerup', clearPress, true);
    container.addEventListener('pointercancel', clearPress, true);

    container.addEventListener(
      'touchstart',
      (e) => {
        e.stopPropagation();
        if (!e.touches || e.touches.length !== 1) {
          clearPress();
          return;
        }
        if (!pressTimer) {
          const touch = e.touches[0];
          startPressAtClientCoords(touch.clientX, touch.clientY);
        }
      },
      { capture: true, passive: true }
    );

    container.addEventListener(
      'touchmove',
      (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        const touch = e.touches[0];
        checkMoveClientCoords(touch.clientX, touch.clientY);
      },
      { capture: true, passive: true }
    );

    container.addEventListener('touchend', clearPress, { capture: true, passive: true });
    container.addEventListener('touchcancel', clearPress, { capture: true, passive: true });

    container.addEventListener(
      'contextmenu',
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        clearPress();
        const rect = container.getBoundingClientRect();
        const latlng = secMap.containerPointToLatLng([
          e.clientX - rect.left,
          e.clientY - rect.top
        ]);
        if (latlng) {
          openVisitPointDialog(latlng.lat, latlng.lng);
        }
      },
      true
    );

    secMap.on('contextmenu', (e) => {
      clearPress();
      if (e && e.latlng) {
        openVisitPointDialog(e.latlng.lat, e.latlng.lng);
      }
    });

    secMap.on('movestart zoomstart dragstart', clearPress);
  }

  /**
   * Impedisce che la pressione prolungata sulla Carta Geologica a tutto schermo si propaghi
   * ai listener sottostanti della mappa principale creando falsi "Segnaposto generico"
   */
  function guardSecondaryModalPropagation() {
    document.addEventListener(
      'contextmenu',
      (e) => {
        if (isSecondaryModalOpen() && e.target.closest(`#${SECONDARY_MODAL_ID}`)) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      false
    );
  }

  function scheduleSync(delayMs) {
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(syncPoiListNow, delayMs || 80);
  }

  function registerLeafletHook() {
    if (!window.L || !window.L.Map || window.L.Map._stPoiListSyncHooked) return false;
    window.L.Map._stPoiListSyncHooked = true;

    window.L.Map.addInitHook(function () {
      const mapRef = this;
      trackMapInstance(mapRef);

      setTimeout(() => {
        trackMapInstance(mapRef);
        if (isSecondaryGeologyMap(mapRef)) {
          attachLongPressHandler(mapRef);
        }
        renderFutureVisitMarkersOnMap(mapRef, true);
      }, 80);
    });

    return true;
  }

  function hookLocalStorage() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stPoiListSyncHooked) return;

    const wrapped = function (key, value) {
      if (key === POI_STORAGE_KEY && !isDeduplicatingStorage) {
        try {
          const parsed = JSON.parse(value);
          if (Array.isArray(parsed)) {
            const { list: cleanList } = sanitizeAndDeduplicatePoiArray(parsed);
            syncRuntimeArrays(cleanList);
            origSetItem.call(this, key, JSON.stringify(cleanList));
            scheduleSync(60);
            setTimeout(() => {
              syncPoiListNow();
              refreshVisitMarkersOnAllMaps(false);
            }, 350);
            setTimeout(syncPoiListNow, 900);
            return;
          }
        } catch {
          // Prosegue con scrittura standard
        }
      }

      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY) {
        scheduleSync(60);
        setTimeout(() => {
          syncPoiListNow();
          refreshVisitMarkersOnAllMaps(false);
        }, 350);
        setTimeout(syncPoiListNow, 900);
      }
    };
    wrapped._stPoiListSyncHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    discoverAllMaps();
    hookLocalStorage();
    guardSecondaryModalPropagation();
    syncPoiListNow();
    refreshVisitMarkersOnAllMaps(true);

    if (!registerLeafletHook()) {
      const timer = setInterval(() => {
        if (registerLeafletHook()) {
          clearInterval(timer);
          refreshVisitMarkersOnAllMaps(true);
        }
      }, 100);
    }

    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest('button, a, [data-action]');
        if (!btn) return;

        const action = btn.dataset.action || '';
        const txt = (btn.textContent || '').trim().toLowerCase();

        if (
          action === 'savePoi' ||
          txt.includes('salva') ||
          txt.includes('punti') ||
          txt.includes('elenco') ||
          txt.includes('tartufaie') ||
          txt.includes('chiudi')
        ) {
          scheduleSync(80);
          setTimeout(syncPoiListNow, 300);
          setTimeout(syncPoiListNow, 800);
        }

        if (
          btn.id === 'st-open-geology-map-btn' ||
          txt.includes('carta geologica') ||
          txt.includes('mappa geologica') ||
          txt.includes('mappa')
        ) {
          setTimeout(() => refreshVisitMarkersOnAllMaps(true), 150);
          setTimeout(() => refreshVisitMarkersOnAllMaps(true), 450);
        }
      },
      true
    );

    if (typeof MutationObserver !== 'undefined' && document.body) {
      let lastModalPresent = false;
      const bodyObserver = new MutationObserver(() => {
        const isModalPresent = Boolean(document.getElementById(SECONDARY_MAP_CONTAINER_ID));
        if (isModalPresent && !lastModalPresent) {
          setTimeout(() => refreshVisitMarkersOnAllMaps(true), 120);
          setTimeout(() => refreshVisitMarkersOnAllMaps(true), 450);
        }
        lastModalPresent = isModalPresent;
      });
      bodyObserver.observe(document.body, { childList: true, subtree: false });

      const activeView = document.getElementById('active-module-view');
      if (activeView) {
        const observer = new MutationObserver(() => {
          if (!isMutatingListDom) {
            scheduleSync(60);
          }
        });
        observer.observe(activeView, { childList: true, subtree: true });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.SmartTrufflePoiListSync = {
    sync: syncPoiListNow,
    goTo: startDirectNavigationToVisitPoi,
    stopNav: stopCustomNavigation,
    refreshMarkers: () => refreshVisitMarkersOnAllMaps(true)
  };
})();
