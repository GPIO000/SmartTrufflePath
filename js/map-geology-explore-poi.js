/**
 * SmartTrufflePath - Modulo Esplorazione Geologica & Segnaposti "Posti da Visitare"
 * File: js/map-geology-explore-poi.js (da copiare anche in public/js/map-geology-explore-poi.js)
 *
 * Funzionalità:
 * 1. Attiva la pressione prolungata (long-press ~650ms / tasto destro) esclusivamente sulla mappa
 *    secondaria (Carta Geologica `#st-geology-leaflet-box`).
 * 2. Salva il punto nell'elenco POI principale (`poi_list`) con la dicitura fissa
 *    "Da visitare — <Nota inserita>" (o "Da visitare") e `marker: '📍'`.
 * 3. Sincronizza immediatamente la vista dell'elenco POI clonando SOLO una vera card POI
 *    (escludendo la card guida "Come funziona la navigazione"), uniformando colore del titolo
 *    (`#e8f5e9`) e spaziature dei pulsanti (`Vai`, `Condividi`, `Modifica`, `Elimina`).
 * 4. Riporta sulla mappa secondaria (Carta Geologica) TUTTI i punti dell'elenco POI principale
 *    (`poi_list`) utilizzando le ICONE ORIGINALI dell'app principale (clonate direttamente
 *    dal DOM dei marker della mappa principale / funzione nativa di `app.js`, o il pin rosso
 *    nativo per segnaposti generici), oltre ai nuovi punti "Da visitare" con icona SVG dedicata.
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const SAFE_VALID_POI_MARKER = '📍';
  const FIXED_PREFIX = 'Da visitare';
  const SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';
  const LONG_PRESS_DURATION_MS = 650;
  const MOVE_TOLERANCE_PX = 12;

  const LEADING_EMOJI_LIST = ['📍', '🧭', '🥔', '⚫', '🟤', '❄️', '🪻', '☀️', '🍂', '⚪', '🪨'];

  let lastLongPressHandled = { timestamp: 0, lat: 0, lng: 0 };
  let isMutatingDom = false;
  let isInternalSync = false;

  // Icona SVG originale dedicata esclusivamente ai "Posti da visitare"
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

  // Variante compatta inline per le schede dell'elenco POI
  const FUTURE_VISIT_SVG_INLINE = `
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="26" viewBox="0 0 34 42" fill="none" style="vertical-align:middle;flex-shrink:0;">
      <path d="M17 2C9.82 2 4 7.82 4 15C4 24.25 17 38 17 38C17 38 30 24.25 30 15C30 7.82 24.18 2 17 2Z"
            fill="#0284c7" stroke="#facc15" stroke-width="2.4"/>
      <circle cx="17" cy="14.5" r="7.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>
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
      const serialized = JSON.stringify(list);
      isInternalSync = true;
      try {
        localStorage.setItem(POI_STORAGE_KEY, serialized);
      } finally {
        isInternalSync = false;
      }

      if (Array.isArray(window.poiList)) {
        window.poiList.length = 0;
        list.forEach((item) => window.poiList.push(item));
      }
      if (window.appState && Array.isArray(window.appState.poiList)) {
        window.appState.poiList.length = 0;
        list.forEach((item) => window.appState.poiList.push(item));
      }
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

  function stripLeadingEmojis(text) {
    let result = String(text || '').trimStart();
    let stripped = true;
    while (stripped && result.length > 0) {
      stripped = false;
      for (let i = 0; i < LEADING_EMOJI_LIST.length; i += 1) {
        const emoji = LEADING_EMOJI_LIST[i];
        if (result.startsWith(emoji)) {
          result = result.slice(emoji.length).trimStart();
          stripped = true;
          break;
        }
      }
    }
    return result;
  }

  function stripOrdinaryPoiSuffixes(text) {
    return String(text || '')
      .replace(/\s*—\s*Bianco Pregiato\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Nero Pregiato\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Scorzone Estivo\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Uncinato\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Bianchetto\s*\/?\s*Marzuolo\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Nero Brumale\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Brumale Moscato\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Nero Liscio\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Nero Ordinario\s*\([^)]+\)/gi, '')
      .replace(/\s*—\s*Segnaposto generico/gi, '')
      .trim();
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

  function getPoiCoordKey(lat, lng) {
    return `${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
  }

  function isRealPoiCardElement(card) {
    if (!card || !card.classList || !card.classList.contains('module-card')) return false;
    const txt = card.textContent || '';
    if (txt.includes('Come funziona la navigazione') || txt.includes('Come orientarti:')) {
      return false;
    }
    return txt.includes('Lat:') && Boolean(card.querySelector('[data-action="deletePoi"], .btn-danger'));
  }

  function sanitizeAndDeduplicateStoredPois() {
    const list = readPoiList();
    if (!Array.isArray(list) || list.length === 0) return;

    let changed = false;
    const seenVisitKeys = new Set();
    const cleanedList = [];

    for (let i = 0; i < list.length; i += 1) {
      const poi = list[i];
      if (!poi || typeof poi !== 'object') continue;

      if (isFutureVisitPoi(poi)) {
        const key = poi.id || getPoiCoordKey(poi.lat, poi.lng);
        const coordKey = getPoiCoordKey(poi.lat, poi.lng);

        if (seenVisitKeys.has(key) || seenVisitKeys.has(coordKey)) {
          changed = true;
          continue;
        }
        seenVisitKeys.add(key);
        seenVisitKeys.add(coordKey);

        if (poi.type !== FUTURE_VISIT_TYPE) {
          poi.type = FUTURE_VISIT_TYPE;
          changed = true;
        }
        if (poi.marker !== SAFE_VALID_POI_MARKER) {
          poi.marker = SAFE_VALID_POI_MARKER;
          changed = true;
        }
        const cleanNote = stripOrdinaryPoiSuffixes(poi.note);
        if (cleanNote && cleanNote !== poi.note) {
          poi.note = cleanNote;
          changed = true;
        }
      }

      cleanedList.push(poi);
    }

    if (changed) {
      writePoiList(cleanedList);
    }
  }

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
   * Recupera l'icona ORIGINALE del POI direttamente dalla mappa principale (se già renderizzata
   * da `app.js`) o tramite le funzioni globali di `app.js`, mantenendo identici grafica,
   * dimensioni e SVG/PNG originali dell'applicazione.
   */
  function getOriginalLeafletIconForPoi(poi) {
    const L = window.L;
    if (!L) return null;

    // 1. Cerca il marker originale corrispondente sulla mappa principale già attiva nel DOM
    const mainMap = (window._stRegisteredMaps || []).find(
      (m) =>
        m &&
        m._container &&
        m._container.id !== SECONDARY_MAP_CONTAINER_ID &&
        document.body.contains(m._container)
    );

    if (mainMap) {
      let clonedIcon = null;
      mainMap.eachLayer((layer) => {
        if (clonedIcon || !layer || typeof layer.getLatLng !== 'function' || !layer.options) {
          return;
        }
        if (layer._icon && layer._icon.classList.contains('st-future-visit-svg-icon')) {
          return;
        }

        const ll = layer.getLatLng();
        if (
          ll &&
          Math.abs(ll.lat - Number(poi.lat)) < 0.00004 &&
          Math.abs(ll.lng - Number(poi.lng)) < 0.00004 &&
          layer.options.icon
        ) {
          const origOpt = layer.options.icon.options || {};
          if (origOpt.html) {
            clonedIcon = L.divIcon({
              className: origOpt.className || 'custom-poi-icon',
              html: origOpt.html,
              iconSize: origOpt.iconSize || [32, 32],
              iconAnchor: origOpt.iconAnchor || [16, 16],
              popupAnchor: origOpt.popupAnchor || [0, -16]
            });
          } else if (origOpt.iconUrl) {
            clonedIcon = L.icon({
              iconUrl: origOpt.iconUrl,
              iconRetinaUrl: origOpt.iconRetinaUrl || origOpt.iconUrl,
              shadowUrl: origOpt.shadowUrl || '',
              iconSize: origOpt.iconSize || [25, 41],
              iconAnchor: origOpt.iconAnchor || [12, 41],
              popupAnchor: origOpt.popupAnchor || [1, -34],
              shadowSize: origOpt.shadowSize || [41, 41]
            });
          }
        }
      });

      if (clonedIcon) {
        return clonedIcon;
      }
    }

    // 2. Se esiste il factory globale dell'app principale (es. getPoiIcon / createPoiIcon)
    if (typeof window.getPoiIcon === 'function') {
      try {
        const res = window.getPoiIcon(poi);
        if (res) return res;
      } catch {
        // Prosegue con fallback
      }
    }
    if (typeof window.createPoiIcon === 'function') {
      try {
        const res = window.createPoiIcon(poi);
        if (res) return res;
      } catch {
        // Prosegue con fallback
      }
    }

    // 3. Fallback fedele alle icone specie originali dell'app principale (SVG tartufo / pin rosso)
    const haystack = `${poi.marker || ''} ${poi.note || ''} ${poi.species || ''} ${poi.specie || ''}`.toLowerCase();

    let badgeSpec = null;
    if (haystack.includes('bianco pregiato') || haystack.includes('magnatum')) {
      badgeSpec = { code: 'BP', fill: '#e6c27a', stroke: '#7c5822', text: '#2b1d08' };
    } else if (haystack.includes('nero pregiato') || haystack.includes('melanosporum')) {
      badgeSpec = { code: 'NP', fill: '#1f2421', stroke: '#d4af37', text: '#f5e6b3' };
    } else if (haystack.includes('scorzone') || haystack.includes('estivo') || haystack.includes('aestivum')) {
      badgeSpec = { code: 'SC', fill: '#5c4033', stroke: '#e0a96d', text: '#fff3e0' };
    } else if (haystack.includes('uncinato') || haystack.includes('uncinatum')) {
      badgeSpec = { code: 'UN', fill: '#3e2723', stroke: '#ff9800', text: '#ffe0b2' };
    } else if (haystack.includes('bianchetto') || haystack.includes('marzuolo') || haystack.includes('borchii')) {
      badgeSpec = { code: 'BI', fill: '#f5efe0', stroke: '#a1887f', text: '#3e2723' };
    } else if (haystack.includes('brumale moscato') || haystack.includes('moschatum')) {
      badgeSpec = { code: 'BM', fill: '#311b92', stroke: '#b39ddb', text: '#ede7f6' };
    } else if (haystack.includes('brumale')) {
      badgeSpec = { code: 'BR', fill: '#263238', stroke: '#90a4ae', text: '#eceff1' };
    } else if (haystack.includes('nero liscio') || haystack.includes('macrosporum')) {
      badgeSpec = { code: 'NL', fill: '#212121', stroke: '#9e9e9e', text: '#f5f5f5' };
    } else if (haystack.includes('nero ordinario') || haystack.includes('mesentericum')) {
      badgeSpec = { code: 'NO', fill: '#2e2e2e', stroke: '#bdbdbd', text: '#ffffff' };
    }

    if (badgeSpec) {
      const truffleSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
          <path d="M16 4 C23 4, 28 9, 27 16 C26 23, 21 28, 15 28 C9 28, 4 22, 5 15 C6 8, 10 4, 16 4 Z"
                fill="${badgeSpec.fill}" stroke="${badgeSpec.stroke}" stroke-width="2.2"/>
          <text x="16" y="20" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5"
                font-weight="800" fill="${badgeSpec.text}">${badgeSpec.code}</text>
        </svg>
      `.trim();

      return L.divIcon({
        className: 'custom-poi-icon',
        html: truffleSvg,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
      });
    }

    // Segnaposto generico / pin originale
    const redPinSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="28" height="38" viewBox="0 0 28 38">
        <path d="M14 1C7.37 1 2 6.37 2 13c0 8.5 12 23 12 23s12-14.5 12-23c0-6.63-5.37-12-12-12z"
              fill="#dc2626" stroke="#ffffff" stroke-width="2"/>
        <circle cx="14" cy="13" r="4.5" fill="#ffffff"/>
      </svg>
    `.trim();

    return L.divIcon({
      className: 'custom-poi-icon',
      html: redPinSvg,
      iconSize: [28, 38],
      iconAnchor: [14, 37],
      popupAnchor: [0, -34]
    });
  }

  function suppressDuplicateDefaultMarkers(mapInstance, visitPois) {
    if (!mapInstance || !visitPois || visitPois.length === 0) return;

    mapInstance.eachLayer((layer) => {
      if (!layer || typeof layer.getLatLng !== 'function') return;
      if (mapInstance._stFutureVisitGroup && mapInstance._stFutureVisitGroup.hasLayer(layer)) {
        return;
      }
      if (mapInstance._stVerifiedPoisGroup && mapInstance._stVerifiedPoisGroup.hasLayer(layer)) {
        return;
      }

      const ll = layer.getLatLng();
      if (!ll) return;

      const isSameCoord = visitPois.some(
        (vp) => Math.abs(Number(vp.lat) - ll.lat) < 0.00004 && Math.abs(Number(vp.lng) - ll.lng) < 0.00004
      );

      if (isSameCoord && layer._icon && !layer._icon.classList.contains('st-future-visit-svg-icon')) {
        layer._icon.style.display = 'none';
        if (layer._shadow) {
          layer._shadow.style.display = 'none';
        }
      }
    });
  }

  /**
   * Disegna sulla mappa secondaria tutti i punti accertati dell'elenco POI principale
   * usando esattamente le loro icone originali
   */
  function renderVerifiedPoisOnSecondaryMap(mapInstance, allPois) {
    const L = window.L;
    if (!mapInstance || !L || !isSecondaryGeologyMap(mapInstance)) return;

    if (!mapInstance._stVerifiedPoisGroup) {
      mapInstance._stVerifiedPoisGroup = L.layerGroup().addTo(mapInstance);
    }

    const verifiedGroup = mapInstance._stVerifiedPoisGroup;
    verifiedGroup.clearLayers();

    const verifiedPois = allPois.filter((poi) => poi && !isFutureVisitPoi(poi));

    verifiedPois.forEach((poi) => {
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const originalIcon = getOriginalLeafletIconForPoi(poi);
      const markerOptions = originalIcon ? { icon: originalIcon, zIndexOffset: 750 } : { zIndexOffset: 750 };
      const marker = L.marker([lat, lng], markerOptions);

      const title = escapeHtml(poi.note || poi.name || poi.marker || 'Tartufaia accertata');
      const altText = Number.isFinite(Number(poi.altitude))
        ? `<br><small>⛰️ Quota: ${Math.round(Number(poi.altitude))} m</small>`
        : '';
      const dateText = poi.date ? `<br><small>📅 ${escapeHtml(poi.date)}</small>` : '';

      marker.bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:175px;">
          <strong style="color:#15803d;">${title}</strong>
          <br><small style="color:#334155;font-weight:600;">✓ Punto elenco principale</small>
          ${altText}
          ${dateText}
          <br><small style="color:#64748b;">Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}</small>
        </div>
      `);

      marker.addTo(verifiedGroup);
    });
  }

  function renderFutureVisitMarkersOnMap(mapInstance) {
    const L = window.L;
    if (!mapInstance || !L) return;

    const pois = readPoiList();

    if (isSecondaryGeologyMap(mapInstance)) {
      renderVerifiedPoisOnSecondaryMap(mapInstance, pois);
    }

    if (!mapInstance._stFutureVisitGroup) {
      mapInstance._stFutureVisitGroup = L.layerGroup().addTo(mapInstance);
    }

    const group = mapInstance._stFutureVisitGroup;
    group.clearLayers();

    const visitPois = pois.filter(isFutureVisitPoi);
    const icon = createFutureVisitDivIcon();

    visitPois.forEach((poi) => {
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const marker = L.marker([lat, lng], { icon, zIndexOffset: 850 });
      const title = escapeHtml(stripOrdinaryPoiSuffixes(poi.note || FIXED_PREFIX));
      const altText = Number.isFinite(Number(poi.altitude))
        ? `<br><small>⛰️ Quota: ${Math.round(Number(poi.altitude))} m</small>`
        : '';
      const dateText = poi.date ? `<br><small>📅 ${escapeHtml(poi.date)}</small>` : '';

      marker.bindPopup(`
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

      marker.addTo(group);
    });

    setTimeout(() => suppressDuplicateDefaultMarkers(mapInstance, visitPois), 100);
  }

  function refreshAllMapsMarkers() {
    if (window._stRegisteredMaps && Array.isArray(window._stRegisteredMaps)) {
      window._stRegisteredMaps.forEach((m) => {
        if (m && m._container && document.body.contains(m._container)) {
          renderFutureVisitMarkersOnMap(m);
        }
      });
    }
    const geoBox = document.getElementById(SECONDARY_MAP_CONTAINER_ID);
    if (geoBox && geoBox._leaflet_map_ref) {
      renderFutureVisitMarkersOnMap(geoBox._leaflet_map_ref);
    }
  }

  function buildFixedVisitNote(userNote) {
    const trimmed = stripOrdinaryPoiSuffixes(userNote);
    if (!trimmed) return FIXED_PREFIX;
    if (trimmed.toLowerCase().startsWith('da visitare')) {
      const rest = trimmed
        .slice('da visitare'.length)
        .replace(/^[\s\-—:]+/, '')
        .trim();
      return rest ? `${FIXED_PREFIX} — ${rest}` : FIXED_PREFIX;
    }
    return `${FIXED_PREFIX} — ${trimmed}`;
  }

  function saveFutureVisitPoi(lat, lng, customNote) {
    const currentList = readPoiList();
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    const alreadyExists = currentList.find(
      (item) =>
        isFutureVisitPoi(item) &&
        Math.abs(Number(item.lat) - roundedLat) < 0.00004 &&
        Math.abs(Number(item.lng) - roundedLng) < 0.00004
    );

    if (alreadyExists) {
      showToast("Punto già presente nell'elenco POI.");
      return alreadyExists;
    }

    const nowIso = new Date().toISOString();
    const formattedNote = buildFixedVisitNote(customNote);

    const newPoi = {
      id: `poi-visit-${Date.now()}`,
      lat: roundedLat,
      lng: roundedLng,
      note: formattedNote,
      savedAt: nowIso,
      date: formatDisplayDate(nowIso),
      marker: SAFE_VALID_POI_MARKER,
      type: FUTURE_VISIT_TYPE
    };

    currentList.push(newPoi);
    writePoiList(currentList);

    refreshAllMapsMarkers();
    syncPoiListViewImmediately();
    showToast(`Salvato in elenco POI: "${formattedNote}"`);
    return newPoi;
  }

  function findPoiListContainer() {
    const activeView = document.getElementById('active-module-view');
    if (activeView) {
      if (activeView.dataset.activeModule === 'elenco_poi') {
        return activeView;
      }
      const viewText = activeView.textContent || '';
      if (viewText.includes('Elenco Punti') || (viewText.includes('Lat:') && viewText.includes('Elimina'))) {
        return activeView;
      }
    }

    const deleteBtns = document.querySelectorAll('button[data-action="deletePoi"], .btn-danger');
    for (let i = 0; i < deleteBtns.length; i += 1) {
      const btn = deleteBtns[i];
      if (btn.offsetParent === null) continue;
      const card = btn.closest('.module-card');
      if (card && card.parentElement && (card.textContent || '').includes('Lat:')) {
        return card.parentElement;
      }
    }

    return null;
  }

  function normalizeVisitCardLayout(card) {
    if (!card) return;
    card.style.borderLeft = '';

    const heading = card.querySelector('h3, h4, strong, .poi-title, .card-title') || card.firstElementChild;
    if (heading) {
      heading.style.color = '#e8f5e9';
      heading.style.display = 'flex';
      heading.style.alignItems = 'center';
      heading.style.gap = '8px';
      heading.style.fontSize = '1.08rem';
      heading.style.fontWeight = '700';
      heading.style.margin = '0 0 8px 0';
    }

    const goBtn = card.querySelector('[data-action="goToPoi"], .btn-primary');
    if (goBtn && goBtn.parentElement) {
      const row = goBtn.parentElement;
      row.style.display = 'flex';
      row.style.gap = '8px';
      row.style.alignItems = 'stretch';
      row.style.marginTop = '10px';
      row.style.width = '100%';

      const rowButtons = Array.from(row.querySelectorAll('button'));
      rowButtons.forEach((b) => {
        b.style.flex = '1 1 0';
        b.style.display = 'inline-flex';
        b.style.alignItems = 'center';
        b.style.justifyContent = 'center';
        b.style.gap = '6px';
        b.style.padding = '9px 8px';
        b.style.fontSize = '0.88rem';
        b.style.whiteSpace = 'nowrap';
      });
    }

    const delBtn = card.querySelector('[data-action="deletePoi"], .btn-danger');
    if (delBtn) {
      delBtn.style.width = '100%';
      delBtn.style.marginTop = '8px';
      delBtn.style.display = 'flex';
      delBtn.style.alignItems = 'center';
      delBtn.style.justifyContent = 'center';
      delBtn.style.gap = '6px';
    }
  }

  function buildClonedNativePoiCard(poi, index, realPoiTemplateCard) {
    const coordKey = getPoiCoordKey(poi.lat, poi.lng);
    const cleanTitle = stripOrdinaryPoiSuffixes(poi.note || FIXED_PREFIX);
    const lat4 = Number(poi.lat).toFixed(4);
    const lng4 = Number(poi.lng).toFixed(4);

    if (realPoiTemplateCard && isRealPoiCardElement(realPoiTemplateCard)) {
      const card = realPoiTemplateCard.cloneNode(true);
      delete card.dataset.stSvgEnhanced;
      card.dataset.stInjectedVisitKey = coordKey;

      const heading = card.querySelector('h3, h4, strong, .poi-title, .card-title') || card.firstElementChild;
      if (heading) {
        heading.innerHTML = '';
        const iconWrap = document.createElement('span');
        iconWrap.className = 'st-poi-list-visit-svg';
        iconWrap.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
        iconWrap.innerHTML = FUTURE_VISIT_SVG_INLINE;
        heading.appendChild(iconWrap);
        heading.appendChild(document.createTextNode(cleanTitle));
      }

      const paragraphs = Array.from(card.querySelectorAll('p, div, span')).filter(
        (el) => el.children.length === 0 && (el.textContent || '').trim().length > 0
      );

      paragraphs.forEach((el) => {
        const txt = (el.textContent || '').trim();
        if (/^Data:/i.test(txt)) {
          el.textContent = `Data: ${poi.date || ''}`;
        } else if (/^Lat:/i.test(txt)) {
          el.textContent = `Lat: ${lat4}, Lng: ${lng4}`;
        } else if (/^Quota:/i.test(txt)) {
          el.textContent = Number.isFinite(Number(poi.altitude))
            ? `Quota: ${Math.round(Number(poi.altitude))} m`
            : 'Quota: -- m';
        }
      });

      const actionBtns = card.querySelectorAll('[data-action-args]');
      actionBtns.forEach((btn) => {
        btn.setAttribute('data-action-args', JSON.stringify([index]));
      });

      const goBtn = card.querySelector('[data-action="goToPoi"], .btn-primary');
      if (goBtn) {
        goBtn.addEventListener('click', (e) => {
          const mainMap = (window._stRegisteredMaps || []).find(
            (m) =>
              m &&
              m._container &&
              m._container.id !== SECONDARY_MAP_CONTAINER_ID &&
              document.body.contains(m._container)
          );
          if (mainMap) {
            e.stopPropagation();
            const closeGeo = document.getElementById('st-btn-close-geo');
            if (closeGeo) closeGeo.click();
            mainMap.setView([Number(poi.lat), Number(poi.lng)], 16);
          }
        });
      }

      const delBtn = card.querySelector('[data-action="deletePoi"], .btn-danger');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const updated = readPoiList().filter(
            (item) =>
              !(
                (poi.id && item.id === poi.id) ||
                (Math.abs(Number(item.lat) - Number(poi.lat)) < 0.00004 &&
                  Math.abs(Number(item.lng) - Number(poi.lng)) < 0.00004)
              )
          );
          writePoiList(updated);
          card.remove();
          refreshAllMapsMarkers();
          showToast('Punto eliminato.');
        });
      }

      normalizeVisitCardLayout(card);
      return card;
    }

    const card = document.createElement('div');
    card.className = 'module-card';
    card.dataset.stInjectedVisitKey = coordKey;

    const altText = Number.isFinite(Number(poi.altitude))
      ? `${Math.round(Number(poi.altitude))} m`
      : '-- m';

    card.innerHTML = `
      <h3>
        <span class="st-poi-list-visit-svg" style="display:inline-flex;align-items:center;flex-shrink:0;">${FUTURE_VISIT_SVG_INLINE}</span>${escapeHtml(cleanTitle)}
      </h3>
      <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0;">Data: ${escapeHtml(poi.date || '')}</p>
      <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0;">Lat: ${lat4}, Lng: ${lng4}</p>
      <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0 8px 0;">Quota: ${altText}</p>
      <div>
        <button type="button" class="btn-primary" data-action="goToPoi" data-action-args='[${index}]'>🎯 Vai</button>
        <button type="button" class="btn-secondary" data-action="sharePoi" data-action-args='[${index}]'>🔗 Condividi</button>
        <button type="button" class="btn-secondary" data-action="editPoi" data-action-args='[${index}]'>✏️ Modifica</button>
      </div>
      <button type="button" class="btn-danger" data-action="deletePoi" data-action-args='[${index}]'>🗑️ Elimina</button>
    `;

    const goBtn = card.querySelector('[data-action="goToPoi"]');
    if (goBtn) {
      goBtn.addEventListener('click', (e) => {
        const mainMap = (window._stRegisteredMaps || []).find(
          (m) =>
            m &&
            m._container &&
            m._container.id !== SECONDARY_MAP_CONTAINER_ID &&
            document.body.contains(m._container)
        );
        if (mainMap) {
          e.stopPropagation();
          const closeGeo = document.getElementById('st-btn-close-geo');
          if (closeGeo) closeGeo.click();
          mainMap.setView([Number(poi.lat), Number(poi.lng)], 16);
        }
      });
    }

    const delBtn = card.querySelector('[data-action="deletePoi"]');
    if (delBtn) {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const updated = readPoiList().filter(
          (item) =>
            !(
              (poi.id && item.id === poi.id) ||
              (Math.abs(Number(item.lat) - Number(poi.lat)) < 0.00004 &&
                Math.abs(Number(item.lng) - Number(poi.lng)) < 0.00004)
            )
        );
        writePoiList(updated);
        card.remove();
        refreshAllMapsMarkers();
        showToast('Punto eliminato.');
      });
    }

    normalizeVisitCardLayout(card);
    return card;
  }

  function syncPoiListViewImmediately() {
    if (isMutatingDom) return;
    const container = findPoiListContainer();
    if (!container) return;

    isMutatingDom = true;
    try {
      const pois = readPoiList();
      if (!Array.isArray(pois)) return;

      const existingDomCoords = new Set();
      const allCards = Array.from(container.querySelectorAll('.module-card'));

      allCards.forEach((card) => {
        if (card.dataset.stInjectedVisitKey && !isRealPoiCardElement(card)) {
          card.remove();
          return;
        }

        if (card.dataset.stInjectedVisitKey) {
          if (existingDomCoords.has(card.dataset.stInjectedVisitKey)) {
            card.remove();
            return;
          }
          existingDomCoords.add(card.dataset.stInjectedVisitKey);
        }

        const txt = card.textContent || '';
        const match = txt.match(/Lat:\s*(-?\d+\.\d+),\s*Lng:\s*(-?\d+\.\d+)/i);
        if (match) {
          const key = getPoiCoordKey(parseFloat(match[1]), parseFloat(match[2]));
          existingDomCoords.add(key);
        }
      });

      const validPoiCards = Array.from(container.querySelectorAll('.module-card')).filter(isRealPoiCardElement);
      const nativeTemplateCard =
        validPoiCards.find((c) => !c.dataset.stInjectedVisitKey) || validPoiCards[0] || null;

      pois.forEach((poi, index) => {
        if (!poi || !isFutureVisitPoi(poi)) return;
        const coordKey = getPoiCoordKey(poi.lat, poi.lng);

        if (existingDomCoords.has(coordKey)) {
          return;
        }

        existingDomCoords.add(coordKey);
        const newCard = buildClonedNativePoiCard(poi, index, nativeTemplateCard);
        const currentCards = container.querySelectorAll('.module-card');
        if (currentCards.length > 0) {
          currentCards[currentCards.length - 1].insertAdjacentElement('afterend', newCard);
        } else {
          container.appendChild(newCard);
        }
      });

      enhancePoiListCardsWithSvg(container);
    } finally {
      isMutatingDom = false;
    }
  }

  function enhancePoiListCardsWithSvg(targetContainer) {
    const container = targetContainer || findPoiListContainer();
    if (!container) return;

    const pois = readPoiList();
    if (!Array.isArray(pois) || pois.length === 0) return;

    const cards = container.querySelectorAll('.module-card');
    cards.forEach((card) => {
      if (!isRealPoiCardElement(card)) return;

      const textContent = (card.textContent || '').toLowerCase();
      const hasFixedPrefix = textContent.includes('da visitare');

      let isVisitCard = hasFixedPrefix;
      const btn = card.querySelector('[data-action-args]');
      if (!isVisitCard && btn) {
        try {
          const args = JSON.parse(btn.getAttribute('data-action-args') || '[]');
          const idx = Array.isArray(args) ? Number(args[0]) : -1;
          if (Number.isFinite(idx) && pois[idx] && isFutureVisitPoi(pois[idx])) {
            isVisitCard = true;
          }
        } catch {
          // Ignora errore parsing data-action-args
        }
      }

      if (!isVisitCard) return;

      const heading = card.querySelector('h3, h4, strong, .poi-title, .card-title') || card.firstElementChild;
      if (!heading) return;

      const ordinaryImages = heading.querySelectorAll('img');
      ordinaryImages.forEach((img) => img.remove());

      const innerSpans = heading.querySelectorAll('span:not(.st-poi-list-visit-svg)');
      innerSpans.forEach((sp) => {
        const spTxt = (sp.textContent || '').trim();
        if (LEADING_EMOJI_LIST.includes(spTxt) || sp.querySelector('svg')) {
          sp.remove();
        }
      });

      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let currentNode = walker.nextNode();
      while (currentNode) {
        textNodes.push(currentNode);
        currentNode = walker.nextNode();
      }

      textNodes.forEach((tNode) => {
        const withoutEmoji = stripLeadingEmojis(tNode.nodeValue || '');
        const cleaned = stripOrdinaryPoiSuffixes(withoutEmoji);
        tNode.nodeValue = cleaned;
      });

      if (!heading.querySelector('.st-poi-list-visit-svg')) {
        const iconWrap = document.createElement('span');
        iconWrap.className = 'st-poi-list-visit-svg';
        iconWrap.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
        iconWrap.innerHTML = FUTURE_VISIT_SVG_INLINE;
        heading.insertBefore(iconWrap, heading.firstChild);
      }

      normalizeVisitCardLayout(card);
    });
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
          <div style="width:30px;height:36px;flex-shrink:0;">${FUTURE_VISIT_SVG}</div>
          <div>
            <div style="font-size:15px;font-weight:700;color:#38bdf8;">${FIXED_PREFIX}</div>
            <div style="font-size:11.5px;color:#94a3b8;">Lat: ${lat.toFixed(5)} · Lng: ${lng.toFixed(5)}</div>
          </div>
        </div>
        <label for="st-visit-note-input" style="display:block;font-size:12.5px;color:#cbd5e1;margin-bottom:6px;">
          Nota (verrà salvata come <strong>"${FIXED_PREFIX} — Nota"</strong> nell'elenco principale):
        </label>
        <input id="st-visit-note-input" type="text" placeholder="Es. Contatto marne/alluvioni fosso..."
               style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:14px;margin-bottom:14px;">
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="st-visit-cancel-btn"
                  style="padding:9px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:700;font-size:13px;cursor:pointer;">
            Annulla
          </button>
          <button type="button" id="st-visit-save-btn"
                  style="padding:9px 16px;border-radius:10px;border:1px solid #38bdf8;background:#0284c7;color:#ffffff;font-weight:700;font-size:13px;cursor:pointer;">
            Salva in Elenco
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const inputEl = document.getElementById('st-visit-note-input');
    const cancelBtn = document.getElementById('st-visit-cancel-btn');
    const saveBtn = document.getElementById('st-visit-save-btn');
    let isSaving = false;

    const handleConfirmSave = () => {
      if (isSaving) return;
      isSaving = true;
      saveFutureVisitPoi(lat, lng, inputEl ? inputEl.value : '');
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

  function attachLongPressToSecondaryMap(mapInstance) {
    if (!isSecondaryGeologyMap(mapInstance) || mapInstance._stLongPressAttached) return;
    mapInstance._stLongPressAttached = true;

    const container = mapInstance.getContainer();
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

    mapInstance.on('contextmenu', (e) => {
      if (e && e.latlng) {
        openFutureVisitDialog(e.latlng.lat, e.latlng.lng);
      }
    });
  }

  function registerLeafletHooks() {
    if (!window.L || !window.L.Map || window.L.Map._stExplorePoiHooked) return false;
    window.L.Map._stExplorePoiHooked = true;
    window._stRegisteredMaps = window._stRegisteredMaps || [];

    window.L.Map.addInitHook(function () {
      const mapRef = this;
      window._stRegisteredMaps.push(mapRef);

      setTimeout(() => {
        if (isSecondaryGeologyMap(mapRef)) {
          const container = mapRef.getContainer();
          if (container) {
            container._leaflet_map_ref = mapRef;
          }
          attachLongPressToSecondaryMap(mapRef);
        }
        renderFutureVisitMarkersOnMap(mapRef);
      }, 80);
    });

    return true;
  }

  function syncAfterPoiListChange() {
    sanitizeAndDeduplicateStoredPois();
    refreshAllMapsMarkers();
    syncPoiListViewImmediately();
  }

  function hookStorageSync() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stExplorePoiSyncHooked) return;

    const wrapped = function (key) {
      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY && !isInternalSync) {
        setTimeout(syncAfterPoiListChange, 60);
      }
    };
    wrapped._stExplorePoiSyncHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function bindUiActionListeners() {
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest('button, [data-action]');
        if (!btn) return;
        const actionName = (btn.dataset.action || '').toLowerCase();
        const btnText = (btn.textContent || '').trim().toLowerCase();

        if (actionName.includes('delete') || actionName.includes('elimina') || btnText === 'elimina') {
          setTimeout(syncAfterPoiListChange, 150);
        }

        if (
          actionName.includes('poi') ||
          btnText.includes('punti') ||
          btnText.includes('elenco') ||
          btnText.includes('tartufaie') ||
          btnText.includes('chiudi')
        ) {
          setTimeout(syncPoiListViewImmediately, 80);
          setTimeout(syncPoiListViewImmediately, 260);
        }
      },
      true
    );
  }

  function init() {
    sanitizeAndDeduplicateStoredPois();
    hookStorageSync();
    bindUiActionListeners();
    syncPoiListViewImmediately();

    if (!registerLeafletHooks()) {
      const timer = setInterval(() => {
        if (registerLeafletHooks()) {
          clearInterval(timer);
        }
      }, 100);
    }

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (isMutatingDom) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        syncPoiListViewImmediately();
      }, 140);
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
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
    refreshMarkers: refreshAllMapsMarkers,
    syncListNow: syncPoiListViewImmediately,
    getFutureVisitSvg: () => FUTURE_VISIT_SVG
  };
})();
