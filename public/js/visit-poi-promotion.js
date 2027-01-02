/**
 * SmartTrufflePath - Visit POI Promotion & Card Icon Manager (ESLint Clean)
 * Modulo dedicato:
 * 1) Garantisce l'icona SVG numerata nelle card "Da visitare" dell'elenco POI.
 * 2) Abilita il tasto "Modifica" anche sui punti appena creati, permettendo di
 *    promuoverli a tartufaia accertata con specie, Comune (PR) e icona originale.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'poi_list';
  const TRUFFLE_SPECIES = [
    { label: 'Bianco Pregiato (T. magnatum)', code: 'BP', color: '#f5e6c4', text: '#3e2723' },
    { label: 'Nero Pregiato (T. melanosporum)', code: 'NP', color: '#212121', text: '#ffd54f' },
    { label: 'Scorzone Estivo (T. aestivum)', code: 'SC', color: '#4e342e', text: '#fff8e1' },
    { label: 'Uncinato (T. uncinatum)', code: 'UN', color: '#3e2723', text: '#ffcc80' },
    { label: 'Bianchetto (T. borchii)', code: 'BI', color: '#d7ccc8', text: '#212121' },
    { label: 'Brumale (T. brumale)', code: 'BR', color: '#37474f', text: '#eceff1' },
    { label: 'Nero Liscio (T. macrosporum)', code: 'NL', color: '#263238', text: '#b2ebf2' },
    { label: 'Nero Ordinario (T. mesentericum)', code: 'NO', color: '#1b1b1b', text: '#cfd8dc' }
  ];

  let isUpdatingDom = false;
  let syncTimer = null;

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
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    } catch {
      // Ignora errori storage
    }
  }

  function parseVisitNoteParts(rawNote) {
    let text = String(rawNote || '').trim();
    text = text.replace(/^#\d+\s*/i, '').trim();
    if (/^da visitare/i.test(text)) {
      text = text.slice('da visitare'.length).replace(/^[\s—:-]+/, '').trim();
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

  function extractPlaceFromText(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    const m = s.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
    return m ? m[1].trim() : '';
  }

  function resolvePlaceForCoords(lat, lng, list) {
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

    let bestDist = Infinity;
    let bestPlace = '';
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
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

    return bestDist <= 0.015 ? bestPlace : '';
  }

  function resolvePlaceAsync(lat, lng, callback) {
    const fns = [
      window.reverseGeocode,
      window.fetchLocationName,
      window.getPlaceNameFromCoords
    ].filter((fn) => typeof fn === 'function');

    if (fns.length === 0) return;

    Promise.resolve()
      .then(() => fns[0](lat, lng))
      .then((res) => {
        let resolved = '';
        if (typeof res === 'string') {
          resolved = res.trim();
        } else if (res && typeof res === 'object') {
          const city = res.city || res.town || res.village || res.municipality || res.comune || '';
          const prov = res.province_code || res.province || res.provincia || '';
          if (city && prov && prov.length === 2) {
            resolved = `${city} (${prov.toUpperCase()})`;
          } else if (city) {
            resolved = String(city).trim();
          }
        }
        if (resolved) callback(resolved);
      })
      .catch(() => {
        // Ignora errori rete
      });
  }

  function createNumberedVisitSvgHtml(visitNumber, sizePx) {
    const size = sizePx || 30;
    const label = String(visitNumber || '');
    const fontSize = label.length >= 3 ? '9.5' : label.length === 2 ? '11' : '12.5';

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36" style="display:block;flex-shrink:0;">` +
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

  function findMatchingPoiByCoords(lat, lng, list) {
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

  function findAllPoiCardsInDom() {
    const results = [];
    const buttons = document.querySelectorAll('button');
    for (let i = 0; i < buttons.length; i += 1) {
      const btn = buttons[i];
      const label = (btn.textContent || '').trim().toLowerCase();
      if (label !== 'modifica' && !label.endsWith('modifica')) continue;

      let container = btn.parentElement;
      for (let depth = 0; depth < 5 && container; depth += 1) {
        const txt = container.textContent || '';
        if (/Lat:\s*[-+]?\d/i.test(txt) && /Lng:\s*[-+]?\d/i.test(txt)) {
          if (!results.includes(container)) {
            results.push(container);
          }
          break;
        }
        container = container.parentElement;
      }
    }
    return results;
  }

  function ensureCardIconsAndTitles() {
    if (isUpdatingDom) return;
    isUpdatingDom = true;
    try {
      const list = safeReadPoiList();
      if (list.length === 0) return;

      const cards = findAllPoiCardsInDom();
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const txt = card.textContent || '';
        const latMatch = txt.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
        const lngMatch = txt.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
        if (!latMatch || !lngMatch) continue;

        const lat = Number(latMatch[1]);
        const lng = Number(lngMatch[1]);
        const poi = findMatchingPoiByCoords(lat, lng, list);
        if (!poi) continue;

        const heading = card.querySelector('h3, h4, strong, .poi-title') || card.firstElementChild;
        if (!heading) continue;

        if (isFutureVisitPoi(poi)) {
          const visitNum = poi.visitNumber || 1;
          const expectedTitle = String(poi.note || `#${visitNum} Da visitare`).trim();

          let row = heading.closest('.st-visit-title-row');
          if (!row) {
            row = document.createElement('div');
            row.className = 'st-visit-title-row';
            row.style.display = 'flex';
            row.style.alignItems = 'flex-start';
            row.style.gap = '10px';
            row.style.marginBottom = '6px';

            const iconBox = document.createElement('span');
            iconBox.className = 'st-visit-card-svg';
            iconBox.style.marginTop = '2px';

            if (heading.parentNode) {
              heading.parentNode.insertBefore(row, heading);
              row.appendChild(iconBox);
              row.appendChild(heading);
            }
          }

          const iconSpan = row.querySelector('.st-visit-card-svg');
          if (iconSpan && iconSpan.getAttribute('data-num') !== String(visitNum)) {
            iconSpan.innerHTML = createNumberedVisitSvgHtml(visitNum, 30);
            iconSpan.setAttribute('data-num', String(visitNum));
          }

          if (heading.textContent.trim() !== expectedTitle) {
            heading.textContent = expectedTitle;
          }
        } else {
          // Se promosso a tartufaia accertata, rimuove icona azzurra/oro e aggiorna titolo
          const existingRow = card.querySelector('.st-visit-title-row');
          if (existingRow && heading) {
            const svgSpan = existingRow.querySelector('.st-visit-card-svg');
            if (svgSpan) svgSpan.remove();
          }
          const cleanNote = String(poi.note || '').trim();
          if (cleanNote && heading.textContent.trim() !== cleanNote) {
            heading.textContent = cleanNote;
          }
        }
      }
    } finally {
      isUpdatingDom = false;
    }
  }

  function buildPromotedTruffleNote(place, userNote, speciesLabel) {
    const cleanPlace = String(place || '').trim();
    const cleanNote = String(userNote || '').trim();
    const cleanSpecies = String(speciesLabel || '').trim();

    let left = '';
    if (cleanPlace && cleanNote) {
      left = `${cleanPlace} - ${cleanNote}`;
    } else if (cleanPlace) {
      left = cleanPlace;
    } else if (cleanNote) {
      left = cleanNote;
    }

    if (left && cleanSpecies) {
      return `${left} — ${cleanSpecies}`;
    }
    return cleanSpecies || left || 'Tartufaia accertata';
  }

  function promotePoiToTruffle(poiId, speciesLabel, placeText, userNoteText) {
    const list = safeReadPoiList();
    const idx = list.findIndex((p) => p && String(p.id) === String(poiId));
    if (idx === -1) return;

    const target = list[idx];
    const lat = Number(target.lat);
    const lng = Number(target.lng);

    let resolvedPlace = String(placeText || '').trim();
    if (!resolvedPlace && Number.isFinite(lat) && Number.isFinite(lng)) {
      resolvedPlace = resolvePlaceForCoords(lat, lng, list);
    }

    if (speciesLabel) {
      // Promozione completa a tartufaia ordinaria
      delete target.type;
      delete target.category;
      delete target.visitNumber;
      target.marker = speciesLabel;
      if (resolvedPlace) target.comuneProvincia = resolvedPlace;
      target.note = buildPromotedTruffleNote(resolvedPlace, userNoteText, speciesLabel);
    } else {
      // Mantiene come punto "Da visitare" aggiornando Comune (PR) e nota
      target.type = 'to_visit';
      if (resolvedPlace) target.comuneProvincia = resolvedPlace;
      const num = target.visitNumber || 1;
      const chunks = [`#${num} Da visitare`];
      if (resolvedPlace) chunks.push(resolvedPlace);
      if (String(userNoteText || '').trim()) chunks.push(String(userNoteText).trim());
      target.note = chunks.join(' — ');
    }

    safeWritePoiList(list);

    if (!resolvedPlace && speciesLabel && Number.isFinite(lat) && Number.isFinite(lng)) {
      resolvePlaceAsync(lat, lng, (asyncPlace) => {
        const freshList = safeReadPoiList();
        const freshTarget = freshList.find((p) => p && String(p.id) === String(poiId));
        if (!freshTarget || isFutureVisitPoi(freshTarget)) return;
        freshTarget.comuneProvincia = asyncPlace;
        freshTarget.note = buildPromotedTruffleNote(asyncPlace, userNoteText, speciesLabel);
        safeWritePoiList(freshList);
        scheduleSync();
      });
    }

    scheduleSync();
  }

  function openVisitEditModal(poi) {
    const existing = document.getElementById('st-visit-promote-modal');
    if (existing) existing.remove();

    const list = safeReadPoiList();
    const parsed = parseVisitNoteParts(poi.note || '');
    const initialPlace =
      String(poi.comuneProvincia || '').trim() ||
      parsed.place ||
      resolvePlaceForCoords(Number(poi.lat), Number(poi.lng), list);

    const overlay = document.createElement('div');
    overlay.id = 'st-visit-promote-modal';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '999999';
    overlay.style.background = 'rgba(0, 0, 0, 0.78)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.padding = '16px';

    const dialog = document.createElement('div');
    dialog.style.width = '100%';
    dialog.style.maxWidth = '400px';
    dialog.style.background = '#13221c';
    dialog.style.border = '1px solid #355245';
    dialog.style.borderRadius = '14px';
    dialog.style.padding = '18px';
    dialog.style.color = '#e8f5e9';
    dialog.style.boxShadow = '0 12px 32px rgba(0,0,0,0.55)';
    dialog.style.fontFamily = 'system-ui, -apple-system, sans-serif';

    const title = document.createElement('h3');
    title.textContent = 'Modifica Punto / Registra Ritrovamento';
    title.style.margin = '0 0 6px 0';
    title.style.fontSize = '17px';
    title.style.color = '#ffd54f';

    const subtitle = document.createElement('p');
    subtitle.textContent = `Lat: ${Number(poi.lat).toFixed(5)}, Lng: ${Number(poi.lng).toFixed(5)}`;
    subtitle.style.margin = '0 0 14px 0';
    subtitle.style.fontSize = '12px';
    subtitle.style.color = '#a5d6a7';

    // Selezione Specie (vuoto = resta Da visitare; specie = promuove a tartufaia accertata)
    const speciesLabelEl = document.createElement('label');
    speciesLabelEl.textContent = 'Specie trovata (lascia "Da visitare" se non ancora verificato)';
    speciesLabelEl.style.display = 'block';
    speciesLabelEl.style.fontSize = '12px';
    speciesLabelEl.style.color = '#c8e6c9';
    speciesLabelEl.style.marginBottom = '4px';

    const speciesSelect = document.createElement('select');
    speciesSelect.style.width = '100%';
    speciesSelect.style.padding = '9px 10px';
    speciesSelect.style.borderRadius = '8px';
    speciesSelect.style.border = '1px solid #456958';
    speciesSelect.style.background = '#0d1914';
    speciesSelect.style.color = '#ffffff';
    speciesSelect.style.fontSize = '14px';
    speciesSelect.style.marginBottom = '12px';

    const optKeep = document.createElement('option');
    optKeep.value = '';
    optKeep.textContent = '🧭 Mantieni come "Da visitare"';
    speciesSelect.appendChild(optKeep);

    for (let i = 0; i < TRUFFLE_SPECIES.length; i += 1) {
      const sp = TRUFFLE_SPECIES[i];
      const opt = document.createElement('option');
      opt.value = sp.label;
      opt.textContent = `🍄 ${sp.label}`;
      speciesSelect.appendChild(opt);
    }

    // Comune e Provincia
    const placeLabelEl = document.createElement('label');
    placeLabelEl.textContent = 'Comune e Provincia';
    placeLabelEl.style.display = 'block';
    placeLabelEl.style.fontSize = '12px';
    placeLabelEl.style.color = '#c8e6c9';
    placeLabelEl.style.marginBottom = '4px';

    const placeInput = document.createElement('input');
    placeInput.type = 'text';
    placeInput.value = initialPlace;
    placeInput.placeholder = 'Es. Piana di Monte Verna (CE)';
    placeInput.style.width = '100%';
    placeInput.style.boxSizing = 'border-box';
    placeInput.style.padding = '9px 10px';
    placeInput.style.borderRadius = '8px';
    placeInput.style.border = '1px solid #456958';
    placeInput.style.background = '#0d1914';
    placeInput.style.color = '#ffffff';
    placeInput.style.fontSize = '14px';
    placeInput.style.marginBottom = '12px';

    // Nota
    const noteLabelEl = document.createElement('label');
    noteLabelEl.textContent = 'Nota / Pianta simbionte';
    noteLabelEl.style.display = 'block';
    noteLabelEl.style.fontSize = '12px';
    noteLabelEl.style.color = '#c8e6c9';
    noteLabelEl.style.marginBottom = '4px';

    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.value = parsed.userNote;
    noteInput.placeholder = 'Es. Pioppo lungo il fosso';
    noteInput.style.width = '100%';
    noteInput.style.boxSizing = 'border-box';
    noteInput.style.padding = '9px 10px';
    noteInput.style.borderRadius = '8px';
    noteInput.style.border = '1px solid #456958';
    noteInput.style.background = '#0d1914';
    noteInput.style.color = '#ffffff';
    noteInput.style.fontSize = '14px';
    noteInput.style.marginBottom = '16px';

    // Pulsanti
    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.gap = '10px';
    btnRow.style.justifyContent = 'flex-end';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Annulla';
    cancelBtn.style.padding = '9px 14px';
    cancelBtn.style.borderRadius = '8px';
    cancelBtn.style.border = '1px solid #546e7a';
    cancelBtn.style.background = 'transparent';
    cancelBtn.style.color = '#cfd8dc';
    cancelBtn.style.fontWeight = '600';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = 'Salva';
    saveBtn.style.padding = '9px 18px';
    saveBtn.style.borderRadius = '8px';
    saveBtn.style.border = 'none';
    saveBtn.style.background = '#43a047';
    saveBtn.style.color = '#ffffff';
    saveBtn.style.fontWeight = '700';

    cancelBtn.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    saveBtn.addEventListener('click', () => {
      promotePoiToTruffle(
        poi.id,
        speciesSelect.value,
        placeInput.value,
        noteInput.value
      );
      overlay.remove();
    });

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(saveBtn);

    dialog.appendChild(title);
    dialog.appendChild(subtitle);
    dialog.appendChild(speciesLabelEl);
    dialog.appendChild(speciesSelect);
    dialog.appendChild(placeLabelEl);
    dialog.appendChild(placeInput);
    dialog.appendChild(noteLabelEl);
    dialog.appendChild(noteInput);
    dialog.appendChild(btnRow);

    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
  }

  function attachEditButtonInterceptor() {
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;
        const btn = target.closest('button');
        if (!btn) return;

        const btnText = (btn.textContent || '').trim().toLowerCase();
        if (btnText !== 'modifica' && !btnText.endsWith('modifica')) return;

        let card = btn.parentElement;
        let lat = NaN;
        let lng = NaN;

        for (let depth = 0; depth < 5 && card; depth += 1) {
          const txt = card.textContent || '';
          const latM = txt.match(/Lat:\s*([-+]?\d+(?:\.\d+)?)/i);
          const lngM = txt.match(/Lng:\s*([-+]?\d+(?:\.\d+)?)/i);
          if (latM && lngM) {
            lat = Number(latM[1]);
            lng = Number(lngM[1]);
            break;
          }
          card = card.parentElement;
        }

        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const list = safeReadPoiList();
        const poi = findMatchingPoiByCoords(lat, lng, list);
        if (!poi || !isFutureVisitPoi(poi)) return;

        // Intercetta la modifica sui punti "Da visitare" (anche appena creati)
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        openVisitEditModal(poi);
      },
      true
    );
  }

  function scheduleSync() {
    if (syncTimer) return;
    syncTimer = window.setTimeout(() => {
      syncTimer = null;
      ensureCardIconsAndTitles();
    }, 100);
  }

  function init() {
    attachEditButtonInterceptor();
    ensureCardIconsAndTitles();

    const observer = new MutationObserver(() => {
      scheduleSync();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('storage', (e) => {
      if (!e || e.key === STORAGE_KEY) {
        scheduleSync();
      }
    });

    window.setInterval(ensureCardIconsAndTitles, 1400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
