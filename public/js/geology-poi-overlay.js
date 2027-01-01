/**
 * SmartTrufflePath - Modulo Dedicato Overlay POI e Pressione Prolungata su Carta Geologica
 * File: js/geology-poi-overlay.js (da copiare anche in public/js/geology-poi-overlay.js)
 *
 * Funzionalità:
 * 1. Importa tutte le tartufaie accertate dall'elenco principale (`poi_list`) sulla Carta
 *    Geologica (`#st-geology-leaflet-box`) con le ICONE ORIGINALI delle specie senza lampeggio.
 * 2. Gestisce la pressione prolungata (long-press ~550ms) sulla Carta Geologica per salvare
 *    nuovi punti "Da visitare — <Nota>" nell'elenco principale (`poi_list`).
 * 3. Rende il punto "Da visitare" VISIBILE SUBITO nell'elenco POI senza riavviare l'app,
 *    clonando una card POI esistente e sostituendo l'icona gialla con l'icona SVG azzurra/oro
 *    con bussola (anche dopo un eventuale riavvio).
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const SAFE_VALID_POI_MARKER = '📍';
  const FIXED_PREFIX = 'Da visitare';
  const SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';
  const LONG_PRESS_DURATION_MS = 550;
  const MOVE_TOLERANCE_PX = 16;

  const registeredMaps = [];
  let isRenderingNow = false;
  let isMutatingPoiListDom = false;
  let lastLongPressHandled = { timestamp: 0, lat: 0, lng: 0 };

  // Icona SVG originale dedicata esclusivamente ai "Posti da visitare" (mappa)
  const FUTURE_VISIT_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42" fill="none">
      <defs>
        <filter id="stOverlayVisitShadow" x="0" y="0" width="34" height="42" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.55"/>
        </filter>
      </defs>
      <path d="M17 2C9.82 2 4 7.82 4 15C4 24.25 17 38 17 38C17 38 30 24.25 30 15C30 7.82 24.18 2 17 2Z"
            fill="#0284c7" stroke="#facc15" stroke-width="2.2" filter="url(#stOverlayVisitShadow)"/>
      <circle cx="17" cy="14.5" r="7.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.2"/>
      <polygon points="17,9 19.3,14.5 17,20 14.7,14.5" fill="#facc15"/>
      <circle cx="17" cy="14.5" r="1.4" fill="#ffffff"/>
    </svg>
  `.trim();

  // Variante compatta inline per le card dell'elenco POI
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

  function getCoordKey4(lat, lng) {
    return `${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
  }

  function readAllPois() {
    let list = [];
    try {
      const raw = localStorage.getItem(POI_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    } catch {
      // Errore lettura localStorage
    }

    if (list.length === 0 && Array.isArray(window.poiList) && window.poiList.length > 0) {
      return window.poiList.slice();
    }
    if (
      list.length === 0 &&
      window.appState &&
      Array.isArray(window.appState.poiList) &&
      window.appState.poiList.length > 0
    ) {
      return window.appState.poiList.slice();
    }

    return list;
  }

  function writeAllPois(list) {
    try {
      localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora errori quota storage
    }

    if (Array.isArray(window.poiList)) {
      window.poiList.length = 0;
      list.forEach((item) => window.poiList.push(item));
    }
    if (window.appState && Array.isArray(window.appState.poiList)) {
      window.appState.poiList.length = 0;
      list.forEach((item) => window.appState.poiList.push(item));
    }
  }

  function findMainMapInstance() {
    const candidates = registeredMaps.slice();
    if (Array.isArray(window._stRegisteredMaps)) {
      window._stRegisteredMaps.forEach((m) => {
        if (!candidates.includes(m)) candidates.push(m);
      });
    }
    if (window.map && !candidates.includes(window.map)) {
      candidates.push(window.map);
    }
    if (window.mainMap && !candidates.includes(window.mainMap)) {
      candidates.push(window.mainMap);
    }

    return (
      candidates.find(
        (m) => m && m._container && m._container.id !== SECONDARY_MAP_CONTAINER_ID
      ) || null
    );
  }

  function getOriginalSpeciesIcon(poi) {
    const L = window.L;
    if (!L) return null;

    // 1. Clona direttamente l'icona del marker corrispondente dalla mappa principale
    const mainMap = findMainMapInstance();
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
          Math.abs(ll.lat - Number(poi.lat)) < 0.00005 &&
          Math.abs(ll.lng - Number(poi.lng)) < 0.00005 &&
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

    // 2. Factory globali eventuali dell'app principale
    if (typeof window.getPoiIcon === 'function') {
      try {
        const res = window.getPoiIcon(poi);
        if (res) return res;
      } catch {
        // Prosegue con fallback SVG
      }
    }
    if (typeof window.createPoiIcon === 'function') {
      try {
        const res = window.createPoiIcon(poi);
        if (res) return res;
      } catch {
        // Prosegue con fallback SVG
      }
    }

    // 3. Fallback fedele alle sagome SVG originali delle specie di tartufo
    const haystack = `${poi.marker || ''} ${poi.note || ''} ${poi.species || ''} ${poi.specie || ''}`.toLowerCase();

    let badgeSpec = null;
    if (haystack.includes('bianco pregiato') || haystack.includes('magnatum') || haystack.includes('🥔')) {
      badgeSpec = { code: 'BP', fill: '#e6c27a', stroke: '#7c5822', text: '#2b1d08' };
    } else if (haystack.includes('nero pregiato') || haystack.includes('melanosporum') || haystack.includes('⚫')) {
      badgeSpec = { code: 'NP', fill: '#1f2421', stroke: '#d4af37', text: '#f5e6b3' };
    } else if (haystack.includes('scorzone') || haystack.includes('estivo') || haystack.includes('aestivum') || haystack.includes('☀️')) {
      badgeSpec = { code: 'SC', fill: '#5c4033', stroke: '#e0a96d', text: '#fff3e0' };
    } else if (haystack.includes('uncinato') || haystack.includes('uncinatum') || haystack.includes('🍂')) {
      badgeSpec = { code: 'UN', fill: '#3e2723', stroke: '#ff9800', text: '#ffe0b2' };
    } else if (haystack.includes('bianchetto') || haystack.includes('marzuolo') || haystack.includes('borchii') || haystack.includes('⚪')) {
      badgeSpec = { code: 'BI', fill: '#f5efe0', stroke: '#a1887f', text: '#3e2723' };
    } else if (haystack.includes('brumale moscato') || haystack.includes('moschatum') || haystack.includes('🪻')) {
      badgeSpec = { code: 'BM', fill: '#311b92', stroke: '#b39ddb', text: '#ede7f6' };
    } else if (haystack.includes('brumale') || haystack.includes('❄️')) {
      badgeSpec = { code: 'BR', fill: '#263238', stroke: '#90a4ae', text: '#eceff1' };
    } else if (haystack.includes('nero liscio') || haystack.includes('macrosporum') || haystack.includes('🟤')) {
      badgeSpec = { code: 'NL', fill: '#212121', stroke: '#9e9e9e', text: '#f5f5f5' };
    } else if (haystack.includes('nero ordinario') || haystack.includes('mesentericum') || haystack.includes('🪨')) {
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

  function buildVerifiedPoisSignature(verifiedPois) {
    return verifiedPois
      .map(
        (p) =>
          `${p.id || ''}:${Number(p.lat).toFixed(5)}:${Number(p.lng).toFixed(5)}:${p.marker || ''}:${p.note || ''}:${p.altitude || ''}`
      )
      .join('|');
  }

  function renderVerifiedPoisOnMap(secMap, forceRedraw) {
    const L = window.L;
    if (!secMap || !L || !isSecondaryGeologyMap(secMap) || isRenderingNow) return;

    const verifiedPois = readAllPois().filter((poi) => poi && !isFutureVisitPoi(poi));
    const currentSignature = buildVerifiedPoisSignature(verifiedPois);

    if (
      !forceRedraw &&
      secMap._stGeologyPoiOverlayGroup &&
      secMap._stGeologyPoiOverlaySignature === currentSignature
    ) {
      return;
    }

    isRenderingNow = true;
    try {
      if (!secMap._stGeologyPoiOverlayGroup) {
        secMap._stGeologyPoiOverlayGroup = L.layerGroup().addTo(secMap);
      }

      const group = secMap._stGeologyPoiOverlayGroup;
      group.clearLayers();
      secMap._stGeologyPoiOverlaySignature = currentSignature;

      verifiedPois.forEach((poi) => {
        const lat = Number(poi.lat);
        const lng = Number(poi.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const icon = getOriginalSpeciesIcon(poi);
        const markerOptions = icon ? { icon, zIndexOffset: 790 } : { zIndexOffset: 790 };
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

        marker.addTo(group);
      });
    } finally {
      isRenderingNow = false;
    }
  }

  /**
   * Verifica che un elemento DOM sia una vera scheda POI (escludendo card informative)
   */
  function isRealPoiCardElement(card) {
    if (!card || !card.classList || !card.classList.contains('module-card')) return false;
    const txt = card.textContent || '';
    if (txt.includes('Come funziona la navigazione') || txt.includes('Come orientarti:')) {
      return false;
    }
    return txt.includes('Lat:') && Boolean(card.querySelector('[data-action="deletePoi"], .btn-danger'));
  }

  /**
   * Rimuove eventuali emoji iniziali (surrogate pairs) senza usare character class regex
   */
  function stripLeadingPinEmojis(str) {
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

  /**
   * Sostituisce l'icona gialla standard (`📍` / `<svg>`) di `app.js` sulle schede "Da visitare"
   * con l'icona SVG azzurra/oro dedicata, uniformando anche colore titolo e pulsanti
   */
  function applyFutureVisitSvgToCard(card) {
    if (!isRealPoiCardElement(card)) return;
    const cardTxt = (card.textContent || '').toLowerCase();
    if (!cardTxt.includes('da visitare')) return;

    const heading = card.querySelector('h3, h4, strong, .poi-title, .card-title') || card.firstElementChild;
    if (!heading) return;

    heading.querySelectorAll('img, svg').forEach((el) => {
      if (!el.closest('.st-overlay-visit-svg')) {
        el.remove();
      }
    });
    heading.querySelectorAll('span:not(.st-overlay-visit-svg)').forEach((sp) => {
      const spTxt = (sp.textContent || '').trim();
      if (spTxt === '📍' || spTxt === '🧭' || spTxt === '') {
        sp.remove();
      }
    });

    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let current = walker.nextNode();
    while (current) {
      textNodes.push(current);
      current = walker.nextNode();
    }
    textNodes.forEach((tNode) => {
      const withoutPins = stripLeadingPinEmojis(tNode.nodeValue || '');
      const cleaned = withoutPins
        .replace(/\s*—\s*Bianco Pregiato\s*\([^)]+\)/gi, '')
        .replace(/\s*—\s*Segnaposto generico/gi, '');
      tNode.nodeValue = cleaned;
    });

    if (!heading.querySelector('.st-overlay-visit-svg')) {
      const iconWrap = document.createElement('span');
      iconWrap.className = 'st-overlay-visit-svg';
      iconWrap.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
      iconWrap.innerHTML = FUTURE_VISIT_SVG_INLINE;
      heading.insertBefore(iconWrap, heading.firstChild);
    }

    heading.style.color = '#e8f5e9';
    heading.style.display = 'flex';
    heading.style.alignItems = 'center';
    heading.style.gap = '8px';
    heading.style.fontSize = '1.08rem';
    heading.style.fontWeight = '700';
    heading.style.margin = '0 0 8px 0';
  }

  function findVisiblePoiListContainer() {
    const deleteBtns = document.querySelectorAll('button[data-action="deletePoi"], .btn-danger');
    for (let i = 0; i < deleteBtns.length; i += 1) {
      const btn = deleteBtns[i];
      if (btn.offsetParent === null) continue;
      const card = btn.closest('.module-card');
      if (card && card.parentElement && isRealPoiCardElement(card)) {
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

  function syncPoiListDomImmediately() {
    if (isMutatingPoiListDom) return;
    const container = findVisiblePoiListContainer();
    if (!container) return;

    isMutatingPoiListDom = true;
    try {
      const pois = readAllPois();
      const existingCoords = new Set();
      const cards = Array.from(container.querySelectorAll('.module-card'));

      cards.forEach((card) => {
        if (!isRealPoiCardElement(card)) return;
        applyFutureVisitSvgToCard(card);

        const match = (card.textContent || '').match(/Lat:\s*(-?\d+\.\d+),\s*Lng:\s*(-?\d+\.\d+)/i);
        if (match) {
          existingCoords.add(getCoordKey4(parseFloat(match[1]), parseFloat(match[2])));
        }
      });

      const templateCard = cards.find(isRealPoiCardElement) || null;

      pois.forEach((poi, index) => {
        if (!poi || !isFutureVisitPoi(poi)) return;
        const key4 = getCoordKey4(poi.lat, poi.lng);
        if (existingCoords.has(key4)) return;

        existingCoords.add(key4);
        const lat4 = Number(poi.lat).toFixed(4);
        const lng4 = Number(poi.lng).toFixed(4);
        const titleText = String(poi.note || FIXED_PREFIX)
          .replace(/\s*—\s*Segnaposto generico/gi, '')
          .trim();

        let newCard = null;
        if (templateCard) {
          newCard = templateCard.cloneNode(true);
          newCard.dataset.stOverlayInjectedKey = key4;

          const heading =
            newCard.querySelector('h3, h4, strong, .poi-title, .card-title') || newCard.firstElementChild;
          if (heading) {
            heading.innerHTML = `<span class="st-overlay-visit-svg" style="display:inline-flex;align-items:center;flex-shrink:0;">${FUTURE_VISIT_SVG_INLINE}</span>${escapeHtml(titleText)}`;
          }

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

          newCard.querySelectorAll('[data-action-args]').forEach((b) => {
            b.setAttribute('data-action-args', JSON.stringify([index]));
          });

          const delBtn = newCard.querySelector('[data-action="deletePoi"], .btn-danger');
          if (delBtn) {
            delBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              const updated = readAllPois().filter(
                (item) =>
                  !(
                    (poi.id && item.id === poi.id) ||
                    getCoordKey4(item.lat, item.lng) === key4
                  )
              );
              writeAllPois(updated);
              newCard.remove();
              refreshSecondaryOverlay(true);
              if (
                window.SmartTruffleExplorePoi &&
                typeof window.SmartTruffleExplorePoi.refreshMarkers === 'function'
              ) {
                window.SmartTruffleExplorePoi.refreshMarkers();
              }
            });
          }

          applyFutureVisitSvgToCard(newCard);
        } else {
          newCard = document.createElement('div');
          newCard.className = 'module-card';
          newCard.dataset.stOverlayInjectedKey = key4;
          newCard.innerHTML = `
            <h3 style="color:#e8f5e9;display:flex;align-items:center;gap:8px;font-size:1.08rem;font-weight:700;margin:0 0 8px 0;">
              <span class="st-overlay-visit-svg" style="display:inline-flex;align-items:center;flex-shrink:0;">${FUTURE_VISIT_SVG_INLINE}</span>${escapeHtml(titleText)}
            </h3>
            <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0;">Data: ${escapeHtml(poi.date || '')}</p>
            <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0;">Lat: ${lat4}, Lng: ${lng4}</p>
            <p style="font-size:0.84rem;color:#9cb39e;margin:3px 0 8px 0;">Quota: -- m</p>
            <button type="button" class="btn-danger" style="width:100%;" data-action="deletePoi" data-action-args='[${index}]'>🗑️ Elimina</button>
          `;
        }

        const currentCards = container.querySelectorAll('.module-card');
        if (currentCards.length > 0) {
          currentCards[currentCards.length - 1].insertAdjacentElement('afterend', newCard);
        } else {
          container.appendChild(newCard);
        }
      });
    } finally {
      isMutatingPoiListDom = false;
    }
  }

  function showToast(message) {
    let toast = document.getElementById('st-overlay-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'st-overlay-toast';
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

  function saveVisitPointFromOverlay(lat, lng, userNote) {
    const list = readAllPois();
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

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

    list.push(newPoi);
    writeAllPois(list);

    if (
      window.SmartTruffleExplorePoi &&
      typeof window.SmartTruffleExplorePoi.refreshMarkers === 'function'
    ) {
      window.SmartTruffleExplorePoi.refreshMarkers();
    }

    const secMap = getActiveSecondaryMap();
    const L = window.L;
    if (secMap && L) {
      const visitIcon = L.divIcon({
        className: 'st-future-visit-svg-icon',
        html: FUTURE_VISIT_SVG,
        iconSize: [34, 42],
        iconAnchor: [17, 40],
        popupAnchor: [0, -36]
      });
      L.marker([roundedLat, roundedLng], { icon: visitIcon, zIndexOffset: 860 })
        .bindPopup(`<strong>${escapeHtml(formattedNote)}</strong>`)
        .addTo(secMap);
    }

    syncPoiListDomImmediately();
    showToast(`Salvato in elenco POI: "${formattedNote}"`);
  }

  function openVisitPointDialogFromOverlay(lat, lng) {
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
        <label for="st-overlay-visit-note-input" style="display:block;font-size:12.5px;color:#cbd5e1;margin-bottom:6px;">
          Nota (verrà salvata come <strong>"${FIXED_PREFIX} — Nota"</strong> nell'elenco principale):
        </label>
        <input id="st-overlay-visit-note-input" type="text" placeholder="Es. Contatto marne/alluvioni fosso..."
               style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:14px;margin-bottom:14px;">
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="st-overlay-visit-cancel-btn"
                  style="padding:9px 14px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-weight:700;font-size:13px;cursor:pointer;">
            Annulla
          </button>
          <button type="button" id="st-overlay-visit-save-btn"
                  style="padding:9px 16px;border-radius:10px;border:1px solid #38bdf8;background:#0284c7;color:#ffffff;font-weight:700;font-size:13px;cursor:pointer;">
            Salva in Elenco
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const inputEl = document.getElementById('st-overlay-visit-note-input');
    const cancelBtn = document.getElementById('st-overlay-visit-cancel-btn');
    const saveBtn = document.getElementById('st-overlay-visit-save-btn');
    let isSaving = false;

    const handleConfirmSave = () => {
      if (isSaving) return;
      isSaving = true;
      saveVisitPointFromOverlay(lat, lng, inputEl ? inputEl.value : '');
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
    if (!isSecondaryGeologyMap(secMap) || secMap._stOverlayLongPressAttached) return;
    secMap._stOverlayLongPressAttached = true;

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
          openVisitPointDialogFromOverlay(latlng.lat, latlng.lng);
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
        clearPress();
        const rect = container.getBoundingClientRect();
        const latlng = secMap.containerPointToLatLng([
          e.clientX - rect.left,
          e.clientY - rect.top
        ]);
        if (latlng) {
          openVisitPointDialogFromOverlay(latlng.lat, latlng.lng);
        }
      },
      true
    );

    secMap.on('contextmenu', (e) => {
      clearPress();
      if (e && e.latlng) {
        openVisitPointDialogFromOverlay(e.latlng.lat, e.latlng.lng);
      }
    });

    secMap.on('movestart zoomstart dragstart', clearPress);
  }

  function getActiveSecondaryMap() {
    const geoBox = document.getElementById(SECONDARY_MAP_CONTAINER_ID);
    if (!geoBox) return null;

    if (geoBox._stGeologyOverlayMapRef) {
      return geoBox._stGeologyOverlayMapRef;
    }

    const found = registeredMaps.find(
      (m) => m && m._container && m._container.id === SECONDARY_MAP_CONTAINER_ID
    );
    if (found) {
      geoBox._stGeologyOverlayMapRef = found;
      return found;
    }

    return null;
  }

  function refreshSecondaryOverlay(forceRedraw) {
    const secMap = getActiveSecondaryMap();
    if (secMap) {
      attachLongPressHandler(secMap);
      renderVerifiedPoisOnMap(secMap, Boolean(forceRedraw));
    }
  }

  function registerLeafletHook() {
    if (!window.L || !window.L.Map || window.L.Map._stGeologyPoiOverlayHooked) return false;
    window.L.Map._stGeologyPoiOverlayHooked = true;

    window.L.Map.addInitHook(function () {
      const mapRef = this;
      registeredMaps.push(mapRef);

      setTimeout(() => {
        if (isSecondaryGeologyMap(mapRef)) {
          const container = mapRef.getContainer();
          if (container) {
            container._stGeologyOverlayMapRef = mapRef;
          }
          attachLongPressHandler(mapRef);
          renderVerifiedPoisOnMap(mapRef, true);
        }
      }, 90);
    });

    return true;
  }

  function hookStorageChanges() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stGeologyPoiOverlayHooked) return;

    const wrapped = function (key) {
      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY) {
        setTimeout(() => {
          refreshSecondaryOverlay(false);
          syncPoiListDomImmediately();
        }, 80);
      }
    };
    wrapped._stGeologyPoiOverlayHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    hookStorageChanges();
    syncPoiListDomImmediately();

    if (!registerLeafletHook()) {
      const timer = setInterval(() => {
        if (registerLeafletHook()) {
          clearInterval(timer);
        }
      }, 100);
    }

    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest('button, [data-action]');
        if (!btn) return;
        const txt = (btn.textContent || '').trim().toLowerCase();
        if (
          btn.id === 'st-open-geology-map-btn' ||
          txt.includes('carta geologica') ||
          txt.includes('mappa geologica') ||
          txt === 'elimina'
        ) {
          setTimeout(() => refreshSecondaryOverlay(false), 150);
        }

        if (
          txt.includes('punti') ||
          txt.includes('elenco') ||
          txt.includes('tartufaie') ||
          txt.includes('chiudi')
        ) {
          setTimeout(syncPoiListDomImmediately, 80);
          setTimeout(syncPoiListDomImmediately, 260);
        }
      },
      true
    );

    if (typeof MutationObserver !== 'undefined' && document.body) {
      let lastModalPresent = false;
      const bodyObserver = new MutationObserver(() => {
        const isModalPresent = Boolean(document.getElementById(SECONDARY_MAP_CONTAINER_ID));
        if (isModalPresent && !lastModalPresent) {
          setTimeout(() => refreshSecondaryOverlay(true), 120);
        }
        lastModalPresent = isModalPresent;
      });
      bodyObserver.observe(document.body, { childList: true, subtree: false });

      const activeView = document.getElementById('active-module-view');
      if (activeView) {
        const viewObserver = new MutationObserver(() => {
          if (!isMutatingPoiListDom) {
            syncPoiListDomImmediately();
          }
        });
        viewObserver.observe(activeView, { childList: true, subtree: true });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.SmartTruffleGeologyPoiOverlay = {
    refresh: () => refreshSecondaryOverlay(true),
    syncList: syncPoiListDomImmediately
  };
})();
