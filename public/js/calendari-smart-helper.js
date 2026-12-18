// =========================================================================
// [MODULO ESTERNO] Calendari Tutte le Regioni Italiane + Parser Tollerante
// Mappatura ID Specie verificata su Smart Truffle Path:
// 0: Tuber magnatum Pico (Bianco pregiato)
// 1: Tuber melanosporum Vitt. (Nero pregiato / di Norcia)
// 2: Tuber macrosporum Vitt. (Nero liscio)
// 3: Tuber brumale Vitt. (Nero d'inverno)
// 4: Tuber brumale var. moschatum De Ferry (Moscato)
// 5: Tuber aestivum Vitt. (Estivo o scorzone)
// 6: Tuber uncinatum Chatin (Uncinato)
// 7: Tuber borchii Vitt. / T. albidum Pico (Bianchetto o marzuolo)
// 8: Tuber mesentericum Vitt. (Nero di Bagnoli Irpino / ordinario)
// =========================================================================
(function initCalendariSmartHelper() {
    const CALENDARI_STANDARD_REGIONI = {
        'Abruzzo': {
            note: 'Rif. L.R. Abruzzo 21/12/2012 n. 66 e s.m.i. - Fermo biologico: 1-30 settembre e 1-31 maggio.',
            specie: {
                0: '1 ottobre - 15 gennaio',
                1: '15 novembre - 15 marzo',
                2: '1 ottobre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 ottobre - 31 gennaio'
            }
        },
        'Basilicata': {
            note: 'Rif. L.R. Basilicata 27/03/1995 n. 35 e s.m.i. - Verificare eventuali ordinanze regionali annuali.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Calabria': {
            note: 'Rif. L.R. Calabria 26/11/2001 n. 30 e s.m.i. - Controllare regolamenti delle aree protette.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Campania': {
            note: 'Rif. L.R. Campania 20/06/2006 n. 13 e s.m.i. - Verificare ordinanze comunali o fermo biologico.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '1 dicembre - 15 marzo',
                2: '1 ottobre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '1 gennaio - 15 marzo',
                5: '1 giugno - 31 agosto',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 novembre - 15 marzo'
            }
        },
        'Emilia-Romagna': {
            note: 'Rif. L.R. Emilia-Romagna 02/09/1991 n. 24 e s.m.i. - Date differenziate tra pianura e collina/montagna.',
            specie: {
                0: '15 settembre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Friuli-Venezia Giulia': {
            note: 'Rif. L.R. Friuli-Venezia Giulia 16/08/1999 n. 23 e s.m.i. - Verificare disposizioni forestali locali.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Lazio': {
            note: "Rif. L.R. Lazio 16/12/1988 n. 82 e s.m.i. - Divieto di raccolta notturna (1h dopo tramonto - 1h prima alba).",
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 31 agosto',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Liguria': {
            note: 'Rif. L.R. Liguria 01/05/1995 n. 38 e s.m.i. - Verificare fermo biologico primaverile/autunnale.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Lombardia': {
            note: 'Rif. L.R. Lombardia 05/12/2008 n. 31 e s.m.i. - Verificare delibere provinciali o di parco.',
            specie: {
                0: '1 ottobre - 31 gennaio',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Marche': {
            note: 'Rif. L.R. Marche 06/10/1987 n. 34 e s.m.i. - Verificare fermo biologico di maggio e settembre.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '1 dicembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 15 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Molise': {
            note: 'Rif. L.R. Molise 27/05/2005 n. 24 e s.m.i. - Controllare aggiornamenti annuali del calendario regionale.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 31 agosto / 1 ottobre - 31 dicembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Piemonte': {
            note: 'Rif. L.R. Piemonte 25/06/2008 n. 16 e s.m.i. - Fermo biologico: 1-31 maggio e 1-20 settembre.',
            specie: {
                0: '21 settembre - 31 gennaio',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Puglia': {
            note: 'Rif. L.R. Puglia 25/08/2003 n. 13 e s.m.i. - Verificare divieti nelle aree forestali demaniali.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Sardegna': {
            note: 'Rif. Normativa quadro nazionale (L. 752/1985) e prescrizioni forestali regionali Sardegna.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Sicilia': {
            note: 'Rif. L.R. Sicilia 29/12/2020 n. 35 e s.m.i. - Verificare regolamenti delle riserve naturali.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Toscana': {
            note: 'Rif. L.R. Toscana 11/04/1995 n. 50 e s.m.i. - Raccolta consentita nelle 24 ore.',
            specie: {
                0: '10 settembre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '10 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Trentino-Alto Adige': {
            note: 'Rif. L.P. Trento e Bolzano: verificare i divieti specifici di raccolta vigenti nelle singole Province Autonome.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Umbria': {
            note: 'Rif. L.R. Umbria 28/02/1994 n. 6 e s.m.i. - Rispettare le fasce orarie giornaliere tabellate.',
            specie: {
                0: 'ultima domenica settembre - 31 dicembre',
                1: '1 dicembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: 'seconda domenica giugno - 31 agosto',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 15 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        "Valle d'Aosta": {
            note: "Rif. Normativa quadro nazionale L. 752/1985 e regolamenti regionali forestali Valle d'Aosta.",
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        },
        'Veneto': {
            note: 'Rif. L.R. Veneto 28/06/1988 n. 30 e s.m.i. - Verificare fermo biologico di maggio e settembre.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 31 agosto / 1 ottobre - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '15 gennaio - 30 aprile',
                8: '1 settembre - 31 gennaio'
            }
        }
    };

    const SINONIMI_SPECIE = [
        { id: 0, regex: /(magnatum|bianco\s+pregiato|tartufo\s+bianco(?!\s+invernale)|d'alba)/i },
        { id: 1, regex: /(melanosporum|nero\s+pregiato|di\s+norcia|di\s+spoleto)/i },
        { id: 2, regex: /(macrosporum|nero\s+liscio)/i },
        { id: 3, regex: /(brumale(?!.*moschatum)|nero\s+d'inverno|trifola\s+nera)/i },
        { id: 4, regex: /(moschatum|moscato)/i },
        { id: 5, regex: /(aestivum(?!.*uncinatum)|scorzone|estivo)/i },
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

    const QUICK_NOTE_CHIPS = [
        '⛔ Fermo biologico attivo',
        "🌅 Solo da 1h prima dell'alba a 1h dopo il tramonto",
        '🌲 Divieto nelle Zone A / Riserva Integrale Parco',
        '📜 Verificare ordinanza sindacale locale'
    ];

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
        const norm = (s) => s.toLowerCase().replace(/[-']/g, ' ').trim();
        const chiave = Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(k) === norm(regioneRaw))
            || Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(regioneRaw).includes(norm(k)));
        const preset = chiave ? CALENDARI_STANDARD_REGIONI[chiave] : null;
        if (!preset) {
            alert('Regione "' + regioneRaw + '" non trovata nei preset.');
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
        alert('Calendario ' + chiave + ' precompilato (' + compilati + ' specie).\n\nATTENZIONE: Verifica sempre le date sui Bollettini Ufficiali della Regione (BUR) prima di uscire e premi Salva in fondo alla pagina.');
    }

    function estrazioneAvanzataTesto(testoGrezzo, noteTextarea) {
        if (!testoGrezzo || !testoGrezzo.trim()) return;
        const righe = testoGrezzo.split(/[\n;]+/).map(r => r.trim()).filter(Boolean);
        const campiSpecie = mappaCampiSpecie();
        const noteEstratte = [];
        let ultimaSpecie = null;

        for (const riga of righe) {
            if (/(fermo\s+biologico|divieto|sospensione|delibera|decreto|ordinanza|tramonto|alba)/i.test(riga)) {
                noteEstratte.push(riga);
            }
            const specieInRiga = SINONIMI_SPECIE.filter(sp => sp.regex.test(riga));
            const intervalli = estraiIntervalliDate(riga);

            if (specieInRiga.length > 0 && intervalli.length > 0) {
                const periodoUnito = intervalli.join(' / ');
                specieInRiga.forEach(sp => {
                    if (campiSpecie[sp.id]) aggiornaInputConEventi(campiSpecie[sp.id], periodoUnito);
                });
                ultimaSpecie = specieInRiga[specieInRiga.length - 1];
            } else if (specieInRiga.length > 0) {
                ultimaSpecie = specieInRiga[0];
            } else if (intervalli.length > 0 && ultimaSpecie) {
                if (campiSpecie[ultimaSpecie.id]) {
                    aggiornaInputConEventi(campiSpecie[ultimaSpecie.id], intervalli.join(' / '));
                }
                ultimaSpecie = null;
            }
        }

        if (noteEstratte.length > 0 && noteTextarea) {
            const attuale = noteTextarea.value.trim();
            const nuove = noteEstratte.join('\n');
            if (!attuale.includes(nuove)) {
                aggiornaInputConEventi(noteTextarea, attuale ? (attuale + '\n' + nuove) : nuove);
            }
        }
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

        // 2. Avvertenza visibile verifica fonti ufficiali
        const avvisoUfficiale = document.createElement('div');
        avvisoUfficiale.id = 'avviso-verifica-fonti-ufficiali';
        avvisoUfficiale.style.cssText = 'margin-top:8px; padding:9px 11px; background:rgba(245, 158, 11, 0.14); border:1px solid rgba(245, 158, 11, 0.5); border-radius:8px; color:#fde68a; font-size:0.78rem; line-height:1.4;';
        avvisoUfficiale.innerHTML = '<strong>⚠️ Verifica Fonti Ufficiali:</strong> Le date precompilate hanno valore puramente indicativo. Prima di uscire, verifica sempre eventuali modifiche, fermi biologici o delibere sui <em>Bollettini Ufficiali della Regione (BUR)</em>.';
        regionSelect.parentElement.appendChild(avvisoUfficiale);

        // 3. Aggancia parser avanzato al tasto "Estrai e Compila Date"
        if (btnEstrai && testoEstrazione && !btnEstrai._smartParserHooked) {
            btnEstrai._smartParserHooked = true;
            btnEstrai.addEventListener('click', () => {
                setTimeout(() => estrazioneAvanzataTesto(testoEstrazione.value, noteTextarea), 60);
            });
        }

        // 4. Chip rapidi per le Note & Fermi Biologici
        if (noteTextarea && !document.getElementById('quick-chips-note-regionali')) {
            const chipsWrap = document.createElement('div');
            chipsWrap.id = 'quick-chips-note-regionali';
            chipsWrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;';
            QUICK_NOTE_CHIPS.forEach((testoChip) => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.textContent = '+ ' + testoChip;
                chip.style.cssText = 'background:#1f2937; color:#d1d5db; border:1px solid #374151; border-radius:8px; padding:6px 9px; font-size:0.75rem; cursor:pointer;';
                chip.addEventListener('click', () => {
                    const curr = noteTextarea.value.trim();
                    if (!curr.includes(testoChip)) {
                        aggiornaInputConEventi(noteTextarea, curr ? (curr + '\n' + testoChip) : testoChip);
                    }
                });
                chipsWrap.appendChild(chip);
            });
            noteTextarea.parentElement.appendChild(chipsWrap);
        }
    }

    const observer = new MutationObserver(() => {
        if (document.body.textContent.includes('Archivio Date per Regione')) {
            iniettaControlliUI();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
