/**
 * SmartTrufflePath - Filtro Tartufaie e Aree Generiche in Previsione Uscita Tartufi (v5 - Pulito e Dedup):
 * 1. In cima alla tendina (subito dopo la Posizione attuale GPS) mostra esclusivamente le macro-aree
 *    generiche del Registro Ritrovamenti (es. Appennino Sannita (IS), Massiccio del Matese (CE), ecc.),
 *    senza duplicati (es. Massiccio del Matese vs Massiccio del Matese (CE)) e senza mai mescolare
 *    i nomi dei singoli punti GPS (Forlì del Sannio, Pizzone, ecc.).
 * 2. Risolve coordinate, quota e profilo climatico per ciascuna area generica.
 * 3. Subito sotto, nella sezione "Postazioni Tartufaie Mappate", elenca tutti i punti GPS salvati
 *    che hanno un'icona/specie di tartufo riconoscibile (ammettendo più punti nello stesso comune).
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const REG_LUOGHI_CACHE_KEY = 'smarttruffle_reg_luoghi_options_cache';

  const PROVINCE_ITALIA = {
    AG: { name: 'agrigento', region: 'Sicilia', lat: 37.31, lng: 13.58 },
    AL: { name: 'alessandria', region: 'Piemonte', lat: 44.91, lng: 8.61 },
    AN: { name: 'ancona', region: 'Marche', lat: 43.62, lng: 13.51 },
    AO: { name: 'aosta', region: "Valle d'Aosta", lat: 45.74, lng: 7.32 },
    AP: { name: 'ascoli piceno', region: 'Marche', lat: 42.85, lng: 13.58 },
    AQ: { name: 'aquila', region: 'Abruzzo', lat: 42.35, lng: 13.40 },
    AR: { name: 'arezzo', region: 'Toscana', lat: 43.46, lng: 11.88 },
    AT: { name: 'asti', region: 'Piemonte', lat: 44.90, lng: 8.21 },
    AV: { name: 'avellino', region: 'Campania', lat: 40.91, lng: 14.79 },
    BA: { name: 'bari', region: 'Puglia', lat: 41.12, lng: 16.87 },
    BG: { name: 'bergamo', region: 'Lombardia', lat: 45.70, lng: 9.67 },
    BI: { name: 'biella', region: 'Piemonte', lat: 45.56, lng: 8.05 },
    BL: { name: 'belluno', region: 'Veneto', lat: 46.14, lng: 12.21 },
    BN: { name: 'benevento', region: 'Campania', lat: 41.13, lng: 14.78 },
    BO: { name: 'bologna', region: 'Emilia-Romagna', lat: 44.49, lng: 11.34 },
    BR: { name: 'brindisi', region: 'Puglia', lat: 40.64, lng: 17.94 },
    BS: { name: 'brescia', region: 'Lombardia', lat: 45.54, lng: 10.22 },
    BT: { name: 'barletta', region: 'Puglia', lat: 41.32, lng: 16.28 },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige', lat: 46.50, lng: 11.35 },
    CA: { name: 'cagliari', region: 'Sardegna', lat: 39.22, lng: 9.12 },
    CB: { name: 'campobasso', region: 'Molise', lat: 41.56, lng: 14.66 },
    CE: { name: 'caserta', region: 'Campania', lat: 41.07, lng: 14.33 },
    CH: { name: 'chieti', region: 'Abruzzo', lat: 42.35, lng: 14.17 },
    CL: { name: 'caltanissetta', region: 'Sicilia', lat: 37.49, lng: 14.06 },
    CN: { name: 'cuneo', region: 'Piemonte', lat: 44.39, lng: 7.55 },
    CO: { name: 'como', region: 'Lombardia', lat: 45.81, lng: 9.08 },
    CR: { name: 'cremona', region: 'Lombardia', lat: 45.13, lng: 10.02 },
    CS: { name: 'cosenza', region: 'Calabria', lat: 39.30, lng: 16.25 },
    CT: { name: 'catania', region: 'Sicilia', lat: 37.50, lng: 15.09 },
    CZ: { name: 'catanzaro', region: 'Calabria', lat: 38.91, lng: 16.59 },
    EN: { name: 'enna', region: 'Sicilia', lat: 37.57, lng: 14.28 },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna', lat: 44.22, lng: 12.04 },
    FE: { name: 'ferrara', region: 'Emilia-Romagna', lat: 44.84, lng: 11.62 },
    FG: { name: 'foggia', region: 'Puglia', lat: 41.46, lng: 15.55 },
    FI: { name: 'firenze', region: 'Toscana', lat: 43.77, lng: 11.25 },
    FM: { name: 'fermo', region: 'Marche', lat: 43.16, lng: 13.72 },
    FR: { name: 'frosinone', region: 'Lazio', lat: 41.64, lng: 13.35 },
    GE: { name: 'genova', region: 'Liguria', lat: 44.41, lng: 8.93 },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia', lat: 45.94, lng: 13.62 },
    GR: { name: 'grosseto', region: 'Toscana', lat: 42.76, lng: 11.11 },
    IM: { name: 'imperia', region: 'Liguria', lat: 43.89, lng: 8.03 },
    IS: { name: 'isernia', region: 'Molise', lat: 41.60, lng: 14.23 },
    KR: { name: 'crotone', region: 'Calabria', lat: 39.08, lng: 17.12 },
    LC: { name: 'lecco', region: 'Lombardia', lat: 45.85, lng: 9.39 },
    LE: { name: 'lecce', region: 'Puglia', lat: 40.35, lng: 18.17 },
    LI: { name: 'livorno', region: 'Toscana', lat: 43.55, lng: 10.31 },
    LO: { name: 'lodi', region: 'Lombardia', lat: 45.31, lng: 9.50 },
    LT: { name: 'latina', region: 'Lazio', lat: 41.47, lng: 12.90 },
    LU: { name: 'lucca', region: 'Toscana', lat: 43.84, lng: 10.50 },
    MB: { name: 'monza', region: 'Lombardia', lat: 45.58, lng: 9.27 },
    MC: { name: 'macerata', region: 'Marche', lat: 43.30, lng: 13.45 },
    ME: { name: 'messina', region: 'Sicilia', lat: 38.19, lng: 15.55 },
    MI: { name: 'milano', region: 'Lombardia', lat: 45.46, lng: 9.19 },
    MN: { name: 'mantova', region: 'Lombardia', lat: 45.16, lng: 10.79 },
    MO: { name: 'modena', region: 'Emilia-Romagna', lat: 44.65, lng: 10.92 },
    MS: { name: 'massa carrara', region: 'Toscana', lat: 44.04, lng: 10.14 },
    MT: { name: 'matera', region: 'Basilicata', lat: 40.67, lng: 16.60 },
    NA: { name: 'napoli', region: 'Campania', lat: 40.85, lng: 14.27 },
    NO: { name: 'novara', region: 'Piemonte', lat: 45.45, lng: 8.62 },
    NU: { name: 'nuoro', region: 'Sardegna', lat: 40.32, lng: 9.33 },
    OR: { name: 'oristano', region: 'Sardegna', lat: 39.90, lng: 8.59 },
    PA: { name: 'palermo', region: 'Sicilia', lat: 38.12, lng: 13.36 },
    PC: { name: 'piacenza', region: 'Emilia-Romagna', lat: 45.05, lng: 9.70 },
    PD: { name: 'padova', region: 'Veneto', lat: 45.41, lng: 11.88 },
    PE: { name: 'pescara', region: 'Abruzzo', lat: 42.46, lng: 14.21 },
    PG: { name: 'perugia', region: 'Umbria', lat: 43.11, lng: 12.39 },
    PI: { name: 'pisa', region: 'Toscana', lat: 43.72, lng: 10.40 },
    PN: { name: 'pordenone', region: 'Friuli-Venezia Giulia', lat: 45.96, lng: 12.66 },
    PO: { name: 'prato', region: 'Toscana', lat: 43.88, lng: 11.10 },
    PR: { name: 'parma', region: 'Emilia-Romagna', lat: 44.80, lng: 10.33 },
    PT: { name: 'pistoia', region: 'Toscana', lat: 43.93, lng: 10.92 },
    PU: { name: 'pesaro urbino', region: 'Marche', lat: 43.91, lng: 12.91 },
    PV: { name: 'pavia', region: 'Lombardia', lat: 45.19, lng: 9.16 },
    PZ: { name: 'potenza', region: 'Basilicata', lat: 40.64, lng: 15.80 },
    RA: { name: 'ravenna', region: 'Emilia-Romagna', lat: 44.42, lng: 12.20 },
    RC: { name: 'reggio calabria', region: 'Calabria', lat: 38.11, lng: 15.65 },
    RE: { name: 'reggio emilia', region: 'Emilia-Romagna', lat: 44.70, lng: 10.63 },
    RG: { name: 'ragusa', region: 'Sicilia', lat: 36.93, lng: 14.73 },
    RI: { name: 'rieti', region: 'Lazio', lat: 42.40, lng: 12.86 },
    RM: { name: 'roma', region: 'Lazio', lat: 41.90, lng: 12.50 },
    RN: { name: 'rimini', region: 'Emilia-Romagna', lat: 44.06, lng: 12.57 },
    RO: { name: 'rovigo', region: 'Veneto', lat: 45.07, lng: 11.79 },
    SA: { name: 'salerno', region: 'Campania', lat: 40.68, lng: 14.76 },
    SI: { name: 'siena', region: 'Toscana', lat: 43.32, lng: 11.33 },
    SO: { name: 'sondrio', region: 'Lombardia', lat: 46.17, lng: 9.87 },
    SP: { name: 'la spezia', region: 'Liguria', lat: 44.10, lng: 9.82 },
    SR: { name: 'siracusa', region: 'Sicilia', lat: 37.07, lng: 15.29 },
    SS: { name: 'sassari', region: 'Sardegna', lat: 40.73, lng: 8.56 },
    SU: { name: 'sud sardegna', region: 'Sardegna', lat: 39.16, lng: 8.52 },
    SV: { name: 'savona', region: 'Liguria', lat: 44.31, lng: 8.48 },
    TA: { name: 'taranto', region: 'Puglia', lat: 40.47, lng: 17.24 },
    TE: { name: 'teramo', region: 'Abruzzo', lat: 42.66, lng: 13.70 },
    TN: { name: 'trento', region: 'Trentino-Alto Adige', lat: 46.07, lng: 11.12 },
    TO: { name: 'torino', region: 'Piemonte', lat: 45.07, lng: 7.69 },
    TP: { name: 'trapani', region: 'Sicilia', lat: 38.02, lng: 12.51 },
    TR: { name: 'terni', region: 'Umbria', lat: 42.56, lng: 12.64 },
    TS: { name: 'trieste', region: 'Friuli-Venezia Giulia', lat: 45.65, lng: 13.78 },
    TV: { name: 'treviso', region: 'Veneto', lat: 45.67, lng: 12.24 },
    UD: { name: 'udine', region: 'Friuli-Venezia Giulia', lat: 46.07, lng: 13.23 },
    VA: { name: 'varese', region: 'Lombardia', lat: 45.82, lng: 8.82 },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte', lat: 45.93, lng: 8.55 },
    VC: { name: 'vercelli', region: 'Piemonte', lat: 45.32, lng: 8.42 },
    VE: { name: 'venezia', region: 'Veneto', lat: 45.44, lng: 12.32 },
    VI: { name: 'vicenza', region: 'Veneto', lat: 45.55, lng: 11.55 },
    VR: { name: 'verona', region: 'Veneto', lat: 45.44, lng: 10.99 },
    VT: { name: 'viterbo', region: 'Lazio', lat: 42.42, lng: 12.11 },
    VV: { name: 'vibo valentia', region: 'Calabria', lat: 38.68, lng: 16.10 }
  };

  const TRUFFLE_SPECIES_MARKERS = [
    { token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', '🥔', 'BP'], label: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', '⚫', 'NP'], label: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { token: '[Tartufo Nero Liscio]', legacy: ['🟤', 'NL'], label: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { token: '[Tartufo Nero Brumale]', legacy: ['❄️', 'BR'], label: 'Brumale', keywords: ['brumale', 'moscatuto', 'invernale'] },
    { token: '[Tartufo Brumale Moscato]', legacy: ['🪻', 'MO'], label: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { token: '[Tartufo Scorzone]', legacy: ['☀️', 'SE'], label: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { token: '[Tartufo Uncinato]', legacy: ['🍂', 'UN'], label: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { token: '[Tartufo Bianchetto]', legacy: ['⚪', 'BM'], label: 'Bianchetto', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { token: '[Tartufo Nero Ordinario]', legacy: ['🪨', 'NM'], label: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  let isUpdatingSelect = false;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) ?? fallback;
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
    const norm = normalizeText(geoPart);
    const provMatch = norm.match(/provincia di ([a-z\s]+)/);
    if (provMatch && provMatch[1]) {
      const cand = provMatch[1].trim();
      for (const [code, info] of Object.entries(PROVINCE_ITALIA)) {
        if (cand.startsWith(info.name) || info.name.startsWith(cand.split(' ')[0])) {
          return code;
        }
      }
    }
    for (const [code, info] of Object.entries(PROVINCE_ITALIA)) {
      if (norm.includes(info.name)) return code;
    }
    return null;
  }

  // Chiave canonica per deduplicare aree generiche (es. "Massiccio del Matese" === "Massiccio del Matese (CE)")
  function getAreaCanonicalKey(name) {
    return normalizeText(
      String(name || '')
        .split('—')[0]
        .split(' - ')[0]
        .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
        .replace(/\s*\([A-Za-z]{2}\)\s*/g, ' ')
        .trim()
    );
  }

  function detectTruffleSpecies(poi) {
    if (!poi) return null;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const marker = String(poi.marker || '').trim();
    const note = String(poi.note || '').trim();
    const noteNorm = normalizeText(note);

    for (const sp of TRUFFLE_SPECIES_MARKERS) {
      if (marker && (marker.includes(sp.token) || sp.legacy.some((lt) => marker === lt || marker.includes(lt)))) {
        return sp;
      }
    }

    for (const sp of TRUFFLE_SPECIES_MARKERS) {
      if (note.includes(sp.token)) return sp;
      if (sp.keywords.some((kw) => noteNorm.includes(kw))) return sp;
    }

    return null;
  }

  function detectSpeciesShortLabel(text) {
    const raw = String(text || '').trim();
    const norm = normalizeText(raw);
    if (!norm) return '';
    for (const sp of TRUFFLE_SPECIES_MARKERS) {
      if (raw.includes(sp.token) || sp.keywords.some((kw) => norm.includes(kw))) {
        return sp.label;
      }
    }
    return '';
  }

  function extractPlaceCoreName(note) {
    let clean = String(note || '').split('—')[0].split(' - ')[0].trim();
    for (const sp of TRUFFLE_SPECIES_MARKERS) {
      clean = clean.replace(sp.token, '').trim();
      sp.legacy.forEach((lt) => {
        if (lt.length > 2) clean = clean.replace(lt, '').trim();
      });
    }
    clean = clean.replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '').trim();
    return clean || String(note || '').trim();
  }

  function getSavedAltitudeForPoi(poi, originalIndex) {
    if (Number.isFinite(Number(poi?.altitude))) return Math.round(Number(poi.altitude));
    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (Number.isFinite(Number(customMap[`poi_${originalIndex}`]))) {
      return Math.round(Number(customMap[`poi_${originalIndex}`]));
    }
    return null;
  }

  function suggestProfileIdByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function captureRegistroLuoghiOptions() {
    const regLuogo = document.getElementById('reg-luogo');
    if (!regLuogo || regLuogo.tagName !== 'SELECT') return;

    const opts = Array.from(regLuogo.options)
      .map((o) => String(o.value || o.textContent || '').trim())
      .filter((v) => v && v !== '__altro__' && !v.startsWith('--'));

    if (opts.length > 0) {
      const existing = readJSON(REG_LUOGHI_CACHE_KEY, []);
      const merged = Array.from(new Set([...existing, ...opts])).sort((a, b) => a.localeCompare(b, 'it'));
      writeJSON(REG_LUOGHI_CACHE_KEY, merged);
    }
  }

  function collectGenericAreasFromApp() {
    const pois = readJSON('poi_list', []);
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const cachedRegLuoghi = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const ricevute = readJSON('ricevute_tartufi', []);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});

    // Set di tutte le chiavi canoniche dei singoli punti GPS sulla mappa (es. "forli del sannio", "pizzone", "campoli del monte taburno")
    // così nessun punto GPS individuale finisce tra le Aree Generiche
    const poiCanonicalSet = new Set();
    if (Array.isArray(pois)) {
      pois.forEach((p) => {
        if (!p || !p.note) return;
        const rawNote = String(p.note).trim();
        const kFull = getAreaCanonicalKey(rawNote);
        const kCore = getAreaCanonicalKey(extractPlaceCoreName(rawNote));
        if (kFull) poiCanonicalSet.add(kFull);
        if (kCore) poiCanonicalSet.add(kCore);
      });
    }

    // Mappa deduplicata per chiave canonica (es. "massiccio del matese")
    const areaMap = new Map();

    const addOrMergeArea = (rawName, extraData = {}) => {
      const cleanName = String(rawName || '').trim();
      if (!cleanName || cleanName === '__altro__' || cleanName.startsWith('--')) return;
      if (cleanName.toLowerCase().includes('posizione attuale gps')) return;

      const canonKey = getAreaCanonicalKey(cleanName);
      if (!canonKey || poiCanonicalSet.has(canonKey)) return;

      const existing = areaMap.get(canonKey) || {
        canonKey,
        name: cleanName,
        totalGrams: 0,
        altitude: null,
        lastSpecies: ''
      };

      // Preferisce sempre il nome completo con la sigla provincia tra parentesi (es. "Massiccio del Matese (CE)")
      if (/\([A-Za-z]{2}\)/.test(cleanName) && !/\([A-Za-z]{2}\)/.test(existing.name)) {
        existing.name = cleanName;
      }

      if (Number.isFinite(Number(extraData.grams)) && Number(extraData.grams) > 0) {
        existing.totalGrams += Number(extraData.grams);
      }

      if (Number.isFinite(Number(extraData.altitude))) {
        existing.altitude = Math.round(Number(extraData.altitude));
      } else if (!Number.isFinite(existing.altitude)) {
        const directAlt = altMap[cleanName] ?? altMap[existing.name];
        if (Number.isFinite(Number(directAlt))) {
          existing.altitude = Math.round(Number(directAlt));
        } else {
          for (const [k, v] of Object.entries(altMap)) {
            if (getAreaCanonicalKey(k) === canonKey && Number.isFinite(Number(v))) {
              existing.altitude = Math.round(Number(v));
              break;
            }
          }
        }
      }

      if (extraData.speciesLabel) {
        existing.lastSpecies = extraData.speciesLabel;
      }

      areaMap.set(canonKey, existing);
    };

    if (Array.isArray(cachedRegLuoghi)) {
      cachedRegLuoghi.forEach((l) => addOrMergeArea(l));
    }

    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((l) => addOrMergeArea(l));
    }

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const luogo = h.luogo || h.zona || h.localita || h.area || h.comune || '';
        const noteAltMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const hAlt = Number.isFinite(Number(h.altitude))
          ? Number(h.altitude)
          : (noteAltMatch ? Number(noteAltMatch[1]) : null);
        addOrMergeArea(luogo, {
          grams: parseFloat(h.peso) || 0,
          altitude: hAlt,
          speciesLabel: detectSpeciesShortLabel(h.specie || '')
        });
      });
    }

    if (Array.isArray(ricevute)) {
      ricevute.forEach((r) => {
        if (!r) return;
        const luogo = r.luogo || r.zona || r.localita || r.provenienza || '';
        addOrMergeArea(luogo);
      });
    }

    return Array.from(areaMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveGenericAreaCoordinates(areaName) {
    const cacheKey = `st_generic_area_geo_${getAreaCanonicalKey(areaName)}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const provCode = extractProvinceCode(areaName);
    const provInfo = provCode ? PROVINCE_ITALIA[provCode] : null;
    const searchName = String(areaName || '')
      .replace(/\s*\([A-Za-z]{2}\)\s*/g, ' ')
      .trim();

    if (navigator.onLine && searchName) {
      try {
        const query = provInfo
          ? `${searchName}, ${provInfo.name}, ${provInfo.region}, Italia`
          : `${searchName}, Italia`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(query)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const list = await resp.json();
          if (Array.isArray(list) && list.length > 0) {
            const lat = Number(list[0].lat);
            const lng = Number(list[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              const geo = { lat, lng, regionName: provInfo?.region || 'Campania' };
              writeJSON(cacheKey, geo);
              return geo;
            }
          }
        }
      } catch {
        // fallback below
      }
    }

    if (provInfo) {
      return { lat: provInfo.lat, lng: provInfo.lng, regionName: provInfo.region };
    }

    return null;
  }

  function applyGenericAreaSelection(areaName, areaAltitude) {
    const locationSelect = document.getElementById('truffle-forecast-location');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const hintEl = document.getElementById('truffle-forecast-area-hint');
    const altInput = document.getElementById('st-forecast-altitude-input');
    if (!locationSelect) return;

    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});
    const locKey = locationSelect.value || `reg_area_${getAreaCanonicalKey(areaName)}`;
    const resolvedAlt = Number.isFinite(Number(customMap[locKey]))
      ? Number(customMap[locKey])
      : (Number.isFinite(Number(areaAltitude)) ? Number(areaAltitude) : Number(altMap[areaName]));

    if (Number.isFinite(resolvedAlt)) {
      customMap[locKey] = Math.round(resolvedAlt);
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);

      if (altInput) {
        altInput.dataset.boundLoc = locKey;
        altInput.value = String(Math.round(resolvedAlt));
      }

      if (areaSelect) {
        const suggestedProfile = suggestProfileIdByAltitude(resolvedAlt);
        if (suggestedProfile) {
          areaSelect.value = suggestedProfile;
        }
        const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
        if (hintEl) {
          hintEl.dataset.customAltApplied = `${locKey}:${Math.round(resolvedAlt)}`;
          hintEl.innerHTML = `🗺️ Area generica: <strong>${areaName}</strong> · ⛰️ <strong>${Math.round(resolvedAlt)} m s.l.m.</strong> → profilo: <strong>${profileLabel}</strong>`;
          hintEl.style.display = 'block';
        }
      }
    } else if (hintEl) {
      hintEl.innerHTML = `🗺️ Area generica selezionata: <strong>${areaName}</strong>`;
      hintEl.style.display = 'block';
    }

    resolveGenericAreaCoordinates(areaName).then((geo) => {
      if (!geo) return;
      writeJSON('gps_last_known_position', {
        lat: geo.lat,
        lng: geo.lng,
        accuracy: 1500,
        timestamp: Date.now()
      });
      if (areaSelect) {
        areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }

  function filterForecastLocationDropdown() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect || isUpdatingSelect) return;

    const pois = readJSON('poi_list', []);
    if (!Array.isArray(pois)) return;

    const validTruffleEntries = [];
    pois.forEach((poi, originalIndex) => {
      if (!poi) return;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const species = detectTruffleSpecies(poi);
      if (!species) return;

      const coreName = extractPlaceCoreName(poi.note || `Tartufaia #${originalIndex + 1}`);
      validTruffleEntries.push({
        poi,
        originalIndex,
        species,
        coreName,
        altitude: getSavedAltitudeForPoi(poi, originalIndex)
      });
    });

    const nameCounts = {};
    validTruffleEntries.forEach((entry) => {
      const key = entry.coreName.toLowerCase();
      nameCounts[key] = (nameCounts[key] || 0) + 1;
    });

    const nameCounters = {};
    const formattedPoiOptions = validTruffleEntries.map((entry) => {
      const key = entry.coreName.toLowerCase();
      const isDuplicateName = nameCounts[key] > 1;
      nameCounters[key] = (nameCounters[key] || 0) + 1;

      const indexTag = isDuplicateName ? ` #${nameCounters[key]}` : '';
      const altTag = Number.isFinite(entry.altitude) ? ` · ${entry.altitude}m` : '';
      const coordsTag = isDuplicateName ? ` (${Number(entry.poi.lat).toFixed(3)}, ${Number(entry.poi.lng).toFixed(3)})` : '';

      return {
        value: `poi_${entry.originalIndex}`,
        label: `📍 ${entry.coreName}${indexTag} · ${entry.species.label}${altTag}${coordsTag}`
      };
    });

    const genericAreas = collectGenericAreasFromApp();

    const currentSignature = JSON.stringify({
      pois: formattedPoiOptions,
      areas: genericAreas.map((a) => `${a.name}:${a.totalGrams}:${a.altitude ?? ''}`)
    });
    if (locationSelect.dataset.filteredSignature === currentSignature) return;

    const previousValue = locationSelect.value || 'current_gps';
    const gpsOption = Array.from(locationSelect.options).find((opt) => opt.value === 'current_gps');
    const gpsLabel = gpsOption ? gpsOption.textContent : '📍 Posizione attuale GPS';

    isUpdatingSelect = true;
    try {
      locationSelect.innerHTML = '';

      const baseGpsOpt = document.createElement('option');
      baseGpsOpt.value = 'current_gps';
      baseGpsOpt.textContent = gpsLabel;
      locationSelect.appendChild(baseGpsOpt);

      if (genericAreas.length > 0) {
        const areaGroup = document.createElement('optgroup');
        areaGroup.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';
        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `reg_area_${area.canonKey}`;
          opt.dataset.areaName = area.name;
          if (Number.isFinite(area.altitude)) {
            opt.dataset.areaAltitude = String(area.altitude);
          }
          const spPart = area.lastSpecies ? ` · ${area.lastSpecies}` : '';
          const altPart = Number.isFinite(area.altitude) ? ` · ${area.altitude}m` : '';
          const gramsPart = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
          opt.textContent = `🗺️ ${area.name}${spPart}${altPart}${gramsPart}`;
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

      locationSelect.dataset.filteredSignature = currentSignature;

      const allValues = Array.from(locationSelect.options).map((o) => o.value);
      if (allValues.includes(previousValue)) {
        locationSelect.value = previousValue;
      } else {
        locationSelect.value = 'current_gps';
      }

      if (!locationSelect.dataset.genericAreaBound) {
        locationSelect.dataset.genericAreaBound = 'true';
        locationSelect.addEventListener('change', () => {
          const sel = locationSelect.selectedOptions[0];
          if (sel && sel.value.startsWith('reg_area_')) {
            const areaName = sel.dataset.areaName || '';
            const areaAlt = sel.dataset.areaAltitude ? Number(sel.dataset.areaAltitude) : null;
            applyGenericAreaSelection(areaName, areaAlt);
          }
        });
      }
    } finally {
      isUpdatingSelect = false;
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
