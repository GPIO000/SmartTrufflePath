/**
 * SmartTrufflePath - Filtro Punti Tartufaie + Aree Generiche in Previsione Uscita Tartufi
 * Versione anti-blocco:
 * 1. Zero MutationObserver globale ricorsivo (nessun loop su WebView).
 * 2. In cima all'elenco mostra dinamicamente tutte le aree generiche salvate dall'utente
 *    in qualsiasi regione d'Italia (luoghi_raccolta_custom, storico_raccolta_giornaliera, ricevute_tartufi).
 * 3. Subito sotto elenca tutte le postazioni tartufaie mappate con icona/specie riconoscibile,
 *    conservando anche più punti nello stesso comune.
 */
(function () {
  'use strict';

  const REGISTERED_GENERIC_CACHE_KEY = 'smarttruffle_generic_areas_cache';
  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';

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
    BA: { name: 'bari', region: 'Puglia', lat: 41.12, lng: 16.86 },
    BG: { name: 'bergamo', region: 'Lombardia', lat: 45.69, lng: 9.67 },
    BI: { name: 'biella', region: 'Piemonte', lat: 45.56, lng: 8.05 },
    BL: { name: 'belluno', region: 'Veneto', lat: 46.14, lng: 12.21 },
    BN: { name: 'benevento', region: 'Campania', lat: 41.12, lng: 14.78 },
    BO: { name: 'bologna', region: 'Emilia-Romagna', lat: 44.49, lng: 11.34 },
    BR: { name: 'brindisi', region: 'Puglia', lat: 40.63, lng: 17.94 },
    BS: { name: 'brescia', region: 'Lombardia', lat: 45.54, lng: 10.21 },
    BT: { name: 'barletta', region: 'Puglia', lat: 41.32, lng: 16.28 },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige', lat: 46.49, lng: 11.35 },
    CA: { name: 'cagliari', region: 'Sardegna', lat: 39.22, lng: 9.12 },
    CB: { name: 'campobasso', region: 'Molise', lat: 41.56, lng: 14.66 },
    CE: { name: 'caserta', region: 'Campania', lat: 41.07, lng: 14.33 },
    CH: { name: 'chieti', region: 'Abruzzo', lat: 42.35, lng: 14.16 },
    CL: { name: 'caltanissetta', region: 'Sicilia', lat: 37.49, lng: 14.06 },
    CN: { name: 'cuneo', region: 'Piemonte', lat: 44.38, lng: 7.54 },
    CO: { name: 'como', region: 'Lombardia', lat: 45.80, lng: 9.08 },
    CR: { name: 'cremona', region: 'Lombardia', lat: 45.13, lng: 10.02 },
    CS: { name: 'cosenza', region: 'Calabria', lat: 39.29, lng: 16.25 },
    CT: { name: 'catania', region: 'Sicilia', lat: 37.50, lng: 15.08 },
    CZ: { name: 'catanzaro', region: 'Calabria', lat: 38.90, lng: 16.58 },
    EN: { name: 'enna', region: 'Sicilia', lat: 37.56, lng: 14.27 },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna', lat: 44.22, lng: 12.04 },
    FE: { name: 'ferrara', region: 'Emilia-Romagna', lat: 44.83, lng: 11.61 },
    FG: { name: 'foggia', region: 'Puglia', lat: 41.46, lng: 15.54 },
    FI: { name: 'firenze', region: 'Toscana', lat: 43.76, lng: 11.25 },
    FM: { name: 'fermo', region: 'Marche', lat: 43.16, lng: 13.71 },
    FR: { name: 'frosinone', region: 'Lazio', lat: 41.64, lng: 13.34 },
    GE: { name: 'genova', region: 'Liguria', lat: 44.40, lng: 8.94 },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia', lat: 45.94, lng: 13.62 },
    GR: { name: 'grosseto', region: 'Toscana', lat: 42.76, lng: 11.11 },
    IM: { name: 'imperia', region: 'Liguria', lat: 43.88, lng: 8.02 },
    IS: { name: 'isernia', region: 'Molise', lat: 41.59, lng: 14.23 },
    KR: { name: 'crotone', region: 'Calabria', lat: 39.08, lng: 17.12 },
    LC: { name: 'lecco', region: 'Lombardia', lat: 45.85, lng: 9.39 },
    LE: { name: 'lecce', region: 'Puglia', lat: 40.35, lng: 18.17 },
    LI: { name: 'livorno', region: 'Toscana', lat: 43.54, lng: 10.31 },
    LO: { name: 'lodi', region: 'Lombardia', lat: 45.31, lng: 9.50 },
    LT: { name: 'latina', region: 'Lazio', lat: 41.46, lng: 12.90 },
    LU: { name: 'lucca', region: 'Toscana', lat: 43.84, lng: 10.50 },
    MB: { name: 'monza', region: 'Lombardia', lat: 45.58, lng: 9.27 },
    MC: { name: 'macerata', region: 'Marche', lat: 43.29, lng: 13.45 },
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
    PE: { name: 'pescara', region: 'Abruzzo', lat: 42.46, lng: 14.21 },
    PG: { name: 'perugia', region: 'Umbria', lat: 43.11, lng: 12.38 },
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
    RI: { name: 'rieti', region: 'Lazio', lat: 42.40, lng: 12.85 },
    RM: { name: 'roma', region: 'Lazio', lat: 41.90, lng: 12.49 },
    RN: { name: 'rimini', region: 'Emilia-Romagna', lat: 44.06, lng: 12.56 },
    RO: { name: 'rovigo', region: 'Veneto', lat: 45.07, lng: 11.79 },
    SA: { name: 'salerno', region: 'Campania', lat: 40.68, lng: 14.76 },
    SI: { name: 'siena', region: 'Toscana', lat: 43.31, lng: 11.33 },
    SO: { name: 'sondrio', region: 'Lombardia', lat: 46.16, lng: 9.87 },
    SP: { name: 'la spezia', region: 'Liguria', lat: 44.10, lng: 9.82 },
    SR: { name: 'siracusa', region: 'Sicilia', lat: 37.07, lng: 15.28 },
    SS: { name: 'sassari', region: 'Sardegna', lat: 40.72, lng: 8.55 },
    SU: { name: 'sud sardegna', region: 'Sardegna', lat: 39.16, lng: 8.52 },
    SV: { name: 'savona', region: 'Liguria', lat: 44.30, lng: 8.47 },
    TA: { name: 'taranto', region: 'Puglia', lat: 40.46, lng: 17.24 },
    TE: { name: 'teramo', region: 'Abruzzo', lat: 42.65, lng: 13.70 },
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
    VI: { name: 'vicenza', region: 'Veneto', lat: 45.54, lng: 11.53 },
    VR: { name: 'verona', region: 'Veneto', lat: 45.43, lng: 10.99 },
    VT: { name: 'viterbo', region: 'Lazio', lat: 42.42, lng: 12.10 },
    VV: { name: 'vibo valentia', region: 'Calabria', lat: 38.67, lng: 16.10 }
  };

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  const TRUFFLE_SPECIES = [
    { id: 0, tokens: ['[Tartufo Bianco Pregiato]', '[Tartufo Bianco]', 'BP'], label: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, tokens: ['[Tartufo Nero Pregiato]', '[Tartufo Nero]', 'NP'], label: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, tokens: ['[Tartufo Nero Liscio]', 'NL'], label: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, tokens: ['[Tartufo Nero Brumale]', 'BR'], label: 'Brumale', keywords: ['brumale', 'invernale'] },
    { id: 4, tokens: ['[Tartufo Brumale Moscato]', 'MO'], label: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, tokens: ['[Tartufo Scorzone]', 'SE'], label: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, tokens: ['[Tartufo Uncinato]', 'UN'], label: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, tokens: ['[Tartufo Bianchetto]', 'BM'], label: 'Bianchetto', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, tokens: ['[Tartufo Nero Ordinario]', 'NM'], label: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  let isBuildingSelect = false;
  let scheduledTimer = null;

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
    let out = String(str || '').trim();
    while (out.length > 0 && !/[A-Za-zÀ-ÖØ-öø-ÿ0-9[]/.test(out[0])) {
      out = out.slice(1).trim();
    }
    return out;
  }

  function stripSpeciesTokenFromLabel(text) {
    return cleanLeadingSymbols(
      String(text || '')
        .replace(/\[Tartufo[^\]]*\]/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
    );
  }

  function extractPurePlaceName(text) {
    return stripSpeciesTokenFromLabel(text)
      .split('—')[0]
      .split(' - ')[0]
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
  }

  function getAreaCanonicalKey(text) {
    return normalizeText(extractPurePlaceName(text));
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const parenMatches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (parenMatches && parenMatches.length > 0) {
      for (const m of parenMatches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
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
      if (norm.includes(info.name)) {
        return code;
      }
    }

    return null;
  }

  function detectSpecies(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of TRUFFLE_SPECIES) {
      if (sp.tokens.some((tok) => raw === tok || raw.includes(tok))) {
        return sp;
      }
    }

    const norm = normalizeText(raw);
    if (!norm) return null;

    for (const sp of TRUFFLE_SPECIES) {
      if (sp.keywords.some((kw) => norm.includes(kw))) {
        return sp;
      }
    }
    return null;
  }

  function getRecognizableTruffleSpecies(poi) {
    if (!poi) return null;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const fromMarker = detectSpecies(poi.marker || '');
    if (fromMarker) return fromMarker;

    return detectSpecies(poi.note || '');
  }

  function getPoiAltitude(poi, originalIndex) {
    if (Number.isFinite(Number(poi?.altitude))) return Math.round(Number(poi.altitude));
    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (Number.isFinite(Number(customMap[`poi_${originalIndex}`]))) {
      return Math.round(Number(customMap[`poi_${originalIndex}`]));
    }
    return null;
  }

  function captureRegLuogoOptionsToCache() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect || regSelect.options.length <= 2) return;

    const existing = readJSON(REGISTERED_GENERIC_CACHE_KEY, []);
    const map = new Map();
    if (Array.isArray(existing)) {
      existing.forEach((item) => {
        const clean = String(item || '').trim();
        if (clean) map.set(getAreaCanonicalKey(clean), clean);
      });
    }

    let changed = false;
    Array.from(regSelect.options).forEach((opt) => {
      const val = String(opt.value || '').trim();
      const txt = cleanLeadingSymbols(opt.textContent || val);
      if (!val || val === '__altro__' || val.startsWith('--') || txt.toLowerCase().includes('seleziona luogo') || txt.toLowerCase().includes('altro (')) {
        return;
      }
      const key = getAreaCanonicalKey(txt);
      if (key && !map.has(key)) {
        map.set(key, txt);
        changed = true;
      }
    });

    if (changed) {
      writeJSON(REGISTERED_GENERIC_CACHE_KEY, Array.from(map.values()));
    }
  }

  function isLikelyPointName(rawName, poiKeysSet) {
    const key = getAreaCanonicalKey(rawName);
    if (!key) return true;
    if (poiKeysSet.has(key)) return true;
    const rawLower = String(rawName || '').toLowerCase();
    if (rawLower.includes('provincia di ') || rawLower.includes('posizione attuale gps')) return true;
    return false;
  }

  function collectGenericAreas(pois) {
    const poiKeysSet = new Set();
    pois.forEach((p) => {
      const k = getAreaCanonicalKey(p?.note || '');
      if (k) poiKeysSet.add(k);
    });

    const cachedGeneric = readJSON(REGISTERED_GENERIC_CACHE_KEY, []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const receiptsHistory = readJSON('ricevute_tartufi', []);
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});

    const areasByKey = new Map();

    const registerCandidate = (rawLuogo, extra) => {
      const cleanName = cleanLeadingSymbols(rawLuogo);
      if (!cleanName || cleanName === '__altro__' || cleanName.startsWith('--')) return;
      if (isLikelyPointName(cleanName, poiKeysSet)) return;

      const canonKey = getAreaCanonicalKey(cleanName);
      if (!canonKey) return;

      const provCode = extractProvinceCode(cleanName);
      const prev = areasByKey.get(canonKey);

      const bestName = (!prev)
        ? cleanName
        : (provCode && !extractProvinceCode(prev.luogo) ? cleanName : prev.luogo);

      const resolvedProv = provCode || prev?.provCode || null;
      const altCandidate = Number.isFinite(Number(extra?.altitude))
        ? Math.round(Number(extra.altitude))
        : (Number.isFinite(Number(luoghiAltMap[cleanName]))
            ? Math.round(Number(luoghiAltMap[cleanName]))
            : (Number.isFinite(Number(luoghiAltMap[extractPurePlaceName(cleanName)]))
                ? Math.round(Number(luoghiAltMap[extractPurePlaceName(cleanName)]))
                : (Number.isFinite(Number(customAltMap[`reg_area_${canonKey}`]))
                    ? Math.round(Number(customAltMap[`reg_area_${canonKey}`]))
                    : null)));

      areasByKey.set(canonKey, {
        canonKey,
        luogo: bestName,
        provCode: resolvedProv,
        altitude: altCandidate !== null ? altCandidate : (prev?.altitude ?? null),
        lastSpecies: extra?.speciesObj || prev?.lastSpecies || null,
        totalGrams: (prev?.totalGrams || 0) + (extra?.grams || 0)
      });
    };

    if (Array.isArray(cachedGeneric)) {
      cachedGeneric.forEach((l) => registerCandidate(l, {}));
    }

    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((item) => {
        const name = typeof item === 'string' ? item : (item?.luogo || item?.nome || item?.label || '');
        registerCandidate(name, {});
      });
    }

    Object.entries(luoghiAltMap || {}).forEach(([k, v]) => {
      if (extractProvinceCode(k)) {
        registerCandidate(k, { altitude: Number(v) });
      }
    });

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h || !h.luogo) return;
        let alt = Number.isFinite(Number(h.altitude)) ? Number(h.altitude) : null;
        if (alt === null) {
          const m = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
          if (m) alt = Number(m[1]);
        }
        registerCandidate(h.luogo, {
          altitude: alt,
          speciesObj: detectSpecies(h.specie || ''),
          grams: parseFloat(h.peso) || 0
        });
      });
    }

    if (Array.isArray(receiptsHistory)) {
      receiptsHistory.forEach((r) => {
        const loc = r?.luogo || r?.zona || r?.provenienza || '';
        if (loc) registerCandidate(loc, {});
      });
    }

    return Array.from(areasByKey.values()).sort((a, b) => a.luogo.localeCompare(b.luogo, 'it'));
  }

  async function resolveAreaCoordinates(areaObj) {
    const cacheKey = `st_generic_area_geo_${areaObj.canonKey}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const pureQuery = extractPurePlaceName(areaObj.luogo);
    const provInfo = areaObj.provCode ? PROVINCE_ITALIA[areaObj.provCode] : null;
    const queryStr = provInfo ? `${pureQuery}, ${provInfo.name}, Italia` : `${pureQuery}, Italia`;

    if (navigator.onLine) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(queryStr)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0] && Number.isFinite(Number(arr[0].lat))) {
            const res = { lat: Number(arr[0].lat), lng: Number(arr[0].lon) };
            writeJSON(cacheKey, res);
            return res;
          }
        }
      } catch {
        // fallback below
      }
    }

    if (provInfo) {
      return { lat: provInfo.lat, lng: provInfo.lng };
    }
    return null;
  }

  function applyGenericAreaSelection(areaObj, selectEl) {
    const altInput = document.getElementById('st-forecast-altitude-input');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    const hintEl = document.getElementById('truffle-forecast-area-hint');

    if (Number.isFinite(areaObj.altitude)) {
      const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customMap[selectEl.value] = areaObj.altitude;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);

      if (altInput) {
        altInput.value = String(areaObj.altitude);
        altInput.dataset.boundLoc = selectEl.value;
      }
      if (areaSelect) {
        const prof = areaObj.altitude < 200 ? 'umido' : areaObj.altitude < 500 ? 'equilibrato' : areaObj.altitude < 900 ? 'fresco' : 'ventilato';
        if (areaSelect.value !== prof) {
          areaSelect.value = prof;
        }
      }
      if (hintEl) {
        const profLabel = areaSelect?.selectedOptions[0]?.textContent || '';
        hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${areaObj.altitude} m s.l.m.</strong> → profilo: <strong>${profLabel}</strong>`;
        hintEl.style.display = 'block';
      }
    }

    if (areaObj.lastSpecies && speciesSelect) {
      const targetIdx = Array.from(speciesSelect.options).findIndex((opt) => {
        const sp = detectSpecies(opt.textContent || '');
        return sp && sp.id === areaObj.lastSpecies.id;
      });
      if (targetIdx >= 0 && speciesSelect.selectedIndex !== targetIdx) {
        speciesSelect.selectedIndex = targetIdx;
      }
    }
  }

  function filterAndEnhanceLocationSelect() {
    if (isBuildingSelect) return;

    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readJSON('poi_list', []);
    const genericAreas = collectGenericAreas(pois);

    const truffleItems = [];
    pois.forEach((poi, originalIndex) => {
      const speciesObj = getRecognizableTruffleSpecies(poi);
      if (!speciesObj) return;
      const baseName = stripSpeciesTokenFromLabel(poi.note || 'Tartufaia');
      const alt = getPoiAltitude(poi, originalIndex);
      truffleItems.push({
        poi,
        originalIndex,
        speciesObj,
        baseName,
        normKey: normalizeText(baseName),
        alt
      });
    });

    const signature = `${truffleItems.map((t) => `${t.originalIndex}:${t.baseName}:${t.alt ?? ''}`).join('|')}__GEN:${genericAreas.map((g) => `${g.luogo}:${g.altitude ?? ''}`).join('|')}`;
    if (locationSelect.dataset.filteredSig === signature) return;

    isBuildingSelect = true;
    try {
      const previousValue = locationSelect.value || 'current_gps';
      const gpsOpt = Array.from(locationSelect.options).find((opt) => opt.value === 'current_gps');

      const nameCounts = {};
      truffleItems.forEach((item) => {
        nameCounts[item.normKey] = (nameCounts[item.normKey] || 0) + 1;
      });
      const nameSeen = {};

      locationSelect.innerHTML = '';

      if (gpsOpt) {
        locationSelect.appendChild(gpsOpt);
      } else {
        const defaultGps = document.createElement('option');
        defaultGps.value = 'current_gps';
        defaultGps.textContent = '📍 Posizione attuale GPS';
        locationSelect.appendChild(defaultGps);
      }

      if (genericAreas.length > 0) {
        const genericGroup = document.createElement('optgroup');
        genericGroup.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `reg_area_${area.canonKey}`;
          const spPart = area.lastSpecies ? ` · ${area.lastSpecies.label}` : '';
          const altPart = Number.isFinite(area.altitude) ? ` · ${area.altitude}m` : '';
          const gramsPart = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
          opt.textContent = `🗺️ ${area.luogo}${spPart}${altPart}${gramsPart}`;
          opt.dataset.genericAreaJson = JSON.stringify(area);
          genericGroup.appendChild(opt);
        });

        locationSelect.appendChild(genericGroup);
      }

      if (truffleItems.length > 0) {
        const poiGroup = document.createElement('optgroup');
        poiGroup.label = '📍 Postazioni Tartufaie Mappate';

        truffleItems.forEach((item) => {
          const opt = document.createElement('option');
          opt.value = `poi_${item.originalIndex}`;
          const isDuplicateName = nameCounts[item.normKey] > 1;
          let indexSuffix = '';
          let coordsSuffix = '';
          if (isDuplicateName) {
            nameSeen[item.normKey] = (nameSeen[item.normKey] || 0) + 1;
            indexSuffix = ` #${nameSeen[item.normKey]}`;
            coordsSuffix = ` (${Number(item.poi.lat).toFixed(3)}, ${Number(item.poi.lng).toFixed(3)})`;
          }
          const altSuffix = Number.isFinite(item.alt) ? ` · ${item.alt}m` : '';
          opt.textContent = `${item.baseName}${indexSuffix} · ${item.speciesObj.label}${altSuffix}${coordsSuffix}`;
          poiGroup.appendChild(opt);
        });

        locationSelect.appendChild(poiGroup);
      }

      const validValues = new Set(Array.from(locationSelect.options).map((o) => o.value));
      locationSelect.value = validValues.has(previousValue) ? previousValue : 'current_gps';
      locationSelect.dataset.filteredSig = signature;
    } finally {
      isBuildingSelect = false;
    }
  }

  function handleLocationSelectionChange(e) {
    const target = e.target;
    if (!target || target.id !== 'truffle-forecast-location') return;

    const selectedOpt = target.selectedOptions[0];
    if (selectedOpt && selectedOpt.dataset.genericAreaJson) {
      try {
        const areaObj = JSON.parse(selectedOpt.dataset.genericAreaJson);
        applyGenericAreaSelection(areaObj, target);
        resolveAreaCoordinates(areaObj).then((coords) => {
          if (!coords || target.value !== selectedOpt.value) return;
          selectedOpt.dataset.lat = String(coords.lat);
          selectedOpt.dataset.lng = String(coords.lng);
        });
      } catch {
        // ignore
      }
    }
  }

  function scheduleRun(delay = 80) {
    if (scheduledTimer) clearTimeout(scheduledTimer);
    scheduledTimer = setTimeout(() => {
      scheduledTimer = null;
      captureRegLuogoOptionsToCache();
      filterAndEnhanceLocationSelect();
    }, delay);
  }

  function init() {
    scheduleRun(50);

    document.addEventListener('change', (e) => {
      handleLocationSelectionChange(e);
      scheduleRun(80);
    }, true);

    document.addEventListener('click', (e) => {
      const actionEl = e.target?.closest('[data-action]');
      if (actionEl) {
        scheduleRun(120);
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
