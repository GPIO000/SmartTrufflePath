/**
 * SmartTrufflePath - Filtro & Aree Generiche per Previsione Uscita Tartufi (v7 - Selezione nativa Android stabile)
 *
 * Risolve definitivamente la selezione su Android/WebView:
 * - NON usa <optgroup> (che su alcune WebView Android rende le voci non selezionabili o resetta il picker).
 * - NON ricostruisce il <select> se le opzioni sono già allineate e non intercetta i change generati da se stesso.
 * - Salva l'area selezionata in localStorage + dataset e forza l'aggiornamento di Quota, Profilo area, Specie
 *   e ricalcolo meteo della schermata Previsione Uscita Tartufi.
 *
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const REG_LUOGHI_CACHE_KEY = 'smarttruffle_registro_luoghi_cache';
  const SELECTED_GENERIC_AREA_KEY = 'smarttruffle_selected_forecast_area';
  const AREA_COORDS_CACHE_KEY = 'smarttruffle_generic_area_coords';

  const PROVINCE_CENTROIDS = {
    AG: [37.31, 13.58], AL: [44.91, 8.61], AN: [43.62, 13.51], AO: [45.74, 7.32],
    AP: [42.85, 13.57], AQ: [42.35, 13.40], AR: [43.46, 11.88], AT: [44.90, 8.21],
    AV: [40.91, 14.79], BA: [41.12, 16.87], BG: [45.69, 9.67], BI: [45.56, 8.05],
    BL: [46.14, 12.22], BN: [41.13, 14.78], BO: [44.49, 11.34], BR: [40.63, 17.94],
    BS: [45.54, 10.22], BT: [41.23, 16.29], BZ: [46.50, 11.35], CA: [39.22, 9.12],
    CB: [41.56, 14.66], CE: [41.07, 14.33], CH: [42.35, 14.17], CL: [37.49, 14.06],
    CN: [44.38, 7.54], CO: [45.81, 9.08], CR: [45.13, 10.02], CS: [39.30, 16.25],
    CT: [37.50, 15.08], CZ: [38.91, 16.59], EN: [37.57, 14.28], FC: [44.22, 12.04],
    FE: [44.84, 11.62], FG: [41.46, 15.54], FI: [43.77, 11.25], FM: [43.16, 13.72],
    FR: [41.64, 13.35], GE: [44.41, 8.94], GO: [45.94, 13.62], GR: [42.76, 11.11],
    IM: [43.89, 8.03], IS: [41.59, 14.23], KR: [39.08, 17.12], LC: [45.86, 9.39],
    LE: [40.35, 18.17], LI: [43.55, 10.31], LO: [45.31, 9.50], LT: [41.47, 12.90],
    LU: [43.84, 10.50], MB: [45.58, 9.27], MC: [43.30, 13.45], ME: [38.19, 15.55],
    MI: [45.46, 9.19], MN: [45.16, 10.79], MO: [44.65, 10.92], MS: [44.04, 10.14],
    MT: [40.67, 16.60], NA: [40.85, 14.27], NO: [45.45, 8.62], NU: [40.32, 9.33],
    OR: [39.90, 8.59], PA: [38.12, 13.36], PC: [45.05, 9.69], PD: [45.41, 11.88],
    PE: [42.46, 14.21], PG: [43.11, 12.39], PI: [43.72, 10.40], PN: [45.96, 12.66],
    PO: [43.88, 11.10], PR: [44.80, 10.33], PT: [43.93, 10.92], PU: [43.91, 12.91],
    PV: [45.18, 9.16], PZ: [40.64, 15.80], RA: [44.42, 12.20], RC: [38.11, 15.65],
    RE: [44.70, 10.63], RG: [36.93, 14.73], RI: [42.40, 12.86], RM: [41.90, 12.50],
    RN: [44.06, 12.57], RO: [45.07, 11.79], SA: [40.68, 14.77], SI: [43.32, 11.33],
    SO: [46.17, 9.87], SP: [44.10, 9.82], SR: [37.07, 15.29], SS: [40.73, 8.56],
    SU: [39.16, 8.52], SV: [44.31, 8.48], TA: [40.47, 17.24], TE: [42.66, 13.70],
    TN: [46.07, 11.12], TO: [45.07, 7.69], TP: [38.02, 12.51], TR: [42.56, 12.64],
    TS: [45.65, 13.78], TV: [45.67, 12.24], UD: [46.07, 13.23], VA: [45.82, 8.83],
    VB: [45.92, 8.55], VC: [45.32, 8.42], VE: [45.44, 12.32], VI: [45.55, 11.54],
    VR: [45.44, 10.99], VT: [42.42, 12.11], VV: [38.68, 16.10]
  };

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  const TRUFFLE_SPECIES_ENTRIES = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', 'BP'], label: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', 'NP'], label: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacy: ['NL'], label: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacy: ['BR'], label: 'Brumale', keywords: ['brumale', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacy: ['MO'], label: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacy: ['SE'], label: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacy: ['UN'], label: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacy: ['BM'], label: 'Bianchetto', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacy: ['NM'], label: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  let isInternalUpdate = false;
  let timerId = null;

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

  function cleanLeadingSymbols(str) {
    return String(str || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g, '').trim();
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const parenMatches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (parenMatches && parenMatches.length > 0) {
      for (const m of parenMatches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_CENTROIDS[code] && !SPECIES_BADGE_CODES.has(code)) {
          return code;
        }
      }
    }
    return null;
  }

  function getAreaCanonicalKey(name) {
    const cleaned = cleanLeadingSymbols(String(name || '').split('—')[0].split(' - ')[0].split('·')[0])
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*/g, ' ')
      .trim();
    return normalizeText(cleaned);
  }

  function formatPurePlaceName(rawName) {
    const firstSegment = String(rawName || '').split('—')[0].split(' - ')[0].split('·')[0].trim();
    return cleanLeadingSymbols(firstSegment);
  }

  function detectSpeciesEntry(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    if (raw.includes('🥔')) return TRUFFLE_SPECIES_ENTRIES[0];
    if (raw.includes('⚫')) return TRUFFLE_SPECIES_ENTRIES[1];
    if (raw.includes('🟤')) return TRUFFLE_SPECIES_ENTRIES[2];
    if (raw.includes('❄️') || raw.includes('❄')) return TRUFFLE_SPECIES_ENTRIES[3];
    if (raw.includes('🪻')) return TRUFFLE_SPECIES_ENTRIES[4];
    if (raw.includes('☀️') || raw.includes('☀')) return TRUFFLE_SPECIES_ENTRIES[5];
    if (raw.includes('🍂')) return TRUFFLE_SPECIES_ENTRIES[6];
    if (raw.includes('⚪')) return TRUFFLE_SPECIES_ENTRIES[7];
    if (raw.includes('🪨')) return TRUFFLE_SPECIES_ENTRIES[8];

    for (const entry of TRUFFLE_SPECIES_ENTRIES) {
      if (raw.includes(entry.token) || entry.legacy.some((tok) => raw === tok || raw.includes(tok))) {
        return entry;
      }
    }

    const norm = normalizeText(raw);
    if (!norm) return null;
    for (const entry of TRUFFLE_SPECIES_ENTRIES) {
      if (entry.keywords.some((kw) => norm.includes(kw))) {
        return entry;
      }
    }
    return null;
  }

  function getPoiSpecies(poi) {
    if (!poi) return null;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const markerVal = String(poi.marker || '').trim();
    if (markerVal) {
      const fromMarker = detectSpeciesEntry(markerVal);
      if (fromMarker) return fromMarker;
    }
    return detectSpeciesEntry(poi.note || '');
  }

  function captureRegistroPlacesFromDOM() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;

    const existing = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const merged = Array.isArray(existing) ? [...existing] : [];
    const seen = new Set(merged.map((x) => getAreaCanonicalKey(x)).filter(Boolean));
    let changed = false;

    Array.from(regSelect.options).forEach((opt) => {
      const val = String(opt.value || '').trim();
      const txt = formatPurePlaceName(opt.textContent || '');
      if (!val || val === '__altro__' || !txt) return;
      const key = getAreaCanonicalKey(txt);
      if (key && !seen.has(key)) {
        seen.add(key);
        merged.push(txt);
        changed = true;
      }
    });

    if (changed) {
      writeJSON(REG_LUOGHI_CACHE_KEY, merged);
    }
  }

  function collectGenericAreas(poiCanonicalKeys) {
    const customPlaces = readJSON('luoghi_raccolta_custom', []);
    const cachedRegPlaces = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const receipts = readJSON('ricevute_tartufi', []);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});

    const areasMap = new Map();

    const registerPlace = (rawName, extra) => {
      const cleanName = formatPurePlaceName(rawName);
      if (!cleanName || cleanName.length < 3) return;
      if (/^quota\s+\d+/i.test(cleanName)) return;
      if (cleanName.toLowerCase().includes('posizione attuale gps')) return;

      const key = getAreaCanonicalKey(cleanName);
      if (!key) return;
      if (poiCanonicalKeys.has(key)) return;

      const prov = extractProvinceCode(cleanName);
      const existing = areasMap.get(key);
      if (!existing) {
        areasMap.set(key, {
          key,
          name: cleanName,
          provCode: prov,
          altitude: Number.isFinite(Number(extra?.altitude)) ? Math.round(Number(extra.altitude)) : null,
          lastSpecies: extra?.lastSpecies || null,
          totalGrams: Number.isFinite(Number(extra?.grams)) ? Number(extra.grams) : 0
        });
      } else {
        if (!existing.provCode && prov) {
          existing.provCode = prov;
          existing.name = cleanName;
        } else if (prov && !extractProvinceCode(existing.name)) {
          existing.name = cleanName;
        }
        if (!Number.isFinite(existing.altitude) && Number.isFinite(Number(extra?.altitude))) {
          existing.altitude = Math.round(Number(extra.altitude));
        }
        if (!existing.lastSpecies && extra?.lastSpecies) {
          existing.lastSpecies = extra.lastSpecies;
        }
        if (Number.isFinite(Number(extra?.grams))) {
          existing.totalGrams += Number(extra.grams);
        }
      }
    };

    if (Array.isArray(customPlaces)) {
      customPlaces.forEach((p) => {
        const name = typeof p === 'string' ? p : (p?.luogo || p?.nome || p?.label || '');
        const alt = typeof p === 'object' ? p?.altitude : null;
        registerPlace(name, { altitude: alt });
      });
    }

    if (Array.isArray(cachedRegPlaces)) {
      cachedRegPlaces.forEach((p) => registerPlace(p, {}));
    }

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const placeName = h.luogo || h.zona || h.localita || h.area || '';
        let alt = Number.isFinite(Number(h.altitude)) ? Number(h.altitude) : null;
        if (!Number.isFinite(alt)) {
          const m = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
          if (m) alt = Number(m[1]);
        }
        const sp = detectSpeciesEntry(h.specie || '');
        const grams = parseFloat(h.peso) || 0;
        registerPlace(placeName, { altitude: alt, lastSpecies: sp, grams });
      });
    }

    if (Array.isArray(receipts)) {
      receipts.forEach((r) => {
        if (!r) return;
        const placeName = r.luogo || r.zona || r.provenienza || '';
        registerPlace(placeName, {});
      });
    }

    Object.entries(altMap || {}).forEach(([luogo, alt]) => {
      if (Number.isFinite(Number(alt))) {
        const key = getAreaCanonicalKey(luogo);
        if (areasMap.has(key)) {
          const item = areasMap.get(key);
          if (!Number.isFinite(item.altitude)) {
            item.altitude = Math.round(Number(alt));
          }
        } else if (extractProvinceCode(luogo)) {
          registerPlace(luogo, { altitude: Number(alt) });
        }
      }
    });

    return Array.from(areasMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  function suggestProfileByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  async function resolveGenericAreaCoordinates(area) {
    const cache = readJSON(AREA_COORDS_CACHE_KEY, {});
    if (cache[area.key] && Number.isFinite(Number(cache[area.key].lat)) && Number.isFinite(Number(cache[area.key].lng))) {
      return cache[area.key];
    }

    if (navigator.onLine) {
      try {
        const cleanQuery = area.name.replace(/\(([A-Za-z]{2})\)/g, '').trim();
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(cleanQuery)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0]) {
            const lat = Number(arr[0].lat);
            const lng = Number(arr[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              const res = { lat, lng };
              cache[area.key] = res;
              writeJSON(AREA_COORDS_CACHE_KEY, cache);
              return res;
            }
          }
        }
      } catch {
        // fallback below
      }
    }

    if (area.provCode && PROVINCE_CENTROIDS[area.provCode]) {
      const [lat, lng] = PROVINCE_CENTROIDS[area.provCode];
      return { lat, lng };
    }

    return null;
  }

  async function applyGenericAreaSelection(area) {
    writeJSON(SELECTED_GENERIC_AREA_KEY, area);

    const areaValue = `area_${area.key.replace(/\s+/g, '_')}`;
    if (Number.isFinite(area.altitude)) {
      const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customMap[areaValue] = Math.round(area.altitude);
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);
    }

    const altInput = document.getElementById('st-forecast-altitude-input');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    const hintEl = document.getElementById('truffle-forecast-area-hint');

    if (altInput && Number.isFinite(area.altitude)) {
      altInput.dataset.boundLoc = areaValue;
      altInput.value = String(Math.round(area.altitude));
    }

    if (areaSelect && Number.isFinite(area.altitude)) {
      const suggested = suggestProfileByAltitude(area.altitude);
      if (suggested) {
        areaSelect.value = suggested;
      }
    }

    if (speciesSelect && area.lastSpecies) {
      const targetId = String(area.lastSpecies.id);
      if (Array.from(speciesSelect.options).some((o) => o.value === targetId)) {
        speciesSelect.value = targetId;
      }
    }

    const coords = await resolveGenericAreaCoordinates(area);
    const activeView = document.getElementById('active-module-view');
    if (activeView && coords) {
      activeView.dataset.selectedAreaName = area.name;
      activeView.dataset.selectedAreaLat = String(coords.lat);
      activeView.dataset.selectedAreaLng = String(coords.lng);
      if (Number.isFinite(area.altitude)) {
        activeView.dataset.selectedAreaAlt = String(Math.round(area.altitude));
      }
    }

    if (hintEl) {
      const altStr = Number.isFinite(area.altitude) ? ` · ⛰️ ${Math.round(area.altitude)} m s.l.m.` : '';
      const spStr = area.lastSpecies ? ` · ${area.lastSpecies.label}` : '';
      hintEl.innerHTML = `🗺️ Area generica selezionata: <strong>${area.name}</strong>${altStr}${spStr}`;
      hintEl.style.display = 'block';
    }

    // Triggera ricalcolo tramite change su area/specie (senza toccare il select posizione)
    if (areaSelect) {
      isInternalUpdate = true;
      areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
      isInternalUpdate = false;
    }
  }

  function buildOptionListSignature(selectEl) {
    return Array.from(selectEl.options)
      .map((o) => `${o.value}::${o.textContent}`)
      .join('||');
  }

  function filterAndEnhanceForecastLocationSelect() {
    if (isInternalUpdate) return;

    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readJSON('poi_list', []);
    if (!Array.isArray(pois)) return;

    const currentValue = locationSelect.value;
    const savedGenericArea = readJSON(SELECTED_GENERIC_AREA_KEY, null);

    // Preserva l'opzione corrente GPS
    let gpsOptionData = { value: 'current_gps', text: '📍 Posizione attuale GPS' };
    Array.from(locationSelect.options).forEach((opt) => {
      if (opt.value === 'current_gps' || (opt.textContent || '').includes('Posizione attuale GPS')) {
        gpsOptionData = { value: opt.value || 'current_gps', text: opt.textContent };
      }
    });

    const validPois = [];
    const nameCounts = {};
    const poiCanonicalKeys = new Set();

    pois.forEach((poi, index) => {
      const species = getPoiSpecies(poi);
      if (!species) return;

      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const purePlace = formatPurePlaceName(poi.note || 'Tartufaia');
      const canonKey = getAreaCanonicalKey(purePlace);
      if (canonKey) poiCanonicalKeys.add(canonKey);

      const normKey = normalizeText(purePlace);
      nameCounts[normKey] = (nameCounts[normKey] || 0) + 1;

      validPois.push({
        index,
        poi,
        species,
        purePlace,
        normKey,
        lat,
        lng
      });
    });

    const genericAreas = collectGenericAreas(poiCanonicalKeys);

    // Costruisce una lista piatta di <option> (niente <optgroup> che bloccano alcune WebView Android)
    const desiredItems = [
      { value: gpsOptionData.value, text: gpsOptionData.text, disabled: false, areaData: null }
    ];

    if (genericAreas.length > 0) {
      desiredItems.push({
        value: '__sep_areas__',
        text: '── 🗺️ AREE GENERICHE / REGISTRO ──',
        disabled: true,
        areaData: null
      });

      genericAreas.forEach((area) => {
        const altTag = Number.isFinite(area.altitude) ? ` · ${area.altitude}m` : '';
        const spTag = area.lastSpecies ? ` · ${area.lastSpecies.label}` : '';
        const gramsTag = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
        const areaValue = `area_${area.key.replace(/\s+/g, '_')}`;
        desiredItems.push({
          value: areaValue,
          text: `🗺️ ${area.name}${spTag}${altTag}${gramsTag}`,
          disabled: false,
          areaData: area
        });
      });
    }

    if (validPois.length > 0) {
      desiredItems.push({
        value: '__sep_pois__',
        text: '── 📍 POSTAZIONI TARTUFAIE MAPPATE ──',
        disabled: true,
        areaData: null
      });

      const seenIndexes = {};
      validPois.forEach((item) => {
        seenIndexes[item.normKey] = (seenIndexes[item.normKey] || 0) + 1;
        const hasDuplicates = nameCounts[item.normKey] > 1;
        const dupTag = hasDuplicates ? ` #${seenIndexes[item.normKey]}` : '';
        const altTag = Number.isFinite(Number(item.poi.altitude)) ? ` · ${Math.round(Number(item.poi.altitude))}m` : '';
        const coordsTag = hasDuplicates ? ` (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})` : '';

        desiredItems.push({
          value: `poi_${item.index}`,
          text: `📍 ${item.purePlace}${dupTag} — ${item.species.label}${altTag}${coordsTag}`,
          disabled: false,
          areaData: null
        });
      });
    }

    const desiredSignature = desiredItems.map((i) => `${i.value}::${i.text}`).join('||');
    const currentSignature = buildOptionListSignature(locationSelect);

    if (desiredSignature !== currentSignature) {
      isInternalUpdate = true;
      locationSelect.innerHTML = '';

      desiredItems.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.value;
        opt.textContent = item.text;
        if (item.disabled) opt.disabled = true;
        if (item.areaData) {
          opt.dataset.genericAreaJson = JSON.stringify(item.areaData);
        }
        locationSelect.appendChild(opt);
      });

      // Ripristina la selezione attiva (inclusa eventuale area generica scelta prima)
      const targetVal = (currentValue && Array.from(locationSelect.options).some((o) => !o.disabled && o.value === currentValue))
        ? currentValue
        : (savedGenericArea && Array.from(locationSelect.options).some((o) => !o.disabled && o.value === `area_${savedGenericArea.key.replace(/\s+/g, '_')}`))
          ? `area_${savedGenericArea.key.replace(/\s+/g, '_')}`
          : gpsOptionData.value;

      locationSelect.value = targetVal;
      isInternalUpdate = false;
    }

    if (locationSelect.dataset.areaChangeBound !== 'true') {
      locationSelect.dataset.areaChangeBound = 'true';
      locationSelect.addEventListener('change', () => {
        if (isInternalUpdate) return;
        const selOpt = locationSelect.selectedOptions[0];
        if (!selOpt) return;

        if (selOpt.value && selOpt.value.startsWith('area_') && selOpt.dataset.genericAreaJson) {
          try {
            const areaObj = JSON.parse(selOpt.dataset.genericAreaJson);
            applyGenericAreaSelection(areaObj);
          } catch {
            // ignore
          }
        } else {
          writeJSON(SELECTED_GENERIC_AREA_KEY, null);
        }
      });
    }
  }

  function runSafe() {
    captureRegistroPlacesFromDOM();
    filterAndEnhanceForecastLocationSelect();
  }

  function scheduleRun() {
    if (isInternalUpdate) return;
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(runSafe, 150);
  }

  function init() {
    runSafe();
    document.addEventListener('change', (e) => {
      if (isInternalUpdate) return;
      if (e.target && e.target.id === 'truffle-forecast-location') return;
      scheduleRun();
    }, true);
    document.addEventListener('click', (e) => {
      if (isInternalUpdate) return;
      if (e.target && (e.target.id === 'truffle-forecast-location' || e.target.closest?.('#truffle-forecast-location'))) {
        return;
      }
      scheduleRun();
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
