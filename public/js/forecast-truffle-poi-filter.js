/**
 * SmartTrufflePath - Filtro & Unificazione Tendina Previsione Uscita Tartufi (v7 - ESLint Clean)
 * 1. Scansione universale dell'archivio locale (localStorage) + sincronizzazione live di #reg-luogo,
 *    senza alcuna lista fissa, valida per qualsiasi regione/provincia d'Italia.
 * 2. Inserisce in cima alla tendina di Previsione Uscita Tartufi tutte le Aree Generiche / Luoghi Ritrovamento
 *    (escludendo i singoli comuni già presenti come POI sulla mappa).
 * 3. Subito sotto elenca tutte le Postazioni Tartufaie Mappate (con icona specifica di specie),
 *    mantenendo distinti tutti i punti GPS anche nello stesso comune.
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const CACHED_REG_LUOGHI_KEY = 'smarttruffle_cached_reg_luoghi';

  const SPECIES_CATALOG = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacyTokens: ['[Tartufo Bianco]', '🥔', 'BP'], shortName: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacyTokens: ['[Tartufo Nero]', '⚫', 'NP'], shortName: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacyTokens: ['🟤', 'NL'], shortName: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacyTokens: ['❄️', 'BR'], shortName: 'Nero Brumale', keywords: ['brumale', 'moscatuto', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacyTokens: ['🪻', 'MO'], shortName: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacyTokens: ['☀️', 'SE'], shortName: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacyTokens: ['🍂', 'UN'], shortName: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacyTokens: ['⚪', 'BM'], shortName: 'Bianchetto', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacyTokens: ['🪨', 'NM'], shortName: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  const PROVINCE_ITALIA = {
    AG: { name: 'agrigento', region: 'Sicilia', lat: 37.31, lng: 13.58 },
    AL: { name: 'alessandria', region: 'Piemonte', lat: 44.91, lng: 8.61 },
    AN: { name: 'ancona', region: 'Marche', lat: 43.61, lng: 13.51 },
    AO: { name: 'aosta', region: "Valle d'Aosta", lat: 45.73, lng: 7.32 },
    AP: { name: 'ascoli piceno', region: 'Marche', lat: 42.85, lng: 13.57 },
    AQ: { name: 'aquila', region: 'Abruzzo', lat: 42.35, lng: 13.39 },
    AR: { name: 'arezzo', region: 'Toscana', lat: 43.46, lng: 11.88 },
    AT: { name: 'asti', region: 'Piemonte', lat: 44.90, lng: 8.20 },
    AV: { name: 'avellino', region: 'Campania', lat: 40.91, lng: 14.79 },
    BA: { name: 'bari', region: 'Puglia', lat: 41.11, lng: 16.87 },
    BG: { name: 'bergamo', region: 'Lombardia', lat: 45.69, lng: 9.67 },
    BI: { name: 'biella', region: 'Piemonte', lat: 45.56, lng: 8.05 },
    BL: { name: 'belluno', region: 'Veneto', lat: 46.14, lng: 12.21 },
    BN: { name: 'benevento', region: 'Campania', lat: 41.13, lng: 14.78 },
    BO: { name: 'bologna', region: 'Emilia-Romagna', lat: 44.49, lng: 11.34 },
    BR: { name: 'brindisi', region: 'Puglia', lat: 40.63, lng: 17.94 },
    BS: { name: 'brescia', region: 'Lombardia', lat: 45.54, lng: 10.21 },
    BT: { name: 'barletta', region: 'Puglia', lat: 41.32, lng: 16.28 },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige', lat: 46.49, lng: 11.35 },
    CA: { name: 'cagliari', region: 'Sardegna', lat: 39.22, lng: 9.12 },
    CB: { name: 'campobasso', region: 'Molise', lat: 41.56, lng: 14.66 },
    CE: { name: 'caserta', region: 'Campania', lat: 41.25, lng: 14.32 },
    CH: { name: 'chieti', region: 'Abruzzo', lat: 42.35, lng: 14.16 },
    CL: { name: 'caltanissetta', region: 'Sicilia', lat: 37.49, lng: 14.06 },
    CN: { name: 'cuneo', region: 'Piemonte', lat: 44.38, lng: 7.54 },
    CO: { name: 'como', region: 'Lombardia', lat: 45.80, lng: 9.08 },
    CR: { name: 'cremona', region: 'Lombardia', lat: 45.13, lng: 10.02 },
    CS: { name: 'cosenza', region: 'Calabria', lat: 39.30, lng: 16.25 },
    CT: { name: 'catania', region: 'Sicilia', lat: 37.50, lng: 15.08 },
    CZ: { name: 'catanzaro', region: 'Calabria', lat: 38.91, lng: 16.58 },
    EN: { name: 'enna', region: 'Sicilia', lat: 37.56, lng: 14.27 },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna', lat: 44.22, lng: 12.04 },
    FE: { name: 'ferrara', region: 'Emilia-Romagna', lat: 44.83, lng: 11.61 },
    FG: { name: 'foggia', region: 'Puglia', lat: 41.46, lng: 15.54 },
    FI: { name: 'firenze', region: 'Toscana', lat: 43.76, lng: 11.25 },
    FM: { name: 'fermo', region: 'Marche', lat: 43.16, lng: 13.71 },
    FR: { name: 'frosinone', region: 'Lazio', lat: 41.64, lng: 13.35 },
    GE: { name: 'genova', region: 'Liguria', lat: 44.40, lng: 8.94 },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia', lat: 45.94, lng: 13.62 },
    GR: { name: 'grosseto', region: 'Toscana', lat: 42.76, lng: 11.11 },
    IM: { name: 'imperia', region: 'Liguria', lat: 43.88, lng: 8.03 },
    IS: { name: 'isernia', region: 'Molise', lat: 41.60, lng: 14.23 },
    KR: { name: 'crotone', region: 'Calabria', lat: 39.08, lng: 17.12 },
    LC: { name: 'lecco', region: 'Lombardia', lat: 45.85, lng: 9.39 },
    LE: { name: 'lecce', region: 'Puglia', lat: 40.35, lng: 18.17 },
    LI: { name: 'livorno', region: 'Toscana', lat: 43.54, lng: 10.31 },
    LO: { name: 'lodi', region: 'Lombardia', lat: 45.31, lng: 9.50 },
    LT: { name: 'latina', region: 'Lazio', lat: 41.46, lng: 12.90 },
    LU: { name: 'lucca', region: 'Toscana', lat: 43.84, lng: 10.50 },
    MB: { name: 'monza', region: 'Lombardia', lat: 45.58, lng: 9.27 },
    MC: { name: 'macerata', region: 'Marche', lat: 43.30, lng: 13.45 },
    ME: { name: 'messina', region: 'Sicilia', lat: 38.19, lng: 15.55 },
    MI: { name: 'milano', region: 'Lombardia', lat: 45.46, lng: 9.19 },
    MN: { name: 'mantova', region: 'Lombardia', lat: 45.15, lng: 10.79 },
    MO: { name: 'modena', region: 'Emilia-Romagna', lat: 44.64, lng: 10.92 },
    MS: { name: 'massa carrara', region: 'Toscana', lat: 44.03, lng: 10.14 },
    MT: { name: 'matera', region: 'Basilicata', lat: 40.66, lng: 16.60 },
    NA: { name: 'napoli', region: 'Campania', lat: 40.85, lng: 14.26 },
    NO: { name: 'novara', region: 'Piemonte', lat: 45.44, lng: 8.62 },
    NU: { name: 'nuoro', region: 'Sardegna', lat: 40.32, lng: 9.33 },
    OR: { name: 'oristano', region: 'Sardegna', lat: 39.90, lng: 8.59 },
    PA: { name: 'palermo', region: 'Sicilia', lat: 38.11, lng: 13.36 },
    PC: { name: 'piacenza', region: 'Emilia-Romagna', lat: 45.05, lng: 9.69 },
    PD: { name: 'padova', region: 'Veneto', lat: 45.40, lng: 11.87 },
    PE: { name: 'pescara', region: 'Abruzzo', lat: 42.36, lng: 13.98 },
    PG: { name: 'perugia', region: 'Umbria', lat: 43.11, lng: 12.39 },
    PI: { name: 'pisa', region: 'Toscana', lat: 43.72, lng: 10.40 },
    PN: { name: 'pordenone', region: 'Friuli-Venezia Giulia', lat: 45.95, lng: 12.66 },
    PO: { name: 'prato', region: 'Toscana', lat: 43.87, lng: 11.10 },
    PR: { name: 'parma', region: 'Emilia-Romagna', lat: 44.80, lng: 10.32 },
    PT: { name: 'pistoia', region: 'Toscana', lat: 43.93, lng: 10.91 },
    PU: { name: 'pesaro urbino', region: 'Marche', lat: 43.91, lng: 12.91 },
    PV: { name: 'pavia', region: 'Lombardia', lat: 45.18, lng: 9.15 },
    PZ: { name: 'potenza', region: 'Basilicata', lat: 40.64, lng: 15.80 },
    RA: { name: 'ravenna', region: 'Emilia-Romagna', lat: 44.41, lng: 12.20 },
    RC: { name: 'reggio calabria', region: 'Calabria', lat: 38.11, lng: 15.64 },
    RE: { name: 'reggio emilia', region: 'Emilia-Romagna', lat: 44.69, lng: 10.63 },
    RG: { name: 'ragusa', region: 'Sicilia', lat: 36.92, lng: 14.72 },
    RI: { name: 'rieti', region: 'Lazio', lat: 42.40, lng: 12.86 },
    RM: { name: 'roma', region: 'Lazio', lat: 41.90, lng: 12.49 },
    RN: { name: 'rimini', region: 'Emilia-Romagna', lat: 44.06, lng: 12.56 },
    RO: { name: 'rovigo', region: 'Veneto', lat: 45.07, lng: 11.79 },
    SA: { name: 'salerno', region: 'Campania', lat: 40.68, lng: 14.76 },
    SI: { name: 'siena', region: 'Toscana', lat: 43.31, lng: 11.33 },
    SO: { name: 'sondrio', region: 'Lombardia', lat: 46.17, lng: 9.87 },
    SP: { name: 'la spezia', region: 'Liguria', lat: 44.10, lng: 9.82 },
    SR: { name: 'siracusa', region: 'Sicilia', lat: 37.07, lng: 15.28 },
    SS: { name: 'sassari', region: 'Sardegna', lat: 40.72, lng: 8.55 },
    SU: { name: 'sud sardegna', region: 'Sardegna', lat: 39.25, lng: 8.95 },
    SV: { name: 'savona', region: 'Liguria', lat: 44.30, lng: 8.48 },
    TA: { name: 'taranto', region: 'Puglia', lat: 40.46, lng: 17.24 },
    TE: { name: 'teramo', region: 'Abruzzo', lat: 42.66, lng: 13.70 },
    TN: { name: 'trento', region: 'Trentino-Alto Adige', lat: 46.07, lng: 11.12 },
    TO: { name: 'torino', region: 'Piemonte', lat: 45.07, lng: 7.68 },
    TP: { name: 'trapani', region: 'Sicilia', lat: 38.01, lng: 12.51 },
    TR: { name: 'terni', region: 'Umbria', lat: 42.56, lng: 12.64 },
    TS: { name: 'trieste', region: 'Friuli-Venezia Giulia', lat: 45.64, lng: 13.77 },
    TV: { name: 'treviso', region: 'Veneto', lat: 45.66, lng: 12.24 },
    UD: { name: 'udine', region: 'Friuli-Venezia Giulia', lat: 46.07, lng: 13.23 },
    VA: { name: 'varese', region: 'Lombardia', lat: 45.82, lng: 8.82 },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte', lat: 45.93, lng: 8.55 },
    VC: { name: 'vercelli', region: 'Piemonte', lat: 45.32, lng: 8.42 },
    VE: { name: 'venezia', region: 'Veneto', lat: 45.44, lng: 12.31 },
    VI: { name: 'vicenza', region: 'Veneto', lat: 45.54, lng: 11.54 },
    VR: { name: 'verona', region: 'Veneto', lat: 45.43, lng: 10.99 },
    VT: { name: 'viterbo', region: 'Lazio', lat: 42.42, lng: 12.10 },
    VV: { name: 'vibo valentia', region: 'Calabria', lat: 38.67, lng: 16.10 }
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

  function getAreaCanonicalKey(value) {
    return String(value || '')
      .split('—')[0]
      .split(' - ')[0]
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\([A-Za-z]{2}\)/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/gi, ' ')
      .trim();
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const parenMatches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (parenMatches && parenMatches.length > 0) {
      for (const match of parenMatches) {
        const code = match.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_ITALIA[code] && !SPECIES_BADGE_CODES.has(code)) {
          return code;
        }
      }
    }
    return null;
  }

  function matchSpeciesFromString(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of SPECIES_CATALOG) {
      if (raw.includes(sp.token) || sp.legacyTokens.some((lt) => raw === lt || raw.includes(lt))) {
        return sp;
      }
    }

    const norm = normalizeText(raw);
    if (!norm) return null;
    for (const sp of SPECIES_CATALOG) {
      if (sp.keywords.some((kw) => norm.includes(kw))) {
        return sp;
      }
    }
    return null;
  }

  function getPoiTruffleSpecies(poi) {
    if (!poi) return null;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const markerRaw = String(poi.marker || '').trim();
    if (markerRaw) {
      const fromMarker = matchSpeciesFromString(markerRaw);
      if (fromMarker) return fromMarker;
    }

    const noteRaw = String(poi.note || '').trim();
    if (noteRaw) {
      const fromNote = matchSpeciesFromString(noteRaw);
      if (fromNote) return fromNote;
    }

    return null;
  }

  function cleanPoiLabel(note) {
    return String(note || '')
      .replace(/\[Tartufo[^\]]+\]/gi, '')
      .replace(/[🥔⚫🟤❄️🪻☀️🍂⚪🪨📍]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractPurePlaceName(note) {
    const cleaned = cleanPoiLabel(note);
    const firstPart = cleaned.split('—')[0].split(' - ')[0].trim();
    return firstPart
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .trim() || firstPart;
  }

  function captureRegistroLuoghiOptions() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;
    const opts = Array.from(regSelect.options || [])
      .map((o) => String(o.value || o.textContent || '').trim())
      .filter((v) => v && !v.startsWith('--') && !v.startsWith('__') && !v.toLowerCase().includes('altro'));
    if (opts.length > 0) {
      const existing = readJSON(CACHED_REG_LUOGHI_KEY, []);
      const merged = Array.from(new Set([...(Array.isArray(existing) ? existing : []), ...opts]));
      writeJSON(CACHED_REG_LUOGHI_KEY, merged);
    }
  }

  function scanStorageForGenericPlaces(poiCanonicalKeys) {
    const foundNames = new Set();

    const addCandidate = (rawVal) => {
      if (typeof rawVal !== 'string') return;
      const trimmed = rawVal.trim();
      if (!trimmed || trimmed.length < 3 || trimmed.length > 90) return;
      if (trimmed.startsWith('--') || trimmed.startsWith('__') || trimmed.toLowerCase().includes('altro')) return;
      if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return;
      if (/^lat:/i.test(trimmed)) return;

      const cKey = getAreaCanonicalKey(trimmed);
      if (!cKey || cKey.length < 3 || poiCanonicalKeys.has(cKey)) return;
      foundNames.add(trimmed);
    };

    // 1. Voci catturate da #reg-luogo e luoghi custom salvati
    const directArrayKeys = ['luoghi_raccolta_custom', CACHED_REG_LUOGHI_KEY, 'luoghi_tartufi_custom', 'elenco_luoghi_raccolta'];
    directArrayKeys.forEach((k) => {
      const arr = readJSON(k, []);
      if (Array.isArray(arr)) arr.forEach(addCandidate);
    });

    // 2. Scansione dinamica di tutti gli archivi JSON in localStorage
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (key === 'poi_list' || key === ALTITUDE_MAP_KEY || key === FORECAST_CUSTOM_ALT_KEY) continue;
        if (key.startsWith('st_poi_') || key.startsWith('st_dove_')) continue;

        const raw = localStorage.getItem(key);
        if (!raw || (raw[0] !== '[' && raw[0] !== '{')) continue;

        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch {
          continue;
        }

        if (Array.isArray(parsed)) {
          parsed.forEach((entry) => {
            if (typeof entry === 'string') {
              if (/\([A-Za-z]{2}\)/.test(entry)) addCandidate(entry);
            } else if (entry && typeof entry === 'object') {
              ['luogo', 'zona', 'localita', 'area', 'comprensorio'].forEach((prop) => {
                if (typeof entry[prop] === 'string') addCandidate(entry[prop]);
              });
            }
          });
        } else if (parsed && typeof parsed === 'object') {
          Object.values(parsed).forEach((val) => {
            if (Array.isArray(val)) {
              val.forEach((sub) => {
                if (typeof sub === 'string' && /\([A-Za-z]{2}\)/.test(sub)) addCandidate(sub);
              });
            }
          });
        }
      }
    } catch {
      // ignore storage errors
    }

    // 3. Chiavi di smarttruffle_luoghi_altitudini che hanno sigla provincia (es. "(CE)", "(IS)")
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    Object.keys(luoghiAltMap).forEach((k) => {
      if (/\([A-Za-z]{2}\)/.test(k)) {
        addCandidate(k);
      }
    });

    return Array.from(foundNames);
  }

  function collectGenericAreas(pois) {
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});

    const poiCanonicalKeys = new Set();
    (Array.isArray(pois) ? pois : []).forEach((p) => {
      const cKey = getAreaCanonicalKey(p?.note || '');
      if (cKey) poiCanonicalKeys.add(cKey);
    });

    const allCandidateStrings = scanStorageForGenericPlaces(poiCanonicalKeys);
    const areaMap = new Map();

    const upsertArea = (rawName, extra = {}) => {
      const name = String(rawName || '').trim();
      if (!name) return;
      const cKey = getAreaCanonicalKey(name);
      if (!cKey || poiCanonicalKeys.has(cKey)) return;

      const existing = areaMap.get(cKey) || {
        key: cKey,
        name,
        provCode: null,
        altitude: null,
        lastSpecies: null,
        totalGrams: 0,
        harvestCount: 0
      };

      const incomingHasProv = /\([A-Za-z]{2}\)/.test(name);
      const existingHasProv = /\([A-Za-z]{2}\)/.test(existing.name);
      if (incomingHasProv && !existingHasProv) {
        existing.name = name;
      }

      const prov = extractProvinceCode(name) || extractProvinceCode(existing.name);
      if (prov) existing.provCode = prov;

      const areaId = `area_${cKey.replace(/\s+/g, '_')}`;
      const savedAlt = Number.isFinite(Number(extra.altitude))
        ? Math.round(Number(extra.altitude))
        : Number.isFinite(Number(customAltMap[areaId]))
          ? Math.round(Number(customAltMap[areaId]))
          : Number.isFinite(Number(luoghiAltMap[name]))
            ? Math.round(Number(luoghiAltMap[name]))
            : Number.isFinite(Number(luoghiAltMap[existing.name]))
              ? Math.round(Number(luoghiAltMap[existing.name]))
              : null;

      if (Number.isFinite(savedAlt)) {
        existing.altitude = savedAlt;
      }

      if (extra.species) existing.lastSpecies = extra.species;
      if (Number.isFinite(Number(extra.grams))) {
        existing.totalGrams += Number(extra.grams);
        existing.harvestCount += 1;
      }

      areaMap.set(cKey, existing);
    };

    allCandidateStrings.forEach((locName) => upsertArea(locName));

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const luogoName = String(h.luogo || h.zona || h.localita || h.area || '').trim();
        if (!luogoName) return;
        const noteMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const hAlt = Number.isFinite(Number(h.altitude))
          ? Number(h.altitude)
          : noteMatch
            ? Number(noteMatch[1])
            : null;
        upsertArea(luogoName, {
          altitude: hAlt,
          species: matchSpeciesFromString(h.specie || ''),
          grams: parseFloat(h.peso) || 0
        });
      });
    }

    return Array.from(areaMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveAreaCoordinates(area) {
    const cacheKey = `st_area_geo_${area.key.replace(/\s+/g, '_')}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const queryClean = area.name.replace(/\([A-Za-z]{2}\)/g, '').trim();
    const provInfo = area.provCode ? PROVINCE_ITALIA[area.provCode] : null;
    const queryFull = provInfo ? `${queryClean}, ${provInfo.name}, Italia` : `${queryClean}, Italia`;

    if (navigator.onLine) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(queryFull)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0] && Number.isFinite(Number(arr[0].lat))) {
            const coords = {
              lat: Number(arr[0].lat),
              lng: Number(arr[0].lon),
              region: provInfo?.region || 'Campania'
            };
            writeJSON(cacheKey, coords);
            return coords;
          }
        }
      } catch {
        // fallback below
      }
    }

    if (provInfo) {
      return { lat: provInfo.lat, lng: provInfo.lng, region: provInfo.region };
    }

    const gpsSaved = readJSON('gps_last_known_position', null);
    if (gpsSaved && Number.isFinite(Number(gpsSaved.lat))) {
      return { lat: Number(gpsSaved.lat), lng: Number(gpsSaved.lng), region: 'Campania' };
    }

    return { lat: 41.25, lng: 14.32, region: 'Campania' };
  }

  function applyGenericAreaSelection(area, locationSelect) {
    if (!area || !locationSelect) return;

    const areaId = `area_${area.key.replace(/\s+/g, '_')}`;
    const altInput = document.getElementById('st-forecast-altitude-input');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const speciesSelect = document.getElementById('truffle-forecast-species');

    if (Number.isFinite(area.altitude) && altInput) {
      altInput.dataset.boundLoc = areaId;
      altInput.value = String(area.altitude);
    }

    if (Number.isFinite(area.altitude) && areaSelect) {
      const profile = area.altitude < 200 ? 'umido' : area.altitude < 500 ? 'equilibrato' : area.altitude < 900 ? 'fresco' : 'ventilato';
      if (areaSelect.value !== profile) {
        areaSelect.value = profile;
        localStorage.setItem(`truffle_area_manual_${areaId}`, 'true');
      }
    }

    if (area.lastSpecies && speciesSelect) {
      const targetSp = area.lastSpecies;
      const matchingOpt = Array.from(speciesSelect.options || []).find((opt) => {
        const optText = `${opt.value} ${opt.textContent}`;
        const parsed = matchSpeciesFromString(optText);
        return parsed && parsed.id === targetSp.id;
      });
      if (matchingOpt && speciesSelect.value !== matchingOpt.value) {
        speciesSelect.value = matchingOpt.value;
      }
    }

    resolveAreaCoordinates(area).then((coords) => {
      const targetOpt = Array.from(locationSelect.options || []).find((o) => o.value === areaId);
      if (targetOpt) {
        targetOpt.dataset.lat = String(coords.lat);
        targetOpt.dataset.lng = String(coords.lng);
      }
      if (areaSelect) {
        areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }

  function filterForecastLocationDropdown() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readJSON('poi_list', []);
    const genericAreas = collectGenericAreas(pois);

    const truffleItems = [];
    if (Array.isArray(pois)) {
      pois.forEach((poi, idx) => {
        const species = getPoiTruffleSpecies(poi);
        if (!species) return;
        const pureName = extractPurePlaceName(poi.note) || `Tartufaia #${idx + 1}`;
        truffleItems.push({
          idx,
          poi,
          species,
          pureName,
          normKey: normalizeText(pureName)
        });
      });
    }

    const nameTotals = {};
    truffleItems.forEach((item) => {
      nameTotals[item.normKey] = (nameTotals[item.normKey] || 0) + 1;
    });

    const nameCounters = {};
    const formattedPoiOptions = truffleItems.map((item) => {
      nameCounters[item.normKey] = (nameCounters[item.normKey] || 0) + 1;
      const isDuplicateName = nameTotals[item.normKey] > 1;
      const numSuffix = isDuplicateName ? ` #${nameCounters[item.normKey]}` : '';
      const altSuffix = Number.isFinite(Number(item.poi.altitude)) ? ` · ${Math.round(Number(item.poi.altitude))}m` : '';
      const coordsHint = isDuplicateName ? ` (${Number(item.poi.lat).toFixed(3)}, ${Number(item.poi.lng).toFixed(3)})` : '';
      return {
        value: `poi_${item.idx}`,
        label: `${item.pureName}${numSuffix} · ${item.species.shortName}${altSuffix}${coordsHint}`
      };
    });

    const formattedAreaOptions = genericAreas.map((area) => {
      const areaId = `area_${area.key.replace(/\s+/g, '_')}`;
      const spHint = area.lastSpecies ? ` · ${area.lastSpecies.shortName}` : '';
      const altHint = Number.isFinite(area.altitude) ? ` · ${area.altitude}m` : '';
      const gramsHint = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
      return {
        value: areaId,
        label: `🗺️ ${area.name}${spHint}${altHint}${gramsHint}`,
        areaData: area
      };
    });

    const signature = JSON.stringify({
      areas: formattedAreaOptions.map((a) => `${a.value}:${a.label}`),
      pois: formattedPoiOptions.map((o) => `${o.value}:${o.label}`)
    });

    if (locationSelect.dataset.filteredSignature === signature) return;

    const previousValue = locationSelect.value || 'current_gps';
    const currentGpsOpt = Array.from(locationSelect.options || []).find((o) => o.value === 'current_gps');
    const currentGpsLabel = currentGpsOpt ? currentGpsOpt.textContent : '📍 Posizione attuale GPS';

    locationSelect.innerHTML = '';

    const gpsOption = document.createElement('option');
    gpsOption.value = 'current_gps';
    gpsOption.textContent = currentGpsLabel;
    locationSelect.appendChild(gpsOption);

    if (formattedAreaOptions.length > 0) {
      const areaGroup = document.createElement('optgroup');
      areaGroup.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';
      formattedAreaOptions.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.value;
        opt.textContent = item.label;
        opt.dataset.isGenericArea = 'true';
        areaGroup.appendChild(opt);
      });
      locationSelect.appendChild(areaGroup);
    }

    if (formattedPoiOptions.length > 0) {
      const poiGroup = document.createElement('optgroup');
      poiGroup.label = '📍 Postazioni Tartufaie Mappate';
      formattedPoiOptions.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.value;
        opt.textContent = item.label;
        poiGroup.appendChild(opt);
      });
      locationSelect.appendChild(poiGroup);
    }

    locationSelect.dataset.filteredSignature = signature;

    const allValidValues = [
      'current_gps',
      ...formattedAreaOptions.map((a) => a.value),
      ...formattedPoiOptions.map((o) => o.value)
    ];

    if (allValidValues.includes(previousValue)) {
      locationSelect.value = previousValue;
    } else {
      locationSelect.value = 'current_gps';
      locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    if (locationSelect.dataset.areaListenerBound !== 'true') {
      locationSelect.dataset.areaListenerBound = 'true';
      locationSelect.addEventListener('change', () => {
        const val = locationSelect.value || '';
        if (val.startsWith('area_')) {
          const currentAreas = collectGenericAreas(readJSON('poi_list', []));
          const matched = currentAreas.find((a) => `area_${a.key.replace(/\s+/g, '_')}` === val);
          if (matched) {
            applyGenericAreaSelection(matched, locationSelect);
          }
        }
      });
    }
  }

  function init() {
    captureRegistroLuoghiOptions();
    filterForecastLocationDropdown();

    const observer = new MutationObserver(() => {
      captureRegistroLuoghiOptions();
      filterForecastLocationDropdown();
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
