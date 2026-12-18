// =========================================================================
// [MODULO ESTERNO] Calendari Tutte le Regioni Italiane + Estrazione Smart
// =========================================================================
(function initCalendariSmartHelper() {
    const ORARIO_STANDARD = 'Raccolta consentita da 1 ora prima del sorgere del sole fino a 1 ora dopo il tramonto.';
    const ORARIO_LOMBARDIA = 'In Lombardia la raccolta è consentita per tutte le 24 ore (L.R. 31/2008).';

    const CALENDARI_STANDARD_REGIONI = {
        'Abruzzo': {
            note: 'L.R. Abruzzo 21/12/2012 n. 66 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 15 gennaio', 1: '15 novembre - 15 marzo', 2: '1 ottobre - 31 dicembre', 3: '15 novembre - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre', 6: '1 ottobre - 15 marzo', 7: '15 gennaio - 15 aprile', 8: '1 ottobre - 31 gennaio' }
        },
        'Basilicata': {
            note: 'L.R. Basilicata 27/03/1995 n. 35 e s.m.i. - Verificare ordinanze regionali annuali. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Calabria': {
            note: 'L.R. Calabria 26/11/2001 n. 30 e s.m.i. - Controllare regolamenti delle aree protette. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Campania': {
            note: 'L.R. Campania 20/06/2006 n. 13 e s.m.i. - Verificare eventuali ordinanze comunali o fermo biologico estivo. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '1 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '1 gennaio - 30 aprile', 8: '1 settembre - 15 aprile' }
        },
        'Emilia-Romagna': {
            note: 'L.R. Emilia-Romagna 02/09/1991 n. 24 e s.m.i. - Date differenziate tra pianura e collina/montagna. ' + ORARIO_STANDARD,
            specie: { 0: '15 settembre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Friuli-Venezia Giulia': {
            note: 'L.R. Friuli-Venezia Giulia 16/08/1999 n. 23 e s.m.i. - Verificare disposizioni forestali locali. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Lazio': {
            note: 'L.R. Lazio 16/12/1988 n. 82 e modifiche. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Liguria': {
            note: 'L.R. Liguria 01/05/1995 n. 38 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Lombardia': {
            note: 'L.R. Lombardia 05/12/2008 n. 31 e s.m.i. - ' + ORARIO_LOMBARDIA,
            specie: { 0: '1 ottobre - 31 gennaio', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Marche': {
            note: 'L.R. Marche 06/10/1987 n. 34 e s.m.i. - Fermo biologico nei mesi di maggio e settembre. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 15 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Molise': {
            note: 'L.R. Molise 27/05/2005 n. 24 e s.m.i. - Raccolta vietata nei mesi di aprile e settembre; permessa per l\'intera settimana. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 15 gennaio', 1: '15 novembre - 15 marzo', 2: '15 ottobre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '1 dicembre - 15 marzo', 5: '10 maggio - 31 agosto', 6: '15 ottobre - 31 dicembre', 7: '15 gennaio - 31 marzo', 8: '15 ottobre - 31 gennaio' }
        },
        'Piemonte': {
            note: 'L.R. Piemonte 25/06/2008 n. 16 e s.m.i. - Fermo biologico: 1-31 maggio e 1-20 settembre. ' + ORARIO_STANDARD,
            specie: { 0: '21 settembre - 31 gennaio', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Puglia': {
            note: 'L.R. Puglia 25/08/2003 n. 13 e s.m.i. - Verificare divieti nelle aree forestali demaniali. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Sardegna': {
            note: 'Normativa quadro nazionale L. 752/1985 e prescrizioni forestali regionali Sardegna. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Sicilia': {
            note: 'L.R. Sicilia 29/12/2020 n. 35 e s.m.i. - Verificare regolamenti delle riserve naturali. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Toscana': {
            note: 'L.R. Toscana 11/04/1995 n. 50 e s.m.i. - Verificare eventuali disposizioni particolari di raccolta. ' + ORARIO_STANDARD,
            specie: { 0: '10 settembre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '10 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Trentino-Alto Adige': {
            note: 'L.P. Trento e Bolzano: verificare i divieti specifici vigenti nelle singole Province Autonome. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Umbria': {
            note: 'L.R. Umbria 28/02/1994 n. 6 e s.m.i. - Rispettare le fasce orarie giornaliere tabellate. ' + ORARIO_STANDARD,
            specie: { 0: 'ultima domenica settembre - 31 dicembre', 1: '1 dicembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: 'seconda domenica giugno - 31 agosto', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 15 aprile', 8: '1 settembre - 31 gennaio' }
        },
        "Valle d'Aosta": {
            note: "Normativa quadro nazionale L. 752/1985 e regolamenti regionali forestali Valle d'Aosta. " + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 maggio - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        },
        'Veneto': {
            note: 'L.R. Veneto 28/06/1988 n. 30 e s.m.i. - Fermo biologico: 1-31 maggio e 1-30 settembre. ' + ORARIO_STANDARD,
            specie: { 0: '1 ottobre - 31 dicembre', 1: '15 novembre - 15 marzo', 2: '1 settembre - 31 dicembre', 3: '1 gennaio - 15 marzo', 4: '15 novembre - 15 marzo', 5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre', 6: '1 ottobre - 31 dicembre', 7: '15 gennaio - 30 aprile', 8: '1 settembre - 31 gennaio' }
        }
    };

    // Mappatura allineata agli ID reali dell'app (0..8) con tolleranza a refusi OCR/battitura
    const SINONIMI_SPECIE = [
        { id: 0, regex: /(magnatum|mgnatum|bianco\s+pregiato|tartufo\s+bianco(?!\s+invernale)|d'alba)/i },
        { id: 1, regex: /(melanosporum|nero\s+pregiato|di\s+norcia|di\s+spoleto)/i },
        { id: 2, regex: /(macrosporum|nero\s+liscio)/i },
        { id: 3, regex: /(brumale(?!.*moschat)(?!.*moscat)|nero\s+d['’]inverno|trifola\s+nera)/i },
        { id: 4, regex: /(moschatum|moscatum|moscato)/i },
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

    // Card modale con la stessa identica estetica verde scuro/oro delle card dell'app
    function mostraCardConferma(titolo, sottotitolo, messaggio, notaEvidenziata) {
        const prev = document.getElementById('smarttruffle-calendario-modal');
        if (prev) prev.remove();

        const overlay = document.createElement('div');
        overlay.id = 'smarttruffle-calendario-modal';
        overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.78); z-index:9999; display:flex; align-items:center; justify-content:center; padding:20px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#1b291e; color:#e5e7eb; border:1px solid #2f4534; border-radius:18px; max-width:400px; width:100%; padding:24px 22px; box-shadow:0 14px 35px rgba(0,0,0,0.65); font-family:sans-serif;';

        card.innerHTML = `
            <div style="font-size:1.28rem; font-weight:800; color:#eab308; line-height:1.25; margin-bottom:10px;">
                ${titolo}
            </div>
            ${sottotitolo ? `<div style="font-size:1.02rem; font-weight:700; color:#f9fafb; margin-bottom:10px;">${sottotitolo}</div>` : ''}
            <div style="font-size:0.96rem; line-height:1.55; color:#d1d5db; margin-bottom:16px;">
                ${messaggio}
            </div>
            ${notaEvidenziata ? `
                <div style="background:#263829; border-left:3px solid #eab308; padding:10px 12px; border-radius:8px; font-size:0.86rem; line-height:1.45; color:#fef08a; margin-bottom:20px;">
                    ${notaEvidenziata}
                </div>
            ` : ''}
            <button id="btn-chiudi-card-calendario" type="button" style="width:100%; padding:14px; background:#22c55e; color:#ffffff; border:none; border-radius:12px; font-size:1.05rem; font-weight:700; cursor:pointer; box-shadow:0 4px 12px rgba(34,197,94,0.3);">
                Ho capito
            </button>
        `;

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        const chiudi = () => overlay.remove();
        document.getElementById('btn-chiudi-card-calendario').addEventListener('click', chiudi);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) chiudi(); });
    }

    function normalizzaSingolaData(token) {
        // Rimuove eventuali refusi tipo "m15 gennaio" -> "15 gennaio" e simboli "°"
        const clean = token.replace(/°/g, '').replace(/\./g, ' ').replace(/^[a-z]+(?=\d)/i, '').trim().toLowerCase();
        const numMatch = clean.match(/^(\d{1,2})\s*\/\s*(\d{1,2})$/);
        if (numMatch) {
            return parseInt(numMatch[1], 10) + ' ' + (MESI_MAP[numMatch[2]] || numMatch[2]);
        }
        const txtMatch = clean.match(/^(\d{1,2})\s+([a-z]+)$/);
        if (txtMatch) {
            return parseInt(txtMatch[1], 10) + ' ' + (MESI_MAP[txtMatch[2]] || txtMatch[2]);
        }
        return clean;
    }

    function estraiIntervalliDate(testo) {
        const risultati = [];
        const pattern = /(?:dal(?:la)?\s+)?((?:[a-z]?\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?)|(?:(?:prima|seconda|terza|ultima)\s+domenica\s+(?:di\s+)?(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)))\s*(?:al(?:la)?|-|–|—|fino\s+al)\s*((?:[a-z]?\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?))/gi;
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
        const regionSelect = selects.find(s => Array.from(s.options).some(o => o.text.includes('Campania') || o.text.includes('Piemonte')));
        const textareas = Array.from(document.querySelectorAll('textarea'));
        const testoEstrazione = textareas[0] || null;
        const noteTextarea = textareas[1] || null;
        const buttons = Array.from(document.querySelectorAll('button'));
        const btnEstrai = buttons.find(b => b.textContent.includes('Estrai e Compila'));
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

    function caricaPresetRegione(regioneRaw, noteTextarea) {
        const norm = (s) => s.toLowerCase().replace(/[-'’]/g, ' ').trim();
        const chiave = Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(k) === norm(regioneRaw))
            || Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(regioneRaw).includes(norm(k)));
        const preset = chiave ? CALENDARI_STANDARD_REGIONI[chiave] : null;
        if (!preset) {
            mostraCardConferma(
                '⚠️ Regione non trovata',
                regioneRaw,
                'Non è stato possibile individuare un calendario predefinito per questa selezione.',
                'Puoi comunque incollare il testo ufficiale nella casella di estrazione automatica.'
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
            'I periodi di riferimento e le note normative sono stati inseriti nei campi sottostanti. Premi il pulsante Salva in fondo alla schermata per memorizzarli in archivio.',
            '⚠️ Verifica sempre le date ufficiali sui Bollettini Ufficiali della Regione (BUR) e le eventuali ordinanze locali prima di uscire.'
        );
    }

    function isolaBloccoRegioneNelTesto(testoGrezzo, regioneSelezionata) {
        const norm = (s) => s.toLowerCase().replace(/[-'’]/g, ' ').trim();
        const tutteRegioni = Object.keys(CALENDARI_STANDARD_REGIONI);
        const righe = testoGrezzo.split(/
/);

        // Cerca intestazioni tipo "Calendario ... Regione X" o riga con nome regione
        const sezioni = [];
        let sezioneCorrente = { regione: null, righe: [] };

        for (const riga of righe) {
            const rigaTrim = riga.trim();
            const isIntestazione = /calendario|regione\s+[a-z]/i.test(rigaTrim) && rigaTrim.length < 90;
            const regTrovata = isIntestazione
                ? tutteRegioni.find(r => norm(rigaTrim).includes(norm(r)))
                : null;

            if (regTrovata) {
                if (sezioneCorrente.righe.length > 0) sezioni.push(sezioneCorrente);
                sezioneCorrente = { regione: regTrovata, righe: [riga] };
            } else {
                sezioneCorrente.righe.push(riga);
            }
        }
        if (sezioneCorrente.righe.length > 0) sezioni.push(sezioneCorrente);

        const sezioniConRegione = sezioni.filter(s => s.regione);
        if (sezioniConRegione.length === 0) {
            return { testoIsolato: testoGrezzo, regioneRilevata: regioneSelezionata };
        }

        const matchSelezionata = sezioniConRegione.find(s => norm(s.regione) === norm(regioneSelezionata));
        const scelta = matchSelezionata || sezioniConRegione[0];
        return {
            testoIsolato: scelta.righe.join('
'),
            regioneRilevata: scelta.regione
        };
    }

    function estrazioneAvanzataTesto(testoGrezzo, regionSelect, noteTextarea) {
        if (!testoGrezzo || !testoGrezzo.trim()) return;

        const regAttuale = regionSelect
            ? (regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || regionSelect.value)
            : '';

        const { testoIsolato, regioneRilevata } = isolaBloccoRegioneNelTesto(testoGrezzo, regAttuale);

        const righe = testoIsolato.split(/[
;]+/).map(r => r.trim()).filter(Boolean);
        const campiSpecie = mappaCampiSpecie();
        const noteEstratte = [];
        let ultimaSpecie = null;
        let specieAggiornate = 0;

        for (const riga of righe) {
            const specieInRiga = SINONIMI_SPECIE.filter(sp => sp.regex.test(riga));
            const intervalli = estraiIntervalliDate(riga);

            // Se la riga non è una riga di specie con calendario, controlla se contiene regole/divieti/orari
            if (specieInRiga.length === 0 && /(vietat[ao]|fermo\s+biologico|divieto|sospensione|delibera|decreto|ordinanza|tramonto|alba|settimana|consentit[ao]|24\s*ore)/i.test(riga)) {
                noteEstratte.push(riga);
            }

            if (specieInRiga.length > 0 && intervalli.length > 0) {
                const periodoUnito = intervalli.join(' / ');
                specieInRiga.forEach(sp => {
                    if (campiSpecie[sp.id]) {
                        aggiornaInputConEventi(campiSpecie[sp.id], periodoUnito);
                        specieAggiornate++;
                    }
                });
                ultimaSpecie = specieInRiga[specieInRiga.length - 1];
            } else if (specieInRiga.length > 0) {
                ultimaSpecie = specieInRiga[0];
            } else if (intervalli.length > 0 && ultimaSpecie) {
                if (campiSpecie[ultimaSpecie.id]) {
                    aggiornaInputConEventi(campiSpecie[ultimaSpecie.id], intervalli.join(' / '));
                    specieAggiornate++;
                }
                ultimaSpecie = null;
            }
        }

        // Aggiunge automaticamente la regola oraria regionale se non già presente nelle note estratte
        const isLombardia = /lombardia/i.test(regioneRilevata || regAttuale);
        const regolaOraria = isLombardia ? ORARIO_LOMBARDIA : ORARIO_STANDARD;
        const testoNoteCompleto = noteEstratte.join(' ');
        if (!/(tramonto|alba|24\s*ore)/i.test(testoNoteCompleto)) {
            noteEstratte.push(regolaOraria);
        }

        // Compila automaticamente la seconda casella Note (lasciandola libera per aggiunte dell'utente)
        if (noteTextarea && noteEstratte.length > 0) {
            aggiornaInputConEventi(noteTextarea, noteEstratte.join('
'));
        }

        mostraCardConferma(
            '🔍 Estrazione Completata',
            (regioneRilevata ? 'Regione ' + regioneRilevata + ' — ' : '') + specieAggiornate + ' specie estratte',
            'Date, divieti, fermi biologici e fasce orarie sono stati estratti automaticamente dal testo e compilati nei relativi campi (puoi aggiungere tue note personali nel riquadro Note).',
            '⚠️ Ricorda di premere Salva in fondo alla pagina e di verificare sempre i Bollettini Ufficiali della Regione (BUR).'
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

        // 2. Avviso fisso di verifica sulle fonti ufficiali
        const disclaimerBox = document.createElement('div');
        disclaimerBox.id = 'banner-verifica-fonti-ufficiali';
        disclaimerBox.style.cssText = 'margin-top:10px; padding:10px 12px; background:#1b291e; border:1px solid #2f4534; border-left:3px solid #eab308; border-radius:10px; font-size:0.82rem; line-height:1.45; color:#d1d5db;';
        disclaimerBox.innerHTML = '<strong style="color:#eab308;">⚠️ Verifica Fonti Ufficiali:</strong> Le date precompilate sono indicative e basate sulle leggi regionali di riferimento. Prima di uscire, verifica sempre modifiche, fermi biologici o delibere sui <strong>Bollettini Ufficiali della Regione (BUR)</strong> e premi <strong>Salva</strong>.';
        regionSelect.parentElement.appendChild(disclaimerBox);

        // 3. Aggancia estrazione intelligente al tasto "Estrai e Compila Date"
        if (btnEstrai && testoEstrazione && !btnEstrai._smartParserHooked) {
            btnEstrai._smartParserHooked = true;
            btnEstrai.addEventListener('click', () => {
                setTimeout(() => estrazioneAvanzataTesto(testoEstrazione.value, regionSelect, noteTextarea), 60);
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
