/**
 * SmartTrufflePath - Filtro Tartufaie + Aree Generiche in Previsione Uscita Tartufi
 * 1. Scansiona dinamicamente tutti gli archivi locali del dispositivo (senza liste fisse) per
 *    mostrare in cima alla tendina tutte le Aree Generiche / Comprensori configurati dall'utente
 *    in qualsiasi regione d'Italia.
 * 2. Mostra sotto tutte le Postazioni Tartufaie Mappate dotate di icona/specie riconoscibile,
 *    mantenendo anche i punti duplicati per comune.
 */
(function () {
  'use strict';

  const SAVED_GENERIC_AREAS_KEY = 'smarttruffle_saved_generic_areas';
  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';

  const PROVINCE_ITALIA = {
    AG: { name: 'agrigento', lat: 37.31, lng: 13.58 },
    AL: { name: 'alessandria', lat: 44.91, lng: 8.61 },
    AN: { name: 'ancona', lat: 43.61, lng: 13.51 },
    AO: { name: 'aosta', lat: 45.73, lng: 7.31 },
    AP: { name: 'ascoli piceno', lat: 42.85, lng: 13.57 },
    AQ: { name: 'aquila', lat: 42.35, lng: 13.39 },
    AR: { name: 'arezzo', lat: 43.46, lng: 11.88 },
    AT: { name: 'asti', lat: 44.90, lng: 8.20 },
    AV: { name: 'avellino', lat: 40.91, lng: 14.79 },
    BA: { name: 'bari', lat: 41.11, lng: 16.87 },
    BG: { name: 'bergamo', lat: 45.69, lng: 9.67 },
    BI: { name: 'biella', lat: 45.56, lng: 8.05 },
    BL: { name: 'belluno', lat: 46.14, lng: 12.21 },
    BN: { name: 'benevento', lat: 41.13, lng: 14.78 },
    BO: { name: 'bologna', lat: 44.49, lng: 11.34 },
    BR: { name: 'brindisi', lat: 40.63, lng: 17.94 },
    BS: { name: 'brescia', lat: 45.54, lng: 10.21 },
    BT: { name: 'barletta', lat: 41.32, lng: 16.28 },
    BZ: { name: 'bolzano', lat: 46.49, lng: 11.35 },
    CA: { name: 'cagliari', lat: 39.22, lng: 9.12 },
    CB: { name: 'campobasso', lat: 41.56, lng: 14.66 },
    CE: { name: 'caserta', lat: 41.07, lng: 14.33 },
    CH: { name: 'chieti', lat: 42.35, lng: 14.16 },
    CL: { name: 'caltanissetta', lat: 37.49, lng: 14.06 },
    CN: { name: 'cuneo', lat: 44.38, lng: 7.54 },
    CO: { name: 'como', lat: 45.80, lng: 9.08 },
    CR: { name: 'cremona', lat: 45.13, lng: 10.02 },
    CS: { name: 'cosenza', lat: 39.30, lng: 16.25 },
    CT: { name: 'catania', lat: 37.50, lng: 15.08 },
    CZ: { name: 'catanzaro', lat: 38.90, lng: 16.58 },
    EN: { name: 'enna', lat: 37.56, lng: 14.27 },
    FC: { name: 'forli cesena', lat: 44.22, lng: 12.04 },
    FE: { name: 'ferrara', lat: 44.83, lng: 11.61 },
    FG: { name: 'foggia', lat: 41.46, lng: 15.54 },
    FI: { name: 'firenze', lat: 43.76, lng: 11.25 },
    FM: { name: 'fermo', lat: 43.16, lng: 13.71 },
    FR: { name: 'frosinone', lat: 41.64, lng: 13.35 },
    GE: { name: 'genova', lat: 44.40, lng: 8.94 },
    GO: { name: 'gorizia', lat: 45.94, lng: 13.62 },
    GR: { name: 'grosseto', lat: 42.76, lng: 11.11 },
    IM: { name: 'imperia', lat: 43.88, lng: 8.02 },
    IS: { name: 'isernia', lat: 41.59, lng: 14.23 },
    KR: { name: 'crotone', lat: 39.08, lng: 17.12 },
    LC: { name: 'lecco', lat: 45.85, lng: 9.39 },
    LE: { name: 'lecce', lat: 40.35, lng: 18.17 },
    LI: { name: 'livorno', lat: 43.54, lng: 10.31 },
    LO: { name: 'lodi', lat: 45.31, lng: 9.50 },
    LT: { name: 'latina', lat: 41.46, lng: 12.90 },
    LU: { name: 'lucca', lat: 43.84, lng: 10.50 },
    MB: { name: 'monza', lat: 45.58, lng: 9.27 },
    MC: { name: 'macerata', lat: 43.29, lng: 13.45 },
    ME: { name: 'messina', lat: 38.19, lng: 15.55 },
    MI: { name: 'milano', lat: 45.46, lng: 9.19 },
    MN: { name: 'mantova', lat: 45.15, lng: 10.79 },
    MO: { name: 'modena', lat: 44.64, lng: 10.92 },
    MS: { name: 'massa carrara', lat: 44.03, lng: 10.14 },
    MT: { name: 'matera', lat: 40.66, lng: 16.60 },
    NA: { name: 'napoli', lat: 40.85, lng: 14.26 },
    NO: { name: 'novara', lat: 45.44, lng: 8.62 },
    NU: { name: 'nuoro', lat: 40.32, lng: 9.33 },
    OR: { name: 'oristano', lat: 39.90, lng: 8.59 },
    PA: { name: 'palermo', lat: 38.11, lng: 13.36 },
    PC: { name: 'piacenza', lat: 45.05, lng: 9.69 },
    PD: { name: 'padova', lat: 45.40, lng: 11.87 },
    PE: { name: 'pescara', lat: 42.46, lng: 14.21 },
    PG: { name: 'perugia', lat: 43.11, lng: 12.38 },
    PI: { name: 'pisa', lat: 43.72, lng: 10.40 },
    PN: { name: 'pordenone', lat: 45.95, lng: 12.66 },
    PO: { name: 'prato', lat: 43.87, lng: 11.10 },
    PR: { name: 'parma', lat: 44.80, lng: 10.32 },
    PT: { name: 'pistoia', lat: 43.93, lng: 10.91 },
    PU: { name: 'pesaro urbino', lat: 43.91, lng: 12.91 },
    PV: { name: 'pavia', lat: 45.18, lng: 9.15 },
    PZ: { name: 'potenza', lat: 40.63, lng: 15.80 },
    RA: { name: 'ravenna', lat: 44.41, lng: 12.20 },
    RC: { name: 'reggio calabria', lat: 38.11, lng: 15.64 },
    RE: { name: 'reggio emilia', lat: 44.69, lng: 10.63 },
    RG: { name: 'ragusa', lat: 36.92, lng: 14.72 },
    RI: { name: 'rieti', lat: 42.40, lng: 12.86 },
    RM: { name: 'roma', lat: 41.90, lng: 12.49 },
    RN: { name: 'rimini', lat: 44.06, lng: 12.56 },
    RO: { name: 'rovigo', lat: 45.07, lng: 11.79 },
    SA: { name: 'salerno', lat: 40.68, lng: 14.76 },
    SI: { name: 'siena', lat: 43.31, lng: 11.33 },
    SO: { name: 'sondrio', lat: 46.17, lng: 9.87 },
    SP: { name: 'la spezia', lat: 44.10, lng: 9.82 },
    SR: { name: 'siracusa', lat: 37.07, lng: 15.28 },
    SS: { name: 'sassari', lat: 40.72, lng: 8.55 },
    SU: { name: 'sud sardegna', lat: 39.16, lng: 8.52 },
    SV: { name: 'savona', lat: 44.30, lng: 8.48 },
    TA: { name: 'taranto', lat: 40.46, lng: 17.24 },
    TE: { name: 'teramo', lat: 42.65, lng: 13.70 },
    TN: { name: 'trento', lat: 46.06, lng: 11.12 },
    TO: { name: 'torino', lat: 45.07, lng: 7.68 },
    TP: { name: 'trapani', lat: 38.01, lng: 12.51 },
    TR: { name: 'terni', lat: 42.56, lng: 12.64 },
    TS: { name: 'trieste', lat: 45.64, lng: 13.77 },
    TV: { name: 'treviso', lat: 45.66, lng: 12.24 },
    UD: { name: 'udine', lat: 46.07, lng: 13.23 },
    VA: { name: 'varese', lat: 45.82, lng: 8.82 },
    VB: { name: 'verbano cusio ossola', lat: 45.92, lng: 8.55 },
    VC: { name: 'vercelli', lat: 45.32, lng: 8.42 },
    VE: { name: 'venezia', lat: 45.44, lng: 12.31 },
    VI: { name: 'vicenza', lat: 45.54, lng: 11.54 },
    VR: { name: 'verona', lat: 45.43, lng: 10.99 },
    VT: { name: 'viterbo', lat: 42.42, lng: 12.10 },
    VV: { name: 'vibo valentia', lat: 38.67, lng: 16.10 }
  };

  const TRUFFLE_SPECIES = [
    { token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', 'BP'], label: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', 'NP'], label: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { token: '[Tartufo Nero Liscio]', legacy: ['NL'], label: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { token: '[Tartufo Nero Brumale]', legacy: ['BR'], label: 'Brumale', keywords: ['brumale', 'invernale'] },
    { token: '[Tartufo Brumale Moscato]', legacy: ['MO'], label: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { token: '[Tartufo Scorzone]', legacy: ['SE'], label: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { token: '[Tartufo Uncinato]', legacy: ['UN'], label: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { token: '[Tartufo Bianchetto]', legacy: ['BM'], label: 'Bianchetto / Marzuolo', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { token: '[Tartufo Nero Ordinario]', legacy: ['NM', 'NO'], label: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const EXTRA_STORAGE_KEYS = [
    'luoghi_raccolta_custom',
    'luoghi_raccolta',
    'elenco_luoghi_raccolta',
    'smarttruffle_luoghi_raccolta',
    'truffle_luoghi_raccolta',
    'luoghi_tartufi',
    'custom_luoghi',
    'macro_aree_tartufi'
  ];

  let isUpdatingSelect = false;
  let lastCustomOptionMap = {};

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
    return String(str || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim();
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const matches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (matches) {
      for (const m of matches) {
        const code = m.slice(1, -1).toUpperCase();
        if (PROVINCE_ITALIA[code]) return code;
      }
    }
    return null;
  }

  function getAreaCanonicalKey(name) {
    const clean = cleanLeadingSymbols(name);
    const noProvParens = clean.replace(/\s*\([A-Za-z]{2}\)\s*/g, ' ');
    const noProvText = noProvParens.replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '');
    return normalizeText(noProvText);
  }

  function detectSpecies(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of TRUFFLE_SPECIES) {
      if (raw.includes(sp.token) || sp.legacy.some((lt) => raw === lt || raw.includes(`(${lt})`))) {
        return sp;
      }
    }

    const norm = normalizeText(raw);
    for (const sp of TRUFFLE_SPECIES) {
      if (sp.keywords.some((kw) => norm.includes(kw))) {
        return sp;
      }
    }
    return null;
  }

  function getPoiSpecies(poi) {
    if (!poi) return null;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const fromMarker = detectSpecies(poi.marker || '');
    if (fromMarker) return fromMarker;

    return detectSpecies(poi.note || '');
  }

  function buildCleanPoiBaseTitle(poi) {
    let raw = String(poi.note || '').trim();
    for (const sp of TRUFFLE_SPECIES) {
      raw = raw.split(sp.token).join(' ');
      for (const lt of sp.legacy) {
        if (lt.startsWith('[')) {
          raw = raw.split(lt).join(' ');
        }
      }
    }
    raw = raw.replace(/\s+/g, ' ').trim();
    const firstPart = raw.split('—')[0].split(' - ')[0].trim();
    return firstPart || raw || 'Tartufaia';
  }

  function rememberGenericAreaName(name) {
    const clean = cleanLeadingSymbols(name);
    if (!clean || clean === '__altro__' || clean.toLowerCase().includes('seleziona')) return;
    if (clean.toLowerCase().includes('posizione attuale')) return;

    const saved = readJSON(SAVED_GENERIC_AREAS_KEY, []);
    const list = Array.isArray(saved) ? saved : [];
    const newKey = getAreaCanonicalKey(clean);
    if (!newKey) return;

    const existingIdx = list.findIndex((item) => getAreaCanonicalKey(item) === newKey);
    if (existingIdx === -1) {
      list.push(clean);
      writeJSON(SAVED_GENERIC_AREAS_KEY, list);
    } else if (!extractProvinceCode(list[existingIdx]) && extractProvinceCode(clean)) {
      list[existingIdx] = clean;
      writeJSON(SAVED_GENERIC_AREAS_KEY, list);
    }
  }

  function harvestRegLuogoOptionsFromDom() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;
    Array.from(regSelect.options || []).forEach((opt) => {
      const val = String(opt.value || '').trim();
      const txt = String(opt.textContent || '').trim();
      if (val && val !== '__altro__') {
        rememberGenericAreaName(val);
      } else if (txt && !txt.startsWith('--') && !txt.toLowerCase().includes('altro')) {
        rememberGenericAreaName(txt);
      }
    });
  }

  function scanAllLocalStorageForAreas(poiCanonicalKeys) {
    const foundNames = [];

    const tryCollectString = (candidate) => {
      if (typeof candidate !== 'string') return;
      const clean = cleanLeadingSymbols(candidate);
      if (!clean || clean.length < 3 || clean.length > 90) return;
      if (clean.startsWith('http') || clean.startsWith('{') || clean.startsWith('[')) return;
      const key = getAreaCanonicalKey(clean);
      if (!key || poiCanonicalKeys.has(key)) return;
      foundNames.push(clean);
    };

    // 1. Leggi cache esplicita + chiavi note
    const explicitKeys = [SAVED_GENERIC_AREAS_KEY, ...EXTRA_STORAGE_KEYS];
    explicitKeys.forEach((k) => {
      const val = readJSON(k, null);
      if (Array.isArray(val)) {
        val.forEach((item) => {
          if (typeof item === 'string') tryCollectString(item);
          else if (item && typeof item === 'object') {
            tryCollectString(item.luogo || item.nome || item.name || item.label || item.area);
          }
        });
      }
    });

    // 2. Scansiona qualsiasi chiave in localStorage che contenga array di luoghi o oggetti con campo luogo/area
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (!k || k === 'poi_list' || k.startsWith('st_poi_') || k.startsWith('st_dove_')) continue;
        const raw = localStorage.getItem(k);
        if (!raw || (raw[0] !== '[' && raw[0] !== '{')) continue;
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          parsed.forEach((entry) => {
            if (typeof entry === 'string' && /luog|are|comprensor|zone|tartuf/i.test(k)) {
              tryCollectString(entry);
            } else if (entry && typeof entry === 'object') {
              const placeField = entry.luogo || entry.zona || entry.localita || entry.area || entry.comprensorio;
              if (placeField) tryCollectString(placeField);
            }
          });
        } else if (parsed && typeof parsed === 'object' && k === ALTITUDE_MAP_KEY) {
          Object.keys(parsed).forEach((placeKey) => {
            if (extractProvinceCode(placeKey)) {
              tryCollectString(placeKey);
            }
          });
        }
      }
    } catch {
      // ignore
    }

    return foundNames;
  }

  function buildGenericAreasList(pois) {
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});
    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});

    const poiCanonicalKeys = new Set(
      (Array.isArray(pois) ? pois : [])
        .map((p) => getAreaCanonicalKey(buildCleanPoiBaseTitle(p)))
        .filter(Boolean)
    );

    const areasMap = new Map();

    const registerArea = (rawName, extra = {}) => {
      const cleanName = cleanLeadingSymbols(rawName);
      if (!cleanName || cleanName === '__altro__' || cleanName.toLowerCase().includes('seleziona')) return;

      const canonicalKey = getAreaCanonicalKey(cleanName);
      if (!canonicalKey || poiCanonicalKeys.has(canonicalKey)) return;

      const provCode = extractProvinceCode(cleanName);
      const existing = areasMap.get(canonicalKey);

      const altFromMaps = Number.isFinite(Number(altMap[cleanName]))
        ? Number(altMap[cleanName])
        : (Number.isFinite(Number(customAltMap[`area_${canonicalKey}`])) ? Number(customAltMap[`area_${canonicalKey}`]) : null);

      if (!existing) {
        areasMap.set(canonicalKey, {
          key: canonicalKey,
          name: cleanName,
          provCode,
          totalGrams: extra.grams || 0,
          altitude: Number.isFinite(extra.altitude) ? extra.altitude : altFromMaps,
          lastSpecies: extra.species || null
        });
      } else {
        if (!existing.provCode && provCode) {
          existing.name = cleanName;
          existing.provCode = provCode;
        }
        existing.totalGrams += extra.grams || 0;
        if (!Number.isFinite(existing.altitude)) {
          existing.altitude = Number.isFinite(extra.altitude) ? extra.altitude : altFromMaps;
        }
        if (!existing.lastSpecies && extra.species) {
          existing.lastSpecies = extra.species;
        }
      }
    };

    // 1. Raccogli aree da tutto localStorage
    const scannedNames = scanAllLocalStorageForAreas(poiCanonicalKeys);
    scannedNames.forEach((name) => registerArea(name));

    // 2. Arricchisci con grammi, specie e quota dallo storico raccolte
    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const placeName = h.luogo || h.zona || h.localita || h.area || h.comune;
        if (!placeName) return;

        let alt = Number.isFinite(Number(h.altitude)) ? Number(h.altitude) : null;
        if (!Number.isFinite(alt)) {
          const m = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
          if (m) alt = Number(m[1]);
        }

        const sp = detectSpecies(h.specie || '');
        registerArea(placeName, {
          grams: parseFloat(h.peso) || 0,
          altitude: alt,
          species: sp ? sp.label : null
        });
      });
    }

    return Array.from(areasMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveCustomAreaCoords(areaObj) {
    const cacheKey = `st_generic_area_geo_${areaObj.key}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    if (navigator.onLine) {
      try {
        const provInfo = areaObj.provCode ? PROVINCE_ITALIA[areaObj.provCode] : null;
        const cleanQuery = areaObj.name.replace(/\([A-Za-z]{2}\)/g, '').trim();
        const query = provInfo ? `${cleanQuery}, ${provInfo.name}, Italia` : `${cleanQuery}, Italia`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0] && Number.isFinite(Number(arr[0].lat)) && Number.isFinite(Number(arr[0].lon))) {
            const coords = { lat: Number(arr[0].lat), lng: Number(arr[0].lon) };
            writeJSON(cacheKey, coords);
            return coords;
          }
        }
      } catch {
        // fallback below
      }
    }

    if (areaObj.provCode && PROVINCE_ITALIA[areaObj.provCode]) {
      return {
        lat: PROVINCE_ITALIA[areaObj.provCode].lat,
        lng: PROVINCE_ITALIA[areaObj.provCode].lng
      };
    }

    const gpsSaved = readJSON('gps_last_known_position', null);
    if (gpsSaved && Number.isFinite(Number(gpsSaved.lat)) && Number.isFinite(Number(gpsSaved.lng))) {
      return { lat: Number(gpsSaved.lat), lng: Number(gpsSaved.lng) };
    }

    return null;
  }

  function suggestProfileByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  async function applyCustomAreaSelection(areaObj) {
    const coords = await resolveCustomAreaCoords(areaObj);
    if (!coords) return;

    writeJSON('gps_last_known_position', {
      lat: coords.lat,
      lng: coords.lng,
      timestamp: Date.now()
    });

    const areaSelect = document.getElementById('truffle-forecast-area');
    const altInput = document.getElementById('st-forecast-altitude-input');
    const hintEl = document.getElementById('truffle-forecast-area-hint');

    if (Number.isFinite(areaObj.altitude)) {
      const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customAltMap[`area_${areaObj.key}`] = Math.round(areaObj.altitude);
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customAltMap);

      if (altInput) {
        altInput.value = String(Math.round(areaObj.altitude));
      }

      const profileId = suggestProfileByAltitude(areaObj.altitude);
      if (areaSelect && profileId && areaSelect.value !== profileId) {
        areaSelect.value = profileId;
      }

      if (hintEl && areaSelect) {
        const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
        hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${Math.round(areaObj.altitude)} m s.l.m.</strong> → profilo: <strong>${profileLabel}</strong>`;
        hintEl.style.display = 'block';
      }
    }

    if (areaSelect) {
      areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function filterTruffleForecastSelect() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect || isUpdatingSelect) return;

    const pois = readJSON('poi_list', []);
    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    const validEntries = [];

    if (Array.isArray(pois)) {
      pois.forEach((poi, originalIndex) => {
        if (!poi || !Number.isFinite(Number(poi.lat)) || !Number.isFinite(Number(poi.lng))) return;
        const species = getPoiSpecies(poi);
        if (!species) return;

        const baseTitle = buildCleanPoiBaseTitle(poi);
        const alt = Number.isFinite(Number(poi.altitude))
          ? Math.round(Number(poi.altitude))
          : (Number.isFinite(Number(customAltMap[`poi_${originalIndex}`])) ? Math.round(Number(customAltMap[`poi_${originalIndex}`])) : null);

        validEntries.push({
          value: `poi_${originalIndex}`,
          baseTitle,
          speciesLabel: species.label,
          alt,
          lat: Number(poi.lat),
          lng: Number(poi.lng)
        });
      });
    }

    const titleTotals = {};
    validEntries.forEach((item) => {
      const key = item.baseTitle.toLowerCase();
      titleTotals[key] = (titleTotals[key] || 0) + 1;
    });

    const titleCounters = {};
    const formattedPois = validEntries.map((item) => {
      const key = item.baseTitle.toLowerCase();
      const isDuplicatePlace = titleTotals[key] > 1;
      let displayTitle = item.baseTitle;

      if (isDuplicatePlace) {
        titleCounters[key] = (titleCounters[key] || 0) + 1;
        displayTitle = `${item.baseTitle} #${titleCounters[key]}`;
      }

      const altPart = Number.isFinite(item.alt) ? ` · ${item.alt}m` : '';
      const coordPart = isDuplicatePlace ? ` (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})` : '';

      return {
        value: item.value,
        label: `📍 ${displayTitle} · ${item.speciesLabel}${altPart}${coordPart}`
      };
    });

    const genericAreas = buildGenericAreasList(pois);
    const nextOptionMap = {};
    const formattedAreas = genericAreas.map((area) => {
      const optValue = `area_${area.key}`;
      nextOptionMap[optValue] = area;
      const spPart = area.lastSpecies ? ` · ${area.lastSpecies}` : '';
      const altPart = Number.isFinite(area.altitude) ? ` · ${Math.round(area.altitude)}m` : '';
      const gramsPart = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
      return {
        value: optValue,
        label: `🗺️ ${area.name}${spPart}${altPart}${gramsPart}`
      };
    });

    const currentSignature = Array.from(locationSelect.options)
      .map((o) => `${o.value}:${o.textContent}`)
      .join('|');

    const expectedItems = [
      { value: 'current_gps', label: '📍 Posizione attuale GPS' },
      ...formattedAreas,
      ...formattedPois
    ];
    const expectedSignature = expectedItems.map((i) => `${i.value}:${i.label}`).join('|');

    lastCustomOptionMap = nextOptionMap;
    if (currentSignature === expectedSignature) return;

    const previousValue = locationSelect.value || 'current_gps';
    isUpdatingSelect = true;
    try {
      locationSelect.innerHTML = '';

      const gpsOpt = document.createElement('option');
      gpsOpt.value = 'current_gps';
      gpsOpt.textContent = '📍 Posizione attuale GPS';
      locationSelect.appendChild(gpsOpt);

      if (formattedAreas.length > 0) {
        const groupAreas = document.createElement('optgroup');
        groupAreas.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';
        formattedAreas.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = item.label;
          groupAreas.appendChild(opt);
        });
        locationSelect.appendChild(groupAreas);
      }

      if (formattedPois.length > 0) {
        const groupPois = document.createElement('optgroup');
        groupPois.label = '📍 Postazioni Tartufaie Mappate';
        formattedPois.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = item.value;
          opt.textContent = item.label;
          groupPois.appendChild(opt);
        });
        locationSelect.appendChild(groupPois);
      }

      const stillExists = Array.from(locationSelect.options).some((o) => o.value === previousValue);
      locationSelect.value = stillExists ? previousValue : 'current_gps';
    } finally {
      isUpdatingSelect = false;
    }
  }

  function handleLocationSelectChange(e) {
    const target = e.target;
    if (!target || target.id !== 'truffle-forecast-location') return;
    const val = target.value || '';
    if (val.startsWith('area_') && lastCustomOptionMap[val]) {
      applyCustomAreaSelection(lastCustomOptionMap[val]);
    }
  }

  function init() {
    harvestRegLuogoOptionsFromDom();
    filterTruffleForecastSelect();

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'reg-luogo') {
        rememberGenericAreaName(e.target.value);
      }
      handleLocationSelectChange(e);
      setTimeout(() => {
        harvestRegLuogoOptionsFromDom();
        filterTruffleForecastSelect();
      }, 60);
    }, true);

    document.addEventListener('click', () => {
      setTimeout(() => {
        harvestRegLuogoOptionsFromDom();
        filterTruffleForecastSelect();
      }, 120);
    }, true);

    const observer = new MutationObserver(() => {
      if (!isUpdatingSelect) {
        harvestRegLuogoOptionsFromDom();
        filterTruffleForecastSelect();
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
