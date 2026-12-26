/**
 * SmartTrufflePath - Gestione Automatica Quota Punti Salvati (POI)
 * Calcola e memorizza automaticamente l'altitudine reale (m s.l.m.) per ogni punto
 * creato o gia presente in `poi_list`, sincronizzandola con Previsione Uscita Tartufi
 * e Dove Andare Oggi e mostrandola nelle schede dell'Elenco Punti.
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const PENDING_COORDS = new Set();
  let syncInProgress = false;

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

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/gi, ' ')
      .trim();
  }

  function extractPlaceCoreName(note) {
    const raw = String(note || '').split('—')[0].split(' - ')[0].trim();
    const withoutProv = raw
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
    return withoutProv || raw;
  }

  function isValidPoi(poi) {
    if (!poi) return false;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    const t = String(poi.type || '').trim().toLowerCase();
    return t !== 'auto' && t !== 'sos';
  }

  function coordCacheKey(lat, lng) {
    return `st_poi_dem_${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
  }

  async function fetchElevationForCoords(lat, lng) {
    const key = coordCacheKey(lat, lng);
    const cached = readJSON(key, null);
    if (cached && Number.isFinite(Number(cached.alt))) {
      return Math.round(Number(cached.alt));
    }

    if (!navigator.onLine) return null;

    try {
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${encodeURIComponent(Number(lat).toFixed(4))}&longitude=${encodeURIComponent(Number(lng).toFixed(4))}`;
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const data = await resp.json();
      const elev = Array.isArray(data?.elevation) ? Number(data.elevation[0]) : NaN;
      if (Number.isFinite(elev)) {
        const rounded = Math.round(elev);
        writeJSON(key, { alt: rounded, ts: Date.now() });
        return rounded;
      }
    } catch {
      // ignore
    }
    return null;
  }

  function syncAltitudeMapsForPoi(poi, index, altitude) {
    const rounded = Math.round(Number(altitude));
    if (!Number.isFinite(rounded)) return;

    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (customMap[`poi_${index}`] !== rounded) {
      customMap[`poi_${index}`] = rounded;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);
    }

    const coreName = extractPlaceCoreName(poi?.note || '');
    if (coreName && normalizeText(coreName).length >= 3) {
      const luoghiMap = readJSON(ALTITUDE_MAP_KEY, {});
      if (!Number.isFinite(Number(luoghiMap[coreName]))) {
        luoghiMap[coreName] = rounded;
        writeJSON(ALTITUDE_MAP_KEY, luoghiMap);
      }
    }
  }

  async function resolveMissingPoiAltitudes() {
    if (syncInProgress) return;
    syncInProgress = true;

    try {
      const pois = readJSON('poi_list', []);
      if (!Array.isArray(pois) || pois.length === 0) return;

      let listUpdated = false;

      for (let i = 0; i < pois.length; i += 1) {
        const poi = pois[i];
        if (!isValidPoi(poi)) continue;

        if (Number.isFinite(Number(poi.altitude))) {
          syncAltitudeMapsForPoi(poi, i, Number(poi.altitude));
          continue;
        }

        const cKey = coordCacheKey(poi.lat, poi.lng);
        if (PENDING_COORDS.has(cKey)) continue;
        PENDING_COORDS.add(cKey);

        try {
          const elev = await fetchElevationForCoords(poi.lat, poi.lng);
          if (Number.isFinite(elev)) {
            const freshPois = readJSON('poi_list', []);
            if (freshPois[i] && Math.abs(Number(freshPois[i].lat) - Number(poi.lat)) < 0.0001) {
              freshPois[i].altitude = elev;
              writeJSON('poi_list', freshPois);
              syncAltitudeMapsForPoi(freshPois[i], i, elev);
              listUpdated = true;
            }
          }
        } finally {
          PENDING_COORDS.delete(cKey);
        }
      }

      if (listUpdated) {
        renderAltitudeOnPoiCards();
      }
    } finally {
      syncInProgress = false;
    }
  }

  function renderAltitudeOnPoiCards() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView) return;

    const pois = readJSON('poi_list', []);
    if (!Array.isArray(pois) || pois.length === 0) return;

    const cards = activeView.querySelectorAll('.module-card');
    cards.forEach((card) => {
      const text = card.textContent || '';
      if (/Quota\s*:\s*-?\d+\s*m/i.test(text)) return;

      const latLngMatch = text.match(/Lat:\s*(-?\d+(?:\.\d+)?),\s*Lng:\s*(-?\d+(?:\.\d+)?)/i);
      if (!latLngMatch) return;

      const cardLat = parseFloat(latLngMatch[1]);
      const cardLng = parseFloat(latLngMatch[2]);
      const matchedPoi = pois.find((p) => (
        p &&
        Number.isFinite(Number(p.altitude)) &&
        Math.abs(Number(p.lat) - cardLat) < 0.0005 &&
        Math.abs(Number(p.lng) - cardLng) < 0.0005
      ));

      if (!matchedPoi) return;

      const paragraphs = Array.from(card.querySelectorAll('p'));
      const coordsP = paragraphs.find((p) => /Lat:\s*-?\d+/i.test(p.textContent || ''));
      if (coordsP) {
        const quotaEl = document.createElement('p');
        quotaEl.style.cssText = 'font-size:0.8rem; color:#9cb39e; margin:2px 0 6px 0;';
        quotaEl.textContent = `Quota: ${Math.round(Number(matchedPoi.altitude))} m`;
        coordsP.insertAdjacentElement('afterend', quotaEl);
      }
    });
  }

  function hookStorageWrite() {
    const origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key) {
      origSetItem.apply(this, arguments);
      if (key === 'poi_list') {
        setTimeout(() => {
          resolveMissingPoiAltitudes();
        }, 80);
      }
    };
  }

  function init() {
    hookStorageWrite();
    resolveMissingPoiAltitudes();
    renderAltitudeOnPoiCards();

    const observer = new MutationObserver(() => {
      renderAltitudeOnPoiCards();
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
