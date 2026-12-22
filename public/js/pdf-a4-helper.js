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

    function buildCleanA4Container() {
        const activeView = document.getElementById('active-module-view');
        const bodyContent = activeView ? activeView.querySelector('.module-body-content') : null;
        if (!bodyContent) return null;

        const activeModule = (activeView.dataset && activeView.dataset.activeModule) || 'documento';
        const clone = bodyContent.cloneNode(true);

        // Rimuove elementi interattivi non stampabili
        clone.querySelectorAll('button, input, select, textarea, .btn-row').forEach((el) => el.remove());

        // Rimuove stili inline rigidi di pagina/altezza/overflow che causano salti pagina vuoti in html2pdf
        clone.querySelectorAll('*').forEach((el) => {
            if (el.style) {
                el.style.pageBreakBefore = '';
                el.style.breakBefore = '';
                el.style.pageBreakAfter = '';
                el.style.breakAfter = '';
                el.style.minHeight = '';
                el.style.height = '';
                el.style.maxHeight = '';
                el.style.overflow = 'visible';
            }
        });

        const printOnlyBlocks = clone.querySelectorAll('.print-only');
        let mainHtml = '';
        if (printOnlyBlocks.length > 0) {
            printOnlyBlocks.forEach((blk) => {
                blk.classList.remove('print-only');
                blk.style.display = 'block';
                mainHtml += blk.outerHTML;
            });
        } else {
            mainHtml = clone.innerHTML;
        }

        const tesserinoLines = readTesserinoHeaderLines();
        const tesserinoHtml = tesserinoLines.length > 0
            ? '<div style="background:#f3f4f6;border:1px solid #d1d5db;border-radius:5px;padding:6px 9px;margin-bottom:8px;font-size:8.8pt;line-height:1.32;color:#111827;">' +
              tesserinoLines.map((l) => '<div>' + escapeHtmlPdf(l) + '</div>').join('') +
              '</div>'
            : '';

        const wrap = document.createElement('div');
        wrap.id = 'stp-clean-a4-doc';
        // Larghezza esatta area stampabile A4 (210mm - 2*8mm margini = 194mm -> 192mm sicuri)
        wrap.style.cssText = 'background:#ffffff;color:#111827;font-family:Arial,Helvetica,sans-serif;font-size:9.2pt;line-height:1.34;padding:4mm 6mm;width:190mm;max-width:190mm;box-sizing:border-box;overflow-wrap:break-word;word-wrap:break-word;';
        wrap.innerHTML =
            '<style>' +
            '#stp-clean-a4-doc, #stp-clean-a4-doc * { background-color: transparent !important; background-image: none !important; color: #111827 !important; box-shadow: none !important; text-shadow: none !important; box-sizing: border-box !important; max-width: 100% !important; }' +
            '#stp-clean-a4-doc h2 { font-size: 12.5pt !important; margin: 0 0 6px 0 !important; padding-bottom: 4px !important; border-bottom: 1.5px solid #1f2937 !important; page-break-after: avoid !important; break-after: avoid !important; }' +
            '#stp-clean-a4-doc h3, #stp-clean-a4-doc h4 { font-size: 10.2pt !important; margin: 6px 0 3px 0 !important; page-break-after: avoid !important; break-after: avoid !important; }' +
            '#stp-clean-a4-doc p, #stp-clean-a4-doc li { font-size: 9pt !important; line-height: 1.32 !important; margin: 2px 0 !important; }' +
            '#stp-clean-a4-doc ul, #stp-clean-a4-doc ol { margin: 3px 0 6px 0 !important; padding-left: 16px !important; }' +
            '#stp-clean-a4-doc table { width: 100% !important; border-collapse: collapse !important; font-size: 8.5pt !important; margin: 4px 0 6px 0 !important; table-layout: fixed !important; }' +
            '#stp-clean-a4-doc th, #stp-clean-a4-doc td { padding: 3px 5px !important; border-bottom: 1px solid #e5e7eb !important; text-align: left !important; vertical-align: top !important; word-break: break-word !important; }' +
            '#stp-clean-a4-doc tr { page-break-inside: avoid !important; break-inside: avoid !important; }' +
            // Non bloccare intere card giganti con break-inside:avoid (causava pagina 1 vuota + troncatura riga finali!)
            '#stp-clean-a4-doc .module-card { background-color: #ffffff !important; border: 1px solid #9ca3af !important; border-left: 3.5px solid #374151 !important; border-radius: 5px !important; padding: 7px 9px !important; margin-bottom: 7px !important; page-break-inside: auto !important; break-inside: auto !important; }' +
            // Se c'è una pagina di cortesia (es. Ritenuta d'Acconto F24), inizia pulita sulla pagina 2 senza sbrodolare di 1 riga sulla pagina 3
            '#stp-clean-a4-doc .courtesy-page, #stp-clean-a4-doc [data-courtesy-page="1"] { page-break-before: always !important; break-before: page !important; margin-top: 0 !important; padding-top: 6px !important; }' +
            '#stp-clean-a4-doc svg { width: 16px !important; height: 16px !important; vertical-align: middle !important; }' +
            '</style>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #9ca3af;padding-bottom:4px;margin-bottom:7px;font-size:8.2pt;">' +
            '<strong>SmartTruffle Path — Documento Ufficiale</strong>' +
            '<span>Generato il ' + escapeHtmlPdf(new Date().toLocaleString('it-IT')) + '</span>' +
            '</div>' +
            tesserinoHtml +
            mainHtml;

        // Rileva automaticamente eventuale blocco "Pagina di Cortesia per l'Acquirente" e lo impagina su 1 sola pagina pulita
        Array.from(wrap.querySelectorAll('.module-card, div, section')).forEach((el) => {
            const firstHeading = el.querySelector('h2, h3, h4, strong, b');
            const headingTxt = firstHeading ? (firstHeading.textContent || '') : '';
            if (/pagina\s+di\s+cortesia/i.test(headingTxt) && el.classList.contains('module-card')) {
                el.classList.add('courtesy-page');
            }
        });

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
                if (ch === '\' || ch === '(' || ch === ')') out += '\' + ch;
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
            .split(/?
/)
            .map((l) => toAsciiPdfLine(l))
            .filter((l) => l.trim().length > 0)
            .slice(0, 48);

        let stream = 'BT
/F1 10 Tf
42 800 Td
14 TL
';
        lines.forEach((line, i) => {
            stream += (i === 0 ? '(' : 'T* (') + line + ') Tj
';
        });
        stream += 'ET';

        const objs = [
            '1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
',
            '2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
',
            '3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>
endobj
',
            '4 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
',
            '5 0 obj
<< /Length ' + stream.length + ' >>
stream
' + stream + '
endstream
endobj
'
        ];

        let pdf = '%PDF-1.4
';
        const offsets = [0];
        for (const o of objs) {
            offsets.push(pdf.length);
            pdf += o;
        }
        const xrefStart = pdf.length;
        pdf += 'xref
0 ' + (objs.length + 1) + '
0000000000 65535 f 
';
        for (let i = 1; i <= objs.length; i++) {
            pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n 
';
        }
        pdf += 'trailer
<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>
startxref
' + xrefStart + '
%%EOF';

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
            notifyPdfToast('Nessun contenuto da esportare in PDF.', 'error');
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
        host.style.cssText = 'position:fixed;left:-9999px;top:0;width:190mm;background:#ffffff;z-index:-1;';
        host.appendChild(wrap);
        document.body.appendChild(host);

        try {
            let pdfBlob = null;
            if (typeof window.html2pdf === 'function') {
                const renderWidthPx = Math.ceil(wrap.scrollWidth || 718);
                pdfBlob = await window.html2pdf()
                    .from(wrap)
                    .set({
                        margin: [7, 7, 7, 7],
                        filename: fileName,
                        image: { type: 'jpeg', quality: 0.96 },
                        html2canvas: {
                            scale: 2,
                            useCORS: true,
                            backgroundColor: '#ffffff',
                            width: renderWidthPx,
                            windowWidth: renderWidthPx,
                            scrollX: 0,
                            scrollY: 0
                        },
                        pagebreak: {
                            mode: ['css', 'legacy'],
                            before: '.courtesy-page',
                            avoid: ['tr', 'h2', 'h3', 'h4']
                        },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true }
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
