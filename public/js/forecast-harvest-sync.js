(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const STYLE_ID = 'smarttruffle-forecast-sync-style';

  const CSS = `
    .st-altitude-box {
      margin-top: 10px;
      padding: 10px 12px;
      background: rgba(20, 28, 21, 0.85);
      border: 1px solid #344636;
      border-radius: 12px;
    }

    .st-altitude-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 6px;
    }

    .st-altitude-row input {
      flex: 1;
      min-width: 0;
      margin: 0 !important;
    }

    .st-altitude-save-btn {
      background: linear-gradient(180deg, #5c7c54 0%, #4a6643 100%);
      border: 1px solid rgba(230, 184, 58, 0.45);
      border-radius: 11px;
      color: #ffffff;
      font-size: 0.8rem;
      font-weight: 600;
      padding: 8px 12px;
      white-space: nowrap;
      cursor: pointer;
    }

    .st-auto-harvest-badge {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 10px;
      padding: 8px 11px;
      border-radius: 10px;
      background: rgba(75, 110, 66, 0.24);
      border: 1px solid rgba(230, 184, 58, 0.45);
      color: #f3f6f3;
      font-size: 0.8rem;
    }

    .st-auto-harvest-badge strong {
      color: #e6b83a;
    }

    .st-feedback-btn-active {
      outline: 2px solid #e6b83a !important;
      box-shadow: 0 0 0 2px rgba(230, 184, 58, 0.35), 0 4px 12px rgba(0, 0, 0, 0.35) !important;
      font-weight: 700 !important;
    }

    .st-dove-meteo-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 8px 0;
    }

    .st-dove-pill {
      padding: 3px 8px;
      border-radius: 8px;
      background: rgba(20, 28, 21, 0.9);
      border: 1px solid #344636;
      color: #cbd5cb;
      font-size: 0.74rem;
    }

    .st-species-inline-row {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      color: #e6b83a;
      margin: 5px 0;
    }
  `;

  const PROVINCE_ITALIA = {
    AG: { name: 'agrigento', region: 'Sicilia' },
    AL: { name: 'alessandria', region: 'Piemonte' },
    AN: { name: 'ancona', region: 'Marche' },
    AO: { name: 'aosta', region: "Valle d'Aosta" },
    AP: { name: 'ascoli piceno', region: 'Marche' },
    AQ: { name: 'aquila', region: 'Abruzzo' },
    AR: { name: 'arezzo', region: 'Toscana' },
    AT: { name: 'asti', region: 'Piemonte' },
    AV: { name: 'avellino', region: 'Campania' },
    BA: { name: 'bari', region: 'Puglia' },
    BG: { name: 'bergamo', region: 'Lombardia' },
    BI: { name: 'biella', region: 'Piemonte' },
    BL: { name: 'belluno', region: 'Veneto' },
    BN: { name: 'benevento', region: 'Campania' },
    BO: { name: 'bologna', region: 'Emilia-Romagna' },
    BR: { name: 'brindisi', region: 'Puglia' },
    BS: { name: 'brescia', region: 'Lombardia' },
    BT: { name: 'barletta', region: 'Puglia' },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige' },
    CA: { name: 'cagliari', region: 'Sardegna' },
    CB: { name: 'campobasso', region: 'Molise' },
    CE: { name: 'caserta', region: 'Campania' },
    CH: { name: 'chieti', region: 'Abruzzo' },
    CL: { name: 'caltanissetta', region: 'Sicilia' },
    CN: { name: 'cuneo', region: 'Piemonte' },
    CO: { name: 'como', region: 'Lombardia' },
    CR: { name: 'cremona', region: 'Lombardia' },
    CS: { name: 'cosenza', region: 'Calabria' },
    CT: { name: 'catania', region: 'Sicilia' },
    CZ: { name: 'catanzaro', region: 'Calabria' },
    EN: { name: 'enna', region: 'Sicilia' },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna' },
    FE: { name: 'ferrara', region: 'Emilia-Romagna' },
    FG: { name: 'foggia', region: 'Puglia' },
    FI: { name: 'firenze', region: 'Toscana' },
    FM: { name: 'fermo', region: 'Marche' },
    FR: { name: 'frosinone', region: 'Lazio' },
    GE: { name: 'genova', region: 'Liguria' },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia' },
    GR: { name: 'grosseto', region: 'Toscana' },
    IM: { name: 'imperia', region: 'Liguria' },
    IS: { name: 'isernia', region: 'Molise' },
    KR: { name: 'crotone', region: 'Calabria' },
    LC: { name: 'lecco', region: 'Lombardia' },
    LE: { name: 'lecce', region: 'Puglia' },
    LI: { name: 'livorno', region: 'Toscana' },
    LO: { name: 'lodi', region: 'Lombardia' },
    LT: { name: 'latina', region: 'Lazio' },
    LU: { name: 'lucca', region: 'Toscana' },
    MB: { name: 'monza', region: 'Lombardia' },
    MC: { name: 'macerata', region: 'Marche' },
    ME: { name: 'messina', region: 'Sicilia' },
    MI: { name: 'milano', region: 'Lombardia' },
    MN: { name: 'mantova', region: 'Lombardia' },
    MO: { name: 'modena', region: 'Emilia-Romagna' },
    MS: { name: 'massa carrara', region: 'Toscana' },
    MT: { name: 'matera', region: 'Basilicata' },
    NA: { name: 'napoli', region: 'Campania' },
    NO: { name: 'novara', region: 'Piemonte' },
    NU: { name: 'nuoro', region: 'Sardegna' },
    OR: { name: 'oristano', region: 'Sardegna' },
    PA: { name: 'palermo', region: 'Sicilia' },
    PC: { name: 'piacenza', region: 'Emilia-Romagna' },
    PD: { name: 'padova', region: 'Veneto' },
    PE: { name: 'pescara', region: 'Abruzzo' },
    PG: { name: 'perugia', region: 'Umbria' },
    PI: { name: 'pisa', region: 'Toscana' },
    PN: { name: 'pordenone', region: 'Friuli-Venezia Giulia' },
    PO: { name: 'prato', region: 'Toscana' },
    PR: { name: 'parma', region: 'Emilia-Romagna' },
    PT: { name: 'pistoia', region: 'Toscana' },
    PU: { name: 'pesaro urbino', region: 'Marche' },
    PV: { name: 'pavia', region: 'Lombardia' },
    PZ: { name: 'potenza', region: 'Basilicata' },
    RA: { name: 'ravenna', region: 'Emilia-Romagna' },
    RC: { name: 'reggio calabria', region: 'Calabria' },
    RE: { name: 'reggio emilia', region: 'Emilia-Romagna' },
    RG: { name: 'ragusa', region: 'Sicilia' },
    RI: { name: 'rieti', region: 'Lazio' },
    RM: { name: 'roma', region: 'Lazio' },
    RN: { name: 'rimini', region: 'Emilia-Romagna' },
    RO: { name: 'rovigo', region: 'Veneto' },
    SA: { name: 'salerno', region: 'Campania' },
    SI: { name: 'siena', region: 'Toscana' },
    SO: { name: 'sondrio', region: 'Lombardia' },
    SP: { name: 'la spezia', region: 'Liguria' },
    SR: { name: 'siracusa', region: 'Sicilia' },
    SS: { name: 'sassari', region: 'Sardegna' },
    SU: { name: 'sud sardegna', region: 'Sardegna' },
    SV: { name: 'savona', region: 'Liguria' },
    TA: { name: 'taranto', region: 'Puglia' },
    TE: { name: 'teramo', region: 'Abruzzo' },
    TN: { name: 'trento', region: 'Trentino-Alto Adige' },
    TO: { name: 'torino', region: 'Piemonte' },
    TP: { name: 'trapani', region: 'Sicilia' },
    TR: { name: 'terni', region: 'Umbria' },
    TS: { name: 'trieste', region: 'Friuli-Venezia Giulia' },
    TV: { name: 'treviso', region: 'Veneto' },
    UD: { name: 'udine', region: 'Friuli-Venezia Giulia' },
    VA: { name: 'varese', region: 'Lombardia' },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte' },
    VC: { name: 'vercelli', region: 'Piemonte' },
    VE: { name: 'venezia', region: 'Veneto' },
    VI: { name: 'vicenza', region: 'Veneto' },
    VR: { name: 'verona', region: 'Veneto' },
    VT: { name: 'viterbo', region: 'Lazio' },
    VV: { name: 'vibo valentia', region: 'Calabria' }
  };

  const SPECIES_CATALOG = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacyTokens: ['[Tartufo Bianco]', '🥔', 'BP'], shortName: 'Bianco Pregiato (T. magnatum)', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'], rainOpt: [35, 95], soilOpt: [0.22, 0.38], tempOpt: [6, 16] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacyTokens: ['[Tartufo Nero]', '⚫', 'NP'], shortName: 'Nero Pregiato (T. melanosporum)', keywords: ['melanosporum', 'nero pregiato', 'norcia'], rainOpt: [25, 75], soilOpt: [0.16, 0.30], tempOpt: [4, 14] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacyTokens: ['🟤', 'NL'], shortName: 'Nero Liscio (T. macrosporum)', keywords: ['macrosporum', 'nero liscio'], rainOpt: [35, 90], soilOpt: [0.22, 0.36], tempOpt: [8, 18] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacyTokens: ['❄️', 'BR'], shortName: 'Brumale (T. brumale)', keywords: ['brumale', 'moscatuto', 'invernale'], rainOpt: [30, 85], soilOpt: [0.20, 0.35], tempOpt: [3, 13] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacyTokens: ['🪻', 'MO'], shortName: 'Brumale Moscato (T. brumale moschatum)', keywords: ['moschatum', 'moscato'], rainOpt: [30, 85], soilOpt: [0.20, 0.35], tempOpt: [3, 13] },
    { id: 5, token: '[Tartufo Scorzone]', legacyTokens: ['☀️', 'SE'], shortName: 'Scorzone Estivo (T. aestivum)', keywords: ['aestivum', 'scorzone estivo', 'scorzone'], rainOpt: [20, 70], soilOpt: [0.14, 0.28], tempOpt: [15, 26] },
    { id: 6, token: '[Tartufo Uncinato]', legacyTokens: ['🍂', 'UN'], shortName: 'Uncinato (T. uncinatum)', keywords: ['uncinatum', 'uncinato'], rainOpt: [30, 80], soilOpt: [0.18, 0.32], tempOpt: [8, 18] },
    { id: 7, token: '[Tartufo Bianchetto]', legacyTokens: ['⚪', 'BM'], shortName: 'Bianchetto / Marzuolo (T. borchii)', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'], rainOpt: [25, 75], soilOpt: [0.16, 0.30], tempOpt: [5, 15] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacyTokens: ['🪨', 'NM'], shortName: 'Nero Ordinario / Bagnolese (T. mesentericum)', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'], rainOpt: [30, 85], soilOpt: [0.18, 0.34], tempOpt: [7, 17] }
  ];

  const MESI_IT = {
    gennaio: 1, gen: 1,
    febbraio: 2, feb: 2,
    marzo: 3, mar: 3,
    aprile: 4, apr: 4,
    maggio: 5, mag: 5,
    giugno: 6, giu: 6,
    luglio: 7, lug: 7,
    agosto: 8, ago: 8,
    settembre: 9, set: 9,
    ottobre: 10, ott: 10,
    novembre: 11, nov: 11,
    dicembre: 12, dic: 12
  };

  let doveRenderToken = 0;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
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

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9àèéìòù]+/gi, ' ')
      .trim();
  }

  function isValidTrufflePoi(poi) {
    if (!poi) return false;
    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    const t = String(poi.type || '').trim().toLowerCase();
    return t !== 'auto' && t !== 'sos';
  }

  function extractProvinceCode(text) {
    const raw = String(text || '');
    const parenMatches = raw.match(/\(([A-Za-z]{2})\)/g);
    if (parenMatches && parenMatches.length > 0) {
      const lastCode = parenMatches[parenMatches.length - 1].replace(/[()]/g, '').toUpperCase();
      if (PROVINCE_ITALIA[lastCode]) return lastCode;
    }

    const norm = normalizeText(raw);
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

  function extractPlaceCoreName(note) {
    const raw = String(note || '').split('—')[0].split(' - ')[0].trim();
    const withoutProv = raw
      .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
      .replace(/\s*\([A-Za-z]{2}\)\s*$/i, '')
      .trim();
    return withoutProv || raw;
  }

  function sleepMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function resolvePoiAdminInfo(poi, fallbackRegion) {
    const provFromNote = extractProvinceCode(poi?.note || '');
    if (provFromNote && PROVINCE_ITALIA[provFromNote]) {
      return {
        provCode: provFromNote,
        regionName: PROVINCE_ITALIA[provFromNote].region
      };
    }

    const cacheKey = `st_poi_admin_${Number(poi.lat).toFixed(3)}_${Number(poi.lng).toFixed(3)}`;
    const cached = readJSON(cacheKey, null);
    if (cached && cached.provCode && cached.regionName) {
      return cached;
    }

    if (navigator.onLine) {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(poi.lat)}&lon=${encodeURIComponent(poi.lng)}&zoom=10&addressdetails=1`;
        const resp = await fetch(url, { headers: { 'Accept-Language': 'it' } });
        if (resp.ok) {
          const data = await resp.json();
          const addr = data?.address || {};
          const isoProv = String(addr['ISO3166-2-lvl6'] || '').replace(/^IT-/i, '').toUpperCase();
          const provText = addr.province || addr.county || '';
          const regText = addr.region || addr.state || '';
          const resolvedProv = (PROVINCE_ITALIA[isoProv] ? isoProv : null)
            || extractProvinceCode(provText)
            || extractProvinceCode(regText);
          const resolvedRegion = (resolvedProv && PROVINCE_ITALIA[resolvedProv]?.region)
            || regText
            || fallbackRegion
            || 'Campania';
          if (resolvedProv) {
            const result = { provCode: resolvedProv, regionName: resolvedRegion };
            writeJSON(cacheKey, result);
            return result;
          }
        }
      } catch {
        // fallback below
      }

      try {
        const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(poi.lat)}&longitude=${encodeURIComponent(poi.lng)}&localityLanguage=it`;
        const bdcRes = await fetch(bdcUrl);
        if (bdcRes.ok) {
          const bdc = await bdcRes.json();
          const adminList = Array.isArray(bdc?.localityInfo?.administrative) ? bdc.localityInfo.administrative : [];
          const provObj = adminList.find((a) => a.adminLevel === 6)
            || adminList.find((a) => /provincia|citt[àa]\s+metropolitana/i.test(a.name || ''));
          const isoCode = String(provObj?.isoCode || '').replace(/^IT-/i, '').toUpperCase();
          const resolvedProv = (PROVINCE_ITALIA[isoCode] ? isoCode : null)
            || extractProvinceCode(provObj?.name || '')
            || extractProvinceCode(bdc?.principalSubdivision || '');
          const resolvedRegion = (resolvedProv && PROVINCE_ITALIA[resolvedProv]?.region)
            || bdc?.principalSubdivision
            || fallbackRegion
            || 'Campania';
          if (resolvedProv) {
            const result = { provCode: resolvedProv, regionName: resolvedRegion };
            writeJSON(cacheKey, result);
            return result;
          }
        }
      } catch {
        // ignore
      }
    }

    if (cached && cached.regionName) {
      return cached;
    }

    const noteNorm = normalizeText(poi?.note || '');
    for (const info of Object.values(PROVINCE_ITALIA)) {
      if (noteNorm.includes(normalizeText(info.region))) {
        return { provCode: null, regionName: info.region };
      }
    }

    return {
      provCode: null,
      regionName: fallbackRegion || 'Campania'
    };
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

  function detectSpeciesFromPoi(poi) {
    const rawMarker = String(poi?.marker || '').trim();
    if (rawMarker) {
      const fromMarker = matchSpeciesFromString(rawMarker);
      if (fromMarker) return fromMarker;
    }

    const directSpecies = matchSpeciesFromString(poi?.note || '');
    if (directSpecies) return directSpecies;

    return null;
  }

  function extractAltitudeFromHarvestRecord(h) {
    if (!h) return null;
    if (Number.isFinite(Number(h.altitude))) return Number(h.altitude);
    const noteMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (noteMatch) return Number(noteMatch[1]);
    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    if (h.luogo && Number.isFinite(Number(luoghiAltMap[h.luogo]))) {
      return Number(luoghiAltMap[h.luogo]);
    }
    return null;
  }

  function findMatchingHarvestsGeneric(provCode, harvestHistory, targetSpeciesObj, pointAltitude) {
    if (!Array.isArray(harvestHistory) || harvestHistory.length === 0) return [];
    if (!provCode) return [];

    return harvestHistory.filter((h) => {
      if (!h) return false;
      const peso = parseFloat(h.peso) || 0;
      if (peso <= 0) return false;

      const harvestProv = extractProvinceCode(h.luogo || '');
      if (!harvestProv || harvestProv !== provCode) return false;

      if (targetSpeciesObj) {
        const harvestSpeciesObj = matchSpeciesFromString(h.specie || '');
        if (!harvestSpeciesObj || harvestSpeciesObj.id !== targetSpeciesObj.id) {
          return false;
        }
      }

      if (Number.isFinite(pointAltitude)) {
        const harvestAlt = extractAltitudeFromHarvestRecord(h);
        if (Number.isFinite(harvestAlt) && Math.abs(pointAltitude - harvestAlt) > 300) {
          return false;
        }
      }

      return true;
    });
  }

  function isDateInLegalPeriod(periodStr, dateObj) {
    if (!periodStr || typeof periodStr !== 'string') return false;
    const segments = periodStr.split(/\s+e\s+|;/i);
    const curMonth = dateObj.getMonth() + 1;
    const curDay = dateObj.getDate();
    const curMD = curMonth * 100 + curDay;

    for (const seg of segments) {
      const m = seg.match(/(\d{1,2})\s*(?:°|ª)?\s*([a-zA-Zà-ù]+|\d{1,2})\s*[-–a-z\s]+?(\d{1,2})\s*(?:°|ª)?\s*([a-zA-Zà-ù]+|\d{1,2})/i);
      if (!m) continue;
      const d1 = parseInt(m[1], 10);
      const m1Raw = m[2].toLowerCase();
      const m1 = /^\d+$/.test(m1Raw) ? parseInt(m1Raw, 10) : (MESI_IT[m1Raw] || 0);

      const d2 = parseInt(m[3], 10);
      const m2Raw = m[4].toLowerCase();
      const m2 = /^\d+$/.test(m2Raw) ? parseInt(m2Raw, 10) : (MESI_IT[m2Raw] || 0);

      if (!m1 || !m2) continue;
      const startMD = m1 * 100 + d1;
      const endMD = m2 * 100 + d2;

      if (startMD <= endMD) {
        if (curMD >= startMD && curMD <= endMD) return true;
      } else if (curMD >= startMD || curMD <= endMD) {
        return true;
      }
    }
    return false;
  }

  function calculateMoonBonus(dateObj) {
    const synodicMonth = 29.53058867;
    const knownNewMoon = new Date('2000-01-06T18:14:00Z').getTime();
    const daysSince = (dateObj.getTime() - knownNewMoon) / 86400000;
    const phase = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
    if (phase >= 7 && phase <= 18) return { bonus: 6, label: 'Luna favorevole' };
    return { bonus: 3, label: 'Luna neutra' };
  }

  function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async function resolvePoiAltitudeReal(poi, originalIndex) {
    if (Number.isFinite(Number(poi?.altitude))) {
      return Math.round(Number(poi.altitude));
    }

    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (Number.isFinite(Number(customMap[`poi_${originalIndex}`]))) {
      return Math.round(Number(customMap[`poi_${originalIndex}`]));
    }

    const cacheKey = `st_poi_dem_${Number(poi.lat).toFixed(4)}_${Number(poi.lng).toFixed(4)}`;
    const cached = readJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.alt))) {
      return Math.round(Number(cached.alt));
    }

    if (!navigator.onLine) return null;

    try {
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${encodeURIComponent(Number(poi.lat).toFixed(4))}&longitude=${encodeURIComponent(Number(poi.lng).toFixed(4))}`;
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const data = await resp.json();
      const elev = Array.isArray(data?.elevation) ? Number(data.elevation[0]) : NaN;
      if (Number.isFinite(elev)) {
        const rounded = Math.round(elev);
        writeJSON(cacheKey, { alt: rounded, ts: Date.now() });
        return rounded;
      }
    } catch {
      // ignore
    }
    return null;
  }

  async function fetchPoiWeatherSummary(lat, lng, pointAltitude = null) {
    const cacheKey = `st_dove_meteo_v2_${Number(lat).toFixed(3)}_${Number(lng).toFixed(3)}`;
    const cached = readJSON(cacheKey, null);
    let baseData = cached && cached.ts && (Date.now() - cached.ts) < 3600000 ? cached.data : null;

    if (!baseData && navigator.onLine) {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(Number(lat).toFixed(4))}&longitude=${encodeURIComponent(Number(lng).toFixed(4))}&past_days=15&forecast_days=1&daily=precipitation_sum,temperature_2m_mean&hourly=soil_moisture_1_to_3cm&timezone=Europe%2FRome`;
      const resp = await fetch(url);
      if (resp.ok) {
        const json = await resp.json();
        const modelElevation = Number.isFinite(Number(json?.elevation)) ? Number(json.elevation) : null;
        const dailyPrecip = Array.isArray(json?.daily?.precipitation_sum) ? json.daily.precipitation_sum : [];
        const dailyTemp = Array.isArray(json?.daily?.temperature_2m_mean) ? json.daily.temperature_2m_mean : [];
        const hourlySoil = Array.isArray(json?.hourly?.soil_moisture_1_to_3cm) ? json.hourly.soil_moisture_1_to_3cm : [];

        const rain15 = dailyPrecip.slice(0, 15).reduce((sum, v) => sum + (Number(v) || 0), 0);
        const recentTemps = dailyTemp.slice(-7).filter((v) => Number.isFinite(Number(v)));
        const avgTemp7Raw = recentTemps.length
          ? recentTemps.reduce((sum, v) => sum + Number(v), 0) / recentTemps.length
          : null;
        const recentSoil = hourlySoil.slice(-48).filter((v) => Number.isFinite(Number(v)));
        const avgSoil = recentSoil.length
          ? recentSoil.reduce((sum, v) => sum + Number(v), 0) / recentSoil.length
          : null;

        baseData = {
          rain15: Math.round(rain15 * 10) / 10,
          avgTemp7Raw,
          modelElevation,
          avgSoil: avgSoil !== null ? Math.round(avgSoil * 100) / 100 : null
        };
        writeJSON(cacheKey, { ts: Date.now(), data: baseData });
      }
    }

    if (!baseData) return null;

    let adjustedTemp = baseData.avgTemp7Raw;
    if (adjustedTemp !== null && Number.isFinite(pointAltitude) && Number.isFinite(baseData.modelElevation)) {
      const deltaAlt = pointAltitude - baseData.modelElevation;
      adjustedTemp = adjustedTemp - (deltaAlt / 100) * 0.65;
    }

    return {
      rain15: baseData.rain15,
      avgTemp7: adjustedTemp !== null ? Math.round(adjustedTemp * 10) / 10 : null,
      avgSoil: baseData.avgSoil
    };
  }

  function evaluatePoiScore100(poi, adminInfo, regionCalendar, speciesObj, harvestHistory, feedbackHistory, weatherData, pointAltitude, today) {
    const reasons = [];
    let score = 0;
    const { provCode, regionName } = adminInfo;

    const matchingHarvests = findMatchingHarvestsGeneric(provCode, harvestHistory, speciesObj, pointAltitude);
    const hasHarvests = matchingHarvests.length > 0;

    if (speciesObj && regionCalendar && regionCalendar[speciesObj.id]) {
      const legalPeriod = regionCalendar[speciesObj.id];
      const legalOpen = isDateInLegalPeriod(legalPeriod, today);
      if (legalOpen) {
        score += 24;
        reasons.push(`Raccolta aperta in ${regionName} (${legalPeriod})`);
      } else {
        score += 2;
        reasons.push(`Fuori periodo in ${regionName} (${legalPeriod})`);
      }
    } else if (speciesObj) {
      score += 10;
      reasons.push(`Calendario ${regionName} non compilato per ${speciesObj.shortName.split('(')[0].trim()}`);
    } else {
      score += 8;
      reasons.push(`Specie non specificata nel punto (regione: ${regionName})`);
    }

    if (weatherData) {
      const [minRain, maxRain] = speciesObj ? speciesObj.rainOpt : [25, 85];
      if (weatherData.rain15 >= minRain && weatherData.rain15 <= maxRain) {
        score += 15;
        reasons.push(`Piogge 15gg ottimali (${weatherData.rain15} mm)`);
      } else if (weatherData.rain15 >= minRain * 0.5) {
        score += 10;
        reasons.push(`Piogge 15gg discrete (${weatherData.rain15} mm)`);
      } else {
        score += 3;
        reasons.push(`Terreno asciutto (${weatherData.rain15} mm in 15gg)`);
      }

      if (weatherData.avgSoil !== null) {
        const [minSoil, maxSoil] = speciesObj ? speciesObj.soilOpt : [0.16, 0.35];
        if (weatherData.avgSoil >= minSoil && weatherData.avgSoil <= maxSoil) {
          score += 9;
        } else {
          score += 4;
        }
      } else {
        score += 4;
      }

      if (weatherData.avgTemp7 !== null) {
        const [minT, maxT] = speciesObj ? speciesObj.tempOpt : [5, 18];
        if (weatherData.avgTemp7 >= minT && weatherData.avgTemp7 <= maxT) {
          score += 6;
        } else {
          score += 2;
        }
      } else {
        score += 3;
      }
    } else {
      score += 12;
      reasons.push('Meteo locale offline (stima basata su storico e calendario)');
    }

    const corePlace = normalizeText(extractPlaceCoreName(poi?.note || ''));
    const matchingFeedback = (feedbackHistory || []).filter((f) => {
      const locNorm = normalizeText(f?.locationLabel || '');
      return corePlace && locNorm && (locNorm.includes(corePlace) || corePlace.includes(locNorm));
    });

    const positiveDates = [
      ...matchingHarvests.filter((h) => (parseFloat(h.peso) || 0) > 0).map((h) => h.data),
      ...matchingFeedback.filter((f) => f.found).map((f) => f.date)
    ].filter(Boolean).sort();

    if (hasHarvests) {
      const totalGrams = matchingHarvests.reduce((sum, h) => sum + (parseFloat(h.peso) || 0), 0);
      const lastPosDateStr = positiveDates[positiveDates.length - 1];
      let daysSinceProd = null;
      if (lastPosDateStr) {
        const lastPosDate = new Date(`${lastPosDateStr}T12:00:00`);
        daysSinceProd = Math.max(0, Math.floor((today.getTime() - lastPosDate.getTime()) / 86400000));
      }

      const yieldBonus = totalGrams >= 500 ? 6 : totalGrams >= 150 ? 4 : 2;
      if (daysSinceProd !== null && daysSinceProd <= 5) {
        score += Math.min(40, 34 + yieldBonus);
        const whenText = daysSinceProd === 0 ? 'oggi' : daysSinceProd === 1 ? 'ieri' : `${daysSinceProd} giorni fa`;
        reasons.push(`Zona in produzione recente (visitata ${whenText} · ${Math.round(totalGrams)}g in prov. ${provCode})`);
      } else {
        const historyScore = Math.min(34, 24 + matchingHarvests.length * 2 + yieldBonus);
        score += historyScore;
        const whenSuffix = daysSinceProd !== null ? ` · ultima visita ${daysSinceProd}gg fa` : '';
        reasons.push(`Storico positivo in prov. (${provCode}): ${matchingHarvests.length} raccolte (${Math.round(totalGrams)}g)${whenSuffix}`);
      }
    } else {
      score += 0;
      reasons.push(provCode ? `Nessun ritrovamento registrato per questa specie in prov. ${provCode}` : 'Nessun ritrovamento registrato per questa specie');
    }

    const moon = calculateMoonBonus(today);
    score += moon.bonus;

    const finalScore = Math.max(0, Math.min(100, Math.round(score)));
    const level = finalScore >= 65 ? 'alta' : finalScore >= 40 ? 'media' : 'bassa';
    const emoji = finalScore >= 65 ? '🟢' : finalScore >= 40 ? '🟡' : '⚫';
    const color = finalScore >= 65 ? '#22c55e' : finalScore >= 40 ? '#f59e0b' : '#9ca3af';

    return {
      score: finalScore,
      level,
      emoji,
      color,
      reasons,
      regionName,
      provCode,
      speciesObj,
      weatherData,
      pointAltitude,
      hasHarvests
    };
  }

  async function enhanceDoveAndareOggiView() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent || bodyContent.dataset.enhancedDove === 'true') return;
    bodyContent.dataset.enhancedDove = 'true';

    const currentToken = ++doveRenderToken;

    const pois = readJSON('poi_list', []);
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const feedbackHistory = readJSON('truffle_forecast_feedback', []);
    const calendari = readJSON('calendari_tartufi_custom', {});
    const gpsSaved = readJSON('gps_last_known_position', null);

    const gpsTextEl = document.getElementById('gps-status-text');
    let fallbackRegion = 'Campania';
    if (gpsTextEl && gpsTextEl.innerHTML) {
      const m = gpsTextEl.innerHTML.match(/<b>(.*?)<\/b>/);
      if (m && m[1]) fallbackRegion = m[1];
    }

    const trufflePois = pois
      .map((poi, originalIndex) => ({ poi, originalIndex }))
      .filter(({ poi }) => isValidTrufflePoi(poi));

    if (trufflePois.length === 0) return;

    bodyContent.innerHTML = `
      <h2>🗺️ Dove Andare Oggi</h2>
      <p>Analisi su ritrovamenti reali per specie/provincia/quota, calendario regionale e meteo degli ultimi 15 giorni.</p>
      <div class="module-card" style="background: rgba(29,40,30,0.96); border-left: 4px solid #e6b83a;">
        <p style="margin:0; color:#f3f6f3; font-weight:bold;">⏳ Incrocio ritrovamenti reali, quota e calendari per i tuoi ${trufflePois.length} punti salvati...</p>
      </div>
    `;

    const today = new Date();
    const evaluatedList = [];

    for (let i = 0; i < trufflePois.length; i += 1) {
      if (currentToken !== doveRenderToken) return;
      const { poi, originalIndex } = trufflePois[i];
      const hadCachedAdmin = Boolean(extractProvinceCode(poi?.note || '')) || Boolean(readJSON(`st_poi_admin_${Number(poi.lat).toFixed(3)}_${Number(poi.lng).toFixed(3)}`, null)?.provCode);
      const adminInfo = await resolvePoiAdminInfo(poi, fallbackRegion);
      if (!hadCachedAdmin && i < trufflePois.length - 1) {
        await sleepMs(250);
      }
      const regionCalendar = calendari[adminInfo.regionName] || null;
      const speciesObj = detectSpeciesFromPoi(poi);
      const pointAltitude = await resolvePoiAltitudeReal(poi, originalIndex);
      const weatherData = await fetchPoiWeatherSummary(poi.lat, poi.lng, pointAltitude).catch(() => null);
      const evalResult = evaluatePoiScore100(
        poi,
        adminInfo,
        regionCalendar,
        speciesObj,
        harvestHistory,
        feedbackHistory,
        weatherData,
        pointAltitude,
        today
      );

      let distanceMeters = null;
      if (gpsSaved && Number.isFinite(Number(gpsSaved.lat)) && Number.isFinite(Number(gpsSaved.lng))) {
        distanceMeters = haversineMeters(Number(gpsSaved.lat), Number(gpsSaved.lng), Number(poi.lat), Number(poi.lng));
      }

      if (evalResult.hasHarvests) {
        evaluatedList.push({
          poi,
          originalIndex,
          evalResult,
          distanceMeters
        });
      }
    }

    if (currentToken !== doveRenderToken) return;

    evaluatedList.sort((a, b) => b.evalResult.score - a.evalResult.score);

    const legendCard = `
      <div class="module-card" style="margin-bottom:14px;">
        <h3 style="font-size:0.9rem; margin:0 0 6px 0;">📊 Come si calcola l'indice (0–100)</h3>
        <p style="font-size:0.8rem; color:#cbd5cb; line-height:1.5; margin:0;">
          Mostra <strong>solo i punti e le aree con ritrovamenti reali registrati</strong> per la stessa specie, provincia e fascia altimetrica (±300 m) nel periodo aperto.<br>
          🟢 <strong>Alta (≥65):</strong> produzione recente o storico consolidato + meteo favorevole<br>
          🟡 <strong>Media (40–64):</strong> ritrovamento datato o terreno asciutto
        </p>
      </div>
    `;

    const cardsHtml = evaluatedList.map(({ poi, originalIndex, evalResult, distanceMeters }) => {
      const rawMarker = String(poi.marker || '').trim();
      const markerToken = (evalResult.speciesObj && (!rawMarker || rawMarker === '🥔' || rawMarker === '[Tartufo Bianco]' || rawMarker === '[Tartufo Nero]'))
        ? evalResult.speciesObj.token
        : (rawMarker || '📍');

      const distText = distanceMeters !== null
        ? (distanceMeters < 1000 ? `${Math.round(distanceMeters)} m da te` : `${(distanceMeters / 1000).toFixed(1)} km da te`)
        : '';
      const altText = Number.isFinite(evalResult.pointAltitude) ? ` · ⛰️ ${evalResult.pointAltitude} m` : '';
      const coordsText = `Lat: ${Number(poi.lat).toFixed(4)}, Lng: ${Number(poi.lng).toFixed(4)}`;
      const provSuffix = evalResult.provCode ? ` (${evalResult.provCode})` : '';

      const speciesBadge = evalResult.speciesObj
        ? `<div class="st-species-inline-row"><span>${evalResult.speciesObj.token}</span><span>${evalResult.speciesObj.shortName} · <strong>${evalResult.regionName}${provSuffix}</strong></span></div>`
        : `<p style="font-size:0.8rem; color:#9cb39e; margin:4px 0;">📍 Regione punto: <strong>${evalResult.regionName}${provSuffix}</strong></p>`;

      const meteoPills = evalResult.weatherData
        ? `
          <div class="st-dove-meteo-pills">
            <span class="st-dove-pill">🌧️ 15gg: ${evalResult.weatherData.rain15} mm</span>
            ${evalResult.weatherData.avgSoil !== null ? `<span class="st-dove-pill">🪱 Suolo: ${evalResult.weatherData.avgSoil}</span>` : ''}
            ${evalResult.weatherData.avgTemp7 !== null ? `<span class="st-dove-pill">🌡️ 7gg: ${evalResult.weatherData.avgTemp7}°C</span>` : ''}
          </div>`
        : '';

      const reasonsHtml = evalResult.reasons
        .slice(0, 4)
        .map((r) => `<li>${r}</li>`)
        .join('');

      return `
        <div class="module-card card-gap" style="border-left:4px solid ${evalResult.color}; margin-bottom:12px;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:1.25rem;">${evalResult.emoji}</span>
              <strong style="color:#f3f6f3; font-size:0.95rem;">${markerToken} ${poi.note || 'Tartufaia'}</strong>
            </div>
            <span style="font-weight:700; color:${evalResult.color}; font-size:0.92rem; white-space:nowrap;">
              ${evalResult.score}/100 · ${evalResult.level}
            </span>
          </div>
          <p style="font-size:0.76rem; color:#9cb39e; margin:4px 0;">
            ${coordsText}${distText ? ` · ${distText}` : ''}${altText}
          </p>
          ${speciesBadge}
          ${meteoPills}
          <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 10px 18px; padding:0; line-height:1.55;">
            ${reasonsHtml}
          </ul>
          <div class="btn-row">
            <button class="overlay-btn btn-success" data-action="navigateToPoi" data-action-args="[${originalIndex}]">🧭 Vai</button>
            <button class="overlay-btn btn-info" data-action="sharePoi" data-action-args="[${originalIndex}]">📤 Condividi</button>
          </div>
        </div>
      `;
    }).join('');

    bodyContent.innerHTML = `
      <h2>🗺️ Dove Andare Oggi</h2>
      <p>Tartufaie e aree produttive ordinate per probabilità reale in base ai ritrovamenti registrati per specie, quota e meteo locale.</p>
      ${legendCard}
      ${cardsHtml}
    `;
  }

  function extractSpeciesScientificPrefix(speciesLabel) {
    const clean = String(speciesLabel || '').split('(')[0].trim().toLowerCase();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[1]}`;
    }
    return clean;
  }

  function suggestProfileIdByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function getSavedAltitudeForLocation(locationId, locationLabel) {
    const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    if (locationId && Number.isFinite(Number(customMap[locationId]))) {
      return Number(customMap[locationId]);
    }

    if (locationId && locationId.startsWith('poi_')) {
      const idx = parseInt(locationId.split('_')[1], 10);
      const pois = readJSON('poi_list', []);
      if (pois[idx] && Number.isFinite(Number(pois[idx].altitude))) {
        return Number(pois[idx].altitude);
      }
      return null;
    }

    const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
    const cleanLabel = normalizeText(locationLabel);
    if (cleanLabel) {
      for (const [luogo, alt] of Object.entries(luoghiAltMap)) {
        if (Number.isFinite(Number(alt)) && cleanLabel.includes(normalizeText(luogo))) {
          return Number(alt);
        }
      }
    }

    return null;
  }

  function saveAltitudeForLocation(locationId, locationLabel, altitudeVal) {
    const num = parseFloat(altitudeVal);
    if (!Number.isFinite(num) || num < -50 || num > 4800) return false;
    const rounded = Math.round(num);

    if (locationId) {
      const customMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      customMap[locationId] = rounded;
      writeJSON(FORECAST_CUSTOM_ALT_KEY, customMap);
    }

    if (locationId && locationId.startsWith('poi_')) {
      const idx = parseInt(locationId.split('_')[1], 10);
      const pois = readJSON('poi_list', []);
      if (pois[idx]) {
        pois[idx].altitude = rounded;
        writeJSON('poi_list', pois);
      }
    }

    const cleanName = extractPlaceCoreName(String(locationLabel || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/u, '').trim());
    if (cleanName && !cleanName.toLowerCase().includes('posizione attuale gps')) {
      const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
      luoghiAltMap[cleanName] = rounded;
      writeJSON(ALTITUDE_MAP_KEY, luoghiAltMap);
    }

    return true;
  }

  function enhanceTruffleForecastAltitudeUI() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const hintEl = document.getElementById('truffle-forecast-area-hint');
    if (!locationSelect || !areaSelect || !hintEl) return;

    const selectedOpt = locationSelect.selectedOptions[0];
    const locId = locationSelect.value || 'current_gps';
    const locLabel = selectedOpt ? selectedOpt.textContent : '';

    let altBox = document.getElementById('st-forecast-altitude-box');
    if (!altBox) {
      altBox = document.createElement('div');
      altBox.id = 'st-forecast-altitude-box';
      altBox.className = 'st-altitude-box';
      altBox.innerHTML = `
        <label for="st-forecast-altitude-input" style="font-size:0.78rem; color:#e6b83a; font-weight:700; display:block;">
          ⛰️ Quota reale area di ricerca (m s.l.m.):
        </label>
        <div class="st-altitude-row">
          <input type="number" id="st-forecast-altitude-input" class="mod-input" min="0" max="4000" step="1" placeholder="Es. 650">
          <button type="button" id="st-forecast-altitude-apply" class="st-altitude-save-btn">Applica quota</button>
        </div>
        <p style="margin:6px 0 0 0; font-size:0.74rem; color:#9cb39e;">
          Se compili da casa, inserisci l'altitudine reale del bosco: verrà memorizzata per questa zona.
        </p>
      `;
      hintEl.parentNode.insertBefore(altBox, hintEl);

      const applyBtn = document.getElementById('st-forecast-altitude-apply');
      const inputEl = document.getElementById('st-forecast-altitude-input');

      const applyManualAltitude = () => {
        const currentLocId = locationSelect.value || 'current_gps';
        const currentLocLabel = locationSelect.selectedOptions[0]?.textContent || '';
        const val = parseFloat(inputEl.value);
        if (!Number.isFinite(val)) return;

        saveAltitudeForLocation(currentLocId, currentLocLabel, val);
        const suggestedProfile = suggestProfileIdByAltitude(val);
        if (suggestedProfile && areaSelect.value !== suggestedProfile) {
          areaSelect.value = suggestedProfile;
          localStorage.setItem(`truffle_area_manual_${currentLocId}`, 'true');
        }
        areaSelect.dispatchEvent(new Event('change', { bubbles: true }));
      };

      applyBtn.addEventListener('click', applyManualAltitude);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyManualAltitude();
        }
      });
    }

    const inputEl = document.getElementById('st-forecast-altitude-input');
    const savedAlt = getSavedAltitudeForLocation(locId, locLabel);

    if (inputEl && document.activeElement !== inputEl && inputEl.dataset.boundLoc !== locId) {
      inputEl.dataset.boundLoc = locId;
      if (Number.isFinite(savedAlt)) {
        inputEl.value = String(Math.round(savedAlt));
      } else {
        const matchGps = (hintEl.textContent || '').match(/(\d+)\s*m\s*s\.l\.m\./i);
        inputEl.value = matchGps ? matchGps[1] : '';
      }
    }

    if (Number.isFinite(savedAlt) && hintEl.dataset.customAltApplied !== `${locId}:${savedAlt}`) {
      hintEl.dataset.customAltApplied = `${locId}:${savedAlt}`;
      const profileLabel = areaSelect.selectedOptions[0]?.textContent || '';
      hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${Math.round(savedAlt)} m s.l.m.</strong> → profilo: <strong>${profileLabel}</strong>`;
      hintEl.style.display = 'block';
    }
  }

  function syncForecastCardsWithHarvestHistory() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const resultsEl = document.getElementById('truffle-forecast-results');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!resultsEl || !speciesSelect || !locationSelect) return;

    const cards = resultsEl.querySelectorAll('.module-card');
    if (!cards.length) return;

    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const selectedSpeciesText = speciesSelect.selectedOptions[0]?.textContent || '';
    const speciesPrefix = extractSpeciesScientificPrefix(selectedSpeciesText);
    const selectedLocationLabel = locationSelect.selectedOptions[0]?.textContent || '';
    const selectedLocProv = extractProvinceCode(selectedLocationLabel);

    cards.forEach((card) => {
      if (card.dataset.harvestSynced === 'true') return;
      const heading = card.querySelector('h4');
      if (!heading) return;

      const dateMatch = (heading.textContent || '').match(/(\d{4}-\d{2}-\d{2})/);
      if (!dateMatch) return;
      const cardDate = dateMatch[1];

      const sameDateHarvests = harvestHistory.filter((item) => item && item.data === cardDate);
      if (sameDateHarvests.length > 0) {
        const bySpecies = speciesPrefix
          ? sameDateHarvests.filter((item) => extractSpeciesScientificPrefix(item.specie || '') === speciesPrefix)
          : sameDateHarvests;

        const byProv = selectedLocProv
          ? bySpecies.filter((item) => {
              const hProv = extractProvinceCode(item.luogo || '');
              return !hProv || hProv === selectedLocProv;
            })
          : bySpecies;

        if (byProv.length > 0) {
          const totalGrams = byProv.reduce((sum, item) => sum + (parseFloat(item.peso) || 0), 0);
          const macroAreas = [...new Set(byProv.map((i) => i.luogo).filter(Boolean))];
          const isOver500 = totalGrams >= 500;
          const isZero = totalGrams <= 0;

          let badge = card.querySelector('.st-auto-harvest-badge');
          if (!badge) {
            badge = document.createElement('div');
            badge.className = 'st-auto-harvest-badge';
            card.appendChild(badge);
          }

          const areaText = macroAreas.length ? ` · ${macroAreas.join(', ')}` : '';
          badge.innerHTML = `
            <span>📒 Dal Registro Ritrovamenti: <strong>${Math.round(totalGrams)} g</strong>${areaText}</span>
            <span>${isZero ? '0g' : isOver500 ? '≥ 500g' : '< 500g'}</span>
          `;

          const actionBtns = Array.from(card.querySelectorAll('button[data-action="saveTruffleForecastFeedback"]'));
          actionBtns.forEach((btn) => {
            const btnText = (btn.textContent || '').toLowerCase();
            const matchesZero = isZero && btnText.includes('nessun');
            const matchesUnder500 = !isZero && !isOver500 && btnText.includes('< 500');
            const matchesOver500 = !isZero && isOver500 && (btnText.includes('500') && !btnText.includes('<'));
            if (matchesZero || matchesUnder500 || matchesOver500) {
              btn.classList.add('st-feedback-btn-active');
            }
          });
        }
      }

      card.dataset.harvestSynced = 'true';
    });
  }

  function enhanceRegistroGiornalieroAltitudeUI() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'registro_giornaliero') return;

    const luogoSelect = document.getElementById('reg-luogo');
    const noteInput = document.getElementById('reg-note');
    if (!luogoSelect || !noteInput) return;

    if (!document.getElementById('st-reg-altitude-wrapper')) {
      const wrapper = document.createElement('div');
      wrapper.id = 'st-reg-altitude-wrapper';
      wrapper.style.marginTop = '8px';
      wrapper.innerHTML = `
        <label for="st-reg-altitude">⛰️ Quota reale del ritrovamento (m s.l.m.):</label>
        <input type="number" id="st-reg-altitude" class="mod-input" min="0" max="4000" step="1" placeholder="Es. 650 (inserisci l'altitudine del bosco)">
      `;
      noteInput.parentNode.insertBefore(wrapper, noteInput);

      const altInput = document.getElementById('st-reg-altitude');
      const syncAltitudeFromSelectedLuogo = () => {
        const selectedLuogo = (luogoSelect.value || '').trim();
        if (!selectedLuogo || selectedLuogo === '__altro__') return;
        const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
        if (Number.isFinite(Number(luoghiAltMap[selectedLuogo]))) {
          altInput.value = String(Math.round(Number(luoghiAltMap[selectedLuogo])));
          return;
        }
        const coreSelected = extractPlaceCoreName(selectedLuogo);
        if (Number.isFinite(Number(luoghiAltMap[coreSelected]))) {
          altInput.value = String(Math.round(Number(luoghiAltMap[coreSelected])));
        }
      };

      luogoSelect.addEventListener('change', () => setTimeout(syncAltitudeFromSelectedLuogo, 60));

      const saveBtn = activeView.querySelector('button[data-action="saveRaccoltaGiornaliera"]');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          const selectedLuogo = (luogoSelect.value || '').trim();
          const altVal = parseFloat(altInput.value);
          if (selectedLuogo && selectedLuogo !== '__altro__' && Number.isFinite(altVal)) {
            const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
            luoghiAltMap[selectedLuogo] = Math.round(altVal);
            const coreSelected = extractPlaceCoreName(selectedLuogo);
            if (coreSelected) luoghiAltMap[coreSelected] = Math.round(altVal);
            writeJSON(ALTITUDE_MAP_KEY, luoghiAltMap);
          }
          if (Number.isFinite(altVal)) {
            const noteVal = (noteInput.value || '').trim();
            if (!noteVal.includes('m s.l.m.')) {
              noteInput.value = noteVal
                ? `${noteVal} (${Math.round(altVal)} m s.l.m.)`
                : `Quota ${Math.round(altVal)} m s.l.m.`;
            }
          }
        }, true);
      }
    }
  }

  function runAll() {
    injectStyle();
    enhanceTruffleForecastAltitudeUI();
    syncForecastCardsWithHarvestHistory();
    enhanceRegistroGiornalieroAltitudeUI();
    enhanceDoveAndareOggiView();
  }

  function init() {
    runAll();
    document.addEventListener('change', () => setTimeout(runAll, 60), true);
    document.addEventListener('click', () => setTimeout(runAll, 120), true);

    const observer = new MutationObserver(() => {
      runAll();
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
