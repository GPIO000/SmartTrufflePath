/**
 * SmartTrufflePath - Filtro Tartufaie e Aree Generiche in Previsione Uscita Tartufi
 * Legge le aree generiche da:
 *   1. Cache dinamica delle opzioni del menu #reg-luogo (catturata dal Registro Giornaliero)
 *   2. Chiavi di localStorage dedicate ai luoghi di raccolta (luoghi_raccolta_custom, storico_raccolta_giornaliera, ricevute_tartufi)
 *   3. Eventuali voci non-POI presenti in smarttruffle_luoghi_altitudini
 * Mantiene separate le Postazioni Tartufaie Mappate (poi_list con icona specie), conservando anche i duplicati per comune.
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const REG_LUOGO_CACHE_KEY = 'smarttruffle_reg_luogo_options_cache';
  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';

  const SPECIES_CATALOG = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', '🥔', 'BP'], name: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', '⚫', 'NP'], name: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacy: ['🟤', 'NL'], name: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacy: ['❄️', 'BR'], name: 'Brumale', keywords: ['brumale', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacy: ['🪻', 'MO'], name: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacy: ['☀️', 'SE'], name: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacy: ['🍂', 'UN'], name: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacy: ['⚪', 'BM'], name: 'Bianchetto', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacy: ['🪨', 'NM'], name: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const PROVINCE_CENTROIDS = {
    AG: [37.31, 13.58], AL: [44.91, 8.61], AN: [43.61, 13.51], AO: [45.73, 7.32], AP: [42.85, 13.57],
    AQ: [42.35, 13.39], AR: [43.46, 11.88], AT: [44.90, 8.20], AV: [40.91, 14.79], BA: [41.12, 16.86],
    BG: [45.69, 9.67], BI: [45.56, 8.05], BL: [46.14, 12.21], BN: [41.13, 14.78], BO: [44.49, 11.34],
    BR: [40.63, 17.94], BS: [45.54, 10.21], BT: [41.32, 16.28], BZ: [46.49, 11.35], CA: [39.22, 9.12],
    CB: [41.56, 14.66], CE: [41.07, 14.33], CH: [42.35, 14.16], CL: [37.49, 14.06], CN: [44.38, 7.54],
    CO: [45.80, 9.08], CR: [45.13, 10.02], CS: [39.30, 16.25], CT: [37.50, 15.08], CZ: [38.91, 16.58],
    EN: [37.56, 14.27], FC: [44.22, 12.04], FE: [44.83, 11.61], FG: [41.46, 15.54], FI: [43.77, 11.25],
    FM: [43.16, 13.71], FR: [41.64, 13.35], GE: [44.40, 8.94], GO: [45.94, 13.62], GR: [42.76, 11.11],
    IM: [43.88, 8.02], IS: [41.59, 14.23], KR: [39.08, 17.12], LC: [45.85, 9.39], LE: [40.35, 18.17],
    LI: [43.54, 10.31], LO: [45.31, 9.50], LT: [41.46, 12.90], LU: [43.84, 10.50], MB: [45.58, 9.27],
    MC: [43.30, 13.45], ME: [38.19, 15.55], MI: [45.46, 9.19], MN: [45.15, 10.79], MO: [44.64, 10.92],
    MS: [44.03, 10.14], MT: [40.66, 16.60], NA: [40.85, 14.26], NO: [45.44, 8.62], NU: [40.32, 9.33],
    OR: [39.90, 8.59], PA: [38.11, 13.36], PC: [45.05, 9.69], PD: [45.40, 11.87], PE: [42.46, 14.21],
    PG: [43.11, 12.38], PI: [43.72, 10.40], PN: [45.95, 12.66], PO: [43.87, 11.10], PR: [44.80, 10.32],
    PT: [43.93, 10.91], PU: [43.91, 12.91], PV: [45.18, 9.15], PZ: [40.64, 15.80], RA: [44.41, 12.20],
    RC: [38.11, 15.65], RE: [44.69, 10.63], RG: [36.92, 14.72], RI: [42.40, 12.86], RM: [41.90, 12.49],
    RN: [44.06, 12.56], RO: [45.07, 11.79], SA: [40.68, 14.76], SI: [43.31, 11.33], SO: [46.17, 9.87],
    SP: [44.10, 9.82], SR: [37.07, 15.28], SS: [40.72, 8.55], SU: [39.16, 8.52], SV: [44.30, 8.48],
    TA: [40.46, 17.24], TE: [42.65, 13.70], TN: [46.07, 11.12], TO: [45.07, 7.68], TP: [38.01, 12.53],
    TR: [42.56, 12.64], TS: [45.64, 13.77], TV: [45.66, 12.24], UD: [46.07, 13.23], VA: [45.82, 8.82],
    VB: [45.92, 8.55], VC: [45.32, 8.42], VE: [45.44, 12.31], VI: [45.54, 11.54], VR: [45.43, 10.99],
    VT: [42.42, 12.10], VV: [38.67, 16.10]
  };

  let isUpdating = false;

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

  function getAreaCanonicalKey(label) {
    return normalizeText(
      String(label || '')
        .split('—')[0]
        .split(' - ')[0]
        .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
        .replace(/\s*\([A-Za-z]{2}\)\s*/g, ' ')
        .trim()
    );
  }

  function extractProvinceCode(label) {
    const geoPart = String(label || '').split('—')[0].split(' - ')[0].trim();
    const matches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (matches) {
      for (const m of matches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_CENTROIDS[code]) return code;
      }
    }
    return null;
  }

  function detectTruffleSpecies(poiOrText) {
    if (!poiOrText) return null;
    if (typeof poiOrText === 'string') {
      const raw = poiOrText.trim();
      for (const sp of SPECIES_CATALOG) {
        if (raw.includes(sp.token) || sp.legacy.some((lt) => raw === lt || raw.includes(lt))) {
          return sp;
        }
      }
      const norm = normalizeText(raw);
      if (!norm) return null;
      for (const sp of SPECIES_CATALOG) {
        if (sp.keywords.some((kw) => norm.includes(kw))) return sp;
      }
      return null;
    }

    const type = String(poiOrText.type || '').trim().toLowerCase();
    if (type === 'auto' || type === 'sos') return null;

    const rawMarker = String(poiOrText.marker || '').trim();
    if (rawMarker) {
      for (const sp of SPECIES_CATALOG) {
        if (rawMarker.includes(sp.token) || sp.legacy.some((lt) => rawMarker === lt || rawMarker.includes(lt))) {
          return sp;
        }
      }
    }

    const normNote = normalizeText(poiOrText.note || '');
    if (normNote) {
      for (const sp of SPECIES_CATALOG) {
        if (sp.keywords.some((kw) => normNote.includes(kw))) {
          return sp;
        }
      }
    }

    return null;
  }

  function cleanPoiBaseName(note, spName) {
    let base = String(note || '').split('—')[0].split(' - ')[0].trim();
    base = base.replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '').trim();
    if (spName) {
      const spRegex = new RegExp(`\s*\(?${spName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\)?\s*$`, 'i');
      base = base.replace(spRegex, '').trim();
    }
    return base || 'Tartufaia';
  }

  function isGenericPlaceholder(str) {
    const clean = String(str || '').trim();
    if (!clean) return true;
    const lower = clean.toLowerCase();
    return clean.startsWith('--')
      || clean.startsWith('__')
      || lower.includes('seleziona luogo')
      || lower.includes('altro (inserisci')
      || lower.includes('posizione attuale gps');
  }

  function captureRegistroLuogoOptions() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;
    const opts = Array.from(regSelect.options || [])
      .map((o) => (o.value && !isGenericPlaceholder(o.value) ? o.value.trim() : (o.textContent || '').trim()))
      .filter((txt) => !isGenericPlaceholder(txt));

    if (opts.length > 0) {
      const existing = readJSON(REG_LUOGO_CACHE_KEY, []);
      const mergedMap = new Map();
      [...existing, ...opts].forEach((item) => {
        const key = getAreaCanonicalKey(item);
        if (!key) return;
        const prev = mergedMap.get(key);
        if (!prev || (!extractProvinceCode(prev) && extractProvinceCode(item))) {
          mergedMap.set(key, item);
        }
      });
      writeJSON(REG_LUOGO_CACHE_KEY, Array.from(mergedMap.values()));
    }
  }

  function scanStorageForGenericPlaces(poiPureKeys) {
    const found = [];

    // 1. Legge tutte le chiavi di localStorage che contengono array di stringhe o oggetti con campo luogo/zona/localita/area
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (!k || k === 'poi_list' || k === 'truffle_forecast_feedback' || k.startsWith('st_')) continue;
        const parsed = readJSON(k, null);
        if (!Array.isArray(parsed) || parsed.length === 0) continue;

        parsed.forEach((entry) => {
          if (typeof entry === 'string') {
            const val = entry.trim();
            if (!isGenericPlaceholder(val) && val.length >= 4 && !/^\d{4}-\d{2}-\d{2}/.test(val)) {
              const canon = getAreaCanonicalKey(val);
              if (canon && !poiPureKeys.has(canon)) {
                found.push(val);
              }
            }
          } else if (entry && typeof entry === 'object' && !Number.isFinite(Number(entry.lat))) {
            const place = String(entry.luogo || entry.zona || entry.localita || entry.area || '').trim();
            if (!isGenericPlaceholder(place)) {
              const canon = getAreaCanonicalKey(place);
              if (canon && !poiPureKeys.has(canon)) {
                found.push(place);
              }
            }
          }
        });
      }
    } catch {
      // ignore
    }

    return found;
  }

  function collectGenericAreas(poiPureKeys) {
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const cachedRegOptions = readJSON(REG_LUOGO_CACHE_KEY, []);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});
    const autoScannedPlaces = scanStorageForGenericPlaces(poiPureKeys);

    const areasMap = new Map();

    const registerPlace = (rawPlace) => {
      const place = String(rawPlace || '').trim();
      if (isGenericPlaceholder(place)) return;
      const canon = getAreaCanonicalKey(place);
      if (!canon || poiPureKeys.has(canon)) return;

      const existing = areasMap.get(canon);
      const hasProv = Boolean(extractProvinceCode(place));
      if (!existing) {
        areasMap.set(canon, {
          name: place,
          canonKey: canon,
          provCode: extractProvinceCode(place),
          altitude: null,
          lastSpecies: null,
          totalGrams: 0,
          count: 0
        });
      } else if (hasProv && !existing.provCode) {
        existing.name = place;
        existing.provCode = extractProvinceCode(place);
      }
    };

    // Fonti dinamiche universali (valide in tutta Italia)
    cachedRegOptions.forEach(registerPlace);
    if (Array.isArray(customLuoghi)) customLuoghi.forEach(registerPlace);
    autoScannedPlaces.forEach(registerPlace);

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h || !h.luogo) return;
        registerPlace(h.luogo);
        const canon = getAreaCanonicalKey(h.luogo);
        const entry = areasMap.get(canon);
        if (!entry) return;

        entry.count += 1;
        entry.totalGrams += parseFloat(h.peso) || 0;

        if (Number.isFinite(Number(h.altitude))) {
          entry.altitude = Math.round(Number(h.altitude));
        } else {
          const noteAlt = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
          if (noteAlt) entry.altitude = parseInt(noteAlt[1], 10);
        }

        const sp = detectTruffleSpecies(h.specie || '');
        if (sp) entry.lastSpecies = sp.name;
      });
    }

    // Completa eventuali quote salvate nella mappa altitudini per le sole aree generiche già censite
    Object.entries(altMap).forEach(([k, v]) => {
      const canon = getAreaCanonicalKey(k);
      if (!canon || poiPureKeys.has(canon)) return;
      const numAlt = Number(v);
      if (!Number.isFinite(numAlt)) return;

      // Se l'area esiste già, aggiorna l'altitudine; se ha la sigla provincia (XX) ed è nuova, la include
      if (areasMap.has(canon)) {
        const entry = areasMap.get(canon);
        if (!Number.isFinite(entry.altitude)) entry.altitude = Math.round(numAlt);
      } else if (/\([A-Za-z]{2}\)/.test(k)) {
        registerPlace(k);
        const entry = areasMap.get(canon);
        if (entry) entry.altitude = Math.round(numAlt);
      }
    });

    return Array.from(areasMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveAreaCoordsAndApply(areaObj, locationSelect) {
    if (!areaObj || !locationSelect) return;

    const cacheKey = `st_generic_area_coords_${areaObj.canonKey}`;
    let coords = readJSON(cacheKey, null);

    if (!coords && navigator.onLine) {
      const cleanQuery = areaObj.name.replace(/\([A-Za-z]{2}\)/g, '').trim();
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(cleanQuery)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0]) {
            const lat = parseFloat(arr[0].lat);
            const lng = parseFloat(arr[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              coords = { lat, lng };
              writeJSON(cacheKey, coords);
            }
          }
        }
      } catch {
        // fallback below
      }
    }

    if (!coords && areaObj.provCode && PROVINCE_CENTROIDS[areaObj.provCode]) {
      const [lat, lng] = PROVINCE_CENTROIDS[areaObj.provCode];
      coords = { lat, lng };
    }

    if (coords) {
      writeJSON('gps_last_known_position', {
        lat: coords.lat,
        lng: coords.lng,
        altitude: Number.isFinite(areaObj.altitude) ? areaObj.altitude : null,
        source: 'generic_area',
        label: areaObj.name
      });
    }

    const altInput = document.getElementById('st-forecast-altitude-input');
    const applyBtn = document.getElementById('st-forecast-altitude-apply');
    if (altInput && Number.isFinite(areaObj.altitude)) {
      altInput.value = String(areaObj.altitude);
      if (applyBtn) applyBtn.click();
    } else {
      locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function rebuildForecastLocationOptions() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readJSON('poi_list', []);
    const customAltMap = readJSON('smarttruffle_forecast_custom_altitudes', {});

    const truffleItems = [];
    const baseNameCounts = {};
    const poiPureKeys = new Set();

    pois.forEach((poi, idx) => {
      const lat = Number(poi?.lat);
      const lng = Number(poi?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const sp = detectTruffleSpecies(poi);
      if (!sp) return;

      const baseName = cleanPoiBaseName(poi.note, sp.name);
      const canon = getAreaCanonicalKey(baseName);
      if (canon) poiPureKeys.add(canon);

      const key = baseName.toLowerCase();
      baseNameCounts[key] = (baseNameCounts[key] || 0) + 1;

      const savedAlt = Number.isFinite(Number(poi.altitude))
        ? Math.round(Number(poi.altitude))
        : (Number.isFinite(Number(customAltMap[`poi_${idx}`])) ? Math.round(Number(customAltMap[`poi_${idx}`])) : null);

      truffleItems.push({
        value: `poi_${idx}`,
        baseName,
        baseKey: key,
        occurrenceIndex: baseNameCounts[key],
        speciesName: sp.name,
        altitude: savedAlt,
        lat,
        lng
      });
    });

    const genericAreas = collectGenericAreas(poiPureKeys);

    const signature = JSON.stringify({
      areas: genericAreas.map((a) => `${a.canonKey}|${a.altitude}|${a.lastSpecies}|${a.totalGrams}`),
      pois: truffleItems.map((it) => `${it.value}|${it.baseName}|${it.speciesName}|${it.altitude}`)
    });

    if (locationSelect.dataset.filteredSignature === signature) return;

    isUpdating = true;
    try {
      const prevValue = locationSelect.value || 'current_gps';
      const gpsOpt = Array.from(locationSelect.options).find((o) => o.value === 'current_gps');
      const gpsLabel = gpsOpt ? gpsOpt.textContent : '📍 Posizione attuale GPS';

      locationSelect.innerHTML = '';

      const firstOpt = document.createElement('option');
      firstOpt.value = 'current_gps';
      firstOpt.textContent = gpsLabel;
      locationSelect.appendChild(firstOpt);

      if (genericAreas.length > 0) {
        const groupAreas = document.createElement('optgroup');
        groupAreas.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `area_${area.canonKey}`;
          opt.dataset.areaPayload = JSON.stringify(area);
          const parts = [`🗺️ ${area.name}`];
          if (area.lastSpecies) parts.push(area.lastSpecies);
          if (Number.isFinite(area.altitude)) parts.push(`${area.altitude}m`);
          if (area.totalGrams > 0) parts.push(`${Math.round(area.totalGrams)}g`);
          opt.textContent = parts.join(' · ');
          groupAreas.appendChild(opt);
        });

        locationSelect.appendChild(groupAreas);
      }

      if (truffleItems.length > 0) {
        const groupPois = document.createElement('optgroup');
        groupPois.label = '📍 Postazioni Tartufaie Mappate';

        truffleItems.forEach((item) => {
          const isDuplicateName = baseNameCounts[item.baseKey] > 1;
          const numSuffix = isDuplicateName ? ` #${item.occurrenceIndex}` : '';
          const altPart = Number.isFinite(item.altitude) ? ` · ${item.altitude}m` : '';
          const coordsPart = isDuplicateName ? ` (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})` : '';

          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = `📍 ${item.baseName}${numSuffix} · ${item.speciesName}${altPart}${coordsPart}`;
          groupPois.appendChild(opt);
        });

        locationSelect.appendChild(groupPois);
      }

      const stillExists = Array.from(locationSelect.options).some((o) => o.value === prevValue);
      locationSelect.value = stillExists ? prevValue : 'current_gps';
      locationSelect.dataset.filteredSignature = signature;

      if (!locationSelect.dataset.areaChangeHooked) {
        locationSelect.dataset.areaChangeHooked = 'true';
        locationSelect.addEventListener('change', () => {
          const sel = locationSelect.selectedOptions[0];
          if (sel && sel.value && sel.value.startsWith('area_') && sel.dataset.areaPayload) {
            try {
              const parsedArea = JSON.parse(sel.dataset.areaPayload);
              resolveAreaCoordsAndApply(parsedArea, locationSelect);
            } catch {
              // ignore
            }
          }
        });
      }
    } finally {
      isUpdating = false;
    }
  }

  function runSync() {
    if (isUpdating) return;
    captureRegistroLuogoOptions();
    rebuildForecastLocationOptions();
  }

  function init() {
    runSync();
    let timer = null;
    const schedule = () => {
      if (isUpdating) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(runSync, 90);
    };

    document.addEventListener('click', schedule, true);
    document.addEventListener('change', schedule, true);

    const observer = new MutationObserver(schedule);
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
