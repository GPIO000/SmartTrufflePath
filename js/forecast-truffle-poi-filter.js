/**
 * SmartTrufflePath - Filtro Nazionale Punti + Aree Generiche in Previsione Uscita Tartufi
 * 1. Inserisce in cima al menu a tendina (subito dopo la posizione GPS) tutte le aree generiche /
 *    luoghi di ritrovamento registrati sul dispositivo in qualunque regione d'Italia.
 * 2. Usa <option> piatte (senza <optgroup>) e un ponte virtuale in sola lettura su poi_list
 *    cosi il motore nativo dell'app su Android accetta e mantiene la selezione dell'area generica.
 * 3. Filtra i POI salvati lasciando solo le tartufaie con icona specie riconoscibile (anche duplicati
 *    nello stesso comune).
 * Posizione: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const CACHE_REG_LUOGHI_KEY = 'smarttruffle_cached_reg_luoghi';
  const VIRTUAL_POI_KEY = 'smarttruffle_virtual_forecast_poi';
  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const VIRTUAL_INDEX = 9999;

  const PROVINCE_ITALIA = {
    AG: { name: 'agrigento', region: 'Sicilia', lat: 37.3111, lng: 13.5765 },
    AL: { name: 'alessandria', region: 'Piemonte', lat: 44.9133, lng: 8.615 },
    AN: { name: 'ancona', region: 'Marche', lat: 43.6158, lng: 13.5189 },
    AO: { name: 'aosta', region: "Valle d'Aosta", lat: 45.7349, lng: 7.3131 },
    AP: { name: 'ascoli piceno', region: 'Marche', lat: 42.8537, lng: 13.5749 },
    AQ: { name: 'aquila', region: 'Abruzzo', lat: 42.3498, lng: 13.3995 },
    AR: { name: 'arezzo', region: 'Toscana', lat: 43.4633, lng: 11.8796 },
    AT: { name: 'asti', region: 'Piemonte', lat: 44.9008, lng: 8.2064 },
    AV: { name: 'avellino', region: 'Campania', lat: 40.9142, lng: 14.7906 },
    BA: { name: 'bari', region: 'Puglia', lat: 41.1171, lng: 16.8719 },
    BG: { name: 'bergamo', region: 'Lombardia', lat: 45.6983, lng: 9.6773 },
    BI: { name: 'biella', region: 'Piemonte', lat: 45.5628, lng: 8.0583 },
    BL: { name: 'belluno', region: 'Veneto', lat: 46.1425, lng: 12.2167 },
    BN: { name: 'benevento', region: 'Campania', lat: 41.1297, lng: 14.7826 },
    BO: { name: 'bologna', region: 'Emilia-Romagna', lat: 44.4949, lng: 11.3426 },
    BR: { name: 'brindisi', region: 'Puglia', lat: 40.6327, lng: 17.9418 },
    BS: { name: 'brescia', region: 'Lombardia', lat: 45.5416, lng: 10.2118 },
    BT: { name: 'barletta', region: 'Puglia', lat: 41.3204, lng: 16.2869 },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige', lat: 46.4983, lng: 11.3548 },
    CA: { name: 'cagliari', region: 'Sardegna', lat: 39.2238, lng: 9.1217 },
    CB: { name: 'campobasso', region: 'Molise', lat: 41.5603, lng: 14.6627 },
    CE: { name: 'caserta', region: 'Campania', lat: 41.0727, lng: 14.3324 },
    CH: { name: 'chieti', region: 'Abruzzo', lat: 42.3512, lng: 14.1675 },
    CL: { name: 'caltanissetta', region: 'Sicilia', lat: 37.4901, lng: 14.0629 },
    CN: { name: 'cuneo', region: 'Piemonte', lat: 44.3845, lng: 7.5427 },
    CO: { name: 'como', region: 'Lombardia', lat: 45.8081, lng: 9.0852 },
    CR: { name: 'cremona', region: 'Lombardia', lat: 45.1332, lng: 10.0227 },
    CS: { name: 'cosenza', region: 'Calabria', lat: 39.2983, lng: 16.2531 },
    CT: { name: 'catania', region: 'Sicilia', lat: 37.5079, lng: 15.083 },
    CZ: { name: 'catanzaro', region: 'Calabria', lat: 38.9098, lng: 16.5877 },
    EN: { name: 'enna', region: 'Sicilia', lat: 37.5676, lng: 14.2795 },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna', lat: 44.2227, lng: 12.0407 },
    FE: { name: 'ferrara', region: 'Emilia-Romagna', lat: 44.8381, lng: 11.6198 },
    FG: { name: 'foggia', region: 'Puglia', lat: 41.4622, lng: 15.5446 },
    FI: { name: 'firenze', region: 'Toscana', lat: 43.7696, lng: 11.2558 },
    FM: { name: 'fermo', region: 'Marche', lat: 43.1606, lng: 13.7184 },
    FR: { name: 'frosinone', region: 'Lazio', lat: 41.64, lng: 13.3426 },
    GE: { name: 'genova', region: 'Liguria', lat: 44.4056, lng: 8.9463 },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia', lat: 45.9415, lng: 13.6221 },
    GR: { name: 'grosseto', region: 'Toscana', lat: 42.7635, lng: 11.1124 },
    IM: { name: 'imperia', region: 'Liguria', lat: 43.8897, lng: 8.0395 },
    IS: { name: 'isernia', region: 'Molise', lat: 41.596, lng: 14.233 },
    KR: { name: 'crotone', region: 'Calabria', lat: 39.0808, lng: 17.1271 },
    LC: { name: 'lecco', region: 'Lombardia', lat: 45.8566, lng: 9.3977 },
    LE: { name: 'lecce', region: 'Puglia', lat: 40.3515, lng: 18.175 },
    LI: { name: 'livorno', region: 'Toscana', lat: 43.5485, lng: 10.3106 },
    LO: { name: 'lodi', region: 'Lombardia', lat: 45.3097, lng: 9.5037 },
    LT: { name: 'latina', region: 'Lazio', lat: 41.4676, lng: 12.9036 },
    LU: { name: 'lucca', region: 'Toscana', lat: 43.8376, lng: 10.4951 },
    MB: { name: 'monza', region: 'Lombardia', lat: 45.5845, lng: 9.2744 },
    MC: { name: 'macerata', region: 'Marche', lat: 43.2989, lng: 13.4533 },
    ME: { name: 'messina', region: 'Sicilia', lat: 38.1938, lng: 15.554 },
    MI: { name: 'milano', region: 'Lombardia', lat: 45.4642, lng: 9.19 },
    MN: { name: 'mantova', region: 'Lombardia', lat: 45.1564, lng: 10.7914 },
    MO: { name: 'modena', region: 'Emilia-Romagna', lat: 44.6471, lng: 10.9252 },
    MS: { name: 'massa carrara', region: 'Toscana', lat: 44.0368, lng: 10.1417 },
    MT: { name: 'matera', region: 'Basilicata', lat: 40.6663, lng: 16.6043 },
    NA: { name: 'napoli', region: 'Campania', lat: 40.8518, lng: 14.2681 },
    NO: { name: 'novara', region: 'Piemonte', lat: 45.4469, lng: 8.6222 },
    NU: { name: 'nuoro', region: 'Sardegna', lat: 40.321, lng: 9.3311 },
    OR: { name: 'oristano', region: 'Sardegna', lat: 39.9062, lng: 8.5884 },
    PA: { name: 'palermo', region: 'Sicilia', lat: 38.1157, lng: 13.3615 },
    PC: { name: 'piacenza', region: 'Emilia-Romagna', lat: 45.0526, lng: 9.693 },
    PD: { name: 'padova', region: 'Veneto', lat: 45.4064, lng: 11.8768 },
    PE: { name: 'pescara', region: 'Abruzzo', lat: 42.4618, lng: 14.2161 },
    PG: { name: 'perugia', region: 'Umbria', lat: 43.1107, lng: 12.3908 },
    PI: { name: 'pisa', region: 'Toscana', lat: 43.7228, lng: 10.4017 },
    PN: { name: 'pordenone', region: 'Friuli-Venezia Giulia', lat: 45.9636, lng: 12.6606 },
    PO: { name: 'prato', region: 'Toscana', lat: 43.8777, lng: 11.1022 },
    PR: { name: 'parma', region: 'Emilia-Romagna', lat: 44.8015, lng: 10.3279 },
    PT: { name: 'pistoia', region: 'Toscana', lat: 43.9303, lng: 10.9079 },
    PU: { name: 'pesaro urbino', region: 'Marche', lat: 43.9102, lng: 12.9133 },
    PV: { name: 'pavia', region: 'Lombardia', lat: 45.1847, lng: 9.1582 },
    PZ: { name: 'potenza', region: 'Basilicata', lat: 40.6404, lng: 15.8056 },
    RA: { name: 'ravenna', region: 'Emilia-Romagna', lat: 44.4184, lng: 12.2035 },
    RC: { name: 'reggio calabria', region: 'Calabria', lat: 38.1113, lng: 15.6473 },
    RE: { name: 'reggio emilia', region: 'Emilia-Romagna', lat: 44.6989, lng: 10.6297 },
    RG: { name: 'ragusa', region: 'Sicilia', lat: 36.9269, lng: 14.7255 },
    RI: { name: 'rieti', region: 'Lazio', lat: 42.4048, lng: 12.8567 },
    RM: { name: 'roma', region: 'Lazio', lat: 41.9028, lng: 12.4964 },
    RN: { name: 'rimini', region: 'Emilia-Romagna', lat: 44.0678, lng: 12.5695 },
    RO: { name: 'rovigo', region: 'Veneto', lat: 45.0703, lng: 11.7898 },
    SA: { name: 'salerno', region: 'Campania', lat: 40.6824, lng: 14.7681 },
    SI: { name: 'siena', region: 'Toscana', lat: 43.3188, lng: 11.3308 },
    SO: { name: 'sondrio', region: 'Lombardia', lat: 46.1699, lng: 9.8787 },
    SP: { name: 'la spezia', region: 'Liguria', lat: 44.1025, lng: 9.8241 },
    SR: { name: 'siracusa', region: 'Sicilia', lat: 37.0755, lng: 15.2866 },
    SS: { name: 'sassari', region: 'Sardegna', lat: 40.7259, lng: 8.5557 },
    SU: { name: 'sud sardegna', region: 'Sardegna', lat: 39.327, lng: 8.631 },
    SV: { name: 'savona', region: 'Liguria', lat: 44.3091, lng: 8.4772 },
    TA: { name: 'taranto', region: 'Puglia', lat: 40.4644, lng: 17.247 },
    TE: { name: 'teramo', region: 'Abruzzo', lat: 42.6589, lng: 13.7044 },
    TN: { name: 'trento', region: 'Trentino-Alto Adige', lat: 46.0748, lng: 11.1217 },
    TO: { name: 'torino', region: 'Piemonte', lat: 45.0703, lng: 7.6869 },
    TP: { name: 'trapani', region: 'Sicilia', lat: 38.0176, lng: 12.5365 },
    TR: { name: 'terni', region: 'Umbria', lat: 42.5636, lng: 12.6427 },
    TS: { name: 'trieste', region: 'Friuli-Venezia Giulia', lat: 45.6495, lng: 13.7768 },
    TV: { name: 'treviso', region: 'Veneto', lat: 45.6669, lng: 12.243 },
    UD: { name: 'udine', region: 'Friuli-Venezia Giulia', lat: 46.0711, lng: 13.2346 },
    VA: { name: 'varese', region: 'Lombardia', lat: 45.8206, lng: 8.8251 },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte', lat: 45.9214, lng: 8.5515 },
    VC: { name: 'vercelli', region: 'Piemonte', lat: 45.3202, lng: 8.4185 },
    VE: { name: 'venezia', region: 'Veneto', lat: 45.4408, lng: 12.3155 },
    VI: { name: 'vicenza', region: 'Veneto', lat: 45.5455, lng: 11.5354 },
    VR: { name: 'verona', region: 'Veneto', lat: 45.4384, lng: 10.9916 },
    VT: { name: 'viterbo', region: 'Lazio', lat: 42.4207, lng: 12.1077 },
    VV: { name: 'vibo valentia', region: 'Calabria', lat: 38.6762, lng: 16.1003 }
  };

  const TRUFFLE_SPECIES_RULES = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', short: 'Bianco Pregiato', altTokens: ['[Tartufo Bianco]', 'BP'], keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', short: 'Nero Pregiato', altTokens: ['[Tartufo Nero]', 'NP'], keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', short: 'Nero Liscio', altTokens: ['NL'], keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', short: 'Brumale', altTokens: ['BR'], keywords: ['brumale', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', short: 'Brumale Moscato', altTokens: ['MO'], keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', short: 'Scorzone Estivo', altTokens: ['SE'], keywords: ['aestivum', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', short: 'Uncinato', altTokens: ['UN'], keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', short: 'Bianchetto', altTokens: ['BM'], keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', short: 'Nero Ordinario', altTokens: ['NM'], keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const LEGACY_SPECIES_EMOJIS = ['🥔', '⚫', '🟤', '🪻', '🍂', '⚪', '🪨'];
  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  let isUpdatingSelect = false;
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

  function getVirtualPoi() {
    try {
      const raw = sessionStorage.getItem(VIRTUAL_POI_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function setVirtualPoi(poiObj) {
    try {
      if (!poiObj) {
        sessionStorage.removeItem(VIRTUAL_POI_KEY);
      } else {
        sessionStorage.setItem(VIRTUAL_POI_KEY, JSON.stringify(poiObj));
      }
    } catch {
      // ignore
    }
  }

  function installVirtualPoiStorageBridge() {
    if (window.__stVirtualPoiBridgeInstalled) return;
    window.__stVirtualPoiBridgeInstalled = true;

    const origGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      const raw = origGetItem.call(this, key);
      if (this === window.localStorage && key === 'poi_list') {
        const virtualPoi = getVirtualPoi();
        if (virtualPoi && raw) {
          try {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
              while (list.length < VIRTUAL_INDEX) {
                list.push(null);
              }
              list[VIRTUAL_INDEX] = virtualPoi;
              return JSON.stringify(list);
            }
          } catch {
            return raw;
          }
        }
      }
      return raw;
    };
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/gi, ' ')
      .trim();
  }

  function stripSpeciesTokens(text) {
    return String(text || '')
      .replace(/\[Tartufo[^\]]*\]/gi, ' ')
      .replace(/📍/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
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
    for (const [code, info] of Object.entries(PROVINCE_ITALIA)) {
      if (norm.includes(info.name)) return code;
    }
    return null;
  }

  function getAreaCanonicalKey(text) {
    const clean = stripSpeciesTokens(text)
      .split('—')[0]
      .split(' - ')[0]
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
    return normalizeText(clean);
  }

  function detectTruffleSpecies(poi) {
    if (!poi) return null;
    const type = String(poi.type || '').trim().toLowerCase();
    if (type === 'auto' || type === 'sos') return null;

    const marker = String(poi.marker || '').trim();
    const note = String(poi.note || '').trim();
    const combined = `${marker} ${note}`;

    for (const rule of TRUFFLE_SPECIES_RULES) {
      if (combined.includes(rule.token)) return rule;
      if (rule.altTokens.some((tok) => marker === tok || marker.includes(tok))) return rule;
    }

    if (LEGACY_SPECIES_EMOJIS.some((em) => marker.includes(em))) {
      return TRUFFLE_SPECIES_RULES[0];
    }

    const norm = normalizeText(combined);
    if (!norm) return null;
    for (const rule of TRUFFLE_SPECIES_RULES) {
      if (rule.keywords.some((kw) => norm.includes(kw))) return rule;
    }
    return null;
  }

  function captureRegLuogoOptionsIfPresent() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;

    const captured = [];
    Array.from(regSelect.options || []).forEach((opt) => {
      const val = String(opt.value || '').trim();
      const txt = String(opt.textContent || '').trim();
      if (!val || val === '__altro__' || val.startsWith('__')) return;
      const chosen = val.length >= 3 ? val : txt;
      if (chosen && chosen.length >= 3) captured.push(chosen);
    });

    if (captured.length > 0) {
      const existing = readJSON(CACHE_REG_LUOGHI_KEY, []);
      const merged = Array.from(new Set([...(Array.isArray(existing) ? existing : []), ...captured]));
      writeJSON(CACHE_REG_LUOGHI_KEY, merged);
    }
  }

  function collectGenericAreas(pois) {
    const poiPureNames = new Set();
    (Array.isArray(pois) ? pois : []).forEach((poi) => {
      if (!poi || !poi.note) return;
      const key = getAreaCanonicalKey(poi.note);
      if (key) poiPureNames.add(key);
    });

    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customLuoghi = readJSON('luoghi_raccolta_custom', []);
    const cachedRegLuoghi = readJSON(CACHE_REG_LUOGHI_KEY, []);
    const ricevute = readJSON('ricevute_tartufi', []);
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});

    const areasMap = new Map();

    const registerCandidate = (rawName, extra = {}) => {
      const cleanName = stripSpeciesTokens(rawName)
        .replace(/^[•\-–—]+\s*/, '')
        .trim();
      if (!cleanName || cleanName.length < 3) return;
      if (/^(altro|seleziona|nessuno|posizione attuale)/i.test(cleanName)) return;

      const canonical = getAreaCanonicalKey(cleanName);
      if (!canonical || poiPureNames.has(canonical)) return;

      const provCode = extractProvinceCode(cleanName);
      const existing = areasMap.get(canonical);

      const resolvedAlt = Number.isFinite(Number(extra.altitude))
        ? Math.round(Number(extra.altitude))
        : (Number.isFinite(Number(luoghiAltMap[cleanName])) ? Math.round(Number(luoghiAltMap[cleanName])) : null);

      if (!existing) {
        areasMap.set(canonical, {
          key: canonical,
          name: cleanName,
          provCode,
          altitude: resolvedAlt,
          speciesShort: extra.speciesShort || null,
          speciesId: Number.isInteger(extra.speciesId) ? extra.speciesId : null,
          totalGrams: Number(extra.grams) || 0
        });
      } else {
        if (!existing.provCode && provCode) {
          existing.name = cleanName;
          existing.provCode = provCode;
        }
        if (!Number.isFinite(existing.altitude) && Number.isFinite(resolvedAlt)) {
          existing.altitude = resolvedAlt;
        }
        if (!existing.speciesShort && extra.speciesShort) {
          existing.speciesShort = extra.speciesShort;
          existing.speciesId = extra.speciesId;
        }
        existing.totalGrams += Number(extra.grams) || 0;
      }
    };

    if (Array.isArray(cachedRegLuoghi)) {
      cachedRegLuoghi.forEach((l) => registerCandidate(l));
    }
    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((l) => registerCandidate(l));
    }

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const placeName = h.luogo || h.zona || h.localita || h.area || '';
        const spRule = detectTruffleSpecies({ note: h.specie || '' });
        let alt = Number.isFinite(Number(h.altitude)) ? Number(h.altitude) : null;
        if (alt === null) {
          const m = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
          if (m) alt = Number(m[1]);
        }
        registerCandidate(placeName, {
          altitude: alt,
          speciesShort: spRule ? spRule.short : null,
          speciesId: spRule ? spRule.id : null,
          grams: parseFloat(h.peso) || 0
        });
      });
    }

    if (Array.isArray(ricevute)) {
      ricevute.forEach((r) => {
        if (!r) return;
        const placeName = r.luogo || r.zona || r.localita || '';
        const spRule = detectTruffleSpecies({ note: r.specie || '' });
        registerCandidate(placeName, {
          speciesShort: spRule ? spRule.short : null,
          speciesId: spRule ? spRule.id : null,
          grams: parseFloat(r.peso || r.quantita) || 0
        });
      });
    }

    return Array.from(areasMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveGenericAreaCoordinates(area) {
    const cacheKey = `st_generic_area_geo_${area.key}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const queryCore = area.name.replace(/\([A-Za-z]{2}\)/g, '').trim();
    const provInfo = area.provCode ? PROVINCE_ITALIA[area.provCode] : null;
    const fullQuery = provInfo ? `${queryCore}, ${provInfo.name}, Italia` : `${queryCore}, Italia`;

    if (navigator.onLine) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(fullQuery)}`;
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

    if (provInfo) {
      return { lat: provInfo.lat, lng: provInfo.lng };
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

  function applyGenericAreaContextToForecastUI(area) {
    const areaSelect = document.getElementById('truffle-forecast-area');
    const altInput = document.getElementById('st-forecast-altitude-input');
    const speciesSelect = document.getElementById('truffle-forecast-species');

    if (Number.isFinite(area.altitude)) {
      const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customMap[`poi_${VIRTUAL_INDEX}`] = area.altitude;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);

      if (altInput) {
        altInput.value = String(area.altitude);
      }
      const suggested = suggestProfileByAltitude(area.altitude);
      if (areaSelect && suggested && areaSelect.value !== suggested) {
        areaSelect.value = suggested;
      }
    }

    if (speciesSelect && Number.isInteger(area.speciesId)) {
      speciesSelect.value = String(area.speciesId);
    }
  }

  function buildLocationSelect() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readJSON('poi_list', []);
    const genericAreas = collectGenericAreas(pois);

    const truffleItems = [];
    if (Array.isArray(pois)) {
      pois.forEach((poi, idx) => {
        if (!poi || idx === VIRTUAL_INDEX) return;
        const lat = Number(poi.lat);
        const lng = Number(poi.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const speciesRule = detectTruffleSpecies(poi);
        if (!speciesRule) return;

        const cleanName = stripSpeciesTokens(poi.note) || `Tartufaia #${idx + 1}`;
        truffleItems.push({
          idx,
          poi,
          lat,
          lng,
          speciesRule,
          cleanName,
          normName: normalizeText(cleanName)
        });
      });
    }

    const nameCounts = {};
    truffleItems.forEach((item) => {
      nameCounts[item.normName] = (nameCounts[item.normName] || 0) + 1;
    });

    const sigParts = [
      genericAreas.map((a) => `${a.key}:${a.altitude || ''}:${Math.round(a.totalGrams)}`).join('|'),
      truffleItems.map((t) => `${t.idx}:${t.normName}:${t.speciesRule.id}`).join('|')
    ];
    const nextSignature = sigParts.join('##');

    if (locationSelect.dataset.stBuiltSig === nextSignature) {
      return;
    }

    const previousValue = locationSelect.value || 'current_gps';
    const currentVirtual = getVirtualPoi();
    const previousAreaKey = currentVirtual?.__areaKey || null;

    isUpdatingSelect = true;
    try {
      locationSelect.innerHTML = '';

      const gpsOpt = document.createElement('option');
      gpsOpt.value = 'current_gps';
      gpsOpt.textContent = '📍 Posizione attuale GPS';
      locationSelect.appendChild(gpsOpt);

      if (genericAreas.length > 0) {
        const sepAreas = document.createElement('option');
        sepAreas.value = '__sep_areas__';
        sepAreas.disabled = true;
        sepAreas.textContent = '── 🗺️ AREE GENERICHE / REGISTRO ──';
        locationSelect.appendChild(sepAreas);

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `poi_${VIRTUAL_INDEX}_${area.key}`;
          opt.dataset.areaJson = JSON.stringify(area);
          const details = [];
          if (area.speciesShort) details.push(area.speciesShort);
          if (Number.isFinite(area.altitude)) details.push(`${area.altitude}m`);
          if (area.totalGrams > 0) details.push(`${Math.round(area.totalGrams)}g`);
          opt.textContent = details.length > 0
            ? `🗺️ ${area.name} · ${details.join(' · ')}`
            : `🗺️ ${area.name}`;
          locationSelect.appendChild(opt);
        });
      }

      if (truffleItems.length > 0) {
        const sepPois = document.createElement('option');
        sepPois.value = '__sep_pois__';
        sepPois.disabled = true;
        sepPois.textContent = '── 📍 POSTAZIONI TARTUFAIE MAPPATE ──';
        locationSelect.appendChild(sepPois);

        const seenCounter = {};
        truffleItems.forEach((item) => {
          seenCounter[item.normName] = (seenCounter[item.normName] || 0) + 1;
          const dupPrefix = nameCounts[item.normName] > 1 ? `#${seenCounter[item.normName]} ` : '';
          const altStr = Number.isFinite(Number(item.poi.altitude)) ? ` · ${Math.round(Number(item.poi.altitude))}m` : '';
          const coordStr = nameCounts[item.normName] > 1
            ? ` (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})`
            : '';

          const opt = document.createElement('option');
          opt.value = `poi_${item.idx}`;
          opt.textContent = `${dupPrefix}${item.cleanName} — ${item.speciesRule.short}${altStr}${coordStr}`;
          locationSelect.appendChild(opt);
        });
      }

      if (previousValue === `poi_${VIRTUAL_INDEX}` && previousAreaKey) {
        const matchOpt = Array.from(locationSelect.options).find((o) => o.value === `poi_${VIRTUAL_INDEX}_${previousAreaKey}`);
        if (matchOpt) {
          matchOpt.value = `poi_${VIRTUAL_INDEX}`;
          locationSelect.value = `poi_${VIRTUAL_INDEX}`;
        }
      } else if (Array.from(locationSelect.options).some((o) => o.value === previousValue && !o.disabled)) {
        locationSelect.value = previousValue;
      } else {
        locationSelect.value = 'current_gps';
      }

      locationSelect.dataset.stBuiltSig = nextSignature;
    } finally {
      isUpdatingSelect = false;
    }
  }

  async function handleLocationSelectChange(e) {
    if (isUpdatingSelect) return;
    const selectEl = e.target;
    if (!selectEl || selectEl.id !== 'truffle-forecast-location') return;

    const selectedOpt = selectEl.selectedOptions && selectEl.selectedOptions[0];
    if (!selectedOpt) return;

    if (selectedOpt.dataset.areaJson) {
      let area = null;
      try {
        area = JSON.parse(selectedOpt.dataset.areaJson);
      } catch {
        area = null;
      }
      if (!area) return;

      const coords = await resolveGenericAreaCoordinates(area);
      if (!coords) return;

      const virtualPoi = {
        lat: coords.lat,
        lng: coords.lng,
        note: area.name,
        marker: area.speciesShort ? `[Tartufo ${area.speciesShort}]` : '🗺️',
        altitude: Number.isFinite(area.altitude) ? area.altitude : undefined,
        __areaKey: area.key
      };
      setVirtualPoi(virtualPoi);

      isUpdatingSelect = true;
      try {
        Array.from(selectEl.options).forEach((o) => {
          if (o !== selectedOpt && o.value === `poi_${VIRTUAL_INDEX}` && o.dataset.areaJson) {
            const prevA = JSON.parse(o.dataset.areaJson);
            o.value = `poi_${VIRTUAL_INDEX}_${prevA.key}`;
          }
        });
        selectedOpt.value = `poi_${VIRTUAL_INDEX}`;
        selectEl.value = `poi_${VIRTUAL_INDEX}`;
      } finally {
        isUpdatingSelect = false;
      }

      applyGenericAreaContextToForecastUI(area);
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (selectEl.value !== `poi_${VIRTUAL_INDEX}`) {
      setVirtualPoi(null);
    }
  }

  function runSafe() {
    captureRegLuogoOptionsIfPresent();
    buildLocationSelect();
  }

  function scheduleRun() {
    if (scheduledTimer) clearTimeout(scheduledTimer);
    scheduledTimer = setTimeout(runSafe, 140);
  }

  function init() {
    installVirtualPoiStorageBridge();
    runSafe();

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') {
        handleLocationSelectChange(e);
        return;
      }
      if (e.target && e.target.id === 'reg-luogo') {
        captureRegLuogoOptionsIfPresent();
      }
      scheduleRun();
    }, true);

    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('#truffle-forecast-location')) {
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
