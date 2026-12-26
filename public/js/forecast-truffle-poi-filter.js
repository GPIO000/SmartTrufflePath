/**
 * SmartTrufflePath - Filtro Punti & Aree Generiche per Previsione Uscita Tartufi
 * 1. Usa un ponte virtuale trasparente su `poi_list` (indice virtuale poi_999) affinche'
 *    ogni Area Generica selezionata (es. Massiccio del Matese (CE), Appennino Sannita (IS))
 *    resti selezionata stabilmente nel picker nativo Android e venga calcolata dall'app.
 * 2. Include tutte le 107 province italiane e legge dinamicamente le aree generiche da
 *    luoghi_raccolta_custom, storico_raccolta_giornaliera, ricevute_tartufi e #reg-luogo.
 * 3. Elenca in basso tutte le postazioni tartufaie mappate con icona specie riconoscibile,
 *    mantenendo anche i duplicati nello stesso comune (#1, #2).
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const REG_LUOGHI_CACHE_KEY = 'st_reg_luoghi_options_cache';
  const VIRTUAL_AREA_SESSION_KEY = 'st_virtual_forecast_area_poi';
  const VIRTUAL_POI_VALUE = 'poi_999';

  const PROVINCE_CENTROIDS = {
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
    BG: { name: 'bergamo', region: 'Lombardia', lat: 45.69, lng: 9.67 },
    BI: { name: 'biella', region: 'Piemonte', lat: 45.56, lng: 8.05 },
    BL: { name: 'belluno', region: 'Veneto', lat: 46.14, lng: 12.22 },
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
    CN: { name: 'cuneo', region: 'Piemonte', lat: 44.38, lng: 7.54 },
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
    LC: { name: 'lecco', region: 'Lombardia', lat: 45.86, lng: 9.39 },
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
    PC: { name: 'piacenza', region: 'Emilia-Romagna', lat: 45.05, lng: 9.69 },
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
    SR: { name: 'siracusa', region: 'Sicilia', lat: 37.08, lng: 15.29 },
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
    VA: { name: 'varese', region: 'Lombardia', lat: 45.82, lng: 8.83 },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte', lat: 45.93, lng: 8.55 },
    VC: { name: 'vercelli', region: 'Piemonte', lat: 45.32, lng: 8.42 },
    VE: { name: 'venezia', region: 'Veneto', lat: 45.44, lng: 12.32 },
    VI: { name: 'vicenza', region: 'Veneto', lat: 45.55, lng: 11.54 },
    VR: { name: 'verona', region: 'Veneto', lat: 45.44, lng: 10.99 },
    VT: { name: 'viterbo', region: 'Lazio', lat: 42.42, lng: 12.11 },
    VV: { name: 'vibo valentia', region: 'Calabria', lat: 38.68, lng: 16.10 }
  };

  const TRUFFLE_SPECIES_MAP = [
    {
      id: 0,
      label: 'Bianco Pregiato',
      token: '[Tartufo Bianco Pregiato]',
      selectKw: 'magnatum',
      tokens: ['[Tartufo Bianco Pregiato]', '[Tartufo Bianco]', 'BP'],
      keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco']
    },
    {
      id: 1,
      label: 'Nero Pregiato',
      token: '[Tartufo Nero Pregiato]',
      selectKw: 'melanosporum',
      tokens: ['[Tartufo Nero Pregiato]', '[Tartufo Nero]', 'NP'],
      keywords: ['melanosporum', 'nero pregiato', 'norcia']
    },
    {
      id: 2,
      label: 'Nero Liscio',
      token: '[Tartufo Nero Liscio]',
      selectKw: 'macrosporum',
      tokens: ['[Tartufo Nero Liscio]', 'NL'],
      keywords: ['macrosporum', 'nero liscio']
    },
    {
      id: 3,
      label: 'Nero Brumale',
      token: '[Tartufo Nero Brumale]',
      selectKw: 'brumale',
      tokens: ['[Tartufo Nero Brumale]', 'BR'],
      keywords: ['brumale', 'invernale']
    },
    {
      id: 4,
      label: 'Brumale Moscato',
      token: '[Tartufo Brumale Moscato]',
      selectKw: 'moschatum',
      tokens: ['[Tartufo Brumale Moscato]', 'MO'],
      keywords: ['moschatum', 'moscato']
    },
    {
      id: 5,
      label: 'Scorzone Estivo',
      token: '[Tartufo Scorzone]',
      selectKw: 'aestivum',
      tokens: ['[Tartufo Scorzone]', 'SE'],
      keywords: ['aestivum', 'scorzone estivo', 'scorzone']
    },
    {
      id: 6,
      label: 'Uncinato',
      token: '[Tartufo Uncinato]',
      selectKw: 'uncinatum',
      tokens: ['[Tartufo Uncinato]', 'UN'],
      keywords: ['uncinatum', 'uncinato']
    },
    {
      id: 7,
      label: 'Bianchetto / Marzuolo',
      token: '[Tartufo Bianchetto]',
      selectKw: 'borchii',
      tokens: ['[Tartufo Bianchetto]', 'BM'],
      keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo']
    },
    {
      id: 8,
      label: 'Nero Ordinario',
      token: '[Tartufo Nero Ordinario]',
      selectKw: 'mesentericum',
      tokens: ['[Tartufo Nero Ordinario]', 'NM'],
      keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario']
    }
  ];

  const EXTRA_EMOJIS = ['🥔', '⚫', '🟤', '❄️', '🪻', '☀️', '🍂', '⚪', '🪨'];
  const SPECIES_BADGES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  let isInternalUpdate = false;
  let isPickerOpen = false;
  let lastSelectSignature = '';
  let cachedNativePois = null;

  function installVirtualPoiStorageBridge() {
    if (window.__stVirtualPoiStorageInstalled) return;
    window.__stVirtualPoiStorageInstalled = true;

    const origGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      const raw = origGetItem.call(this, key);
      if (this === window.localStorage && key === 'poi_list') {
        try {
          const virtualRaw = window.sessionStorage.getItem(VIRTUAL_AREA_SESSION_KEY);
          if (virtualRaw) {
            const virtualPoi = JSON.parse(virtualRaw);
            const list = raw ? JSON.parse(raw) : [];
            if (Array.isArray(list) && virtualPoi && Number.isFinite(Number(virtualPoi.lat))) {
              const idx = parseInt(VIRTUAL_POI_VALUE.replace('poi_', ''), 10);
              const cloned = list.slice();
              while (cloned.length < idx) {
                cloned.push(null);
              }
              cloned[idx] = virtualPoi;
              return JSON.stringify(cloned);
            }
          }
        } catch {
          // ignore
        }
      }
      return raw;
    };
  }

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

  function getRealPois() {
    try {
      const virtualRaw = window.sessionStorage.getItem(VIRTUAL_AREA_SESSION_KEY);
      window.sessionStorage.removeItem(VIRTUAL_AREA_SESSION_KEY);
      const list = readJSON('poi_list', []);
      if (virtualRaw) {
        window.sessionStorage.setItem(VIRTUAL_AREA_SESSION_KEY, virtualRaw);
      }
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/gi, ' ')
      .trim();
  }

  function cleanLeadingSymbols(str) {
    let s = String(str || '').trim();
    while (s.length > 0) {
      const code = s.charCodeAt(0);
      const isAlphaNum = (code >= 48 && code <= 57)
        || (code >= 65 && code <= 90)
        || (code >= 97 && code <= 122)
        || (code >= 192 && code <= 255);
      if (isAlphaNum) break;
      s = s.slice(1).trim();
    }
    return s;
  }

  function detectSpeciesObj(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of TRUFFLE_SPECIES_MAP) {
      if (sp.tokens.some((tok) => raw === tok || raw.includes(tok))) {
        return sp;
      }
    }
    if (raw.includes('🥔')) return TRUFFLE_SPECIES_MAP[0];
    if (raw.includes('⚫')) return TRUFFLE_SPECIES_MAP[1];
    if (raw.includes('🟤')) return TRUFFLE_SPECIES_MAP[2];
    if (raw.includes('❄️')) return TRUFFLE_SPECIES_MAP[3];
    if (raw.includes('🪻')) return TRUFFLE_SPECIES_MAP[4];
    if (raw.includes('☀️')) return TRUFFLE_SPECIES_MAP[5];
    if (raw.includes('🍂')) return TRUFFLE_SPECIES_MAP[6];
    if (raw.includes('⚪')) return TRUFFLE_SPECIES_MAP[7];
    if (raw.includes('🪨')) return TRUFFLE_SPECIES_MAP[8];

    const norm = normalizeText(raw);
    if (!norm) return null;
    for (const sp of TRUFFLE_SPECIES_MAP) {
      if (sp.keywords.some((kw) => norm.includes(kw))) {
        return sp;
      }
    }
    return null;
  }

  function hasRecognizableTruffleSpecies(poi) {
    if (!poi) return false;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;

    const poiType = String(poi.type || '').trim().toLowerCase();
    if (poiType === 'auto' || poiType === 'sos') return false;

    const marker = String(poi.marker || '').trim();
    if (marker && detectSpeciesObj(marker)) return true;

    const note = String(poi.note || '').trim();
    return Boolean(note && detectSpeciesObj(note));
  }

  function getSpeciesLabelForPoi(poi) {
    const sp = detectSpeciesObj(poi?.marker) || detectSpeciesObj(poi?.note);
    return sp ? sp.label : '';
  }

  function stripSpeciesTokensFromNote(note) {
    let cleaned = String(note || '');
    for (const sp of TRUFFLE_SPECIES_MAP) {
      for (const tok of sp.tokens) {
        if (tok.startsWith('[')) {
          cleaned = cleaned.split(tok).join(' ');
        }
      }
    }
    for (const em of EXTRA_EMOJIS) {
      cleaned = cleaned.split(em).join(' ');
    }
    return cleaned.replace(/\s{2,}/g, ' ').trim();
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const matches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (matches && matches.length > 0) {
      for (const m of matches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_CENTROIDS[code] && !SPECIES_BADGES.has(code)) {
          return code;
        }
      }
    }
    const norm = normalizeText(geoPart);
    for (const [code, info] of Object.entries(PROVINCE_CENTROIDS)) {
      if (norm.includes(`provincia di ${info.name}`) || norm.includes(info.name)) {
        return code;
      }
    }
    return null;
  }

  function getAreaCanonicalKey(label) {
    return normalizeText(
      String(label || '')
        .split('—')[0]
        .split(' - ')[0]
        .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
        .replace(/\([A-Za-z]{2}\)/g, '')
    );
  }

  function suggestProfileByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function captureRegistroSelectOptions() {
    const regLuogoSelect = document.getElementById('reg-luogo');
    if (!regLuogoSelect) return;

    const opts = Array.from(regLuogoSelect.options)
      .map((o) => String(o.value || o.textContent || '').trim())
      .filter((v) => v && v !== '__altro__' && !v.toLowerCase().includes('seleziona'));

    if (opts.length > 0) {
      const existing = readJSON(REG_LUOGHI_CACHE_KEY, []);
      const merged = [...new Set([...existing, ...opts])];
      writeJSON(REG_LUOGHI_CACHE_KEY, merged);
    }
  }

  function collectGenericAreas(poiPureNamesSet) {
    const areasMap = new Map();
    const luoghiAltMap = readJSON('smarttruffle_luoghi_altitudini', {});
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const cachedRegLuoghi = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const ricevute = readJSON('ricevute_tartufi', []);

    const upsertArea = (rawName, extra = {}) => {
      const cleanName = cleanLeadingSymbols(rawName);
      if (!cleanName || cleanName === '__altro__') return;
      if (cleanName.toLowerCase().includes('posizione attuale')) return;

      const canonKey = getAreaCanonicalKey(cleanName);
      if (!canonKey || poiPureNamesSet.has(canonKey)) return;

      const existing = areasMap.get(canonKey) || {
        name: cleanName,
        altitude: null,
        speciesObj: null,
        totalGrams: 0,
        lastDate: ''
      };

      const incomingProv = extractProvinceCode(cleanName);
      const existingProv = extractProvinceCode(existing.name);
      if ((incomingProv && !existingProv) || (incomingProv === existingProv && cleanName.length > existing.name.length)) {
        existing.name = cleanName;
      }

      if (Number.isFinite(Number(extra.altitude))) {
        existing.altitude = Math.round(Number(extra.altitude));
      } else if (!Number.isFinite(existing.altitude) && Number.isFinite(Number(luoghiAltMap[cleanName]))) {
        existing.altitude = Math.round(Number(luoghiAltMap[cleanName]));
      } else if (!Number.isFinite(existing.altitude)) {
        for (const [k, v] of Object.entries(luoghiAltMap)) {
          if (getAreaCanonicalKey(k) === canonKey && Number.isFinite(Number(v))) {
            existing.altitude = Math.round(Number(v));
            break;
          }
        }
      }

      if (extra.speciesObj) {
        existing.speciesObj = extra.speciesObj;
      }
      if (Number.isFinite(Number(extra.grams))) {
        existing.totalGrams += Number(extra.grams);
      }
      if (extra.date && extra.date > existing.lastDate) {
        existing.lastDate = extra.date;
      }

      areasMap.set(canonKey, existing);
    };

    if (Array.isArray(cachedRegLuoghi)) {
      cachedRegLuoghi.forEach((loc) => upsertArea(loc));
    }
    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((item) => {
        const name = typeof item === 'string' ? item : (item?.nome || item?.luogo || item?.label || '');
        upsertArea(name);
      });
    }
    if (Array.isArray(ricevute)) {
      ricevute.forEach((r) => {
        const name = r?.luogo || r?.zona || r?.localita || '';
        const spObj = detectSpeciesObj(r?.specie || '');
        upsertArea(name, { speciesObj: spObj });
      });
    }
    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const name = h.luogo || h.zona || h.localita || h.area || '';
        const noteMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const alt = Number.isFinite(Number(h.altitude))
          ? Number(h.altitude)
          : (noteMatch ? Number(noteMatch[1]) : null);
        const spObj = detectSpeciesObj(h.specie || '');
        upsertArea(name, {
          altitude: alt,
          speciesObj: spObj,
          grams: parseFloat(h.peso) || 0,
          date: h.data || ''
        });
      });
    }

    return Array.from(areasMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function geocodeGenericArea(areaObj) {
    const cacheKey = `st_area_geo_${getAreaCanonicalKey(areaObj.name)}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const provCode = extractProvinceCode(areaObj.name);
    const provInfo = provCode ? PROVINCE_CENTROIDS[provCode] : null;
    const cleanQuery = areaObj.name.replace(/\([A-Za-z]{2}\)/g, '').trim();

    if (navigator.onLine && cleanQuery) {
      try {
        const q = provInfo ? `${cleanQuery}, ${provInfo.name}, Italia` : `${cleanQuery}, Italia`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const list = await resp.json();
          if (Array.isArray(list) && list[0]) {
            const lat = Number(list[0].lat);
            const lng = Number(list[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              const res = { lat, lng, region: provInfo?.region || 'Campania' };
              writeJSON(cacheKey, res);
              return res;
            }
          }
        }
      } catch {
        // fallback centroid
      }
    }

    if (provInfo) {
      return { lat: provInfo.lat, lng: provInfo.lng, region: provInfo.region };
    }

    const gpsSaved = readJSON('gps_last_known_position', null);
    if (gpsSaved && Number.isFinite(Number(gpsSaved.lat)) && Number.isFinite(Number(gpsSaved.lng))) {
      return { lat: Number(gpsSaved.lat), lng: Number(gpsSaved.lng), region: 'Campania' };
    }

    return { lat: 41.07, lng: 14.33, region: 'Campania' };
  }

  async function applyGenericAreaSelection(areaObj, locationSelect) {
    const coords = await geocodeGenericArea(areaObj);
    const virtualPoi = {
      lat: coords.lat,
      lng: coords.lng,
      note: areaObj.name,
      marker: areaObj.speciesObj ? areaObj.speciesObj.token : '📍',
      altitude: Number.isFinite(areaObj.altitude) ? areaObj.altitude : undefined
    };

    try {
      window.sessionStorage.setItem(VIRTUAL_AREA_SESSION_KEY, JSON.stringify(virtualPoi));
    } catch {
      // ignore
    }

    if (Number.isFinite(areaObj.altitude)) {
      const customMap = readJSON('smarttruffle_forecast_custom_altitudes', {});
      customMap[VIRTUAL_POI_VALUE] = areaObj.altitude;
      writeJSON('smarttruffle_forecast_custom_altitudes', customMap);

      const altInput = document.getElementById('st-forecast-altitude-input');
      if (altInput) {
        altInput.dataset.boundLoc = VIRTUAL_POI_VALUE;
        altInput.value = String(areaObj.altitude);
      }

      const areaSelect = document.getElementById('truffle-forecast-area');
      const suggestedProf = suggestProfileByAltitude(areaObj.altitude);
      if (areaSelect && suggestedProf && areaSelect.value !== suggestedProf) {
        areaSelect.value = suggestedProf;
      }
    }

    if (areaObj.speciesObj) {
      const speciesSelect = document.getElementById('truffle-forecast-species');
      if (speciesSelect) {
        const matchOpt = Array.from(speciesSelect.options).find((o) =>
          (o.textContent || '').toLowerCase().includes(areaObj.speciesObj.selectKw)
        );
        if (matchOpt && speciesSelect.value !== matchOpt.value) {
          speciesSelect.value = matchOpt.value;
        }
      }
    }

    isInternalUpdate = true;
    try {
      if (locationSelect.value !== VIRTUAL_POI_VALUE) {
        locationSelect.value = VIRTUAL_POI_VALUE;
      }
      locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      setTimeout(() => {
        isInternalUpdate = false;
      }, 150);
    }
  }

  function rebuildForecastLocationSelect() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect || isPickerOpen) return;

    const pois = getRealPois();
    const customAltMap = readJSON('smarttruffle_forecast_custom_altitudes', {});

    const validTrufflePois = [];
    const poiPureNamesSet = new Set();

    pois.forEach((poi, originalIndex) => {
      if (!hasRecognizableTruffleSpecies(poi)) return;
      const pureName = stripSpeciesTokensFromNote(poi.note) || `Tartufaia #${originalIndex + 1}`;
      const canonPure = getAreaCanonicalKey(pureName);
      if (canonPure) poiPureNamesSet.add(canonPure);
      validTrufflePois.push({
        poi,
        originalIndex,
        pureName,
        normPure: normalizeText(pureName),
        speciesLabel: getSpeciesLabelForPoi(poi)
      });
    });

    const genericAreas = collectGenericAreas(poiPureNamesSet);

    const nameTotals = {};
    validTrufflePois.forEach((item) => {
      nameTotals[item.normPure] = (nameTotals[item.normPure] || 0) + 1;
    });

    const signature = JSON.stringify({
      areas: genericAreas.map((a) => `${a.name}|${a.altitude}|${a.totalGrams}`),
      pois: validTrufflePois.map((p) => `${p.originalIndex}|${p.pureName}|${p.poi.altitude}|${customAltMap[`poi_${p.originalIndex}`]}`)
    });

    const hasVirtualOpt = Boolean(locationSelect.querySelector(`option[value="${VIRTUAL_POI_VALUE}"]`));
    if (signature === lastSelectSignature && (genericAreas.length === 0 || hasVirtualOpt)) {
      return;
    }

    const previousValue = locationSelect.value || 'current_gps';
    const prevSelectedOpt = locationSelect.selectedOptions[0];
    const prevAreaKey = prevSelectedOpt?.dataset?.areaKey || '';

    const gpsOption = Array.from(locationSelect.options).find((o) => o.value === 'current_gps');
    const gpsLabel = gpsOption ? gpsOption.textContent : '📍 Posizione attuale GPS';

    const fragment = document.createDocumentFragment();

    const optGps = document.createElement('option');
    optGps.value = 'current_gps';
    optGps.textContent = gpsLabel;
    fragment.appendChild(optGps);

    const areaMapByKey = new Map();
    if (genericAreas.length > 0) {
      const sepAreas = document.createElement('option');
      sepAreas.disabled = true;
      sepAreas.value = '';
      sepAreas.textContent = '── 🗺️ AREE GENERICHE / REGISTRO ──';
      fragment.appendChild(sepAreas);

      genericAreas.forEach((area) => {
        const key = getAreaCanonicalKey(area.name);
        areaMapByKey.set(key, area);
        const opt = document.createElement('option');
        opt.value = VIRTUAL_POI_VALUE;
        opt.dataset.areaKey = key;
        const spPart = area.speciesObj ? ` · ${area.speciesObj.label}` : '';
        const altPart = Number.isFinite(area.altitude) ? ` · ${area.altitude}m` : '';
        const gramsPart = area.totalGrams > 0 ? ` · ${Math.round(area.totalGrams)}g` : '';
        opt.textContent = `🗺️ ${area.name}${spPart}${altPart}${gramsPart}`;
        fragment.appendChild(opt);
      });
    }

    if (validTrufflePois.length > 0) {
      const sepPois = document.createElement('option');
      sepPois.disabled = true;
      sepPois.value = '';
      sepPois.textContent = '── 📍 POSTAZIONI TARTUFAIE MAPPATE ──';
      fragment.appendChild(sepPois);

      const seenCounts = {};
      validTrufflePois.forEach((item) => {
        seenCounts[item.normPure] = (seenCounts[item.normPure] || 0) + 1;
        const isDuplicateName = nameTotals[item.normPure] > 1;
        const dupTag = isDuplicateName ? ` #${seenCounts[item.normPure]}` : '';
        const speciesTag = item.speciesLabel ? ` — ${item.speciesLabel}` : '';
        const savedAlt = Number.isFinite(Number(customAltMap[`poi_${item.originalIndex}`]))
          ? Number(customAltMap[`poi_${item.originalIndex}`])
          : (Number.isFinite(Number(item.poi.altitude)) ? Number(item.poi.altitude) : null);
        const altTag = savedAlt !== null ? ` · ${Math.round(savedAlt)}m` : '';
        const coordsTag = isDuplicateName
          ? ` (${Number(item.poi.lat).toFixed(3)}, ${Number(item.poi.lng).toFixed(3)})`
          : '';

        const opt = document.createElement('option');
        opt.value = `poi_${item.originalIndex}`;
        opt.textContent = `${item.pureName}${dupTag}${speciesTag}${altTag}${coordsTag}`;
        fragment.appendChild(opt);
      });
    }

    isInternalUpdate = true;
    try {
      locationSelect.innerHTML = '';
      locationSelect.appendChild(fragment);

      if (prevAreaKey && areaMapByKey.has(prevAreaKey)) {
        const targetOpt = Array.from(locationSelect.options).find((o) => o.dataset.areaKey === prevAreaKey);
        if (targetOpt) targetOpt.selected = true;
      } else {
        const canRestore = Array.from(locationSelect.options).some((o) => !o.disabled && o.value === previousValue);
        locationSelect.value = canRestore ? previousValue : 'current_gps';
      }
      lastSelectSignature = signature;
    } finally {
      isInternalUpdate = false;
    }

    if (locationSelect.dataset.areaBridgeBound !== 'true') {
      locationSelect.dataset.areaBridgeBound = 'true';

      locationSelect.addEventListener('focus', () => {
        isPickerOpen = true;
      });
      locationSelect.addEventListener('blur', () => {
        isPickerOpen = false;
      });

      locationSelect.addEventListener('change', () => {
        isPickerOpen = false;
        if (isInternalUpdate) return;
        const chosenOpt = locationSelect.selectedOptions[0];
        const chosenKey = chosenOpt?.dataset?.areaKey || '';
        if (chosenOpt && chosenOpt.value === VIRTUAL_POI_VALUE && chosenKey) {
          const freshAreas = collectGenericAreas(poiPureNamesSet);
          const foundArea = freshAreas.find((a) => getAreaCanonicalKey(a.name) === chosenKey);
          if (foundArea) {
            applyGenericAreaSelection(foundArea, locationSelect);
          }
        } else {
          try {
            window.sessionStorage.removeItem(VIRTUAL_AREA_SESSION_KEY);
          } catch {
            // ignore
          }
        }
      });
    }
  }

  function runAll() {
    captureRegistroSelectOptions();
    rebuildForecastLocationSelect();
  }

  function init() {
    installVirtualPoiStorageBridge();
    runAll();
    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') return;
      setTimeout(runAll, 100);
    }, true);
    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest('#truffle-forecast-location')) return;
      setTimeout(runAll, 180);
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
