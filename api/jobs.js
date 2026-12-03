export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const JOOBLE_KEY = 'a8a19185-a6cc-42f1-9754-33ec3f35f495';

  const huToDe = {
    'pincér': 'Kellner',
    'felszolgáló': 'Kellner',
    'szakács': 'Koch',
    'kőműves': 'Maurer',
    'építőipar': 'Bau',
    'szobalány': 'Zimmermädchen',
    'takarító': 'Reinigung',
    'raktáros': 'Lagermitarbeiter',
    'targoncás': 'Staplerfahrer',
    'gyári': 'Produktion',
    'hegesztő': 'Schweißer',
    'lakatos': 'Schlosser',
    'recepciós': 'Rezeption',
    'mosogató': 'Küchenhilfe',
    'ápoló': 'Pflege',
    'idősgondozó': 'Betreuung'
  };

  let rawKw = (req.query.kw || 'Hotel').trim();
  let searchKw = huToDe[rawKw.toLowerCase()] || rawKw;

  function getAtCoords(locStr) {
    const l = (locStr || '').toLowerCase();
    if (l.includes('wien') || l.includes('vienna')) return { lat: 48.21, lon: 16.37 };
    if (l.includes('graz') || l.includes('steiermark')) return { lat: 47.07, lon: 15.44 };
    if (l.includes('oberwart') || l.includes('burgenland') || l.includes('eisenstadt') || l.includes('neusiedl')) return { lat: 47.29, lon: 16.20 };
    if (l.includes('wiener neustadt') || l.includes('niederösterreich') || l.includes('st. pölten')) return { lat: 47.81, lon: 16.25 };
    if (l.includes('linz') || l.includes('oberösterreich') || l.includes('wels')) return { lat: 48.31, lon: 14.29 };
    if (l.includes('salzburg') || l.includes('zell') || l.includes('gastein')) return { lat: 47.80, lon: 13.04 };
    if (l.includes('innsbruck') || l.includes('tirol') || l.includes('kitzbühel')) return { lat: 47.26, lon: 11.39 };
    if (l.includes('klagenfurt') || l.includes('villach') || l.includes('kärnten')) return { lat: 46.62, lon: 14.31 };
    if (l.includes('bregenz') || l.includes('vorarlberg') || l.includes('dornbirn')) return { lat: 47.50, lon: 9.75 };
    return { lat: 47.80, lon: 15.80 };
  }

  const fallbackJobs = [
    { cat: "hotel", t: "Reggeliztető pincér (Kellner/in)", c: "7431 Bad Tatzmannsdorf", h: "Thermenhotel Bad Tatzmannsdorf", lat: 47.34, lon: 16.23, s: "Bruttó 2.150 € + szállás", kw: "hotel kellner" },
    { cat: "hotel", t: "Szakács (Koch/Köchin)", c: "2872 Mönichkirchen", h: "Panoramahotel Wechsel", lat: 47.51, lon: 16.04, s: "Bruttó 2.550 € + szállás", kw: "hotel koch" },
    { cat: "kőműves", t: "Kőműves / Építőipari szakmunkás (Maurer)", c: "8230 Hartberg", h: "Bauunternehmen Süd GmbH", lat: 47.28, lon: 15.97, s: "Bruttó 2.780 €", kw: "maurer bau" },
    { cat: "kőműves", t: "Burkoló és szárazépítő (Fliesenleger)", c: "7400 Oberwart", h: "AlpenBau Burgenland", lat: 47.29, lon: 16.20, s: "Bruttó 2.720 €", kw: "bau trockenenbau" },
    { cat: "raktáros", t: "Raktári komissiózó / Targoncás (Lager)", c: "2351 Wiener Neudorf (Bécs)", h: "Logistikzentrum Süd", lat: 48.09, lon: 16.31, s: "Bruttó 2.290 €", kw: "lagermitarbeiter" },
    { cat: "raktáros", t: "Csomagoló és raktári kisegítő (Verpacker)", c: "7111 Parndorf", h: "Logistik Park Nord", lat: 47.99, lon: 16.86, s: "Bruttó 2.180 €", kw: "verpacker lager" },
    { cat: "gyári", t: "Hegesztő / Lakatos (Schweißer / Schlosser)", c: "8605 Kapfenberg", h: "Metalltechnik Steiermark", lat: 47.44, lon: 15.29, s: "Bruttó 2.890 €", kw: "schweisser metall" },
    { cat: "gyári", t: "Gyári operátor / Élelmiszeripari munkás", c: "2700 Wiener Neustadt", h: "Industriepark Süd", lat: 47.81, lon: 16.25, s: "Bruttó 2.240 €", kw: "produktion" },
    { cat: "takarító", t: "Szobalány / Irodatakarító (Reinigungskraft)", c: "1010 Wien (Bécs)", h: "CleanService Austria", lat: 48.21, lon: 16.36, s: "Bruttó 2.040 €", kw: "reinigungskraft" },
    { cat: "takarító", t: "Wellness és hotel takarító (Zimmermädchen)", c: "8010 Graz", h: "Schlossberghotel Graz", lat: 47.07, lon: 15.44, s: "Bruttó 2.050 €", kw: "zimmermädchen" },
    { cat: "ápoló", t: "Idősgondozó / Ápoló (Pflegekraft)", c: "3100 St. Pölten", h: "Seniorenresidenz NÖ", lat: 48.20, lon: 15.62, s: "Bruttó 2.580 €", kw: "pflegekraft" },
    { cat: "ápoló", t: "24 órás otthoni gondozó (Personenbetreuung)", c: "7000 Eisenstadt", h: "Pflegehilfe Burgenland", lat: 47.85, lon: 16.52, s: "Nettó 1.850 – 2.200 € / turnus", kw: "personenbetreuung" }
  ].map(j => ({
    cat: j.cat, t: j.t, h: j.h, c: j.c, lat: j.lat, lon: j.lon, s: j.s,
    url: 'https://' + 'europa.eu/eures/portal/jv-se/search?page=1&resultsPerPage=10&orderBy=BEST_MATCH&keywordsEverywhere=' + encodeURIComponent(j.kw) + '&locationCodes=at&lang=hu'
  }));

  try {
    let response = await fetch(`https://jooble.org{JOOBLE_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: JSON.stringify({ keywords: searchKw, location: '' })
    });

    if (!response.ok) {
      response = await fetch(`https://jooble.org{JOOBLE_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ keywords: searchKw, location: 'Austria' })
      });
    }

    if (response.ok) {
      const data = await response.json();
      const rawJobs = (data.jobs || []).slice(0, 25);
      if (rawJobs.length > 0) {
        const formattedJobs = rawJobs.map((j) => {
          const city = j.location || 'Ausztria';
          const coords = getAtCoords(city);
          return {
            t: (j.title || 'Osztrák állás').replace(/<[^>]*>?/gm, ''),
            h: j.company || 'Osztrák munkáltató',
            c: city,
            lat: coords.lat,
            lon: coords.lon,
            s: j.salary ? j.salary : 'Kollektív szerződés szerint (KV)',
            url: j.link
          };
        });
        return res.status(200).json({ jobs: formattedJobs });
      }
    }
  } catch (error) {}

  const q = rawKw.toLowerCase();
  const filteredFallback = (q && q !== 'hotel')
    ? fallbackJobs.filter(x => x.cat.includes(q) || x.t.toLowerCase().includes(q) || x.c.toLowerCase().includes(q))
    : fallbackJobs;

  res.status(200).json({ jobs: filteredFallback.length > 0 ? filteredFallback : fallbackJobs });
}
