/* ==========================================================================
   DATI DEL LOCALE — Gelateria Miki
   Questo è l'unico file che devi toccare per aggiornare gusti, orari e recapiti.
   Nessuna conoscenza di programmazione richiesta: cambia solo il testo fra
   le virgolette. Vedi CONTENUTI.md per la guida passo passo.
   ========================================================================== */

const CONFIG = {
  name: 'Gelateria Miki',
  street: 'Via Tommaso Bottaro, 10',
  postal: '16038',
  city: 'Santa Margherita Ligure',
  province: 'GE',
  country: 'IT',
  lat: 44.3316,
  lng: 9.2107,

  /* Telefono fisso del locale, come appare su Google */
  phoneDisplay: '0185 293296',
  phoneTel: '+390185293296',

  /* NUMERO WHATSAPP — formato internazionale, solo cifre, senza + e senza spazi.
     ATTENZIONE: qui c'è il numero fisso. WhatsApp funziona solo se quel numero
     è davvero registrato su WhatsApp Business. Se usate un cellulare per gli
     ordini, sostituite la riga qui sotto con quel numero (es. '393331234567'). */
  whatsapp: '390185293296',

  email: '',                       /* opzionale: se lo compili appare nel footer */
  rating: 3.7,
  reviews: 429,
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gelateria+Miki+Via+Tommaso+Bottaro+10+Santa+Margherita+Ligure',
  mapsEmbed: 'https://www.google.com/maps?q=Gelateria%20Miki%2C%20Via%20Tommaso%20Bottaro%2010%2C%2016038%20Santa%20Margherita%20Ligure%20GE&z=17&output=embed',
  timezone: 'Europe/Rome',

  /* Social: lascia vuoto per nascondere il link */
  instagram: '',
  facebook: ''
};

/* --------------------------------------------------------------------------
   ORARI — 0 = domenica, 1 = lunedì … 6 = sabato.
   Ogni giorno è una lista di fasce [apertura, chiusura] in minuti dalla
   mezzanotte. Una chiusura oltre le 24:00 si scrive sommando 24 ore:
   l'1:00 di notte = 25 * 60 = 1500. Giorno chiuso = lista vuota [].
   -------------------------------------------------------------------------- */
const HM = (h, m) => h * 60 + (m || 0);

const HOURS_SHOP = {
  0: [[HM(7, 0),  HM(24, 30)]],   /* domenica  07:00 – 00:30 */
  1: [[HM(7, 0),  HM(24, 30)]],   /* lunedì    07:00 – 00:30 */
  2: [],                          /* martedì   CHIUSO        */
  3: [[HM(7, 30), HM(24, 30)]],   /* mercoledì 07:30 – 00:30 */
  4: [[HM(7, 30), HM(25, 0)]],    /* giovedì   07:30 – 01:00  ← DA CONFERMARE */
  5: [[HM(7, 30), HM(25, 0)]],    /* venerdì   07:30 – 01:00 */
  6: [[HM(7, 0),  HM(26, 0)]]     /* sabato    07:00 – 02:00 */
};

const HOURS_DELIVERY = {
  0: [[HM(11, 0), HM(20, 0)]],    /* domenica  11:00 – 20:00 */
  1: [[HM(11, 0), HM(20, 0)]],    /* lunedì    11:00 – 20:00 */
  2: [],                          /* martedì   CHIUSO        */
  3: [[HM(11, 0), HM(20, 0)]],    /* mercoledì 11:00 – 20:00 */
  4: [[HM(11, 0), HM(20, 0)]],    /* giovedì   11:00 – 20:00 */
  5: [[HM(11, 0), HM(20, 0)]],    /* venerdì   11:00 – 20:00 */
  6: [[HM(11, 0), HM(20, 30)]]    /* sabato    11:00 – 20:30 */
};

