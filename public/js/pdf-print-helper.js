/**
 * SmartTrufflePath - Modulo esterno gestione Stampa & PDF su Android (Capacitor)
 * Percorso di destinazione: public/js/pdf-print-helper.js
 *
 * Risolve:
 * 1. Errore nativo "Can't share while sharing is in progress" su Capacitor Share
 * 2. Doppio tocco accidentale sui pulsanti di stampa / condivisione PDF
 * 3. Impaginazione A4 chiara e leggibile per Bilancio, Ricevute, Registro, Spese e Libretto Cani
 * 4. Salvataggio sicuro in Documenti/SmartTrufflePath/ + fallback PDF 100% offline
 */
(function () {
  'use strict';

  if (window.__SMARTTRUFFLE_PDF_HELPER_INSTALLED__) return;
  window.__SMARTTRUFFLE_PDF_HELPER_INSTALLED__ = true;

  const PRINT_LOCK_MS = 2200;
  const SHARE_TIMEOUT_MS = 25000;

  let isPrintBusy = false;
  let lastPrintAt = 0;
  let shareInProgress = false;
  let shareStartedAt = 0;

  function notifyUser(message, type) {
    const container = document.getElementById('toast-container');
    if (container) {
      const toast = document.createElement('div');
      toast.className = 'app-toast app-toast-' + (type || 'info');
      toast.textContent = message;
      container.appendChild(toast);
      requestAnimationFrame(function () {
        toast.classList.add('app-toast-visible');
      });
      setTimeout(function () {
        toast.classList.remove('app-toast-visible');
        setTimeout(function () {
          toast.remove();
        }, 350);
      }, 3800);
      return;
    }
    console.log('[PDF-Helper]', message);
  }

  function isCapacitorNative() {
    return Boolean(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );
  }

  function getCapacitorPlugins() {
    return (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins : {};
  }

  /**
   * 1. Patch sicura su Capacitor.Plugins.Share.share per prevenire
   *    "Can't share while sharing is in progress"
   */
  function patchCapacitorSharePlugin() {
    const plugins = getCapacitorPlugins();
    const sharePlugin = plugins.Share;
    if (!sharePlugin || typeof sharePlugin.share !== 'function' || sharePlugin.__safePatched) {
      return;
    }

    const originalShare = sharePlugin.share.bind(sharePlugin);

    sharePlugin.share = async function safeShare(options) {
      const now = Date.now();
      if (shareInProgress && (now - shareStartedAt) > SHARE_TIMEOUT_MS) {
        shareInProgress = false;
      }

      if (shareInProgress) {
        notifyUser('⏳ Condivisione già aperta: chiudi la finestra precedente e riprova.', 'info');
        return { activityType: 'busy_skipped' };
      }

      shareInProgress = true;
      shareStartedAt = now;

      try {
        return await originalShare(options);
      } catch (err) {
        const msg = String(err && err.message ? err.message : err || '');
        if (/sharing is in progress/i.test(msg)) {
          notifyUser('⏳ Finestra di condivisione già attiva su Android. Riprova tra un attimo.', 'info');
          return { activityType: 'already_in_progress' };
        }
        if (/cancel|abort|dismiss/i.test(msg)) {
          return { activityType: 'cancelled' };
        }
        throw err;
      } finally {
        setTimeout(function () {
          shareInProgress = false;
        }, 600);
      }
    };

    sharePlugin.__safePatched = true;
  }

  patchCapacitorSharePlugin();
  document.addEventListener('DOMContentLoaded', patchCapacitorSharePlugin);
  setTimeout(patchCapacitorSharePlugin, 800);
  setTimeout(patchCapacitorSharePlugin, 2500);

  /**
   * 2. Protezione anti-doppio clic sui pulsanti di stampa e condivisione PDF
   */
  function lockButtonTemporarily(btn, labelWhileBusy) {
    if (!btn || btn.dataset.pdfBusy === '1') return false;
    btn.dataset.pdfBusy = '1';
    const prevOpacity = btn.style.opacity;
    const prevPointer = btn.style.pointerEvents;
    const prevText = btn.textContent;

    btn.style.opacity = '0.65';
    btn.style.pointerEvents = 'none';
    if (labelWhileBusy) btn.textContent = labelWhileBusy;

    setTimeout(function () {
      delete btn.dataset.pdfBusy;
      btn.style.opacity = prevOpacity;
      btn.style.pointerEvents = prevPointer;
      btn.textContent = prevText;
    }, PRINT_LOCK_MS);

    return true;
  }

  document.addEventListener('click', function (event) {
    const btn = event.target && event.target.closest
      ? event.target.closest('[data-action="printPage"], [data-action="printVetFilteredBooklet"], [data-action="condividiRicevuta"], [data-action="condividiRicevutaEmail"]')
      : null;
    if (!btn) return;

    if (btn.dataset.pdfBusy === '1' || isPrintBusy) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    const action = btn.dataset.action;
    const busyText = (action === 'printPage' || action === 'printVetFilteredBooklet')
      ? '⏳ Preparazione PDF...'
      : '⏳ Preparazione...';
    lockButtonTemporarily(btn, busyText);
  }, true);

  /**
   * 3. Costruzione del contenuto HTML ottimizzato per la stampa A4
   */
  function buildPrintableClone() {
    const activeView = document.getElementById('active-module-view');
    const bodyContent = activeView ? activeView.querySelector('.module-body-content') : null;
    if (!bodyContent) return null;

    const activeModule = (activeView.dataset && activeView.dataset.activeModule) || 'documento';
    const clone = bodyContent.cloneNode(true);

    clone.querySelectorAll('button, input, select, textarea, .btn-row').forEach(function (el) {
      el.remove();
    });

    const printOnlyBlocks = clone.querySelectorAll('.print-only');
    let contentHtml = '';
    if (printOnlyBlocks.length > 0) {
      printOnlyBlocks.forEach(function (blk) {
        blk.classList.remove('print-only');
        blk.style.display = 'block';
        contentHtml += blk.outerHTML;
      });
    } else {
      contentHtml = clone.innerHTML;
    }

    const wrapper = document.createElement('div');
    wrapper.id = 'smarttruffle-pdf-render-root';
    wrapper.style.cssText = [
      'background:#ffffff',
      'color:#111827',
      'font-family:Arial,Helvetica,sans-serif',
      'font-size:12pt',
      'line-height:1.45',
      'padding:14mm',
      'width:190mm',
      'box-sizing:border-box'
    ].join(';');

    const nowStr = new Date().toLocaleString('it-IT');
    wrapper.innerHTML = [
      '<style>',
      '#smarttruffle-pdf-render-root * {',
      '  color: #111827 !important;',
      '  box-shadow: none !important;',
      '  text-shadow: none !important;',
      '}',
      '#smarttruffle-pdf-render-root h2 {',
      '  font-size: 16pt !important;',
      '  margin: 0 0 6pt 0 !important;',
      '  border-bottom: 2px solid #374151 !important;',
      '  padding-bottom: 4pt !important;',
      '}',
      '#smarttruffle-pdf-render-root h3, #smarttruffle-pdf-render-root h4 {',
      '  font-size: 12pt !important;',
      '  margin: 10pt 0 4pt 0 !important;',
      '}',
      '#smarttruffle-pdf-render-root .module-card {',
      '  background: #f9fafb !important;',
      '  border: 1px solid #d1d5db !important;',
      '  border-radius: 6px !important;',
      '  padding: 10pt !important;',
      '  margin-bottom: 10pt !important;',
      '  page-break-inside: avoid !important;',
      '}',
      '#smarttruffle-pdf-render-root table {',
      '  width: 100% !important;',
      '  border-collapse: collapse !important;',
      '}',
      '#smarttruffle-pdf-render-root td, #smarttruffle-pdf-render-root th {',
      '  border: 1px solid #d1d5db !important;',
      '  padding: 5pt !important;',
      '}',
      '</style>',
      '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #9ca3af; padding-bottom:6pt; margin-bottom:12pt; font-size:9pt;">',
      '  <strong>SmartTruffle Path — Documento Riepilogativo</strong>',
      '  <span>Generato il ' + nowStr + '</span>',
      '</div>',
      contentHtml
    ].join('\n');

    const todayIso = new Date().toISOString().slice(0, 10);
    const fileMap = {
      bilancio: 'Bilancio_Annuo_' + new Date().getFullYear(),
      storico_ricevute: 'Ricevuta_Vendita_' + todayIso,
      registro_giornaliero: 'Registro_Raccolta_' + todayIso,
      spese: 'Riepilogo_Spese_' + todayIso,
      vet: 'Libretto_Sanitario_Cane_' + todayIso
    };
    const baseName = fileMap[activeModule] || ('SmartTruffle_' + activeModule + '_' + todayIso);

    return { wrapper: wrapper, fileName: baseName + '.pdf' };
  }

  /**
   * 4. Generatore PDF minimale 100% offline (fallback se html2pdf CDN non è in cache)
   */
  function buildFallbackTextPdfBase64(plainText) {
    const cleanLines = String(plainText || 'Documento SmartTruffle Path')
      .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ')
      .split(/\r?\n/)
      .map(function (l) { return l.trim(); })
      .filter(Boolean)
      .slice(0, 48);

    const escapedLines = cleanLines.map(function (line) {
      return line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    });

    let stream = 'BT\n/F1 10 Tf\n40 800 Td\n14 TL\n';
    escapedLines.forEach(function (line, idx) {
      stream += (idx === 0 ? '(' : 'T* (') + line.slice(0, 92) + ') Tj\n';
    });
    stream += 'ET';

    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
      '5 0 obj\n<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream\nendobj\n'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += objects[i];
    }
    const xrefPos = pdf.length;

    pdf += 'xref\n0 ' + (objects.length + 1) + '\n';
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';

    return btoa(unescape(encodeURIComponent(pdf)));
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onloadend = function () {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx !== -1 ? res.slice(idx + 1) : res);
      };
      reader.onerror = function () {
        reject(new Error('Conversione PDF fallita'));
      };
      reader.readAsDataURL(blob);
    });
  }

  async function generatePdfAndShareOnCapacitor() {
    const built = buildPrintableClone();
    if (!built) {
      notifyUser('Nessun contenuto da stampare disponibile.', 'error');
      return;
    }

    const wrapper = built.wrapper;
    const fileName = built.fileName;
    const plugins = getCapacitorPlugins();
    const Filesystem = plugins.Filesystem;
    const Share = plugins.Share;

    const host = document.createElement('div');
    host.style.cssText = 'position:fixed; left:-9999px; top:0; z-index:-1; background:#fff;';
    host.appendChild(wrapper);
    document.body.appendChild(host);

    let base64Pdf = '';
    try {
      if (typeof window.html2pdf === 'function') {
        const opt = {
          margin: [8, 8, 8, 8],
          filename: fileName,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        const pdfBlob = await window.html2pdf().from(wrapper).set(opt).output('blob');
        base64Pdf = await blobToBase64(pdfBlob);
      } else {
        base64Pdf = buildFallbackTextPdfBase64(wrapper.innerText);
      }
    } finally {
      host.remove();
    }

    if (Filesystem && typeof Filesystem.writeFile === 'function') {
      const saved = await Filesystem.writeFile({
        path: 'SmartTrufflePath/' + fileName,
        data: base64Pdf,
        directory: 'DOCUMENTS',
        recursive: true
      });

      notifyUser('📄 PDF salvato in Documenti/SmartTrufflePath/' + fileName, 'success');

      if (Share && typeof Share.share === 'function' && saved && saved.uri) {
        patchCapacitorSharePlugin();
        await Share.share({
          title: fileName,
          text: 'Documento PDF generato da SmartTruffle Path',
          url: saved.uri,
          dialogTitle: 'Stampa o Condividi PDF'
        });
      }
      return;
    }

    const byteChars = atob(base64Pdf);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNumbers[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(blobUrl);
    }, 10000);
    notifyUser('📄 PDF scaricato: ' + fileName, 'success');
  }

  /**
   * 5. Intercettazione di window.print() per gestione sicura su Android e Browser
   */
  const nativeWindowPrint = typeof window.print === 'function' ? window.print.bind(window) : null;

  window.print = function safePrintOverride() {
    const now = Date.now();
    if (isPrintBusy || (now - lastPrintAt) < PRINT_LOCK_MS) {
      notifyUser('⏳ Generazione PDF già in corso, attendi...', 'info');
      return;
    }

    lastPrintAt = now;
    isPrintBusy = true;

    const releaseLock = function () {
      setTimeout(function () {
        isPrintBusy = false;
      }, 800);
    };

    if (isCapacitorNative() || getCapacitorPlugins().Filesystem) {
      generatePdfAndShareOnCapacitor()
        .catch(function (err) {
          console.error('[PDF-Helper] Errore generazione PDF:', err);
          notifyUser('❌ Errore preparazione PDF: ' + (err && err.message ? err.message : 'riprova'), 'error');
        })
        .finally(releaseLock);
      return;
    }

    try {
      if (nativeWindowPrint) nativeWindowPrint();
    } finally {
      releaseLock();
    }
  };
})();
