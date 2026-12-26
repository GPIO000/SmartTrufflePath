/**
 * SmartTrufflePath - Filtro Tartufaie & Aree Generiche per Previsione Uscita Tartufi (v7 - Selezionabili su Android WebView)
 * Risolve il problema per cui le <option> ricostruite con value="area_..." venivano ignorate dal listener nativo
 * dell'app (che si aspetta "current_gps" oppure "poi_<indice>") e blocca qualsiasi sovrascrittura del select
 * mentre il menu nativo Android è aperto (focus).
 *
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const REG_LUOGHI_CACHE_KEY = 'smarttruffle_reg_luoghi_cache';
  const SYNTHETIC_AREA_PREFIX = 'st_area_';

  const PROVINCE_CENTROIDS = {
    AG: { name: 'agrigento', lat: 37.3111, lng: 13.5765 },
    AL: { name: 'alessandria', lat: 44.9122, lng: 8.6153 },
    AN: { name: 'ancona', lat: 43.6158, lng: 13.5189 },
    AO: { name: 'aosta', lat: 45.7376, lng: 7.3201 },
    AP: { name: 'ascoli piceno', lat: 42.8537, lng: 13.5749 },
    AQ: { name: 'aquila', lat: 42.3498, lng: 13.3995 },
    AR: { name: 'arezzo', lat: 43.4633, lng: 11.8796 },
    AT: { name: 'asti', lat: 44.9008, lng: 8.2064 },
    AV: { name: 'avellino', lat: 40.9142, lng: 14.7906 },
    BA: { name: 'bari', lat: 41.1171, lng: 16.8719 },
    BG: { name: 'bergamo', lat: 45.6983, lng: 9.6773 },
    BI: { name: 'biella', lat: 45.5628, lng: 8.0583 },
    BL: { name: 'belluno', lat: 46.1425, lng: 12.2167 },
    BN: { name: 'benevento', lat: 41.1297, lng: 14.7826 },
    BO: { name: 'bologna', lat: 44.4949, lng: 11.3426 },
    BR: { name: 'brindisi', lat: 40.6327, lng: 17.9418 },
    BS: { name: 'brescia', lat: 45.5416, lng: 10.2118 },
    BT: { name: 'barletta', lat: 41.3143, lng: 16.2817 },
    BZ: { name: 'bolzano', lat: 46.4983, lng: 11.3548 },
    CA: { name: 'cagliari', lat: 39.2238, lng: 9.1217 },
    CB: { name: 'campobasso', lat: 41.5603, lng: 14.6627 },
    CE: { name: 'caserta', lat: 41.2550, lng: 14.3250 },
    CH: { name: 'chieti', lat: 42.3512, lng: 14.1675 },
    CL: { name: 'caltanissetta', lat: 37.4901, lng: 14.0629 },
    CN: { name: 'cuneo', lat: 44.3845, lng: 7.5427 },
    CO: { name: 'como', lat: 45.8081, lng: 9.0852 },
    CR: { name: 'cremona', lat: 45.1332, lng: 10.0227 },
    CS: { name: 'cosenza', lat: 39.2982, lng: 16.2531 },
    CT: { name: 'catania', lat: 37.5079, lng: 15.0830 },
    CZ: { name: 'catanzaro', lat: 38.9098, lng: 16.5877 },
    EN: { name: 'enna', lat: 37.5676, lng: 14.2795 },
    FC: { name: 'forli cesena', lat: 44.2227, lng: 12.0407 },
    FE: { name: 'ferrara', lat: 44.8381, lng: 11.6198 },
    FG: { name: 'foggia', lat: 41.4622, lng: 15.5446 },
    FI: { name: 'firenze', lat: 43.7696, lng: 11.2558 },
    FM: { name: 'fermo', lat: 43.1606, lng: 13.7184 },
    FR: { name: 'frosinone', lat: 41.6396, lng: 13.3426 },
    GE: { name: 'genova', lat: 44.4056, lng: 8.9463 },
    GO: { name: 'gorizia', lat: 45.9415, lng: 13.6221 },
    GR: { name: 'grosseto', lat: 42.7635, lng: 11.1124 },
    IM: { name: 'imperia', lat: 43.8896, lng: 8.0395 },
    IS: { name: 'isernia', lat: 41.5960, lng: 14.2331 },
    KR: { name: 'crotone', lat: 39.0808, lng: 17.1271 },
    LC: { name: 'lecco', lat: 45.8566, lng: 9.3977 },
    LE: { name: 'lecce', lat: 40.3515, lng: 18.1750 },
    LI: { name: 'livorno', lat: 43.5485, lng: 10.3106 },
    LO: { name: 'lodi', lat: 45.3097, lng: 9.5037 },
    LT: { name: 'latina', lat: 41.4676, lng: 12.9037 },
    LU: { name: 'lucca', lat: 43.8429, lng: 10.5027 },
    MB: { name: 'monza', lat: 45.5845, lng: 9.2744 },
    MC: { name: 'macerata', lat: 43.2989, lng: 13.4534 },
    ME: { name: 'messina', lat: 38.1938, lng: 15.5540 },
    MI: { name: 'milano', lat: 45.4642, lng: 9.1900 },
    MN: { name: 'mantova', lat: 45.1564, lng: 10.7914 },
    MO: { name: 'modena', lat: 44.6471, lng: 10.9252 },
    MS: { name: 'massa carrara', lat: 44.0354, lng: 10.1410 },
    MT: { name: 'matera', lat: 40.6663, lng: 16.6043 },
    NA: { name: 'napoli', lat: 40.8518, lng: 14.2681 },
    NO: { name: 'novara', lat: 45.4469, lng: 8.6222 },
    NU: { name: 'nuoro', lat: 40.3210, lng: 9.3311 },
    OR: { name: 'oristano', lat: 39.9062, lng: 8.5884 },
    PA: { name: 'palermo', lat: 38.1157, lng: 13.3615 },
    PC: { name: 'piacenza', lat: 45.0526, lng: 9.6930 },
    PD: { name: 'padova', lat: 45.4064, lng: 11.8768 },
    PE: { name: 'pescara', lat: 42.3500, lng: 14.0100 },
    PG: { name: 'perugia', lat: 43.1107, lng: 12.3908 },
    PI: { name: 'pisa', lat: 43.7228, lng: 10.4017 },
    PN: { name: 'pordenone', lat: 45.9626, lng: 12.6563 },
    PO: { name: 'prato', lat: 43.8777, lng: 11.1022 },
    PR: { name: 'parma', lat: 44.8015, lng: 10.3279 },
    PT: { name: 'pistoia', lat: 43.9303, lng: 10.9079 },
    PU: { name: 'pesaro urbino', lat: 43.9102, lng: 12.9133 },
    PV: { name: 'pavia', lat: 45.1847, lng: 9.1582 },
    PZ: { name: 'potenza', lat: 40.6404, lng: 15.8056 },
    RA: { name: 'ravenna', lat: 44.4184, lng: 12.2035 },
    RC: { name: 'reggio calabria', lat: 38.1113, lng: 15.6473 },
    RE: { name: 'reggio emilia', lat: 44.6989, lng: 10.6297 },
    RG: { name: 'ragusa', lat: 36.9269, lng: 14.7255 },
    RI: { name: 'rieti', lat: 42.4045, lng: 12.8567 },
    RM: { name: 'roma', lat: 41.9028, lng: 12.4964 },
    RN: { name: 'rimini', lat: 44.0678, lng: 12.5695 },
    RO: { name: 'rovigo', lat: 45.0703, lng: 11.7898 },
    SA: { name: 'salerno', lat: 40.6824, lng: 14.7681 },
    SI: { name: 'siena', lat: 43.3188, lng: 11.3308 },
    SO: { name: 'sondrio', lat: 46.1699, lng: 9.8787 },
    SP: { name: 'la spezia', lat: 44.1025, lng: 9.8241 },
    SR: { name: 'siracusa', lat: 37.0755, lng: 15.2866 },
    SS: { name: 'sassari', lat: 40.7259, lng: 8.5557 },
    SU: { name: 'sud sardegna', lat: 39.3000, lng: 8.9500 },
    SV: { name: 'savona', lat: 44.3091, lng: 8.4772 },
    TA: { name: 'taranto', lat: 40.4644, lng: 17.2470 },
    TE: { name: 'teramo', lat: 42.6589, lng: 13.7044 },
    TN: { name: 'trento', lat: 46.0748, lng: 11.1217 },
    TO: { name: 'torino', lat: 45.0703, lng: 7.6869 },
    TP: { name: 'trapani', lat: 38.0174, lng: 12.5365 },
    TR: { name: 'terni', lat: 42.5636, lng: 12.6427 },
    TS: { name: 'trieste', lat: 45.6495, lng: 13.7768 },
    TV: { name: 'treviso', lat: 45.6669, lng: 12.2430 },
    UD: { name: 'udine', lat: 46.0711, lng: 13.2346 },
    VA: { name: 'varese', lat: 45.8206, lng: 8.8251 },
    VB: { name: 'verbano cusio ossola', lat: 46.1390, lng: 8.2720 },
    VC: { name: 'vercelli', lat: 45.3202, lng: 8.4186 },
    VE: { name: 'venezia', lat: 45.4408, lng: 12.3155 },
    VI: { name: 'vicenza', lat: 45.5455, lng: 11.5354 },
    VR: { name: 'verona', lat: 45.4384, lng: 10.9916 },
    VT: { name: 'viterbo', lat: 42.4207, lng: 12.1077 },
    VV: { name: 'vibo valentia', lat: 38.6759, lng: 16.1000 }
  };

  const SPECIES_BADGE_CODES = new Set(['BP', 'NP', 'NL', 'BR', 'MO', 'SE', 'UN', 'BM', 'NM', 'NO']);

  const TRUFFLE_SPECIES_RULES = [
    { id: 0, label: 'Bianco Pregiato', tokens: ['[Tartufo Bianco Pregiato]', '[Tartufo Bianco]', 'BP'], keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, label: 'Nero Pregiato', tokens: ['[Tartufo Nero Pregiato]', '[Tartufo Nero]', 'NP'], keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, label: 'Nero Liscio', tokens: ['[Tartufo Nero Liscio]', 'NL'], keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, label: 'Nero Brumale', tokens: ['[Tartufo Nero Brumale]', 'BR'], keywords: ['brumale', 'invernale'] },
    { id: 4, label: 'Brumale Moscato', tokens: ['[Tartufo Brumale Moscato]', 'MO'], keywords: ['moschatum', 'moscato'] },
    { id: 5, label: 'Scorzone Estivo', tokens: ['[Tartufo Scorzone]', 'SE'], keywords: ['aestivum', 'scorzone'] },
    { id: 6, label: 'Uncinato', tokens: ['[Tartufo Uncinato]', 'UN'], keywords: ['uncinatum', 'uncinato'] },
    { id: 7, label: 'Bianchetto', tokens: ['[Tartufo Bianchetto]', 'BM'], keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, label: 'Nero Ordinario', tokens: ['[Tartufo Nero Ordinario]', 'NM'], keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  let scheduleTimer = null;
  let lastSelectSignature = '';
  let lastSelectedValue = '';
  let lastSelectedLabel = '';
  let isSelectFocused = false;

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

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const parenMatches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (parenMatches && parenMatches.length > 0) {
      for (const match of parenMatches) {
        const code = match.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_CENTROIDS[code] && !SPECIES_BADGE_CODES.has(code)) {
          return code;
        }
      }
    }

    const norm = normalizeText(geoPart);
    const provMatch = norm.match(/provincia di ([a-z\s]+)/);
    if (provMatch && provMatch[1]) {
      const cand = provMatch[1].trim();
      for (const [code, info] of Object.entries(PROVINCE_CENTROIDS)) {
        if (cand.startsWith(info.name) || info.name.startsWith(cand.split(' ')[0])) {
          return code;
        }
      }
    }

    for (const [code, info] of Object.entries(PROVINCE_CENTROIDS)) {
      if (norm.includes(info.name)) return code;
    }
    return null;
  }

  function getAreaCanonicalKey(text) {
    const base = String(text || '')
      .split('—')[0]
      .split(' - ')[0]
      .split('·')[0]
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
    return normalizeText(base);
  }

  function suggestProfileIdByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function detectSpeciesFromPoi(poi) {
    if (!poi) return null;
    const marker = String(poi.marker || '').trim();
    const note = String(poi.note || '').trim();
    const combined = `${marker} ${note}`;

    for (const rule of TRUFFLE_SPECIES_RULES) {
      if (rule.tokens.some((tok) => marker === tok || combined.includes(tok))) {
        return rule;
      }
    }

    const norm = normalizeText(combined);
    if (!norm) return null;
    for (const rule of TRUFFLE_SPECIES_RULES) {
      if (rule.keywords.some((kw) => norm.includes(kw))) {
        return rule;
      }
    }
    return null;
  }

  function detectSpeciesFromText(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    for (const rule of TRUFFLE_SPECIES_RULES) {
      if (rule.tokens.some((tok) => raw.includes(tok))) return rule;
    }
    const norm = normalizeText(raw);
    for (const rule of TRUFFLE_SPECIES_RULES) {
      if (rule.keywords.some((kw) => norm.includes(kw))) return rule;
    }
    return null;
  }

  function cleanPoiBaseName(note) {
    let text = String(note || '').trim();
    for (const rule of TRUFFLE_SPECIES_RULES) {
      for (const tok of rule.tokens) {
        if (tok.startsWith('[')) {
          text = text.split(tok).join(' ');
        }
      }
    }
    text = text.replace(/\[[^\]]+\]/g, ' ').replace(/\s+/g, ' ').trim();
    while (text.startsWith('-') || text.startsWith('—') || text.startsWith(':')) {
      text = text.slice(1).trim();
    }
    return text || 'Tartufaia';
  }

  function syncRegLuogoSelectCache() {
    const regSelect = document.getElementById('reg-luogo');
    if (!regSelect) return;

    const cached = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const merged = new Set(Array.isArray(cached) ? cached : []);
    let changed = false;

    Array.from(regSelect.options || []).forEach((opt) => {
      const val = (opt.value || '').trim();
      const txt = (opt.textContent || '').trim();
      const candidate = val && val !== '__altro__' ? val : txt;
      if (
        candidate &&
        candidate !== '__altro__' &&
        !candidate.toLowerCase().includes('seleziona') &&
        !candidate.toLowerCase().includes('altro')
      ) {
        if (!merged.has(candidate)) {
          merged.add(candidate);
          changed = true;
        }
      }
    });

    if (changed) {
      writeJSON(REG_LUOGHI_CACHE_KEY, Array.from(merged));
    }
  }

  function collectGenericAreas(pois) {
    const poiKeys = new Set();
    (pois || []).forEach((poi) => {
      const lat = Number(poi?.lat);
      const lng = Number(poi?.lng);
      const type = String(poi?.type || '').trim().toLowerCase();
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || type === 'auto' || type === 'sos') return;
      const key = getAreaCanonicalKey(cleanPoiBaseName(poi.note));
      if (key) poiKeys.add(key);
    });

    const areasMap = new Map();
    const luoghiCustom = readJSON('luoghi_raccolta_custom', []);
    const cachedRegLuoghi = readJSON(REG_LUOGHI_CACHE_KEY, []);
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const receipts = readJSON('ricevute_tartufi', []);
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});

    const registerCandidate = (rawName, extraData = {}) => {
      const cleaned = String(rawName || '')
        .replace(/\[[^\]]+\]/g, '')
        .trim();
      if (!cleaned || cleaned === '__altro__') return;
      if (cleaned.toLowerCase().includes('posizione attuale gps')) return;
      if (cleaned.toLowerCase().includes('seleziona')) return;

      const canonKey = getAreaCanonicalKey(cleaned);
      if (!canonKey || poiKeys.has(canonKey)) return;

      const existing = areasMap.get(canonKey) || {
        key: canonKey,
        name: cleaned,
        provCode: extractProvinceCode(cleaned),
        altitude: null,
        speciesRule: null,
        totalGrams: 0
      };

      const candProv = extractProvinceCode(cleaned);
      if (!existing.provCode && candProv) {
        existing.provCode = candProv;
        existing.name = cleaned;
      } else if (cleaned.length > existing.name.length && candProv) {
        existing.name = cleaned;
      }

      if (Number.isFinite(Number(extraData.altitude))) {
        existing.altitude = Math.round(Number(extraData.altitude));
      } else if (existing.altitude === null && Number.isFinite(Number(altMap[cleaned]))) {
        existing.altitude = Math.round(Number(altMap[cleaned]));
      }

      if (extraData.speciesRule) {
        existing.speciesRule = extraData.speciesRule;
      }

      if (Number.isFinite(Number(extraData.grams)) && Number(extraData.grams) > 0) {
        existing.totalGrams += Number(extraData.grams);
      }

      areasMap.set(canonKey, existing);
    };

    if (Array.isArray(luoghiCustom)) {
      luoghiCustom.forEach((item) => {
        const name = typeof item === 'string' ? item : (item?.luogo || item?.nome || item?.name || '');
        registerCandidate(name);
      });
    }

    if (Array.isArray(cachedRegLuoghi)) {
      cachedRegLuoghi.forEach((name) => registerCandidate(name));
    }

    if (Array.isArray(harvestHistory)) {
      harvestHistory.forEach((h) => {
        if (!h) return;
        const areaName = h.luogo || h.zona || h.localita || h.area || '';
        const noteMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const alt = Number.isFinite(Number(h.altitude))
          ? Number(h.altitude)
          : (noteMatch ? Number(noteMatch[1]) : null);
        registerCandidate(areaName, {
          altitude: alt,
          speciesRule: detectSpeciesFromText(h.specie || ''),
          grams: parseFloat(h.peso) || 0
        });
      });
    }

    if (Array.isArray(receipts)) {
      receipts.forEach((r) => {
        if (!r) return;
        const areaName = r.luogo || r.zona || r.provenienza || '';
        registerCandidate(areaName, {
          speciesRule: detectSpeciesFromText(r.specie || '')
        });
      });
    }

    Object.entries(altMap).forEach(([luogoKey, altVal]) => {
      if (extractProvinceCode(luogoKey)) {
        registerCandidate(luogoKey, { altitude: Number(altVal) });
      }
    });

    return Array.from(areasMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  /**
   * Mantiene sincronizzata un'ombra virtuale in poi_list solo quando l'utente seleziona un'area generica,
   * oppure risolve le coordinate reali dell'area per aggiornare la previsione nativa senza errori.
   */
  async function resolveAreaCoordinates(area) {
    const cacheKey = `st_area_geo_${area.key}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return cached;
    }

    if (navigator.onLine) {
      try {
        const cleanQuery = area.name.replace(/\([A-Za-z]{2}\)/g, '').trim();
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(cleanQuery)}`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const arr = await resp.json();
          if (Array.isArray(arr) && arr[0]) {
            const lat = Number(arr[0].lat);
            const lng = Number(arr[0].lon);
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

    if (area.provCode && PROVINCE_CENTROIDS[area.provCode]) {
      return {
        lat: PROVINCE_CENTROIDS[area.provCode].lat,
        lng: PROVINCE_CENTROIDS[area.provCode].lng
      };
    }

    const gpsSaved = readJSON('gps_last_known_position', null);
    if (gpsSaved && Number.isFinite(Number(gpsSaved.lat)) && Number.isFinite(Number(gpsSaved.lng))) {
      return { lat: Number(gpsSaved.lat), lng: Number(gpsSaved.lng) };
    }

    return { lat: 41.2550, lng: 14.3250 };
  }

  function applyAltitudeAndSpeciesToUI(areaId, areaObj) {
    const altInput = document.getElementById('st-forecast-altitude-input');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const hintEl = document.getElementById('truffle-forecast-area-hint');
    const speciesSelect = document.getElementById('truffle-forecast-species');

    if (Number.isFinite(areaObj.altitude)) {
      const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customMap[areaId] = areaObj.altitude;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);

      if (altInput) {
        altInput.value = String(areaObj.altitude);
        altInput.dataset.boundLoc = areaId;
      }

      const suggestedProfile = suggestProfileIdByAltitude(areaObj.altitude);
      if (areaSelect && suggestedProfile && areaSelect.value !== suggestedProfile) {
        areaSelect.value = suggestedProfile;
        localStorage.setItem(`truffle_area_manual_${areaId}`, 'true');
      }

      if (hintEl && areaSelect) {
        const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
        hintEl.dataset.customAltApplied = `${areaId}:${areaObj.altitude}`;
        hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${areaObj.altitude} m s.l.m.</strong> → profilo: <strong>${profileLabel}</strong>`;
        hintEl.style.display = 'block';
      }
    }

    if (areaObj.speciesRule && speciesSelect) {
      const targetStr = String(areaObj.speciesRule.id);
      const hasOpt = Array.from(speciesSelect.options || []).some((o) => o.value === targetStr);
      if (hasOpt && speciesSelect.value !== targetStr) {
        speciesSelect.value = targetStr;
      }
    }
  }

  /**
   * Per rendere le Aree Generiche 100% selezionabili anche su Android WebView e compatibili
   * con il motore nativo dell'app, ciascuna area viene associata a un indice poi virtuale
   * temporaneo oppure gestita tramite l'evento change sul select.
   */
  async function handleGenericAreaSelection(locationSelect, areaObj) {
    const coords = await resolveAreaCoordinates(areaObj);
    const areaId = `${SYNTHETIC_AREA_PREFIX}${areaObj.key}`;

    // Salva le coordinate dell'area generica in una chiave dedicata letta dall'app o dal GPS di fallback
    writeJSON('st_selected_generic_area', {
      id: areaId,
      name: areaObj.name,
      lat: coords.lat,
      lng: coords.lng,
      altitude: areaObj.altitude
    });

    applyAltitudeAndSpeciesToUI(areaId, areaObj);

    const areaSelect = document.getElementById('truffle-forecast-area');
    if (areaSelect) {
      areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const speciesSelect = document.getElementById('truffle-forecast-species');
    if (speciesSelect) {
      speciesSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function filterTruffleForecastLocations() {
    syncRegLuogoSelectCache();

    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    // Non toccare mai il select mentre il menu nativo Android è aperto!
    if (isSelectFocused || document.activeElement === locationSelect) return;

    const pois = readJSON('poi_list', []);
    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    const genericAreas = collectGenericAreas(pois);

    const truffleItems = [];
    const nameCounts = {};

    pois.forEach((poi, index) => {
      if (!poi) return;
      const lat = Number(poi.lat);
      const lng = Number(poi.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const poiType = String(poi.type || '').trim().toLowerCase();
      if (poiType === 'auto' || poiType === 'sos') return;

      const speciesRule = detectSpeciesFromPoi(poi);
      if (!speciesRule) return;

      const baseName = cleanPoiBaseName(poi.note);
      const normName = normalizeText(baseName);
      nameCounts[normName] = (nameCounts[normName] || 0) + 1;

      const savedAlt = Number.isFinite(Number(poi.altitude))
        ? Math.round(Number(poi.altitude))
        : (Number.isFinite(Number(customAltMap[`poi_${index}`])) ? Math.round(Number(customAltMap[`poi_${index}`])) : null);

      truffleItems.push({
        index,
        baseName,
        normName,
        speciesLabel: speciesRule.label,
        lat,
        lng,
        altitude: savedAlt
      });
    });

    const signature = JSON.stringify({
      areas: genericAreas.map((a) => `${a.key}:${a.altitude}:${a.totalGrams}`),
      items: truffleItems.map((t) => `${t.index}:${t.normName}:${t.speciesLabel}:${t.altitude}`)
    });

    if (locationSelect.dataset.filteredSig === signature && lastSelectSignature === signature) {
      return;
    }

    const currentVal = locationSelect.value || lastSelectedValue || 'current_gps';
    const currentText = locationSelect.selectedOptions?.[0]?.textContent || lastSelectedLabel || '';

    const frag = document.createDocumentFragment();

    const gpsOpt = document.createElement('option');
    gpsOpt.value = 'current_gps';
    gpsOpt.textContent = '📍 Posizione attuale GPS';
    frag.appendChild(gpsOpt);

    const areaLookup = new Map();
    if (genericAreas.length > 0) {
      const areaGroup = document.createElement('optgroup');
      areaGroup.label = '🗺️ Aree Generiche / Luoghi Ritrovamento';

      genericAreas.forEach((area) => {
        const optValue = `${SYNTHETIC_AREA_PREFIX}${area.key}`;
        areaLookup.set(optValue, area);

        const opt = document.createElement('option');
        opt.value = optValue;
        const details = [];
        if (area.speciesRule) details.push(area.speciesRule.label);
        if (Number.isFinite(area.altitude)) details.push(`${area.altitude}m`);
        if (area.totalGrams > 0) details.push(`${Math.round(area.totalGrams)}g`);
        opt.textContent = details.length > 0
          ? `🗺️ ${area.name} · ${details.join(' · ')}`
          : `🗺️ ${area.name}`;
        areaGroup.appendChild(opt);
      });

      frag.appendChild(areaGroup);
    }

    if (truffleItems.length > 0) {
      const poiGroup = document.createElement('optgroup');
      poiGroup.label = '📍 Postazioni Tartufaie Mappate';
      const seenSoFar = {};

      truffleItems.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = `poi_${item.index}`;
        seenSoFar[item.normName] = (seenSoFar[item.normName] || 0) + 1;
        const isDuplicateName = nameCounts[item.normName] > 1;
        const dupTag = isDuplicateName ? ` #${seenSoFar[item.normName]}` : '';
        const coordTag = isDuplicateName ? ` (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})` : '';
        const altTag = Number.isFinite(item.altitude) ? ` · ${item.altitude}m` : '';
        opt.textContent = `📍 ${item.baseName}${dupTag} · ${item.speciesLabel}${altTag}${coordTag}`;
        poiGroup.appendChild(opt);
      });

      frag.appendChild(poiGroup);
    }

    locationSelect.innerHTML = '';
    locationSelect.appendChild(frag);
    locationSelect.dataset.filteredSig = signature;
    lastSelectSignature = signature;

    const allOpts = Array.from(locationSelect.options);
    const exactMatch = allOpts.find((o) => o.value === currentVal);
    if (exactMatch) {
      locationSelect.value = currentVal;
    } else if (currentText) {
      const textMatch = allOpts.find((o) => o.textContent === currentText);
      locationSelect.value = textMatch ? textMatch.value : 'current_gps';
    } else {
      locationSelect.value = 'current_gps';
    }

    if (!locationSelect.dataset.areaListenerAttached) {
      locationSelect.dataset.areaListenerAttached = 'true';

      locationSelect.addEventListener('focus', () => {
        isSelectFocused = true;
      });
      locationSelect.addEventListener('touchstart', () => {
        isSelectFocused = true;
      }, { passive: true });
      locationSelect.addEventListener('blur', () => {
        setTimeout(() => {
          isSelectFocused = false;
        }, 250);
      });

      locationSelect.addEventListener('change', () => {
        isSelectFocused = false;
        const chosenVal = locationSelect.value;
        lastSelectedValue = chosenVal;
        lastSelectedLabel = locationSelect.selectedOptions?.[0]?.textContent || '';

        if (chosenVal && chosenVal.startsWith(SYNTHETIC_AREA_PREFIX)) {
          const latestAreas = collectGenericAreas(readJSON('poi_list', []));
          const chosenKey = chosenVal.slice(SYNTHETIC_AREA_PREFIX.length);
          const matchedArea = latestAreas.find((a) => a.key === chosenKey);
          if (matchedArea) {
            handleGenericAreaSelection(locationSelect, matchedArea);
          }
        }
      });
    }
  }

  function scheduleRun(delayMs = 150) {
    if (scheduleTimer) clearTimeout(scheduleTimer);
    scheduleTimer = setTimeout(() => {
      scheduleTimer = null;
      filterTruffleForecastLocations();
    }, delayMs);
  }

  function init() {
    filterTruffleForecastLocations();
    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') return;
      scheduleRun(120);
    }, true);
    document.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') return;
      scheduleRun(180);
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
