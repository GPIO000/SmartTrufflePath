/**
 * SmartTrufflePath - Modulo Esplorazione Geologica & Segnaposti "Posti da Visitare"
 * File: js/map-geology-explore-poi.js (da copiare anche in public/js/map-geology-explore-poi.js)
 *
 * Funzionalità:
 * 1. Attiva la pressione prolungata (long-press ~650ms / tasto destro) esclusivamente sulla mappa
 *    secondaria (Carta Geologica `#st-geology-leaflet-box`).
 * 2. Salva il punto nell'elenco POI della mappa principale (`poi_list`) con la dicitura fissa
 *    "Da visitare — <Nota inserita>" (o "Da visitare" se la nota è vuota) e `type: 'to_visit'`.
 * 3. Visualizza sia sulla mappa secondaria che nella mappa principale e nell'elenco POI
 *    l'icona SVG dedicata (pin azzurro/oro con bussola) per tutti i punti "Da visitare".
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const FUTURE_VISIT_MARKER = '🧭';
  const FIXED_PREFIX = 'Da visitare';
  const SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';
  const LONG_PRESS_DURATION_MS = 650;
  const MOVE_TOLERANCE_PX = 12;

  let lastLongPressHandled = { timestamp: 0, lat: 0, lng: 0 };

  // Icona SVG originale dedicata per i "Posti da visitare"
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
   * Disegna/aggiorna i marker SVG "Da visitare" su qualsiasi mappa attiva (principale e secondaria)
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
      if (!isFutureVisitPoi(poi)) return;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const marker = L.marker([lat, lng], { icon, zIndexOffset: 500 });
      const title = escapeHtml(poi.note || FIXED_PREFIX);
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
  }

  function refreshAllMapsMarkers() {
    if (window._stRegisteredMaps && Array.isArray(window._stRegisteredMaps)) {
      window._stRegisteredMaps.forEach((m) => {
        if (m && m._container && document.body.contains(m._container)) {
          renderFutureVisitMarkersOnMap(m);
        }
      });
    }
  }

  /**
   * Formatta la nota con dicitura fissa iniziale "Da visitare" + nota utente (senza control chars)
   */
  function buildFixedVisitNote(userNote) {
    const trimmed = String(userNote || '').trim();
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

  /**
   * Salva un nuovo punto "Da visitare" nell'elenco principale `poi_list`
   */
  function saveFutureVisitPoi(lat, lng, customNote) {
    const nowIso = new Date().toISOString();
    const formattedNote = buildFixedVisitNote(customNote);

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

    refreshAllMapsMarkers();
    enhancePoiListCardsWithSvg();
    showToast(`Salvato in elenco POI: "${formattedNote}"`);
    return newPoi;
  }

  /**
   * Mostra l'icona SVG originale anche nelle schede dell'elenco POI principale (`elenco_poi`)
   */
  function enhancePoiListCardsWithSvg() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'elenco_poi') return;

    const pois = readPoiList();
    if (!Array.isArray(pois) || pois.length === 0) return;

    const cards = activeView.querySelectorAll('.module-card');
    cards.forEach((card) => {
      if (card.dataset.stVisitSvgApplied === 'true') return;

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
      card.dataset.stVisitSvgApplied = 'true';
      card.style.borderLeft = '3px solid #0284c7';

      const heading = card.querySelector('h3, h4, strong');
      if (heading && !heading.querySelector('.st-poi-list-visit-svg')) {
        const iconWrap = document.createElement('span');
        iconWrap.className = 'st-poi-list-visit-svg';
        iconWrap.style.cssText = 'display:inline-flex;align-items:center;margin-right:6px;';
        iconWrap.innerHTML = FUTURE_VISIT_SVG_INLINE;
        heading.insertBefore(iconWrap, heading.firstChild);
      }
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

  /**
   * Modale compatta sulla mappa secondaria per inserire la nota accanto alla dicitura fissa "Da visitare"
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
   * Collega la pressione prolungata (touch ~650ms + contextmenu desktop) SOLO alla mappa secondaria
   */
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

  /**
   * Registra l'hook su Leaflet:
   * - Sulla mappa secondaria: abilita pressione prolungata + mostra icona SVG
   * - Sulla mappa principale: non aggiunge bottoni né intercetta touch, ma disegna l'icona SVG
   *   dei punti "Da visitare" salvati in `poi_list`
   */
  function registerLeafletHooks() {
    if (!window.L || !window.L.Map || window.L.Map._stExplorePoiHooked) return false;
    window.L.Map._stExplorePoiHooked = true;
    window._stRegisteredMaps = window._stRegisteredMaps || [];

    window.L.Map.addInitHook(function () {
      const mapRef = this;
      window._stRegisteredMaps.push(mapRef);

      setTimeout(() => {
        renderFutureVisitMarkersOnMap(mapRef);
        if (isSecondaryGeologyMap(mapRef)) {
          attachLongPressToSecondaryMap(mapRef);
        }
      }, 80);
    });

    return true;
  }

  function hookStorageSync() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stExplorePoiSyncHooked) return;

    const wrapped = function (key) {
      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY) {
        setTimeout(() => {
          refreshAllMapsMarkers();
          enhancePoiListCardsWithSvg();
        }, 80);
      }
    };
    wrapped._stExplorePoiSyncHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    hookStorageSync();
    enhancePoiListCardsWithSvg();

    if (!registerLeafletHooks()) {
      const timer = setInterval(() => {
        if (registerLeafletHooks()) {
          clearInterval(timer);
        }
      }, 100);
    }

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        enhancePoiListCardsWithSvg();
      }, 120);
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
    getFutureVisitSvg: () => FUTURE_VISIT_SVG
  };
})();
