/**
 * SmartTrufflePath - Filtro Elenco Tartufaie per Previsione Uscita Tartufi
 * Mostra nel menu a tendina di Previsione Uscita Tartufi esclusivamente i punti salvati
 * in `poi_list` riconoscibili tramite un'icona/marker di specie di tartufo (Legge 752/1985),
 * mantenendo tutti i punti GPS distinti anche se nello stesso comune (differenziati da
 * specie e coordinate/quota quando necessario).
 * Posizione nel repository: js/forecast-truffle-poi-filter.js e public/js/forecast-truffle-poi-filter.js
 */
(function () {
  'use strict';

  const TRUFFLE_SPECIES_MAP = [
    { token: '[Tartufo Bianco Pregiato]', label: 'Bianco Pregiato', aliases: ['[Tartufo Bianco]', '🥔', 'BP'], keywords: ['magnatum', 'bianco pregiato', 'tartufo bianco'] },
    { token: '[Tartufo Nero Pregiato]', label: 'Nero Pregiato', aliases: ['[Tartufo Nero]', '⚫', 'NP'], keywords: ['melanosporum', 'nero pregiato', 'norcia'] },
    { token: '[Tartufo Nero Liscio]', label: 'Nero Liscio', aliases: ['🟤', 'NL'], keywords: ['macrosporum', 'nero liscio'] },
    { token: '[Tartufo Nero Brumale]', label: 'Nero Brumale', aliases: ['❄️', 'BR'], keywords: ['brumale', 'moscatuto'] },
    { token: '[Tartufo Brumale Moscato]', label: 'Brumale Moscato', aliases: ['🪻', 'MO'], keywords: ['moschatum', 'moscato'] },
    { token: '[Tartufo Scorzone]', label: 'Scorzone Estivo', aliases: ['☀️', 'SE'], keywords: ['aestivum', 'scorzone'] },
    { token: '[Tartufo Uncinato]', label: 'Uncinato', aliases: ['🍂', 'UN'], keywords: ['uncinatum', 'uncinato'] },
    { token: '[Tartufo Bianchetto]', label: 'Bianchetto', aliases: ['⚪', 'BM'], keywords: ['borchii', 'albidum', 'bianchetto', 'marzuolo'] },
    { token: '[Tartufo Nero Ordinario]', label: 'Nero Ordinario', aliases: ['🪨', 'NM'], keywords: ['mesentericum', 'bagnolese', 'nero ordinario'] }
  ];

  function readPois() {
    try {
      const raw = localStorage.getItem('poi_list');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function detectTruffleSpeciesFromPoi(poi) {
    if (!poi) return null;
    const type = String(poi.type || '').trim().toLowerCase();
    if (type === 'auto' || type === 'sos') return null;

    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const rawMarker = String(poi.marker || '').trim();
    if (!rawMarker) return null;

    for (const sp of TRUFFLE_SPECIES_MAP) {
      if (rawMarker === sp.token || rawMarker.includes(sp.token) || sp.aliases.includes(rawMarker)) {
        return sp;
      }
    }

    const lowerMarker = rawMarker.toLowerCase();
    for (const sp of TRUFFLE_SPECIES_MAP) {
      if (sp.keywords.some((kw) => lowerMarker.includes(kw))) {
        return sp;
      }
    }

    return null;
  }

  function cleanPoiBaseName(note) {
    let cleaned = String(note || '').trim();
    cleaned = cleaned.replace(/^(?:\[Tartufo[^\]]+\]|📩|📍|🚫|🛃|🍄|🏠|🛖|🏪|🏨|🏥)\s*/i, '').trim();
    cleaned = cleaned
      .replace(/\s*[—\-–]\s*(?:Tartufo\s+)?(?:Bianco\s+Pregiato|Nero\s+Pregiato|Scorzone(?:\s+Estivo)?|Uncinato|Bianchetto(?:\s*\/\s*Marzuolo)?|Nero\s+Brumale|Brumale\s+Moscato|Nero\s+Liscio|Nero\s+Ordinario|Tuber\s+[a-z]+)(?:\s*\([^)]*\))?\s*$/i, '')
      .trim();
    return cleaned || 'Tartufaia';
  }

  function filterAndSyncForecastLocationSelect() {
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'previsione_tartufi') return;

    const locationSelect = document.getElementById('truffle-forecast-location');
    if (!locationSelect) return;

    const pois = readPois();
    const validEntries = [];
    const baseNameCounts = {};

    pois.forEach((poi, originalIndex) => {
      const species = detectTruffleSpeciesFromPoi(poi);
      if (!species) return;
      const baseName = cleanPoiBaseName(poi.note);
      baseNameCounts[baseName] = (baseNameCounts[baseName] || 0) + 1;
      validEntries.push({
        originalIndex,
        poi,
        species,
        baseName
      });
    });

    const signature = validEntries
      .map((e) => `${e.originalIndex}:${e.baseName}:${e.species.token}:${Number(e.poi.lat).toFixed(4)},${Number(e.poi.lng).toFixed(4)}:${e.poi.altitude ?? ''}`)
      .join('|');

    if (locationSelect.dataset.truffleFilteredSig === signature) return;

    const prevValue = locationSelect.value || 'current_gps';
    const gpsOpt = Array.from(locationSelect.options).find((o) => o.value === 'current_gps');

    locationSelect.innerHTML = '';

    const firstOpt = document.createElement('option');
    firstOpt.value = 'current_gps';
    firstOpt.textContent = gpsOpt ? gpsOpt.textContent : '📍 Posizione attuale GPS';
    locationSelect.appendChild(firstOpt);

    const seenByBaseName = {};

    validEntries.forEach(({ originalIndex, poi, species, baseName }) => {
      seenByBaseName[baseName] = (seenByBaseName[baseName] || 0) + 1;
      const isDuplicateComune = baseNameCounts[baseName] > 1;

      const opt = document.createElement('option');
      opt.value = `poi_${originalIndex}`;

      if (isDuplicateComune) {
        const altPart = Number.isFinite(Number(poi.altitude)) ? ` · ${Math.round(Number(poi.altitude))}m` : '';
        const coordPart = `${Number(poi.lat).toFixed(3)}, ${Number(poi.lng).toFixed(3)}`;
        opt.textContent = `${baseName} #${seenByBaseName[baseName]} · ${species.label} (${coordPart}${altPart})`;
      } else {
        opt.textContent = `${baseName} · ${species.label}`;
      }

      locationSelect.appendChild(opt);
    });

    locationSelect.dataset.truffleFilteredSig = signature;

    const hasPrev = Array.from(locationSelect.options).some((o) => o.value === prevValue);
    locationSelect.value = hasPrev ? prevValue : 'current_gps';
  }

  function init() {
    filterAndSyncForecastLocationSelect();
    document.addEventListener('change', () => setTimeout(filterAndSyncForecastLocationSelect, 50), true);
    document.addEventListener('click', () => setTimeout(filterAndSyncForecastLocationSelect, 100), true);

    const observer = new MutationObserver(() => {
      filterAndSyncForecastLocationSelect();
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
