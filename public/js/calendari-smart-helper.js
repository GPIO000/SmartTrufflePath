// =========================================================================
// [MODULO ESTERNO] Calendari 20 Regioni + Autocorrezione + Sintesi Intelligente Note
// =========================================================================
(function initCalendariSmartHelper() {
    const CALENDARI_STANDARD_REGIONI = {
        'Abruzzo': {
            note: 'L.R. Abruzzo 21/12/2012 n. 66 e s.m.i.\n⛔ Fermo biologico: 1-30 settembre e 1-31 maggio.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: {
                0: '1 ottobre - 15 gennaio',
                1: '15 novembre - 15 marzo',
                2: '1 ottobre - 31 dicembre',
                3: '15 novembre - 15 marzo',
                4: '15 novembre - 15 marzo',
                5: '1 giugno - 31 agosto / 1 ottobre - 31 dicembre',
                6: '1 ottobre - 15 marzo',
                7: '15 gennaio - 15 aprile',
                8: '1 ottobre - 31 gennaio'
            }
        },
        'Basilicata': {
            note: 'L.R. Basilicata 27/03/1995 n. 35 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Calabria 26/11/2001 n. 30 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Campania 20/06/2006 n. 13 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: {
                0: '1 ottobre - 31 dicembre',
                1: '15 novembre - 15 marzo',
                2: '1 settembre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '1 novembre - 15 marzo',
                5: '1 maggio - 30 novembre',
                6: '1 ottobre - 31 dicembre',
                7: '1 gennaio - 30 aprile',
                8: '1 settembre - 15 aprile'
            }
        },
        'Emilia-Romagna': {
            note: 'L.R. Emilia-Romagna 02/09/1991 n. 24 e s.m.i. - Date differenziate tra pianura e collina/montagna.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Friuli-Venezia Giulia 16/08/1999 n. 23 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Lazio 16/12/1988 n. 82 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Liguria 01/05/1995 n. 38 e s.m.i.\n⛔ Fermo biologico: 1-30 settembre e 1-31 maggio.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Lombardia 05/12/2008 n. 31 e s.m.i.\n🕒 Orario consentito: raccolta permessa nelle 24 ore giornaliere.',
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
            note: 'L.R. Marche 06/10/1987 n. 34 e s.m.i.\n⛔ Fermo biologico: mesi di maggio e settembre.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Molise 27/05/2005 n. 24 e s.m.i.\n⛔ Divieto di raccolta nei mesi di aprile e settembre.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
            specie: {
                0: '1 ottobre - 15 gennaio',
                1: '15 novembre - 15 marzo',
                2: '15 ottobre - 31 dicembre',
                3: '1 gennaio - 15 marzo',
                4: '1 dicembre - 15 marzo',
                5: '10 maggio - 31 agosto',
                6: '15 ottobre - 31 dicembre',
                7: '15 gennaio - 31 marzo',
                8: '15 ottobre - 31 gennaio'
            }
        },
        'Piemonte': {
            note: 'L.R. Piemonte 25/06/2008 n. 16 e s.m.i.\n⛔ Fermo biologico: 1-31 maggio e 1-20 settembre.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Puglia 25/08/2003 n. 13 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'Normativa quadro nazionale (L. 752/1985) e prescrizioni forestali Sardegna.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Sicilia 29/12/2020 n. 35 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Toscana 11/04/1995 n. 50 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.P. Trento e Bolzano: verificare i divieti specifici di raccolta vigenti nelle singole Province Autonome.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Umbria 28/02/1994 n. 6 e s.m.i.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
        'Valle d\'Aosta': {
            note: 'Normativa quadro nazionale L. 752/1985 e regolamenti forestali Valle d\'Aosta.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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
            note: 'L.R. Veneto 28/06/1988 n. 30 e s.m.i.\n⛔ Fermo biologico: 1-31 maggio e 1-30 settembre.\n🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.',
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

    // Mappatura ID reali dell'app (0..8)
    const SINONIMI_SPECIE = [
        { id: 0, regex: /(magna[a-z]*|bianco\s+pregiato|tartufo\s+bianco(?!\s+invernale)|d'alba)/i },
        { id: 1, regex: /(melanosporum|nero\s+pregiato|di\s+norcia|di\s+spoleto)/i },
        { id: 2, regex: /(macrosporum|nero\s+liscio)/i },
        { id: 3, regex: /(brumale(?!.*mosch?atum)|nero\s+d'inverno|trifola\s+nera)/i },
        { id: 4, regex: /(mosch?atum|moscato)/i },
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

    const NOMI_MESI_ORDINATI = [
        'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
        'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'
    ];

    function mostraCardConfermaApp(titolo, sottotitolo, messaggio) {
        const prev = document.getElementById('smarttruffle-calendari-confirm-overlay');
        if (prev) prev.remove();

        const overlay = document.createElement('div');
        overlay.id = 'smarttruffle-calendari-confirm-overlay';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            'background:rgba(0, 0, 0, 0.78)',
            'z-index:9999',
            'display:flex',
            'align-items:center',
            'justify-content:center',
            'padding:20px'
        ].join(';');

        const card = document.createElement('div');
        card.style.cssText = [
            'background:#1b291e',
            'color:#e5e7eb',
            'border:1px solid #2f4534',
            'border-radius:18px',
            'max-width:400px',
            'width:100%',
            'padding:24px 22px',
            'box-shadow:0 14px 35px rgba(0, 0, 0, 0.65)',
            'font-family:sans-serif'
        ].join(';');

        card.innerHTML = [
            '<div style="font-size:1.25rem; font-weight:800; color:#eab308; line-height:1.25; margin-bottom:10px;">' + titolo + '</div>',
            '<div style="font-size:1.02rem; font-weight:700; color:#f9fafb; margin-bottom:10px;">' + sottotitolo + '</div>',
            '<div style="font-size:0.95rem; line-height:1.5; color:#d1d5db; margin-bottom:22px; white-space:pre-line;">' + messaggio + '</div>',
            '<button id="btn-chiudi-card-calendari" type="button" style="width:100%; padding:13px; background:#22c55e; color:#ffffff; border:none; border-radius:12px; font-size:1.02rem; font-weight:700; cursor:pointer; box-shadow:0 4px 12px rgba(34, 197, 94, 0.3);">Ho capito</button>'
        ].join('');

        overlay.appendChild(card);
        document.body.appendChild(overlay);
        document.getElementById('btn-chiudi-card-calendari').addEventListener('click', () => overlay.remove());
    }

    // Autocorrezione e uniformazione intelligente del testo incollato
    function uniformaTestoIncollato(testo) {
        if (!testo) return '';
        let righe = testo.replace(/[\u2018\u2019]/g, '\'').replace(/[\u2013\u2014]/g, '-').split(/\r?\n/);

        righe = righe.map((r) => {
            let s = r.replace(/\s+/g, ' ').trim();
            if (!s) return '';

            // Rimuove righe spazzatura isolate (es. "ikmmm" senza spazi, numeri o punteggiatura)
            if (/^[a-z]{3,12}$/i.test(s) && !/(abruzzo|basilicata|calabria|campania|lazio|liguria|lombardia|marche|molise|piemonte|puglia|sardegna|sicilia|toscana|umbria|veneto|tuber|tartufo)/i.test(s)) {
                return '';
            }

            // Corregge refusi comuni sui nomi scientifici e abbreviazioni
            s = s.replace(/\b(?:Tub|T)\.\s*(magnatum|melanosporum|macrosporum|brumale|aestivum|uncinatum|borchii|albidum|mesentericum)/gi, 'Tuber $1');
            s = s.replace(/\bTuber\s+mam+[a-z]*gnatum\b/gi, 'Tuber magnatum');
            s = s.replace(/\bmoscatum\b/gi, 'moschatum');

            // Pulisce refusi attaccati alle cifre delle date (es. "m15 gennaio" -> "15 gennaio", "1° ottobre" -> "1 ottobre")
            s = s.replace(/\b[a-zA-Z](\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b/gi, '$1 $2');
            s = s.replace(/(\d{1,2})°/g, '$1');

            return s;
        }).filter(Boolean);

        return righe.join('\n');
    }

    function normalizzaSingolaData(token) {
        const clean = token.replace(/°/g, '').replace(/\./g, ' ').replace(/^[a-zA-Z](?=\d)/, '').trim().toLowerCase();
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
        const pattern = /(?:dal(?:la)?\s+)?((?:\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?)|(?:(?:prima|seconda|terza|ultima)\s+domenica\s+(?:di\s+)?(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)))\s*(?:al(?:la)?|-|fino\s+al)\s*((?:\d{1,2}[°]?\s*(?:\/|\s|\.)\s*(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|sett?|ott|nov|dic|\d{1,2})\.?))/gi;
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

    function isLombardia(regioneNome) {
        return /lombardia/i.test(regioneNome || '');
    }

    function estraiBloccoRegioneDalTesto(testoCompleto, regionSelect) {
        const righe = testoCompleto.split(/\n+/);
        const intestazioni = [];
        const nomiRegioni = Object.keys(CALENDARI_STANDARD_REGIONI);

        righe.forEach((riga, idx) => {
            if (/calendario.*regione|regione\s+[a-z]/i.test(riga) && riga.length < 95) {
                const trovata = nomiRegioni.find(reg => riga.toLowerCase().includes(reg.toLowerCase()));
                if (trovata) intestazioni.push({ idx, regione: trovata });
            }
        });

        if (intestazioni.length === 0) return { testoFiltrato: testoCompleto, regioneRilevata: null };

        const regAttuale = regionSelect ? (regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || '') : '';
        let scelta = intestazioni.find(h => regAttuale.toLowerCase().includes(h.regione.toLowerCase()));
        if (!scelta) scelta = intestazioni[0];

        if (regionSelect && scelta) {
            const optIdx = Array.from(regionSelect.options).findIndex(o => o.text.toLowerCase().includes(scelta.regione.toLowerCase()));
            if (optIdx >= 0 && regionSelect.selectedIndex !== optIdx) {
                regionSelect.selectedIndex = optIdx;
                regionSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }

        const posInLista = intestazioni.indexOf(scelta);
        const start = scelta.idx;
        const end = posInLista + 1 < intestazioni.length ? intestazioni[posInLista + 1].idx : righe.length;
        return {
            testoFiltrato: righe.slice(start, end).join('\n'),
            regioneRilevata: scelta.regione
        };
    }

    // Analisi intelligente delle note: estrae concetti distinti senza alcuna ripetizione
    function sintetizzaNoteSenzaDuplicati(righeNormative, regAttuale) {
        const mesiVietati = new Set();
        let fermoDettagliato = null;
        let giorniSettimanali = null;
        const altreClausole = [];
        const visteNormalizzate = new Set();

        const normTesto = (s) => s.toLowerCase()
            .replace(/[^\wàèéìòù\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        for (const riga of righeNormative) {
            const low = riga.toLowerCase();

            // 1. Analisi semantica divieti / fermo biologico
            if (/(vietat[ao]|fermo\s+biologico|sospes[ao])/i.test(low)) {
                // Cerca mesi espliciti vietati (es. "vietata nei mesi di aprile e settembre")
                NOMI_MESI_ORDINATI.forEach((m) => {
                    if (new RegExp('\\b' + m + '\\b', 'i').test(low)) {
                        mesiVietati.add(m);
                    }
                });
                // Se ci sono intervalli specifici di fermo (es. "1-20 settembre"), conserva il dettaglio
                if (/\d{1,2}\s*-\s*\d{1,2}\s+(?:maggio|settembre|aprile)/i.test(low)) {
                    fermoDettagliato = riga.replace(/^[•\-*\s]+/, '').trim();
                }
            }

            // 2. Analisi semantica giorni della settimana
            if (/(intera\s+settimana|tutti\s+i\s+giorni|giorni\s+consentiti|luned[ìi]|marted[ìi]|mercoled[ìi]|gioved[ìi]|venerd[ìi]|sabato|domenica)/i.test(low) && !/(ultima|seconda|prima)\s+domenica/i.test(low)) {
                if (/intera\s+settimana|tutti\s+i\s+giorni/i.test(low)) {
                    giorniSettimanali = '📅 Giorni consentiti: tutta la settimana.';
                } else {
                    giorniSettimanali = '📅 ' + riga.replace(/^[•\-*\s]+/, '').trim();
                }
            }

            // 3. Altre disposizioni specifiche (es. tesserino, cani, aree protette, ordinanze) che non parlano solo di orari alba/tramonto o mesi già estratti
            const soloOrarioAlbaTramonto = /(alba|tramonto|24\s*ore)/i.test(low) && !/(delibera|decreto|ordinanza|tesserino|cani|parco|riserva)/i.test(low);
            const soloFermoSettimana = /(vietat[ao]|fermo\s+biologico|intera\s+settimana|tutti\s+i\s+giorni)/i.test(low) && !/(delibera|decreto|ordinanza|tesserino|cani|parco|riserva)/i.test(low);

            if (!soloOrarioAlbaTramonto && !soloFermoSettimana) {
                const pulita = riga.replace(/^[•\-*\s]+/, '').trim();
                const chiave = normTesto(pulita);
                if (chiave.length > 8 && !visteNormalizzate.has(chiave)) {
                    visteNormalizzate.add(chiave);
                    altreClausole.push('📜 ' + pulita);
                }
            }
        }

        const output = [];

        // Aggiunge in cima eventuale riferimento legge regionale del preset se presente
        const chiaveReg = Object.keys(CALENDARI_STANDARD_REGIONI).find(k => regAttuale.toLowerCase().includes(k.toLowerCase()));
        if (chiaveReg) {
            const primaRigaPreset = CALENDARI_STANDARD_REGIONI[chiaveReg].note.split('\n')[0];
            if (primaRigaPreset) output.push(primaRigaPreset);
        }

        // Fermo biologico deduplicato
        if (fermoDettagliato) {
            output.push('⛔ ' + fermoDettagliato);
        } else if (mesiVietati.size > 0) {
            const listaMesi = Array.from(mesiVietati);
            output.push('⛔ Fermo biologico / divieto di raccolta nei mesi di: ' + listaMesi.join(', ') + '.');
        }

        // Giorni settimanali deduplicati
        if (giorniSettimanali) {
            output.push(giorniSettimanali);
        }

        // Eventuali altre clausole normative uniche
        altreClausole.forEach(c => output.push(c));

        // Regola oraria univoca per la Regione (senza mai duplicarla)
        if (isLombardia(regAttuale)) {
            output.push('🕒 Orario consentito: raccolta permessa nelle 24 ore giornaliere.');
        } else {
            output.push('🌅 Orario consentito: da 1 ora prima dell\'alba a 1 ora dopo il tramonto.');
        }

        // Deduplica finale di sicurezza su ogni riga generata
        const righeUniche = [];
        const checkSet = new Set();
        for (const line of output) {
            const k = normTesto(line);
            if (!checkSet.has(k)) {
                checkSet.add(k);
                righeUniche.push(line);
            }
        }

        return righeUniche.join('\n');
    }

    function caricaPresetRegione(regioneRaw, noteTextarea) {
        const norm = (s) => s.toLowerCase().replace(/[-']/g, ' ').trim();
        const chiave = Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(k) === norm(regioneRaw))
            || Object.keys(CALENDARI_STANDARD_REGIONI).find(k => norm(regioneRaw).includes(norm(k)));
        const preset = chiave ? CALENDARI_STANDARD_REGIONI[chiave] : null;
        if (!preset) {
            mostraCardConfermaApp('⚠️ Regione non trovata', regioneRaw, 'Impossibile trovare il calendario standard per questa regione.');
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
        mostraCardConfermaApp(
            '✅ Calendario Precompilato',
            'Regione ' + chiave + ' (' + compilati + ' specie)',
            'Le date standard e gli orari regionali sono stati inseriti.\n\nVerifica sempre eventuali delibere o fermi biologici sui Bollettini Ufficiali della Regione (BUR) e premi Salva in fondo alla pagina.'
        );
    }

    function estrazioneAvanzataTesto(testoEstrazioneEl, noteTextarea, regionSelect) {
        if (!testoEstrazioneEl || !testoEstrazioneEl.value.trim()) return;

        // 1. Uniformazione e autocorrezione automatica direttamente nella prima casella
        const testoUniformato = uniformaTestoIncollato(testoEstrazioneEl.value);
        if (testoUniformato !== testoEstrazioneEl.value) {
            aggiornaInputConEventi(testoEstrazioneEl, testoUniformato);
        }

        // 2. Isola la regione selezionata se il testo ne contiene multiple
        const { testoFiltrato, regioneRilevata } = estraiBloccoRegioneDalTesto(testoUniformato, regionSelect);
        const regAttuale = regioneRilevata || (regionSelect ? (regionSelect.options[regionSelect.selectedIndex]?.text?.trim() || '') : '');

        const righe = testoFiltrato.split(/[\n;]+/).map(r => r.trim()).filter(Boolean);
        const campiSpecie = mappaCampiSpecie();
        const righeNormative = [];
        let ultimaSpecie = null;
        let specieCompilate = 0;

        for (const riga of righe) {
            const specieInRiga = SINONIMI_SPECIE.filter(sp => sp.regex.test(riga));
            const intervalli = estraiIntervalliDate(riga);
            const isRigaSpecie = specieInRiga.length > 0 || /^\s*Tuber\b/i.test(riga);

            if (isRigaSpecie && intervalli.length > 0) {
                const periodoUnito = intervalli.join(' / ');
                specieInRiga.forEach(sp => {
                    if (campiSpecie[sp.id]) {
                        aggiornaInputConEventi(campiSpecie[sp.id], periodoUnito);
                        specieCompilate++;
                    }
                });
                ultimaSpecie = specieInRiga.length > 0 ? specieInRiga[specieInRiga.length - 1] : null;
            } else if (isRigaSpecie) {
                ultimaSpecie = specieInRiga.length > 0 ? specieInRiga[0] : null;
            } else if (intervalli.length > 0 && ultimaSpecie) {
                if (campiSpecie[ultimaSpecie.id]) {
                    aggiornaInputConEventi(campiSpecie[ultimaSpecie.id], intervalli.join(' / '));
                    specieCompilate++;
                }
                ultimaSpecie = null;
            } else if (!isRigaSpecie && !/calendario\s+di\s+raccolta/i.test(riga)) {
                // Solo frasi non-specie vengono passate all'analizzatore intelligente delle note
                if (/(fermo\s+biologico|vietat[ao]|divieto|sospes[ao]|delibera|decreto|ordinanza|tramonto|alba|settimana|giorni|tesserino|cani|parco|riserva|24\s*ore)/i.test(riga)) {
                    righeNormative.push(riga);
                }
            }
        }

        // 3. Genera Note sintetizzate e deduplicate nella seconda casella
        if (noteTextarea) {
            const noteSintetizzate = sintetizzaNoteSenzaDuplicati(righeNormative, regAttuale);
            aggiornaInputConEventi(noteTextarea, noteSintetizzate);
        }

        mostraCardConfermaApp(
            '✅ Estrazione Completata',
            (regAttuale ? 'Regione ' + regAttuale + ' - ' : '') + specieCompilate + ' specie aggiornate',
            'Testo uniformato, date compilate e note sintetizzate senza ripetizioni.\n\nControlla i campi e premi Salva in fondo alla schermata.'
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

        // 2. Avvertenza verifica fonti ufficiali
        const disclaimerBox = document.createElement('div');
        disclaimerBox.id = 'box-avviso-fonti-ufficiali';
        disclaimerBox.style.cssText = 'margin-top:8px; padding:9px 11px; background:rgba(245, 158, 11, 0.14); border:1px solid rgba(245, 158, 11, 0.45); border-radius:9px; font-size:0.79rem; line-height:1.4; color:#fcd34d;';
        disclaimerBox.innerHTML = '<strong>⚠️ Verifica Fonti Ufficiali:</strong> Le date precompilate sono basate sulle leggi regionali di riferimento. Prima di uscire, verifica sempre eventuali modifiche o fermi biologici sui <strong>Bollettini Ufficiali della Regione (BUR)</strong> e premi <strong>Salva</strong>.';
        regionSelect.parentElement.appendChild(disclaimerBox);

        // 3. Aggancia autocorrezione + estrazione + sintesi note al tasto "Estrai e Compila Date"
        if (btnEstrai && testoEstrazione && !btnEstrai._smartParserHooked) {
            btnEstrai._smartParserHooked = true;
            btnEstrai.addEventListener('click', (e) => {
                e.stopImmediatePropagation();
                e.preventDefault();
                estrazioneAvanzataTesto(testoEstrazione, noteTextarea, regionSelect);
            }, true);
        }
    }

    const observer = new MutationObserver(() => {
        if (document.body.textContent.includes('Archivio Date per Regione')) {
            iniettaControlliUI();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
