/**
 * SmartTrufflePath - Visit POI Enhancer (v2 - ESLint Clean)
 * Aggiunge numerazione progressiva (#1, #2, #3...) dentro i pin SVG e nell'elenco POI,
 * oltre al rilevamento/modifica di Comune e Provincia per i punti "Da visitare".
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'poi_list';
  let isProcessing = false;
  let scheduledTimer = null;

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'to_visit' || poi.category === 'to_visit') return true;
    const note = String(poi.note || poi.name || '').toLowerCase();
    return note.includes('da visitare');
  }

  function safeReadPoiList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function safeWritePoiList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora errori storage pieno
    }
  }

  function parseVisitNoteParts(rawNote) {
    let text = String(rawNote || '').trim();
    text = text.replace(/^#\d+\s*/i, '').trim();
    if (/^da visitare/i.test(text)) {
      text = text.slice('da visitare'.length).replace(/^[\s\-—:]+/, '').trim();
    }
    const parts = text
      .split(/\s+[—-]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let place = '';
    let userNote = '';

    if (parts.length >= 2) {
      place = parts[0];
      userNote = parts.slice(1).join(' — ');
    } else if (parts.length === 1) {
      if (/\([A-Z]{2}\)/.test(parts[0])) {
        place = parts[0];
      } else {
        userNote = parts[0];
      }
    }

    return { place, userNote };
  }

  function buildNumberedVisitTitle(visitNum, place, userNote) {
    const chunks = [`#${visitNum} Da visitare`];
    if (place) chunks.push(place);
    if (userNote) chunks.push(userNote);
    return chunks.join(' — ');
  }

  function extractPlaceFromText(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    const matchWithProv = s.match(/([A-ZÀ-Ú][a-zà-ú''\-\s]{1,32}\([A-Z]{2}\))/);
    if (matchWithProv) return matchWithProv[1].trim();
    return '';
  }

  function findNearestKnownPlace(lat, lng, poiList) {
    let bestDist = Infinity;
    let bestPlace = '';

    for (let i = 0; i < poiList.length; i += 1) {
      const p = poiList[i];
      if (!p || !Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lng))) continue;
      const dLat = Number(p.lat) - lat;
      const dLng = Number(p.lng) - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < 1e-10) continue;

      const candidate =
        String(p.comuneProvincia || p.municipality || p.locality || '').trim() ||
        extractPlaceFromText(p.note || p.name || '');

      if (candidate && distSq < bestDist) {
        bestDist = distSq;
        bestPlace = candidate;
      }
    }

    // Entro ~12 km (0.11 gradi circa)
    if (bestDist <= 0.012 && bestPlace) {
      return bestPlace;
    }
    return '';
  }

  function resolvePlaceViaAppHelpers(lat, lng, poiList) {
    try {
      if (typeof window.getNearestLocality === 'function') {
        const res = window.getNearestLocality(lat, lng);
        if (typeof res === 'string' && res.trim()) return res.trim();
      }
      if (typeof window.getComuneFromCoords === 'function') {
        const res = window.getComuneFromCoords(lat, lng);
        if (typeof res === 'string' && res.trim()) return res.trim();
      }
    } catch {
      // Fallback locale
    }
    return findNearestKnownPlace(lat, lng, poiList);
  }

  function resolvePlaceAsyncIfAvailable(poi, visitNum) {
    if (!poi || poi._placeLookupDone) return;
    poi._placeLookupDone = true;

    const lat = Number(poi.lat);
    const lng = Number(poi.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const candidateFns = [
      window.reverseGeocode,
      window.fetchLocationName,
      window.getPlaceNameFromCoords
    ].filter((fn) => typeof fn === 'function');

    if (candidateFns.length === 0) return;

    Promise.resolve()
      .then(() => candidateFns[0](lat, lng))
      .then((result) => {
        let resolved = '';
        if (typeof result === 'string') {
          resolved = result.trim();
        } else if (result && typeof result === 'object') {
          const city = result.city || result.town || result.village || result.municipality || result.comune || '';
          const prov = result.province_code || result.province || result.provincia || '';
          if (city && prov && prov.length === 2) {
            resolved = `${city} (${prov.toUpperCase()})`;
          } else if (city) {
            resolved = String(city).trim();
          }
        }

        if (!resolved) return;

        const list = safeReadPoiList();
        const target = list.find((item) => item && String(item.id) === String(poi.id));
        if (!target) return;

        const parsed = parseVisitNoteParts(target.note || target.name || '');
        if (!parsed.place) {
          target.comuneProvincia = resolved;
          target.note = buildNumberedVisitTitle(visitNum, resolved, parsed.userNote);
          safeWritePoiList(list);
          scheduleEnhancement();
        }
      })
      .catch(() => {
        // Ignora errori rete/offline
      });
  }

  function createNumberedVisitSvgHtml(visitNumber, sizePx) {
    const size = sizePx || 34;
    const label = String(visitNumber || '');
    const fontSize = label.length >= 3 ? '9.5' : label.length === 2 ? '11' : '12.5';

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36" style="display:block;overflow:visible;">` +
      '<defs>' +
      '<linearGradient id="stVisitGradNum" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M18 2C10.82 2 5 7.82 5 15c0 9.25 13 19 13 19s13-9.75 13-19c0-7.18-5.82-13-13-13z" ' +
      'fill="url(#stVisitGradNum)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="18" cy="14.5" r="8.2" fill="#0b2239" stroke="#ffd54f" stroke-width="1.2"/>' +
      `<text x="18" y="18.3" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${label}</text>` +
      '</svg>'
    );
  }

  function ensureVisitNumbersInStorage() {
    const list = safeReadPoiList();
    if (list.length === 0) return [];

    let visitCounter = 0;
    let changed = false;
    const visitPois = [];

    for (let i = 0; i < list.length; i += 1) {
      const poi = list[i];
      if (!isFutureVisitPoi(poi)) continue;

      visitCounter += 1;
      const parsed = parseVisitNoteParts(poi.note || poi.name || '');
      let place = String(poi.comuneProvincia || '').trim() || parsed.place;

      if (!place && Number.isFinite(Number(poi.lat)) && Number.isFinite(Number(poi.lng))) {
        place = resolvePlaceViaAppHelpers(Number(poi.lat), Number(poi.lng), list);
      }

      const expectedTitle = buildNumberedVisitTitle(visitCounter, place, parsed.userNote);

      if (poi.visitNumber !== visitCounter) {
        poi.visitNumber = visitCounter;
        changed = true;
      }
      if (place && poi.comuneProvincia !== place) {
        poi.comuneProvincia = place;
        changed = true;
      }
      if (poi.note !== expectedTitle) {
        poi.note = expectedTitle;
        changed = true;
      }

      if (!place) {
        resolvePlaceAsyncIfAvailable(poi, visitCounter);
      }

      visitPois.push(poi);
    }

    if (changed) {
      safeWritePoiList(list);
    }

    return visitPois;
  }

  function findClosestVisitPoi(lat, lng, visitPois) {
    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < visitPois.length; i += 1) {
      const p = visitPois[i];
      const dLat = Math.abs(Number(p.lat) - lat);
      const dLng = Math.abs(Number(p.lng) - lng);
      if (dLat < 0.00045 && dLng < 0.00045) {
        const dist = dLat * dLat + dLng * dLng;
        if (dist < bestDist) {
          bestDist = dist;
          best = p;
        }
      }
    }
    return best;
  }

  function enhanceMapPinIcons(visitPois) {
    if (!visitPois || visitPois.length === 0) return;

    const iconContainers = document.querySelectorAll('.st-future-visit-divicon');
    for (let i = 0; i < iconContainers.length; i += 1) {
      const el = iconContainers[i];
      const latAttr = Number(el.getAttribute('data-visit-lat'));
      const lngAttr = Number(el.getAttribute('data-visit-lng'));

      let matched = null;
      if (Number.isFinite(latAttr) && Number.isFinite(lngAttr)) {
        matched = findClosestVisitPoi(latAttr, lngAttr, visitPois);
      } else if (i < visitPois.length) {
        matched = visitPois[i];
      }

      if (!matched) continue;

      const numStr = String(matched.visitNumber);
      if (el.getAttribute('data-rendered-num') === numStr) continue;

      el.innerHTML = createNumberedVisitSvgHtml(matched.visitNumber, 34);
      el.setAttribute('data-rendered-num', numStr);
    }

    // Aggiorna eventuali marker Leaflet senza attributi data
    const allDivIcons = document.querySelectorAll('.leaflet-marker-icon');
    for (let i = 0; i < allDivIcons.length; i += 1) {
      const iconEl = allDivIcons[i];
      if (iconEl.classList.contains('st-future-visit-divicon')) continue;
      if (!iconEl.innerHTML.includes('stVisitGrad')) continue;

      const titleAttr = iconEl.getAttribute('title') || '';
      const numMatch = titleAttr.match(/#(\d+)/);
      const num = numMatch ? Number(numMatch[1]) : 1;
      if (iconEl.getAttribute('data-rendered-num') === String(num)) continue;

      iconEl.innerHTML = createNumberedVisitSvgHtml(num, 34);
      iconEl.setAttribute('data-rendered-num', String(num));
    }
  }

  function enhancePoiListCards(visitPois) {
    if (!visitPois || visitPois.length === 0) return;

    const cards = document.querySelectorAll('[data-st-visit-card="1"], .poi-card, .card');
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const text = card.textContent || '';
      if (!text.toLowerCase().includes('da visitare')) continue;

      const latMatch = text.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
      const lngMatch = text.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
      if (!latMatch || !lngMatch) continue;

      const lat = Number(latMatch[1]);
      const lng = Number(lngMatch[1]);
      const matched = findClosestVisitPoi(lat, lng, visitPois);
      if (!matched) continue;

      const headerEl = card.querySelector('h3, h4, strong, .poi-title');
      if (headerEl) {
        const currentTitle = headerEl.textContent.trim();
        if (currentTitle !== matched.note) {
          headerEl.textContent = matched.note;
        }
      }

      const svgHolder = card.querySelector('.st-visit-card-svg');
      if (svgHolder && svgHolder.getAttribute('data-rendered-num') !== String(matched.visitNumber)) {
        svgHolder.innerHTML = createNumberedVisitSvgHtml(matched.visitNumber, 28);
        svgHolder.setAttribute('data-rendered-num', String(matched.visitNumber));
      }
    }
  }

  function enhanceSaveDialogWithPlaceField() {
    const modal = document.getElementById('st-geology-visit-modal');
    if (!modal || modal.getAttribute('data-place-field-added') === '1') return;

    const noteInput = modal.querySelector('input[type="text"], textarea');
    const saveBtn = modal.querySelector('button[data-action="save"], button.primary, button:last-of-type');
    if (!noteInput || !saveBtn) return;

    modal.setAttribute('data-place-field-added', '1');

    const coordsText = modal.textContent || '';
    const coordMatch = coordsText.match(/([-+]?\d+\.\d+)\s*,\s*([-+]?\d+\.\d+)/);
    const lat = coordMatch ? Number(coordMatch[1]) : NaN;
    const lng = coordMatch ? Number(coordMatch[2]) : NaN;

    const list = safeReadPoiList();
    const detectedPlace =
      Number.isFinite(lat) && Number.isFinite(lng)
        ? resolvePlaceViaAppHelpers(lat, lng, list)
        : '';

    const wrapper = document.createElement('div');
    wrapper.style.marginBottom = '10px';

    const label = document.createElement('label');
    label.textContent = 'Comune e Provincia (opzionale)';
    label.style.display = 'block';
    label.style.fontSize = '12px';
    label.style.color = '#b0bec5';
    label.style.marginBottom = '4px';

    const placeInput = document.createElement('input');
    placeInput.type = 'text';
    placeInput.id = 'st-visit-place-input';
    placeInput.placeholder = 'Es. Alvignano (CE)';
    placeInput.value = detectedPlace;
    placeInput.style.width = '100%';
    placeInput.style.boxSizing = 'border-box';
    placeInput.style.padding = '8px 10px';
    placeInput.style.borderRadius = '8px';
    placeInput.style.border = '1px solid #37474f';
    placeInput.style.background = '#102027';
    placeInput.style.color = '#ffffff';
    placeInput.style.fontSize = '14px';

    wrapper.appendChild(label);
    wrapper.appendChild(placeInput);

    if (noteInput.parentNode) {
      noteInput.parentNode.insertBefore(wrapper, noteInput);
    }

    saveBtn.addEventListener(
      'click',
      () => {
        const chosenPlace = placeInput.value.trim();
        if (!chosenPlace) return;

        window.setTimeout(() => {
          const updatedList = safeReadPoiList();
          for (let i = updatedList.length - 1; i >= 0; i -= 1) {
            const p = updatedList[i];
            if (!isFutureVisitPoi(p)) continue;
            if (
              Number.isFinite(lat) &&
              Number.isFinite(lng) &&
              Math.abs(Number(p.lat) - lat) < 0.0005 &&
              Math.abs(Number(p.lng) - lng) < 0.0005
            ) {
              p.comuneProvincia = chosenPlace;
              const parsed = parseVisitNoteParts(p.note || '');
              const num = p.visitNumber || 1;
              p.note = buildNumberedVisitTitle(num, chosenPlace, parsed.userNote);
              safeWritePoiList(updatedList);
              scheduleEnhancement();
              break;
            }
          }
        }, 60);
      },
      true
    );
  }

  function runEnhancementCycle() {
    if (isProcessing) return;
    isProcessing = true;
    try {
      const visitPois = ensureVisitNumbersInStorage();
      enhanceMapPinIcons(visitPois);
      enhancePoiListCards(visitPois);
      enhanceSaveDialogWithPlaceField();
    } finally {
      isProcessing = false;
    }
  }

  function scheduleEnhancement() {
    if (scheduledTimer) return;
    scheduledTimer = window.setTimeout(() => {
      scheduledTimer = null;
      runEnhancementCycle();
    }, 120);
  }

  function init() {
    runEnhancementCycle();

    const observer = new MutationObserver(() => {
      scheduleEnhancement();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('storage', (e) => {
      if (!e || e.key === STORAGE_KEY) {
        scheduleEnhancement();
      }
    });

    window.setInterval(runEnhancementCycle, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
