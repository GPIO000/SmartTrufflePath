/**
 * visit-poi-enhancer.js
 * Numerazione progressiva (#1, #2, #3...) sui marker SVG "Da visitare" e nell'elenco,
 * recupero automatico di Comune e Provincia e promozione completa a tartufaia accertata
 * quando il punto viene modificato e salvato con una specie di tartufo.
 */
(function () {
    'use strict';

    const POI_STORAGE_KEY = 'poi_list';
    const VISIT_MARKER_CLASS = 'st-future-visit-marker';
    const VISIT_ICON_CLASS = 'st-future-visit-divicon';

    const TRUFFLE_SPECIES_MAP = {
        '🥔': 'Bianco Pregiato (T. magnatum)',
        '⚫': 'Nero Pregiato (T. melanosporum)',
        '☀️': 'Scorzone Estivo (T. aestivum)',
        '🍂': 'Uncinato (T. uncinatum)',
        '⚪': 'Bianchetto (T. borchii)',
        '❄️': 'Brumale (T. brumale)',
        '🖤': 'Nero Ordinario (T. mesentericum)',
        '🍄': 'Nero Liscio (T. macrosporum)'
    };

    const KNOWN_TRUFFLE_MARKERS = new Set([
        '🥔', '⚫', '☀️', '🍂', '⚪', '❄️', '🖤', '🍄',
        'BP', 'NP', 'SC', 'UN', 'BI', 'BM', 'BR', 'NL', 'NO'
    ]);

    let isNormalizing = false;
    const geocodedCache = new Map();
    const pendingGeocodeKeys = new Set();

    function getCoordKey(lat, lng) {
        return `${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}`;
    }

    function isCloseCoords(lat1, lng1, lat2, lng2, maxDeg = 0.0003) {
        return Math.abs(Number(lat1) - Number(lat2)) <= maxDeg &&
               Math.abs(Number(lng1) - Number(lng2)) <= maxDeg;
    }

    function hasTruffleSpecies(poi) {
        if (!poi || typeof poi !== 'object') return false;
        const marker = String(poi.marker || '').trim();
        if (KNOWN_TRUFFLE_MARKERS.has(marker)) return true;
        if (poi.species && String(poi.species).trim() !== '') return true;
        const note = String(poi.note || '');
        for (const label of Object.values(TRUFFLE_SPECIES_MAP)) {
            if (note.includes(label)) return true;
        }
        return false;
    }

    function isFutureVisitPoi(poi) {
        if (!poi || typeof poi !== 'object') return false;
        if (hasTruffleSpecies(poi)) return false;
        if (poi.type === 'to_visit' || poi.category === 'to_visit' || poi.isFutureVisit === true) {
            return true;
        }
        const note = String(poi.note || '').trim().toLowerCase();
        return /^#?\d*\s*da visitare\b/i.test(note);
    }

    function stripVisitPrefixes(text) {
        let s = String(text || '').trim();
        s = s.replace(/^#?\d+\s*/i, '');
        s = s.replace(/^da visitare\s*/i, '');
        s = s.replace(/^[\s—:-]+/, '');
        return s.trim();
    }

    function stripTruffleSuffix(text) {
        let s = String(text || '').trim();
        for (const label of Object.values(TRUFFLE_SPECIES_MAP)) {
            const idx = s.indexOf(label);
            if (idx !== -1) {
                s = s.slice(0, idx).replace(/[\s—:-]+$/, '').trim();
            }
        }
        s = s.replace(/\s*[—-]\s*Segnaposto(?:\s+generico)?\s*$/i, '').trim();
        return s;
    }

    function extractMunicipalityFromText(text) {
        const s = String(text || '');
        const match = s.match(/([A-ZÀ-Ú][a-zà-ú''\s-]{1,32}\([A-Z]{2}\))/);
        return match ? match[1].trim() : '';
    }

    function findNearbyMunicipalityFromPois(lat, lng, allPois) {
        let bestMun = '';
        let bestDist = Infinity;
        for (const item of allPois) {
            if (!item || !Number.isFinite(Number(item.lat)) || !Number.isFinite(Number(item.lng))) continue;
            const mun = String(item.municipality || '').trim() ||
                        extractMunicipalityFromText(item.note) ||
                        extractMunicipalityFromText(item.placeName);
            if (!mun) continue;
            const dLat = Number(item.lat) - Number(lat);
            const dLng = Number(item.lng) - Number(lng);
            const dist = Math.hypot(dLat, dLng);
            if (dist < 0.045 && dist < bestDist) {
                bestDist = dist;
                bestMun = mun;
            }
        }
        return bestMun;
    }

    function formatProvinceCode(rawProv) {
        const p = String(rawProv || '').trim();
        if (!p) return '';
        if (/^[A-Z]{2}$/i.test(p)) return p.toUpperCase();
        const match = p.match(/\(([A-Z]{2})\)/i);
        if (match) return match[1].toUpperCase();
        return p.slice(0, 2).toUpperCase();
    }

    async function resolveMunicipalityAndProvince(lat, lng, allPois) {
        const key = getCoordKey(lat, lng);
        if (geocodedCache.has(key)) {
            return geocodedCache.get(key);
        }

        const appFns = [
            window.reverseGeocodeLocation,
            window.reverseGeocode,
            window.getMunicipalityAndProvince,
            window.fetchLocationName,
            window.getLocationDetails
        ].filter((fn) => typeof fn === 'function');

        for (const fn of appFns) {
            try {
                const res = await fn(Number(lat), Number(lng));
                if (typeof res === 'string' && res.trim()) {
                    const extracted = extractMunicipalityFromText(res) || res.trim();
                    geocodedCache.set(key, extracted);
                    return extracted;
                }
                if (res && typeof res === 'object') {
                    const city = res.city || res.town || res.village || res.municipality || res.comune || '';
                    const prov = formatProvinceCode(res.province || res.county || res.provincia || res.state_district || '');
                    if (city) {
                        const formatted = prov ? `${city.trim()} (${prov})` : city.trim();
                        geocodedCache.set(key, formatted);
                        return formatted;
                    }
                }
            } catch {
                // fallback silenzioso
            }
        }

        const nearby = findNearbyMunicipalityFromPois(lat, lng, allPois);
        if (nearby) {
            geocodedCache.set(key, nearby);
            return nearby;
        }
        return '';
    }

    function buildNumberedFutureVisitSvg(number) {
        const numText = String(number || '');
        const fontSize = numText.length >= 2 ? '11.5' : '13';
        return (
            '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" style="display:block;overflow:visible;">' +
            '<defs>' +
            '<linearGradient id="stVisitGradNum" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#0284c7"/>' +
            '<stop offset="100%" stop-color="#0369a1"/>' +
            '</linearGradient>' +
            '</defs>' +
            '<path d="M18 2C9.7 2 3 8.7 3 17c0 10.6 15 25 15 25s15-14.4 15-25C33 8.7 26.3 2 18 2z" fill="url(#stVisitGradNum)" stroke="#facc15" stroke-width="2.4"/>' +
            '<circle cx="18" cy="17" r="10.2" fill="#0f172a" stroke="#fde047" stroke-width="1.3"/>' +
            `<text x="18" y="21.2" text-anchor="middle" fill="#fef08a" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${numText}</text>` +
            '</svg>'
        );
    }

    function buildStandardPromotedNote(poi, municipality) {
        const marker = String(poi.marker || '').trim();
        const speciesLabel = TRUFFLE_SPECIES_MAP[marker] || String(poi.species || '').trim();
        let cleanBody = stripTruffleSuffix(stripVisitPrefixes(poi.note));
        const existingMun = municipality || String(poi.municipality || '').trim() || extractMunicipalityFromText(cleanBody);

        if (existingMun && cleanBody.startsWith(existingMun)) {
            cleanBody = cleanBody.slice(existingMun.length).replace(/^[\s—:-]+/, '').trim();
        }

        const parts = [];
        if (existingMun) {
            parts.push(existingMun);
        }
        if (cleanBody) {
            parts.push(cleanBody);
        }

        const prefix = parts.join(' - ');
        if (speciesLabel) {
            return prefix ? `${prefix} — ${speciesLabel}` : speciesLabel;
        }
        return prefix || 'Punto salvato';
    }

    function buildFutureVisitFormattedNote(poi, number, municipality) {
        let cleanBody = stripTruffleSuffix(stripVisitPrefixes(poi.note));
        const mun = municipality || String(poi.municipality || '').trim() || extractMunicipalityFromText(cleanBody);

        if (mun && cleanBody.startsWith(mun)) {
            cleanBody = cleanBody.slice(mun.length).replace(/^[\s—:-]+/, '').trim();
        }

        const tail = [mun, cleanBody].filter(Boolean).join(' — ');
        return tail ? `#${number} Da visitare — ${tail}` : `#${number} Da visitare`;
    }

    function normalizePoiCollection(rawList) {
        if (!Array.isArray(rawList)) return { list: [], changed: false };

        let changed = false;
        let visitCounter = 0;

        const updated = rawList.map((item) => {
            if (!item || typeof item !== 'object') return item;
            const copy = Object.assign({}, item);

            if (hasTruffleSpecies(copy)) {
                const wasVisit = copy.type === 'to_visit' ||
                                 copy.category === 'to_visit' ||
                                 copy.isFutureVisit === true ||
                                 /^#?\d*\s*da visitare\b/i.test(String(copy.note || '').trim());
                if (wasVisit) {
                    delete copy.type;
                    delete copy.category;
                    delete copy.isFutureVisit;
                    delete copy.visitNumber;
                    const mun = String(copy.municipality || '').trim() ||
                                extractMunicipalityFromText(copy.note) ||
                                geocodedCache.get(getCoordKey(copy.lat, copy.lng)) || '';
                    if (mun) {
                        copy.municipality = mun;
                    }
                    copy.note = buildStandardPromotedNote(copy, mun);
                    changed = true;
                }
                return copy;
            }

            if (isFutureVisitPoi(copy)) {
                visitCounter += 1;
                const mun = String(copy.municipality || '').trim() ||
                            extractMunicipalityFromText(copy.note) ||
                            geocodedCache.get(getCoordKey(copy.lat, copy.lng)) || '';
                const expectedNote = buildFutureVisitFormattedNote(copy, visitCounter, mun);

                if (copy.visitNumber !== visitCounter ||
                    copy.type !== 'to_visit' ||
                    copy.note !== expectedNote ||
                    (mun && copy.municipality !== mun)) {
                    copy.type = 'to_visit';
                    copy.visitNumber = visitCounter;
                    if (mun) {
                        copy.municipality = mun;
                    }
                    copy.note = expectedNote;
                    changed = true;
                }
            }
            return copy;
        });

        return { list: updated, changed };
    }

    function readRawPoiList() {
        try {
            const raw = localStorage.getItem(POI_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function writePoiListDirect(list) {
        if (isNormalizing) return;
        isNormalizing = true;
        try {
            localStorage.setItem(POI_STORAGE_KEY, JSON.stringify(list));
            if (Array.isArray(window.poiList)) {
                window.poiList.splice(0, window.poiList.length, ...list);
            }
            if (window.appState && Array.isArray(window.appState.poiList)) {
                window.appState.poiList.splice(0, window.appState.poiList.length, ...list);
            }
            window.dispatchEvent(new Event('storage'));
        } finally {
            isNormalizing = false;
        }
    }

    async function enrichMissingMunicipalitiesAsync(list) {
        let anyUpdated = false;
        const copyList = list.map((p) => Object.assign({}, p));

        for (let i = 0; i < copyList.length; i += 1) {
            const poi = copyList[i];
            if (!poi || !Number.isFinite(Number(poi.lat)) || !Number.isFinite(Number(poi.lng))) continue;
            const currentMun = String(poi.municipality || '').trim() || extractMunicipalityFromText(poi.note);
            if (currentMun) continue;

            const needsMun = isFutureVisitPoi(poi) || poi.needsMunicipalityLookup === true;
            if (!needsMun) continue;

            const key = getCoordKey(poi.lat, poi.lng);
            if (pendingGeocodeKeys.has(key)) continue;
            pendingGeocodeKeys.add(key);

            try {
                const resolved = await resolveMunicipalityAndProvince(poi.lat, poi.lng, copyList);
                if (resolved) {
                    poi.municipality = resolved;
                    delete poi.needsMunicipalityLookup;
                    anyUpdated = true;
                }
            } finally {
                pendingGeocodeKeys.delete(key);
            }
        }

        if (anyUpdated) {
            const { list: normalized } = normalizePoiCollection(copyList);
            writePoiListDirect(normalized);
            applyEnhancementsToUi(normalized);
        }
    }

    function updateLeafletMarkerIconsWithNumbers(visitPois) {
        if (!window.L) return;
        const maps = [];
        if (window.map && typeof window.map.eachLayer === 'function') maps.push(window.map);
        if (window.mainMap && typeof window.mainMap.eachLayer === 'function') maps.push(window.mainMap);
        if (window.appState && window.appState.map && typeof window.appState.map.eachLayer === 'function') {
            maps.push(window.appState.map);
        }
        const geoContainer = document.getElementById('st-geology-leaflet-box');
        if (geoContainer && geoContainer._stGeoMapInstance) {
            maps.push(geoContainer._stGeoMapInstance);
        }

        for (const mapInst of maps) {
            if (!mapInst || typeof mapInst.eachLayer !== 'function') continue;
            mapInst.eachLayer((layer) => {
                if (!layer || typeof layer.getLatLng !== 'function' || typeof layer.setIcon !== 'function') return;
                const ll = layer.getLatLng();
                if (!ll) return;

                const matchedVisit = visitPois.find((vp) => isCloseCoords(vp.lat, vp.lng, ll.lat, ll.lng, 0.00025));
                if (matchedVisit) {
                    const currentHtml = layer.options && layer.options.icon && layer.options.icon.options
                        ? String(layer.options.icon.options.html || '')
                        : '';
                    const isVisitIcon = currentHtml.includes('stVisitGrad') ||
                                        (layer.options && layer.options.className === VISIT_MARKER_CLASS);
                    if (isVisitIcon) {
                        const num = matchedVisit.visitNumber || 1;
                        if (!currentHtml.includes(`>${num}</text>`)) {
                            layer.setIcon(window.L.divIcon({
                                className: VISIT_ICON_CLASS,
                                html: buildNumberedFutureVisitSvg(num),
                                iconSize: [36, 44],
                                iconAnchor: [18, 43],
                                popupAnchor: [0, -38]
                            }));
                        }
                    }
                }
            });
        }
    }

    function updateDomPoiCards(allPois, visitPois) {
        const cards = Array.from(document.querySelectorAll('div, li, article')).filter((el) => {
            if (!el.offsetParent) return false;
            const txt = el.textContent || '';
            return txt.includes('Lat:') && txt.includes('Elimina') && txt.length < 700;
        });

        for (const card of cards) {
            const txt = card.textContent || '';
            const coordMatch = txt.match(/Lat:\s*(-?\d+\.\d+)\s*,\s*Lng:\s*(-?\d+\.\d+)/i);
            if (!coordMatch) continue;
            const cLat = parseFloat(coordMatch[1]);
            const cLng = parseFloat(coordMatch[2]);

            const matchedPoi = allPois.find((p) => isCloseCoords(p.lat, p.lng, cLat, cLng, 0.0003));
            if (!matchedPoi) continue;

            const titleEl = card.querySelector('h3, h4, strong, .poi-title');
            if (!titleEl) continue;

            if (isFutureVisitPoi(matchedPoi)) {
                const num = matchedPoi.visitNumber ||
                            (visitPois.findIndex((vp) => isCloseCoords(vp.lat, vp.lng, cLat, cLng, 0.0003)) + 1) || 1;
                const mun = String(matchedPoi.municipality || '').trim() || extractMunicipalityFromText(matchedPoi.note);
                const expectedTitle = buildFutureVisitFormattedNote(matchedPoi, num, mun);
                if (titleEl.textContent.trim() !== expectedTitle) {
                    titleEl.textContent = expectedTitle;
                }
                const svgEl = card.querySelector('svg');
                if (svgEl && !svgEl.innerHTML.includes(`>${num}</text>`)) {
                    svgEl.outerHTML = buildNumberedFutureVisitSvg(num);
                }
            } else if (hasTruffleSpecies(matchedPoi) && /^#?\d*\s*da visitare/i.test(titleEl.textContent.trim())) {
                titleEl.textContent = matchedPoi.note;
                const visitSvg = card.querySelector('svg');
                if (visitSvg && visitSvg.innerHTML.includes('stVisitGrad')) {
                    const badge = document.createElement('span');
                    badge.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;font-size:18px;margin-right:6px;';
                    badge.textContent = String(matchedPoi.marker || '🍄');
                    visitSvg.replaceWith(badge);
                }
            }
        }
    }

    function applyEnhancementsToUi(allPois) {
        const visitPois = allPois.filter((p) => isFutureVisitPoi(p));
        updateLeafletMarkerIconsWithNumbers(visitPois);
        updateDomPoiCards(allPois, visitPois);
    }

    function enhanceVisitCreationModal(modalEl) {
        if (!modalEl || modalEl.dataset.stVisitMunEnhanced === '1') return;
        const txt = modalEl.textContent || '';
        if (!txt.includes('Da visitare') || !txt.includes('Salva in Elenco')) return;

        const existingInputs = Array.from(modalEl.querySelectorAll('input, textarea'));
        if (existingInputs.length === 0) return;

        modalEl.dataset.stVisitMunEnhanced = '1';

        const munWrapper = document.createElement('div');
        munWrapper.style.cssText = 'margin:8px 0 10px 0;';

        const munLabel = document.createElement('label');
        munLabel.textContent = 'Comune e Provincia (automatico o manuale)';
        munLabel.style.cssText = 'display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;font-weight:600;';

        const munInput = document.createElement('input');
        munInput.type = 'text';
        munInput.placeholder = 'Es. Alvignano (CE)';
        munInput.className = 'st-visit-municipality-input';
        munInput.style.cssText = 'width:100%;box-sizing:border-box;padding:9px 11px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);background:#0f172a;color:#f8fafc;font-size:14px;';

        munWrapper.appendChild(munLabel);
        munWrapper.appendChild(munInput);

        const firstInput = existingInputs[0];
        if (firstInput && firstInput.parentNode) {
            firstInput.parentNode.insertBefore(munWrapper, firstInput);
        }

        const coordMatch = txt.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        if (coordMatch) {
            const mLat = parseFloat(coordMatch[1]);
            const mLng = parseFloat(coordMatch[2]);
            const currentPois = readRawPoiList();
            resolveMunicipalityAndProvince(mLat, mLng, currentPois).then((resolved) => {
                if (resolved && !munInput.value) {
                    munInput.value = resolved;
                }
            });
        }

        const saveBtn = Array.from(modalEl.querySelectorAll('button')).find((b) =>
            (b.textContent || '').includes('Salva in Elenco')
        );
        if (saveBtn && !saveBtn.dataset.stMunHooked) {
            saveBtn.dataset.stMunHooked = '1';
            saveBtn.addEventListener('click', () => {
                const chosenMun = munInput.value.trim();
                window.setTimeout(() => {
                    const list = readRawPoiList();
                    if (list.length > 0 && chosenMun) {
                        const last = list[list.length - 1];
                        if (last && isFutureVisitPoi(last)) {
                            last.municipality = chosenMun;
                        }
                    }
                    const { list: normalized } = normalizePoiCollection(list);
                    writePoiListDirect(normalized);
                    applyEnhancementsToUi(normalized);
                    enrichMissingMunicipalitiesAsync(normalized);
                }, 120);
            }, true);
        }
    }

    function hookEditModalSaveActions() {
        document.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
            if (!btn) return;
            const label = (btn.textContent || '').trim().toLowerCase();
            if (!label.includes('salva')) return;

            window.setTimeout(() => {
                const raw = readRawPoiList();
                const marked = raw.map((item) => {
                    if (item && hasTruffleSpecies(item) && !String(item.municipality || '').trim() && !extractMunicipalityFromText(item.note)) {
                        return Object.assign({}, item, { needsMunicipalityLookup: true });
                    }
                    return item;
                });
                const { list: normalized, changed } = normalizePoiCollection(marked);
                if (changed) {
                    writePoiListDirect(normalized);
                }
                applyEnhancementsToUi(normalized);
                enrichMissingMunicipalitiesAsync(normalized);
            }, 160);
        }, true);
    }

    function hookLocalStorageSync() {
        const origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            origSetItem.apply(this, arguments);
            if (this === window.localStorage && key === POI_STORAGE_KEY && !isNormalizing) {
                window.setTimeout(() => {
                    const raw = readRawPoiList();
                    const { list: normalized, changed } = normalizePoiCollection(raw);
                    if (changed) {
                        writePoiListDirect(normalized);
                    }
                    applyEnhancementsToUi(normalized);
                    enrichMissingMunicipalitiesAsync(normalized);
                }, 40);
            }
        };
    }

    function init() {
        hookLocalStorageSync();
        hookEditModalSaveActions();

        const initial = readRawPoiList();
        const { list: normalized, changed } = normalizePoiCollection(initial);
        if (changed) {
            writePoiListDirect(normalized);
        }
        applyEnhancementsToUi(normalized);
        enrichMissingMunicipalitiesAsync(normalized);

        const observer = new MutationObserver((mutations) => {
            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (node && node.nodeType === 1) {
                        if ((node.textContent || '').includes('Salva in Elenco')) {
                            enhanceVisitCreationModal(node);
                        }
                    }
                }
            }
            const current = readRawPoiList();
            applyEnhancementsToUi(current);
        });

        observer.observe(document.body, { childList: true, subtree: true });

        window.setInterval(() => {
            const current = readRawPoiList();
            applyEnhancementsToUi(current);
        }, 1800);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