/* --------------------------------------------------------------------------
   GUSTI
   n  = nome, resta in italiano in tutte le lingue (è il nome del prodotto)
   c  = colore della pallina sul sito
   g  = categoria: 'creme' | 'frutta' | 'speciali'
   top = true se è fra i più richiesti
   sorbetto = true se è un sorbetto a base d'acqua (senza latte)
   d  = descrizione breve, tradotta
   Per togliere un gusto dal sito basta cancellarne il blocco { … },
   virgola compresa.
   -------------------------------------------------------------------------- */
const FLAVOURS = [
  { id:'crema-miki', n:'Crema Miki', c:'#F2DFA8', g:'creme', top:true, d:{
    it:'La crema della casa, all’uovo.', en:'The house custard, made with egg.',
    de:'Unsere Hauscreme, mit Ei.', fr:'La crème maison, aux œufs.',
    es:'La crema de la casa, al huevo.', ar:'كريمة المحل، بالبيض.' }},

  { id:'fiordilatte', n:'Fiordilatte', c:'#FBF5E8', g:'creme', top:true, d:{
    it:'Solo latte, panna e zucchero.', en:'Just milk, cream and sugar.',
    de:'Nur Milch, Sahne und Zucker.', fr:'Juste lait, crème et sucre.',
    es:'Solo leche, nata y azúcar.', ar:'حليب وكريمة وسكر فقط.' }},

  { id:'stracciatella', n:'Stracciatella', c:'#F0E9DA', g:'creme', top:true, d:{
    it:'Fiordilatte con scaglie di fondente.', en:'Fiordilatte with dark chocolate shards.',
    de:'Fiordilatte mit Zartbittersplittern.', fr:'Fiordilatte et éclats de chocolat noir.',
    es:'Fiordilatte con virutas de chocolate negro.', ar:'فيوردي لاتي مع رقائق شوكولاتة داكنة.' }},

  { id:'nocciola', n:'Nocciola', c:'#C9975E', g:'creme', top:true, d:{
    it:'Nocciole tostate, niente altro.', en:'Roasted hazelnuts, nothing else.',
    de:'Geröstete Haselnüsse, sonst nichts.', fr:'Noisettes torréfiées, rien d’autre.',
    es:'Avellanas tostadas, nada más.', ar:'بندق محمّص، لا شيء غيره.' }},

  { id:'pistacchio', n:'Pistacchio', c:'#A9C06B', g:'creme', top:true, d:{
    it:'Pistacchi veri, senza coloranti.', en:'Real pistachios, no colouring.',
    de:'Echte Pistazien, ohne Farbstoffe.', fr:'De vraies pistaches, sans colorant.',
    es:'Pistachos de verdad, sin colorantes.', ar:'فستق حقيقي، بلا ألوان صناعية.' }},

  { id:'fondente', n:'Cioccolato Fondente', c:'#4A2C1E', g:'creme', d:{
    it:'Cacao amaro, denso e scuro.', en:'Bitter cocoa, dense and dark.',
    de:'Herber Kakao, dicht und dunkel.', fr:'Cacao amer, dense et sombre.',
    es:'Cacao amargo, denso y oscuro.', ar:'كاكاو مُرّ، كثيف وداكن.' }},

  { id:'bacio', n:'Bacio', c:'#6B4630', g:'creme', d:{
    it:'Cioccolato e nocciola insieme.', en:'Chocolate and hazelnut together.',
    de:'Schokolade und Haselnuss zusammen.', fr:'Chocolat et noisette réunis.',
    es:'Chocolate y avellana juntos.', ar:'شوكولاتة وبندق معًا.' }},

  { id:'zabaione', n:'Zabaione', c:'#EFD07A', g:'creme', d:{
    it:'Tuorlo d’uovo e vino dolce.', en:'Egg yolk and sweet wine.',
    de:'Eigelb und Süßwein.', fr:'Jaune d’œuf et vin doux.',
    es:'Yema de huevo y vino dulce.', ar:'صفار البيض ونبيذ حلو.' }},

  { id:'tiramisu', n:'Tiramisù', c:'#C9A87C', g:'creme', d:{
    it:'Caffè, mascarpone e cacao.', en:'Coffee, mascarpone and cocoa.',
    de:'Kaffee, Mascarpone und Kakao.', fr:'Café, mascarpone et cacao.',
    es:'Café, mascarpone y cacao.', ar:'قهوة وماسكاربوني وكاكاو.' }},

  { id:'caffe', n:'Caffè', c:'#7A5539', g:'creme', d:{
    it:'Espresso vero, niente aromi.', en:'Real espresso, no flavourings.',
    de:'Echter Espresso, ohne Aromen.', fr:'Vrai espresso, sans arômes.',
    es:'Espresso de verdad, sin aromas.', ar:'إسبريسو حقيقي، بلا نكهات مضافة.' }},

  { id:'amarena', n:'Amarena', c:'#E8DCC6', g:'creme', d:{
    it:'Fiordilatte con amarene sciroppate.', en:'Fiordilatte with sour cherries in syrup.',
    de:'Fiordilatte mit Sauerkirschen in Sirup.', fr:'Fiordilatte et griottes au sirop.',
    es:'Fiordilatte con guindas en almíbar.', ar:'فيوردي لاتي مع كرز حامض بالشراب.' }},

  { id:'panna-cotta', n:'Panna Cotta', c:'#F3E7D2', g:'creme', d:{
    it:'Con il caramello sopra.', en:'With caramel on top.',
    de:'Mit Karamell obendrauf.', fr:'Avec le caramel dessus.',
    es:'Con caramelo por encima.', ar:'مع الكراميل فوقها.' }},

  { id:'croccantino', n:'Croccantino', c:'#DAB77E', g:'creme', d:{
    it:'Granella di nocciola caramellata.', en:'Caramelised hazelnut brittle.',
    de:'Karamellisierter Haselnusskrokant.', fr:'Éclats de noisette caramélisée.',
    es:'Granillo de avellana caramelizada.', ar:'حبيبات بندق مكرمَل.' }},

  { id:'malaga', n:'Malaga', c:'#EADFCB', g:'creme', d:{
    it:'Uvetta e rum.', en:'Raisins and rum.',
    de:'Rosinen und Rum.', fr:'Raisins secs et rhum.',
    es:'Pasas y ron.', ar:'زبيب ورَم.' }},

  { id:'yogurt', n:'Yogurt', c:'#FBF7EF', g:'creme', d:{
    it:'Solo yogurt intero, acidulo.', en:'Whole-milk yoghurt, properly tangy.',
    de:'Vollmilchjoghurt, angenehm säuerlich.', fr:'Yaourt entier, bien acidulé.',
    es:'Yogur entero, bien ácido.', ar:'لبن كامل الدسم، حامض قليلًا.' }},

  { id:'menta', n:'Menta', c:'#86C9B4', g:'creme', d:{
    it:'Con le scaglie di cioccolato.', en:'With chocolate shards.',
    de:'Mit Schokoladensplittern.', fr:'Avec des éclats de chocolat.',
    es:'Con virutas de chocolate.', ar:'مع رقائق الشوكولاتة.' }},

  { id:'limone', n:'Limone', c:'#F4E58A', g:'frutta', sorbetto:true, top:true, d:{
    it:'Limoni della Riviera, acqua e zucchero.', en:'Riviera lemons, water and sugar.',
    de:'Zitronen der Riviera, Wasser und Zucker.', fr:'Citrons de la Riviera, eau et sucre.',
    es:'Limones de la Riviera, agua y azúcar.', ar:'ليمون الريفييرا، ماء وسكر.' }},

  { id:'fragola', n:'Fragola', c:'#E4738A', g:'frutta', sorbetto:true, d:{
    it:'Fragole frullate di giornata.', en:'Strawberries blended the same day.',
    de:'Am selben Tag pürierte Erdbeeren.', fr:'Fraises mixées le jour même.',
    es:'Fresas trituradas el mismo día.', ar:'فراولة مهروسة في اليوم نفسه.' }},

  { id:'pesca', n:'Pesca', c:'#F5B77E', g:'frutta', sorbetto:true, d:{
    it:'Pesche mature, in stagione.', en:'Ripe peaches, in season.',
    de:'Reife Pfirsiche, in der Saison.', fr:'Pêches mûres, de saison.',
    es:'Melocotones maduros, de temporada.', ar:'خوخ ناضج، في موسمه.' }},

  { id:'melone', n:'Melone', c:'#F3B98E', g:'frutta', sorbetto:true, d:{
    it:'Dolce e profumato, d’estate.', en:'Sweet and fragrant, in summer.',
    de:'Süß und duftend, im Sommer.', fr:'Doux et parfumé, en été.',
    es:'Dulce y aromático, en verano.', ar:'حلو وعَطِر، في الصيف.' }},

  { id:'frutti-bosco', n:'Frutti di Bosco', c:'#8C4A6B', g:'frutta', sorbetto:true, d:{
    it:'More, mirtilli e lamponi.', en:'Blackberries, blueberries and raspberries.',
    de:'Brombeeren, Heidelbeeren und Himbeeren.', fr:'Mûres, myrtilles et framboises.',
    es:'Moras, arándanos y frambuesas.', ar:'توت أسود وأزرق وتوت العليق.' }},

  { id:'mango', n:'Mango', c:'#F0AC4A', g:'frutta', sorbetto:true, d:{
    it:'Polpa piena, colore vero.', en:'Full pulp, honest colour.',
    de:'Volles Fruchtfleisch, echte Farbe.', fr:'Pulpe généreuse, couleur vraie.',
    es:'Pulpa abundante, color de verdad.', ar:'لبّ كامل، ولون طبيعي.' }},

  { id:'cocco', n:'Cocco', c:'#F7F2E8', g:'frutta', d:{
    it:'Cremoso, con il cocco a scaglie.', en:'Creamy, with coconut flakes.',
    de:'Cremig, mit Kokosraspeln.', fr:'Crémeux, avec des copeaux de coco.',
    es:'Cremoso, con coco en escamas.', ar:'كريمي، مع رقائق جوز الهند.' }},

  { id:'ananas', n:'Ananas', c:'#F2D66A', g:'frutta', sorbetto:true, d:{
    it:'Fresco e leggermente acidulo.', en:'Fresh and lightly tart.',
    de:'Frisch und leicht säuerlich.', fr:'Frais et légèrement acidulé.',
    es:'Fresco y ligeramente ácido.', ar:'منعش وحامض قليلًا.' }},

  { id:'anguria', n:'Anguria', c:'#E5636B', g:'frutta', sorbetto:true, d:{
    it:'Il gusto dell’estate, e basta.', en:'Summer in one scoop.',
    de:'Sommer in einer Kugel.', fr:'L’été en une boule.',
    es:'El verano en una bola.', ar:'الصيف في كرة واحدة.' }},

  { id:'lampone', n:'Lampone', c:'#CF4A6E', g:'frutta', sorbetto:true, d:{
    it:'Acido al punto giusto.', en:'Tart, exactly enough.',
    de:'Genau richtig säuerlich.', fr:'Acidulé, juste comme il faut.',
    es:'Ácido en su punto.', ar:'حامض بالقدر المناسب.' }},

  { id:'basilico', n:'Basilico', c:'#9CC46E', g:'speciali', top:true, d:{
    it:'Il basilico ligure, in versione fredda.', en:'Ligurian basil, served cold.',
    de:'Ligurisches Basilikum, eiskalt.', fr:'Le basilic ligure, version glacée.',
    es:'La albahaca de Liguria, en frío.', ar:'ريحان ليغوريا، باردًا.' }},

  { id:'crema-portofino', n:'Crema di Portofino', c:'#F0DEA6', g:'speciali', d:{
    it:'Crema al limone con i pinoli.', en:'Lemon custard with pine nuts.',
    de:'Zitronencreme mit Pinienkernen.', fr:'Crème au citron et pignons.',
    es:'Crema de limón con piñones.', ar:'كريمة ليمون مع الصنوبر.' }},

  { id:'cioccolato-vegan', n:'Cioccolato Vegan', c:'#503421', g:'speciali', sorbetto:true, d:{
    it:'Fondente all’acqua, senza latte.', en:'Water-based dark chocolate, no milk.',
    de:'Zartbitter auf Wasserbasis, ohne Milch.', fr:'Chocolat noir à l’eau, sans lait.',
    es:'Chocolate negro al agua, sin leche.', ar:'شوكولاتة داكنة بالماء، بلا حليب.' }}
];

