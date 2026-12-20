/* ==========================================================================
   SmartTrufflePath — Google Plus Code Import Helper (Zero-Touch)
   Decodifica Plus Code completi (es. 8F8P3MR5+4CP) e brevi con località
   (es. 3MR5+4CP Montesarchio, Provincia di Benevento) nella schermata
   "Importa Punti Condivisi / SOS" senza toccare js/app.js.
   ========================================================================== */
(function initPlusCodeImportHelper() {
    'use strict';

    const CODE_ALPHABET = '23456789CFGHJMPQRVWX';
    const ENCODING_BASE = CODE_ALPHABET.length; // 20
    const LATITUDE_MAX = 90;
    const LONGITUDE_MAX = 180;
    const PAIR_CODE_LENGTH = 10;
    const GRID_COLUMNS = 4;
    const GRID_ROWS = 5;
    const SEPARATOR = '+';
    const SEPARATOR_POSITION = 8;
    const PADDING_CHARACTER = '0';
    const PENDING_STORAGE_KEY = 'stp_pluscode_pending_rename';

    function clipLatitude(lat) {
        return Math.min(90, Math.max(-90, lat));
    }

    function normalizeLongitude(lng) {
        let res = lng;
        while (res < -180) res += 360;
        while (res >= 180) res -= 360;
        return res;
    }

    function computeLatitudePrecision(codeLength) {
        if (codeLength <= 10) {
            return Math.pow(20, Math.floor(codeLength / -2 + 2));
        }
        return Math.pow(20, -3) / Math.pow(GRID_ROWS, codeLength - 10);
    }

    function isValidPlusCode(code) {
        if (!code || typeof code !== 'string') return false;
        const sepIdx = code.indexOf(SEPARATOR);
        if (sepIdx === -1 || sepIdx !== code.lastIndexOf(SEPARATOR)) return false;
        if (code.length === 1) return false;
        if (sepIdx > SEPARATOR_POSITION || sepIdx % 2 === 1) return false;

        if (code.indexOf(PADDING_CHARACTER) > -1) {
            if (sepIdx < SEPARATOR_POSITION) return false;
            if (code.indexOf(PADDING_CHARACTER) === 0) return false;
            if (code.length > sepIdx + 1) return false;
            const padMatch = code.match(new RegExp('(' + PADDING_CHARACTER + '+)', 'g'));
            if (!padMatch || padMatch.length > 1 || padMatch[0].length % 2 === 1) return false;
            if (padMatch[0].length > SEPARATOR_POSITION - 2) return false;
            if (code[code.length - 1] !== SEPARATOR) return false;
        }

        if (code.length - sepIdx - 1 === 1) return false;

        for (let i = 0; i < code.length; i++) {
            const ch = code[i].toUpperCase();
            if (ch !== SEPARATOR && ch !== PADDING_CHARACTER && CODE_ALPHABET.indexOf(ch) === -1) {
                return false;
            }
        }
        return true;
    }

    function isShortPlusCode(code) {
        if (!isValidPlusCode(code)) return false;
        const sepIdx = code.indexOf(SEPARATOR);
        return sepIdx >= 0 && sepIdx < SEPARATOR_POSITION;
    }

    function isFullPlusCode(code) {
        if (!isValidPlusCode(code)) return false;
        if (isShortPlusCode(code)) return false;
        const firstLat = CODE_ALPHABET.indexOf(code[0].toUpperCase()) * ENCODING_BASE;
        if (firstLat >= LATITUDE_MAX * 2) return false;
        if (code.length > 1) {
            const firstLng = CODE_ALPHABET.indexOf(code[1].toUpperCase()) * ENCODING_BASE;
            if (firstLng >= LONGITUDE_MAX * 2) return false;
        }
        return true;
    }

    function encodeFull(latitude, longitude, codeLength) {
        const len = Math.min(15, Math.max(2, codeLength || 10));
        let lat = clipLatitude(latitude);
        let lng = normalizeLongitude(longitude);
        if (lat === 90) {
            lat -= computeLatitudePrecision(len);
        }

        let latRem = lat + LATITUDE_MAX;
        let lngRem = lng + LONGITUDE_MAX;
        let latPlaceVal = 400; // 20^2
        let lngPlaceVal = 400; // 20^2
        let code = '';

        const pairLen = Math.min(len, PAIR_CODE_LENGTH);
        for (let i = 0; i < pairLen; i += 2) {
            latPlaceVal /= ENCODING_BASE;
            lngPlaceVal /= ENCODING_BASE;
            const latDigit = Math.min(ENCODING_BASE - 1, Math.floor(latRem / latPlaceVal));
            const lngDigit = Math.min(ENCODING_BASE - 1, Math.floor(lngRem / lngPlaceVal));
            latRem -= latDigit * latPlaceVal;
            lngRem -= lngDigit * lngPlaceVal;
            code += CODE_ALPHABET[latDigit] + CODE_ALPHABET[lngDigit];
        }

        if (len > PAIR_CODE_LENGTH) {
            for (let i = PAIR_CODE_LENGTH; i < len; i++) {
                latPlaceVal /= GRID_ROWS;
                lngPlaceVal /= GRID_COLUMNS;
                const row = Math.min(GRID_ROWS - 1, Math.floor(latRem / latPlaceVal));
                const col = Math.min(GRID_COLUMNS - 1, Math.floor(lngRem / lngPlaceVal));
                latRem -= row * latPlaceVal;
                lngRem -= col * lngPlaceVal;
                code += CODE_ALPHABET[row * GRID_COLUMNS + col];
            }
        }

        if (code.length < SEPARATOR_POSITION) {
            code = code + PADDING_CHARACTER.repeat(SEPARATOR_POSITION - code.length) + SEPARATOR;
        } else {
            code = code.slice(0, SEPARATOR_POSITION) + SEPARATOR + code.slice(SEPARATOR_POSITION);
        }
        return code;
    }

    function decodeFull(fullCode) {
        if (!isFullPlusCode(fullCode)) return null;
        const clean = fullCode.replace(SEPARATOR, '').replace(new RegExp(PADDING_CHARACTER + '+', 'g'), '').toUpperCase();

        let latLo = -LATITUDE_MAX;
        let lngLo = -LONGITUDE_MAX;
        let latPlaceVal = 400; // 20^2
        let lngPlaceVal = 400; // 20^2

        const pairDigits = Math.min(clean.length, PAIR_CODE_LENGTH);
        for (let i = 0; i < pairDigits; i += 2) {
            latPlaceVal /= ENCODING_BASE;
            lngPlaceVal /= ENCODING_BASE;
            latLo += CODE_ALPHABET.indexOf(clean[i]) * latPlaceVal;
            lngLo += CODE_ALPHABET.indexOf(clean[i + 1]) * lngPlaceVal;
        }

        if (clean.length > PAIR_CODE_LENGTH) {
            for (let i = PAIR_CODE_LENGTH; i < Math.min(clean.length, 15); i++) {
                latPlaceVal /= GRID_ROWS;
                lngPlaceVal /= GRID_COLUMNS;
                const dval = CODE_ALPHABET.indexOf(clean[i]);
                const row = Math.floor(dval / GRID_COLUMNS);
                const col = dval % GRID_COLUMNS;
                latLo += row * latPlaceVal;
                lngLo += col * lngPlaceVal;
            }
        }

        return {
            lat: Number((latLo + latPlaceVal / 2).toFixed(6)),
            lng: Number((lngLo + lngPlaceVal / 2).toFixed(6))
        };
    }

    function recoverNearest(shortCode, referenceLatitude, referenceLongitude) {
        if (!isShortPlusCode(shortCode)) {
            return shortCode.toUpperCase();
        }
        const refLat = clipLatitude(referenceLatitude);
        const refLng = normalizeLongitude(referenceLongitude);
        const cleanShort = shortCode.toUpperCase();
        const paddingLength = SEPARATOR_POSITION - cleanShort.indexOf(SEPARATOR);
        const resolution = Math.pow(20, 2 - paddingLength / 2);
        const halfResolution = resolution / 2.0;

        const refFull = encodeFull(refLat, refLng, 10);
        let code = refFull.slice(0, paddingLength) + cleanShort;
        const decoded = decodeFull(code);
        if (!decoded) return code;

        if (refLat + halfResolution < decoded.lat && decoded.lat - resolution >= -LATITUDE_MAX) {
            const latDigit = CODE_ALPHABET.indexOf(code[paddingLength - 2]) - 1;
            if (latDigit >= 0) {
                code = code.slice(0, paddingLength - 2) + CODE_ALPHABET[latDigit] + code.slice(paddingLength - 1);
            }
        } else if (refLat - halfResolution > decoded.lat && decoded.lat + resolution <= LATITUDE_MAX) {
            const latDigit = CODE_ALPHABET.indexOf(code[paddingLength - 2]) + 1;
            if (latDigit < ENCODING_BASE) {
                code = code.slice(0, paddingLength - 2) + CODE_ALPHABET[latDigit] + code.slice(paddingLength - 1);
            }
        }

        const decoded2 = decodeFull(code);
        if (!decoded2) return code;

        if (refLng + halfResolution < decoded2.lng) {
            const lngDigit = CODE_ALPHABET.indexOf(code[paddingLength - 1]) - 1;
            if (lngDigit >= 0) {
                code = code.slice(0, paddingLength - 1) + CODE_ALPHABET[lngDigit] + code.slice(paddingLength);
            }
        } else if (refLng - halfResolution > decoded2.lng) {
            const lngDigit = CODE_ALPHABET.indexOf(code[paddingLength - 1]) + 1;
            if (lngDigit < ENCODING_BASE) {
                code = code.slice(0, paddingLength - 1) + CODE_ALPHABET[lngDigit] + code.slice(paddingLength);
            }
        }
        return code;
    }

    function extractPlusCodeFromText(rawText) {
        if (!rawText || typeof rawText !== 'string') return null;
        let text = rawText.trim();
        try {
            if (text.includes('%')) text = decodeURIComponent(text);
        } catch {
            // ignora errori
        }

        const regex = /\b([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,5})\b/i;
        const match = text.match(regex);
        if (!match) return null;

        const code = match[1].toUpperCase();
        if (!isValidPlusCode(code)) return null;

        let locality = '';
        if (!/^https?:\/\//i.test(text)) {
            const after = text.slice(match.index + match[0].length).replace(/^[\s,;-]+/, '').trim();
            const before = text.slice(0, match.index).replace(/[\s,;-]+$/, '').trim();
            locality = after || before;
            locality = locality.replace(/https?:\/\/\S+/gi, '').trim();
        }
        return { code, locality };
    }

    const geocodeCache = new Map();

    async function geocodeLocality(locality) {
        if (!locality) return null;
        const key = locality.toLowerCase();
        if (geocodeCache.has(key)) return geocodeCache.get(key);

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            return null;
        }

        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=it&q=' + encodeURIComponent(locality);
            const resp = await fetch(url, {
                signal: controller.signal,
                headers: { 'Accept-Language': 'it' }
            });
            clearTimeout(timer);
            if (!resp.ok) return null;
            const list = await resp.json();
            if (Array.isArray(list) && list.length > 0) {
                const coords = {
                    lat: parseFloat(list[0].lat),
                    lng: parseFloat(list[0].lon),
                    displayName: list[0].display_name || locality
                };
                if (Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
                    geocodeCache.set(key, coords);
                    return coords;
                }
            }
        } catch {
            // fallback offline
        }
        return null;
    }

    function getFallbackReferenceCoords() {
        try {
            const savedLat = parseFloat(localStorage.getItem('last_lat') || localStorage.getItem('user_lat'));
            const savedLng = parseFloat(localStorage.getItem('last_lng') || localStorage.getItem('user_lng'));
            if (Number.isFinite(savedLat) && Number.isFinite(savedLng)) {
                return { lat: savedLat, lng: savedLng, source: 'GPS/mappa locale' };
            }
        } catch {
            // ignore
        }
        return { lat: 42.5, lng: 13.5, source: 'riferimento Italia' };
    }

    async function resolvePlusCode(rawText) {
        const extracted = extractPlusCodeFromText(rawText);
        if (!extracted) return null;

        const { code, locality } = extracted;

        if (isFullPlusCode(code)) {
            const coords = decodeFull(code);
            if (!coords) return null;
            return {
                lat: coords.lat,
                lng: coords.lng,
                code,
                locality: locality || code,
                method: 'Plus Code completo (offline)'
            };
        }

        if (isShortPlusCode(code)) {
            let ref = null;
            let method = '';
            if (locality) {
                const geo = await geocodeLocality(locality);
                if (geo) {
                    ref = { lat: geo.lat, lng: geo.lng };
                    method = 'Località: ' + locality;
                }
            }
            if (!ref) {
                const fb = getFallbackReferenceCoords();
                ref = { lat: fb.lat, lng: fb.lng };
                method = locality
                    ? 'Offline (' + fb.source + ')'
                    : 'Codice breve (' + fb.source + ')';
            }
            const fullCode = recoverNearest(code, ref.lat, ref.lng);
            const coords = decodeFull(fullCode);
            if (!coords) return null;
            return {
                lat: coords.lat,
                lng: coords.lng,
                code: fullCode,
                locality: locality || fullCode,
                method
            };
        }
        return null;
    }

    function buildNativeFormat(resolved) {
        const latStr = Number(resolved.lat).toFixed(6);
        const lngStr = Number(resolved.lng).toFixed(6);
        return 'Lat: ' + latStr + ', Lng: ' + lngStr;
    }

    // FIX DEFINITIVO RINOMINA "Lat Lng":
    // Perché prima funzionava al rientro ma non subito dopo "Importa Punto"?
    // 1. Quando clicchi "Importa Punto", app.js salva in memoria (RAM) e scrive su localStorage/IndexedDB
    //    solo dopo qualche istante o al cambio vista; quando rientri nell'Elenco, rilegge dal DB.
    // 2. Inoltre, se salviamo una coda persistente in localStorage (`stp_pluscode_pending_rename`),
    //    ogni volta che si apre/aggiorna la vista Elenco (o qualsiasi parte del DOM), il nostro observer
    //    aggiorna sia lo storage (localStorage + IndexedDB) sia il DOM visibile, sostituendo "Lat Lng"
    //    con il nome esatto della località!
    function getPendingQueue() {
        try {
            const raw = localStorage.getItem(PENDING_STORAGE_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch {
            return [];
        }
    }

    function savePendingQueue(queue) {
        try {
            localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(queue.slice(-15)));
        } catch {
            // ignore
        }
    }

    function enqueuePendingRename(resolved) {
        if (!resolved || !resolved.locality) return;
        const queue = getPendingQueue();
        queue.push({
            lat: Number(resolved.lat),
            lng: Number(resolved.lng),
            locality: String(resolved.locality).trim(),
            ts: Date.now()
        });
        savePendingQueue(queue);
    }

    function patchPointObject(item, queue) {
        if (!item || typeof item !== 'object') return false;
        const lat = Number(item.lat ?? item.latitude);
        const lng = Number(item.lng ?? item.lon ?? item.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;

        const match = queue.find((q) => Math.abs(lat - q.lat) < 0.0005 && Math.abs(lng - q.lng) < 0.0005);
        if (!match || !match.locality) return false;

        let changed = false;
        const titleKeys = ['note', 'notes', 'nota', 'name', 'title', 'nome', 'label', 'descrizione', 'description'];
        for (const k of titleKeys) {
            if (k in item) {
                const cur = String(item[k] || '').trim();
                if (!cur || /^lat\s*lng$/i.test(cur)) {
                    item[k] = match.locality;
                    changed = true;
                }
            }
        }
        if (!('note' in item) && !('notes' in item) && !('name' in item)) {
            item.note = match.locality;
            changed = true;
        }
        return changed;
    }

    function applyPendingRenameEverywhere() {
        const queue = getPendingQueue();
        if (queue.length === 0) return;

        // A. Aggiorna localStorage
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (!key || key === PENDING_STORAGE_KEY) continue;
                const raw = localStorage.getItem(key);
                if (!raw || (raw[0] !== '[' && raw[0] !== '{')) continue;
                const parsed = JSON.parse(raw);
                if (!Array.isArray(parsed)) continue;

                let changed = false;
                for (let j = 0; j < parsed.length; j++) {
                    if (patchPointObject(parsed[j], queue)) {
                        changed = true;
                    }
                }
                if (changed) {
                    localStorage.setItem(key, JSON.stringify(parsed));
                }
            }
        } catch {
            // ignore
        }

        // B. Aggiorna IndexedDB
        try {
            if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
                indexedDB.databases().then((dbs) => {
                    (dbs || []).forEach((dbInfo) => {
                        if (!dbInfo.name) return;
                        const req = indexedDB.open(dbInfo.name);
                        req.onsuccess = () => {
                            const db = req.result;
                            const storeNames = Array.from(db.objectStoreNames || []);
                            storeNames.forEach((storeName) => {
                                try {
                                    const tx = db.transaction(storeName, 'readwrite');
                                    const store = tx.objectStore(storeName);
                                    const getAllReq = store.getAll();
                                    getAllReq.onsuccess = () => {
                                        const rows = getAllReq.result || [];
                                        rows.forEach((row) => {
                                            if (patchPointObject(row, queue)) {
                                                store.put(row);
                                            }
                                        });
                                    };
                                } catch {
                                    // ignore store error
                                }
                            });
                        };
                    });
                }).catch(() => {});
            }
        } catch {
            // ignore
        }

        // C. Aggiorna immediatamente qualsiasi card nel DOM che mostra "Lat Lng" per quelle coordinate
        try {
            const root = document.getElementById('active-module-view') || document.body;
            for (const q of queue) {
                const latStr4 = 'Lat: ' + q.lat.toFixed(4);
                const candidates = Array.from(root.querySelectorAll('div, li, article'));
                for (const el of candidates) {
                    if (!el.textContent || !el.textContent.includes(latStr4)) continue;
                    // Cerca nodi di testo che contengono esattamente "Lat Lng" dentro questa card
                    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
                    let node;
                    while ((node = walker.nextNode())) {
                        if (/Lat\s+Lng/i.test(node.nodeValue || '')) {
                            node.nodeValue = node.nodeValue.replace(/Lat\s+Lng/gi, q.locality);
                        }
                    }
                }
            }
        } catch {
            // ignore
        }
    }

    function enhanceImportView(container) {
        if (!container) return;
        const textarea = container.querySelector('textarea');
        if (!textarea || textarea.dataset.pluscodeEnhanced === '1') return;

        const textContent = (container.textContent || '').toLowerCase();
        if (!textContent.includes('importa punti') && !textContent.includes('messaggio ricevuto')) {
            return;
        }

        textarea.dataset.pluscodeEnhanced = '1';

        const banner = document.createElement('div');
        banner.id = 'stp-pluscode-banner';
        banner.style.cssText = 'display:none;margin-top:8px;padding:10px 12px;border-radius:10px;background:#14532d;border:1px solid #22c55e;color:#dcfce7;font-size:0.9rem;line-height:1.4;';
        textarea.insertAdjacentElement('afterend', banner);

        let lastResolved = null;
        let debounceTimer = null;

        async function updatePreview() {
            const val = textarea.value || '';
            const extracted = extractPlusCodeFromText(val);
            if (!extracted) {
                lastResolved = null;
                banner.style.display = 'none';
                banner.textContent = '';
                return;
            }
            banner.style.display = 'block';
            banner.textContent = '⏳ Riconoscimento Plus Code ' + extracted.code + ' in corso...';

            const resolved = await resolvePlusCode(val);
            if (resolved) {
                lastResolved = resolved;
                banner.innerHTML = '📍 <strong>Plus Code riconosciuto:</strong> ' + resolved.lat.toFixed(6) + ', ' + resolved.lng.toFixed(6) +
                    '<br><span style="opacity:0.85;font-size:0.82rem;">' + resolved.method + '</span>';
            } else {
                lastResolved = null;
                banner.style.display = 'none';
            }
        }

        textarea.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(updatePreview, 300);
        });
        textarea.addEventListener('paste', () => {
            setTimeout(updatePreview, 50);
        });

        const buttons = Array.from(container.querySelectorAll('button'));
        const importBtn = buttons.find((btn) => (btn.textContent || '').toLowerCase().includes('importa punto'));

        if (importBtn && !importBtn.dataset.pluscodeHooked) {
            importBtn.dataset.pluscodeHooked = '1';
            importBtn.addEventListener('click', async (event) => {
                const rawVal = textarea.value || '';
                if (!extractPlusCodeFromText(rawVal)) return;

                if (!lastResolved) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    const resolved = await resolvePlusCode(rawVal);
                    if (!resolved) return;
                    lastResolved = resolved;
                    applyResolvedToInputs(textarea, lastResolved);
                    importBtn.click();
                    return;
                }

                applyResolvedToInputs(textarea, lastResolved);
            }, true);
        }
    }

    function applyResolvedToInputs(textarea, resolved) {
        if (!resolved) return;
        enqueuePendingRename(resolved);

        // Passa esclusivamente il formato nativo garantito ad app.js
        textarea.value = buildNativeFormat(resolved);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));

        // Esegue la rinomina in più passaggi e anche dopo il cambio schermata
        [50, 150, 350, 700, 1200, 2000].forEach((delay) => {
            setTimeout(applyPendingRenameEverywhere, delay);
        });
    }

    function bootObserver() {
        applyPendingRenameEverywhere();
        const activeView = document.getElementById('active-module-view');
        if (!activeView) return;
        enhanceImportView(activeView);
        const observer = new MutationObserver(() => {
            enhanceImportView(activeView);
            applyPendingRenameEverywhere();
        });
        observer.observe(activeView, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootObserver);
    } else {
        bootObserver();
    }
})();
