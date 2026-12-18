// =========================================================================
// [MODULO ESTERNO] Calendari Tutte le Regioni Italiane + Estrazione Automatica
// =========================================================================
(function initCalendariSmartHelper() {
    const CALENDARI_STANDARD_REGIONI = {
        'Abruzzo': {
            note: 'L.R. Abruzzo 21/12/2012 n. 66 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 15 gennaio', 1: '15 novembre - 15 marzo', 2: '1 ottobre - 31 dicembre', 3: '15 novembre - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre', 6: '1 ottobre - 15 marzo', 7: '15 gennaio - 15 aprile', 8: '1 ottobre - 31 gennaio' }
        },
        'Basilicata': {
            note: 'L.R. Basilicata 27/03/1995 n. 35 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto. Verificare eventuali ordinanze regionali annuali.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Calabria': {
            note: 'L.R. Calabria 26/11/2001 n. 30 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto. Controllare regolamenti delle aree protette.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Campania': {
            note: 'L.R. Campania 20/06/2006 n. 13. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto. Verificare eventuali ordinanze comunali o fermo biologico.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '1 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '1 gennaio - 30 aprile', 8: '1 settembre - 15 aprile' }
        },
        'Emilia-Romagna': {
            note: 'L.R. Emilia-Romagna 02/09/1991 n. 24 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto. Date differenziate tra pianura e collina/montagna.',
            specie: { 0: '15 settembre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Friuli-Venezia Giulia': {
            note: 'L.R. Friuli-Venezia Giulia 16/08/1999 n. 23 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Lazio': {
            note: 'L.R. Lazio 16/12/1988 n. 82 e modifiche. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Liguria': {
            note: 'L.R. Liguria 01/05/1995 n. 38 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Lombardia': {
            note: 'L.R. Lombardia 05/12/2008 n. 31 e s.m.i. - Raccolta consentita nelle 24 ore giornaliere (unica regione italiana senza divieto notturno). Verificare delibere provinciali o di parco.',
            specie: { 0: '1 ottobre - 31 gennaio', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Marche': {
            note: 'L.R. Marche 06/10/1987 n. 34 e s.m.i. - Fermo biologico nei mesi di maggio e settembre. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 15 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Molise': {
            note: 'L.R. Molise 27/05/2005 n. 24 e s.m.i. - Vietata nei mesi di aprile e settembre. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto, per l\'intera settimana.',
            specie: { 0: '1 ottobre - 15 gennaio', 1: '15 novembre - 15 marzo', 2: '15 ottobre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '1 dicembre - 15 marzo', 5: '10 maggio - 31 agosto', 6: '15 ottobre - 31 dicembre', 7: '15 gennaio - 31 marzo', 8: '15 ottobre - 31 gennaio' }
        },
        'Piemonte': {
            note: 'L.R. Piemonte 25/06/2008 n. 16 e s.m.i. - Fermo biologico: 1-31 maggio e 1-20 settembre. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '21 settembre - 31 gennaio', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Puglia': {
            note: 'L.R. Puglia 25/08/2003 n. 13 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Sardegna': {
            note: 'Normativa quadro nazionale L. 752/1985 e prescrizioni forestali regionali Sardegna. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Sicilia': {
            note: 'L.R. Sicilia 29/12/2020 n. 35 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Toscana': {
            note: 'L.R. Toscana 11/04/1995 n. 50 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '10 settembre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '10 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Trentino-Alto Adige': {
            note: 'L.P. Trento e Bolzano: verificare i divieti specifici vigenti nelle singole Province Autonome. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Umbria': {
            note: 'L.R. Umbria 28/02/1994 n. 6 e s.m.i. - Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto (rispettare eventuali fasce orarie tabellate).',
            specie: { 0: 'ultima domenica settembre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: 'seconda domenica giugno - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 15 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Valle d\'Aosta': {
            note: 'Normativa quadro nazionale L. 752/1985 e regolamenti regionali forestali Valle d\'Aosta. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Veneto': {
            note: 'L.R. Veneto 28/06/1988 n. 30 e s.m.i. - Fermo biologico: 1-31 maggio e 1-30 settembre. Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        }
    };

    // Mappatura ID esatta:
    // 0: magnatum | 1: melanosporum | 2: macrosporum | 3: brumale | 4: moschatum | 5: aestivum | 6: uncinatum | 7: borchii/albidum | 8: mesentericum
    const SINONIMI_SPECIE = [
        { id: 0, regex: /(ma[mn]*gnatum|bianco\s+pregiato|tartufo\s+bianco(?!\s+invernale)|d'alba)/i },
        { id: 1, regex: /(melanosporum|nero\s+pregiato|di\s+norcia|di\s+spoleto)/i },
        { id: 2, regex: /(macrosporum|nero\s+liscio)/i },
        { id: 3, regex: /(brumale(?!.*moschat)|nero\s+d['’]inverno|trifola\s+nera)/i },
        { id: 4, regex: /(moschatum|moscato)/i },
        { id: 5, regex: /(aestivum(?!.*uncinatum)|scorzone|estivo|d['’]estate)/i },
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

    function normalizzaSingolaData(token) {
        // Pulisce anche refusi di battitura tipo "m15 gennaio" -> "15 gennaio" o "1° ottobre" -> "1 ottobre"
        const clean = token
            .replace(/°/g, '')
            .replace(/\./g, ' ')
            .replace(/\b[a-zA-Z](\d{1,2})\b/g, '$1')
            .trim()
            .toLowerCase();

        const numMatch = clean.match(/^(\d{1,2})\s*\/\s*(\d{1,2})$/);
        if (numMatch) {
            return parseInt(numMatch[1], 10) + ' ' + (MESI_MAP[numMatch[2]] || numMatch[2]);
        }
        const txtMatch = clean.match(/^(\d{1,2})\s+([a-z]+)$/);
        if (txtMatch) {
            return parseInt(txtMatch[1], 10) + ' ' + (MESI_MAP[txtMatch[2]] || txtMatch[2]);
        }
        return token.replace(/°/g, '').replace(/\b[a-zA-Z](\d{1,2})\b/g, '$1').trim();
    }

    function estraiIntervalliDate(testo) {
        const risultati = [];
        const pattern = /(?:dal(?:la)?\s+)?((?:[a-zA-Z]?\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?)|(?:(?:prima|seconda|terza|ultima)\s+domenica\s+(?:di\s+)?(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)))\s*(?:al(?:la)?|-|–|—|fino\s+al)\s*((?:[a-zA-Z]?\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?))/gi;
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

    function mostraCardConferma(titolo, sottotitolo, corpoHtml) {
        const prev = document.getElementById('smarttruffle-calendari-confirm-overlay');
        if (prev) prev.remove();

        const overlay = document.createElement('div');
        overlay.id = 'smarttruffle-calendari-confirm-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.78); z-index:9999; display:flex; align-items:center; justify-content:center; padding:20px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#1b291e; color:#e5e7eb; border:1px solid #2f4534; border-radius:18px; max-width:400px; width:100%; padding:24px 22px; box-shadow:0 14px 35px rgba(0,0,0,0.65); font-family:sans-serif;';

        card.innerHTML =
            '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:14px;">' +
                '<div style="font-size:1.25rem; font-weight:800; color:#eab308; line-height:1.25;">' + titolo + '</div>' +
            '</div>' +
            '<div style="font-size:1.02rem; font-weight:700; color:#f9fafb; margin-bottom:10px;">' + sottotitolo + '</div>' +
            '<div style="font-size:0.95rem; line-height:1.5; color:#d1d5db; margin-bottom:22px;">' + corpoHtml + '</div>' +
            '<button id="btn-chiudi-confirm-calendari" type="button" style="width:100%; padding:14px; background:#22c55e; color:#ffffff; border:none; border-radius:12px; font-size:1.05rem; font-weight:700; cursor:pointer; box-shadow:0 4px 12px rgba(34,197,94,0.3);">Ho capito</button>';

        overlay.appendChild(card);
        document.body.appendChild(overlay);
        document.getElementById('btn-chiudi-confirm-calendari').addEventListener('click', () => overlay.remove());
    }

    function trovaElementiSchermata() {
        const selects = Array.from(document.querySelectorAll('select'));
        const regionSelect = selects.find(s => Array.from(s.options).some(o => o.text.includes('Campania') || o.text.includes('Piemonte')));
        const textareas = Array.from(document.querySelectorAll('textarea'));
        const testoEstrazione = textareas[0] || null;
        const noteTextarea = textareas[1] || null;
        const buttons = Array.from(document.querySelectorAll('button'));
        const btnEstrai = buttons.find(b => b.textContent && b.textContent.includes('Estrai e Compila'));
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

    function getRegolaOrariaRegione(regione) {
        if (!regione) return 'Raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto (Art. 5 L. 752/1985).';
        if (regione.toLowerCase().includes('lombardia')) {
            return 'Lombardia: raccolta consentita nelle 24 ore giornaliere (senza divieto notturno).';
        }
        return regione + ': raccolta consentita da 1 ora prima dell\'alba a 1 ora dopo il tramonto.';
    }

    function caricaPresetRegione(regioneRaw, noteTextarea) {
        const norm = (s) => s.toLowerCase().replace(/[-']/g, ' ').trim();
        const chiave = Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(k) === norm(regioneRaw))
            || Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(regioneRaw).includes(norm(k)));
        const preset = chiave ? CALENDARI_STANDARD_REGIONI[chiave] : null;
        if (!preset) {
            mostraCardConferma(
                '⚠️ Regione non trovata',
                'Impossibile precompilare ' + regioneRaw,
                'Seleziona una regione valida dal menu a tendina oppure incolla il testo del bollettino regionale nella casella di estrazione.'
            );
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
        if (noteTextarea && preset.note) {
            aggiornaInputConEventi(noteTextarea, preset.note);
        }
        mostraCardConferma(
            '✅ Calendario Precompilato',
            'Regione ' + chiave + ' (' + compilati + ' specie)',
            'Le date indicative e le note normative (inclusi gli orari consentiti) sono state inserite nei campi sottostanti.<br><br><strong style="color:#eab308;">Importante:</strong> Verifica sempre eventuali modifiche sui <strong>Bollettini Ufficiali della Regione (BUR)</strong> e premi <strong>Salva</strong> in fondo alla pagina.'
        );
    }

    // Se l'utente incolla un testo contenente piu' regioni (es. Campania, Abruzzo, Molise), isola solo il blocco della regione selezionata
    function isolaSezioneRegione(testoGrezzo, regioneSelezionata) {
        const headerRegex = /(?:calendario\s+di\s+raccolta[^\n]*regione\s+|regione\s+)([a-zàèéìòù\s'-]+)/gi;
        const matches = [];
        let m;
        while ((m = headerRegex.exec(testoGrezzo)) !== null) {
            matches.push({ index: m.index, regione: m[1].trim() });
        }
        if (matches.length <= 1) return { blocco: testoGrezzo, regioneRilevata: matches[0] ? matches[0].regione : regioneSelezionata };

        const targetNorm = (regioneSelezionata || '').toLowerCase().replace(/[-']/g, ' ').trim();
        let chosenIdx = matches.findIndex(item => item.regione.toLowerCase().replace(/[-']/g, ' ').includes(targetNorm));
        if (chosenIdx === -1) chosenIdx = 0;

        const start = matches[chosenIdx].index;
        const end = (chosenIdx + 1 < matches.length) ? matches[chosenIdx + 1].index : testoGrezzo.length;
        return { blocco: testoGrezzo.slice(start, end), regioneRilevata: matches[chosenIdx].regione };
    }

    function estrazioneAvanzataTesto(testoGrezzo, regionSelect, noteTextarea) {
        if (!testoGrezzo || !testoGrezzo.trim()) return;
        const regAttuale = regionSelect ? (regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || regionSelect.value) : '';
        const { blocco, regioneRilevata } = isolaSezioneRegione(testoGrezzo, regAttuale);

        const righe = blocco.split(/[\n;]+/).map(r => r.trim()).filter(Boolean);
        const campiSpecie = mappaCampiSpecie();
        const noteEstratte = [];
        let ultimaSpecie = null;
        let specieCompilate = 0;

        for (const riga of righe) {
            if (/^calendario\s+di\s+raccolta/i.test(riga)) continue;

            const specieInRiga = SINONIMI_SPECIE.filter(sp => sp.regex.test(riga));
            const intervalli = estraiIntervalliDate(riga);

            // Se la riga non riguarda una specie specifica ma contiene divieti, fermi biologici, orari o giorni settimanali, la salva nelle Note
            if (specieInRiga.length === 0 && /(vietat[ao]|fermo\s+biologico|divieto|sospensione|delibera|decreto|ordinanza|tramonto|alba|settimana|consentit[ao]|proibit[ao]|aree\s+protette|parco)/i.test(riga)) {
                noteEstratte.push(riga);
            }

            if (specieInRiga.length > 0 && intervalli.length > 0) {
                const periodoUnito = intervalli.join(' / ');
                specieInRiga.forEach(sp => {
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

        // Aggiunge la regola oraria ufficiale della regione se non gia' presente nelle note estratte
        const regPerOrario = regioneRilevata || regAttuale;
        const testoNoteUnito = noteEstratte.join(' ');
        if (!/(alba|tramonto|24\s*ore)/i.test(testoNoteUnito)) {
            noteEstratte.push(getRegolaOrariaRegione(regPerOrario));
        }

        if (noteEstratte.length > 0 && noteTextarea) {
            aggiornaInputConEventi(noteTextarea, noteEstratte.join('\n'));
        }

        mostraCardConferma(
            '✅ Estrazione Completata',
            'Compilate ' + specieCompilate + ' specie' + (regPerOrario ? ' (' + regPerOrario + ')' : ''),
            'Le date e le annotazioni normative (divieti, fermi biologici e orari consentiti) sono state estratte automaticamente dal testo.<br><br>Puoi aggiungere eventuali tue note personali nel riquadro dedicato e poi premere <strong>Salva</strong>.'
        );
    }

    function iniettaControlliUI() {
        const { regionSelect, testoEstrazione, noteTextarea, btnEstrai } = trovaElementiSchermata();
        if (!regionSelect || document.getElementById('btn-preset-calendario-regione')) return;

        // 1. Pulsante 1-Click Preset Regionale
        const presetBtn = document.createElement('button');
        presetBtn.id = 'btn-preset-calendario-regione';
        presetBtn.type = 'button';
        presetBtn.textContent = '⚡ Carica Calendario Standard Regione (1-Click)';
        presetBtn.style.cssText = 'margin-top:10px; width:100%; padding:12px 14px; background:#15803d; color:#ffffff; border:1px solid #22c55e; border-radius:10px; font-size:0.92rem; font-weight:700; cursor:pointer; box-shadow:0 3px 8px rgba(0,0,0,0.35);';
        presetBtn.addEventListener('click', () => {
            const reg = regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || regionSelect.value;
            caricaPresetRegione(reg, noteTextarea);
        });
        regionSelect.parentElement.appendChild(presetBtn);

        // 2. Nota fissa di avvertenza verifica fonti ufficiali
        const disclaimerBox = document.createElement('div');
        disclaimerBox.id = 'banner-verifica-fonti-ufficiali';
        disclaimerBox.style.cssText = 'margin-top:8px; padding:9px 11px; background:rgba(234,179,8,0.12); border:1px solid rgba(234,179,8,0.45); border-radius:8px; font-size:0.78rem; line-height:1.4; color:#fde047;';
        disclaimerBox.innerHTML = '<strong>⚠️ Verifica Fonti Ufficiali:</strong> Le date precompilate sono indicative. Verifica sempre eventuali modifiche, fermi biologici o delibere sui <strong>Bollettini Ufficiali della Regione (BUR)</strong> e premi <strong>Salva</strong>.';
        regionSelect.parentElement.appendChild(disclaimerBox);

        // 3. Aggancia parser automatico al tasto "Estrai e Compila Date" (estrae sia specie sia note dalla prima casella)
        if (btnEstrai && testoEstrazione && !btnEstrai._smartParserHooked) {
            btnEstrai._smartParserHooked = true;
            btnEstrai.addEventListener('click', () => {
                setTimeout(() => estrazioneAvanzataTesto(testoEstrazione.value, regionSelect, noteTextarea), 60);
            });
        }
    }

    const observer = new MutationObserver(() => {
        if (document.body.textContent.includes('Archivio Date per Regione') || document.querySelector('select')) {
            iniettaControlliUI();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
