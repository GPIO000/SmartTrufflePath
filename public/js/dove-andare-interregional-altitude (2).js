/**
 * SmartTrufflePath - Estensione Inter-Regionale & Forbice Altimetrica 500 m per Dove Andare Oggi
 * Si integra in coda a forecast-harvest-sync.js e dove-andare-harvest-bridge.js.
 *
 * Regole ecologiche e territoriali implementate:
 * 1. Pallino Verde (alta >= 65): riservato ESCLUSIVAMENTE a:
 *    - POI/punti con ritrovamenti reali diretti della stessa specie, OPPURE
 *    - Macro-aree/comprensori dello STESSO territorio (stessa provincia) o di province CONFINANTI
 *      con le stesse caratteristiche ecologiche/altimetriche (scarto <= 300 m, quota <= maxAlt).
 *    Le aree compatibili piu' lontane (non confinanti) o con scarto 301-500 m ricevono al massimo
 *    il Pallino Giallo (media, 40-64).
 * 2. Profilo idrico specie-specifico (no dicitura generica "terreno asciutto"):
 *    - Specie igrofile/mesofile (T. magnatum, T. macrosporum, T. mesentericum): richiedono suolo fresco/umido.
 *    - Specie xero-tolleranti/drenanti (T. aestivum, T. melanosporum, T. borchii, T. brumale):
 *      tollerano terreni piu' asciutti e ben drenati, soffrendo invece i ristagni idrici.
 *    Aggiorna anche la legenda in cima a Dove Andare Oggi.
 */