/* --------------------------------------------------------------------------
   FORMATI dell'ordine. La chiave `k` corrisponde alla traduzione in i18n.js
   (fmt.cono, fmt.v500, …). `ico` è il nome dell'icona SVG in index.html.
   -------------------------------------------------------------------------- */
const FORMATS = [
  { id:'cono',      k:'fmt.cono',      ico:'cone' },
  { id:'coppetta',  k:'fmt.coppetta',  ico:'cup' },
  { id:'coppa',     k:'fmt.coppa',     ico:'sundae' },
  { id:'v250',      k:'fmt.v250',      ico:'tub' },
  { id:'v500',      k:'fmt.v500',      ico:'tub' },
  { id:'v750',      k:'fmt.v750',      ico:'tub' },
  { id:'v1000',     k:'fmt.v1000',     ico:'tub' },
  { id:'granita',   k:'fmt.granita',   ico:'glass' },
  { id:'frappe',    k:'fmt.frappe',    ico:'glass' }
];

/* Prodotti del bar mostrati nella sezione "Il bar" (testi in i18n.js) */
const BAR_ITEMS = [
  { k:'bar.p1', ico:'coffee' },
  { k:'bar.p2', ico:'croissant' },
  { k:'bar.p3', ico:'glass' },
  { k:'bar.p4', ico:'crepe' },
  { k:'bar.p5', ico:'cocktail' },
  { k:'bar.p6', ico:'sundae' },
  { k:'bar.p7', ico:'tub' },
  { k:'bar.p8', ico:'smoothie' }
];

