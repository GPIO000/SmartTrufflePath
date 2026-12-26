/**
 * SmartTrufflePath - Filtro Punti Tartufaie & Aree Generiche in Previsione Uscita Tartufi
 * Risolve la selezione su Android/WebView intercettando il valore e agganciando
 * direttamente le aree generiche a coordinate virtuali di sessione riconosciute dal core dell'app.
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const REG_LUOGHI_CACHE_KEY = 'smarttruffle_reg_luoghi_options_cache';
  const SELECTED_GENERIC_AREA_KEY = 'smarttruffle_selected_generic_area';
  const VIRTUAL_AREA_PREFIX = 'generic_area::';

  const SPECIES_CATALOG = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacyTokens: ['[Tartufo Bianco]', 'BP'], shortName: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacyTokens: ['[Tartufo Nero]', 'NP'], shortName: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacyTokens: ['NL'], shortName: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacyTokens: ['BR'], shortName: 'Brumale', keywords: ['brumale', 'moscatuto', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacyTokens: ['MO'], shortName: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacyTokens: ['SE'], shortName: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacyTokens: ['UN'], shortName: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacyTokens: ['BM'], shortName: 'Bianchetto / Marzuolo', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacyTokens: ['NM'], shortName: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const PROVINCE_CENTROIDS = {
    AG: [37.31, 13.58], AL: [44.91, 8.61], AN: [43.62, 13.51], AO: [45.74, 7.32], AP: [42.85, 13.57],
    AQ: [42.35, 13.40], AR: [43.46, 11.88], AT: [44.90, 8.21], AV: [40.91, 14.79], BA: [41.12, 16.87],
    BG: [45.70, 9.67], BI: [45.56, 8.05], BL: [46.14, 12.22], BN: [41.13, 14.78], BO: [44.49, 11.34],
    BR: [40.64, 17.94], BS: [45.54, 10.22], BT: [41.23, 16.29], BZ: [46.50, 11.35], CA: [39.22, 9.12],
    CB: [41.56, 14.66], CE: [41.07, 14.33], CH: [42.35, 14.17], CL: [37.49, 14.06], CN: [44.38, 7.54],
    CO: [45.81, 9.08], CR: [45.13, 10.02], CS: [39.30, 16.25], CT: [37.50, 15.08], CZ: [38.91, 16.59],
    EN: [37.57, 14.28], FC: [44.22, 12.04], FE: [44.84, 11.62], FG: [41.46, 15.55], FI: [43.77, 11.25],
    FM: [43.16, 13.72], FR: [41.64, 13.34], GE: [44.41, 8.93], GO: [45.94, 13.62], GR: [42.76, 11.11],
    IM: [43.89, 8.03], IS: [41.59, 14.23], KR: [39.08, 17.12], LC: [45.85, 9.39], LE: [40.35, 18.17],
    LI: [43.55, 10.31], LO: [45.31, 9.50], LT: [41.47, 12.90], LU: [43.84, 10.50], MB: [45.58, 9.27],
    MC: [43.30, 13.45], ME: [38.19, 15.55], MI: [45.46, 9.19], MN: [45.16, 10.79], MO: [44.65, 10.92],
    MS: [44.04, 10.14], MT: [40.67, 16.60], NA: [40.85, 14.27], NO: [45.45, 8.62], NU: [40.32, 9.33],
    OR: [39.90, 8.59], PA: [38.12, 13.36], PC: [45.05, 9.69], PD: [45.41, 11.88], PE: [42.46, 14.21],
    PG: [43.11, 12.39], PI: [43.72, 10.40], PN: [45.96, 12.66], PO: [43.88, 11.10], PR: [44.80, 10.33],
    PT: [43.93, 10.92], PU: [43.91, 12.91], PV: [45.18, 9.16], PZ: [40.64, 15.80], RA: [44.42, 12.20],
    RC: [38.11, 15.65], RE: [44.70, 10.63], RG: [36.93, 14.73], RI: [42.40, 12.86], RM: [41.90, 12.50],
    RN: [44.06, 12.57], RO: [45.07, 11.79], SA: [40.68, 14.77], SI: [43.32, 11.33], SO: [46.17, 9.87],
    SP: [44.10, 9.82], SR: [37.08, 15.29], SS: [40.73, 8.56], SU: [39.16, 8.52], SV: [44.31, 8.48],
    TA: [40.47, 17.24], TE: [42.66, 13.70], TN: [46.07, 11.12], TO: [45.07, 7.69], TP: [38.02, 12.54],
    TR: [42.56, 12.64], TS: [45.65, 13.78], TV: [45.67, 12.24], UD: [46.07, 13.23], VA: [45.82, 8.82],
    VB: [45.92, 8.55], VC: [45.33, 8.42], VE: [45.44, 12.32], VI: [45.55, 11.55], VR: [45.44, 10.99],
    VT: [42.42, 12.11], VV: [38.68, 16.10]
  };

  let isUpdatingSelect = false;
  let lastSelectSignature = '';
  let cachedNativePois = null;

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

  function stripMarkerTokens(text) {
    let out = String(text || '');
    for (const sp of SPECIES_CATALOG) {
      out = out.replace(sp.token, '');
      for (const lt of sp.legacyTokens) {
        if (lt.startsWith('[')) out = out.replace(lt, '');
      }
    }
    return out.trim();
  }

  function cleanLeadingSymbols(text) {
    return String(text || '').replace(/^[^A-Za-z0-9À-ÖØ-öø-ÿ(]+/g, '').trim();
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const parenMatches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (parenMatches && parenMatches.length > 0) {
      for (const m of parenMatches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_CENTROIDS[code]) return code;
      }
    }
    return null;
  }

  function getAreaCanonicalKey(text) {
    return normalizeText(
      stripMarkerTokens(text)
        .split('—')[0]
        .split(' - ')[0]
        .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
        .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
    );
  }

  function detectSpecies(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of SPECIES_CATALOG) {
      if (raw.includes(sp.token) || sp.legacyTokens.some((lt) => raw === lt || raw.includes(lt))) {
        return sp;
      }
    }

    const norm = normalizeText(raw);
    for (const sp of SPECIES_CATALOG) {
      if (sp.keywords.some((kw) => norm.includes(kw))) {
        return sp;
      }
    }
    return null;
  }

  function isValidTrufflePoi(poi) {
    if (!poi) return false;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return false;
    return Boolean(detectSpecies(poi.marker) || detectSpecies(poi.note));
  }

  function suggestProfileIdByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  // Intercetta localStorage.getItem('poi_list') in sola lettura quando è selezionata un'area generica
  // così il core dell'app trova l'indice 'poi_999' con le coordinate reali dell'area selezionata!
  const originalGetItem = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key) {
    const raw = originalGetItem.call(this, key);
    if (key === 'poi_list') {
      const activeArea = sessionStorage.getItem(SELECTED_GENERIC_AREA_KEY);
      if (activeArea) {
        try {
          const parsedArea = JSON.parse(activeArea);
          const list = raw ? JSON.parse(raw) : [];
          if (Array.isArray(list) && parsedArea && Number.isFinite(parsedArea.lat) && Number.isFinite(parsedArea.lng)) {
            const virtualPoi = {
              lat: parsedArea.lat,
              lng: parsedArea.lng,
              note: parsedArea.label,
              marker: parsedArea.speciesToken || '[Tartufo Bianco Pregiato]',
              altitude: parsedArea.altitude ?? null,
              type: 'truffle_area_virtual'
            };
            const clone = list.slice();
            clone[999] = virtualPoi;
            return JSON.stringify(clone);
          }
        } catch {
          // fallback raw
        }
      }
    }
    return raw;
  };

  function captureRegistroPlacesIfVisible() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;
    const captured = [];
    Array.from(regSelect.options).forEach((opt) => {
      const val = (opt.value || '').trim();
      const txt = (opt.textContent || '').trim();
      if (!val || val === '__altro__' || val.startsWith('poi_')) return;
      const clean = cleanLeadingSymbols(txt || val);
      if (clean && clean.length >= 3) captured.push(clean);
    });
    if (captured.length > 0) {
      const existing = readJSON(REG_LUOGHI_CACHE_KEY, []);
      const merged = Array.from(new Set([...existing, ...captured]));
      writeJSON(REG_LUOGHI_CACHE_KEY, merged);
    }
  }

  function collectGenericAreas(pois) {
    const poiPureNames = new Set();
    (pois || []).forEach((p) => {
      const key = getAreaCanonicalKey(p?.note || '');
      if (key) poiPureNames.add(key);
    });

    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const ricevute = readJSON('ricevute_tartufi', []);
    const cachedRegLuoghi = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});

    const areaMap = new Map();

    const registerCandidate = (rawName, extra = {}) => {
      const cleanName = cleanLeadingSymbols(stripMarkerTokens(rawName));
      if (!cleanName || cleanName.length < 3) return;
      if (/posizione attuale gps/i.test(cleanName)) return;

      const canonical = getAreaCanonicalKey(cleanName);
      if (!canonical || poiPureNames.has(canonical)) return;

      const prov = extractProvinceCode(cleanName);
      const existing = areaMap.get(canonical);

      const altFromMap = Number.isFinite(Number(altMap[cleanName]))
        ? Number(altMap[cleanName])
        : (Number.isFinite(Number(altMap[canonical])) ? Number(altMap[canonical]) : null);

      const resolvedAlt = Number.isFinite(Number(extra.altitude))
        ? Number(extra.altitude)
        : (existing?.altitude ?? altFromMap);

      const bestDisplayName = (prov && !extractProvinceCode(existing?.displayName || ''))
        ? cleanName
        : (existing?.displayName || cleanName);

      areaMap.set(canonical, {
        canonical,
        displayName: bestDisplayName,
        provCode: prov || existing?.provCode || null,
        altitude: resolvedAlt,
        lastSpecies: extra.speciesObj || existing?.lastSpecies || null,
        totalGrams: (existing?.totalGrams || 0) + (Number(extra.grams) || 0)
      });
    };

    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((l) => registerCandidate(typeof l === 'string' ? l : (l?.nome || l?.luogo || '')));
    }
    if (Array.isArray(cachedRegLuoghi)) {
      cachedRegLuoghi.forEach((l) => registerCandidate(l));
    }
    if (Array.isArray(ricevute)) {
      ricevute.forEach((r) => registerCandidate(r?.luogo || r?.zona || r?.localita || ''));
    }
    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const luogo = h.luogo || h.zona || h.localita || '';
        const noteAltMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const alt = Number.isFinite(Number(h.altitude))
          ? Number(h.altitude)
          : (noteAltMatch ? Number(noteAltMatch[1]) : null);
        registerCandidate(luogo, {
          altitude: alt,
          speciesObj: detectSpecies(h.specie || ''),
          grams: parseFloat(h.peso) || 0
        });
      });
    }

    return Array.from(areaMap.values()).sort((a, b) => a.displayName.localeCompare(b.displayName, 'it'));
  }

  async function resolveGenericAreaCoords(area) {
    const cacheKey = `st_generic_area_geo_${area.canonical}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(cached.lat) && Number.isFinite(cached.lng)) {
      return cached;
    }

    const cleanQuery = area.displayName.replace(/\([A-Za-z]{2}\)/g, '').trim();
    if (navigator.onLine && cleanQuery) {
      try {
        const q = encodeURIComponent(`${cleanQuery}, Italia`);
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`, {
          headers: { 'Accept-Language': 'it' }
        });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0]) {
            const lat = Number(arr[0].lat);
            const lng = Number(arr[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              const res = { lat, lng };
              writeJSON(cacheKey, res);
              return res;
            }
          }
        }
      } catch {
        // fallback centroid
      }
    }

    if (area.provCode && PROVINCE_CENTROIDS[area.provCode]) {
      const [lat, lng] = PROVINCE_CENTROIDS[area.provCode];
      return { lat, lng };
    }

    const gpsSaved = readJSON('gps_last_known_position', null);
    if (gpsSaved && Number.isFinite(Number(gpsSaved.lat)) && Number.isFinite(Number(gpsSaved.lng))) {
      return { lat: Number(gpsSaved.lat), lng: Number(gpsSaved.lng) };
    }

    return { lat: 41.07, lng: 14.33 };
  }

  async function activateGenericAreaSelection(area, selectEl) {
    const coords = await resolveGenericAreaCoords(area);
    const payload = {
      canonical: area.canonical,
      label: area.displayName,
      lat: coords.lat,
      lng: coords.lng,
      altitude: Number.isFinite(area.altitude) ? Math.round(area.altitude) : null,
      speciesToken: area.lastSpecies ? area.lastSpecies.token : null
    };
    sessionStorage.setItem(SELECTED_GENERIC_AREA_KEY, JSON.stringify(payload));

    if (Number.isFinite(payload.altitude)) {
      const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customAltMap.poi_999 = payload.altitude;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customAltMap);

      const altInput = document.getElementById('st-forecast-altitude-input');
      if (altInput) altInput.value = String(payload.altitude);

      const areaSelect = document.getElementById('truffle-forecast-area');
      const suggestedProfile = suggestProfileIdByAltitude(payload.altitude);
      if (areaSelect && suggestedProfile) {
        areaSelect.value = suggestedProfile;
        localStorage.setItem('truffle_area_manual_poi_999', 'true');
      }
    }

    const speciesSelect = document.getElementById('truffle-forecast-species');
    if (speciesSelect && area.lastSpecies) {
      const spOpt = Array.from(speciesSelect.options).find((o) => {
        const d = detectSpecies(`${o.value} ${o.textContent}`);
        return d && d.id === area.lastSpecies.id;
      });
      if (spOpt && speciesSelect.value !== spOpt.value) {
        speciesSelect.value = spOpt.value;
      }
    }

    // Imposta value = 'poi_999' sul select nativo e lancia 'change' così il core ricalcola meteo e card!
    const targetVal = `${VIRTUAL_AREA_PREFIX}${area.canonical}`;
    let opt = Array.from(selectEl.options).find((o) => o.value === targetVal);
    if (!opt) {
      opt = document.createElement('option');
      opt.value = targetVal;
      opt.textContent = `🗺️ ${area.displayName}`;
      selectEl.appendChild(opt);
    }

    // Crea temporaneamente l'opzione 'poi_999' per il motore nativo dell'app, mantenendo visibile l'etichetta dell'area
    isUpdatingSelect = true;
    try {
      let bridgeOpt = selectEl.querySelector('option[data-virtual-bridge="true"]');
      if (!bridgeOpt) {
        bridgeOpt = document.createElement('option');
        bridgeOpt.value = 'poi_999';
        bridgeOpt.dataset.virtualBridge = 'true';
        selectEl.appendChild(bridgeOpt);
      }
      bridgeOpt.textContent = `🗺️ ${area.displayName}`;
      selectEl.value = 'poi_999';
    } finally {
      isUpdatingSelect = false;
    }

    selectEl.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function rebuildLocationSelect() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const selectEl = document.getElementById('truffle-forecast-location');
    if (!selectEl) return;

    // Non toccare mai il select mentre l'utente lo sta aprendo/toccando
    if (document.activeElement === selectEl || selectEl.dataset.userInteracting === 'true') return;

    const rawPois = originalGetItem.call(localStorage, 'poi_list');
    let pois = [];
    try {
      pois = rawPois ? JSON.parse(rawPois) : [];
    } catch {
      pois = [];
    }

    const genericAreas = collectGenericAreas(pois);

    const validPois = [];
    const nameCounts = {};
    pois.forEach((poi, idx) => {
      if (!isValidTrufflePoi(poi)) return;
      const baseName = cleanLeadingSymbols(stripMarkerTokens(poi.note || 'Tartufaia'));
      const normKey = normalizeText(baseName) || `poi_${idx}`;
      nameCounts[normKey] = (nameCounts[normKey] || 0) + 1;
      validPois.push({
        poi,
        idx,
        baseName,
        normKey,
        species: detectSpecies(poi.marker) || detectSpecies(poi.note)
      });
    });

    const newSig = JSON.stringify({
      areas: genericAreas.map((a) => `${a.canonical}:${a.altitude || ''}:${a.totalGrams}`),
      pois: validPois.map((p) => `${p.idx}:${p.baseName}:${p.species?.id ?? ''}:${p.poi.altitude || ''}`)
    });

    const hasBridgeOpt = Boolean(selectEl.querySelector('option[data-virtual-bridge="true"]'));
    if (lastSelectSignature === newSig && selectEl.dataset.genericReady === 'true' && !hasBridgeOpt) {
      return;
    }
    lastSelectSignature = newSig;

    const prevValue = selectEl.value || 'current_gps';
    const activeGenericJson = sessionStorage.getItem(SELECTED_GENERIC_AREA_KEY);
    let activeGenericCanonical = null;
    if (activeGenericJson) {
      try {
        activeGenericCanonical = JSON.parse(activeGenericJson)?.canonical || null;
      } catch {
        activeGenericCanonical = null;
      }
    }

    isUpdatingSelect = true;
    try {
      selectEl.innerHTML = '';

      const gpsOpt = document.createElement('option');
      gpsOpt.value = 'current_gps';
      gpsOpt.textContent = '📍 Posizione attuale GPS';
      selectEl.appendChild(gpsOpt);

      if (genericAreas.length > 0) {
        const sepAreas = document.createElement('option');
        sepAreas.value = '';
        sepAreas.disabled = true;
        sepAreas.textContent = '── 🗺️ AREE GENERICHE / REGISTRO ──';
        selectEl.appendChild(sepAreas);

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `${VIRTUAL_AREA_PREFIX}${area.canonical}`;
          const spLabel = area.lastSpecies ? ` · ${area.lastSpecies.shortName}` : '';
          const altLabel = Number.isFinite(area.altitude) ? ` · ${Math.round(area.altitude)}m` : '';
          const gramsLabel = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
          opt.textContent = `🗺️ ${area.displayName}${spLabel}${altLabel}${gramsLabel}`;
          selectEl.appendChild(opt);
        });
      }

      if (validPois.length > 0) {
        const sepPois = document.createElement('option');
        sepPois.value = '';
        sepPois.disabled = true;
        sepPois.textContent = '── 📍 POSTAZIONI TARTUFAIE MAPPATE ──';
        selectEl.appendChild(sepPois);

        const seenCounter = {};
        validPois.forEach(({ poi, idx, baseName, normKey, species }) => {
          seenCounter[normKey] = (seenCounter[normKey] || 0) + 1;
          const isDup = nameCounts[normKey] > 1;
          const dupTag = isDup ? ` #${seenCounter[normKey]}` : '';
          const spLabel = species ? ` — ${species.shortName}` : '';
          const altLabel = Number.isFinite(Number(poi.altitude)) ? ` · ${Math.round(Number(poi.altitude))}m` : '';
          const coordHint = isDup ? ` (${Number(poi.lat).toFixed(3)}, ${Number(poi.lng).toFixed(3)})` : '';

          const opt = document.createElement('option');
          opt.value = `poi_${idx}`;
          opt.textContent = `${baseName}${dupTag}${spLabel}${altLabel}${coordHint}`;
          selectEl.appendChild(opt);
        });
      }

      if (prevValue === 'poi_999' && activeGenericCanonical) {
        const targetVal = `${VIRTUAL_AREA_PREFIX}${activeGenericCanonical}`;
        if (Array.from(selectEl.options).some((o) => o.value === targetVal)) {
          selectEl.value = targetVal;
        }
      } else if (Array.from(selectEl.options).some((o) => o.value === prevValue && prevValue !== '')) {
        selectEl.value = prevValue;
      } else {
        selectEl.value = 'current_gps';
      }

      selectEl.dataset.genericReady = 'true';
    } finally {
      isUpdatingSelect = false;
    }

    if (!selectEl.dataset.genericBound) {
      selectEl.dataset.genericBound = 'true';

      selectEl.addEventListener('touchstart', () => {
        selectEl.dataset.userInteracting = 'true';
      }, { passive: true });

      selectEl.addEventListener('focus', () => {
        selectEl.dataset.userInteracting = 'true';
      });

      selectEl.addEventListener('blur', () => {
        setTimeout(() => {
          delete selectEl.dataset.userInteracting;
        }, 250);
      });

      selectEl.addEventListener('change', (e) => {
        delete selectEl.dataset.userInteracting;
        if (isUpdatingSelect) return;

        const val = String(selectEl.value || '');
        if (val.startsWith(VIRTUAL_AREA_PREFIX)) {
          e.stopImmediatePropagation();
          const canonical = val.slice(VIRTUAL_AREA_PREFIX.length);
          const areas = collectGenericAreas(pois);
          const chosen = areas.find((a) => a.canonical === canonical);
          if (chosen) {
            activateGenericAreaSelection(chosen, selectEl);
          }
        } else if (val !== 'poi_999') {
          sessionStorage.removeItem(SELECTED_GENERIC_AREA_KEY);
          const bridgeOpt = selectEl.querySelector('option[data-virtual-bridge="true"]');
          if (bridgeOpt) bridgeOpt.remove();
        }
      }, true);
    }
  }

  let debounceTimer = null;
  function scheduleUpdate() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      captureRegistroPlacesIfVisible();
      rebuildLocationSelect();
    }, 150);
  }

  function init() {
    scheduleUpdate();
    document.addEventListener('click', scheduleUpdate, true);
    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') return;
      scheduleUpdate();
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
