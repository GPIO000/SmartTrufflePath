/**
 * SmartTrufflePath - Salvataggio e Sincronizzazione Automatica della Quota per i Punti Mappa
 * - Calcola e memorizza in automatico l'altitudine reale (m s.l.m.) per ogni punto salvato
 *   senza richiedere inserimenti manuali o pulsanti extra.
 * - Aggiorna automaticamente `poi.altitude`, `smarttruffle_forecast_custom_altitudes` e
 *   `smarttruffle_luoghi_altitudini` ogni volta che viene salvato o modificato un punto.
 * - Mostra `Quota: XXX m` su tutte le schede dell'Elenco Punti.
 * Posizione: js/poi-altitude-manager.js e public/js/poi-altitude-manager.js
 */
(function () {
  'use strict';

  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const POI_KEY = 'poi_list';

  let isUpdating = false;
  let backfillRunning = false;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }

  function extractPlaceCoreName(note) {
    const raw = String(note || '').split('—')[0].split(' - ')[0].trim();
    const withoutProv = raw
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
    return withoutProv || raw;
  }

  function syncAltitudeMaps(poiIndex, poi, roundedAlt) {
    if (!Number.isFinite(roundedAlt)) return;

    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (customMap[`poi_${poiIndex}`] !== roundedAlt) {
      customMap[`poi_${poiIndex}`] = roundedAlt;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);
    }

    const coreName = extractPlaceCoreName(poi?.note || '');
    if (coreName && !coreName.toLowerCase().includes('auto')) {
      const luoghiMap = readJSON(ALTITUDE_MAP_KEY, {});
      if (luoghiMap[coreName] !== roundedAlt) {
        luoghiMap[coreName] = roundedAlt;
        writeJSON(ALTITUDE_MAP_KEY, luoghiMap);
      }
    }
  }

  async function fetchElevationForCoords(lat, lng) {
    const latFixed = Number(lat).toFixed(4);
    const lngFixed = Number(lng).toFixed(4);
    const cacheKey = `st_poi_dem_${latFixed}_${lngFixed}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.alt))) {
      return Math.round(Number(cached.alt));
    }

    if (!navigator.onLine) return null;

    try {
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${encodeURIComponent(latFixed)}&longitude=${encodeURIComponent(lngFixed)}`;
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const data = await resp.json();
      const elev = Array.isArray(data?.elevation) ? Number(data.elevation[0]) : NaN;
      if (Number.isFinite(elev)) {
        const rounded = Math.round(elev);
        writeJSON(cacheKey, { alt: rounded, ts: Date.now() });
        return rounded;
      }
    } catch {
      // ignore
    }
    return null;
  }

  async function backfillAllMissingPoiAltitudes() {
    if (backfillRunning) return;
    backfillRunning = true;

    try {
      const pois = readJSON(POI_KEY, []);
      if (!Array.isArray(pois) || pois.length === 0) return;

      let changed = false;

      for (let i = 0; i < pois.length; i += 1) {
        const poi = pois[i];
        if (!poi) continue;
        const lat = Number(poi.lat);
        const lng = Number(poi.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const poiType = String(poi.type || '').trim().toLowerCase();
        if (poiType === 'auto' || poiType === 'sos') continue;

        if (Number.isFinite(Number(poi.altitude))) {
          const roundedExisting = Math.round(Number(poi.altitude));
          if (poi.altitude !== roundedExisting) {
            poi.altitude = roundedExisting;
            changed = true;
          }
          syncAltitudeMaps(i, poi, roundedExisting);
          continue;
        }

        const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
        if (Number.isFinite(Number(customMap[`poi_${i}`]))) {
          const roundedFromCustom = Math.round(Number(customMap[`poi_${i}`]));
          poi.altitude = roundedFromCustom;
          syncAltitudeMaps(i, poi, roundedFromCustom);
          changed = true;
          continue;
        }

        const fetchedAlt = await fetchElevationForCoords(lat, lng);
        if (Number.isFinite(fetchedAlt)) {
          // Rilegge poi_list per evitare sovrascritture se l'utente ha appena aggiunto/modificato un punto
          const freshPois = readJSON(POI_KEY, []);
          if (freshPois[i] && Number(freshPois[i].lat) === lat && Number(freshPois[i].lng) === lng) {
            freshPois[i].altitude = fetchedAlt;
            writeJSON(POI_KEY, freshPois);
            syncAltitudeMaps(i, freshPois[i], fetchedAlt);
            pois[i] = freshPois[i];
            changed = true;
          }
        }
      }

      if (changed) {
        renderMissingAltitudesInPoiList();
      }
    } finally {
      backfillRunning = false;
    }
  }

  function renderMissingAltitudesInPoiList() {
    if (isUpdating) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView) return;

    const moduleName = activeView.dataset.activeModule || '';
    if (moduleName && !['poi_list', 'elenco_punti', 'punti_salvati', 'mappa_punti'].includes(moduleName)) {
      return;
    }

    const pois = readJSON(POI_KEY, []);
    if (!Array.isArray(pois) || pois.length === 0) return;

    const cards = Array.from(activeView.querySelectorAll('.module-card, .ui-unified-card'));
    if (cards.length === 0) return;

    isUpdating = true;
    try {
      cards.forEach((card) => {
        const text = card.textContent || '';
        const coordMatch = text.match(/Lat:\s*([-\d.]+)\s*,\s*Lng:\s*([-\d.]+)/i);
        if (!coordMatch) return;

        const latVal = parseFloat(coordMatch[1]);
        const lngVal = parseFloat(coordMatch[2]);
        if (!Number.isFinite(latVal) || !Number.isFinite(lngVal)) return;

        let poiIndex = -1;
        for (let i = 0; i < pois.length; i += 1) {
          const p = pois[i];
          if (!p) continue;
          if (Math.abs(Number(p.lat) - latVal) < 0.0005 && Math.abs(Number(p.lng) - lngVal) < 0.0005) {
            poiIndex = i;
            break;
          }
        }
        if (poiIndex < 0) return;

        const poi = pois[poiIndex];
        const poiType = String(poi.type || '').trim().toLowerCase();
        if (poiType === 'auto' || poiType === 'sos') return;

        const altVal = Number.isFinite(Number(poi.altitude)) ? Math.round(Number(poi.altitude)) : null;
        if (!Number.isFinite(altVal)) return;

        if (!/Quota:\s*\d+\s*m/i.test(text)) {
          const metaParagraphs = Array.from(card.querySelectorAll('p, div, span'));
          const coordLine = metaParagraphs.find((el) => el.children.length === 0 && /Lat:\s*[-\d.]+/i.test(el.textContent || ''));
          if (coordLine && coordLine.parentNode) {
            const quotaEl = document.createElement(coordLine.tagName.toLowerCase());
            quotaEl.className = coordLine.className;
            quotaEl.style.cssText = coordLine.style.cssText;
            quotaEl.textContent = `Quota: ${altVal} m`;
            coordLine.parentNode.insertBefore(quotaEl, coordLine.nextSibling);
          }
        }
      });
    } finally {
      isUpdating = false;
    }
  }

  function installStorageHook() {
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      origSetItem.apply(this, arguments);
      if (key === POI_KEY) {
        setTimeout(() => {
          backfillAllMissingPoiAltitudes();
        }, 80);
      }
    };
  }

  function init() {
    installStorageHook();
    backfillAllMissingPoiAltitudes();
    renderMissingAltitudesInPoiList();

    window.addEventListener('online', () => {
      backfillAllMissingPoiAltitudes();
    });

    const observer = new MutationObserver(() => {
      if (!isUpdating) {
        renderMissingAltitudesInPoiList();
      }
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
})();