/* --------------------------------------------------------------------------
   GUSTI IN EVIDENZA — le quattro card grandi sotto l'hero.
   Metti qui gli `id` dei gusti presi da FLAVOURS. Il colore della card si
   ricava da solo dal colore del gusto.
   -------------------------------------------------------------------------- */
const FEATURED = ['pistacchio', 'fragola', 'fondente', 'limone'];

/* I PIÙ RICHIESTI — la fila di card piccole. Anche qui, `id` da FLAVOURS. */
const SELLERS = ['crema-miki', 'stracciatella', 'nocciola', 'basilico', 'amarena'];

/* I quattro passaggi della sezione "Componi la tua coppa" (testi in i18n.js) */
const BUILD_STEPS = [
  { k: 'build.s1', ico: 'cone' },
  { k: 'build.s2', ico: 'tub' },
  { k: 'build.s3', ico: 'sundae' },
  { k: 'build.s4', ico: 'smoothie' }
];

/* --------------------------------------------------------------------------
   RECENSIONI
   ⚠️  I tre testi qui sotto sono SEGNAPOSTO, non recensioni vere.
   Prima di pubblicare, apri la pagina Google della gelateria, copia tre
   recensioni reali e incolla testo e nome al posto di `null`.
   Esempio:
     { t: 'Il pistacchio migliore della riviera.', a: 'Giulia P.', stars: 5 },
   Se lasci `null`, il sito mostra il testo di istruzioni: serve a ricordarti
   che vanno sostituite, e va tolto prima di andare online.
   -------------------------------------------------------------------------- */
const REVIEWS = [
  { t: null, a: null, stars: 5 },
  { t: null, a: null, stars: 5 },
  { t: null, a: null, stars: 4 }
];
