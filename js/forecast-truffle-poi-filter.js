/**
 * SmartTrufflePath - Filtro Universale Tartufaie & Aree Generiche per Previsione Uscita Tartufi
 * Legge dinamicamente da tutto il dispositivo (luoghi_raccolta_custom, storico_raccolta_giornaliera,
 * ricevute_tartufi, smarttruffle_luoghi_altitudini) qualsiasi area inserita dall'utente in tutta Italia
 * (tutte le 107 province italiane), posizionandola all'inizio dell'elenco prima delle postazioni GPS.
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const GENERIC_AREA_PREFIX = 'generic_area::';

  const PROVINCE_ITALIA = {
    AG: { name: 'Agrigento', region: 'Sicilia', lat: 37.3111, lng: 13.5765 },
    AL: { name: 'Alessandria', region: 'Piemonte', lat: 44.9122, lng: 8.6153 },
    AN: { name: 'Ancona', region: 'Marche', lat: 43.6158, lng: 13.5189 },
    AO: { name: 'Aosta', region: "Valle d'Aosta", lat: 45.7372, lng: 7.3206 },
    AP: { name: 'Ascoli Piceno', region: 'Marche', lat: 42.8537, lng: 13.5749 },
    AQ: { name: "L'Aquila", region: 'Abruzzo', lat: 42.3498, lng: 13.3995 },
    AR: { name: 'Arezzo', region: 'Toscana', lat: 43.4633, lng: 11.8796 },
    AT: { name: 'Asti', region: 'Piemonte', lat: 44.9008, lng: 8.2064 },
    AV: { name: 'Avellino', region: 'Campania', lat: 40.9142, lng: 14.7906 },
    BA: { name: 'Bari', region: 'Puglia', lat: 41.1171, lng: 16.8719 },
    BG: { name: 'Bergamo', region: 'Lombardia', lat: 45.6983, lng: 9.6773 },
    BI: { name: 'Biella', region: 'Piemonte', lat: 45.5628, lng: 8.0583 },
    BL: { name: 'Belluno', region: 'Veneto', lat: 46.1425, lng: 12.2167 },
    BN: { name: 'Benevento', region: 'Campania', lat: 41.1298, lng: 14.7826 },
    BO: { name: 'Bologna', region: 'Emilia-Romagna', lat: 44.4949, lng: 11.3426 },
    BR: { name: 'Brindisi', region: 'Puglia', lat: 40.6327, lng: 17.9418 },
    BS: { name: 'Brescia', region: 'Lombardia', lat: 45.5416, lng: 10.2118 },
    BT: { name: 'Barletta-Andria-Trani', region: 'Puglia', lat: 41.2268, lng: 16.2963 },
    BZ: { name: 'Bolzano', region: 'Trentino-Alto Adige', lat: 46.4983, lng: 11.3548 },
    CA: { name: 'Cagliari', region: 'Sardegna', lat: 39.2238, lng: 9.1217 },
    CB: { name: 'Campobasso', region: 'Molise', lat: 41.5603, lng: 14.6627 },
    CE: { name: 'Caserta', region: 'Campania', lat: 41.0725, lng: 14.3311 },
    CH: { name: 'Chieti', region: 'Abruzzo', lat: 42.3512, lng: 14.1675 },
    CL: { name: 'Caltanissetta', region: 'Sicilia', lat: 37.4901, lng: 14.0629 },
    CN: { name: 'Cuneo', region: 'Piemonte', lat: 44.3845, lng: 7.5427 },
    CO: { name: 'Como', region: 'Lombardia', lat: 45.8081, lng: 9.0852 },
    CR: { name: 'Cremona', region: 'Lombardia', lat: 45.1332, lng: 10.0227 },
    CS: { name: 'Cosenza', region: 'Calabria', lat: 39.2982, lng: 16.2531 },
    CT: { name: 'Catania', region: 'Sicilia', lat: 37.5079, lng: 15.0830 },
    CZ: { name: 'Catanzaro', region: 'Calabria', lat: 38.9098, lng: 16.5877 },
    EN: { name: 'Enna', region: 'Sicilia', lat: 37.5676, lng: 14.2795 },
    FC: { name: 'Forlì-Cesena', region: 'Emilia-Romagna', lat: 44.2227, lng: 12.0407 },
    FE: { name: 'Ferrara', region: 'Emilia-Romagna', lat: 44.8381, lng: 11.6198 },
    FG: { name: 'Foggia', region: 'Puglia', lat: 41.4622, lng: 15.5446 },
    FI: { name: 'Firenze', region: 'Toscana', lat: 43.7696, lng: 11.2558 },
    FM: { name: 'Fermo', region: 'Marche', lat: 43.1606, lng: 13.7184 },
    FR: { name: 'Frosinone', region: 'Lazio', lat: 41.6396, lng: 13.3426 },
    GE: { name: 'Genova', region: 'Liguria', lat: 44.4056, lng: 8.9463 },
    GO: { name: 'Gorizia', region: 'Friuli-Venezia Giulia', lat: 45.9414, lng: 13.6221 },
    GR: { name: 'Grosseto', region: 'Toscana', lat: 42.7635, lng: 11.1124 },
    IM: { name: 'Imperia', region: 'Liguria', lat: 43.8896, lng: 8.0395 },
    IS: { name: 'Isernia', region: 'Molise', lat: 41.5960, lng: 14.2331 },
    KR: { name: 'Crotone', region: 'Calabria', lat: 39.0808, lng: 17.1271 },
    LC: { name: 'Lecco', region: 'Lombardia', lat: 45.8566, lng: 9.3977 },
    LE: { name: 'Lecce', region: 'Puglia', lat: 40.3515, lng: 18.1750 },
    LI: { name: 'Livorno', region: 'Toscana', lat: 43.5485, lng: 10.3106 },
    LO: { name: 'Lodi', region: 'Lombardia', lat: 45.3138, lng: 9.5032 },
    LT: { name: 'Latina', region: 'Lazio', lat: 41.4676, lng: 12.9036 },
    LU: { name: 'Lucca', region: 'Toscana', lat: 43.8429, lng: 10.5027 },
    MB: { name: 'Monza e Brianza', region: 'Lombardia', lat: 45.5845, lng: 9.2744 },
    MC: { name: 'Macerata', region: 'Marche', lat: 43.2989, lng: 13.4533 },
    ME: { name: 'Messina', region: 'Sicilia', lat: 38.1938, lng: 15.5540 },
    MI: { name: 'Milano', region: 'Lombardia', lat: 45.4642, lng: 9.1900 },
    MN: { name: 'Mantova', region: 'Lombardia', lat: 45.1564, lng: 10.7914 },
    MO: { name: 'Modena', region: 'Emilia-Romagna', lat: 44.6471, lng: 10.9252 },
    MS: { name: 'Massa-Carrara', region: 'Toscana', lat: 44.0354, lng: 10.1394 },
    MT: { name: 'Matera', region: 'Basilicata', lat: 40.6663, lng: 16.6043 },
    NA: { name: 'Napoli', region: 'Campania', lat: 40.8518, lng: 14.2681 },
    NO: { name: 'Novara', region: 'Piemonte', lat: 45.4469, lng: 8.6222 },
    NU: { name: 'Nuoro', region: 'Sardegna', lat: 40.3210, lng: 9.3311 },
    OR: { name: 'Oristano', region: 'Sardegna', lat: 39.9062, lng: 8.5884 },
    PA: { name: 'Palermo', region: 'Sicilia', lat: 38.1157, lng: 13.3615 },
    PC: { name: 'Piacenza', region: 'Emilia-Romagna', lat: 45.0526, lng: 9.6930 },
    PD: { name: 'Padova', region: 'Veneto', lat: 45.4064, lng: 11.8768 },
    PE: { name: 'Pescara', region: 'Abruzzo', lat: 42.4618, lng: 14.2161 },
    PG: { name: 'Perugia', region: 'Umbria', lat: 43.1107, lng: 12.3908 },
    PI: { name: 'Pisa', region: 'Toscana', lat: 43.7228, lng: 10.4017 },
    PN: { name: 'Pordenone', region: 'Friuli-Venezia Giulia', lat: 45.9564, lng: 12.6605 },
    PO: { name: 'Prato', region: 'Toscana', lat: 43.8777, lng: 11.1022 },
    PR: { name: 'Parma', region: 'Emilia-Romagna', lat: 44.8015, lng: 10.3279 },
    PT: { name: 'Pistoia', region: 'Toscana', lat: 43.9303, lng: 10.9079 },
    PU: { name: 'Pesaro e Urbino', region: 'Marche', lat: 43.9102, lng: 12.9133 },
    PV: { name: 'Pavia', region: 'Lombardia', lat: 45.1847, lng: 9.1582 },
    PZ: { name: 'Potenza', region: 'Basilicata', lat: 40.6404, lng: 15.8056 },
    RA: { name: 'Ravenna', region: 'Emilia-Romagna', lat: 44.4184, lng: 12.2035 },
    RC: { name: 'Reggio Calabria', region: 'Calabria', lat: 38.1113, lng: 15.6473 },
    RE: { name: 'Reggio Emilia', region: 'Emilia-Romagna', lat: 44.6989, lng: 10.6297 },
    RG: { name: 'Ragusa', region: 'Sicilia', lat: 36.9269, lng: 14.7255 },
    RI: { name: 'Rieti', region: 'Lazio', lat: 42.4048, lng: 12.8567 },
    RM: { name: 'Roma', region: 'Lazio', lat: 41.9028, lng: 12.4964 },
    RN: { name: 'Rimini', region: 'Emilia-Romagna', lat: 44.0678, lng: 12.5695 },
    RO: { name: 'Rovigo', region: 'Veneto', lat: 45.0703, lng: 11.7898 },
    SA: { name: 'Salerno', region: 'Campania', lat: 40.6824, lng: 14.7681 },
    SI: { name: 'Siena', region: 'Toscana', lat: 43.3188, lng: 11.3308 },
    SO: { name: 'Sondrio', region: 'Lombardia', lat: 46.1699, lng: 9.8787 },
    SP: { name: 'La Spezia', region: 'Liguria', lat: 44.1025, lng: 9.8241 },
    SR: { name: 'Siracusa', region: 'Sicilia', lat: 37.0755, lng: 15.2866 },
    SS: { name: 'Sassari', region: 'Sardegna', lat: 40.7259, lng: 8.5557 },
    SU: { name: 'Sud Sardegna', region: 'Sardegna', lat: 39.1667, lng: 8.5167 },
    SV: { name: 'Savona', region: 'Liguria', lat: 44.3091, lng: 8.4772 },
    TA: { name: 'Taranto', region: 'Puglia', lat: 40.4644, lng: 17.2470 },
    TE: { name: 'Teramo', region: 'Abruzzo', lat: 42.6589, lng: 13.7044 },
    TN: { name: 'Trento', region: 'Trentino-Alto Adige', lat: 46.0748, lng: 11.1217 },
    TO: { name: 'Torino', region: 'Piemonte', lat: 45.0703, lng: 7.6869 },
    TP: { name: 'Trapani', region: 'Sicilia', lat: 38.0174, lng: 12.5365 },
    TR: { name: 'Terni', region: 'Umbria', lat: 42.5636, lng: 12.6427 },
    TS: { name: 'Trieste', region: 'Friuli-Venezia Giulia', lat: 45.6495, lng: 13.7768 },
    TV: { name: 'Treviso', region: 'Veneto', lat: 45.6669, lng: 12.2430 },
    UD: { name: 'Udine', region: 'Friuli-Venezia Giulia', lat: 46.0711, lng: 13.2346 },
    VA: { name: 'Varese', region: 'Lombardia', lat: 45.8206, lng: 8.8251 },
    VB: { name: 'Verbano-Cusio-Ossola', region: 'Piemonte', lat: 45.9214, lng: 8.5518 },
    VC: { name: 'Vercelli', region: 'Piemonte', lat: 45.3202, lng: 8.4186 },
    VE: { name: 'Venezia', region: 'Veneto', lat: 45.4408, lng: 12.3155 },
    VI: { name: 'Vicenza', region: 'Veneto', lat: 45.5455, lng: 11.5354 },
    VR: { name: 'Verona', region: 'Veneto', lat: 45.4384, lng: 10.9916 },
    VT: { name: 'Viterbo', region: 'Lazio', lat: 42.4207, lng: 12.1077 },
    VV: { name: 'Vibo Valentia', region: 'Calabria', lat: 38.6759, lng: 16.1003 }
  };

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  const TRUFFLE_SPECIES_LIST = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', short: 'Bianco Pregiato', legacy: ['[Tartufo Bianco]', '🥔', 'BP'], keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', short: 'Nero Pregiato', legacy: ['[Tartufo Nero]', '⚫', 'NP'], keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', short: 'Nero Liscio', legacy: ['🟤', 'NL'], keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', short: 'Brumale', legacy: ['❄️', 'BR'], keywords: ['brumale', 'moscatuto', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', short: 'Brumale Moscato', legacy: ['🪻', 'MO'], keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', short: 'Scorzone Estivo', legacy: ['☀️', 'SE'], keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', short: 'Uncinato', legacy: ['🍂', 'UN'], keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', short: 'Bianchetto', legacy: ['⚪', 'BM'], keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', short: 'Nero Ordinario', legacy: ['🪨', 'NM'], keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  let isSyncing = false;
  let cachedGenericGeoList = null;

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

  function detectTruffleSpeciesFromText(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    for (const sp of TRUFFLE_SPECIES_LIST) {
      if (raw.includes(sp.token) || sp.legacy.some((lt) => raw === lt || raw.includes(lt))) {
        return sp;
      }
    }

    const norm = normalizeText(raw);
    if (!norm) return null;
    for (const sp of TRUFFLE_SPECIES_LIST) {
      if (sp.keywords.some((kw) => norm.includes(kw))) {
        return sp;
      }
    }
    return null;
  }

  function getRecognizedPoiSpecies(poi) {
    if (!poi) return null;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const poiType = String(poi.type || '').trim().toLowerCase();
    if (poiType === 'auto' || poiType === 'sos') return null;

    const fromMarker = detectTruffleSpeciesFromText(poi.marker || '');
    if (fromMarker) return fromMarker;

    return detectTruffleSpeciesFromText(poi.note || '');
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
      if (norm.includes(normalizeText(info.name))) {
        return code;
      }
    }
    return null;
  }

  function cleanPoiBaseName(note) {
    let label = String(note || '').split('—')[0].split(' - ')[0].trim();
    label = label
      .replace(/\[Tartufo[^\]]+\]/gi, '')
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/,?\s*regione\s+[a-zàèéìòù\s-]+$/i, '')
      .trim();
    return label || 'Tartufaia';
  }

  function collectAllGenericAreasFromStorage() {
    const areaMap = new Map();

    const addArea = (rawName, extraInfo = {}) => {
      const cleanName = String(rawName || '').trim();
      if (!cleanName || cleanName === '__altro__' || cleanName.toLowerCase().includes('seleziona luogo')) {
        return;
      }
      const key = normalizeText(cleanName);
      if (!key) return;

      const existing = areaMap.get(key) || {
        name: cleanName,
        totalGrams: 0,
        harvestCount: 0,
        lastSpecies: null,
        altitude: null
      };

      if (Number.isFinite(Number(extraInfo.grams))) {
        existing.totalGrams += Number(extraInfo.grams);
        existing.harvestCount += 1;
      }
      if (extraInfo.speciesObj) {
        existing.lastSpecies = extraInfo.speciesObj;
      }
      if (Number.isFinite(Number(extraInfo.altitude))) {
        existing.altitude = Math.round(Number(extraInfo.altitude));
      }

      areaMap.set(key, existing);
    };

    // 1. Elenco completo dei luoghi personalizzati salvati per il Registro Giornaliero
    const customPlaces = readJSON('luoghi_raccolta_custom', []);
    if (Array.isArray(customPlaces)) {
      customPlaces.forEach((place) => {
        if (typeof place === 'string') {
          addArea(place);
        } else if (place && typeof place === 'object') {
          addArea(place.nome || place.luogo || place.label || place.name, {
            altitude: place.altitude || place.quota
          });
        }
      });
    }

    // 2. Storico raccolte giornaliere (qualsiasi luogo registrato)
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const luogo = h.luogo || h.zona || h.localita || h.area || h.comune || '';
        const sp = detectTruffleSpeciesFromText(h.specie || '');
        const noteAltMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const alt = Number.isFinite(Number(h.altitude))
          ? Number(h.altitude)
          : (noteAltMatch ? Number(noteAltMatch[1]) : Number(luoghiAltMap[luogo]));
        addArea(luogo, {
          grams: parseFloat(h.peso) || 0,
          speciesObj: sp,
          altitude: alt
        });
      });
    }

    // 3. Eventuali ricevute salvate
    const receipts = readJSON('ricevute_tartufi', []);
    if (Array.isArray(receipts)) {
      receipts.forEach((r) => {
        if (!r) return;
        const luogo = r.luogo || r.zona || r.provenienza || r.area || '';
        const sp = detectTruffleSpeciesFromText(r.specie || r.descrizione || '');
        addArea(luogo, { speciesObj: sp });
      });
    }

    // 4. Eventuali quote salvate nella mappa altitudini
    if (luoghiAltMap && typeof luoghiAltMap === 'object') {
      Object.entries(luoghiAltMap).forEach(([luogo, alt]) => {
        if (!luogo.toLowerCase().includes('posizione attuale gps')) {
          addArea(luogo, { altitude: Number(alt) });
        }
      });
    }

    // Completa le quote mancanti da luoghiAltMap anche per normalizzazione
    for (const [key, entry] of areaMap.entries()) {
      if (!Number.isFinite(entry.altitude)) {
        for (const [altKey, altVal] of Object.entries(luoghiAltMap)) {
          if (normalizeText(altKey) === key && Number.isFinite(Number(altVal))) {
            entry.altitude = Math.round(Number(altVal));
            break;
          }
        }
      }
    }

    return Array.from(areaMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  async function resolveGenericAreaCoordinates(areaName) {
    const cacheKey = `st_gen_area_coords_${normalizeText(areaName)}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    const provCode = extractProvinceCode(areaName);
    const provInfo = provCode ? PROVINCE_ITALIA[provCode] : null;
    const cleanQuery = areaName.replace(/\([A-Za-z]{2}\)/g, '').trim();

    if (navigator.onLine && cleanQuery) {
      try {
        const searchQuery = provInfo
          ? `${cleanQuery}, ${provInfo.name}, ${provInfo.region}, Italia`
          : `${cleanQuery}, Italia`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(searchQuery)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const results = await resp.json();
          if (Array.isArray(results) && results[0]) {
            const lat = Number(results[0].lat);
            const lng = Number(results[0].lon);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
              const res = { lat, lng };
              writeJSON(cacheKey, res);
              return res;
            }
          }
        }
      } catch {
        // fallback al centroide provinciale
      }
    }

    if (provInfo) {
      return { lat: provInfo.lat, lng: provInfo.lng };
    }

    return null;
  }

  async function getAllResolvedGenericAreas() {
    if (cachedGenericGeoList) return cachedGenericGeoList;

    const areas = collectAllGenericAreasFromStorage();
    const resolvedList = [];
    for (const area of areas) {
      const coords = await resolveGenericAreaCoordinates(area.name);
      if (coords) {
        resolvedList.push({
          ...area,
          lat: coords.lat,
          lng: coords.lng
        });
      }
    }
    cachedGenericGeoList = resolvedList;
    return resolvedList;
  }

  function suggestProfileByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function applyGenericAreaSelection(locationSelect, optionEl) {
    if (!optionEl) return;
    const areaName = optionEl.dataset.areaName || '';
    const areaAlt = Number(optionEl.dataset.areaAlt);
    const areaSpeciesId = optionEl.dataset.areaSpeciesId;

    const speciesSelect = document.getElementById('truffle-forecast-species');
    if (speciesSelect && areaSpeciesId !== '' && areaSpeciesId !== undefined) {
      if (speciesSelect.value !== String(areaSpeciesId)) {
        speciesSelect.value = String(areaSpeciesId);
      }
    }

    const altInput = document.getElementById('st-forecast-altitude-input');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const hintEl = document.getElementById('truffle-forecast-area-hint');
    const locId = optionEl.value;

    if (Number.isFinite(areaAlt) && areaAlt > 0) {
      const customMap = readJSON(CUSTOM_ALT_KEY, {});
      customMap[locId] = Math.round(areaAlt);
      writeJSON(CUSTOM_ALT_KEY, customMap);

      if (altInput) {
        altInput.dataset.boundLoc = locId;
        altInput.value = String(Math.round(areaAlt));
      }

      const suggestedProfile = suggestProfileByAltitude(areaAlt);
      if (areaSelect && suggestedProfile) {
        areaSelect.value = suggestedProfile;
      }

      if (hintEl && areaSelect) {
        const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
        hintEl.innerHTML = `⛰️ Area generica <strong>${areaName}</strong> (${Math.round(areaAlt)} m s.l.m.) → profilo: <strong>${profileLabel}</strong>`;
        hintEl.style.display = 'block';
      }
    }
  }

  async function filterForecastLocationSelect() {
    if (isSyncing) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readJSON('poi_list', []);
    const customAltMap = readJSON(CUSTOM_ALT_KEY, {});
    const genericAreas = await getAllResolvedGenericAreas();

    const truffleItems = [];
    const nameCounts = {};

    pois.forEach((poi, originalIndex) => {
      const speciesObj = getRecognizedPoiSpecies(poi);
      if (!speciesObj) return;
      const baseName = cleanPoiBaseName(poi.note);
      const normKey = normalizeText(baseName);
      nameCounts[normKey] = (nameCounts[normKey] || 0) + 1;
      truffleItems.push({
        poi,
        originalIndex,
        speciesObj,
        baseName,
        normKey
      });
    });

    const signatureParts = [
      genericAreas.map((g) => `${g.name}:${g.altitude || ''}:${g.lastSpecies ? g.lastSpecies.id : ''}`).join('|'),
      truffleItems.map((item) => {
        const alt = Number.isFinite(Number(item.poi.altitude))
          ? Math.round(Number(item.poi.altitude))
          : (Number.isFinite(Number(customAltMap[`poi_${item.originalIndex}`]))
            ? Math.round(Number(customAltMap[`poi_${item.originalIndex}`]))
            : '');
        return `${item.originalIndex}:${item.baseName}:${item.speciesObj.id}:${alt}`;
      }).join('|')
    ];
    const signature = signatureParts.join('||');

    if (locationSelect.dataset.trufflePoiSignature === signature) {
      return;
    }

    isSyncing = true;
    try {
      const previousValue = locationSelect.value;
      const gpsOption = Array.from(locationSelect.options).find((opt) => opt.value === 'current_gps')
        || Array.from(locationSelect.options)[0];

      locationSelect.innerHTML = '';

      if (gpsOption) {
        locationSelect.appendChild(gpsOption);
      }

      // 1. ALL'INIZIO DELL'ELENCO: Aree generiche / Luoghi di ritrovamento (dinamici da tutta Italia)
      if (genericAreas.length > 0) {
        const genericGroup = document.createElement('optgroup');
        genericGroup.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `${GENERIC_AREA_PREFIX}${area.name}`;
          opt.dataset.lat = String(area.lat);
          opt.dataset.lng = String(area.lng);
          opt.dataset.areaName = area.name;
          if (Number.isFinite(area.altitude)) {
            opt.dataset.areaAlt = String(area.altitude);
          }
          if (area.lastSpecies) {
            opt.dataset.areaSpeciesId = String(area.lastSpecies.id);
          }

          const details = [];
          if (area.lastSpecies) details.push(area.lastSpecies.short);
          if (Number.isFinite(area.altitude)) details.push(`${area.altitude}m`);
          if (area.totalGrams > 0) details.push(`${Math.round(area.totalGrams)}g`);

          opt.textContent = details.length > 0
            ? `🗺️ ${area.name} · ${details.join(' · ')}`
            : `🗺️ ${area.name}`;
          genericGroup.appendChild(opt);
        });

        locationSelect.appendChild(genericGroup);
      }

      // 2. A SEGUIRE: Postazioni GPS tartufaie mappate
      if (truffleItems.length > 0) {
        const poiGroup = document.createElement('optgroup');
        poiGroup.label = '📍 Postazioni Tartufaie Mappate';

        const occurrenceIndex = {};
        truffleItems.forEach((item) => {
          const { poi, originalIndex, speciesObj, baseName, normKey } = item;
          const opt = document.createElement('option');
          opt.value = `poi_${originalIndex}`;
          opt.dataset.lat = String(poi.lat);
          opt.dataset.lng = String(poi.lng);

          occurrenceIndex[normKey] = (occurrenceIndex[normKey] || 0) + 1;
          const hasDuplicates = nameCounts[normKey] > 1;
          const indexSuffix = hasDuplicates ? ` #${occurrenceIndex[normKey]}` : '';

          const savedAlt = Number.isFinite(Number(poi.altitude))
            ? Math.round(Number(poi.altitude))
            : (Number.isFinite(Number(customAltMap[`poi_${originalIndex}`]))
              ? Math.round(Number(customAltMap[`poi_${originalIndex}`]))
              : null);

          const coordHint = hasDuplicates
            ? ` · ${Number(poi.lat).toFixed(3)}, ${Number(poi.lng).toFixed(3)}`
            : '';
          const altSuffix = savedAlt !== null ? ` · ${savedAlt}m` : '';

          opt.textContent = `📍 ${baseName}${indexSuffix} · ${speciesObj.short}${coordHint}${altSuffix}`;
          poiGroup.appendChild(opt);
        });

        locationSelect.appendChild(poiGroup);
      }

      const stillExists = Array.from(locationSelect.options).some((opt) => opt.value === previousValue);
      if (stillExists) {
        locationSelect.value = previousValue;
      } else if (locationSelect.options.length > 0) {
        locationSelect.selectedIndex = 0;
        locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }

      locationSelect.dataset.trufflePoiSignature = signature;

      if (!locationSelect.dataset.genericListenerAttached) {
        locationSelect.dataset.genericListenerAttached = 'true';
        locationSelect.addEventListener('change', () => {
          const selOpt = locationSelect.selectedOptions[0];
          if (selOpt && String(selOpt.value || '').startsWith(GENERIC_AREA_PREFIX)) {
            applyGenericAreaSelection(locationSelect, selOpt);
          }
        });
      }
    } finally {
      isSyncing = false;
    }
  }

  function invalidateGenericCache() {
    cachedGenericGeoList = null;
  }

  function init() {
    filterForecastLocationSelect();

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action="saveRaccoltaGiornaliera"]');
      if (btn) {
        setTimeout(() => {
          invalidateGenericCache();
          filterForecastLocationSelect();
        }, 250);
      }
      setTimeout(filterForecastLocationSelect, 140);
    }, true);

    const observer = new MutationObserver(() => {
      filterForecastLocationSelect();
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
