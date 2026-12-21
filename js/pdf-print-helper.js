/**
 * SmartTrufflePath - Generatore PDF Vettoriale A4 Reale (v5)
 * Destinazione: public/js/pdf-print-helper.js
 *
 * Risolve definitivamente la stampa su Android APK (Capacitor):
 * 1. Inietta un foglio di stile @media print con priorità massima così ANCHE se Android
 *    chiama window.print() nativo, il PrintManager stampa un vero documento bianco pulito
 *    (zero sfondo scuro, zero barre di navigazione, zero pulsanti).
 * 2. Intercetta in capture (pointerdown/touchstart/click) i tasti Stampa e genera un vero
 *    file .pdf A4 multipagina vettoriale (sfondo bianco, intestazione Tesserino, tabelle).
 * 3. Funziona 100% OFFLINE (motore grafico PDF integrato) e salva/apre il file PDF reale.
 */
(function () {
  'use strict';

  if (window.__SMARTTRUFFLE_PDF_HELPER_V5__) return;
  window.__SMARTTRUFFLE_PDF_HELPER_V5__ = true;

  const PRINT_LOCK_MS = 2000;
  const SHARE_TIMEOUT_MS = 25000;

  let isPdfBusy = false;
  let shareInProgress = false;
  let shareStartedAt = 0;

  /**
   * 0. Iniezione immediata di CSS @media print ad altissima specificità
   *    Garantisce che QUALSIASI chiamata a window.print() (anche da Capacitor Bridge nativo)
   *    produca una pagina A4 bianca e leggibile invece della schermata scura dell'app.
   */
  function injectOverridePrintStyles() {
    if (document.getElementById('smarttruffle-force-clean-print-css')) return;
    const style = document.createElement('style');
    style.id = 'smarttruffle-force-clean-print-css';
    style.textContent = `
      @media print {
        @page {
          size: A4 portrait;
          margin: 12mm;
        }
        html, body, body.no-scroll-body, #app-container, #active-module-view, .module-body-content {
          background: #ffffff !important;
          background-image: none !important;
          color: #111827 !important;
          height: auto !important;
          min-height: 0 !important;
          overflow: visible !important;
          position: static !important;
          box-shadow: none !important;
        }
        body::before, #app-container, #app-drawer, #drawer-backdrop, #toast-container,
        .module-header-bar, .back-map-btn, .overlay-btn, button, .btn-row,
        select, input, textarea {
          display: none !important;
        }
        #active-module-view {
          display: block !important;
          width: 100% !important;
          padding: 0 !important;
        }
        #active-module-view * {
          background: transparent !important;
          background-color: transparent !important;
          background-image: none !important;
          color: #111827 !important;
          text-shadow: none !important;
          box-shadow: none !important;
        }
        #active-module-view .module-card {
          background: #ffffff !important;
          border: 1px solid #9ca3af !important;
          border-radius: 6px !important;
          padding: 10px 12px !important;
          margin: 0 0 10px 0 !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        #active-module-view h2 {
          font-size: 16pt !important;
          border-bottom: 2px solid #111827 !important;
          padding-bottom: 4px !important;
          margin-bottom: 8px !important;
        }
        #active-module-view h3, #active-module-view h4 {
          font-size: 12pt !important;
          margin-bottom: 4px !important;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  injectOverridePrintStyles();
  document.addEventListener('DOMContentLoaded', injectOverridePrintStyles);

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
      }, 4200);
      return;
    }
    console.log('[PDF-A4-v5]', message);
  }

  function readStorageJsonSafe(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function getCapacitorPlugins() {
    return (window.Capacitor && window.Capacitor.Plugins) ? window.Capacitor.Plugins : {};
  }

  /**
   * 1. Protezione anti-blocco su Capacitor.Plugins.Share.share
   */
  function patchCapacitorSharePlugin() {
    const plugins = getCapacitorPlugins();
    const sharePlugin = plugins.Share;
    if (!sharePlugin || typeof sharePlugin.share !== 'function' || sharePlugin.__safePatchedV5) {
      return;
    }

    const originalShare = sharePlugin.share.bind(sharePlugin);
    sharePlugin.share = async function safeShare(options) {
      const now = Date.now();
      if (shareInProgress && (now - shareStartedAt) > SHARE_TIMEOUT_MS) {
        shareInProgress = false;
      }
      if (shareInProgress) {
        notifyUser('⏳ Finestra di condivisione già aperta. Chiudila e riprova.', 'info');
        return { activityType: 'busy_skipped' };
      }

      shareInProgress = true;
      shareStartedAt = now;
      try {
        return await originalShare(options);
      } catch (err) {
        const msg = String(err && err.message ? err.message : err || '');
        if (/sharing is in progress/i.test(msg)) {
          notifyUser('⏳ Condivisione già attiva su Android. Riprova tra un attimo.', 'info');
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
    sharePlugin.__safePatchedV5 = true;
  }

  patchCapacitorSharePlugin();
  document.addEventListener('DOMContentLoaded', patchCapacitorSharePlugin);
  setTimeout(patchCapacitorSharePlugin, 1000);
  setTimeout(patchCapacitorSharePlugin, 3000);

  /**
   * 2. Normalizzazione testo per font PDF standard (WinAnsi / Latin-1)
   */
  function sanitizePdfText(text) {
    return String(text || '')
      .replace(/€/g, 'EUR ')
      .replace(/•/g, '-')
      .replace(/—|–/g, '-')
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[^ -~ -ÿ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getSellerHeaderLines() {
    const tData = readStorageJsonSafe('tesserino_data', {});
    const lines = [];
    if (tData && tData.nome) {
      let row1 = 'Titolare: ' + tData.nome;
      if (tData.cf) row1 += ' | CF: ' + tData.cf;
      lines.push(row1);
    }
    if (tData && (tData.num || tData.regione)) {
      let row2 = '';
      if (tData.num) row2 += 'Tesserino N. ' + tData.num;
      if (tData.regione) row2 += (row2 ? ' - ' : '') + 'Regione: ' + tData.regione;
      lines.push(row2);
    }
    if (tData && tData.indirizzo) {
      lines.push('Indirizzo: ' + tData.indirizzo);
    }
    return lines;
  }

  /**
   * 3. Estrazione dati strutturati per ogni modulo dell'app
   */
  function buildDocumentSections(activeModule, activeView) {
    const todayStr = new Date().toLocaleDateString('it-IT');
    const todayIso = new Date().toISOString().slice(0, 10);
    const annoCorrente = new Date().getFullYear();

    // A. CONTABILITA & BILANCIO ANNUO
    if (activeModule === 'bilancio') {
      const vendite = readStorageJsonSafe('storico_vendite', []);
      const spese = readStorageJsonSafe('spese_list', []);

      let lordoSost = 0;
      let nettoSost = 0;
      let countSost = 0;
      let lordoRit = 0;
      let nettoRit = 0;
      let ritSubite = 0;
      let countRit = 0;

      vendite.forEach(function (item) {
        let d = new Date();
        if (item.data) {
          const s = String(item.data).includes('/') ? String(item.data).split('/').reverse().join('-') : String(item.data);
          const parsed = new Date(s);
          if (!isNaN(parsed.getTime())) d = parsed;
        }
        if (d.getFullYear() === annoCorrente) {
          const lordo = parseFloat(item.importo) || 0;
          if ((item.regime || 'sostitutiva') === 'ritenuta') {
            const rit = item.ritenuta !== undefined ? parseFloat(item.ritenuta) : Number((lordo * 0.78 * 0.23).toFixed(2));
            const net = item.netto !== undefined ? parseFloat(item.netto) : Number((lordo - rit).toFixed(2));
            lordoRit += lordo;
            nettoRit += net;
            ritSubite += rit;
            countRit++;
          } else {
            lordoSost += lordo;
            nettoSost += lordo;
            countSost++;
          }
        }
      });

      let totSpese = 0;
      const spesePerCat = {};
      spese.forEach(function (s) {
        const ds = s.data ? new Date(s.data) : null;
        if (ds && !isNaN(ds.getTime()) && ds.getFullYear() === annoCorrente) {
          const imp = parseFloat(s.importo) || 0;
          totSpese += imp;
          const cat = sanitizePdfText(s.categoria || 'Altro') || 'Altro';
          spesePerCat[cat] = (spesePerCat[cat] || 0) + imp;
        }
      });

      const totNetto = nettoSost + nettoRit;
      const totLordo = lordoSost + lordoRit;
      const utile = totNetto - totSpese;
      const soglia = 7000;
      const diffSoglia = soglia - totLordo;

      const speseRows = Object.keys(spesePerCat).sort().map(function (k) {
        return [k, 'EUR ' + spesePerCat[k].toFixed(2)];
      });
      if (speseRows.length === 0) {
        speseRows.push(['Nessuna spesa registrata nel ' + annoCorrente, 'EUR 0.00']);
      }

      return {
        fileName: 'Bilancio_Annuo_' + annoCorrente + '.pdf',
        title: 'CONTABILITA E BILANCIO ANNUO (' + annoCorrente + ')',
        subtitle: 'Riepilogo fiscale e contabile - Legge 145/2018 & DPR 633/1972',
        blocks: [
          {
            heading: '1. Regime Imposta Sostitutiva (F24 ELIDE)',
            rows: [
              ['Ricevute emesse', String(countSost)],
              ['Importo Lordo', 'EUR ' + lordoSost.toFixed(2)],
              ['Importo Netto', 'EUR ' + nettoSost.toFixed(2)]
            ]
          },
          {
            heading: "2. Regime Ritenuta d'Acconto (23% sul 78%)",
            rows: [
              ['Ricevute emesse', String(countRit)],
              ['Compenso Lordo', 'EUR ' + lordoRit.toFixed(2)],
              ["Ritenute d'acconto subite", '- EUR ' + ritSubite.toFixed(2)],
              ['Netto percepito', 'EUR ' + nettoRit.toFixed(2)]
            ]
          },
          {
            heading: '3. Dettaglio Spese Sostenute (' + annoCorrente + ')',
            rows: speseRows
          },
          {
            heading: '4. Riepilogo Generale & Controllo Soglia Occasionalita',
            rows: [
              ['Totale Netto dei Guadagni', 'EUR ' + totNetto.toFixed(2)],
              ['Totale Spese Sostenute', 'EUR ' + totSpese.toFixed(2)],
              ['Utile Finale (Netto Guadagni - Spese)', 'EUR ' + utile.toFixed(2)],
              ['Totale Lordo Annuo vs Soglia EUR 7.000,00', 'EUR ' + totLordo.toFixed(2) + ' / EUR 7.000,00'],
              ['Stato Soglia Occasionalita', diffSoglia >= 0 ? ('Disponibile: EUR ' + diffSoglia.toFixed(2)) : ('SUPERATO di EUR ' + Math.abs(diffSoglia).toFixed(2))]
            ]
          }
        ],
        footerNote: 'Documento generato da SmartTruffle Path il ' + todayStr + '.'
      };
    }

    // B. RICEVUTA DI VENDITA OCCASIONALE
    const receiptContainer = activeView ? activeView.querySelector('[id^="ricevuta-"]') : null;
    if (receiptContainer) {
      const idx = parseInt(receiptContainer.id.replace('ricevuta-', ''), 10);
      const storico = readStorageJsonSafe('storico_vendite', []);
      const v = storico[idx];
      if (v) {
        const isRitenuta = v.regime === 'ritenuta';
        const lordo = parseFloat(v.importo) || 0;
        const rit = v.ritenuta !== undefined ? parseFloat(v.ritenuta) : Number((lordo * 0.78 * 0.23).toFixed(2));
        const net = v.netto !== undefined ? parseFloat(v.netto) : Number((lordo - rit).toFixed(2));
        const luogo = v.luogoRaccolta || v.comune || 'Non specificato';

        const fiscoRows = isRitenuta
          ? [
              ['Regime Fiscale', "Ritenuta d'Acconto 23% (esonerata da imposta sostitutiva)"],
              ['Compenso Lordo', 'EUR ' + lordo.toFixed(2)],
              ["Ritenuta d'Acconto (23%)", 'EUR ' + rit.toFixed(2)],
              ['Netto Corrisposto al Raccoglitore', 'EUR ' + net.toFixed(2)]
            ]
          : [
              ['Regime Fiscale', 'Imposta Sostitutiva (Legge 145/2018)'],
              ['Versamento F24 ELIDE (100 EUR)', 'Protocollo N. ' + (v.f24 || 'N.D.')],
              ['Totale Ricevuta', 'EUR ' + lordo.toFixed(2)]
            ];

        if (v.metodoPagamento === 'bonifico') {
          fiscoRows.push(['Modalita di Pagamento', 'Bonifico Bancario']);
          if (v.intestatarioVenditore) fiscoRows.push(['Intestatario', v.intestatarioVenditore]);
          if (v.ibanVenditore) fiscoRows.push(['IBAN', v.ibanVenditore]);
          if (v.bancaVenditore) fiscoRows.push(['Banca', v.bancaVenditore]);
          if (v.causaleVenditore) fiscoRows.push(['Causale', v.causaleVenditore]);
        } else {
          fiscoRows.push(['Modalita di Pagamento', 'Contanti']);
        }

        const blocks = [
          {
            heading: 'Dichiarazione di Cessione Occasionale e Tracciabilita',
            paragraphs: [
              "Operazione effettuata nell'ambito della raccolta hobbistica/occasionale dei tartufi, esonerata dall'obbligo di emissione di fattura elettronica e di certificazione fiscale ai sensi dell'art. 34, comma 6, del DPR n. 633/1972 e s.m.i., nonche in conformita alla Legge 30 dicembre 2018, n. 145. Si attesta la tracciabilita del prodotto ai sensi degli artt. 18 e 19 del Regolamento (CE) n. 178/2002."
            ]
          },
          {
            heading: 'Dati del Venditore (Cessionario Occasionale)',
            rows: [
              ['Nome e Cognome', v.venditoreNome || 'N.D.'],
              ['Codice Fiscale', v.venditoreCf || 'N.D.'],
              ['Tesserino Raccolta N.', (v.venditoreTesserino || 'N.D.') + ' - Regione: ' + (v.venditoreRegione || 'N.D.')]
            ]
          },
          {
            heading: "Dati dell'Acquirente",
            rows: [
              ['Acquirente', v.acquirente || 'N.D.'],
              ['P.IVA / Codice Fiscale', v.acquirenteCf || 'Non inserito'],
              ['Indirizzo', v.acquirenteIndirizzo || 'Non inserito'],
              ['Email', v.acquirenteEmail || 'Non specificata']
            ]
          },
          {
            heading: 'Dettagli Prodotto, Tracciabilita e Importi',
            rows: [
              ['Data Vendita', v.data || todayStr],
              ['Specie di Tartufo', v.specie || 'N.D.'],
              ['Classificazione Qualita', v.qualita || 'Non specificata'],
              ['Peso', (v.peso || '0') + ' grammi'],
              ['Luogo / Area di Raccolta e Provincia', luogo],
              ['Codice Lotto / Tracciabilita', v.lotto || 'N.D.']
            ].concat(fiscoRows)
          },
          {
            heading: 'Firme per Quietanze e Accettazione',
            rows: [
              ["Firma dell'Acquirente", '________________________________________'],
              ['Firma del Venditore (Cessionario)', '________________________________________']
            ]
          }
        ];

        let secondPage = null;
        if (isRitenuta) {
          const baseImp = (lordo * 0.78).toFixed(2);
          secondPage = {
            title: "PAGINA DI CORTESIA PER L'ACQUIRENTE - ADEMPIMENTI F24",
            subtitle: "Promemoria operativo per il sostituto d'imposta (Ritenuta d'Acconto Art. 25 DPR 600/73)",
            blocks: [
              {
                heading: 'Dati per Compilazione Modello F24',
                rows: [
                  ['Modello / Sezione', 'F24 - Sezione Erario'],
                  ['Codice Tributo', '1040 (Ritenute su redditi di lavoro autonomo occasionale)'],
                  ['Anno di Riferimento', String(annoCorrente)],
                  ['Compenso Lordo Erogato', 'EUR ' + lordo.toFixed(2)],
                  ['Base Imponibile (78%)', 'EUR ' + baseImp],
                  ['Importo a Debito (Ritenuta 23%)', 'EUR ' + rit.toFixed(2)],
                  ['Scadenza Versamento', 'Entro il giorno 16 del mese successivo al pagamento'],
                  ["Contribuente (Sostituto d'imposta)", (v.acquirente || '') + (v.acquirenteCf ? ' - CF/PIVA: ' + v.acquirenteCf : '')]
                ]
              },
              {
                heading: 'Riepilogo Adempimenti Successivi',
                paragraphs: [
                  "1. Autofattura / documento di acquisto da privato: registrare l'acquisto con i dati della ricevuta.",
                  '2. Versamento ritenuta con F24 (codice tributo 1040) entro il 16 del mese successivo.',
                  "3. Certificazione Unica (CU): rilasciare al tartufaio entro il 16 marzo dell'anno successivo.",
                  '4. Modello 770: includere i dati delle ritenute operate nella dichiarazione annuale.'
                ]
              }
            ]
          };
        }

        return {
          fileName: 'Ricevuta_N' + (idx + 1) + '_' + todayIso + '.pdf',
          title: 'RICEVUTA DI VENDITA OCCASIONALE N. ' + (idx + 1),
          subtitle: 'Conforme a Legge 145/2018, Reg. CE 178/02 & DPR 633/1972',
          blocks: blocks,
          secondPage: secondPage,
          footerNote: 'Documento generato da SmartTruffle Path il ' + todayStr + '.'
        };
      }
    }

    // C. REGISTRO GIORNALIERO RITROVAMENTI
    if (activeModule === 'registro_giornaliero') {
      const storicoRaccolta = readStorageJsonSafe('storico_raccolta_giornaliera', []);
      const filtroAnno = (document.getElementById('filtro-anno') || {}).value || 'tutti';
      const filtroSpecie = (document.getElementById('filtro-specie') || {}).value || 'tutte';
      const filtroFase = (document.getElementById('filtro-fase-lunare') || {}).value || 'tutte';

      const filtrati = storicoRaccolta.filter(function (item) {
        const annoItem = item.data ? String(item.data).slice(0, 4) : '';
        const okAnno = filtroAnno === 'tutti' || annoItem === filtroAnno;
        const okSpecie = !filtroSpecie || filtroSpecie === 'tutte' || item.specie === filtroSpecie;
        const faseItem = item.faseLunare ? item.faseLunare.name : null;
        const okFase = !filtroFase || filtroFase === 'tutte' || faseItem === filtroFase;
        return okAnno && okSpecie && okFase;
      });

      const totGrammi = filtrati.reduce(function (acc, it) { return acc + (parseFloat(it.peso) || 0); }, 0);
      const perSpecie = {};
      filtrati.forEach(function (it) {
        const sp = sanitizePdfText(it.specie || 'Altra specie');
        perSpecie[sp] = (perSpecie[sp] || 0) + (parseFloat(it.peso) || 0);
      });

      const riepilogoRows = Object.keys(perSpecie).sort().map(function (sp) {
        return [sp, perSpecie[sp].toFixed(0) + ' g'];
      });
      riepilogoRows.push(['TOTALE COMPLESSIVO RACCOLTO', totGrammi.toFixed(0) + ' g']);

      const dettaglioRows = filtrati.map(function (it) {
        return [
          (it.data || '') + ' - ' + sanitizePdfText(it.specie || '') + (it.luogo ? ' (' + sanitizePdfText(it.luogo) + ')' : ''),
          (parseFloat(it.peso) || 0).toFixed(0) + ' g'
        ];
      });
      if (dettaglioRows.length === 0) {
        dettaglioRows.push(['Nessun ritrovamento per i filtri selezionati', '0 g']);
      }

      return {
        fileName: 'Registro_Raccolta_' + todayIso + '.pdf',
        title: 'REGISTRO GIORNALIERO RITROVAMENTI TARTUFI',
        subtitle: 'Filtro Anno: ' + filtroAnno + ' | Specie: ' + (filtroSpecie || 'tutte'),
        blocks: [
          { heading: 'Riepilogo Quantitativi per Specie', rows: riepilogoRows },
          { heading: 'Elenco Cronologico Ritrovamenti (' + filtrati.length + ')', rows: dettaglioRows }
        ],
        footerNote: 'Documento generato da SmartTruffle Path il ' + todayStr + '.'
      };
    }

    // D. GESTIONE SPESE TARTUFAIO
    if (activeModule === 'spese') {
      const speseList = readStorageJsonSafe('spese_list', []);
      const filtroAnnoSpese = (document.getElementById('filtro-anno-spese') || {}).value || String(annoCorrente);
      const filtrate = speseList.filter(function (it) {
        return filtroAnnoSpese === 'tutti' || (it.data && String(it.data).slice(0, 4) === filtroAnnoSpese);
      });

      const perCat = {};
      let tot = 0;
      filtrate.forEach(function (it) {
        const imp = parseFloat(it.importo) || 0;
        tot += imp;
        const cat = sanitizePdfText(it.categoria || 'Altro');
        perCat[cat] = (perCat[cat] || 0) + imp;
      });

      const catRows = Object.keys(perCat).sort().map(function (cat) {
        return [cat, 'EUR ' + perCat[cat].toFixed(2)];
      });
      catRows.push(['TOTALE SPESE', 'EUR ' + tot.toFixed(2)]);

      const detailRows = filtrate.map(function (it) {
        return [
          (it.data || '') + ' - ' + sanitizePdfText(it.categoria || '') + (it.note ? ' (' + sanitizePdfText(it.note) + ')' : ''),
          'EUR ' + (parseFloat(it.importo) || 0).toFixed(2)
        ];
      });
      if (detailRows.length === 0) {
        detailRows.push(['Nessuna spesa registrata', 'EUR 0.00']);
      }

      return {
        fileName: 'Riepilogo_Spese_' + todayIso + '.pdf',
        title: 'RIEPILOGO SPESE TARTUFAIO',
        subtitle: 'Periodo di riferimento: ' + (filtroAnnoSpese === 'tutti' ? 'Tutti gli anni' : 'Anno ' + filtroAnnoSpese),
        blocks: [
          { heading: 'Totali per Categoria', rows: catRows },
          { heading: 'Dettaglio Voci di Spesa (' + filtrate.length + ')', rows: detailRows }
        ],
        footerNote: 'Documento generato da SmartTruffle Path il ' + todayStr + '.'
      };
    }

    // E. LIBRETTO SANITARIO CANE
    if (activeModule === 'vet') {
      const caneNome = ((document.getElementById('vet-filter-cane') || {}).value || '').trim();
      const dogs = readStorageJsonSafe('dogs_list', []);
      const history = readStorageJsonSafe('vet_history_list', []);
      const heats = readStorageJsonSafe('heat_diary_list', []);

      const dogProfile = dogs.find(function (d) { return d.nome === caneNome; }) || null;
      const filteredHist = caneNome ? history.filter(function (h) { return h.cane === caneNome; }) : history;
      const filteredHeats = caneNome ? heats.filter(function (h) { return h.cane === caneNome; }) : heats;

      const blocks = [];
      if (dogProfile) {
        blocks.push({
          heading: 'Anagrafica Cane',
          rows: [
            ['Nome', dogProfile.nome || ''],
            ['Razza', dogProfile.razza || 'Non specificata'],
            ['Sesso', dogProfile.sesso || 'Non specificato'],
            ['Data di Nascita', dogProfile.nascita || 'Non specificata'],
            ['Microchip', dogProfile.microchip || 'Non specificato']
          ]
        });
      }

      const vetRows = filteredHist.map(function (h) {
        return [
          (h.data || '') + ' - ' + sanitizePdfText(h.cane || '') + ': ' + sanitizePdfText(h.tipo || ''),
          sanitizePdfText(h.note || 'Nessuna nota')
        ];
      });
      if (vetRows.length === 0) vetRows.push(['Nessun trattamento registrato', '-']);
      blocks.push({ heading: 'Trattamenti, Vaccini e Visite Veterinarie', rows: vetRows });

      if (filteredHeats.length > 0) {
        blocks.push({
          heading: 'Diario Calore',
          rows: filteredHeats.map(function (h) {
            return [(h.data || '') + ' - ' + sanitizePdfText(h.cane || ''), sanitizePdfText(h.note || 'Nessuna nota')];
          })
        });
      }

      return {
        fileName: 'Libretto_Sanitario_' + (caneNome || 'Cani') + '_' + todayIso + '.pdf',
        title: 'LIBRETTO SANITARIO CANE' + (caneNome ? ': ' + caneNome.toUpperCase() : ''),
        subtitle: 'Storico profilassi, vaccinazioni e trattamenti',
        blocks: blocks,
        footerNote: 'Documento generato da SmartTruffle Path il ' + todayStr + '.'
      };
    }

    // F. FALLBACK GENERICO
    const bodyText = activeView ? (activeView.querySelector('.module-body-content') || activeView).innerText : '';
    const lines = bodyText.split(/?
/).map(sanitizePdfText).filter(Boolean).slice(0, 40);
    return {
      fileName: 'SmartTruffle_' + activeModule + '_' + todayIso + '.pdf',
      title: 'SMARTTRUFFLE PATH - RIEPILOGO MODULO',
      subtitle: 'Esportazione documento del ' + todayStr,
      blocks: [{ heading: 'Contenuto', paragraphs: lines.length ? lines : ['Nessun dato disponibile.'] }],
      footerNote: 'Documento generato da SmartTruffle Path il ' + todayStr + '.'
    };
  }

  /**
   * 4. Rendering vettoriale con jsPDF (se disponibile)
   */
  function renderWithJsPdf(docSpec) {
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (typeof JsPdfCtor !== 'function') return null;

    const doc = new JsPdfCtor({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    function ensureSpace(neededMm) {
      if (y + neededMm > pageHeight - 16) {
        doc.addPage();
        y = margin;
      }
    }

    function drawPageHeader(title, subtitle, includeSeller) {
      doc.setFillColor(243, 244, 246);
      doc.rect(margin, y, contentWidth, 18, 'F');
      doc.setDrawColor(156, 163, 175);
      doc.rect(margin, y, contentWidth, 18, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(17, 24, 39);
      doc.text(sanitizePdfText(title), margin + 4, y + 7);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(75, 85, 99);
      doc.text(sanitizePdfText(subtitle), margin + 4, y + 13.5);
      y += 22;

      if (includeSeller) {
        const sellerLines = getSellerHeaderLines();
        if (sellerLines.length > 0) {
          const boxH = sellerLines.length * 5 + 4;
          doc.setFillColor(249, 250, 251);
          doc.rect(margin, y, contentWidth, boxH, 'F');
          doc.setDrawColor(209, 213, 219);
          doc.rect(margin, y, contentWidth, boxH, 'S');
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(31, 41, 55);
          sellerLines.forEach(function (line, i) {
            doc.text(sanitizePdfText(line), margin + 3, y + 5 + i * 5);
          });
          y += boxH + 5;
        }
      }
    }

    function drawBlocks(blocks) {
      blocks.forEach(function (blk) {
        ensureSpace(16);
        doc.setFillColor(229, 231, 235);
        doc.rect(margin, y, contentWidth, 7, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(17, 24, 39);
        doc.text(sanitizePdfText(blk.heading), margin + 3, y + 5);
        y += 8.5;

        if (Array.isArray(blk.paragraphs)) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.5);
          doc.setTextColor(31, 41, 55);
          blk.paragraphs.forEach(function (p) {
            const wrapped = doc.splitTextToSize(sanitizePdfText(p), contentWidth - 4);
            ensureSpace(wrapped.length * 4.8 + 3);
            doc.text(wrapped, margin + 2, y + 3.5);
            y += wrapped.length * 4.8 + 2;
          });
          y += 2;
        }

        if (Array.isArray(blk.rows)) {
          blk.rows.forEach(function (row, rIdx) {
            const leftText = sanitizePdfText(row[0]);
            const rightText = sanitizePdfText(row[1]);
            const isTotalRow = /totale|utile|stato soglia/i.test(leftText);

            const leftWrapped = doc.splitTextToSize(leftText, contentWidth * 0.62);
            const rightWrapped = doc.splitTextToSize(rightText, contentWidth * 0.34);
            const lineCount = Math.max(leftWrapped.length, rightWrapped.length);
            const rowH = Math.max(7, lineCount * 4.8 + 2.5);

            ensureSpace(rowH + 1);
            if (isTotalRow) {
              doc.setFillColor(240, 253, 244);
              doc.rect(margin, y, contentWidth, rowH, 'F');
            } else if (rIdx % 2 === 1) {
              doc.setFillColor(249, 250, 251);
              doc.rect(margin, y, contentWidth, rowH, 'F');
            }
            doc.setDrawColor(229, 231, 235);
            doc.rect(margin, y, contentWidth, rowH, 'S');

            doc.setFont('helvetica', isTotalRow ? 'bold' : 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(17, 24, 39);
            doc.text(leftWrapped, margin + 2.5, y + 4.8);

            doc.setFont('helvetica', 'bold');
            doc.text(rightWrapped, margin + contentWidth * 0.65, y + 4.8);
            y += rowH;
          });
          y += 4;
        }
      });
    }

    drawPageHeader(docSpec.title, docSpec.subtitle, true);
    drawBlocks(docSpec.blocks);

    if (docSpec.secondPage) {
      doc.addPage();
      y = margin;
      drawPageHeader(docSpec.secondPage.title, docSpec.secondPage.subtitle, false);
      drawBlocks(docSpec.secondPage.blocks);
    }

    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(sanitizePdfText(docSpec.footerNote || ''), margin, pageHeight - 8);
      doc.text('Pagina ' + p + ' di ' + totalPages, pageWidth - margin - 22, pageHeight - 8);
    }

    const blob = doc.output('blob');
    const dataUri = doc.output('datauristring');
    const commaIdx = dataUri.indexOf(',');
    const base64 = commaIdx !== -1 ? dataUri.slice(commaIdx + 1) : dataUri;
    return { base64: base64, blob: blob };
  }

  /**
   * 5. Motore grafico PDF A4 vettoriale 100% OFFLINE
   */
  function renderOfflineVectorPdf(docSpec) {
    function pdfEscape(str) {
      return sanitizePdfText(str)
        .replace(/\/g, '\\')
        .replace(/\(/g, '\(')
        .replace(/\)/g, '\)');
    }

    function wrapText(str, maxChars) {
      const clean = sanitizePdfText(str);
      if (!clean) return [''];
      const words = clean.split(' ');
      const out = [];
      let current = '';
      words.forEach(function (w) {
        if (!current) {
          current = w;
        } else if ((current + ' ' + w).length <= maxChars) {
          current += ' ' + w;
        } else {
          out.push(current);
          current = w;
        }
      });
      if (current) out.push(current);
      return out;
    }

    const pages = [];
    let cmds = [];
    const pageW = 595;
    const pageH = 842;
    const margin = 42;
    const contentW = pageW - margin * 2;
    let y = pageH - margin;

    function startNewPage() {
      if (cmds.length > 0) pages.push(cmds.join('
'));
      cmds = [];
      y = pageH - margin;
    }

    function ensureSpace(pts) {
      if (y - pts < 50) {
        startNewPage();
      }
    }

    function drawBox(x, topY, w, h, fillRgb, strokeRgb) {
      const bottomY = topY - h;
      if (fillRgb) {
        cmds.push(fillRgb + ' rg');
        cmds.push(x.toFixed(1) + ' ' + bottomY.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re f');
      }
      if (strokeRgb) {
        cmds.push(strokeRgb + ' RG 0.6 w');
        cmds.push(x.toFixed(1) + ' ' + bottomY.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re S');
      }
    }

    function drawText(text, x, baselineY, fontKey, size, rgb) {
      cmds.push('BT ' + rgb + ' rg /' + fontKey + ' ' + size + ' Tf ' + x.toFixed(1) + ' ' + baselineY.toFixed(1) + ' Td (' + pdfEscape(text) + ') Tj ET');
    }

    function renderPageSection(title, subtitle, blocks, includeSeller) {
      drawBox(margin, y, contentW, 48, '0.95 0.96 0.97', '0.60 0.64 0.69');
      drawText(title, margin + 10, y - 20, 'F2', 13, '0.07 0.09 0.15');
      drawText(subtitle, margin + 10, y - 37, 'F1', 9, '0.30 0.33 0.39');
      y -= 58;

      if (includeSeller) {
        const seller = getSellerHeaderLines();
        if (seller.length > 0) {
          const boxH = seller.length * 14 + 10;
          drawBox(margin, y, contentW, boxH, '0.98 0.98 0.99', '0.82 0.84 0.86');
          seller.forEach(function (line, i) {
            drawText(line, margin + 10, y - 16 - i * 14, 'F1', 9, '0.12 0.16 0.22');
          });
          y -= boxH + 12;
        }
      }

      blocks.forEach(function (blk) {
        ensureSpace(45);
        drawBox(margin, y, contentW, 20, '0.90 0.91 0.92', null);
        drawText(blk.heading, margin + 8, y - 14, 'F2', 10, '0.07 0.09 0.15');
        y -= 24;

        if (Array.isArray(blk.paragraphs)) {
          blk.paragraphs.forEach(function (p) {
            const wrapped = wrapText(p, 88);
            ensureSpace(wrapped.length * 13 + 8);
            wrapped.forEach(function (wl) {
              drawText(wl, margin + 6, y - 11, 'F1', 9.5, '0.12 0.16 0.22');
              y -= 13;
            });
            y -= 4;
          });
          y -= 6;
        }

        if (Array.isArray(blk.rows)) {
          blk.rows.forEach(function (row, idx) {
            const leftLines = wrapText(row[0], 54);
            const rightLines = wrapText(row[1], 28);
            const linesCount = Math.max(leftLines.length, rightLines.length);
            const rowH = Math.max(20, linesCount * 13 + 7);
            const isTotal = /totale|utile|stato soglia/i.test(row[0]);

            ensureSpace(rowH + 2);
            const fill = isTotal ? '0.94 0.99 0.96' : (idx % 2 === 1 ? '0.98 0.98 0.99' : '1 1 1');
            drawBox(margin, y, contentW, rowH, fill, '0.88 0.90 0.92');

            leftLines.forEach(function (ll, li) {
              drawText(ll, margin + 8, y - 13 - li * 13, isTotal ? 'F2' : 'F1', 9.5, '0.07 0.09 0.15');
            });
            rightLines.forEach(function (rl, ri) {
              drawText(rl, margin + contentW * 0.65, y - 13 - ri * 13, 'F2', 9.5, '0.07 0.09 0.15');
            });
            y -= rowH;
          });
          y -= 10;
        }
      });
    }

    renderPageSection(docSpec.title, docSpec.subtitle, docSpec.blocks, true);
    if (docSpec.secondPage) {
      startNewPage();
      renderPageSection(docSpec.secondPage.title, docSpec.secondPage.subtitle, docSpec.secondPage.blocks, false);
    }
    if (cmds.length > 0) pages.push(cmds.join('
'));

    const totalPages = pages.length;
    const objects = [];
    objects.push('1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
');

    const pageObjNumbers = [];
    let nextObjNum = 5;
    for (let i = 0; i < totalPages; i++) {
      pageObjNumbers.push(nextObjNum);
      nextObjNum += 2;
    }

    objects.push('2 0 obj
<< /Type /Pages /Kids [' + pageObjNumbers.map(function (n) { return n + ' 0 R'; }).join(' ') + '] /Count ' + totalPages + ' >>
endobj
');
    objects.push('3 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>
endobj
');
    objects.push('4 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>
endobj
');

    pages.forEach(function (pageStream, idx) {
      const pNum = pageObjNumbers[idx];
      const cNum = pNum + 1;
      const footerCmd = '
BT 0.42 0.45 0.50 rg /F1 8 Tf ' + margin + ' 24 Td (' + pdfEscape(docSpec.footerNote || '') + ') Tj ET' +
        '
BT 0.42 0.45 0.50 rg /F1 8 Tf ' + (pageW - margin - 65) + ' 24 Td (Pagina ' + (idx + 1) + ' di ' + totalPages + ') Tj ET';
      const fullStream = pageStream + footerCmd;
      objects.push(pNum + ' 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cNum + ' 0 R >>
endobj
');
      objects.push(cNum + ' 0 obj
<< /Length ' + fullStream.length + ' >>
stream
' + fullStream + '
endstream
endobj
');
    });

    let pdf = '%PDF-1.4
';
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += objects[i];
    }
    const xrefPos = pdf.length;
    pdf += 'xref
0 ' + (objects.length + 1) + '
';
    pdf += '0000000000 65535 f 
';
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n 
';
    }
    pdf += 'trailer
<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>
startxref
' + xrefPos + '
%%EOF';

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    return { base64: base64, blob: blob };
  }

  /**
   * 6. Salvataggio e condivisione/stampa del vero file PDF A4
   */
  async function createAndExportRealPdf(triggerBtn) {
    if (isPdfBusy) return;
    isPdfBusy = true;

    const prevText = triggerBtn ? triggerBtn.textContent : '';
    const prevOpacity = triggerBtn ? triggerBtn.style.opacity : '';
    if (triggerBtn) {
      triggerBtn.textContent = '⏳ PDF A4...';
      triggerBtn.style.opacity = '0.65';
    }

    try {
      const activeView = document.getElementById('active-module-view');
      const activeModule = (activeView && activeView.dataset && activeView.dataset.activeModule) || 'documento';
      const docSpec = buildDocumentSections(activeModule, activeView);
      const rendered = renderWithJsPdf(docSpec) || renderOfflineVectorPdf(docSpec);

      const plugins = getCapacitorPlugins();
      const Filesystem = plugins.Filesystem;
      const Share = plugins.Share;

      let savedUri = null;
      if (Filesystem && typeof Filesystem.writeFile === 'function') {
        try {
          const saved = await Filesystem.writeFile({
            path: 'SmartTrufflePath/' + docSpec.fileName,
            data: rendered.base64,
            directory: 'DOCUMENTS',
            recursive: true
          });
          savedUri = saved && saved.uri ? saved.uri : null;
        } catch (fsErr) {
          console.warn('[PDF-A4-v5] Filesystem writeFile fallback:', fsErr);
        }
      }

      notifyUser('📄 PDF A4 creato: ' + docSpec.fileName, 'success');

      // 1. Web Share API con File PDF reale
      const pdfFile = new File([rendered.blob], docSpec.fileName, { type: 'application/pdf' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: docSpec.title,
          files: [pdfFile]
        });
        return;
      }

      // 2. Capacitor Share plugin con URI file salvato in Documenti
      if (Share && typeof Share.share === 'function' && savedUri) {
        patchCapacitorSharePlugin();
        await Share.share({
          title: docSpec.fileName,
          url: savedUri,
          dialogTitle: 'Apri o Stampa PDF A4'
        });
        return;
      }

      // 3. Download diretto
      const blobUrl = URL.createObjectURL(rendered.blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = docSpec.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(blobUrl);
      }, 10000);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      console.error('[PDF-A4-v5] Errore:', err);
      notifyUser('❌ Errore creazione PDF: ' + (err && err.message ? err.message : 'riprova'), 'error');
    } finally {
      setTimeout(function () {
        isPdfBusy = false;
        if (triggerBtn) {
          triggerBtn.textContent = prevText;
          triggerBtn.style.opacity = prevOpacity;
        }
      }, PRINT_LOCK_MS);
    }
  }

  /**
   * 7. Intercettazione in capture su pointerdown e click (prima di qualsiasi handler nativo/JS)
   */
  function handlePrintButtonIntercept(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const btn = target.closest('[data-action="printPage"], [data-action="printVetFilteredBooklet"]');
    if (!btn) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    if (event.type === 'pointerdown') return;

    if (btn.dataset.action === 'printVetFilteredBooklet') {
      const selectedDog = ((document.getElementById('vet-filter-cane') || {}).value || '').trim();
      if (!selectedDog) {
        notifyUser('Seleziona un cane nel filtro prima di stampare.', 'error');
        return;
      }
    }

    void createAndExportRealPdf(btn);
  }

  window.addEventListener('pointerdown', handlePrintButtonIntercept, true);
  window.addEventListener('click', handlePrintButtonIntercept, true);
  document.addEventListener('click', handlePrintButtonIntercept, true);

  /**
   * 8. Blocco definitivo di window.print
   */
  function lockWindowPrint() {
    const blockedFn = function () {
      void createAndExportRealPdf(null);
    };
    try {
      Object.defineProperty(window, 'print', {
        value: blockedFn,
        writable: false,
        configurable: false
      });
    } catch (_e) {
      window.print = blockedFn;
    }
  }

  lockWindowPrint();
  window.addEventListener('load', lockWindowPrint);
  document.addEventListener('deviceready', lockWindowPrint);
})();
