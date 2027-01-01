/**
 * SmartTrufflePath - Modulo Dedicato Importazione POI Accertati su Carta Geologica
 * File: js/geology-poi-overlay.js (da copiare anche in public/js/geology-poi-overlay.js)
 *
 * Correzione anti-lampeggio:
 * - Il MutationObserver sul body scattava a ogni caricamento di una tessera Leaflet
 *   (aggiunta di ogni tag <img> nella mappa), invocando `group.clearLayers()` in loop.
 * - Ora `renderVerifiedPoisOnMap` esegue una firma dei dati (`lastRenderedSignature`):
 *   se l'elenco dei POI accertati e l'istanza della mappa secondaria non sono cambiati,
 *   non distrugge né ricrea alcun marker, eliminando completamente ogni lampeggio.
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const SECONDARY_MAP_CONTAINER_ID = 'st-geology-leaflet-box';

  const registeredMaps = [];
  let isRenderingNow = false;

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

    // Se i POI già disegnati su questa istanza mappa sono identici, NON ridisegnare (evita ogni lampeggio)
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
        setTimeout(() => refreshSecondaryOverlay(false), 80);
      }
    };
    wrapped._stGeologyPoiOverlayHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    hookStorageChanges();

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
      },
      true
    );

    if (typeof MutationObserver !== 'undefined' && document.body) {
      let lastModalPresent = false;
      const observer = new MutationObserver(() => {
        const isModalPresent = Boolean(document.getElementById(SECONDARY_MAP_CONTAINER_ID));
        // Esegue solo alla transizione chiuso -> aperto del modale, mai durante zoom/pan
        if (isModalPresent && !lastModalPresent) {
          setTimeout(() => refreshSecondaryOverlay(true), 120);
        }
        lastModalPresent = isModalPresent;
      });
      observer.observe(document.body, { childList: true, subtree: false });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.SmartTruffleGeologyPoiOverlay = {
    refresh: () => refreshSecondaryOverlay(true)
  };
})();
