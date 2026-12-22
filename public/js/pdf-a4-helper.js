// =========================================================================
// [MODULO ESTERNO DEDICATO] Generatore PDF A4 Bianco per Stampa & Condivisione
// Posizione nel repository: public/js/pdf-a4-helper.js
// =========================================================================
(function initPdfA4Helper() {
    'use strict';

    if (window.__STP_PDF_A4_HELPER_READY__) return;
    window.__STP_PDF_A4_HELPER_READY__ = true;

    let pdfGenerationBusy = false;

    function notifyPdfToast(message, type) {
        const container = document.getElementById('toast-container');
        if (container) {
            const toast = document.createElement('div');
            toast.className = 'app-toast app-toast-' + (type || 'info');
            toast.textContent = message;
            container.appendChild(toast);
            requestAnimationFrame(() => toast.classList.add('app-toast-visible'));
            setTimeout(() => {
                toast.classList.remove('app-toast-visible');
                setTimeout(() => toast.remove(), 350);
            }, 3800);
        }
    }

    function showEmptyDataAlertCard(message) {
        const existing = document.getElementById('stp-pdf-empty-dialog');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'stp-pdf-empty-dialog';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.78);display:flex;align-items:center;justify-content:center;z-index:99999;padding:20px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#1a241b;color:#e8ede8;border:1px solid #344636;border-radius:16px;max-width:340px;width:100%;padding:22px 20px;box-shadow:0 16px 36px rgba(0,0,0,0.65);font-family:inherit;';

        const title = document.createElement('div');
        title.style.cssText = 'font-size:1.25rem;font-weight:700;margin-bottom:14px;color:#e6b83a;display:flex;align-items:center;gap:8px;line-height:1.25;';
        title.textContent = '⚠️ Avviso Stampa';

        const text = document.createElement('div');
        text.style.cssText = 'font-size:0.98rem;line-height:1.45;margin-bottom:22px;color:#e8ede8;';
        text.textContent = message || 'Non ci sono dati da stampare';

        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.textContent = 'OK';
        okBtn.style.cssText = 'display:block;width:100%;background:#5c7c54;color:#ffffff;border:none;border-radius:10px;padding:12px 16px;font-size:1rem;font-weight:600;cursor:pointer;text-align:center;';
        okBtn.addEventListener('click', () => overlay.remove());

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });

        card.appendChild(title);
        card.appendChild(text);
        card.appendChild(okBtn);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        okBtn.focus();
    }

    function readTesserinoHeaderLines() {
        try {
            const raw = localStorage.getItem('tesserino_data');
            const t = raw ? JSON.parse(raw) : {};
            const lines = [];
            if (t.nome) lines.push('Titolare: ' + String(t.nome).trim());
            if (t.regione) lines.push('Regione: ' + String(t.regione).trim());
            if (t.provincia) lines.push('Provincia: ' + String(t.provincia).trim());
            return lines;
        } catch {
            return [];
        }
    }

    function escapeHtmlPdf(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function isHarvestModuleActive(activeView, bodyContent) {
        const mod = (activeView && activeView.dataset && activeView.dataset.activeModule) || '';
        if (/registro|raccolt|ritrovament|harvest/i.test(mod)) return true;
        const h = activeView ? activeView.querySelector('h1, h2, h3') : null;
        if (h && /registro giornaliero|ritrovamenti/i.test(h.textContent || '')) return true;
        const txt = bodyContent ? (bodyContent.textContent || '') : '';
        return /riepilogo raccolta/i.test(txt) || /nessun ritrovamento trovato/i.test(txt);
    }

    function isVetModuleActive(activeView, bodyContent) {
        const mod = (activeView && activeView.dataset && activeView.dataset.activeModule) || '';
        if (/vet|cane|cani|libretto/i.test(mod)) return true;
        const h = activeView ? activeView.querySelector('h1, h2, h3') : null;
        if (h && /libretto sanitario|cani|veterinari/i.test(h.textContent || '')) return true;
        const txt = bodyContent ? (bodyContent.textContent || '') : '';
        return /visualizza libretto per cane/i.test(txt) || /diario calore/i.test(txt) || /storico calori/i.test(txt) || /libretto sanitario cane/i.test(txt);
    }

    function formatDateIt(val) {
        const d = String(val || '').trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(d)) {
            const p = d.slice(0, 10).split('-');
            return p[2] + '/' + p[1] + '/' + p[0];
        }
        return d;
    }

    function buildSpotsLookupMap() {
        const map = {};
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i) || '';
                const raw = localStorage.getItem(k);
                if (!raw || (raw.charAt(0) !== '[' && raw.charAt(0) !== '{')) continue;
                let parsed;
                try { parsed = JSON.parse(raw); } catch { continue; }
                const arr = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === 'object' ? Object.values(parsed).find(Array.isArray) : null);
                if (!Array.isArray(arr)) continue;
                arr.forEach((item) => {
                    if (!item || typeof item !== 'object') return;
                    const id = item.id || item.spotId || item.puntoId || item._id;
                    const label = item.nome || item.name || item.titolo || item.luogo || item.localita || item.zona || item.comune;
                    if (id !== undefined && id !== null && label) {
                        map[String(id)] = String(label).trim();
                    }
                });
            }
        } catch {
            // ignore
        }
        return map;
    }

    function extractPlaceName(rec, spotsMap) {
        if (!rec || typeof rec !== 'object') return '';
        const placeFields = [
            'luogo', 'localita', 'località', 'zona', 'comune', 'tartufaia',
            'punto', 'nomePunto', 'spot', 'spotName', 'posizione', 'place',
            'location', 'area', 'nomeLuogo', 'bosco', 'contrada', 'sito', 'titolo'
        ];
        for (const f of placeFields) {
            if (rec[f] && typeof rec[f] === 'string' && rec[f].trim()) {
                return rec[f].trim();
            }
            if (rec[f] && typeof rec[f] === 'object' && rec[f].nome) {
                return String(rec[f].nome).trim();
            }
        }
        const idFields = ['spotId', 'puntoId', 'luogoId', 'tartufaiaId', 'locationId', 'placeId'];
        for (const idf of idFields) {
            if (rec[idf] !== undefined && rec[idf] !== null && spotsMap && spotsMap[String(rec[idf])]) {
                return spotsMap[String(rec[idf])];
            }
        }
        for (const k of Object.keys(rec)) {
            if (/luogo|localit|zona|comune|tartufaia|punto|spot|place|location|area|bosco/i.test(k)) {
                const v = rec[k];
                if (typeof v === 'string' && v.trim()) return v.trim();
            }
        }
        return '';
    }

    function extractArraysFromParsed(parsed) {
        const arrays = [];
        if (Array.isArray(parsed)) {
            arrays.push(parsed);
        } else if (parsed && typeof parsed === 'object') {
            Object.values(parsed).forEach((v) => {
                if (Array.isArray(v)) arrays.push(v);
                else if (v && typeof v === 'object') {
                    Object.values(v).forEach((sub) => {
                        if (Array.isArray(sub)) arrays.push(sub);
                    });
                }
            });
        }
        return arrays;
    }

    function readStoredHarvestItems() {
        const items = [];
        const spotsMap = buildSpotsLookupMap();
        try {
            const allKeys = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i) || '';
                if (k) allKeys.push(k);
            }
            allKeys.sort((a, b) => {
                const aMatch = /raccolt|ritrovament|harvest|diario|find|truffle|storico|log/i.test(a) ? 0 : 1;
                const bMatch = /raccolt|ritrovament|harvest|diario|find|truffle|storico|log/i.test(b) ? 0 : 1;
                return aMatch - bMatch;
            });

            for (const key of allKeys) {
                if (/tesserino|dog|can[ei]|vet|spese|ricevut|bilancio/i.test(key)) continue;
                const raw = localStorage.getItem(key);
                if (!raw || (raw.charAt(0) !== '[' && raw.charAt(0) !== '{')) continue;
                let parsed;
                try { parsed = JSON.parse(raw); } catch { continue; }

                const candidateArrays = extractArraysFromParsed(parsed);
                for (const arr of candidateArrays) {
                    if (!Array.isArray(arr) || arr.length === 0) continue;

                    const validRecs = arr.filter((rec) => {
                        if (!rec || typeof rec !== 'object') return false;
                        const hasSpecie = Boolean(rec.specie || rec.tartufo || rec.species || rec.tipo || rec.varieta || rec.truffleType);
                        const hasQty = rec.quantita !== undefined || rec.peso !== undefined || rec.grammi !== undefined || rec.grams !== undefined || rec.qty !== undefined || rec.weight !== undefined;
                        return hasSpecie && hasQty;
                    });

                    if (validRecs.length === 0) continue;

                    validRecs.forEach((rec) => {
                        const d = formatDateIt(rec.data || rec.date || rec.giorno || rec.dataRitrovamento || rec.createdAt || rec.timestamp || '');
                        const l = extractPlaceName(rec, spotsMap);
                        const s = String(rec.specie || rec.tartufo || rec.species || rec.tipo || rec.varieta || rec.truffleType || '').trim();
                        const qRaw = rec.quantita !== undefined ? rec.quantita : (rec.peso !== undefined ? rec.peso : (rec.grammi !== undefined ? rec.grammi : (rec.grams !== undefined ? rec.grams : (rec.weight !== undefined ? rec.weight : rec.qty))));
                        const q = (qRaw !== undefined && qRaw !== null && String(qRaw).trim() !== '')
                            ? (/g|kg/i.test(String(qRaw)) ? String(qRaw).trim() : String(qRaw).trim() + ' g')
                            : '';
                        const note = String(rec.note || rec.descrizione || rec.notes || '').trim();

                        const cols = [];
                        if (d) cols.push('<strong>Data:</strong> ' + escapeHtmlPdf(d));
                        cols.push('<strong>Luogo:</strong> ' + escapeHtmlPdf(l || 'Non specificato'));
                        if (s) cols.push('<strong>Specie:</strong> ' + escapeHtmlPdf(s));
                        if (q) cols.push('<strong>Quantità:</strong> ' + escapeHtmlPdf(q));
                        if (note) cols.push('<strong>Note:</strong> ' + escapeHtmlPdf(note));

                        items.push(cols.join(' &nbsp;|&nbsp; '));
                    });

                    if (items.length > 0) return items;
                }
            }
        } catch {
            // ignore storage errors
        }
        return items;
    }

    function readStoredDogsProfiles() {
        const dogs = [];
        const seenNames = new Set();
        try {
            const candidateKeys = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i) || '';
                if (/dog|can[ei]|pet|vet|anagraf/i.test(k)) candidateKeys.push(k);
            }
            for (const key of candidateKeys) {
                const raw = localStorage.getItem(key);
                if (!raw || raw.charAt(0) !== '[') continue;
                const arr = JSON.parse(raw);
                if (!Array.isArray(arr) || arr.length === 0) continue;

                arr.forEach((rec) => {
                    if (!rec || typeof rec !== 'object') return;
                    const nome = String(rec.nome || rec.name || rec.nomeCane || rec.cane || '').trim();
                    const razza = String(rec.razza || rec.breed || '').trim();
                    const sesso = String(rec.sesso || rec.sex || rec.genere || '').trim();
                    const nascita = formatDateIt(rec.nascita || rec.dataNascita || rec.birthDate || rec.eta || '');
                    const chip = String(rec.microchip || rec.chip || rec.codiceChip || rec.anagrafe || rec.tatuaggio || '').trim();
                    const peso = String(rec.peso || rec.weight || '').trim();

                    const looksLikeDogProfile = Boolean(nome && (razza || sesso || nascita || chip || /dog|can[ei]/i.test(key)));
                    if (!looksLikeDogProfile) return;

                    const normName = nome.toLowerCase();
                    if (seenNames.has(normName)) return;
                    seenNames.add(normName);

                    const cols = ['<strong>Nome Cane:</strong> ' + escapeHtmlPdf(nome)];
                    if (razza) cols.push('<strong>Razza:</strong> ' + escapeHtmlPdf(razza));
                    if (sesso) cols.push('<strong>Sesso:</strong> ' + escapeHtmlPdf(sesso));
                    if (nascita) cols.push('<strong>Nascita/Età:</strong> ' + escapeHtmlPdf(nascita));
                    if (chip) cols.push('<strong>Microchip:</strong> ' + escapeHtmlPdf(chip));
                    if (peso) cols.push('<strong>Peso:</strong> ' + escapeHtmlPdf(/kg|g/i.test(peso) ? peso : peso + ' kg'));

                    dogs.push(cols.join(' &nbsp;|&nbsp; '));
                });
            }
        } catch {
            // ignore storage errors
        }
        return dogs;
    }

    function isEmptyPlaceholderCardText(text) {
        const t = String(text || '').replace(/\s+/g, ' ').trim();
        if (!t) return true;
        return /^(nessun ritrovamento trovato|nessuna ricevuta|nessuna spesa|nessun dato|nessun elemento|nessun cane|nessun trattamento|nessuna visita|nessun calore|nessun evento|nessun record)[.!\s]*$/i.test(t);
    }

    function stripFormAndFilterControls(container) {
        // Rimuovi i form completi, ma NON distruggere eventuali .module-card che contengono sia un filtro sia la lista record!
        container.querySelectorAll('form').forEach((f) => f.remove());

        // Rimuovi i singoli contenitori di campi input/select/textarea (es. .form-group, .input-group, .filter-bar)
        container.querySelectorAll('input, select, textarea').forEach((ctrl) => {
            const wrapper = ctrl.closest('.form-group, .field-group, .input-row, .filter-row, .filter-box');
            if (wrapper && !wrapper.classList.contains('module-card') && !wrapper.querySelector('.module-card')) {
                wrapper.remove();
            } else {
                ctrl.remove();
            }
        });

        container.querySelectorAll('button, .btn-row, label').forEach((el) => el.remove());

        // Rimuovi titoli di form/filtro rimasti isolati senza contenuto sotto
        container.querySelectorAll('h3, h4, strong, p, div, span').forEach((el) => {
            if (el.children.length === 0) {
                const txt = (el.textContent || '').trim();
                if (/^(nuovo ritrovamento|registra ritrovamento|aggiungi ritrovamento|filtra ritrovamenti|filtro per)/i.test(txt)) {
                    el.remove();
                }
            }
        });
    }

    function cleanVetDocumentLayout(container) {
        container.querySelectorAll('h1, h2, h3').forEach((h) => {
            const txt = (h.textContent || '').trim();
            if (/^libretto sanitario/i.test(txt)) {
                h.textContent = 'Libretto Sanitario';
            }
        });

        container.querySelectorAll('p, div, span, small, em, strong').forEach((el) => {
            if (el.children.length === 0) {
                const txt = (el.textContent || '').trim();
                if (/^stampa filtrata per/i.test(txt) || /^filtro per nome cane/i.test(txt) || /^visualizza libretto per cane/i.test(txt)) {
                    el.remove();
                } else if (/^anagrafica cane selezionato$/i.test(txt)) {
                    el.textContent = 'Dati Anagrafici Cane';
                }
            }
        });

        container.querySelectorAll('h3, h4, strong, div, p').forEach((el) => {
            if (el.children.length === 0) {
                const txt = (el.textContent || '').trim();
                if (/^(trattamenti\s*\/\s*visite|diario calore)$/i.test(txt)) {
                    const next = el.nextElementSibling;
                    if (!next || /^h[1-6]$/i.test(next.tagName) || /^(trattamenti\s*\/\s*visite|diario calore)$/i.test((next.textContent || '').trim())) {
                        el.remove();
                    }
                }
            }
        });
    }

    function hasMeaningfulData(clone, isHarvestModule, isVetModule) {
        const fullText = (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (!fullText) return false;

        const cards = Array.from(clone.querySelectorAll('.module-card'));
        const validCards = cards.filter((c) => {
            const t = (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim();
            return t.length > 0 && !isEmptyPlaceholderCardText(t);
        });

        if (isVetModule) {
            if (validCards.length > 0) return true;
            if (readStoredDogsProfiles().length > 0) return true;
            return false;
        }

        if (isHarvestModule) {
            const hasTotalZero = /totale generale:\s*0\s*g/i.test(fullText);
            const detailCards = validCards.filter((c) => !/riepilogo raccolta/i.test(c.innerText || c.textContent || ''));
            if (detailCards.length > 0) return true;
            if (readStoredHarvestItems().length > 0) return true;
            if (hasTotalZero) return false;
            if (/nessun ritrovamento trovato/i.test(fullText)) return false;
        }

        if (cards.length > 0 && validCards.length === 0) {
            return false;
        }

        const strictEmptyPatterns = [
            /^.*nessun ritrovamento trovato.*$/i,
            /^.*nessuna ricevuta.*$/i,
            /^.*nessuna spesa.*$/i,
            /^.*nessun dato da.*$/i,
            /^.*nessun elemento.*$/i,
            /^.*nessun record.*$/i
        ];
        if (validCards.length === 0 && strictEmptyPatterns.some((rx) => rx.test(fullText))) {
            return false;
        }

        return true;
    }

    function buildCleanA4Container() {
        const activeView = document.getElementById('active-module-view');
        const bodyContent = activeView ? activeView.querySelector('.module-body-content') : null;
        if (!bodyContent) return null;

        const activeModule = (activeView.dataset && activeView.dataset.activeModule) || 'documento';
        const isReceiptModule = activeModule === 'storico_ricevute';
        const isHarvestModule = isHarvestModuleActive(activeView, bodyContent);
        const isVetModule = isVetModuleActive(activeView, bodyContent);

        const clone = bodyContent.cloneNode(true);

        // Pulisci form e filtri preservando le card che contengono la lista dei record
        stripFormAndFilterControls(clone);

        // Rimuovi card rimaste completamente vuote o con soli segnaposto
        clone.querySelectorAll('.module-card').forEach((card) => {
            const t = (card.innerText || card.textContent || '').replace(/\s+/g, ' ').trim();
            if (!t.length || isEmptyPlaceholderCardText(t)) {
                card.remove();
            }
        });

        // Rimuovi anche paragrafi/div isolati che contengono solo avvisi vuoti
        clone.querySelectorAll('p, div, span, em, small').forEach((el) => {
            if (el.children.length === 0 && isEmptyPlaceholderCardText(el.textContent || '')) {
                el.remove();
            }
        });

        const printOnlyBlocks = clone.querySelectorAll('.print-only');
        let mainHtml = '';
        if (printOnlyBlocks.length > 0) {
            printOnlyBlocks.forEach((blk) => {
                blk.classList.remove('print-only');
                blk.style.display = 'block';
                if (isVetModule) cleanVetDocumentLayout(blk);
                mainHtml += blk.outerHTML;
            });
        } else {
            if (!hasMeaningfulData(clone, isHarvestModule, isVetModule)) {
                return { emptyError: 'Non ci sono dati da stampare' };
            }

            if (isHarvestModule) {
                const detailCards = Array.from(clone.querySelectorAll('.module-card')).filter((c) => {
                    const t = (c.innerText || c.textContent || '').trim();
                    return t.length > 0 && !/riepilogo raccolta/i.test(t);
                });

                // Se nel DOM non sono visibili le card dei singoli ritrovamenti, ricostruiscile da localStorage con Data, Luogo, Specie e Quantità
                if (detailCards.length === 0) {
                    const storedItems = readStoredHarvestItems();
                    if (storedItems.length > 0) {
                        const listCard = document.createElement('div');
                        listCard.className = 'module-card';
                        listCard.innerHTML = '<h3>Dettaglio Ritrovamenti</h3>' +
                            storedItems.map((row) => '<div class="stp-list-row">' + row + '</div>').join('');
                        clone.insertBefore(listCard, clone.firstChild);
                    }
                }
            }

            if (isVetModule) {
                cleanVetDocumentLayout(clone);
                const dogProfiles = readStoredDogsProfiles();
                if (dogProfiles.length > 0) {
                    const existingText = (clone.innerText || clone.textContent || '').toLowerCase();
                    const missingProfiles = dogProfiles.filter((rowHtml) => {
                        const m = rowHtml.match(/Nome Cane:<\/strong>\s*([^<&]+)/i);
                        const dName = m ? m[1].trim().toLowerCase() : '';
                        return !dName || !existingText.includes(dName) || !/razza:|microchip:|sesso:/i.test(existingText);
                    });
                    if (missingProfiles.length > 0) {
                        const dogsCard = document.createElement('div');
                        dogsCard.className = 'module-card';
                        dogsCard.innerHTML = '<h3>Dati Anagrafici Cani</h3>' +
                            missingProfiles.map((row) => '<div class="stp-list-row">' + row + '</div>').join('');
                        clone.insertBefore(dogsCard, clone.firstChild);
                    }
                }
            }

            mainHtml = clone.innerHTML;
        }

        const probe = document.createElement('div');
        probe.innerHTML = mainHtml;
        if (!hasMeaningfulData(probe, isHarvestModule, isVetModule)) {
            return { emptyError: 'Non ci sono dati da stampare' };
        }

        // Solo la ricevuta rimane senza dati del cavatore; tutte le altre stampe riportano Nome/Cognome, Regione e Provincia
        const tesserinoLines = isReceiptModule ? [] : readTesserinoHeaderLines();
        const tesserinoHtml = tesserinoLines.length > 0
            ? '<div class="stp-tesserino-box">' +
              tesserinoLines.map((l) => '<span>' + escapeHtmlPdf(l) + '</span>').join(' &nbsp;|&nbsp; ') +
              '</div>'
            : '';

        const receiptPageBreakRule = isReceiptModule
            ? '#stp-clean-a4-doc .module-card + .module-card { page-break-before: always !important; break-before: page !important; margin-top: 2mm !important; }'
            : '';

        const wrap = document.createElement('div');
        wrap.id = 'stp-clean-a4-doc';
        wrap.style.cssText = 'background:#ffffff;color:#111827;font-family:Arial,Helvetica,sans-serif;font-size:9.3pt;line-height:1.3;padding:5mm 7mm;width:196mm;box-sizing:border-box;';
        wrap.innerHTML =
            '<style>' +
            '#stp-clean-a4-doc, #stp-clean-a4-doc * { background-color: transparent !important; background-image: none !important; color: #111827 !important; box-shadow: none !important; text-shadow: none !important; box-sizing: border-box !important; }' +
            '#stp-clean-a4-doc .stp-doc-topbar { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #9ca3af; padding-bottom:4px; margin-bottom:5px; font-size:8.5pt; }' +
            '#stp-clean-a4-doc .stp-tesserino-box { background-color:#f3f4f6 !important; border:1px solid #d1d5db; border-radius:4px; padding:4px 7px; margin-bottom:7px; font-size:8.2pt; line-height:1.28; }' +
            '#stp-clean-a4-doc .stp-list-row { padding: 4px 0; border-bottom: 1px dashed #d1d5db; font-size: 9pt; }' +
            '#stp-clean-a4-doc .stp-list-row:last-child { border-bottom: none; }' +
            '#stp-clean-a4-doc h2 { font-size: 12.5pt !important; margin: 0 0 5px 0 !important; padding-bottom: 3px !important; border-bottom: 1.5px solid #1f2937 !important; }' +
            '#stp-clean-a4-doc h3, #stp-clean-a4-doc h4 { font-size: 10pt !important; margin: 4px 0 2px 0 !important; }' +
            '#stp-clean-a4-doc p, #stp-clean-a4-doc li, #stp-clean-a4-doc div { margin-top: 1px; margin-bottom: 2px; }' +
            '#stp-clean-a4-doc table { width: 100% !important; border-collapse: collapse !important; margin: 4px 0 !important; font-size: 8.8pt !important; }' +
            '#stp-clean-a4-doc td, #stp-clean-a4-doc th { padding: 2px 4px !important; vertical-align: top !important; }' +
            '#stp-clean-a4-doc .module-card { background-color: #ffffff !important; border: 1px solid #9ca3af !important; border-left: 3.5px solid #374151 !important; border-radius: 5px !important; padding: 6px 8px !important; margin-bottom: 7px !important; page-break-inside: avoid !important; break-inside: avoid !important; }' +
            receiptPageBreakRule +
            '</style>' +
            '<div class="stp-doc-topbar">' +
            '<strong>SmartTruffle Path — Documento Ufficiale</strong>' +
            '<span>Generato il ' + escapeHtmlPdf(new Date().toLocaleString('it-IT')) + '</span>' +
            '</div>' +
            tesserinoHtml +
            mainHtml;

        const names = {
            bilancio: 'Bilancio_Annuo_' + new Date().getFullYear(),
            storico_ricevute: 'Ricevuta_Vendita_' + new Date().toISOString().slice(0, 10),
            registro_giornaliero: 'Registro_Raccolta_' + new Date().toISOString().slice(0, 10),
            spese: 'Riepilogo_Spese_' + new Date().toISOString().slice(0, 10),
            vet: 'Libretto_Sanitario_' + new Date().toISOString().slice(0, 10)
        };
        const fileName = (names[activeModule] || ('SmartTruffle_' + activeModule + '_' + new Date().toISOString().slice(0, 10))) + '.pdf';

        return { wrap, fileName };
    }

    function toAsciiPdfLine(str) {
        const s = String(str || '').trim();
        let out = '';
        for (let i = 0; i < s.length; i++) {
            const code = s.charCodeAt(i);
            if (code >= 32 && code <= 126) {
                const ch = s.charAt(i);
                if (ch === '\\' || ch === '(' || ch === ')') out += '\\' + ch;
                else out += ch;
            } else if (code >= 160 && code <= 255) {
                out += s.charAt(i);
            } else {
                out += ' ';
            }
        }
        return out.slice(0, 92);
    }

    function createOfflineBinaryPdfBlob(plainText) {
        const lines = String(plainText || 'SmartTruffle Path')
            .split(/\r?\n/)
            .map((l) => toAsciiPdfLine(l))
            .filter((l) => l.trim().length > 0)
            .slice(0, 48);

        let stream = 'BT\n/F1 10 Tf\n42 800 Td\n14 TL\n';
        lines.forEach((line, i) => {
            stream += (i === 0 ? '(' : 'T* (') + line + ') Tj\n';
        });
        stream += 'ET';

        const objs = [
            '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
            '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
            '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
            '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
            '5 0 obj\n<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream\nendobj\n'
        ];

        let pdf = '%PDF-1.4\n';
        const offsets = [0];
        for (const o of objs) {
            offsets.push(pdf.length);
            pdf += o;
        }
        const xrefStart = pdf.length;
        pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
        for (let i = 1; i <= objs.length; i++) {
            pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
        }
        pdf += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF';

        const bytes = new Uint8Array(pdf.length);
        for (let i = 0; i < pdf.length; i++) {
            bytes[i] = pdf.charCodeAt(i) & 0xff;
        }
        return new Blob([bytes], { type: 'application/pdf' });
    }

    function blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const res = String(reader.result || '');
                const idx = res.indexOf(',');
                resolve(idx >= 0 ? res.slice(idx + 1) : res);
            };
            reader.onerror = () => reject(new Error('Errore lettura PDF'));
            reader.readAsDataURL(blob);
        });
    }

    async function generaECondividiPdfA4(triggerBtn) {
        if (pdfGenerationBusy) return;
        const built = buildCleanA4Container();
        if (!built) {
            showEmptyDataAlertCard('Non ci sono dati da stampare');
            return;
        }
        if (built.emptyError) {
            showEmptyDataAlertCard(built.emptyError);
            return;
        }

        pdfGenerationBusy = true;
        const origLabel = triggerBtn ? triggerBtn.textContent : '';
        if (triggerBtn) {
            triggerBtn.disabled = true;
            triggerBtn.textContent = '⏳ Generazione PDF A4...';
        }

        const { wrap, fileName } = built;
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:-9999px;top:0;background:#ffffff;z-index:-1;';
        host.appendChild(wrap);
        document.body.appendChild(host);

        try {
            let pdfBlob = null;
            if (typeof window.html2pdf === 'function') {
                pdfBlob = await window.html2pdf()
                    .from(wrap)
                    .set({
                        margin: [6, 6, 6, 6],
                        filename: fileName,
                        image: { type: 'jpeg', quality: 0.96 },
                        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                        pagebreak: { mode: ['css', 'legacy'] }
                    })
                    .output('blob');
            } else {
                pdfBlob = createOfflineBinaryPdfBlob(wrap.innerText);
            }

            const plugins = (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins : {};
            const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

            if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
                notifyPdfToast('📄 PDF A4 pronto: ' + fileName, 'success');
                await navigator.share({
                    title: fileName,
                    text: 'Documento PDF A4 SmartTruffle Path',
                    files: [pdfFile]
                });
                return;
            }

            if (plugins.Filesystem && typeof plugins.Filesystem.writeFile === 'function') {
                const base64Data = await blobToBase64(pdfBlob);
                const saved = await plugins.Filesystem.writeFile({
                    path: 'SmartTrufflePath/' + fileName,
                    data: base64Data,
                    directory: 'DOCUMENTS',
                    recursive: true
                });
                notifyPdfToast('📄 PDF salvato in Documenti/SmartTrufflePath/' + fileName, 'success');
                if (plugins.Share && typeof plugins.Share.share === 'function' && saved && saved.uri) {
                    await plugins.Share.share({
                        title: fileName,
                        url: saved.uri,
                        dialogTitle: 'Stampa o Condividi PDF A4'
                    });
                }
                return;
            }

            const url = URL.createObjectURL(pdfBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
            notifyPdfToast('📄 PDF A4 scaricato: ' + fileName, 'success');
        } catch (err) {
            const msg = String(err && err.message ? err.message : err || '');
            if (!/cancel|abort|dismiss/i.test(msg)) {
                notifyPdfToast('❌ Errore PDF: ' + (msg || 'riprova'), 'error');
            }
        } finally {
            host.remove();
            setTimeout(() => {
                pdfGenerationBusy = false;
                if (triggerBtn) {
                    triggerBtn.disabled = false;
                    triggerBtn.textContent = origLabel;
                }
            }, 800);
        }
    }

    function agganciaPulsantiStampaPdf() {
        const printButtons = document.querySelectorAll('[data-action="printPage"], [data-action="printVetFilteredBooklet"]');
        printButtons.forEach((btn) => {
            if (btn.dataset.stpPdfHooked === '1') return;
            btn.dataset.stpPdfHooked = '1';
            btn.textContent = '📄 Stampa / Salva PDF A4';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopImmediatePropagation();
                generaECondividiPdfA4(btn);
            }, true);
        });
    }

    function startPdfObserver() {
        if (!document.body) return;
        agganciaPulsantiStampaPdf();
        const observer = new MutationObserver(() => {
            agganciaPulsantiStampaPdf();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startPdfObserver);
    } else {
        startPdfObserver();
    }
})();
