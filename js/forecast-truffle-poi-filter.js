/**
 * SmartTrufflePath - Filtro & Unificazione Nazionale Tendina Previsione Uscita Tartufi
 * Inietta un selettore proxy unificato al posto di #truffle-forecast-location (nascosto con !important)
 * per rendere 100% selezionabili su Android/WebView le Aree Generiche / Comprensori (da luoghi_raccolta,
 * luoghi_raccolta_custom, storico_raccolta_giornaliera, storico_vendite, opzioni #reg-luogo) e le
 * Postazioni Mappate, reindirizzando meteo, regione e quota senza sovrascritture dal modulo ES principale.
 */
(function () {
  'use strict';

  const STYLE_ID = 'st-forecast-poi-filter-style';
  const PROXY_SELECT_ID = 'st-truffle-forecast-location-proxy';
  const NATIVE_SELECT_ID = 'truffle-forecast-location';
  const REG_LUOGHI_CACHE_KEY = 'st_captured_reg_luoghi_v1';
  const ACTIVE_AREA_SESSION_KEY = 'st_active_generic_area_poi';

  const SPECIES_DEF = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', 'BP'], label: 'Bianco Pregiato', keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', 'NP'], label: 'Nero Pregiato', keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacy: ['NL'], label: 'Nero Liscio', keywords: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacy: ['BR'], label: 'Brumale', keywords: ['brumale', 'invernale'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacy: ['MO'], label: 'Brumale Moscato', keywords: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacy: ['SE'], label: 'Scorzone Estivo', keywords: ['aestivum', 'scorzone estivo', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacy: ['UN'], label: 'Uncinato', keywords: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacy: ['BM'], label: 'Bianchetto', keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacy: ['NM', 'NO'], label: 'Nero Ordinario', keywords: ['mesentericum', 'bagnoli', 'bagnolese', 'nero ordinario'] }
  ];

  const PROVINCE_CENTERS = {
    AG: [37.31, 13.58], AL: [44.91, 8.61], AN: [43.62, 13.51], AO: [45.74, 7.32],
    AP: [42.85, 13.57], AQ: [42.35, 13.40], AR: [43.46, 11.88], AT: [44.90, 8.21],
    AV: [40.91, 14.79], BA: [41.12, 16.87], BG: [45.69, 9.67], BI: [45.56, 8.05],
    BL: [46.14, 12.22], BN: [41.13, 14.78], BO: [44.49, 11.34], BR: [40.63, 17.94],
    BS: [45.54, 10.22], BT: [41.23, 16.29], BZ: [46.50, 11.35], CA: [39.22, 9.12],
    CB: [41.56, 14.66], CE: [41.07, 14.33], CH: [42.35, 14.17], CL: [37.49, 14.06],
    CN: [44.38, 7.54], CO: [45.81, 9.08], CR: [45.13, 10.02], CS: [39.30, 16.25],
    CT: [37.50, 15.09], CZ: [38.91, 16.59], EN: [37.57, 14.28], FC: [44.22, 12.04],
    FE: [44.84, 11.62], FG: [41.46, 15.55], FI: [43.77, 11.25], FM: [43.16, 13.72],
    FR: [41.64, 13.34], GE: [44.41, 8.93], GO: [45.94, 13.62], GR: [42.76, 11.11],
    IM: [43.89, 8.03], IS: [41.59, 14.23], KR: [39.08, 17.12], LC: [45.85, 9.39],
    LE: [40.35, 18.17], LI: [43.55, 10.31], LO: [45.31, 9.50], LT: [41.47, 12.90],
    LU: [43.84, 10.50], MB: [45.58, 9.27], MC: [43.30, 13.45], ME: [38.19, 15.55],
    MI: [45.46, 9.19], MN: [45.16, 10.79], MO: [44.65, 10.92], MS: [44.04, 10.14],
    MT: [40.67, 16.60], NA: [40.85, 14.27], NO: [45.45, 8.62], NU: [40.32, 9.33],
    OR: [39.90, 8.59], PA: [38.12, 13.36], PC: [45.05, 9.69], PD: [45.41, 11.88],
    PE: [42.46, 14.21], PG: [43.11, 12.39], PI: [43.72, 10.40], PN: [45.96, 12.66],
    PO: [43.88, 11.10], PR: [44.80, 10.33], PT: [43.93, 10.92], PU: [43.91, 12.91],
    PV: [45.19, 9.16], PZ: [40.64, 15.80], RA: [44.42, 12.20], RC: [38.11, 15.65],
    RE: [44.70, 10.63], RG: [36.93, 14.73], RI: [42.40, 12.86], RM: [41.90, 12.50],
    RN: [44.06, 12.57], RO: [45.07, 11.79], SA: [40.68, 14.77], SI: [43.32, 11.33],
    SO: [46.17, 9.87], SP: [44.10, 9.82], SR: [37.08, 15.29], SS: [40.73, 8.56],
    SU: [39.16, 8.52], SV: [44.31, 8.48], TA: [40.47, 17.24], TE: [42.66, 13.70],
    TN: [46.07, 11.12], TO: [45.07, 7.69], TP: [38.02, 12.54], TR: [42.56, 12.64],
    TS: [45.65, 13.78], TV: [45.67, 12.24], UD: [46.07, 13.23], VA: [45.82, 8.83],
    VB: [45.92, 8.55], VC: [45.32, 8.42], VE: [45.44, 12.32], VI: [45.55, 11.55],
    VR: [45.44, 10.99], VT: [42.42, 12.11], VV: [38.68, 16.10]
  };

  let lastSignature = '';
  let debounceTimer = null;
  let selectedProxyValue = 'current_gps';

  function getActiveVirtualArea() {
    try {
      const raw = window.sessionStorage.getItem(ACTIVE_AREA_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Number.isFinite(Number(parsed.lat)) && Number.isFinite(Number(parsed.lng))) {
        return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  }

  function setActiveVirtualArea(virtualPoi) {
    try {
      if (virtualPoi) {
        window.sessionStorage.setItem(ACTIVE_AREA_SESSION_KEY, JSON.stringify(virtualPoi));
      } else {
        window.sessionStorage.removeItem(ACTIVE_AREA_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }

  function installFetchInterceptor() {
    if (window.__stAreaFetchInterceptorInstalled) return;
    window.__stAreaFetchInterceptorInstalled = true;

    const origFetch = window.fetch;
    if (typeof origFetch !== 'function') return;

    window.fetch = function (input, init) {
      const virtualArea = getActiveVirtualArea();
      const activeView = document.getElementById('active-module-view');
      const isForecastActive = activeView && activeView.dataset.activeModule === 'previsione_tartufi';

      if (virtualArea && isForecastActive) {
        try {
          const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
          if (urlStr) {
            const urlObj = new URL(urlStr, window.location.origin);
            const host = urlObj.hostname;
            if (host.includes('open-meteo.com') && urlObj.searchParams.has('latitude') && urlObj.searchParams.has('longitude')) {
              urlObj.searchParams.set('latitude', Number(virtualArea.lat).toFixed(4));
              urlObj.searchParams.set('longitude', Number(virtualArea.lng).toFixed(4));
              const nextUrl = urlObj.toString();
              if (typeof input === 'string') {
                return origFetch.call(this, nextUrl, init);
              }
              return origFetch.call(this, new Request(nextUrl, input), init);
            }
            if (host.includes('nominatim.openstreetmap.org') && urlObj.pathname.includes('/reverse')) {
              urlObj.searchParams.set('lat', Number(virtualArea.lat).toFixed(4));
              urlObj.searchParams.set('lon', Number(virtualArea.lng).toFixed(4));
              const nextUrl = urlObj.toString();
              if (typeof input === 'string') {
                return origFetch.call(this, nextUrl, init);
              }
              return origFetch.call(this, new Request(nextUrl, input), init);
            }
          }
        } catch {
          // fallback to original fetch
        }
      }
      return origFetch.call(this, input, init);
    };
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${NATIVE_SELECT_ID} {
        display: none !important;
        visibility: hidden !important;
        position: absolute !important;
        pointer-events: none !important;
        width: 0 !important;
        height: 0 !important;
      }
      #${PROXY_SELECT_ID} {
        display: block !important;
        width: 100%;
        font-size: 0.88rem;
      }
      #${PROXY_SELECT_ID} option:disabled {
        color: #e6b83a;
        font-weight: 700;
        background: #141c15;
      }
    `;
    document.head.appendChild(style);
  }

  function readLocalJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeLocalJSON(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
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

  function isInvalidPlaceName(raw) {
    const s = String(raw || '').trim();
    if (!s || s === '__altro__') return true;
    const stripped = normalizeText(s);
    if (!stripped) return true;
    if (stripped.startsWith('seleziona')) return true;
    if (stripped.startsWith('scegli')) return true;
    if (stripped.startsWith('aggiungi')) return true;
    if (stripped.includes('posizione attuale')) return true;
    if (stripped.includes('aree generiche')) return true;
    if (stripped.includes('postazioni tartufaie')) return true;
    return false;
  }

  function extractProvinceCode(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const matches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (matches && matches.length > 0) {
      for (const m of matches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
        if (PROVINCE_CENTERS[code]) return code;
      }
    }
    return null;
  }

  function detectSpecies(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) return null;
    for (const sp of SPECIES_DEF) {
      if (raw.includes(sp.token) || sp.legacy.some((lt) => raw === lt || raw.includes(lt))) {
        return sp;
      }
    }
    const norm = normalizeText(raw);
    for (const sp of SPECIES_DEF) {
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
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos' || t === 'generic_area') return false;
    return Boolean(detectSpecies(poi.marker) || detectSpecies(poi.note));
  }

  function getCanonicalAreaKey(label) {
    return normalizeText(
      String(label || '')
        .split('—')[0]
        .split(' - ')[0]
        .replace(/,?\s*provincia\s+di\s+[a-zàèéìòù\s]+$/i, '')
        .replace(/\([A-Za-z]{2}\)/g, '')
    );
  }

  function cleanPoiTitle(note) {
    return String(note || '')
      .replace(/\[Tartufo[^\]]*\]/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || 'Tartufaia';
  }

  function suggestProfileByAltitude(alt) {
    if (!Number.isFinite(alt)) return null;
    if (alt < 200) return 'umido';
    if (alt < 500) return 'equilibrato';
    if (alt < 900) return 'fresco';
    return 'ventilato';
  }

  function captureRegistroSelectOptions() {
    const regSelect = document.getElementById('reg-luogo');
    const captured = readLocalJSON(REG_LUOGHI_CACHE_KEY, []);
    const cleanSet = new Set();
    let changed = false;

    if (Array.isArray(captured)) {
      captured.forEach((val) => {
        if (!isInvalidPlaceName(val)) {
          cleanSet.add(String(val).trim());
        } else {
          changed = true;
        }
      });
    }

    if (regSelect) {
      Array.from(regSelect.options).forEach((opt) => {
        const val = String(opt.value || opt.textContent || '').trim();
        if (isInvalidPlaceName(val)) return;
        if (!cleanSet.has(val)) {
          cleanSet.add(val);
          changed = true;
        }
      });
    }

    if (changed) {
      writeLocalJSON(REG_LUOGHI_CACHE_KEY, Array.from(cleanSet));
    }
  }

  function buildGenericAreasList(poiCanonicalKeys) {
    const luoghiRaccolta = readLocalJSON('luoghi_raccolta', []);
    const customLuoghi = readLocalJSON('luoghi_raccolta_custom', []);
    const capturedLuoghi = readLocalJSON(REG_LUOGHI_CACHE_KEY, []);
    const harvests = readLocalJSON('storico_raccolta_giornaliera', []);
    const receipts = readLocalJSON('ricevute_tartufi', []);
    const vendite = readLocalJSON('storico_vendite', []);
    const altMap = readLocalJSON('smarttruffle_luoghi_altitudini', {});

    const areaMap = new Map();

    const registerPlace = (rawPlace, extra = {}) => {
      if (isInvalidPlaceName(rawPlace)) return;
      const cleanPlace = String(rawPlace || '').trim();
      const key = getCanonicalAreaKey(cleanPlace);
      if (!key || poiCanonicalKeys.has(key)) return;

      const existing = areaMap.get(key) || {
        key,
        name: cleanPlace,
        provCode: null,
        altitude: null,
        species: null,
        totalGrams: 0
      };

      if (cleanPlace.includes('(') && !existing.name.includes('(')) {
        existing.name = cleanPlace;
      }
      const pCode = extractProvinceCode(cleanPlace);
      if (pCode) existing.provCode = pCode;

      if (Number.isFinite(Number(extra.altitude))) {
        existing.altitude = Math.round(Number(extra.altitude));
      } else if (!Number.isFinite(existing.altitude)) {
        const mappedAlt = altMap[cleanPlace] ?? altMap[existing.name];
        if (Number.isFinite(Number(mappedAlt))) {
          existing.altitude = Math.round(Number(mappedAlt));
        }
      }

      if (extra.species && !existing.species) {
        existing.species = extra.species;
      }
      if (Number.isFinite(Number(extra.grams))) {
        existing.totalGrams += Number(extra.grams);
      }

      areaMap.set(key, existing);
    };

    if (Array.isArray(luoghiRaccolta)) {
      luoghiRaccolta.forEach((item) => registerPlace(typeof item === 'string' ? item : item?.nome || item?.luogo));
    }
    if (Array.isArray(customLuoghi)) {
      customLuoghi.forEach((item) => registerPlace(typeof item === 'string' ? item : item?.nome || item?.luogo));
    }
    if (Array.isArray(capturedLuoghi)) {
      capturedLuoghi.forEach((item) => registerPlace(item));
    }
    if (Array.isArray(harvests)) {
      harvests.forEach((h) => {
        if (!h) return;
        const altMatch = String(h.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
        const alt = Number.isFinite(Number(h.altitude)) ? Number(h.altitude) : (altMatch ? Number(altMatch[1]) : null);
        registerPlace(h.luogo || h.zona || h.localita, {
          altitude: alt,
          species: detectSpecies(h.specie),
          grams: parseFloat(h.peso) || 0
        });
      });
    }
    if (Array.isArray(receipts)) {
      receipts.forEach((r) => {
        if (!r) return;
        registerPlace(r.luogo || r.luogoRaccolta || r.provenienza || r.zona, {
          species: detectSpecies(r.specie),
          grams: parseFloat(r.peso) || 0
        });
      });
    }
    if (Array.isArray(vendite)) {
      vendite.forEach((v) => {
        if (!v) return;
        registerPlace(v.luogoRaccolta || v.comune || v.luogo, {
          species: detectSpecies(v.specie),
          grams: parseFloat(v.peso) || 0
        });
      });
    }

    return Array.from(areaMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  function getImmediateAreaCoords(area) {
    const cacheKey = `st_area_coords_v1_${area.key}`;
    const cached = readLocalJSON(cacheKey, null);
    if (cached && Number.isFinite(Number(cached.lat)) && Number.isFinite(Number(cached.lng))) {
      return { coords: cached, fromCache: true };
    }

    if (area.provCode && PROVINCE_CENTERS[area.provCode]) {
      const [lat, lng] = PROVINCE_CENTERS[area.provCode];
      return { coords: { lat, lng }, fromCache: false };
    }

    const gps = readLocalJSON('gps_last_known_position', null);
    if (gps && Number.isFinite(Number(gps.lat)) && Number.isFinite(Number(gps.lng))) {
      return { coords: { lat: Number(gps.lat), lng: Number(gps.lng) }, fromCache: false };
    }

    return { coords: { lat: 41.25, lng: 14.35 }, fromCache: false };
  }

  function refineAreaCoordsInBackground(area, nativeSelect) {
    if (!navigator.onLine) return;
    const queryText = area.name.replace(/\([A-Za-z]{2}\)/g, '').trim();
    if (!queryText) return;
    const cacheKey = `st_area_coords_v1_${area.key}`;

    const q = encodeURIComponent(`${queryText}, Italia`);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`;
    fetch(url, { headers: { 'Accept-Language': 'it' } })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((arr) => {
        if (!Array.isArray(arr) || !arr[0]) return;
        const lat = Number(arr[0].lat);
        const lng = Number(arr[0].lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        writeLocalJSON(cacheKey, { lat, lng });

        const cur = getActiveVirtualArea();
        if (cur && cur.key === area.key && nativeSelect) {
          cur.lat = lat;
          cur.lng = lng;
          setActiveVirtualArea(cur);
          nativeSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      })
      .catch(() => {});
  }

  function patchForecastLabelsAfterRender(areaName) {
    const resultsEl = document.getElementById('truffle-forecast-results');
    if (!resultsEl || !areaName) return;
    const paragraphs = resultsEl.querySelectorAll('p');
    paragraphs.forEach((p) => {
      if (p.innerHTML.includes('<strong>Zona:</strong>')) {
        p.innerHTML = p.innerHTML.replace(
          /(<strong>Zona:<\/strong>\s*)[^·<]+/i,
          `$1🗺️ ${areaName} `
        );
      }
    });
  }

  function activateGenericArea(area, nativeSelect) {
    const { coords, fromCache } = getImmediateAreaCoords(area);
    const virtualPoi = {
      key: area.key,
      lat: coords.lat,
      lng: coords.lng,
      note: area.name,
      marker: area.species ? area.species.token : '📍',
      altitude: Number.isFinite(area.altitude) ? area.altitude : undefined,
      type: 'generic_area'
    };
    setActiveVirtualArea(virtualPoi);

    const altInput = document.getElementById('st-forecast-altitude-input');
    const areaSelect = document.getElementById('truffle-forecast-area');
    const speciesSelect = document.getElementById('truffle-forecast-species');
    const hintEl = document.getElementById('truffle-forecast-area-hint');

    if (Number.isFinite(area.altitude)) {
      const customAltMap = readLocalJSON('smarttruffle_forecast_custom_altitudes', {});
      customAltMap.current_gps = area.altitude;
      writeLocalJSON('smarttruffle_forecast_custom_altitudes', customAltMap);

      if (altInput) {
        altInput.dataset.boundLoc = `area_${area.key}`;
        altInput.value = String(area.altitude);
      }

      const suggestedProf = suggestProfileByAltitude(area.altitude);
      if (areaSelect && suggestedProf) {
        areaSelect.value = suggestedProf;
      }

      if (hintEl && areaSelect) {
        const profText = areaSelect.selectedOptions[0]?.textContent || '';
        hintEl.dataset.customAltApplied = `area_${area.key}:${area.altitude}`;
        hintEl.innerHTML = `⛰️ Quota area impostata: <strong>${area.altitude} m s.l.m.</strong> → profilo: <strong>${profText}</strong>`;
        hintEl.style.display = 'block';
      }
    } else if (altInput) {
      altInput.dataset.boundLoc = `area_${area.key}`;
      altInput.value = '';
    }

    if (area.species && speciesSelect) {
      const targetId = String(area.species.id);
      const matchingOpt = Array.from(speciesSelect.options).find(
        (opt) => opt.value === targetId || normalizeText(opt.textContent).includes(normalizeText(area.species.label))
      );
      if (matchingOpt && speciesSelect.value !== matchingOpt.value) {
        speciesSelect.value = matchingOpt.value;
      }
    }

    if (nativeSelect) {
      const hasCurrentGps = Array.from(nativeSelect.options).some((o) => o.value === 'current_gps');
      if (hasCurrentGps) {
        nativeSelect.value = 'current_gps';
      }
      nativeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }

    setTimeout(() => patchForecastLabelsAfterRender(area.name), 350);
    setTimeout(() => patchForecastLabelsAfterRender(area.name), 1100);

    if (!fromCache) {
      refineAreaCoordsInBackground(area, nativeSelect);
    }
  }

  function ensureProxySelect(nativeSelect) {
    nativeSelect.style.setProperty('display', 'none', 'important');
    nativeSelect.style.setProperty('visibility', 'hidden', 'important');
    nativeSelect.setAttribute('aria-hidden', 'true');
    nativeSelect.tabIndex = -1;

    let proxySelect = document.getElementById(PROXY_SELECT_ID);
    if (!proxySelect) {
      proxySelect = document.createElement('select');
      proxySelect.id = PROXY_SELECT_ID;
      proxySelect.className = nativeSelect.className || 'mod-input';
      nativeSelect.parentNode.insertBefore(proxySelect, nativeSelect.nextSibling);
    }
    return proxySelect;
  }

  function syncForecastUI() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const nativeSelect = document.getElementById(NATIVE_SELECT_ID);
    if (!nativeSelect) return;

    const proxySelect = ensureProxySelect(nativeSelect);

    const rawPois = readLocalJSON('poi_list', []);
    const validPois = [];
    const poiCanonicalKeys = new Set();

    rawPois.forEach((poi, idx) => {
      if (!poi) return;
      if (!hasRecognizableTruffleSpecies(poi)) return;
      const species = detectSpecies(poi.marker) || detectSpecies(poi.note);
      const title = cleanPoiTitle(poi.note);
      const key = getCanonicalAreaKey(title);
      if (key) poiCanonicalKeys.add(key);
      validPois.push({ poi, idx, species, title, key });
    });

    const genericAreas = buildGenericAreasList(poiCanonicalKeys);
    const sig = JSON.stringify({
      areas: genericAreas.map((a) => `${a.name}:${a.altitude}:${a.totalGrams}`),
      pois: validPois.map((p) => `${p.idx}:${p.title}:${p.poi.altitude}`)
    });

    if (sig !== lastSignature || proxySelect.options.length === 0) {
      const nameCounts = {};
      validPois.forEach((p) => {
        nameCounts[p.key] = (nameCounts[p.key] || 0) + 1;
      });
      const nameSeen = {};

      proxySelect.innerHTML = '';

      const gpsOpt = document.createElement('option');
      gpsOpt.value = 'current_gps';
      gpsOpt.textContent = '📍 Posizione attuale GPS';
      proxySelect.appendChild(gpsOpt);

      if (genericAreas.length > 0) {
        const sepAreas = document.createElement('option');
        sepAreas.disabled = true;
        sepAreas.textContent = '── 🗺️ AREE GENERICHE / REGISTRO ──';
        proxySelect.appendChild(sepAreas);

        genericAreas.forEach((area) => {
          const opt = document.createElement('option');
          opt.value = `area_${area.key}`;
          opt.dataset.areaKey = area.key;
          const parts = [`🗺️ ${area.name}`];
          if (area.species) parts.push(area.species.label);
          if (Number.isFinite(area.altitude)) parts.push(`${area.altitude}m`);
          if (area.totalGrams > 0) parts.push(`${Math.round(area.totalGrams)}g`);
          opt.textContent = parts.join(' · ');
          proxySelect.appendChild(opt);
        });
      }

      if (validPois.length > 0) {
        const sepPois = document.createElement('option');
        sepPois.disabled = true;
        sepPois.textContent = '── 📍 POSTAZIONI TARTUFAIE MAPPATE ──';
        proxySelect.appendChild(sepPois);

        validPois.forEach((item) => {
          nameSeen[item.key] = (nameSeen[item.key] || 0) + 1;
          const numTag = nameCounts[item.key] > 1 ? ` #${nameSeen[item.key]}` : '';
          const opt = document.createElement('option');
          opt.value = `poi_${item.idx}`;
          const parts = [`${item.title}${numTag}`];
          if (item.species) parts.push(item.species.label);
          if (Number.isFinite(Number(item.poi.altitude))) {
            parts.push(`${Math.round(Number(item.poi.altitude))}m`);
          }
          parts.push(`(${Number(item.poi.lat).toFixed(3)}, ${Number(item.poi.lng).toFixed(3)})`);
          opt.textContent = parts.join(' · ');
          proxySelect.appendChild(opt);
        });
      }

      lastSignature = sig;
    }

    const activeVirtual = getActiveVirtualArea();
    if (activeVirtual && selectedProxyValue.startsWith('area_')) {
      if (Array.from(proxySelect.options).some((o) => o.value === selectedProxyValue)) {
        proxySelect.value = selectedProxyValue;
      }
      patchForecastLabelsAfterRender(activeVirtual.note);
    } else if (Array.from(proxySelect.options).some((o) => o.value === selectedProxyValue)) {
      proxySelect.value = selectedProxyValue;
    } else {
      selectedProxyValue = 'current_gps';
      proxySelect.value = 'current_gps';
    }

    if (!proxySelect.dataset.stProxyBound) {
      proxySelect.dataset.stProxyBound = 'true';

      proxySelect.addEventListener('change', (e) => {
        e.stopPropagation();
        const val = proxySelect.value || 'current_gps';
        selectedProxyValue = val;

        if (val.startsWith('area_')) {
          const areaKey = val.slice(5);
          const allAreas = buildGenericAreasList(poiCanonicalKeys);
          const foundArea = allAreas.find((a) => a.key === areaKey);
          if (foundArea) {
            activateGenericArea(foundArea, nativeSelect);
          }
        } else {
          setActiveVirtualArea(null);
          if (Array.from(nativeSelect.options).some((o) => o.value === val)) {
            nativeSelect.value = val;
          }
          nativeSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
  }

  function runAll() {
    injectStyle();
    captureRegistroSelectOptions();
    syncForecastUI();
  }

  function scheduleRun(delay) {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runAll, delay);
  }

  function init() {
    installFetchInterceptor();
    runAll();
    document.addEventListener('click', (e) => {
      if (e.target && (e.target.id === PROXY_SELECT_ID || e.target.id === NATIVE_SELECT_ID)) return;
      scheduleRun(150);
    }, true);
    document.addEventListener('change', (e) => {
      if (e.target && (e.target.id === PROXY_SELECT_ID || e.target.id === NATIVE_SELECT_ID)) return;
      scheduleRun(120);
    }, true);

    const observer = new MutationObserver(() => {
      scheduleRun(80);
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
