/**
 * SmartTrufflePath - Modulo Dedicato Numerazione Progressiva (#1, #2...) e Comune/Provincia
 * File: js/visit-poi-enhancer.js (da copiare anche in public/js/visit-poi-enhancer.js)
 *
 * Funzionalità:
 * 1. Assegna e mantiene un numero progressivo (#1, #2, #3...) per ogni punto "Da visitare" in `poi_list`.
 * 2. Stampa il numero direttamente dentro i pin SVG azzurri/oro su entrambe le mappe e nell'elenco POI.
 * 3. Ricava Comune e Provincia riusando le funzioni di geocoding dell'app o i POI vicini in cache,
 *    e aggiunge un campo "Comune / Provincia" pre-compilato nella finestra di salvataggio.
 */

(function () {
  'use strict';

  const POI_STORAGE_KEY = 'poi_list';
  const FUTURE_VISIT_TYPE = 'to_visit';
  const FIXED_PREFIX = 'Da visitare';
  const DIALOG_ID = 'st-future-visit-dialog';
  const NEARBY_MUNICIPALITY_RADIUS_DEG = 0.045; // ~5 km

  let isUpdatingStorage = false;
  let isUpdatingDom = false;
  let syncTimer = null;

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === FUTURE_VISIT_TYPE) return true;
    const noteStr = String(poi.note || '').trim().toLowerCase();
    return /^#?\d*\s*da visitare/i.test(noteStr);
  }

  function isCloseCoords(lat1, lng1, lat2, lng2, thresholdDeg) {
    const tol = thresholdDeg || 0.0003;
    const dLat = Math.abs(Number(lat1) - Number(lat2));
    const dLng = Math.abs(Number(lng1) - Number(lng2));
    if (!Number.isFinite(dLat) || !Number.isFinite(dLng)) return false;
    return dLat <= tol && dLng <= tol;
  }

  function buildNumberedVisitSvg(num, inlineMode) {
    const label = String(num || '');
    const fontSize = label.length >= 3 ? '8.5' : label.length === 2 ? '10' : '11.5';
    const w = inlineMode ? 24 : 34;
    const h = inlineMode ? 28 : 42;
    const extraStyle = inlineMode ? ' style="vertical-align:middle;flex-shrink:0;"' : '';

    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 34 42" fill="none"${extraStyle}>
        <path d="M17 2C9.82 2 4 7.82 4 15C4 24.25 17 38 17 38C17 38 30 24.25 30 15C30 7.82 24.18 2 17 2Z"
              fill="#0284c7" stroke="#facc15" stroke-width="2.3"/>
        <circle cx="17" cy="14.5" r="8.2" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>
        <text x="17" y="18.3" text-anchor="middle" fill="#facc15"
              font-family="system-ui,-apple-system,sans-serif" font-weight="800"
              font-size="${fontSize}">${label}</text>
      </svg>
    `.trim();
  }

  function stripNumberAndVisitPrefix(rawText) {
    return String(rawText || '')
      .replace(/^#\d+\s*/i, '')
      .replace(/^da visitare\s*(?:[—\-:]\s*)?/i, '')
      .trim();
  }

  function extractMunicipalityFromPoi(poi) {
    if (!poi || typeof poi !== 'object') return '';
    if (poi.municipality && String(poi.municipality).trim()) {
      return String(poi.municipality).trim();
    }
    const candidates = [poi.city, poi.town, poi.village, poi.comune, poi.placeName, poi.locationName];
    for (let i = 0; i < candidates.length; i += 1) {
      if (candidates[i] && String(candidates[i]).trim()) {
        const prov = poi.province || poi.provincia || poi.provinceCode || '';
        const base = String(candidates[i]).trim();
        return prov && !base.includes(`(${prov})`) ? `${base} (${prov})` : base;
      }
    }

    const noteClean = stripNumberAndVisitPrefix(poi.note || poi.name || '');
    const parts = noteClean.split(/\s*[—\-]\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0 && /\([A-Z]{2}\)/.test(parts[0])) {
      return parts[0];
    }
    return '';
  }

  function findNearestKnownMunicipality(lat, lng, list) {
    let bestDist = Infinity;
    let bestLabel = '';

    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item) continue;
      const dLat = Number(item.lat) - Number(lat);
      const dLng = Number(item.lng) - Number(lng);
      const dist = Math.hypot(dLat, dLng);
      if (dist > NEARBY_MUNICIPALITY_RADIUS_DEG || dist >= bestDist) continue;

      const muni = extractMunicipalityFromPoi(item);
      if (muni) {
        bestDist = dist;
        bestLabel = muni;
        continue;
      }

      if (!isFutureVisitPoi(item)) {
        const raw = String(item.note || item.name || '').trim();
        const firstPart = raw.split(/\s*[—\-]\s*/)[0].trim();
        if (
          firstPart &&
          firstPart.length >= 3 &&
          firstPart.length <= 42 &&
          !/^(bianco|nero|scorzone|uncinato|bianchetto|brumale|tartufaia|segnaposto)/i.test(firstPart)
        ) {
          bestDist = dist;
          bestLabel = firstPart;
        }
      }
    }

    return bestLabel;
  }

  function formatVisitNoteWithNumberAndPlace(poi, visitNum, fallbackList) {
    const existingMuni =
      extractMunicipalityFromPoi(poi) || findNearestKnownMunicipality(poi.lat, poi.lng, fallbackList);

    let body = stripNumberAndVisitPrefix(poi.note || '');
    if (existingMuni && body.toLowerCase().startsWith(existingMuni.toLowerCase())) {
      body = body.slice(existingMuni.length).replace(/^[\s—\-:]+/, '').trim();
    }

    const segments = [`#${visitNum} ${FIXED_PREFIX}`];
    if (existingMuni) segments.push(existingMuni);
    if (body) segments.push(body);

    return {
      formattedNote: segments.join(' — '),
      municipality: existingMuni
    };
  }

  function normalizeVisitNumbersAndPlaces(list) {
    if (!Array.isArray(list)) return { list: [], changed: false };

    const visitItems = list
      .filter(isFutureVisitPoi)
      .sort((a, b) => {
        const tA = a.savedAt ? new Date(a.savedAt).getTime() : 0;
        const tB = b.savedAt ? new Date(b.savedAt).getTime() : 0;
        return tA - tB;
      });

    const numByRef = new Map();
    visitItems.forEach((item, idx) => {
      numByRef.set(item, idx + 1);
    });

    let changed = false;
    const updated = list.map((item) => {
      if (!isFutureVisitPoi(item)) return item;
      const visitNum = numByRef.get(item) || 1;
      const { formattedNote, municipality } = formatVisitNoteWithNumberAndPlace(
        item,
        visitNum,
        list
      );

      if (
        item.visitNumber !== visitNum ||
        item.note !== formattedNote ||
        (municipality && item.municipality !== municipality)
      ) {
        changed = true;
        return {
          ...item,
          visitNumber: visitNum,
          municipality: municipality || item.municipality || '',
          note: formattedNote
        };
      }
      return item;
    });

    return { list: updated, changed };
  }

  function readAndNormalizePois() {
    let rawList = [];
    try {
      const raw = localStorage.getItem(POI_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) rawList = parsed;
    } catch {
      return [];
    }

    const { list, changed } = normalizeVisitNumbersAndPlaces(rawList);
    if (changed && !isUpdatingStorage) {
      isUpdatingStorage = true;
      try {
        localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Ignora errori quota storage
      } finally {
        isUpdatingStorage = false;
      }
    }

    const runtimeTargets = [
      window.poiList,
      window.appState && window.appState.poiList,
      window.state && window.state.poiList
    ];
    runtimeTargets.forEach((arr) => {
      if (Array.isArray(arr)) {
        arr.length = 0;
        list.forEach((entry) => arr.push(entry));
      }
    });

    return list;
  }

  function formatReverseGeocodeResult(res) {
    if (!res) return '';
    if (typeof res === 'string') return res.trim();
    if (typeof res === 'object') {
      const addr = res.address || res;
      const town =
        addr.municipality ||
        addr.city ||
        addr.town ||
        addr.village ||
        addr.hamlet ||
        addr.comune ||
        addr.name ||
        '';
      const provRaw =
        addr.provinceCode ||
        addr.provincia ||
        addr.county ||
        addr.province ||
        addr.state_district ||
        '';
      const cleanTown = String(town).trim();
      const cleanProv = String(provRaw).replace(/^Provincia di\s+/i, '').trim();
      if (cleanTown && cleanProv && !cleanTown.includes(`(${cleanProv})`)) {
        const provDisplay = cleanProv.length === 2 ? cleanProv.toUpperCase() : cleanProv;
        return `${cleanTown} (${provDisplay})`;
      }
      return cleanTown;
    }
    return '';
  }

  async function resolveMunicipalityUsingAppFunctions(lat, lng) {
    const fnCandidates = [
      window.reverseGeocode,
      window.getReverseGeocode,
      window.fetchMunicipalityName,
      window.getLocationName,
      window.resolvePlaceName,
      window.appState && window.appState.reverseGeocode
    ].filter((fn) => typeof fn === 'function');

    for (let i = 0; i < fnCandidates.length; i += 1) {
      try {
        const out = await fnCandidates[i](lat, lng);
        const formatted = formatReverseGeocodeResult(out);
        if (formatted) return formatted;
      } catch {
        // Prova il candidato successivo
      }
    }

    return '';
  }

  function enrichMissingMunicipalitiesAsync() {
    const list = readAndNormalizePois();
    const pending = list.filter((p) => isFutureVisitPoi(p) && !extractMunicipalityFromPoi(p));
    if (pending.length === 0) return;

    pending.forEach(async (targetPoi) => {
      const resolved = await resolveMunicipalityUsingAppFunctions(targetPoi.lat, targetPoi.lng);
      if (!resolved) return;

      const latest = readAndNormalizePois();
      let updatedAny = false;
      const nextList = latest.map((item) => {
        if (isFutureVisitPoi(item) && isCloseCoords(item.lat, item.lng, targetPoi.lat, targetPoi.lng)) {
          updatedAny = true;
          return {
            ...item,
            municipality: resolved
          };
        }
        return item;
      });

      if (updatedAny) {
        const { list: normalized } = normalizeVisitNumbersAndPlaces(nextList);
        isUpdatingStorage = true;
        try {
          localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(normalized));
        } catch {
          // Ignora errori storage
        } finally {
          isUpdatingStorage = false;
        }
        applyEnhancementsEverywhere();
      }
    });
  }

  function enhanceDialogWithMunicipalityField(dialogEl) {
    if (!dialogEl || dialogEl.dataset.stMunicipalityEnhanced === '1') return;
    const noteInput = dialogEl.querySelector('#st-sync-visit-note-input');
    const saveBtn = dialogEl.querySelector('#st-sync-visit-save-btn');
    if (!noteInput || !saveBtn) return;

    dialogEl.dataset.stMunicipalityEnhanced = '1';

    const coordsMatch = (dialogEl.textContent || '').match(
      /Lat:\s*(-?\d+\.\d+)\s*·\s*Lng:\s*(-?\d+\.\d+)/i
    );
    const lat = coordsMatch ? parseFloat(coordsMatch[1]) : NaN;
    const lng = coordsMatch ? parseFloat(coordsMatch[2]) : NaN;

    const list = readAndNormalizePois();
    const nextNum = list.filter(isFutureVisitPoi).length + 1;
    const nearMuni =
      Number.isFinite(lat) && Number.isFinite(lng)
        ? findNearestKnownMunicipality(lat, lng, list)
        : '';

    const titleEl = dialogEl.querySelector('div[style*="color:#38bdf8"]');
    if (titleEl) {
      titleEl.textContent = `#${nextNum} ${FIXED_PREFIX}`;
    }

    const badgeWrapper = dialogEl.querySelector('svg');
    if (badgeWrapper && badgeWrapper.parentElement) {
      badgeWrapper.parentElement.innerHTML = buildNumberedVisitSvg(nextNum, false);
    }

    const muniWrapper = document.createElement('div');
    muniWrapper.style.marginBottom = '10px';
    muniWrapper.innerHTML = `
      <label for="st-enhancer-muni-input" style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:5px;">
        Comune e Provincia:
      </label>
      <input id="st-enhancer-muni-input" type="text" value="${nearMuni.replace(/"/g, '&quot;')}"
             placeholder="Es. Alvignano (CE)..."
             style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f8fafc;font-size:13.5px;">
    `;

    const noteLabel = dialogEl.querySelector('label[for="st-sync-visit-note-input"]');
    if (noteLabel) {
      noteLabel.parentNode.insertBefore(muniWrapper, noteLabel);
    } else {
      noteInput.parentNode.insertBefore(muniWrapper, noteInput);
    }

    const muniInput = document.getElementById('st-enhancer-muni-input');

    if (Number.isFinite(lat) && Number.isFinite(lng) && muniInput && !muniInput.value) {
      resolveMunicipalityUsingAppFunctions(lat, lng).then((resolved) => {
        if (resolved && document.body.contains(muniInput) && !muniInput.value.trim()) {
          muniInput.value = resolved;
        }
      });
    }

    saveBtn.addEventListener(
      'click',
      () => {
        const chosenMuni = muniInput ? muniInput.value.trim() : '';
        const rawUserNote = noteInput.value.trim();
        if (chosenMuni) {
          noteInput.value = rawUserNote ? `${chosenMuni} — ${rawUserNote}` : chosenMuni;
        }
      },
      true
    );
  }

  function updateMapVisitIconsWithNumbers(visitPois) {
    if (!visitPois || visitPois.length === 0) return;

    const containers = document.querySelectorAll('.leaflet-container');
    containers.forEach((el) => {
      const mapRef =
        el._stLeafletMapInstance || el._stGeologyOverlayMapRef || el._leaflet_map_ref;
      if (!mapRef || typeof mapRef.eachLayer !== 'function') return;

      mapRef.eachLayer((layer) => {
        if (!layer || typeof layer.getLatLng !== 'function' || !layer._icon) return;
        if (!layer._icon.classList.contains('st-sync-own-visit-icon')) return;

        const ll = layer.getLatLng();
        if (!ll) return;

        const matched = visitPois.find((vp) => isCloseCoords(vp.lat, vp.lng, ll.lat, ll.lng));
        if (!matched) return;

        const num = matched.visitNumber || 1;
        const currentNum = layer._icon.dataset.stVisitNum;
        if (currentNum !== String(num)) {
          layer._icon.dataset.stVisitNum = String(num);
          layer._icon.innerHTML = buildNumberedVisitSvg(num, false);
        }
      });
    });
  }

  function updateListCardsWithNumbersAndPlace(visitPois) {
    if (isUpdatingDom || !visitPois || visitPois.length === 0) return;
    isUpdatingDom = true;

    try {
      const cards = document.querySelectorAll('.module-card');
      cards.forEach((card) => {
        const txt = card.textContent || '';
        const match = txt.match(/Lat:\s*(-?\d+\.\d+),\s*Lng:\s*(-?\d+\.\d+)/i);
        if (!match) return;

        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        const matched = visitPois.find((vp) => isCloseCoords(vp.lat, vp.lng, lat, lng));
        if (!matched) return;

        const heading =
          card.querySelector('h3, h4, strong, .poi-title, .card-title') || card.firstElementChild;
        if (!heading) return;

        const num = matched.visitNumber || 1;
        const expectedTitle = String(matched.note || `#${num} ${FIXED_PREFIX}`).trim();

        const currentText = (heading.textContent || '').trim();
        const currentBadgeNum = heading.dataset.stEnhancerBadgeNum;

        if (currentText !== expectedTitle || currentBadgeNum !== String(num)) {
          heading.dataset.stEnhancerBadgeNum = String(num);
          heading.textContent = expectedTitle;

          const iconWrap = document.createElement('span');
          iconWrap.className = 'st-sync-visit-svg';
          iconWrap.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';
          iconWrap.innerHTML = buildNumberedVisitSvg(num, true);
          heading.insertBefore(iconWrap, heading.firstChild);

          heading.style.color = '#e8f5e9';
          heading.style.display = 'flex';
          heading.style.alignItems = 'center';
          heading.style.gap = '8px';
        }
      });
    } finally {
      isUpdatingDom = false;
    }
  }

  function applyEnhancementsEverywhere() {
    const allPois = readAndNormalizePois();
    const visitPois = allPois.filter(isFutureVisitPoi);
    updateMapVisitIconsWithNumbers(visitPois);
    updateListCardsWithNumbersAndPlace(visitPois);
  }

  function scheduleEnhancement(delayMs) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(applyEnhancementsEverywhere, delayMs || 80);
  }

  function hookStorage() {
    const origSetItem = Storage.prototype.setItem;
    if (origSetItem._stVisitEnhancerHooked) return;

    const wrapped = function (key, value) {
      if (key === POI_STORAGE_KEY && !isUpdatingStorage) {
        try {
          const parsed = JSON.parse(value);
          if (Array.isArray(parsed)) {
            const { list } = normalizeVisitNumbersAndPlaces(parsed);
            origSetItem.call(this, key, JSON.stringify(list));
            scheduleEnhancement(50);
            setTimeout(enrichMissingMunicipalitiesAsync, 120);
            return;
          }
        } catch {
          // Prosegue con scrittura standard
        }
      }

      origSetItem.apply(this, arguments);
      if (key === POI_STORAGE_KEY) {
        scheduleEnhancement(50);
      }
    };
    wrapped._stVisitEnhancerHooked = true;
    Storage.prototype.setItem = wrapped;
  }

  function init() {
    hookStorage();
    applyEnhancementsEverywhere();
    enrichMissingMunicipalitiesAsync();

    if (typeof MutationObserver !== 'undefined' && document.body) {
      const bodyObs = new MutationObserver(() => {
        const dialog = document.getElementById(DIALOG_ID);
        if (dialog) {
          enhanceDialogWithMunicipalityField(dialog);
        }
        scheduleEnhancement(90);
      });
      bodyObs.observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener(
      'click',
      () => {
        scheduleEnhancement(120);
        setTimeout(applyEnhancementsEverywhere, 400);
      },
      true
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  window.SmartTruffleVisitEnhancer = {
    refresh: applyEnhancementsEverywhere
  };
})();