(function () {
  'use strict';

  const ALTITUDE_MAP_KEY = 'smarttruffle_luoghi_altitudini';
  const FORECAST_CUSTOM_ALT_KEY = 'smarttruffle_forecast_custom_altitudes';
  const EXT_STYLE_ID = 'st-interregional-altitude-ext-style';

  const SPECIES_ECOLOGY = [
    {
      id: 0,
      token: '[Tartufo Bianco Pregiato]',
      legacy: ['[Tartufo Bianco]', 'BP'],
      name: 'Bianco Pregiato (T. magnatum)',
      maxAlt: 850,
      keys: ['magnatum', 'bianco pregiato', 'tartufo bianco'],
      rainOpt: [35, 95],
      soilOpt: [0.22, 0.38],
      tempOpt: [6, 16],
      moistureProfile: 'igrofilo',
      dryWarning: 'deficit idrico nel suolo (specie esigente di freschezza)'
    },
    {
      id: 1,
      token: '[Tartufo Nero Pregiato]',
      legacy: ['[Tartufo Nero]', 'NP'],
      name: 'Nero Pregiato (T. melanosporum)',
      maxAlt: 1250,
      keys: ['melanosporum', 'nero pregiato', 'norcia'],
      rainOpt: [25, 75],
      soilOpt: [0.15, 0.29],
      tempOpt: [4, 14],
      moistureProfile: 'drenante',
      dryWarning: 'stress idrico o ristagno eccessivo (richiede suolo calcareo ben drenato)'
    },
    {
      id: 2,
      token: '[Tartufo Nero Liscio]',
      legacy: ['NL'],
      name: 'Nero Liscio (T. macrosporum)',
      maxAlt: 1000,
      keys: ['macrosporum', 'nero liscio'],
      rainOpt: [35, 90],
      soilOpt: [0.22, 0.37],
      tempOpt: [8, 18],
      moistureProfile: 'igrofilo',
      dryWarning: 'suolo poco fresco (predilige fondovalle umidi)'
    },
    {
      id: 3,
      token: '[Tartufo Nero Brumale]',
      legacy: ['BR'],
      name: 'Brumale (T. brumale)',
      maxAlt: 1600,
      keys: ['brumale', 'moscatuto'],
      rainOpt: [30, 85],
      soilOpt: [0.18, 0.34],
      tempOpt: [3, 13],
      moistureProfile: 'mesofilo',
      dryWarning: 'umidita' del suolo fuori fascia ottimale'
    },
    {
      id: 4,
      token: '[Tartufo Brumale Moscato]',
      legacy: ['MO'],
      name: 'Brumale Moscato (T. brumale moschatum)',
      maxAlt: 1600,
      keys: ['moschatum', 'moscato'],
      rainOpt: [30, 85],
      soilOpt: [0.18, 0.34],
      tempOpt: [3, 13],
      moistureProfile: 'mesofilo',
      dryWarning: 'umidita' del suolo fuori fascia ottimale'
    },
    {
      id: 5,
      token: '[Tartufo Scorzone]',
      legacy: ['SE'],
      name: 'Scorzone Estivo (T. aestivum)',
      maxAlt: 1500,
      keys: ['aestivum', 'scorzone'],
      rainOpt: [20, 70],
      soilOpt: [0.13, 0.27],
      tempOpt: [15, 26],
      moistureProfile: 'xerotollerante',
      dryWarning: 'siccita' prolungata nella fase di sviluppo (tollera bene i suoli asciutti e drenati)'
    },
    {
      id: 6,
      token: '[Tartufo Uncinato]',
      legacy: ['UN'],
      name: 'Uncinato (T. uncinatum)',
      maxAlt: 1600,
      keys: ['uncinatum', 'uncinato'],
      rainOpt: [30, 80],
      soilOpt: [0.18, 0.32],
      tempOpt: [8, 18],
      moistureProfile: 'mesofilo',
      dryWarning: 'suolo troppo secco per la maturazione autunnale'
    },
    {
      id: 7,
      token: '[Tartufo Bianchetto]',
      legacy: ['BM'],
      name: 'Bianchetto / Marzuolo (T. borchii)',
      maxAlt: 1200,
      keys: ['borchii', 'albidum', 'bianchetto', 'marzuolo'],
      rainOpt: [25, 75],
      soilOpt: [0.15, 0.29],
      tempOpt: [5, 15],
      moistureProfile: 'drenante',
      dryWarning: 'umidita' fuori equilibrio (adattabile a suoli sabbiosi/drenati)'
    },
    {
      id: 8,
      token: '[Tartufo Nero Ordinario]',
      legacy: ['NM'],
      name: 'Nero Ordinario / Bagnolese (T. mesentericum)',
      maxAlt: 1300,
      keys: ['mesentericum', 'bagnolese', 'bagnoli', 'nero ordinario'],
      rainOpt: [30, 85],
      soilOpt: [0.19, 0.35],
      tempOpt: [7, 17],
      moistureProfile: 'mesofilo',
      dryWarning: 'deficit di freschezza nel sottobosco calcareo'
    }
  ];

  // Mappa delle province confinanti (adiacenze territoriali reali) per autorizzare il pallino verde
  // sulle macro-aree dello stesso territorio o confinanti con analoghe caratteristiche ecologiche.
  const ADJACENT_PROVS = {
    AG: ['TP', 'PA', 'CL'],
    AL: ['AT', 'VC', 'PV', 'PC', 'GE', 'SV', 'CN'],
    AN: ['PU', 'MC', 'PG'],
    AO: ['TO', 'BI', 'VC'],
    AP: ['FM', 'MC', 'PG', 'RI', 'TE'],
    AQ: ['TE', 'PE', 'CH', 'IS', 'FR', 'RM', 'RI'],
    AR: ['FI', 'SI', 'PG', 'PU', 'RN', 'FC'],
    AT: ['TO', 'CN', 'SV', 'AL', 'VC'],
    AV: ['BN', 'CE', 'NA', 'SA', 'PZ', 'FG'],
    BA: ['BT', 'PZ', 'MT', 'TA', 'BR'],
    BG: ['SO', 'BS', 'CR', 'MI', 'MB', 'LC'],
    BI: ['AO', 'VC', 'NO', 'TO'],
    BL: ['BZ', 'TN', 'VI', 'TV', 'PN', 'UD'],
    BN: ['CB', 'FG', 'AV', 'NA', 'CE'],
    BO: ['MO', 'FE', 'RA', 'FC', 'FI', 'PT', 'PO'],
    BR: ['BA', 'TA', 'LE'],
    BS: ['SO', 'TN', 'VR', 'MN', 'CR', 'BG'],
    BT: ['FG', 'PZ', 'BA'],
    BZ: ['SO', 'TN', 'BL'],
    CA: ['SU', 'OR', 'NU'],
    CB: ['CH', 'IS', 'CE', 'BN', 'FG'],
    CE: ['LT', 'FR', 'IS', 'CB', 'BN', 'AV', 'NA'],
    CH: ['PE', 'AQ', 'IS', 'CB'],
    CL: ['PA', 'AG', 'RG', 'CT', 'EN'],
    CN: ['TO', 'AT', 'SV', 'IM'],
    CO: ['VA', 'MB', 'LC', 'SO'],
    CR: ['BG', 'BS', 'MN', 'PR', 'PC', 'LO', 'MI'],
    CS: ['PZ', 'MT', 'KR', 'CZ'],
    CT: ['ME', 'EN', 'CL', 'RG', 'SR'],
    CZ: ['CS', 'KR', 'VV', 'RC'],
    EN: ['ME', 'PA', 'CL', 'CT'],
    FC: ['RA', 'BO', 'FI', 'AR', 'RN'],
    FE: ['RO', 'MN', 'MO', 'BO', 'RA'],
    FG: ['CB', 'BN', 'AV', 'PZ', 'BT'],
    FI: ['PO', 'PT', 'LU', 'PI', 'SI', 'AR', 'FC', 'BO'],
    FM: ['MC', 'AP'],
    FR: ['RM', 'AQ', 'IS', 'CE', 'LT'],
    GE: ['SV', 'AL', 'PC', 'PR', 'SP'],
    GO: ['UD', 'TS'],
    GR: ['LI', 'PI', 'SI', 'VT'],
    IM: ['CN', 'SV'],
    IS: ['AQ', 'CH', 'CB', 'CE', 'FR'],
    KR: ['CS', 'CZ'],
    LC: ['CO', 'SO', 'BG', 'MB'],
    LE: ['BR', 'TA'],
    LI: ['PI', 'GR'],
    LO: ['MI', 'BG', 'CR', 'PC', 'PV'],
    LT: ['RM', 'FR', 'CE'],
    LU: ['MS', 'RE', 'MO', 'PT', 'FI', 'PI'],
    MB: ['VA', 'CO', 'LC', 'BG', 'MI'],
    MC: ['AN', 'PG', 'AP', 'FM'],
    ME: ['PA', 'EN', 'CT'],
    MI: ['VA', 'MB', 'BG', 'LO', 'PV', 'NO'],
    MN: ['BS', 'VR', 'RO', 'FE', 'MO', 'RE', 'PR', 'CR'],
    MO: ['RE', 'MN', 'FE', 'BO', 'PT', 'LU'],
    MS: ['SP', 'PR', 'RE', 'LU'],
    MT: ['PZ', 'BA', 'TA', 'CS'],
    NA: ['CE', 'BN', 'AV', 'SA'],
    NO: ['VB', 'VC', 'BI', 'PV', 'MI', 'VA'],
    NU: ['SS', 'OR', 'CA', 'SU'],
    OR: ['SS', 'NU', 'SU', 'CA'],
    PA: ['TP', 'AG', 'CL', 'EN', 'ME'],
    PC: ['PV', 'LO', 'CR', 'PR', 'GE', 'AL'],
    PD: ['VI', 'TV', 'VE', 'RO', 'VR'],
    PE: ['TE', 'AQ', 'CH'],
    PG: ['AR', 'PU', 'AN', 'MC', 'AP', 'RI', 'TR', 'SI'],
    PI: ['LU', 'PT', 'FI', 'SI', 'GR', 'LI'],
    PN: ['BL', 'UD', 'VE', 'TV'],
    PO: ['PT', 'BO', 'FI'],
    PR: ['PC', 'CR', 'MN', 'RE', 'MS', 'SP', 'GE'],
    PT: ['LU', 'MO', 'BO', 'PO', 'FI', 'PI'],
    PU: ['RN', 'AR', 'PG', 'AN'],
    PV: ['NO', 'MI', 'LO', 'PC', 'AL', 'VC'],
    PZ: ['SA', 'AV', 'FG', 'BT', 'BA', 'MT', 'CS'],
    RA: ['FE', 'BO', 'FC'],
    RC: ['VV', 'CZ'],
    RE: ['PR', 'MN', 'MO', 'LU', 'MS'],
    RG: ['CL', 'CT', 'SR'],
    RI: ['TR', 'PG', 'AP', 'TE', 'AQ', 'RM'],
    RM: ['VT', 'RI', 'AQ', 'FR', 'LT'],
    RN: ['FC', 'AR', 'PU'],
    RO: ['VR', 'PD', 'VE', 'FE', 'MN'],
    SA: ['NA', 'AV', 'PZ'],
    SI: ['PI', 'FI', 'AR', 'PG', 'TR', 'VT', 'GR'],
    SO: ['CO', 'LC', 'BG', 'BS', 'TN', 'BZ'],
    SP: ['GE', 'PR', 'MS'],
    SR: ['CT', 'RG'],
    SS: ['NU', 'OR'],
    SU: ['OR', 'NU', 'CA'],
    SV: ['IM', 'CN', 'AT', 'AL', 'GE'],
    TA: ['MT', 'BA', 'BR', 'LE'],
    TE: ['AP', 'RI', 'AQ', 'PE'],
    TN: ['BZ', 'SO', 'BS', 'VR', 'VI', 'BL'],
    TO: ['AO', 'BI', 'VC', 'AL', 'AT', 'CN'],
    TP: ['PA', 'AG'],
    TR: ['SI', 'PG', 'RI', 'VT'],
    TS: ['GO'],
    TV: ['BL', 'PN', 'VE', 'PD', 'VI'],
    UD: ['BL', 'PN', 'VE', 'GO'],
    VA: ['VB', 'NO', 'MI', 'MB', 'CO'],
    VB: ['VC', 'NO', 'VA'],
    VC: ['AO', 'BI', 'NO', 'PV', 'AL', 'AT', 'TO', 'VB'],
    VE: ['TV', 'PN', 'UD', 'RO', 'PD'],
    VI: ['TN', 'BL', 'TV', 'PD', 'VR'],
    VR: ['TN', 'VI', 'PD', 'RO', 'MN', 'BS'],
    VT: ['GR', 'SI', 'TR', 'RI', 'RM'],
    VV: ['CZ', 'RC']
  };

  const PROV_DATA = {
    AG: { name: 'agrigento', region: 'Sicilia', lat: 37.31, lng: 13.58 },
    AL: { name: 'alessandria', region: 'Piemonte', lat: 44.91, lng: 8.61 },
    AN: { name: 'ancona', region: 'Marche', lat: 43.62, lng: 13.51 },
    AO: { name: 'aosta', region: "Valle d'Aosta", lat: 45.74, lng: 7.32 },
    AP: { name: 'ascoli piceno', region: 'Marche', lat: 42.85, lng: 13.57 },
    AQ: { name: 'aquila', region: 'Abruzzo', lat: 42.35, lng: 13.40 },
    AR: { name: 'arezzo', region: 'Toscana', lat: 43.46, lng: 11.88 },
    AT: { name: 'asti', region: 'Piemonte', lat: 44.90, lng: 8.21 },
    AV: { name: 'avellino', region: 'Campania', lat: 40.91, lng: 14.79 },
    BA: { name: 'bari', region: 'Puglia', lat: 41.12, lng: 16.87 },
    BG: { name: 'bergamo', region: 'Lombardia', lat: 45.69, lng: 9.67 },
    BI: { name: 'biella', region: 'Piemonte', lat: 45.56, lng: 8.05 },
    BL: { name: 'belluno', region: 'Veneto', lat: 46.14, lng: 12.22 },
    BN: { name: 'benevento', region: 'Campania', lat: 41.13, lng: 14.78 },
    BO: { name: 'bologna', region: 'Emilia-Romagna', lat: 44.49, lng: 11.34 },
    BR: { name: 'brindisi', region: 'Puglia', lat: 40.63, lng: 17.94 },
    BS: { name: 'brescia', region: 'Lombardia', lat: 45.54, lng: 10.22 },
    BT: { name: 'barletta', region: 'Puglia', lat: 41.23, lng: 16.29 },
    BZ: { name: 'bolzano', region: 'Trentino-Alto Adige', lat: 46.50, lng: 11.35 },
    CA: { name: 'cagliari', region: 'Sardegna', lat: 39.22, lng: 9.12 },
    CB: { name: 'campobasso', region: 'Molise', lat: 41.56, lng: 14.66 },
    CE: { name: 'caserta', region: 'Campania', lat: 41.07, lng: 14.33 },
    CH: { name: 'chieti', region: 'Abruzzo', lat: 42.35, lng: 14.17 },
    CL: { name: 'caltanissetta', region: 'Sicilia', lat: 37.49, lng: 14.06 },
    CN: { name: 'cuneo', region: 'Piemonte', lat: 44.38, lng: 7.54 },
    CO: { name: 'como', region: 'Lombardia', lat: 45.81, lng: 9.08 },
    CR: { name: 'cremona', region: 'Lombardia', lat: 45.13, lng: 10.02 },
    CS: { name: 'cosenza', region: 'Calabria', lat: 39.30, lng: 16.25 },
    CT: { name: 'catania', region: 'Sicilia', lat: 37.50, lng: 15.09 },
    CZ: { name: 'catanzaro', region: 'Calabria', lat: 38.91, lng: 16.59 },
    EN: { name: 'enna', region: 'Sicilia', lat: 37.57, lng: 14.28 },
    FC: { name: 'forli cesena', region: 'Emilia-Romagna', lat: 44.22, lng: 12.04 },
    FE: { name: 'ferrara', region: 'Emilia-Romagna', lat: 44.84, lng: 11.62 },
    FG: { name: 'foggia', region: 'Puglia', lat: 41.46, lng: 15.55 },
    FI: { name: 'firenze', region: 'Toscana', lat: 43.77, lng: 11.25 },
    FM: { name: 'fermo', region: 'Marche', lat: 43.16, lng: 13.72 },
    FR: { name: 'frosinone', region: 'Lazio', lat: 41.64, lng: 13.34 },
    GE: { name: 'genova', region: 'Liguria', lat: 44.41, lng: 8.93 },
    GO: { name: 'gorizia', region: 'Friuli-Venezia Giulia', lat: 45.94, lng: 13.62 },
    GR: { name: 'grosseto', region: 'Toscana', lat: 42.76, lng: 11.11 },
    IM: { name: 'imperia', region: 'Liguria', lat: 43.89, lng: 8.03 },
    IS: { name: 'isernia', region: 'Molise', lat: 41.59, lng: 14.23 },
    KR: { name: 'crotone', region: 'Calabria', lat: 39.08, lng: 17.12 },
    LC: { name: 'lecco', region: 'Lombardia', lat: 45.85, lng: 9.39 },
    LE: { name: 'lecce', region: 'Puglia', lat: 40.35, lng: 18.17 },
    LI: { name: 'livorno', region: 'Toscana', lat: 43.55, lng: 10.31 },
    LO: { name: 'lodi', region: 'Lombardia', lat: 45.31, lng: 9.50 },
    LT: { name: 'latina', region: 'Lazio', lat: 41.47, lng: 12.90 },
    LU: { name: 'lucca', region: 'Toscana', lat: 43.84, lng: 10.50 },
    MB: { name: 'monza', region: 'Lombardia', lat: 45.58, lng: 9.27 },
    MC: { name: 'macerata', region: 'Marche', lat: 43.30, lng: 13.45 },
    ME: { name: 'messina', region: 'Sicilia', lat: 38.19, lng: 15.55 },
    MI: { name: 'milano', region: 'Lombardia', lat: 45.46, lng: 9.19 },
    MN: { name: 'mantova', region: 'Lombardia', lat: 45.16, lng: 10.79 },
    MO: { name: 'modena', region: 'Emilia-Romagna', lat: 44.65, lng: 10.92 },
    MS: { name: 'massa carrara', region: 'Toscana', lat: 44.04, lng: 10.14 },
    MT: { name: 'matera', region: 'Basilicata', lat: 40.67, lng: 16.60 },
    NA: { name: 'napoli', region: 'Campania', lat: 40.85, lng: 14.27 },
    NO: { name: 'novara', region: 'Piemonte', lat: 45.45, lng: 8.62 },
    NU: { name: 'nuoro', region: 'Sardegna', lat: 40.32, lng: 9.33 },
    OR: { name: 'oristano', region: 'Sardegna', lat: 39.90, lng: 8.59 },
    PA: { name: 'palermo', region: 'Sicilia', lat: 38.12, lng: 13.36 },
    PC: { name: 'piacenza', region: 'Emilia-Romagna', lat: 45.05, lng: 9.69 },
    PD: { name: 'padova', region: 'Veneto', lat: 45.41, lng: 11.88 },
    PE: { name: 'pescara', region: 'Abruzzo', lat: 42.46, lng: 14.21 },
    PG: { name: 'perugia', region: 'Umbria', lat: 43.11, lng: 12.39 },
    PI: { name: 'pisa', region: 'Toscana', lat: 43.72, lng: 10.40 },
    PN: { name: 'pordenone', region: 'Friuli-Venezia Giulia', lat: 45.96, lng: 12.66 },
    PO: { name: 'prato', region: 'Toscana', lat: 43.88, lng: 11.10 },
    PR: { name: 'parma', region: 'Emilia-Romagna', lat: 44.80, lng: 10.33 },
    PT: { name: 'pistoia', region: 'Toscana', lat: 43.93, lng: 10.92 },
    PU: { name: 'pesaro urbino', region: 'Marche', lat: 43.91, lng: 12.91 },
    PV: { name: 'pavia', region: 'Lombardia', lat: 45.19, lng: 9.16 },
    PZ: { name: 'potenza', region: 'Basilicata', lat: 40.64, lng: 15.80 },
    RA: { name: 'ravenna', region: 'Emilia-Romagna', lat: 44.42, lng: 12.20 },
    RC: { name: 'reggio calabria', region: 'Calabria', lat: 38.11, lng: 15.65 },
    RE: { name: 'reggio emilia', region: 'Emilia-Romagna', lat: 44.70, lng: 10.63 },
    RG: { name: 'ragusa', region: 'Sicilia', lat: 36.93, lng: 14.73 },
    RI: { name: 'rieti', region: 'Lazio', lat: 42.40, lng: 12.86 },
    RM: { name: 'roma', region: 'Lazio', lat: 41.90, lng: 12.50 },
    RN: { name: 'rimini', region: 'Emilia-Romagna', lat: 44.06, lng: 12.57 },
    RO: { name: 'rovigo', region: 'Veneto', lat: 45.07, lng: 11.79 },
    SA: { name: 'salerno', region: 'Campania', lat: 40.68, lng: 14.77 },
    SI: { name: 'siena', region: 'Toscana', lat: 43.32, lng: 11.33 },
    SO: { name: 'sondrio', region: 'Lombardia', lat: 46.17, lng: 9.87 },
    SP: { name: 'la spezia', region: 'Liguria', lat: 44.10, lng: 9.82 },
    SR: { name: 'siracusa', region: 'Sicilia', lat: 37.08, lng: 15.29 },
    SS: { name: 'sassari', region: 'Sardegna', lat: 40.73, lng: 8.56 },
    SU: { name: 'sud sardegna', region: 'Sardegna', lat: 39.16, lng: 8.52 },
    SV: { name: 'savona', region: 'Liguria', lat: 44.31, lng: 8.48 },
    TA: { name: 'taranto', region: 'Puglia', lat: 40.47, lng: 17.24 },
    TE: { name: 'teramo', region: 'Abruzzo', lat: 42.66, lng: 13.70 },
    TN: { name: 'trento', region: 'Trentino-Alto Adige', lat: 46.07, lng: 11.12 },
    TO: { name: 'torino', region: 'Piemonte', lat: 45.07, lng: 7.69 },
    TP: { name: 'trapani', region: 'Sicilia', lat: 38.02, lng: 12.54 },
    TR: { name: 'terni', region: 'Umbria', lat: 42.56, lng: 12.64 },
    TS: { name: 'trieste', region: 'Friuli-Venezia Giulia', lat: 45.65, lng: 13.78 },
    TV: { name: 'treviso', region: 'Veneto', lat: 45.67, lng: 12.24 },
    UD: { name: 'udine', region: 'Friuli-Venezia Giulia', lat: 46.07, lng: 13.23 },
    VA: { name: 'varese', region: 'Lombardia', lat: 45.82, lng: 8.83 },
    VB: { name: 'verbano cusio ossola', region: 'Piemonte', lat: 45.92, lng: 8.55 },
    VC: { name: 'vercelli', region: 'Piemonte', lat: 45.32, lng: 8.42 },
    VE: { name: 'venezia', region: 'Veneto', lat: 45.44, lng: 12.32 },
    VI: { name: 'vicenza', region: 'Veneto', lat: 45.55, lng: 11.55 },
    VR: { name: 'verona', region: 'Veneto', lat: 45.44, lng: 10.99 },
    VT: { name: 'viterbo', region: 'Lazio', lat: 42.42, lng: 12.11 },
    VV: { name: 'vibo valentia', region: 'Calabria', lat: 38.68, lng: 16.10 }
  };

  const MESI_IT = {
    gennaio: 1, gen: 1, febbraio: 2, feb: 2, marzo: 3, mar: 3, aprile: 4, apr: 4,
    maggio: 5, mag: 5, giugno: 6, giu: 6, luglio: 7, lug: 7, agosto: 8, ago: 8,
    settembre: 9, set: 9, ottobre: 10, ott: 10, novembre: 11, nov: 11, dicembre: 12, dic: 12
  };

  let isRunning = false;
  let debounceTimer = null;
  let observer = null;

  function injectStyle() {
    if (document.getElementById(EXT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = EXT_STYLE_ID;
    style.textContent = `
      .st-interreg-badge {
        display: inline-block;
        font-size: 0.72rem;
        padding: 2px 7px;
        border-radius: 6px;
        background: rgba(230, 184, 58, 0.14);
        border: 1px solid rgba(230, 184, 58, 0.4);
        color: #e6b83a;
        margin-top: 4px;
      }
    `;
    document.head.appendChild(style);
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : fallback;
    } catch {
      return fallback;
    }
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9àèéìòù]+/gi, ' ').trim();
  }

  function detectSpecies(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    for (const sp of SPECIES_ECOLOGY) {
      if (s === sp.token || s.includes(sp.token) || sp.legacy.some((lt) => s === lt || s.includes(lt))) {
        return sp;
      }
    }
    const low = s.toLowerCase();
    if (low.includes('mesentericum')) return SPECIES_ECOLOGY[8];
    if (low.includes('magnatum')) return SPECIES_ECOLOGY[0];
    if (low.includes('melanosporum')) return SPECIES_ECOLOGY[1];
    if (low.includes('macrosporum')) return SPECIES_ECOLOGY[2];
    if (low.includes('moschatum')) return SPECIES_ECOLOGY[4];
    if (low.includes('brumale')) return SPECIES_ECOLOGY[3];
    if (low.includes('aestivum')) return SPECIES_ECOLOGY[5];
    if (low.includes('uncinatum')) return SPECIES_ECOLOGY[6];
    if (low.includes('borchii') || low.includes('albidum')) return SPECIES_ECOLOGY[7];

    const n = norm(s);
    for (const sp of SPECIES_ECOLOGY) {
      if (sp.keys.some((k) => n.includes(k))) return sp;
    }
    return null;
  }

  function extractProv(text) {
    const geoPart = String(text || '').split('—')[0].split(' - ')[0].trim();
    const matches = geoPart.match(/\(([A-Za-z]{2})\)/g);
    if (matches && matches.length > 0) {
      for (const m of matches) {
        const code = m.replace(/[()]/g, '').toUpperCase();
        if (PROV_DATA[code]) return code;
      }
    }
    const n = norm(geoPart);
    for (const [code, info] of Object.entries(PROV_DATA)) {
      if (n.includes(`provincia di ${info.name}`)) return code;
    }
    return null;
  }

  function isAdjacentOrSameProv(provA, provB) {
    if (!provA || !provB) return false;
    if (provA === provB) return true;
    const listA = ADJACENT_PROVS[provA] || [];
    const listB = ADJACENT_PROVS[provB] || [];
    return listA.includes(provB) || listB.includes(provA);
  }

  function isDateInPeriod(periodStr, dateObj) {
    if (!periodStr || typeof periodStr !== 'string') return false;
    const segments = periodStr.split(/\s+e\s+|;/i);
    const curMD = (dateObj.getMonth() + 1) * 100 + dateObj.getDate();

    for (const seg of segments) {
      const m = seg.match(/(\d{1,2})\s*(?:°|ª)?\s*([a-zA-Zà-ù]+|\d{1,2})\s*[-–a-z\s]+?(\d{1,2})\s*(?:°|ª)?\s*([a-zA-Zà-ù]+|\d{1,2})/i);
      if (!m) continue;
      const d1 = parseInt(m[1], 10);
      const m1Raw = m[2].toLowerCase();
      const m1 = /^\d+$/.test(m1Raw) ? parseInt(m1Raw, 10) : (MESI_IT[m1Raw] || 0);
      const d2 = parseInt(m[3], 10);
      const m2Raw = m[4].toLowerCase();
      const m2 = /^\d+$/.test(m2Raw) ? parseInt(m2Raw, 10) : (MESI_IT[m2Raw] || 0);
      if (!m1 || !m2) continue;

      const startMD = m1 * 100 + d1;
      const endMD = m2 * 100 + d2;
      if (startMD <= endMD) {
        if (curMD >= startMD && curMD <= endMD) return true;
      } else if (curMD >= startMD || curMD <= endMD) {
        return true;
      }
    }
    return false;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getPoiAltitude(poi, idx, customAltMap, luoghiAltMap) {
    if (Number.isFinite(Number(poi?.altitude))) return Math.round(Number(poi.altitude));
    if (Number.isFinite(Number(customAltMap[`poi_${idx}`]))) return Math.round(Number(customAltMap[`poi_${idx}`]));
    const cachedDem = readJSON(`st_poi_dem_${Number(poi.lat).toFixed(4)}_${Number(poi.lng).toFixed(4)}`, null);
    if (cachedDem && Number.isFinite(Number(cachedDem.alt))) return Math.round(Number(cachedDem.alt));
    const core = String(poi?.note || '').split('—')[0].split(' - ')[0].replace(/\([A-Za-z]{2}\)/g, '').trim();
    if (core && Number.isFinite(Number(luoghiAltMap[core]))) return Math.round(Number(luoghiAltMap[core]));
    return null;
  }

  function getHarvestAltitude(h, luoghiAltMap) {
    if (Number.isFinite(Number(h?.altitude))) return Math.round(Number(h.altitude));
    const noteMatch = String(h?.note || '').match(/(\d{2,4})\s*m\s*s\.l\.m\./i);
    if (noteMatch) return parseInt(noteMatch[1], 10);
    const place = String(h?.luogo || h?.zona || h?.localita || '').trim();
    if (place && Number.isFinite(Number(luoghiAltMap[place]))) return Math.round(Number(luoghiAltMap[place]));
    return null;
  }

  function getPoiAdmin(poi) {
    const pFromNote = extractProv(poi?.note || '');
    if (pFromNote && PROV_DATA[pFromNote]) {
      return { provCode: pFromNote, regionName: PROV_DATA[pFromNote].region };
    }
    const cached = readJSON(`st_poi_admin_${Number(poi.lat).toFixed(3)}_${Number(poi.lng).toFixed(3)}`, null);
    if (cached && cached.provCode && PROV_DATA[cached.provCode]) {
      return { provCode: cached.provCode, regionName: PROV_DATA[cached.provCode].region };
    }
    if (cached && cached.regionName) {
      return { provCode: null, regionName: cached.regionName };
    }
    return { provCode: null, regionName: 'Campania' };
  }

  /**
   * Aggiorna la legenda e le eventuali diciture generiche "terreno asciutto"
   * rendendole scientificamente corrette per tutte le specie (igrofile vs drenanti/xero-tolleranti).
   */
  function updateLegendAndSoilTexts(bodyContent) {
    const legendCard = Array.from(bodyContent.querySelectorAll('.module-card')).find((c) =>
      (c.textContent || '').includes("Come si calcola l'indice")
    );
    if (legendCard && !legendCard.dataset.stLegendPatched) {
      legendCard.innerHTML = `
        <div style="font-weight:700; color:#e6b83a; margin-bottom:6px;">
          📊 Come si calcola l'indice (0–100)
        </div>
        <p style="font-size:0.8rem; color:#cbd5cb; margin:0; line-height:1.5;">
          Valuta specie, fascia altimetrica (fino a ±500 m entro la quota massima di specie), calendario regionale aperto e bilancio idrico-termico specifico della specie.<br>
          🟢 <strong>Alta (≥65):</strong> punti con ritrovamenti reali diretti o macro-aree dello stesso territorio / province confinanti con analoghe caratteristiche<br>
          🟡 <strong>Media (40–64):</strong> aree compatibili piu' distanti, ritrovamento datato o umidita' del suolo fuori fascia ottimale per la specie
        </p>
      `;
      legendCard.dataset.stLegendPatched = '1';
    }

    // Sostituisce eventuali riferimenti generici "terreno asciutto" nelle card esistenti
    bodyContent.querySelectorAll('.module-card li, .module-card p').forEach((el) => {
      if (el.closest('[data-st-legend-patched="1"]')) return;
      const txt = el.textContent || '';
      if (/terreno asciutto/i.test(txt)) {
        const card = el.closest('.module-card');
        const sp = card ? detectSpecies(card.textContent || '') : null;
        if (sp && (sp.moistureProfile === 'xerotollerante' || sp.moistureProfile === 'drenante')) {
          el.textContent = txt.replace(/terreno asciutto/gi, 'suolo ben drenato (tollerato dalla specie, monitorare solo siccita' prolungata)');
        } else {
          el.textContent = txt.replace(/terreno asciutto/gi, 'umidita' del suolo inferiore all'ottimale per questa specie');
        }
      }
    });
  }

  /**
   * Calcola il punteggio storico/altimetrico e stabilisce se il target puo' ricevere
   * il Pallino Verde (solo punti con ritrovamenti reali diretti oppure macro-aree
   * dello stesso territorio o province confinanti con le stesse caratteristiche).
   */
  function evaluateCrossRegionalMatch(speciesObj, targetAlt, targetProv, positiveHarvests, today, isDirectPoiWithHarvest) {
    if (!speciesObj) return null;
    if (Number.isFinite(targetAlt) && targetAlt > speciesObj.maxAlt) {
      return null;
    }

    const sameSpeciesHarvests = positiveHarvests.filter((h) => h.species.id === speciesObj.id);
    if (sameSpeciesHarvests.length === 0) return null;

    let bestMatch = null;

    sameSpeciesHarvests.forEach((h) => {
      let deltaAlt = 0;
      const hasBothAlts = Number.isFinite(targetAlt) && Number.isFinite(h.altitude);
      if (hasBothAlts) {
        deltaAlt = Math.abs(targetAlt - h.altitude);
        if (deltaAlt > 500) return;
      }

      const isSameProv = Boolean(targetProv && h.provCode && targetProv === h.provCode);
      const isNeighborProv = Boolean(targetProv && h.provCode && isAdjacentOrSameProv(targetProv, h.provCode));
      const sameCharacteristics = !hasBothAlts || deltaAlt <= 300;

      // Il pallino verde (>=65) e' consentito SOLO se:
      // - il punto ha ritrovamenti diretti della stessa specie, OPPURE
      // - e' dello stesso territorio o di provincia confinante con stesse caratteristiche (scarto <= 300m)
      const allowGreen = Boolean(isDirectPoiWithHarvest || (isNeighborProv && sameCharacteristics));

      let daysAgo = null;
      if (h.date) {
        const d = new Date(`${h.date}T12:00:00`);
        daysAgo = Math.max(0, Math.floor((today.getTime() - d.getTime()) / 86400000));
      }

      let pts = 0;
      if (isSameProv) {
        pts = deltaAlt <= 300 ? 34 : 20;
      } else if (isNeighborProv) {
        pts = deltaAlt <= 300 ? 29 : 17;
      } else {
        pts = deltaAlt <= 300 ? 18 : 12;
      }

      if (daysAgo !== null && daysAgo <= 5) {
        pts += isNeighborProv ? 5 : 2;
      }

      if (!bestMatch || pts > bestMatch.pts) {
        bestMatch = {
          pts,
          deltaAlt,
          isSameProv,
          isNeighborProv,
          allowGreen,
          daysAgo,
          harvest: h
        };
      }
    });

    return bestMatch;
  }

  function runExtension() {
    if (isRunning) return;
    const activeView = document.getElementById('active-module-view');
    if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;

    const bodyContent = activeView.querySelector('.module-body-content');
    if (!bodyContent) return;

    updateLegendAndSoilTexts(bodyContent);

    const cards = Array.from(bodyContent.querySelectorAll('.module-card'));
    if (cards.some((c) => (c.textContent || '').includes('Incrocio ritrovamenti reali'))) return;
    if (bodyContent.dataset.stInterregDone === '1') return;

    isRunning = true;
    if (observer) observer.disconnect();

    try {
      injectStyle();
      const today = new Date();
      const calendari = readJSON('calendari_tartufi_custom', {});
      const rawHarvests = readJSON('storico_raccolta_giornaliera', []);
      const luoghiAltMap = readJSON(ALTITUDE_MAP_KEY, {});
      const customAltMap = readJSON(FORECAST_CUSTOM_ALT_KEY, {});
      const pois = readJSON('poi_list', []);
      const gpsSaved = readJSON('gps_last_known_position', null);

      const positiveHarvests = rawHarvests
        .filter((h) => h && (parseFloat(h.peso) || 0) > 0)
        .map((h) => {
          const species = detectSpecies(h.specie || '');
          const place = String(h.luogo || h.zona || h.localita || '').trim();
          const provCode = extractProv(place);
          const altitude = getHarvestAltitude(h, luoghiAltMap);
          return {
            species,
            place,
            placeNorm: norm(place.replace(/\([A-Za-z]{2}\)/g, '')),
            provCode,
            altitude,
            grams: parseFloat(h.peso) || 0,
            date: h.data || ''
          };
        })
        .filter((h) => Boolean(h.species));

      if (positiveHarvests.length === 0) {
        bodyContent.dataset.stInterregDone = '1';
        return;
      }

      const existingEmpty = bodyContent.querySelector('[data-st-empty-notice="1"]');
      const existingTextNorm = norm(bodyContent.textContent || '');
      const addedNodes = [];

      // 1. Valuta i POI salvati sulla mappa
      pois.forEach((poi, idx) => {
        if (!poi) return;
        const t = String(poi.type || '').trim().toLowerCase();
        if (t === 'auto' || t === 'sos') return;
        const lat = Number(poi.lat);
        const lng = Number(poi.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const speciesObj = detectSpecies(poi.marker) || detectSpecies(poi.note);
        if (!speciesObj) return;

        const noteNorm = norm(poi.note || '');
        if (noteNorm && existingTextNorm.includes(noteNorm)) return;

        const { provCode, regionName } = getPoiAdmin(poi);
        const periodStr = calendari[regionName]?.[speciesObj.id] || '';
        if (!isDateInPeriod(periodStr, today)) return;

        // Verifica se il POI stesso ha un ritrovamento reale registrato in app
        const hasDirectHarvestOnPoi = positiveHarvests.some(
          (h) => h.species.id === speciesObj.id && h.placeNorm && noteNorm && (noteNorm.includes(h.placeNorm) || h.placeNorm.includes(noteNorm))
        );

        const pointAlt = getPoiAltitude(poi, idx, customAltMap, luoghiAltMap);
        const match = evaluateCrossRegionalMatch(speciesObj, pointAlt, provCode, positiveHarvests, today, hasDirectHarvestOnPoi);
        if (!match) return;

        let score = 24 + match.pts;
        const meteoCache = readJSON(`st_dove_meteo_v2_${lat.toFixed(3)}_${lng.toFixed(3)}`, null)?.data;
        let soilNote = '';
        if (meteoCache) {
          const [minR, maxR] = speciesObj.rainOpt;
          score += (meteoCache.rain15 >= minR && meteoCache.rain15 <= maxR) ? 14 : (meteoCache.rain15 >= minR * 0.5 ? 9 : 4);
          if (meteoCache.avgSoil !== null) {
            if (meteoCache.avgSoil >= speciesObj.soilOpt[0] && meteoCache.avgSoil <= speciesObj.soilOpt[1]) {
              score += 9;
              soilNote = `Umidita' suolo ottimale per ${speciesObj.name.split(' (')[0]} (${meteoCache.avgSoil.toFixed(2)})`;
            } else if (meteoCache.avgSoil < speciesObj.soilOpt[0]) {
              score += 4;
              soilNote = `Suolo piu' asciutto (${meteoCache.avgSoil.toFixed(2)}): ${speciesObj.dryWarning}`;
            } else {
              score += 5;
              soilNote = `Suolo molto umido (${meteoCache.avgSoil.toFixed(2)}): verificare buon drenaggio`;
            }
          } else {
            score += 5;
          }
        } else {
          score += 12;
        }

        // Vincolo rigoroso sul pallino verde: se non e' punto con ritrovamento diretto
        // e non e' territorio/provincia confinante con stesse caratteristiche, tetto massimo 62 (giallo).
        if (!match.allowGreen && score >= 65) {
          score = 62;
        }
        score = Math.max(40, Math.min(95, Math.round(score)));

        const isGreen = score >= 65 && match.allowGreen;
        const level = isGreen ? 'alta' : 'media';
        const emoji = isGreen ? '🟢' : '🟡';
        const color = isGreen ? '#22c55e' : '#f59e0b';
        const provSuffix = provCode ? ` (${provCode})` : '';
        const altText = Number.isFinite(pointAlt) ? ` · ⛰️ ${pointAlt} m` : '';
        const distMeters = (gpsSaved && Number.isFinite(Number(gpsSaved.lat)))
          ? Math.round(haversineKm(Number(gpsSaved.lat), Number(gpsSaved.lng), lat, lng) * 1000)
          : null;
        const distText = distMeters !== null
          ? (distMeters < 1000 ? ` · ${distMeters} m da te` : ` · ${(distMeters / 1000).toFixed(1)} km da te`)
          : '';

        const altReason = Number.isFinite(pointAlt) && Number.isFinite(match.harvest.altitude)
          ? (match.deltaAlt <= 300
              ? `Quota analoga (${pointAlt} m vs ${match.harvest.altitude} m · scarto ${match.deltaAlt} m)`
              : `Forbice altimetrica allargata (${pointAlt} m vs ${match.harvest.altitude} m · scarto ${match.deltaAlt} m)`)
          : 'Specie attiva rilevata nel Registro Ritrovamenti';

        const scopeReason = hasDirectHarvestOnPoi
          ? `Tartufaia con ritrovamenti reali registrati (${Math.round(match.harvest.grams)}g)`
          : (match.isNeighborProv
              ? `Territorio confinante con stesse caratteristiche (${match.harvest.place || 'area attiva'})`
              : `Area compatibile piu' distante (${match.harvest.place || 'altra area'})`);

        const cardHtml = `
          <div class="module-card card-gap" data-st-interreg-card="1" data-st-score="${score}" style="border-left:4px solid ${color}; margin-bottom:12px;">
            <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:1.25rem;">${emoji}</span>
                <strong style="color:#f3f6f3; font-size:0.95rem;">${speciesObj.token} ${poi.note || 'Tartufaia'}</strong>
              </div>
              <span style="font-weight:700; color:${color}; font-size:0.92rem; white-space:nowrap;">
                ${score}/100 · ${level}
              </span>
            </div>
            <p style="font-size:0.76rem; color:#9cb39e; margin:4px 0;">
              Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}${distText}${altText}
            </p>
            <div style="display:flex; align-items:center; gap:6px; font-size:0.82rem; color:#e6b83a; margin:5px 0;">
              <span>${speciesObj.token}</span>
              <span>${speciesObj.name} · <strong>${regionName}${provSuffix}</strong></span>
            </div>
            <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 10px 18px; padding:0; line-height:1.55;">
              <li>Raccolta aperta in ${regionName} (${periodStr})</li>
              <li>${scopeReason}</li>
              <li>${altReason}</li>
              ${soilNote ? `<li>${soilNote}</li>` : ''}
            </ul>
            <div class="btn-row">
              <button class="overlay-btn btn-success" data-action="navigateToPoi" data-action-args="[${idx}]">🧭 Vai</button>
              <button class="overlay-btn btn-info" data-action="sharePoi" data-action-args="[${idx}]">📤 Condividi</button>
            </div>
          </div>
        `;
        const wrapper = document.createElement('div');
        wrapper.innerHTML = cardHtml;
        if (wrapper.firstElementChild) addedNodes.push(wrapper.firstElementChild);
      });

      // 2. Valuta le Macro-Aree / Comprensori presenti in App
      const allCustomAreas = [
        ...readJSON('luoghi_raccolta', []),
        ...readJSON('luoghi_raccolta_custom', []),
        ...readJSON('st_captured_reg_luoghi_v1', [])
      ].filter((x) => typeof x === 'string' && x.trim() && x !== '__altro__' && !x.toLowerCase().includes('seleziona'));

      const seenAreaNorm = new Set();
      allCustomAreas.forEach((areaName) => {
        const cleanArea = areaName.trim();
        const areaNorm = norm(cleanArea.replace(/\([A-Za-z]{2}\)/g, ''));
        if (!areaNorm || seenAreaNorm.has(areaNorm)) return;
        seenAreaNorm.add(areaNorm);
        if (existingTextNorm.includes(areaNorm)) return;

        const provCode = extractProv(cleanArea);
        if (!provCode || !PROV_DATA[provCode]) return;
        const regionName = PROV_DATA[provCode].region;
        const areaAlt = Number.isFinite(Number(luoghiAltMap[cleanArea])) ? Math.round(Number(luoghiAltMap[cleanArea])) : null;

        const activeSpeciesIds = [...new Set(positiveHarvests.map((h) => h.species.id))];
        activeSpeciesIds.forEach((spId) => {
          const speciesObj = SPECIES_ECOLOGY.find((s) => s.id === spId);
          if (!speciesObj) return;
          const periodStr = calendari[regionName]?.[spId] || '';
          if (!isDateInPeriod(periodStr, today)) return;

          const hasDirectHarvestInArea = positiveHarvests.some(
            (h) => h.species.id === spId && h.placeNorm && (areaNorm.includes(h.placeNorm) || h.placeNorm.includes(areaNorm))
          );

          const match = evaluateCrossRegionalMatch(speciesObj, areaAlt, provCode, positiveHarvests, today, hasDirectHarvestInArea);
          if (!match) return;

          let score = 36 + match.pts;
          // Pallino verde (>=65) SOLO per macro-aree dello stesso territorio o province confinanti
          // con le stesse caratteristiche; altrimenti massimo 60 (pallino giallo).
          if (!match.allowGreen && score >= 65) {
            score = 60;
          }
          score = Math.max(42, Math.min(82, score));

          const isGreen = score >= 65 && match.allowGreen;
          const level = isGreen ? 'alta' : 'media';
          const emoji = isGreen ? '🟢' : '🟡';
          const color = isGreen ? '#22c55e' : '#f59e0b';
          const altLabel = Number.isFinite(areaAlt) ? ` · ⛰️ ${areaAlt} m s.l.m.` : '';

          const territoryLabel = hasDirectHarvestInArea
            ? '🗺️ Macro-area con ritrovamenti reali registrati'
            : (match.isNeighborProv
                ? '🗺️ Macro-area confinante con stesse caratteristiche'
                : '🗺️ Comprensorio inter-regionale compatibile (non confinante)');

          const altReason = Number.isFinite(areaAlt) && Number.isFinite(match.harvest.altitude)
            ? (match.deltaAlt <= 300
                ? `Quota analoga (${areaAlt} m vs ${match.harvest.altitude} m · scarto ${match.deltaAlt} m)`
                : `Forbice altimetrica allargata (${areaAlt} m vs ${match.harvest.altitude} m · scarto ${match.deltaAlt} m)`)
            : `Fascia altimetrica compatibile (tetto specie ${speciesObj.maxAlt} m)`;

          const areaCardHtml = `
            <div class="module-card card-gap" data-st-interreg-card="1" data-st-score="${score}" style="border-left:4px solid ${color}; margin-bottom:12px;">
              <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
                <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                  <span style="font-size:1.25rem; flex-shrink:0;">${emoji}</span>
                  <span>${speciesObj.token}</span>
                  <strong style="color:#f3f6f3; font-size:0.95rem;">${cleanArea}</strong>
                </div>
                <span style="font-weight:700; color:${color}; font-size:0.92rem; white-space:nowrap;">
                  ${score}/100 · ${level}
                </span>
              </div>
              <p style="font-size:0.76rem; color:#9cb39e; margin:5px 0;">
                ${territoryLabel}${altLabel}
              </p>
              <div style="display:flex; align-items:center; gap:6px; font-size:0.82rem; color:#e6b83a; margin:5px 0;">
                <span>${speciesObj.token}</span>
                <span>${speciesObj.name} · <strong>${regionName} (${provCode})</strong></span>
              </div>
              <ul style="font-size:0.8rem; color:#cbd5cb; margin:6px 0 4px 18px; padding:0; line-height:1.55;">
                <li>Raccolta aperta in ${regionName} (${periodStr})</li>
                <li>Specie attiva rilevata nel Registro (${match.harvest.place || 'altra area'})</li>
                <li>${altReason}</li>
              </ul>
            </div>
          `;
          const wrapper = document.createElement('div');
          wrapper.innerHTML = areaCardHtml;
          if (wrapper.firstElementChild) addedNodes.push(wrapper.firstElementChild);
        });
      });

      if (addedNodes.length > 0) {
        if (existingEmpty) existingEmpty.remove();
        const legendCard = Array.from(bodyContent.querySelectorAll('.module-card')).find((c) =>
          (c.textContent || '').includes("Come si calcola l'indice")
        );
        let anchor = legendCard || bodyContent.querySelector('p');
        addedNodes.forEach((node) => {
          if (anchor && anchor.parentNode === bodyContent) {
            anchor.insertAdjacentElement('afterend', node);
            anchor = node;
          } else {
            bodyContent.appendChild(node);
          }
        });

        const allCards = Array.from(bodyContent.querySelectorAll('.module-card')).filter(
          (c) => !(c.textContent || '').includes("Come si calcola l'indice") && !c.dataset.stEmptyNotice
        );
        const getScore = (el) => {
          if (el.dataset.stScore) return parseInt(el.dataset.stScore, 10) || 0;
          const m = (el.textContent || '').match(/(\d{1,3})\s*\/\s*100/);
          return m ? parseInt(m[1], 10) : 0;
        };
        allCards.sort((a, b) => getScore(b) - getScore(a));
        let sortAnchor = legendCard || bodyContent.querySelector('p');
        allCards.forEach((card) => {
          if (sortAnchor && sortAnchor.parentNode === bodyContent) {
            sortAnchor.insertAdjacentElement('afterend', card);
            sortAnchor = card;
          }
        });
      }

      bodyContent.dataset.stInterregDone = '1';
    } finally {
      isRunning = false;
      if (observer && document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }
    }
  }

  function scheduleRun() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runExtension, 260);
  }

  function init() {
    scheduleRun();
    document.addEventListener('click', scheduleRun, true);
    document.addEventListener('change', scheduleRun, true);

    observer = new MutationObserver((mutations) => {
      if (isRunning) return;
      const activeView = document.getElementById('active-module-view');
      if (!activeView || activeView.dataset.activeModule !== 'dove_andare') return;
      const hasAdded = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0);
      if (hasAdded) scheduleRun();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
