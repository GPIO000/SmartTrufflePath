/**
 * SmartTrufflePath - Filtro Tartufaie per Previsione Uscita Tartufi (POI + Registro Ritrovamenti)
 * 1. Mantiene nella tendina di Previsione Uscita Tartufi solo i punti salvati sulla mappa
 *    riconoscibili dall'icona specifica della specie di tartufo (mantenendo tutti i punti GPS distinti).
 * 2. Aggiunge alla stessa tendina anche i luoghi di ritrovamento registrati nel Registro Giornaliero
 *    (es. Massiccio del Matese (CE)) non gia' presenti come punti GPS sulla mappa.
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';

  const TRUFFLE_SPECIES_LIST = [
    { id: 0, token: '[Tartufo Bianco Pregiato]', legacy: ['[Tartufo Bianco]', '🥔', 'BP'], label: 'Bianco Pregiato', keys: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { id: 1, token: '[Tartufo Nero Pregiato]', legacy: ['[Tartufo Nero]', '⚫', 'NP'], label: 'Nero Pregiato', keys: ['melanosporum', 'nero pregiato', 'norcia'] },
    { id: 2, token: '[Tartufo Nero Liscio]', legacy: ['🟤', 'NL'], label: 'Nero Liscio', keys: ['macrosporum', 'nero liscio'] },
    { id: 3, token: '[Tartufo Nero Brumale]', legacy: ['❄️', 'BR'], label: 'Nero Brumale', keys: ['brumale', 'moscatuto'] },
    { id: 4, token: '[Tartufo Brumale Moscato]', legacy: ['🪻', 'MO'], label: 'Brumale Moscato', keys: ['moschatum', 'moscato'] },
    { id: 5, token: '[Tartufo Scorzone]', legacy: ['☀️', 'SE'], label: 'Scorzone Estivo', keys: ['aestivum', 'scorzone'] },
    { id: 6, token: '[Tartufo Uncinato]', legacy: ['🍂', 'UN'], label: 'Uncinato', keys: ['uncinatum', 'uncinato'] },
    { id: 7, token: '[Tartufo Bianchetto]', legacy: ['⚪', 'BM'], label: 'Bianchetto / Marzuolo', keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { id: 8, token: '[Tartufo Nero Ordinario]', legacy: ['🪨', 'NM'], label: 'Nero Ordinario', keys: ['mesentericum', 'bagnolese', 'bagnoli', 'nero ordinario'] }
  ];

  const NON_TRUFFLE_MARKERS = new Set(['📍', '📩', '🚫', '🛃', '🍄', '🏠', '🛖', '🏪', '🏨', '🏥', '🚗', '🆘']);

  let isUpdating = false;
  let timer = null;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9àèéìòù]+/gi, ' ').trim();
  }

  function detectSpeciesFromPoi(poi) {
    if (!poi) return null;
    const t = String(poi.type || '').trim().toLowerCase();
    if (t === 'auto' || t === 'sos') return null;

    const marker = String(poi.marker || '').trim();
    if (NON_TRUFFLE_MARKERS.has(marker)) return null;

    if (marker) {
      for (const sp of TRUFFLE_SPECIES_LIST) {
        if (marker === sp.token || marker.includes(sp.token) || sp.legacy.includes(marker)) {
          return sp;
        }
      }
    }

    const noteRaw = String(poi.note || '');
    for (const sp of TRUFFLE_SPECIES_LIST) {
      if (noteRaw.includes(sp.token)) return sp;
    }

    const low = noteRaw.toLowerCase();
    if (low.includes('mesentericum')) return TRUFFLE_SPECIES_LIST[8];
    if (low.includes('magnatum')) return TRUFFLE_SPECIES_LIST[0];
    if (low.includes('melanosporum')) return TRUFFLE_SPECIES_LIST[1];
    if (low.includes('macrosporum')) return TRUFFLE_SPECIES_LIST[2];
    if (low.includes('moschatum')) return TRUFFLE_SPECIES_LIST[4];
    if (low.includes('brumale')) return TRUFFLE_SPECIES_LIST[3];
    if (low.includes('aestivum')) return TRUFFLE_SPECIES_LIST[5];
    if (low.includes('uncinatum')) return TRUFFLE_SPECIES_LIST[6];
    if (low.includes('borchii') || low.includes('albidum')) return TRUFFLE_SPECIES_LIST[7];

    const n = norm(noteRaw);
    for (const sp of TRUFFLE_SPECIES_LIST) {
      if (sp.keys.some((k) => n.includes(k))) return sp;
    }
    return null;
  }

  function detectSpeciesFromText(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    for (const sp of TRUFFLE_SPECIES_LIST) {
      if (raw.includes(sp.token) || sp.legacy.includes(raw)) return sp;
    }
    const low = raw.toLowerCase();
    if (low.includes('mesentericum')) return TRUFFLE_SPECIES_LIST[8];
    if (low.includes('magnatum')) return TRUFFLE_SPECIES_LIST[0];
    if (low.includes('melanosporum')) return TRUFFLE_SPECIES_LIST[1];
    if (low.includes('macrosporum')) return TRUFFLE_SPECIES_LIST[2];
    if (low.includes('moschatum')) return TRUFFLE_SPECIES_LIST[4];
    if (low.includes('brumale')) return TRUFFLE_SPECIES_LIST[3];
    if (low.includes('aestivum')) return TRUFFLE_SPECIES_LIST[5];
    if (low.includes('uncinatum')) return TRUFFLE_SPECIES_LIST[6];
    if (low.includes('borchii') || low.includes('albidum')) return TRUFFLE_SPECIES_LIST[7];
    const n = norm(raw);
    for (const sp of TRUFFLE_SPECIES_LIST) {
      if (sp.keys.some((k) => n.includes(k))) return sp;
    }
    return null;
  }

  function cleanPlaceName(note) {
    let s = String(note || '').trim();
    s = s.replace(/^\s*\[Tartufo[^\]]+\]\s*/i, '');
    s = s.replace(/^\s*(?:🥔|⚫|🟤|❄️|🪻|☀️|🍂|⚪|🪨|📍)\s*/u, '');
    s = s.replace(/\s*[—\-–]\s*(?:Tartufo\s+)?(?:Bianco\s+Pregiato|Nero\s+Pregiato|Scorzone(?:\s+Estivo)?|Uncinato|Bianchetto(?:\s*\/\s*Marzuolo)?|Nero\s+Brumale|Brumale\s+Moscato|Nero\s+Liscio|Nero\s+Ordinario|Tuber\s+[a-z]+)(?:\s*\([^)]*\))?\s*$/i, '');
    return s.trim() || 'Tartufaia';
  }

  function getHarvestPlace(h) {
    if (!h || typeof h !== 'object') return '';
    return String(h.luogo || h.zona || h.localita || h.area || h.comune || '').trim();
  }

  function getHarvestAltitude(h, altMap) {
    if (Number.isFinite(Number(h?.altitude))) return Math.round(Number(h.altitude));
    const noteMatch = String(h?.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (noteMatch) return parseInt(noteMatch[1], 10);
    const place = getHarvestPlace(h);
    if (place && Number.isFinite(Number(altMap[place]))) return Math.round(Number(altMap[place]));
    return null;
  }

  function filterForecastLocationSelect() {
    if (isUpdating) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const select = document.getElementById('truffle-forecast-location');
    if (!select) return;

    const pois = readJSON('poi_list', []);
    const harvestHistory = readJSON('storico_raccolta_giornaliera', []);
    const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
    const altMap = readJSON(ALTITUDE_MAP_KEY, {});

    // 1. Punti GPS salvati sulla mappa con icona specifica di tartufo (tutti i punti GPS distinti)
    const validPois = [];
    pois.forEach((poi, idx) => {
      const lat = Number(poi?.lat);
      const lng = Number(poi?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const sp = detectSpeciesFromPoi(poi);
      if (!sp) return;
      const baseName = cleanPlaceName(poi.note);
      const alt = Number.isFinite(Number(poi.altitude))
        ? Math.round(Number(poi.altitude))
        : (Number.isFinite(Number(customAltMap[`poi_${idx}`])) ? Math.round(Number(customAltMap[`poi_${idx}`])) : null);
      validPois.push({
        value: `poi_${idx}`,
        baseName,
        normName: norm(baseName),
        species: sp,
        lat,
        lng,
        alt
      });
    });

    const nameCounts = {};
    validPois.forEach((item) => {
      nameCounts[item.normName] = (nameCounts[item.normName] || 0) + 1;
    });
    const nameSeq = {};

    const poiOptions = validPois.map((item) => {
      let label = item.baseName;
      if (nameCounts[item.normName] > 1) {
        nameSeq[item.normName] = (nameSeq[item.normName] || 0) + 1;
        label += ` #${nameSeq[item.normName]}`;
      }
      label += ` · ${item.species.label}`;
      if (nameCounts[item.normName] > 1) {
        label += ` (${item.lat.toFixed(3)}, ${item.lng.toFixed(3)})`;
      }
      if (Number.isFinite(item.alt)) {
        label += ` · ${item.alt}m`;
      }
      return { value: item.value, label };
    });

    // 2. Luoghi di ritrovamento registrati nel Registro Giornaliero (non gia' presenti tra i POI)
    const poiNormSet = new Set(validPois.map((p) => p.normName));
    const harvestPlacesMap = new Map();
    harvestHistory.forEach((h) => {
      const place = getHarvestPlace(h);
      if (!place) return;
      const nPlace = norm(place);
      if (!nPlace) return;
      const corePlace = norm(place.replace(/\([A-Za-z]{2}\)/g, ''));
      if (poiNormSet.has(nPlace) || (corePlace && poiNormSet.has(corePlace))) return;

      const sp = detectSpeciesFromText(h.specie || '');
      const alt = getHarvestAltitude(h, altMap);
      if (!harvestPlacesMap.has(nPlace)) {
        harvestPlacesMap.set(nPlace, {
          place,
          speciesLabel: sp ? sp.label : '',
          alt
        });
      } else if (Number.isFinite(alt)) {
        harvestPlacesMap.get(nPlace).alt = alt;
      }
    });

    const harvestOptions = Array.from(harvestPlacesMap.values()).map((hp) => {
      let label = `📒 ${hp.place}`;
      if (hp.speciesLabel) label += ` · ${hp.speciesLabel}`;
      if (Number.isFinite(hp.alt)) label += ` · ${hp.alt}m`;
      return {
        value: `reg_luogo_${encodeURIComponent(hp.place)}`,
        label
      };
    });

    const allOptions = [...poiOptions, ...harvestOptions];
    const sig = allOptions.map((o) => `${o.value}:${o.label}`).join('|');
    if (select.dataset.stPoiFilteredSig === sig) return;

    isUpdating = true;
    try {
      const prevValue = select.value;
      const gpsOpt = Array.from(select.options).find((o) => o.value === 'current_gps') || select.options[0];

      select.innerHTML = '';
      if (gpsOpt) {
        select.appendChild(gpsOpt);
      } else {
        const opt = document.createElement('option');
        opt.value = 'current_gps';
        opt.textContent = '📍 Posizione attuale GPS';
        select.appendChild(opt);
      }

      allOptions.forEach(({ value, label }) => {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = label;
        select.appendChild(opt);
      });

      if (prevValue && Array.from(select.options).some((o) => o.value === prevValue)) {
        select.value = prevValue;
      } else {
        select.value = 'current_gps';
      }

      select.dataset.stPoiFilteredSig = sig;
    } finally {
      isUpdating = false;
    }
  }

  function scheduleFilter() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(filterForecastLocationSelect, 120);
  }

  function init() {
    scheduleFilter();
    document.addEventListener('click', scheduleFilter, true);
    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'truffle-forecast-location') return;
      scheduleFilter();
    }, true);

    const observer = new MutationObserver(() => {
      if (isUpdating) return;
      const activeView = document.getElementById('active-module-view');
      if (activeView && activeView.dataset.activeModule === 'previsione_tartufi') {
        scheduleFilter();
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
