/**
 * SmartTrufflePath - Gestione Automatica Quota Punti Salvati e Profilo Area
 * 1. Calcola e salva in automatico la quota altimetrica (m s.l.m.) per tutti i punti salvati sulla mappa.
 * 2. Quando si seleziona un punto in Previsione Uscita Tartufi (o si cambia quota), aggiorna
 *    automaticamente sia la Quota reale area di ricerca sia il Profilo area (Umido / Equilibrato /
 *    Fresco-Collina / Ventilato-Quota) e ricalcola subito la previsione.
 * 3. Sincronizza anche automaticamente la specie del punto nel menu Specie se il punto ha una specie.
 * Posizione: js/poi-altitude-manager.js e public/js/poi-altitude-manager.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';

  const SPECIES_IDENTIFIERS = [
    { id: 0, keys: ['[tartufo bianco pregiato]', '[tartufo bianco]', 'magnatum', 'bianco pregiato', '🥔'] },
    { id: 1, keys: ['[tartufo nero pregiato]', '[tartufo nero]', 'melanosporum', 'nero pregiato', '⚫'] },
    { id: 2, keys: ['[tartufo nero liscio]', 'macrosporum', 'nero liscio', '🟤'] },
    { id: 3, keys: ['[tartufo nero brumale]', 'brumale', 'invernale', '❄️'] },
    { id: 4, keys: ['[tartufo brumale moscato]', 'moschatum', 'moscato', '🪻'] },
    { id: 5, keys: ['[tartufo scorzone]', 'aestivum', 'scorzone', '☀️'] },
    { id: 6, keys: ['[tartufo uncinato]', 'uncinatum', 'uncinato', '🍂'] },
    { id: 7, keys: ['[tartufo bianchetto]', 'borchii', 'albidum', 'bianchetto', 'marzuolo', '⚪'] },
    { id: 8, keys: ['[tartufo nero ordinario]', 'mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario', '🪨'] }
  ];

  let isEnriching = false;
  let lastSyncedLocState = '';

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

  function extractCoreName(note) {
    return String(note || '')
      .split('—')[0]
      .split(' - ')[0]
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
  }

  function suggestProfileIdByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function detectSpeciesIdFromPoi(poi) {
    const raw = `${poi?.marker || ''} ${poi?.note || ''}`.toLowerCase();
    for (const sp of SPECIES_IDENTIFIERS) {
      if (sp.keys.some((k) => raw.includes(k))) {
        return sp.id;
      }
    }
    return null;
  }

  function syncAltitudeMaps(poi, index, altitude) {
    if (!Number.isFinite(altitude)) return;
    const rounded = Math.round(altitude);

    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (customMap[`poi_${index}`] !== rounded) {
      customMap[`poi_${index}`] = rounded;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);
    }

    const core = extractCoreName(poi?.note);
    if (core) {
      const luoghiMap = readJSON(ALTITUDE_MAP_KEY, {});
      if (luoghiMap[core] !== rounded) {
        luoghiMap[core] = rounded;
        writeJSON(ALTITUDE_MAP_KEY, luoghiMap);
      }
    }
  }

  async function fetchElevationMeters(lat, lng) {
    const cacheKey = `st_poi_dem_${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
    const cached = readJSON(cacheKey, null);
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
        writeJSON(cacheKey, { alt: rounded, ts: Date.now() });
        return rounded;
      }
    } catch {
      // ignore
    }
    return null;
  }

  async function autoPopulateAllPoiAltitudes() {
    if (isEnriching) return;
    const pois = readJSON('poi_list', []);
    if (!Array.isArray(pois) || pois.length === 0) return;

    isEnriching = true;
    let updatedAny = false;

    try {
      for (let i = 0; i < pois.length; i += 1) {
        const poi = pois[i];
        if (!poi) continue;
        const lat = Number(poi.lat);
        const lng = Number(poi.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        if (Number.isFinite(Number(poi.altitude))) {
          syncAltitudeMaps(poi, i, Number(poi.altitude));
          continue;
        }

        const fetchedAlt = await fetchElevationMeters(lat, lng);
        if (Number.isFinite(fetchedAlt)) {
          pois[i].altitude = fetchedAlt;
          syncAltitudeMaps(pois[i], i, fetchedAlt);
          updatedAny = true;
        }
      }

      if (updatedAny) {
        writeJSON('poi_list', pois);
        renderPoiListAltitudeLines();
      }
    } finally {
      isEnriching = false;
    }
  }

  function renderPoiListAltitudeLines() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'elenco_poi') return;

    const pois = readJSON('poi_list', []);
    if (!Array.isArray(pois) || pois.length === 0) return;

    const cards = activeView.querySelectorAll('.module-card');
    cards.forEach((card) => {
      if (card.querySelector('.st-poi-auto-alt-line')) return;

      const textContent = card.textContent || '';
      if (/Quota:\s*-?\d+\s*m/i.test(textContent)) return;

      const btn = card.querySelector('[data-action-args]');
      if (!btn) return;
      let poiIdx = -1;
      try {
        const args = JSON.parse(btn.getAttribute('data-action-args') || '[]');
        if (Array.isArray(args) && Number.isFinite(Number(args[0]))) {
          poiIdx = Number(args[0]);
        }
      } catch {
        return;
      }

      const poi = pois[poiIdx];
      if (!poi || !Number.isFinite(Number(poi.altitude))) return;

      const paragraphs = Array.from(card.querySelectorAll('p'));
      const coordsP = paragraphs.find((p) => (p.textContent || '').includes('Lat:'));
      if (!coordsP) return;

      const altLine = document.createElement('p');
      altLine.className = 'st-poi-auto-alt-line';
      altLine.style.cssText = 'font-size:0.8rem; color:#9cb39e; margin:2px 0 8px 0;';
      altLine.textContent = `Quota: ${Math.round(Number(poi.altitude))} m`;
      coordsP.insertAdjacentElement('afterend', altLine);
    });
  }

  function resolveAltitudeForForecastOption(locId, optEl) {
    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (locId && Number.isFinite(Number(customMap[locId]))) {
      return Math.round(Number(customMap[locId]));
    }

    if (locId && locId.startsWith('poi_')) {
      const idx = parseInt(locId.split('_')[1], 10);
      const pois = readJSON('poi_list', []);
      if (pois[idx] && Number.isFinite(Number(pois[idx].altitude))) {
        return Math.round(Number(pois[idx].altitude));
      }
    }

    const optText = optEl ? (optEl.textContent || '') : '';
    const mAlt = optText.match(/(\d{2,4})\s*m\b/i);
    if (mAlt) {
      return parseInt(mAlt[1], 10);
    }

    const luoghiMap = readJSON(ALTITUDE_MAP_KEY, {});
    const core = extractCoreName(optText.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim());
    if (core && Number.isFinite(Number(luoghiMap[core]))) {
      return Math.round(Number(luoghiMap[core]));
    }

    return null;
  }

  function syncForecastAreaProfileWithLocation() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') {
      lastSyncedLocState = '';
      return;
    }

    const locationSelect = document.getElementById('truffle-forecast-location');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    const altInput = document.getElementById('st-forecast-altitude-input');
    const hintEl = document.getElementById('truffle-forecast-area-hint');
    if (!locationSelect || !areaSelect) return;

    const locId = locationSelect.value || 'current_gps';
    const selectedOpt = locationSelect.selectedOptions[0];
    let resolvedAlt = resolveAltitudeForForecastOption(locId, selectedOpt);

    if (!Number.isFinite(resolvedAlt) && altInput && altInput.value !== '') {
      const inputNum = parseFloat(altInput.value);
      if (Number.isFinite(inputNum)) {
        resolvedAlt = Math.round(inputNum);
      }
    }

    const stateSignature = `${locId}:${resolvedAlt ?? 'none'}`;
    if (lastSyncedLocState === stateSignature) return;
    lastSyncedLocState = stateSignature;

    // 1. Allinea anche la specie nel menu a tendina se il punto selezionato ha una specie specifica
    if (speciesSelect && locId.startsWith('poi_')) {
      const idx = parseInt(locId.split('_')[1], 10);
      const pois = readJSON('poi_list', []);
      const spId = detectSpeciesIdFromPoi(pois[idx]);
      if (spId !== null && String(speciesSelect.value) !== String(spId)) {
        const hasOption = Array.from(speciesSelect.options).some((o) => String(o.value) === String(spId));
        if (hasOption) {
          speciesSelect.value = String(spId);
        }
      }
    }

    // 2. Aggiorna l'input quota e forza il profilo area corrispondente alla quota reale
    if (Number.isFinite(resolvedAlt)) {
      if (altInput && document.activeElement !== altInput) {
        altInput.value = String(resolvedAlt);
        altInput.dataset.boundLoc = locId;
      }

      const targetProfile = suggestProfileIdByAltitude(resolvedAlt);
      if (targetProfile) {
        const hasProfileOpt = Array.from(areaSelect.options).some((o) => o.value === targetProfile);
        if (hasProfileOpt && areaSelect.value !== targetProfile) {
          areaSelect.value = targetProfile;
          localStorage.setItem(`truffle_area_manual_${locId}`, 'true');
          areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }

      if (hintEl) {
        const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
        hintEl.dataset.customAltApplied = `${locId}:${resolvedAlt}`;
        hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${resolvedAlt} m s.l.m.</strong> → profilo: <strong>${profileLabel}</strong>`;
        hintEl.style.display = 'block';
      }
    }
  }

  function hookPoiStorageUpdates() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem.__stAltHooked) return;

    const wrappedSetItem = function (key) {
      origSetItem.apply(this, arguments);
      if (key === 'poi_list') {
        setTimeout(() => {
          autoPopulateAllPoiAltitudes();
        }, 120);
      }
    };
    wrappedSetItem.__stAltHooked = true;
    Storage.prototype.setItem = wrappedSetItem;
  }

  function init() {
    hookPoiStorageUpdates();
    autoPopulateAllPoiAltitudes();
    renderPoiListAltitudeLines();
    syncForecastAreaProfileWithLocation();

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') {
        lastSyncedLocState = '';
        setTimeout(syncForecastAreaProfileWithLocation, 50);
        setTimeout(syncForecastAreaProfileWithLocation, 220);
      }
    }, true);

    document.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'st-forecast-altitude-apply') {
        lastSyncedLocState = '';
        setTimeout(syncForecastAreaProfileWithLocation, 80);
      }
    }, true);

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        renderPoiListAltitudeLines();
        syncForecastAreaProfileWithLocation();
      }, 150);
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
