/**
 * SmartTrufflePath - Visit POI Promotion (v2 - ESLint Clean)
 * Gestisce la modifica e promozione dei punti "Da visitare" in tartufaie accertate:
 * - Formattazione identica ai POI ordinari ("Comune, Provincia di ... - Nota", colore #c8b878)
 * - Recupero automatico del Comune e Provincia dalle coordinate (Nominatim + fallback locale)
 * - Icona specie originale al posto del pin SVG "Da visitare" senza lampeggio
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'poi_list';
  let isMutating = false;
  let scheduledTimer = null;

  const SPECIES_OPTIONS = [
    { label: 'Da visitare (non ancora verificato)', value: 'to_visit', emoji: '🧭', short: '' },
    { label: 'Bianco Pregiato (T. magnatum)', value: 'Bianco Pregiato (T. magnatum)', emoji: '🤍', short: 'BP' },
    { label: 'Nero Pregiato (T. melanosporum)', value: 'Nero Pregiato (T. melanosporum)', emoji: '🖤', short: 'NP' },
    { label: 'Scorzone Estivo (T. aestivum)', value: 'Scorzone Estivo (T. aestivum)', emoji: '🤎', short: 'SC' },
    { label: 'Uncinato (T. uncinatum)', value: 'Uncinato (T. uncinatum)', emoji: '🍂', short: 'UN' },
    { label: 'Bianchetto / Marzuolo (T. borchii)', value: 'Bianchetto (T. borchii)', emoji: '🌕', short: 'BI' },
    { label: 'Nero Brumale (T. brumale)', value: 'Nero Brumale (T. brumale)', emoji: '🌑', short: 'BR' },
    { label: 'Nero Liscio (T. macrosporum)', value: 'Nero Liscio (T. macrosporum)', emoji: '🟤', short: 'NL' },
    { label: 'Nero Ordinario (T. mesentericum)', value: 'Nero Ordinario (T. mesentericum)', emoji: '⚫', short: 'NO' }
  ];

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
      // Ignora errori storage
    }
  }

  function isFutureVisitPoi(poi) {
    if (!poi || typeof poi !== 'object') return false;
    if (poi.type === 'to_visit' || poi.category === 'to_visit') return true;
    const note = String(poi.note || poi.name || '').toLowerCase();
    return note.includes('da visitare');
  }

  function extractUserNoteFromVisit(rawNote) {
    let text = String(rawNote || '').trim();
    text = text.replace(/^#\d+\s*/i, '').trim();
    if (/^da visitare/i.test(text)) {
      text = text.slice('da visitare'.length).replace(/^[\s—:-]+/, '').trim();
    }
    const parts = text
      .split(/\s+[—-]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length >= 2) {
      return parts.slice(1).join(' - ');
    }
    if (parts.length === 1 && !/\([A-Z]{2}\)/.test(parts[0]) && !/provincia di/i.test(parts[0])) {
      return parts[0];
    }
    return '';
  }

  function formatItalianAdminLocation(city, province) {
    const cleanCity = String(city || '').trim();
    const cleanProv = String(province || '').trim();
    if (cleanCity && cleanProv) {
      if (/^provincia di/i.test(cleanProv)) {
        return `${cleanCity}, ${cleanProv}`;
      }
      if (cleanProv.length === 2) {
        return `${cleanCity} (${cleanProv.toUpperCase()})`;
      }
      return `${cleanCity}, Provincia di ${cleanProv}`;
    }
    return cleanCity;
  }

  function findNearestPoiPlace(lat, lng, poiList) {
    let bestDist = Infinity;
    let bestPlace = '';

    for (let i = 0; i < poiList.length; i += 1) {
      const p = poiList[i];
      if (!p || isFutureVisitPoi(p)) continue;
      const pLat = Number(p.lat);
      const pLng = Number(p.lng);
      if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;

      const dLat = pLat - lat;
      const dLng = pLng - lng;
      const distSq = dLat * dLat + dLng * dLng;
      if (distSq < 1e-10) continue;

      const raw = String(p.note || p.name || '').trim();
      const firstSegment = raw.split(/\s+[—-]\s+/)[0].trim();
      if (firstSegment && !/tartufo|pregiato|scorzone|uncinato|bianchetto|brumale/i.test(firstSegment)) {
        if (distSq < bestDist) {
          bestDist = distSq;
          bestPlace = firstSegment;
        }
      }
    }

    if (bestDist <= 0.015 && bestPlace) {
      return bestPlace;
    }
    return '';
  }

  function lookupComuneProvinciaAsync(lat, lng) {
    const list = safeReadPoiList();
    const fallbackPlace = findNearestPoiPlace(lat, lng, list);

    const appFns = [window.reverseGeocode, window.fetchLocationName, window.getPlaceNameFromCoords].filter(
      (fn) => typeof fn === 'function'
    );

    if (appFns.length > 0) {
      return Promise.resolve()
        .then(() => appFns[0](lat, lng))
        .then((res) => {
          if (typeof res === 'string' && res.trim()) return res.trim();
          if (res && typeof res === 'object') {
            const c = res.city || res.town || res.village || res.municipality || res.comune || '';
            const pr = res.province || res.county || res.provincia || res.province_code || '';
            const formatted = formatItalianAdminLocation(c, pr);
            if (formatted) return formatted;
          }
          return fallbackPlace;
        })
        .catch(() => fallbackPlace);
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&accept-language=it`;

    return fetch(url, { headers: { Accept: 'application/json' } })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((data) => {
        if (!data || !data.address) return fallbackPlace;
        const addr = data.address;
        const city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';
        const county = addr.county || addr.province || '';
        const formatted = formatItalianAdminLocation(city, county);
        return formatted || fallbackPlace;
      })
      .catch(() => fallbackPlace);
  }

  function createNumberedVisitSvgHtml(visitNumber, sizePx) {
    const size = sizePx || 30;
    const label = String(visitNumber || '');
    const fontSize = label.length >= 3 ? '9.5' : label.length === 2 ? '11' : '12.5';

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36" style="display:block;overflow:visible;">` +
      '<defs>' +
      '<linearGradient id="stVisitPromoGrad" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="#0288d1"/>' +
      '<stop offset="100%" stop-color="#01579b"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<path d="M18 2C10.82 2 5 7.82 5 15c0 9.25 13 19 13 19s13-9.75 13-19c0-7.18-5.82-13-13-13z" ' +
      'fill="url(#stVisitPromoGrad)" stroke="#ffd54f" stroke-width="2.2"/>' +
      '<circle cx="18" cy="14.5" r="8.2" fill="#0b2239" stroke="#ffd54f" stroke-width="1.2"/>' +
      `<text x="18" y="18.3" text-anchor="middle" fill="#ffd54f" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${label}</text>` +
      '</svg>'
    );
  }

  function createSpeciesBadgeHtml(shortCode, bgHex) {
    return (
      '<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;' +
      `border-radius:50%;background:${bgHex};color:#ffffff;font-weight:800;font-size:11px;` +
      'border:1.5px solid #e0c97f;box-shadow:0 1px 3px rgba(0,0,0,0.45);flex-shrink:0;">' +
      `${shortCode}</span>`
    );
  }

  function getSpeciesVisualHtml(markerValue) {
    const val = String(markerValue || '');
    if (val.includes('magnatum')) return createSpeciesBadgeHtml('BP', '#d4a017');
    if (val.includes('melanosporum')) return createSpeciesBadgeHtml('NP', '#263238');
    if (val.includes('aestivum')) return createSpeciesBadgeHtml('SC', '#6d4c41');
    if (val.includes('uncinatum')) return createSpeciesBadgeHtml('UN', '#4e342e');
    if (val.includes('borchii')) return createSpeciesBadgeHtml('BI', '#c0a16b');
    if (val.includes('brumale')) return createSpeciesBadgeHtml('BR', '#37474f');
    if (val.includes('macrosporum')) return createSpeciesBadgeHtml('NL', '#5d4037');
    if (val.includes('mesentericum')) return createSpeciesBadgeHtml('NO', '#455a64');
    return '';
  }

  function findPoiByCoords(lat, lng, list) {
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      if (!p) continue;
      const dLat = Math.abs(Number(p.lat) - lat);
      const dLng = Math.abs(Number(p.lng) - lng);
      if (dLat < 0.0005 && dLng < 0.0005) {
        const d = dLat * dLat + dLng * dLng;
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
    }
    return best;
  }

  function buildStandardPoiTitle(place, userNote, speciesValue) {
    const cleanPlace = String(place || '').trim();
    const cleanNote = String(userNote || '').trim();
    if (cleanPlace && cleanNote) {
      return `${cleanPlace} - ${cleanNote}`;
    }
    if (cleanPlace) {
      return cleanPlace;
    }
    if (cleanNote) {
      return cleanNote;
    }
    return String(speciesValue || 'Tartufaia');
  }

  function syncCardsInDom() {
    const list = safeReadPoiList();
    if (list.length === 0) return;

    const cards = document.querySelectorAll('[data-st-visit-card="1"], .poi-card, .card');
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const text = card.textContent || '';
      const latMatch = text.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
      const lngMatch = text.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
      if (!latMatch || !lngMatch) continue;

      const lat = Number(latMatch[1]);
      const lng = Number(lngMatch[1]);
      const poi = findPoiByCoords(lat, lng, list);
      if (!poi) continue;

      const headerEl = card.querySelector('h3, h4, strong, .poi-title');
      if (!headerEl) continue;

      const isVisit = isFutureVisitPoi(poi);

      if (isVisit) {
        card.setAttribute('data-st-visit-card', '1');
        const num = poi.visitNumber || 1;
        const expectedTitle = String(poi.note || `#${num} Da visitare`).trim();

        if (headerEl.textContent.trim() !== expectedTitle) {
          headerEl.textContent = expectedTitle;
        }
        headerEl.style.color = '#e8f5e9';

        let svgWrap = card.querySelector('.st-visit-card-svg');
        if (!svgWrap) {
          const row = document.createElement('div');
          row.style.display = 'flex';
          row.style.alignItems = 'center';
          row.style.gap = '10px';
          row.style.marginBottom = '6px';

          svgWrap = document.createElement('span');
          svgWrap.className = 'st-visit-card-svg';
          svgWrap.style.flexShrink = '0';

          headerEl.parentNode.insertBefore(row, headerEl);
          row.appendChild(svgWrap);
          row.appendChild(headerEl);
        }

        const numKey = String(num);
        if (svgWrap.getAttribute('data-rendered-num') !== numKey) {
          svgWrap.innerHTML = createNumberedVisitSvgHtml(num, 30);
          svgWrap.setAttribute('data-rendered-num', numKey);
        }
      } else {
        // Punto promosso a tartufaia accertata: applica stile e icona standard
        if (card.hasAttribute('data-st-visit-card')) {
          card.removeAttribute('data-st-visit-card');
        }

        const expectedStandardTitle = String(poi.note || '').trim();
        if (expectedStandardTitle && headerEl.textContent.trim() !== expectedStandardTitle) {
          headerEl.textContent = expectedStandardTitle;
        }
        // Stesso identico colore oro/ocra delle schede POI ordinarie nello screenshot
        headerEl.style.color = '#d4c37a';
        headerEl.style.fontWeight = '700';

        const oldVisitSvg = card.querySelector('.st-visit-card-svg');
        if (oldVisitSvg) {
          oldVisitSvg.remove();
        }

        const badgeHtml = getSpeciesVisualHtml(poi.marker);
        if (badgeHtml && !card.querySelector('.st-promoted-species-badge')) {
          const row = document.createElement('div');
          row.style.display = 'flex';
          row.style.alignItems = 'center';
          row.style.gap = '10px';
          row.style.marginBottom = '6px';

          const badgeWrap = document.createElement('span');
          badgeWrap.className = 'st-promoted-species-badge';
          badgeWrap.innerHTML = badgeHtml;

          headerEl.parentNode.insertBefore(row, headerEl);
          row.appendChild(badgeWrap);
          row.appendChild(headerEl);
        }
      }
    }
  }

  function openPromotionEditModal(poi) {
    const existing = document.getElementById('st-visit-promote-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'st-visit-promote-modal';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.72);' +
      'display:flex;align-items:center;justify-content:center;padding:16px;';

    const box = document.createElement('div');
    box.style.cssText =
      'width:100%;max-width:400px;background:#1b261d;border:1px solid #3c4f3e;' +
      'border-radius:16px;padding:18px;color:#e8f5e9;box-shadow:0 12px 32px rgba(0,0,0,0.6);' +
      'font-family:system-ui,-apple-system,sans-serif;';

    const title = document.createElement('h3');
    title.textContent = 'Modifica Punto / Registra Ritrovamento';
    title.style.cssText = 'margin:0 0 6px 0;font-size:18px;color:#d4c37a;font-weight:700;';

    const coordsSub = document.createElement('div');
    coordsSub.textContent = `Lat: ${Number(poi.lat).toFixed(5)}, Lng: ${Number(poi.lng).toFixed(5)}`;
    coordsSub.style.cssText = 'font-size:12px;color:#90a4ae;margin-bottom:14px;';

    const specLabel = document.createElement('label');
    specLabel.textContent = 'Specie trovata (lascia "Da visitare" se non ancora verificato)';
    specLabel.style.cssText = 'display:block;font-size:12px;color:#b0bec5;margin-bottom:5px;';

    const specSelect = document.createElement('select');
    specSelect.style.cssText =
      'width:100%;padding:10px;border-radius:10px;border:1px solid #455a47;' +
      'background:#111912;color:#ffffff;font-size:14px;margin-bottom:12px;';

    for (let i = 0; i < SPECIES_OPTIONS.length; i += 1) {
      const opt = SPECIES_OPTIONS[i];
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = `${opt.emoji} ${opt.label}`;
      if (!isFutureVisitPoi(poi) && poi.marker === opt.value) {
        optionEl.selected = true;
      }
      specSelect.appendChild(optionEl);
    }

    const placeLabel = document.createElement('label');
    placeLabel.textContent = 'Comune e Provincia';
    placeLabel.style.cssText = 'display:block;font-size:12px;color:#b0bec5;margin-bottom:5px;';

    const placeInput = document.createElement('input');
    placeInput.type = 'text';
    placeInput.placeholder = 'Rilevamento automatico in corso...';
    placeInput.value = String(poi.comuneProvincia || '').trim();
    placeInput.style.cssText =
      'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;' +
      'border:1px solid #455a47;background:#111912;color:#ffffff;font-size:14px;margin-bottom:12px;';

    const noteLabel = document.createElement('label');
    noteLabel.textContent = 'Nota / Pianta simbionte';
    noteLabel.style.cssText = 'display:block;font-size:12px;color:#b0bec5;margin-bottom:5px;';

    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.placeholder = 'Es. Pioppo lungo il fosso';
    noteInput.value = extractUserNoteFromVisit(poi.note || '');
    noteInput.style.cssText =
      'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;' +
      'border:1px solid #455a47;background:#111912;color:#ffffff;font-size:14px;margin-bottom:16px;';

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = '✕ Annulla';
    cancelBtn.style.cssText =
      'padding:10px 16px;border-radius:10px;border:1px solid #455a47;' +
      'background:#263328;color:#cfd8dc;font-weight:600;font-size:14px;';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = '✓ Salva';
    saveBtn.style.cssText =
      'padding:10px 18px;border-radius:10px;border:none;' +
      'background:#7c8f45;color:#ffffff;font-weight:700;font-size:14px;';

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(saveBtn);

    box.appendChild(title);
    box.appendChild(coordsSub);
    box.appendChild(specLabel);
    box.appendChild(specSelect);
    box.appendChild(placeLabel);
    box.appendChild(placeInput);
    box.appendChild(noteLabel);
    box.appendChild(noteInput);
    box.appendChild(btnRow);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    if (!placeInput.value) {
      lookupComuneProvinciaAsync(Number(poi.lat), Number(poi.lng)).then((resolvedPlace) => {
        if (resolvedPlace && !placeInput.value.trim()) {
          placeInput.value = resolvedPlace;
        }
        placeInput.placeholder = 'Es. Castel di Sasso, Provincia di Caserta';
      });
    }

    cancelBtn.addEventListener('click', () => {
      overlay.remove();
    });

    saveBtn.addEventListener('click', () => {
      const chosenSpecies = specSelect.value;
      const chosenPlace = placeInput.value.trim();
      const chosenNote = noteInput.value.trim();

      const applySave = (finalPlace) => {
        const list = safeReadPoiList();
        const idx = list.findIndex((item) => item && String(item.id) === String(poi.id));
        if (idx !== -1) {
          const target = list[idx];
          if (chosenSpecies === 'to_visit') {
            target.type = 'to_visit';
            target.marker = '📍';
            if (finalPlace) target.comuneProvincia = finalPlace;
            const num = target.visitNumber || 1;
            const chunks = [`#${num} Da visitare`];
            if (finalPlace) chunks.push(finalPlace);
            if (chosenNote) chunks.push(chosenNote);
            target.note = chunks.join(' — ');
          } else {
            delete target.type;
            delete target.category;
            delete target.visitNumber;
            target.marker = chosenSpecies;
            if (finalPlace) target.comuneProvincia = finalPlace;
            target.note = buildStandardPoiTitle(finalPlace, chosenNote, chosenSpecies);
          }

          let vCounter = 0;
          for (let j = 0; j < list.length; j += 1) {
            if (isFutureVisitPoi(list[j])) {
              vCounter += 1;
              list[j].visitNumber = vCounter;
            }
          }

          safeWritePoiList(list);
          try {
            window.dispatchEvent(new Event('storage'));
          } catch {
            // Ignora
          }
        }

        overlay.remove();
        scheduleSync();
      };

      if (chosenPlace) {
        applySave(chosenPlace);
      } else {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Salvataggio...';
        lookupComuneProvinciaAsync(Number(poi.lat), Number(poi.lng)).then((autoPlace) => {
          applySave(autoPlace);
        });
      }
    });
  }

  function attachEditInterceptor() {
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        const btnText = (btn.textContent || '').trim().toLowerCase();
        if (!btnText.includes('modifica')) return;

        const card = btn.closest('[data-st-visit-card="1"], .poi-card, .card');
        if (!card) return;

        const cardText = card.textContent || '';
        const latMatch = cardText.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
        const lngMatch = cardText.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
        if (!latMatch || !lngMatch) return;

        const lat = Number(latMatch[1]);
        const lng = Number(lngMatch[1]);
        const list = safeReadPoiList();
        const poi = findPoiByCoords(lat, lng, list);

        if (poi && (isFutureVisitPoi(poi) || card.hasAttribute('data-st-visit-card'))) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openPromotionEditModal(poi);
        }
      },
      true
    );
  }

  function runSyncCycle() {
    if (isMutating) return;
    isMutating = true;
    try {
      syncCardsInDom();
    } finally {
      isMutating = false;
    }
  }

  function scheduleSync() {
    if (scheduledTimer) return;
    scheduledTimer = window.setTimeout(() => {
      scheduledTimer = null;
      runSyncCycle();
    }, 150);
  }

  function init() {
    attachEditInterceptor();
    runSyncCycle();

    const observer = new MutationObserver(() => {
      if (!isMutating) {
        scheduleSync();
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('storage', () => {
      scheduleSync();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
