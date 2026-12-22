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

    function showEmptyDataAlertDialog(message) {
        const existing = document.getElementById('stp-pdf-empty-dialog');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'stp-pdf-empty-dialog';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.68);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#18221b;color:#f3f4f6;border:1px solid #374151;border-radius:12px;max-width:340px;width:100%;padding:20px;box-shadow:0 12px 30px rgba(0,0,0,0.45);text-align:center;font-family:inherit;';

        const title = document.createElement('div');
        title.style.cssText = 'font-size:1.05rem;font-weight:700;margin-bottom:8px;color:#fbbf24;';
        title.textContent = 'Avviso Stampa';

        const text = document.createElement('div');
        text.style.cssText = 'font-size:0.95rem;line-height:1.4;margin-bottom:18px;color:#e5e7eb;';
        text.textContent = message || 'Non ci sono dati da stampare';

        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.textContent = 'OK';
        okBtn.style.cssText = 'background:#2563eb;color:#ffffff;border:none;border-radius:8px;padding:9px 28px;font-size:0.95rem;font-weight:600;cursor:pointer;min-width:96px;';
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
            if (t.cf) lines.push('Codice Fiscale: ' + String(t.cf).trim().toUpperCase());
            if (t.numero) lines.push('N. Tesserino: ' + String(t.numero).trim());
            if (t.regione) lines.push('Regione: ' + String(t.regione).trim());
            if (t.indirizzo) lines.push('Indirizzo: ' + String(t.indirizzo).trim());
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

    function readHarvestRecordsFromStorageOrDom(bodyContent) {
        const candidateKeys = [
            'registro_raccolta',
            'registro_ritrovamenti',
            'harvest_records',
            'ritrovamenti',
            'raccolte',
            'stp_harvests',
            'stp_ritrovamenti'
        ];
        for (const key of candidateKeys) {
            try {
                const raw = localStorage.getItem(key);
                if (!raw) continue;
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed;
                }
            } catch {
                // ignore malformed storage key
            }
        }

        const domRecords = [];
        const cards = bodyContent ? bodyContent.querySelectorAll('.module-card') : [];
        cards.forEach((card) => {
            if (card.querySelector('input, select, textarea')) return;
            const txt = (card.innerText || '').trim();
            if (!txt || /nessun ritrovamento trovato/i.test(txt) || /riepilogo raccolta/i.test(txt)) return;

            const lines = txt.split(/?
/).map((l) => l.trim()).filter(Boolean);
            const rawLine = lines.join(' — ');
            domRecords.push({ _rawLine: rawLine });
        });
        return domRecords;
    }

    function formatHarvestRecordLine(rec) {
        if (rec && rec._rawLine) {
            return escapeHtmlPdf(rec._rawLine);
        }
        const dateVal = rec.data || rec.date || rec.giorno || rec.timestamp || '';
        let dateStr = String(dateVal || '').trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
            const parts = dateStr.slice(0, 10).split('-');
            dateStr = parts[2] + '/' + parts[1] + '/' + parts[0];
        }

        const placeStr = String(rec.luogo || rec.localita || rec.zona || rec.comune || rec.tartufaia || rec.place || '').trim();
        const speciesStr = String(rec.specie || rec.tartufo || rec.species || rec.tipo || '').trim();
        const qtyRaw = rec.quantita !== undefined ? rec.quantita : (rec.peso !== undefined ? rec.peso : (rec.grammi !== undefined ? rec.grammi : rec.weight));
        let qtyStr = '';
        if (qtyRaw !== undefined && qtyRaw !== null && String(qtyRaw).trim() !== '') {
            const q = String(qtyRaw).trim();
            qtyStr = /g|kg/i.test(q) ? q : (q + ' g');
        }

        const partsOut = [];
        if (dateStr) partsOut.push('<strong>Data:</strong> ' + escapeHtmlPdf(dateStr));
        if (placeStr) partsOut.push('<strong>Luogo:</strong> ' + escapeHtmlPdf(placeStr));
        if (speciesStr) partsOut.push('<strong>Specie:</strong> ' + escapeHtmlPdf(speciesStr));
        if (qtyStr) partsOut.push('<strong>Quantità:</strong> ' + escapeHtmlPdf(qtyStr));

        return partsOut.length > 0 ? partsOut.join(' &nbsp;|&nbsp; ') : '';
    }

    function buildHarvestRegisterHtml(bodyContent) {
        const clone = bodyContent.cloneNode(true);
        const rawText = (clone.innerText || '').trim();

        const hasExplicitEmptyMsg = /nessun ritrovamento trovato/i.test(rawText);
        const detailCards = Array.from(clone.querySelectorAll('.module-card')).filter((card) => {
            if (card.querySelector('input, select, textarea')) return false;
            const t = (card.innerText || '').trim();
            if (!t) return false;
            if (/nessun ritrovamento trovato/i.test(t)) return false;
            if (/riepilogo raccolta/i.test(t)) return false;
            return true;
        });

        let summaryHtml = '';
        clone.querySelectorAll('.module-card').forEach((card) => {
            const t = (card.innerText || '').trim();
            if (/riepilogo raccolta/i.test(t)) {
                card.querySelectorAll('button, input, select, textarea, .btn-row').forEach((el) => el.remove());
                summaryHtml = card.outerHTML;
            }
        });

        let formattedRows = [];
        if (detailCards.length > 0) {
            detailCards.forEach((card) => {
                card.querySelectorAll('button, .btn-row').forEach((el) => el.remove());
                const lines = (card.innerText || '')
                    .split(/?
/)
                    .map((l) => l.trim())
                    .filter(Boolean);
                if (lines.length > 0) {
                    formattedRows.push('<div class="stp-harvest-row">' + lines.map((l) => escapeHtmlPdf(l)).join(' &nbsp;|&nbsp; ') + '</div>');
                }
            });
        } else if (!hasExplicitEmptyMsg) {
            const stored = readHarvestRecordsFromStorageOrDom(bodyContent);
            stored.forEach((rec) => {
                const line = formatHarvestRecordLine(rec);
                if (line) {
                    formattedRows.push('<div class="stp-harvest-row">' + line + '</div>');
                }
            });
        }

        if (formattedRows.length === 0 && !summaryHtml) {
            return { empty: true, html: '' };
        }

        const listBlock = formattedRows.length > 0
            ? '<div class="module-card"><h3>Dettaglio Ritrovamenti</h3>' + formattedRows.join('') + '</div>'
            : '';

        return {
            empty: false,
            html: '<h2>Registro Giornaliero Ritrovamenti</h2>' + listBlock + summaryHtml
        };
    }

    function buildCleanA4Container() {
        const activeView = document.getElementById('active-module-view');
        const bodyContent = activeView ? activeView.querySelector('.module-body-content') : null;
        if (!bodyContent) return null;

        const activeModule = (activeView.dataset && activeView.dataset.activeModule) || 'documento';
        const isReceiptModule = activeModule === 'storico_ricevute';
        const isHarvestModule = activeModule === 'registro_giornaliero';

        let mainHtml = '';
        if (isHarvestModule) {
            const harvestResult = buildHarvestRegisterHtml(bodyContent);
            if (harvestResult.empty) {
                return { emptyError: 'Non ci sono dati da stampare' };
            }
            mainHtml = harvestResult.html;
        } else {
            const clone = bodyContent.cloneNode(true);
            clone.querySelectorAll('button, input, select, textarea, .btn-row').forEach((el) => el.remove());

            const printOnlyBlocks = clone.querySelectorAll('.print-only');
            if (printOnlyBlocks.length > 0) {
                printOnlyBlocks.forEach((blk) => {
                    blk.classList.remove('print-only');
                    blk.style.display = 'block';
                    mainHtml += blk.outerHTML;
                });
            } else {
                mainHtml = clone.innerHTML;
            }
        }

        const tesserinoLines = isHarvestModule ? [] : readTesserinoHeaderLines();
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
            '#stp-clean-a4-doc .stp-harvest-row { padding: 4px 0; border-bottom: 1px dashed #d1d5db; font-size: 9pt; }' +
            '#stp-clean-a4-doc .stp-harvest-row:last-child { border-bottom: none; }' +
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
            vet: 'Libretto_Sanitario_Cane_' + new Date().toISOString().slice(0, 10)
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
            showEmptyDataAlertDialog('Non ci sono dati da stampare');
            return;
        }
        if (built.emptyError) {
            showEmptyDataAlertDialog(built.emptyError);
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
