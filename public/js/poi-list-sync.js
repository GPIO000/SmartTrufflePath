/**
 * SmartTrufflePath - Modulo Dedicato Sincronizzazione Elenco POI, Anti-Duplicazione e Navigazione
 * File: js/poi-list-sync.js (da copiare anche in public/js/poi-list-sync.js)
 *
 * Risolve definitivamente la doppia comparsa dei punti nell'elenco:
 * - Quando salvi un punto (sia da mappa principale sia da Carta Geologica), `app.js` renderizza
 *   la sua card nativa (a volte con coordinate arrotondate diversamente o prima/dopo il nostro sync),
 *   mentre i nostri script iniettavano una seconda card clonata.
 * - Ora `syncPoiListNow()` scansiona TUTTE le card nel DOM, unifica e deduplica sia per `id`
 *   sia per prossimità geografica (~30 metri) che per testo identico, rimuovendo qualsiasi seconda
 *   card sullo stesso punto (anche dopo il rendering ritardato di `app.js`).
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const FIXED_PREFIX = 'Da visitare';
  const SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';
  const DUPLICATE_RADIUS_DEG = 0.0003; // ~30 metri

  let isMutatingListDom = false;
  let isDeduplicatingStorage = false;
  let syncDebounceTimer = null;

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

  function getCoordKey4(lat, lng) {
    return `${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
  }

  function isCloseCoords(lat1, lng1, lat2, lng2) {
    const dLat = Math.abs(Number(lat1) - Number(lat2));
    const dLng = Math.abs(Number(lng1) - Number(lng2));
    if (!Number.isFinite(dLat) || !Number.isFinite(dLng)) return false;
    return dLat <= DUPLICATE_RADIUS_DEG && dLng <= DUPLICATE_RADIUS_DEG;
  }

  function areSamePlacePois(a, b) {
    if (!a || !b) return false;
    if (a.id && b.id && a.id === b.id) return true;
    if (!isCloseCoords(a.lat, a.lng, b.lat, b.lng)) return false;

    const aVisit = isFutureVisitPoi(a);
    const bVisit = isFutureVisitPoi(b);
    if (aVisit && bVisit) return true;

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

  function deduplicatePoiArray(list) {
    if (!Array.isArray(list)) return { list: [], changed: false };
    const result = [];
    let changed = false;

    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || !Number.isFinite(Number(item.lat)) || !Number.isFinite(Number(item.lng))) {
        changed = true;
        continue;
      }

      const existingIdx = result.findIndex((kept) => areSamePlacePois(kept, item));
      if (existingIdx === -1) {
        result.push(item);
      } else {
        changed = true;
        const kept = result[existingIdx];
        const keptNoteLen = String(kept.note || '').length;
        const itemNoteLen = String(item.note || '').length;
        const mergedAlt = Number.isFinite(Number(item.altitude))
          ? Number(item.altitude)
          : kept.altitude;

        result[existingIdx] = {
          ...(itemNoteLen > keptNoteLen ? item : kept),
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

    const { list: cleanList, changed } = deduplicatePoiArray(rawList);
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
    const { list: cleanList } = deduplicatePoiArray(list);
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

  function findMainMap() {
    const candidates = [];
    if (Array.isArray(window._stRegisteredMaps)) {
      window._stRegisteredMaps.forEach((m) => candidates.push(m));
    }
    if (window.map) candidates.push(window.map);
    if (window.mainMap) candidates.push(window.mainMap);

    document.querySelectorAll('.leaflet-container').forEach((el) => {
      if (el._stLeafletMapInstance) candidates.push(el._stLeafletMapInstance);
      if (el._leaflet_map_ref) candidates.push(el._leaflet_map_ref);
    });

    return (
      candidates.find(
        (m) =>
          m &&
          m._container &&
          m._container.id !== SECONDARY_MAP_CONTAINER_ID &&
          document.body.contains(m._container)
      ) || null
    );
  }

  function triggerNavigationToPoi(poi, index) {
    const freshList = readStoredPois();
    syncRuntimeArrays(freshList);

    const resolvedIndex = freshList.findIndex(
      (item) =>
        (poi.id && item.id === poi.id) ||
        isCloseCoords(item.lat, item.lng, poi.lat, poi.lng)
    );
    const targetIdx = resolvedIndex !== -1 ? resolvedIndex : index;
    const targetPoi = freshList[targetIdx] || poi;

    const lat = Number(targetPoi.lat);
    const lng = Number(targetPoi.lng);
    const label = String(targetPoi.note || targetPoi.name || FIXED_PREFIX);

    try {
      localStorage.setItem(
        'active_navigation_target',
        JSON.stringify({
          id: targetPoi.id || `poi-${targetIdx}`,
          lat,
          lng,
          name: label,
          note: label
        })
      );
      localStorage.setItem('selected_target_poi', targetPoi.id || `poi_${targetIdx}`);
    } catch {
      // Ignora errori storage
    }

    const closeGeo = document.getElementById('st-btn-close-geo');
    if (closeGeo) closeGeo.click();

    if (typeof window.goToPoi === 'function') {
      try {
        window.goToPoi(targetIdx);
        return;
      } catch {
        // Prosegue con fallback
      }
    }

    if (typeof window.startNavigation === 'function') {
      try {
        window.startNavigation(lat, lng, label);
        return;
      } catch {
        // Prosegue con fallback
      }
    }

    const allButtons = Array.from(document.querySelectorAll('button, a, [data-action]'));
    const backMapBtn = allButtons.find((el) => {
      if (el.offsetParent === null) return false;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      return t === '← mappa' || t === 'mappa';
    });
    if (backMapBtn) backMapBtn.click();

    const centerMap = () => {
      const mainMap = findMainMap();
      if (!mainMap || !mainMap._container || !document.body.contains(mainMap._container)) {
        return;
      }
      if (typeof mainMap.invalidateSize === 'function') {
        mainMap.invalidateSize();
      }
      mainMap.setView([lat, lng], 16, { animate: false });
    };

    [0, 120, 300, 600].forEach((ms) => setTimeout(centerMap, ms));

    if (
      window.SmartTruffleGeologyPoiOverlay &&
      typeof window.SmartTruffleGeologyPoiOverlay.refresh === 'function'
    ) {
      setTimeout(() => window.SmartTruffleGeologyPoiOverlay.refresh(), 200);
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
          () => {
            const latestList = readStoredPois();
            syncRuntimeArrays(latestList);

            setTimeout(() => {
              if (document.body.contains(card) && card.offsetParent !== null) {
                triggerNavigationToPoi(poi, realIndex);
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
          const updated = readStoredPois().filter(
            (item) =>
              !((poi.id && item.id === poi.id) || isCloseCoords(item.lat, item.lng, poi.lat, poi.lng))
          );
          writeStoredPois(updated);
          card.remove();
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

        // Se esiste già una card visibile entro ~30m, rimuove immediatamente il doppione DOM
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

        // Se questo POI in localStorage è già stato associato a una card precedente, rimuove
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

      // Inserisce nel DOM solo i POI di localStorage che non hanno ancora alcuna card visibile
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

  function scheduleSync(delayMs) {
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(syncPoiListNow, delayMs || 80);
  }

  function hookLocalStorage() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stPoiListSyncHooked) return;

    const wrapped = function (key, value) {
      if (key === POI_STORAGE_KEY && !isDeduplicatingStorage) {
        try {
          const parsed = JSON.parse(value);
          if (Array.isArray(parsed)) {
            const { list: cleanList } = deduplicatePoiArray(parsed);
            syncRuntimeArrays(cleanList);
            origSetItem.call(this, key, JSON.stringify(cleanList));
            scheduleSync(60);
            setTimeout(syncPoiListNow, 350);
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
        setTimeout(syncPoiListNow, 350);
        setTimeout(syncPoiListNow, 900);
      }
    };
    wrapped._stPoiListSyncHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    hookLocalStorage();
    syncPoiListNow();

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
      },
      true
    );

    if (typeof MutationObserver !== 'undefined') {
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
    goTo: triggerNavigationToPoi
  };
})();
