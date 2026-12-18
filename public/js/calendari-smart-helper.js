// =========================================================================
// [MODULO ESTERNO] Calendari Tutte le Regioni Italiane + Autocorrezione & Note
// =========================================================================
(function initCalendariSmartHelper() {
    const CALENDARI_STANDARD_REGIONI = {
        'Abruzzo': {
            note: 'L.R. Abruzzo 21/12/2012 n. 66 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio.',
            specie: { 0: '1 ottobre - 15 gennaio', 1: '15 novembre - 15 marzo', 2: '1 ottobre - 31 dicembre', 3: '15 novembre - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre', 6: '1 ottobre - 15 marzo', 7: '15 gennaio - 15 aprile', 8: '1 ottobre - 31 gennaio' }
        },
        'Basilicata': {
            note: 'L.R. Basilicata 27/03/1995 n. 35 e s.m.i. - Verificare eventuali ordinanze regionali annuali.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Calabria': {
            note: 'L.R. Calabria 26/11/2001 n. 30 e s.m.i. - Controllare regolamenti delle aree protette.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Campania': {
            note: 'L.R. Campania 20/06/2006 n. 13. Verificare eventuali ordinanze comunali o fermo biologico estivo.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 ottobre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '1 gennaio - 15 marzo', 5: '1 giugno - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 novembre - 15 marzo' }
        },
        'Emilia-Romagna': {
            note: 'L.R. Emilia-Romagna 02/09/1991 n. 24 e s.m.i. - Date differenziate tra pianura e collina/montagna.',
            specie: { 0: '15 settembre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Friuli-Venezia Giulia': {
            note: 'L.R. Friuli-Venezia Giulia 16/08/1999 n. 23 e s.m.i. - Verificare disposizioni forestali locali.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Lazio': {
            note: 'L.R. Lazio 16/12/1988 n. 82 e modifiche.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Liguria': {
            note: 'L.R. Liguria 01/05/1995 n. 38 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Lombardia': {
            note: 'L.R. Lombardia 05/12/2008 n. 31 e s.m.i. - Verificare eventuali delibere provinciali o di parco.',
            specie: { 0: '1 ottobre - 31 gennaio', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Marche': {
            note: 'L.R. Marche 06/10/1987 n. 34 e s.m.i. - Fermo biologico nei mesi di maggio e settembre.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 15 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Molise': {
            note: 'L.R. Molise 27/05/2005 n. 24 e s.m.i. - Controllare aggiornamenti annuali del calendario regionale.',
            specie: { 0: '1 ottobre - 15 gennaio', 1: '15 novembre - 15 marzo', 2: '15 ottobre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '1 dicembre - 15 marzo', 5: '10 maggio - 31 agosto', 6: '15 ottobre - 31 dicembre', 7: '15 gennaio - 31 marzo', 8: '15 ottobre - 31 gennaio' }
        },
        'Piemonte': {
            note: 'L.R. Piemonte 25/06/2008 n. 16 e s.m.i. - Fermo biologico: 1-31 maggio e 1-20 settembre.',
            specie: { 0: '21 settembre - 31 gennaio', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Puglia': {
            note: 'L.R. Puglia 25/08/2003 n. 13 e s.m.i. - Verificare divieti nelle aree forestali demaniali.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Sardegna': {
            note: 'Normativa quadro nazionale (L. 752/1985) e prescrizioni forestali regionali Sardegna.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Sicilia': {
            note: 'L.R. Sicilia 29/12/2020 n. 35 e s.m.i. - Verificare regolamenti delle riserve naturali.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Toscana': {
            note: 'L.R. Toscana 11/04/1995 n. 50 e s.m.i.',
            specie: { 0: '10 settembre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '10 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Trentino-Alto Adige': {
            note: 'L.P. Trento e Bolzano: verificare i divieti specifici di raccolta vigenti nelle singole Province Autonome.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Umbria': {
            note: 'L.R. Umbria 28/02/1994 n. 6 e s.m.i. - Rispettare le fasce orarie giornaliere tabellate.',
            specie: { 0: 'ultima domenica settembre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: 'seconda domenica giugno - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 15 aprile', 8: '1 settembre - 31 gennaio' }
        },
        "Valle d'Aosta": {
            note: "Normativa quadro nazionale L. 752/1985 e regolamenti regionali forestali Valle d'Aosta.",
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Veneto': {
            note: 'L.R. Veneto 28/06/1988 n. 30 e s.m.i. - Fermo biologico: 1-31 maggio e 1-30 settembre.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        }
    };

    const SINONIMI_SPECIE = [
        { id: 0, regex: /(m+a+g+n+a+t+u+m|m+a+m+n+m+g+n+a+t+u+m|bianco\s+pregiato|tartufo\s+bianco(?!\s+invernale)|d'alba)/i },
        { id: 1, regex: /(melanosporum|nero\s+pregiato|di\s+norcia|di\s+spoleto)/i },
        { id: 2, regex: /(macrosporum|nero\s+liscio)/i },
        { id: 4, regex: /(mosch?atum|moscato)/i },
        { id: 3, regex: /(brumale(?!.*mosch?atum)|nero\s+d'inverno|trifola\s+nera)/i },
        { id: 5, regex: /(aestivum(?!.*uncinatum)|scorzone|estivo|d'estate)/i },
        { id: 6, regex: /(uncinatum|uncinato)/i },
        { id: 7, regex: /(borchii|albidum|bianchetto|marzuolo)/i },
        { id: 8, regex: /(mesentericum|nero\s+ordinario|di\s+bagnoli)/i }
    ];

    const MESI_MAP = {
        '01': 'gennaio', '1': 'gennaio', 'gen': 'gennaio', 'gennaio': 'gennaio',
        '02': 'febbraio', '2': 'febbraio', 'feb': 'febbraio', 'febbraio': 'febbraio',
        '03': 'marzo', '3': 'marzo', 'mar': 'marzo', 'marzo': 'marzo',
        '04': 'aprile', '4': 'aprile', 'apr': 'aprile', 'aprile': 'aprile',
        '05': 'maggio', '5': 'maggio', 'mag': 'maggio', 'maggio': 'maggio',
        '06': 'giugno', '6': 'giugno', 'giu': 'giugno', 'giugno': 'giugno',
        '07': 'luglio', '7': 'luglio', 'lug': 'luglio', 'luglio': 'luglio',
        '08': 'agosto', '8': 'agosto', 'ago': 'agosto', 'agosto': 'agosto',
        '09': 'settembre', '9': 'settembre', 'set': 'settembre', 'sett': 'settembre', 'settembre': 'settembre',
        '10': 'ottobre', 'ott': 'ottobre', 'ottobre': 'ottobre',
        '11': 'novembre', 'nov': 'novembre', 'novembre': 'novembre',
        '12': 'dicembre', 'dic': 'dicembre', 'dicembre': 'dicembre'
    };

    function getRegolaOrariaRegione(regioneRaw) {
        const r = (regioneRaw || '').toLowerCase();
        if (r.includes('lombardia')) {
            return '🕒 Orario raccolta: consentita nelle 24 ore giornaliere (L.R. Lombardia 31/2008).';
        }
        return "🌅 Orario raccolta: consentita da 1 ora prima dell'alba a 1 ora dopo il tramonto (Art. 5 L. 752/1985).";
    }

    function uniformaEAutocorreggiTesto(testo) {
        if (!testo) return '';
        let pulito = testo
            .replace(/\r\n/g, '\n')
            .replace(/[’`]/g, "'")
            .replace(/[–—]/g, '-')
            .replace(/\btub\.\s*/gi, 'Tuber ')
            .replace(/\bt\.\s+(?=(magnatum|melanosporum|aestivum|uncinatum|brumale|borchii|albidum|macrosporum|mesentericum))/gi, 'Tuber ')
            .replace(/tuber\s+m+a+m+n+m+g+n+a+t+u+m/gi, 'Tuber magnatum')
            .replace(/\bm+a+m+n+m+g+n+a+t+u+m\b/gi, 'magnatum')
            .replace(/\bmoscatum\b/gi, 'moschatum')
            .replace(/\b[a-z](\d{1,2}\s+(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre))/gi, '$1')
            .replace(/(\d{1,2})°/g, '$1');

        const righePulite = pulito
            .split('\n')
            .map((riga) => riga.replace(/[ \t]+/g, ' ').trim())
            .filter((riga, idx, arr) => {
                if (!riga) return idx > 0 && arr[idx - 1] !== '';
                if (/^[a-z]{3,12}$/i.test(riga) && !/(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|tartufo|tuber)/i.test(riga)) {
                    return false;
                }
                return true;
            });

        return righePulite.join('\n').trim();
    }

    function normalizzaSingolaData(token) {
        const clean = token.replace(/°/g, '').replace(/\./g, ' ').trim().toLowerCase();
        const numMatch = clean.match(/^(\d{1,2})\s*\/\s*(\d{1,2})$/);
        if (numMatch) {
            return parseInt(numMatch[1], 10) + ' ' + (MESI_MAP[numMatch[2]] || numMatch[2]);
        }
        const txtMatch = clean.match(/^(\d{1,2})\s+([a-z]+)$/);
        if (txtMatch) {
            return parseInt(txtMatch[1], 10) + ' ' + (MESI_MAP[txtMatch[2]] || txtMatch[2]);
        }
        return token.replace(/°/g, '').trim();
    }

    function estraiIntervalliDate(testo) {
        const risultati = [];
        const pattern = /(?:dal(?:la)?\s+)?((?:\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?)|(?:(?:prima|seconda|terza|ultima)\s+domenica\s+(?:di\s+)?(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)))\s*(?:al(?:la)?|-|–|—|fino\s+al)\s*((?:\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?))/gi;
        let match;
        while ((match = pattern.exec(testo)) !== null) {
            risultati.push(normalizzaSingolaData(match[1]) + ' - ' + normalizzaSingolaData(match[2]));
        }
        return risultati;
    }

    function aggiornaInputConEventi(el, valore) {
        if (!el) return;
        el.value = valore;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function trovaElementiSchermata() {
        const selects = Array.from(document.querySelectorAll('select'));
        const regionSelect = selects.find((s) => Array.from(s.options).some((o) => o.text.includes('Campania') || o.text.includes('Piemonte')));
        const textareas = Array.from(document.querySelectorAll('textarea'));
        const testoEstrazione = textareas[0] || null;
        const noteTextarea = textareas[1] || null;
        const buttons = Array.from(document.querySelectorAll('button'));
        const btnEstrai = buttons.find((b) => b.textContent.includes('Estrai e Compila'));
        return { regionSelect, testoEstrazione, noteTextarea, btnEstrai };
    }

    function mappaCampiSpecie() {
        const campi = {};
        const labels = Array.from(document.querySelectorAll('label, div, strong, span, h3, h4'));
        for (const el of labels) {
            const match = el.textContent && el.textContent.match(/\[ID Specie:\s*(\d+)\]/i);
            if (match) {
                const id = parseInt(match[1], 10);
                const container = el.closest('div[style], section, .card') || el.parentElement;
                const input = container ? container.querySelector('input[type="text"], input:not([type])') : null;
                if (input && !campi[id]) campi[id] = input;
            }
        }
        return campi;
    }

    function mostraCardConfermaNativa(titolo, sottotitolo, corpoHtml) {
        const prev = document.getElementById('smarttruffle-calendari-confirm-overlay');
        if (prev) prev.remove();

        const overlay = document.createElement('div');
        overlay.id = 'smarttruffle-calendari-confirm-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.78); z-index:9999; display:flex; align-items:center; justify-content:center; padding:20px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#1b291e; color:#e5e7eb; border:1px solid #2f4534; border-radius:18px; max-width:400px; width:100%; padding:24px 22px; box-shadow:0 14px 35px rgba(0,0,0,0.65); font-family:sans-serif;';

        card.innerHTML =
            '<div style="font-size:1.25rem; font-weight:800; color:#eab308; line-height:1.25; margin-bottom:10px;">' + titolo + '</div>' +
            '<div style="font-size:1.02rem; font-weight:700; color:#f9fafb; margin-bottom:10px;">' + sottotitolo + '</div>' +
            '<div style="font-size:0.95rem; line-height:1.5; color:#d1d5db; margin-bottom:22px;">' + corpoHtml + '</div>' +
            '<button id="btn-chiudi-card-calendari" type="button" style="width:100%; padding:14px; background:#22c55e; color:#ffffff; border:none; border-radius:12px; font-size:1.02rem; font-weight:700; cursor:pointer; box-shadow:0 4px 12px rgba(34,197,94,0.3);">Ho capito</button>';

        overlay.appendChild(card);
        document.body.appendChild(overlay);
        document.getElementById('btn-chiudi-card-calendari').addEventListener('click', () => overlay.remove());
    }

    function caricaPresetRegione(regioneRaw, noteTextarea) {
        const norm = (s) => s.toLowerCase().replace(/[-']/g, ' ').trim();
        const chiave = Object.keys(CALENDARI_STANDARD_REGIONI).find((k) => norm(k) === norm(regioneRaw))
            || Object.keys(CALENDARI_STANDARD_REGIONI).find((k) => norm(regioneRaw).includes(norm(k)));
        const preset = chiave ? CALENDARI_STANDARD_REGIONI[chiave] : null;
        if (!preset) {
            mostraCardConfermaNativa('⚠️ Regione non trovata', 'Seleziona una regione valida', 'Impossibile trovare i dati predefiniti per "' + regioneRaw + '".');
            return;
        }
        const campiSpecie = mappaCampiSpecie();
        let compilati = 0;
        Object.entries(preset.specie).forEach(([id, periodo]) => {
            if (campiSpecie[id]) {
                aggiornaInputConEventi(campiSpecie[id], periodo);
                compilati++;
            }
        });
        if (noteTextarea) {
            const regolaOraria = getRegolaOrariaRegione(chiave);
            const notaCompleta = (preset.note ? preset.note + '\n' : '') + regolaOraria;
            aggiornaInputConEventi(noteTextarea, notaCompleta);
        }
        mostraCardConfermaNativa(
            '✅ Calendario Precompilato',
            'Regione ' + chiave + ' (' + compilati + ' specie)',
            'Le date indicative e gli orari regionali sono stati inseriti.<br><br><strong>⚠️ Ricorda:</strong> verifica sempre eventuali modifiche sui <strong>Bollettini Ufficiali della Regione (BUR)</strong> e premi <strong>Salva</strong> in fondo alla pagina.'
        );
    }

    function estraiBloccoRegioneSePresente(testo, regioneSelezionata) {
        const regexIntestazione = /(?:calendario\s+(?:di\s+)?raccolta(?:\s+dei\s+tartufi)?\s*[-–:]?\s*)?regione\s+([a-zàèéìòù'\s-]+?)(?:\n|$)/gi;
        const intestazioni = [];
        let m;
        while ((m = regexIntestazione.exec(testo)) !== null) {
            intestazioni.push({ regione: m[1].trim(), index: m.index });
        }
        if (intestazioni.length <= 1) return testo;

        const norm = (s) => s.toLowerCase().replace(/[-']/g, ' ').trim();
        const targetNorm = norm(regioneSelezionata || '');
        const idxMatch = intestazioni.findIndex((h) => norm(h.regione).includes(targetNorm) || targetNorm.includes(norm(h.regione)));
        const scelto = idxMatch >= 0 ? idxMatch : 0;
        const start = intestazioni[scelto].index;
        const end = scelto + 1 < intestazioni.length ? intestazioni[scelto + 1].index : testo.length;
        return testo.slice(start, end);
    }

    function estrazioneAvanzataTesto(testoEl, noteTextarea, regioneSelezionata) {
        if (!testoEl || !testoEl.value || !testoEl.value.trim()) return;

        // 1. Uniforma e autocorregge automaticamente il testo nella prima casella
        const testoUniformato = uniformaEAutocorreggiTesto(testoEl.value);
        aggiornaInputConEventi(testoEl, testoUniformato);

        // 2. Isola la regione selezionata se il testo incollato contiene piu regioni
        const bloccoAttivo = estraiBloccoRegioneSePresente(testoUniformato, regioneSelezionata);
        const righe = bloccoAttivo.split(/[\n;]+/).map((r) => r.trim()).filter(Boolean);
        const campiSpecie = mappaCampiSpecie();
        const noteEstratte = [];
        let ultimaSpecie = null;
        let specieCompilate = 0;

        for (const riga of righe) {
            const specieInRiga = SINONIMI_SPECIE.filter((sp) => sp.regex.test(riga));
            const intervalli = estraiIntervalliDate(riga);
            const isRigaSpecie = specieInRiga.length > 0 || /^\s*(?:tuber|tartufo)\b/i.test(riga);

            // Estrae nelle Note esclusivamente i vincoli normativi (mai le righe elenco delle specie)
            if (!isRigaSpecie && /(fermo\s+biologico|vietat[ao]|divieto|sospensione|delibera|decreto|ordinanza|tramonto|alba|settimana|consentit[ao])/i.test(riga)) {
                if (!noteEstratte.includes('⛔ ' + riga)) {
                    noteEstratte.push('⛔ ' + riga);
                }
            }

            if (specieInRiga.length > 0 && intervalli.length > 0) {
                const periodoUnito = intervalli.join(' / ');
                specieInRiga.forEach((sp) => {
                    if (campiSpecie[sp.id]) {
                        aggiornaInputConEventi(campiSpecie[sp.id], periodoUnito);
                        specieCompilate++;
                    }
                });
                ultimaSpecie = specieInRiga[specieInRiga.length - 1];
            } else if (specieInRiga.length > 0) {
                ultimaSpecie = specieInRiga[0];
            } else if (intervalli.length > 0 && ultimaSpecie) {
                if (campiSpecie[ultimaSpecie.id]) {
                    aggiornaInputConEventi(campiSpecie[ultimaSpecie.id], intervalli.join(' / '));
                    specieCompilate++;
                }
                ultimaSpecie = null;
            }
        }

        // Aggiunge automaticamente la regola oraria ufficiale della regione alle Note estratte
        noteEstratte.push(getRegolaOrariaRegione(regioneSelezionata));

        if (noteTextarea) {
            const attuale = noteTextarea.value.trim();
            const daAggiungere = noteEstratte.filter((n) => !attuale.includes(n));
            if (daAggiungere.length > 0) {
                const nuovoTestoNote = attuale ? (attuale + '\n' + daAggiungere.join('\n')) : daAggiungere.join('\n');
                aggiornaInputConEventi(noteTextarea, nuovoTestoNote);
            }
        }

        mostraCardConfermaNativa(
            '✅ Estrazione Completata',
            'Regione ' + (regioneSelezionata || '') + ' (' + specieCompilate + ' specie)',
            'Il testo è stato autocorretto, le date delle specie sono state compilate e le regole orarie/divieti sono stati inseriti nelle Note.<br><br><strong>⚠️ Ricorda:</strong> verifica sempre i dati sui <strong>Bollettini Ufficiali (BUR)</strong> e premi <strong>Salva</strong>.'
        );
    }

    function iniettaControlliUI() {
        const { regionSelect, testoEstrazione, noteTextarea, btnEstrai } = trovaElementiSchermata();
        if (!regionSelect || document.getElementById('btn-preset-calendario-regione')) return;

        // 1. Pulsante 1-Click Preset Regionale + Banner verifica fonti ufficiali
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'margin-top:10px;';

        const presetBtn = document.createElement('button');
        presetBtn.id = 'btn-preset-calendario-regione';
        presetBtn.type = 'button';
        presetBtn.textContent = '⚡ Carica Calendario Standard Regione (1-Click)';
        presetBtn.style.cssText = 'width:100%; padding:12px 14px; background:#15803d; color:#ffffff; border:1px solid #22c55e; border-radius:10px; font-size:0.92rem; font-weight:700; cursor:pointer; box-shadow:0 3px 8px rgba(0,0,0,0.35);';
        presetBtn.addEventListener('click', () => {
            const reg = regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || regionSelect.value;
            caricaPresetRegione(reg, noteTextarea);
        });

        const disclaimerBox = document.createElement('div');
        disclaimerBox.style.cssText = 'margin-top:8px; padding:9px 11px; background:rgba(234,179,8,0.12); border:1px solid rgba(234,179,8,0.45); border-radius:8px; color:#fde047; font-size:0.78rem; line-height:1.4;';
        disclaimerBox.innerHTML = '<strong>⚠️ Verifica Fonti Ufficiali:</strong> Le date precompilate hanno valore puramente indicativo. Prima di uscire, verifica sempre eventuali modifiche, fermi biologici o delibere sui <strong>Bollettini Ufficiali della Regione (BUR)</strong> e premi <strong>Salva</strong>.';

        wrapper.appendChild(presetBtn);
        wrapper.appendChild(disclaimerBox);
        regionSelect.parentElement.appendChild(wrapper);

        // 2. Aggancia autocorrezione + estrazione avanzata al tasto "Estrai e Compila Date"
        if (btnEstrai && testoEstrazione && !btnEstrai._smartParserHooked) {
            btnEstrai._smartParserHooked = true;
            btnEstrai.addEventListener('click', () => {
                const reg = regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || regionSelect.value;
                setTimeout(() => estrazioneAvanzataTesto(testoEstrazione, noteTextarea, reg), 60);
            });
        }
    }

    const observer = new MutationObserver(() => {
        if (document.body.textContent.includes('Archivio Date per Regione')) {
            iniettaControlliUI();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
