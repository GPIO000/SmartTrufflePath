/**
 * SmartTrufflePath - Filtro Elenco Postazioni & Aree Generiche in Previsione Uscita Tartufi
 * Legge esclusivamente l'elenco reale delle aree/luoghi del Registro Ritrovamenti
 * (senza inquinare con i nomi dei singoli punti GPS salvati sulla mappa) e mantiene
 * separati i due gruppi:
 * 1. Aree Generiche / Luoghi Ritrovamento (dal menu/archivio del Registro Giornaliero)
 * 2. Postazioni Tartufaie Mappate (solo punti GPS con icona/specie riconoscibile)
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const GENERIC_LUOGHI_CACHE_KEY = 'smarttruffle_registro_luoghi_elenco';
  let isUpdating = false;

  const SPECIES_MAP = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', '🥔', 'BP'], label: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', '⚫', 'NP'], label: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacy: ['🟤', 'NL'], label: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacy: ['❄️', 'BR'], label: 'Brumale', keywords: ['brumale', 'moscatuto', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacy: ['🪻', 'MO'], label: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacy: ['☀️', 'SE'], label: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacy: ['🍂', 'UN'], label: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacy: ['⚪', 'BM'], label: 'Bianchetto / Marzuolo', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacy: ['🪨', 'NM'], label: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const PROVINCE_COORDS = {
    AG: { lat: 37.31, lng: 13.58, name: 'agrigento' },
    AL: { lat: 44.91, lng: 8.61, name: 'alessandria' },
    AN: { lat: 43.62, lng: 13.51, name: 'ancona' },
    AO: { lat: 45.74, lng: 7.32, name: 'aosta' },
    AP: { lat: 42.85, lng: 13.58, name: 'ascoli piceno' },
    AQ: { lat: 42.35, lng: 13.40, name: 'aquila' },
    AR: { lat: 43.46, lng: 11.88, name: 'arezzo' },
    AT: { lat: 44.90, lng: 8.21, name: 'asti' },
    AV: { lat: 40.91, lng: 14.79, name: 'avellino' },
    BA: { lat: 41.12, lng: 16.87, name: 'bari' },
    BG: { lat: 45.70, lng: 9.67, name: 'bergamo' },
    BI: { lat: 45.56, lng: 8.05, name: 'biella' },
    BL: { lat: 46.14, lng: 12.22, name: 'belluno' },
    BN: { lat: 41.13, lng: 14.78, name: 'benevento' },
    BO: { lat: 44.49, lng: 11.34, name: 'bologna' },
    BR: { lat: 40.63, lng: 17.94, name: 'brindisi' },
    BS: { lat: 45.54, lng: 10.21, name: 'brescia' },
    BT: { lat: 41.32, lng: 16.28, name: 'barletta' },
    BZ: { lat: 46.50, lng: 11.35, name: 'bolzano' },
    CA: { lat: 39.22, lng: 9.12, name: 'cagliari' },
    CB: { lat: 41.56, lng: 14.66, name: 'campobasso' },
    CE: { lat: 41.07, lng: 14.33, name: 'caserta' },
    CH: { lat: 42.35, lng: 14.17, name: 'chieti' },
    CL: { lat: 37.49, lng: 14.06, name: 'caltanissetta' },
    CN: { lat: 44.38, lng: 7.54, name: 'cuneo' },
    CO: { lat: 45.81, lng: 9.08, name: 'como' },
    CR: { lat: 45.13, lng: 10.02, name: 'cremona' },
    CS: { lat: 39.30, lng: 16.25, name: 'cosenza' },
    CT: { lat: 37.50, lng: 15.08, name: 'catania' },
    CZ: { lat: 38.91, lng: 16.59, name: 'catanzaro' },
    EN: { lat: 37.57, lng: 14.28, name: 'enna' },
    FC: { lat: 44.22, lng: 12.04, name: 'forli cesena' },
    FE: { lat: 44.84, lng: 11.62, name: 'ferrara' },
    FG: { lat: 41.46, lng: 15.55, name: 'foggia' },
    FI: { lat: 43.77, lng: 11.25, name: 'firenze' },
    FM: { lat: 43.16, lng: 13.72, name: 'fermo' },
    FR: { lat: 41.64, lng: 13.35, name: 'frosinone' },
    GE: { lat: 44.41, lng: 8.93, name: 'genova' },
    GO: { lat: 45.94, lng: 13.62, name: 'gorizia' },
    GR: { lat: 42.76, lng: 11.11, name: 'grosseto' },
    IM: { lat: 43.89, lng: 8.03, name: 'imperia' },
    IS: { lat: 41.60, lng: 14.23, name: 'isernia' },
    KR: { lat: 39.08, lng: 17.12, name: 'crotone' },
    LC: { lat: 45.86, lng: 9.39, name: 'lecco' },
    LE: { lat: 40.35, lng: 18.17, name: 'lecce' },
    LI: { lat: 43.55, lng: 10.31, name: 'livorno' },
    LO: { lat: 45.31, lng: 9.50, name: 'lodi' },
    LT: { lat: 41.47, lng: 12.90, name: 'latina' },
    LU: { lat: 43.84, lng: 10.50, name: 'lucca' },
    MB: { lat: 45.58, lng: 9.27, name: 'monza' },
    MC: { lat: 43.30, lng: 13.45, name: 'macerata' },
    ME: { lat: 38.19, lng: 15.55, name: 'messina' },
    MI: { lat: 45.46, lng: 9.19, name: 'milano' },
    MN: { lat: 45.16, lng: 10.79, name: 'mantova' },
    MO: { lat: 44.65, lng: 10.92, name: 'modena' },
    MS: { lat: 44.04, lng: 10.14, name: 'massa carrara' },
    MT: { lat: 40.67, lng: 16.60, name: 'matera' },
    NA: { lat: 40.85, lng: 14.27, name: 'napoli' },
    NO: { lat: 45.45, lng: 8.62, name: 'novara' },
    NU: { lat: 40.32, lng: 9.33, name: 'nuoro' },
    OR: { lat: 39.91, lng: 8.59, name: 'oristano' },
    PA: { lat: 38.12, lng: 13.36, name: 'palermo' },
    PC: { lat: 45.05, lng: 9.69, name: 'piacenza' },
    PD: { lat: 45.41, lng: 11.88, name: 'padova' },
    PE: { lat: 42.46, lng: 14.21, name: 'pescara' },
    PG: { lat: 43.11, lng: 12.39, name: 'perugia' },
    PI: { lat: 43.72, lng: 10.40, name: 'pisa' },
    PN: { lat: 45.96, lng: 12.66, name: 'pordenone' },
    PO: { lat: 43.88, lng: 11.10, name: 'prato' },
    PR: { lat: 44.80, lng: 10.33, name: 'parma' },
    PT: { lat: 43.93, lng: 10.92, name: 'pistoia' },
    PU: { lat: 43.91, lng: 12.91, name: 'pesaro urbino' },
    PV: { lat: 45.18, lng: 9.16, name: 'pavia' },
    PZ: { lat: 40.64, lng: 15.80, name: 'potenza' },
    RA: { lat: 44.42, lng: 12.20, name: 'ravenna' },
    RC: { lat: 38.11, lng: 15.65, name: 'reggio calabria' },
    RE: { lat: 44.70, lng: 10.63, name: 'reggio emilia' },
    RG: { lat: 36.93, lng: 14.73, name: 'ragusa' },
    RI: { lat: 42.40, lng: 12.86, name: 'rieti' },
    RM: { lat: 41.90, lng: 12.50, name: 'roma' },
    RN: { lat: 44.06, lng: 12.57, name: 'rimini' },
    RO: { lat: 45.07, lng: 11.79, name: 'rovigo' },
    SA: { lat: 40.68, lng: 14.77, name: 'salerno' },
    SI: { lat: 43.32, lng: 11.33, name: 'siena' },
    SO: { lat: 46.17, lng: 9.87, name: 'sondrio' },
    SP: { lat: 44.10, lng: 9.82, name: 'la spezia' },
    SR: { lat: 37.08, lng: 15.29, name: 'siracusa' },
    SS: { lat: 40.73, lng: 8.56, name: 'sassari' },
    SU: { lat: 39.16, lng: 8.52, name: 'sud sardegna' },
    SV: { lat: 44.31, lng: 8.48, name: 'savona' },
    TA: { lat: 40.47, lng: 17.24, name: 'taranto' },
    TE: { lat: 42.66, lng: 13.70, name: 'teramo' },
    TN: { lat: 46.07, lng: 11.12, name: 'trento' },
    TO: { lat: 45.07, lng: 7.69, name: 'torino' },
    TP: { lat: 38.02, lng: 12.51, name: 'trapani' },
    TR: { lat: 42.56, lng: 12.64, name: 'terni' },
    TS: { lat: 45.65, lng: 13.78, name: 'trieste' },
    TV: { lat: 45.67, lng: 12.24, name: 'treviso' },
    UD: { lat: 46.07, lng: 13.23, name: 'udine' },
    VA: { lat: 45.82, lng: 8.82, name: 'varese' },
    VB: { lat: 45.92, lng: 8.55, name: 'verbano cusio ossola' },
    VC: { lat: 45.32, lng: 8.42, name: 'vercelli' },
    VE: { lat: 45.44, lng: 12.32, name: 'venezia' },
    VI: { lat: 45.55, lng: 11.54, name: 'vicenza' },
    VR: { lat: 45.44, lng: 10.99, name: 'verona' },
    VT: { lat: 42.42, lng: 12.11, name: 'viterbo' },
    VV: { lat: 38.68, lng: 16.10, name: 'vibo valentia' }
  };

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

  function detectTruffleSpecies(poi) {
    if (!poi) return null;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const rawMarker = String(poi.marker || '').trim();
    const rawNote = String(poi.note || '').trim();

    if (rawMarker) {
      for (const sp of SPECIES_MAP) {
        if (rawMarker.includes(sp.token) || sp.legacy.some((lt) => rawMarker === lt || rawMarker.includes(lt))) {
          return sp;
        }
      }
      const normMarker = normalizeText(rawMarker);
      for (const sp of SPECIES_MAP) {
        if (sp.keywords.some((kw) => normMarker.includes(kw))) {
          return sp;
        }
      }
    }

    if (rawNote) {
      for (const sp of SPECIES_MAP) {
        if (rawNote.includes(sp.token)) {
          return sp;
        }
      }
      const normNote = normalizeText(rawNote);
      for (const sp of SPECIES_MAP) {
        if (sp.keywords.some((kw) => normNote.includes(kw))) {
          return sp;
        }
      }
    }

    return null;
  }

  function cleanPoiBaseName(note) {
    let text = String(note || '').split('—')[0].split(' - ')[0].trim();
    for (const sp of SPECIES_MAP) {
      text = text.replace(sp.token, '');
      for (const lt of sp.legacy) {
        if (lt.startsWith('[')) text = text.replace(lt, '');
      }
    }
    text = text.replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '').trim();
    return text || 'Tartufaia';
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const m = geoPart.match(/\(([A-Za-z]{2})\)/);
    if (m) {
      const code = m[1].toUpperCase();
      if (PROVINCE_COORDS[code]) return code;
    }
    const norm = normalizeText(geoPart);
    for (const [code, info] of Object.entries(PROVINCE_COORDS)) {
      if (norm.includes(info.name)) return code;
    }
    return null;
  }

  // Cattura dal DOM del Registro Giornaliero tutte le opzioni reali di #reg-luogo (per qualsiasi utente in Italia)
  function captureRegistroLuoghiFromDOM() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;

    const existing = readJSON(GENERIC_LUOGHI_CACHE_KEY, []);
    const set = new Set(Array.isArray(existing) ? existing : []);

    Array.from(regSelect.options).forEach((opt) => {
      const val = String(opt.value || '').trim();
      const label = String(opt.textContent || '').trim();
      if (!val || val === '__altro__' || val.startsWith('--')) return;
      if (label.startsWith('--') || label.toLowerCase().includes('altro (inserisci')) return;
      set.add(label || val);
    });

    if (set.size > 0) {
      writeJSON(GENERIC_LUOGHI_CACHE_KEY, Array.from(set).sort((a, b) => a.localeCompare(b, 'it')));
    }
  }

  function getGenericHarvestAreas(pois) {
    const areaMap = new Map();
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const cachedRegLuoghi = readJSON(GENERIC_LUOGHI_CACHE_KEY, []);

    // Costruisce l'insieme dei nomi puri dei singoli POI sulla mappa per NON mischiarli alle aree generiche
    const poiPureNames = new Set(
      (Array.isArray(pois) ? pois : [])
        .map((p) => normalizeText(cleanPoiBaseName(p?.note || '')))
        .filter(Boolean)
    );

    const addAreaName = (rawName) => {
      const name = String(rawName || '').trim();
      if (!name || name === '__altro__' || name.startsWith('--')) return;
      const key = normalizeText(name);
      if (!key) return;
      if (!areaMap.has(key)) {
        areaMap.set(key, {
          name,
          altitude: Number.isFinite(Number(luoghiAltMap[name])) ? Math.round(Number(luoghiAltMap[name])) : null,
          totalGrams: 0,
          lastSpecies: ''
        });
      }
    };

    // 1. Opzioni catturate direttamente dal menu a tendina #reg-luogo del Registro Ritrovamenti
    if (Array.isArray(cachedRegLuoghi)) {
      cachedRegLuoghi.forEach(addAreaName);
    }

    // 2. Eventuali luoghi personalizzati salvati dall'utente in qualunque regione d'Italia
    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((item) => {
        const label = typeof item === 'string' ? item : (item?.luogo || item?.name || item?.label || '');
        addAreaName(label);
      });
    }

    // 3. Tutti i luoghi effettivamente registrati nello storico raccolte e nelle ricevute
    const receipts = readJSON('ricevute_tartufi', []);
    [...(Array.isArray(harvestHistory) ? harvestHistory : []), ...(Array.isArray(receipts) ? receipts : [])].forEach((h) => {
      if (!h) return;
      const rawLuogo = String(h.luogo || h.zona || h.localita || '').trim();
      if (!rawLuogo) return;
      addAreaName(rawLuogo);
      const entry = areaMap.get(normalizeText(rawLuogo));
      if (!entry) return;

      const grams = parseFloat(h.peso) || 0;
      if (grams > 0) entry.totalGrams += grams;

      if (!Number.isFinite(entry.altitude)) {
        if (Number.isFinite(Number(h.altitude))) {
          entry.altitude = Math.round(Number(h.altitude));
        } else {
          const m = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
          if (m) entry.altitude = parseInt(m[1], 10);
        }
      }

      if (h.specie && !entry.lastSpecies) {
        const sp = detectTruffleSpecies({ note: h.specie });
        entry.lastSpecies = sp ? sp.label : String(h.specie).split('(')[0].trim();
      }
    });

    // 4. Eventuali chiavi in ALTITUDE_MAP_KEY solo se NON sono già nomi di singoli punti sulla mappa
    Object.entries(luoghiAltMap || {}).forEach(([k, alt]) => {
      const normK = normalizeText(k);
      if (!normK || poiPureNames.has(normK)) return;
      addAreaName(k);
      const entry = areaMap.get(normK);
      if (entry && !Number.isFinite(entry.altitude) && Number.isFinite(Number(alt))) {
        entry.altitude = Math.round(Number(alt));
      }
    });

    return Array.from(areaMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveGenericAreaCoords(areaName) {
    const cacheKey = `st_generic_area_geo_${normalizeText(areaName).replace(/\s+/g, '_')}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const cleanQuery = String(areaName || '').replace(/\([A-Za-z]{2}\)/g, '').trim();
    const provCode = extractProvinceCode(areaName);

    if (navigator.onLine && cleanQuery) {
      try {
        const q = provCode && PROVINCE_COORDS[provCode]
          ? `${cleanQuery}, ${PROVINCE_COORDS[provCode].name}, Italia`
          : `${cleanQuery}, Italia`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(q)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0]) {
            const lat = parseFloat(arr[0].lat);
            const lng = parseFloat(arr[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              const res = { lat, lng };
              writeJSON(cacheKey, res);
              return res;
            }
          }
        }
      } catch {
        // fallback below
      }
    }

    if (provCode && PROVINCE_COORDS[provCode]) {
      return { lat: PROVINCE_COORDS[provCode].lat, lng: PROVINCE_COORDS[provCode].lng };
    }

    return null;
  }

  async function handleGenericAreaSelection(selectEl) {
    const val = String(selectEl.value || '');
    if (!val.startsWith('generic_area:')) return;

    const areaName = val.slice('generic_area:'.length);
    const coords = await resolveGenericAreaCoords(areaName);
    if (!coords) return;

    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const savedAlt = Number.isFinite(Number(luoghiAltMap[areaName]))
      ? Math.round(Number(luoghiAltMap[areaName]))
      : null;

    const pois = readJSON('poi_list', []);
    let syntheticIdx = pois.findIndex((p) => p && p._syntheticGenericArea === true && p._areaName === areaName);
    if (syntheticIdx === -1) {
      pois.push({
        lat: coords.lat,
        lng: coords.lng,
        note: areaName,
        marker: '🗺️',
        type: 'generic_area',
        altitude: savedAlt,
        _syntheticGenericArea: true,
        _areaName: areaName
      });
      syntheticIdx = pois.length - 1;
      writeJSON('poi_list', pois);
    } else if (Number.isFinite(savedAlt) && pois[syntheticIdx].altitude !== savedAlt) {
      pois[syntheticIdx].altitude = savedAlt;
      writeJSON('poi_list', pois);
    }

    const targetVal = `poi_${syntheticIdx}`;
    let hiddenOpt = Array.from(selectEl.options).find((o) => o.value === targetVal);
    if (!hiddenOpt) {
      hiddenOpt = document.createElement('option');
      hiddenOpt.value = targetVal;
      hiddenOpt.textContent = `🗺️ ${areaName}`;
      hiddenOpt.hidden = true;
      selectEl.appendChild(hiddenOpt);
    }

    selectEl.dataset.activeGenericAreaVal = val;
    selectEl.value = targetVal;
    selectEl.dispatchEvent(new Event('change', { bubbles: true }));

    setTimeout(() => {
      const optToSelect = Array.from(selectEl.options).find((o) => o.value === val);
      if (optToSelect) {
        optToSelect.selected = true;
      }
    }, 80);
  }

  function cleanupSyntheticGenericPoisFromListView() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView) return;
    const mod = activeView.dataset.activeModule || '';
    if (mod === 'previsione_tartufi') return;

    const pois = readJSON('poi_list', []);
    if (!Array.isArray(pois) || !pois.some((p) => p && p._syntheticGenericArea)) return;
    const cleaned = pois.filter((p) => !(p && p._syntheticGenericArea));
    writeJSON('poi_list', cleaned);
  }

  function filterForecastLocationDropdown() {
    if (isUpdating) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const selectEl = document.getElementById('truffle-forecast-location');
    if (!selectEl) return;

    const pois = readJSON('poi_list', []);
    const genericAreas = getGenericHarvestAreas(pois);

    const validTrufflePois = [];
    const nameCounts = {};

    (Array.isArray(pois) ? pois : []).forEach((poi, idx) => {
      if (!poi || poi._syntheticGenericArea) return;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const speciesObj = detectTruffleSpecies(poi);
      if (!speciesObj) return;

      const baseName = cleanPoiBaseName(poi.note);
      const key = baseName.toLowerCase();
      nameCounts[key] = (nameCounts[key] || 0) + 1;

      validTrufflePois.push({
        value: `poi_${idx}`,
        baseName,
        key,
        speciesLabel: speciesObj.label,
        lat,
        lng,
        altitude: Number.isFinite(Number(poi.altitude)) ? Math.round(Number(poi.altitude)) : null
      });
    });

    const signature = JSON.stringify({
      g: genericAreas.map((a) => `${a.name}|${a.altitude}|${a.totalGrams}`),
      p: validTrufflePois.map((v) => `${v.value}|${v.baseName}|${v.speciesLabel}|${v.altitude}`)
    });

    if (selectEl.dataset.filteredSignature === signature) return;

    isUpdating = true;
    try {
      const previousSelected = selectEl.dataset.activeGenericAreaVal || selectEl.value || 'current_gps';
      const gpsOpt = Array.from(selectEl.options).find((o) => o.value === 'current_gps');
      const gpsText = gpsOpt ? gpsOpt.textContent : '📍 Posizione attuale GPS';

      selectEl.innerHTML = '';

      const newGpsOpt = document.createElement('option');
      newGpsOpt.value = 'current_gps';
      newGpsOpt.textContent = gpsText;
      selectEl.appendChild(newGpsOpt);

      // 1. All'inizio dell'elenco: solo le Aree Generiche / Luoghi del Registro Ritrovamenti
      if (genericAreas.length > 0) {
        const genericGroup = document.createElement('optgroup');
        genericGroup.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `generic_area:${area.name}`;
          const parts = [`🗺️ ${area.name}`];
          if (area.lastSpecies) parts.push(area.lastSpecies);
          if (Number.isFinite(area.altitude)) parts.push(`${area.altitude}m`);
          if (area.totalGrams > 0) parts.push(`${Math.round(area.totalGrams)}g`);
          opt.textContent = parts.join(' · ');
          genericGroup.appendChild(opt);
        });

        selectEl.appendChild(genericGroup);
      }

      // 2. A seguire: tutte le singole Postazioni Tartufaie Mappate
      if (validTrufflePois.length > 0) {
        const poiGroup = document.createElement('optgroup');
        poiGroup.label = '📍 Postazioni Tartufaie Mappate';

        const seenIndex = {};
        validTrufflePois.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = item.value;

          let label = item.baseName;
          if (nameCounts[item.key] > 1) {
            seenIndex[item.key] = (seenIndex[item.key] || 0) + 1;
            label = `${item.baseName} #${seenIndex[item.key]} (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})`;
          }

          const altSuffix = Number.isFinite(item.altitude) ? ` · ${item.altitude}m` : '';
          opt.textContent = `${label} · ${item.speciesLabel}${altSuffix}`;
          poiGroup.appendChild(opt);
        });

        selectEl.appendChild(poiGroup);
      }

      const canRestore = Array.from(selectEl.options).some((o) => o.value === previousSelected);
      selectEl.value = canRestore ? previousSelected : 'current_gps';
      selectEl.dataset.filteredSignature = signature;

      if (selectEl.dataset.genericListenerBound !== 'true') {
        selectEl.dataset.genericListenerBound = 'true';
        selectEl.addEventListener('change', () => {
          if (String(selectEl.value || '').startsWith('generic_area:')) {
            handleGenericAreaSelection(selectEl);
          } else {
            delete selectEl.dataset.activeGenericAreaVal;
          }
        });
      }
    } finally {
      isUpdating = false;
    }
  }

  function runAll() {
    captureRegistroLuoghiFromDOM();
    cleanupSyntheticGenericPoisFromListView();
    filterForecastLocationDropdown();
  }

  function init() {
    runAll();
    document.addEventListener('change', () => setTimeout(runAll, 60), true);
    document.addEventListener('click', () => setTimeout(runAll, 100), true);

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (isUpdating) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runAll, 140);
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
