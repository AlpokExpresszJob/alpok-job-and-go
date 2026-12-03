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
    'szobalány': 'Zimmermädchen',
    'takarító': 'Reinigung',
    'raktáros': 'Lagermitarbeiter',
    'gyári': 'Produktion',
    'recepciós': 'Rezeption',
    'mosogató': 'Küchenhilfe'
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
    { t: "Reggeliztető pincér (Kellner/in)", c: "7431 Bad Tatzmannsdorf", h: "Thermenhotel Bad Tatzmannsdorf", lat: 47.34, lon: 16.23, s: "Bruttó 2.150 € + szállás", kw: "hotel kellner" },
    { t: "À la carte felszolgáló (Servicekraft)", c: "7551 Stegersbach", h: "Wellnesshotel Stegersbach", lat: 47.16, lon: 16.17, s: "Bruttó 2.250 € + borravaló", kw: "hotel kellner" },
    { t: "Szobalány / Takarító (Zimmermädchen)", c: "7100 Neusiedl am See", h: "Seehotel Neusiedlersee", lat: 47.95, lon: 16.84, s: "Bruttó 2.020 €", kw: "hotel zimmermädchen" },
    { t: "Szakács (Koch/Köchin)", c: "2872 Mönichkirchen", h: "Panoramahotel Wechsel", lat: 47.51, lon: 16.04, s: "Bruttó 2.550 € + szállás", kw: "hotel koch" },
    { t: "Konyhai kisegítő (Küchenhilfe)", c: "2680 Semmering", h: "Alpengasthof Semmering", lat: 47.64, lon: 15.83, s: "Bruttó 1.980 € + ellátás", kw: "hotel küchenhilfe" },
    { t: "Kőműves / Építőipari szakmunkás (Maurer)", c: "8230 Hartberg", h: "Bauunternehmen Süd GmbH", lat: 47.28, lon: 15.97, s: "Bruttó 2.780 €", kw: "maurer bau" },
    { t: "Raktári komissiózó (Lagermitarbeiter)", c: "2351 Wiener Neudorf (Bécs)", h: "Logistikzentrum Süd", lat: 48.09, lon: 16.31, s: "Bruttó 2.290 €", kw: "lager" },
    { t: "Hotel recepciós (Rezeptionist/in)", c: "1010 Wien (Bécs)", h: "Hotel Rathauspark Wien", lat: 48.21, lon: 16.36, s: "Bruttó 2.400 €", kw: "hotel rezeption" },
    { t: "Szobalány / Housekeeping", c: "8010 Graz", h: "Schlossberghotel Graz", lat: 47.07, lon: 15.44, s: "Bruttó 2.050 €", kw: "hotel housekeeping" },
    { t: "Pincér teljes munkaidőben", c: "8970 Schladming", h: "Sporthotel Schladming", lat: 47.39, lon: 13.69, s: "Bruttó 2.380 € + szállás", kw: "hotel kellner" },
    { t: "Wellness és spa takarító", c: "5630 Bad Hofgastein", h: "Alpentherme Resort", lat: 47.17, lon: 13.11, s: "Bruttó 2.120 € + szállás", kw: "hotel reinigung" },
    { t: "Szakács / Reggeliztető séf", c: "6370 Kitzbühel", h: "Alpenresort Kitzbühel", lat: 47.45, lon: 12.39, s: "Bruttó 2.750 € + szállás", kw: "hotel koch" }
  ].map(j => ({
    t: j.t, h: j.h, c: j.c, lat: j.lat, lon: j.lon, s: j.s,
    url: 'https://' + 'europa.eu/eures/portal/jv-se/search?page=1&resultsPerPage=10&orderBy=BEST_MATCH&keywordsEverywhere=' + encodeURIComponent(j.kw) + '&locationCodes=at&lang=hu'
  }));

  let debugStatus = 'unknown';

  try {
    let response = await fetch(`https://jooble.org{JOOBLE_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: JSON.stringify({ keywords: searchKw, location: '' })
    });
    debugStatus = 'at.jooble status: ' + response.status;

    if (!response.ok) {
      response = await fetch(`https://jooble.org{JOOBLE_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ keywords: searchKw, location: 'Austria' })
      });
      debugStatus += ' | jooble.org status: ' + response.status;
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
        return res.status(200).json({ source: 'live-jooble', debug: debugStatus, jobs: formattedJobs });
      }
    }
  } catch (error) {
    debugStatus = 'error: ' + error.message;
  }

  const filteredFallback = (rawKw && rawKw.toLowerCase() !== 'hotel')
    ? fallbackJobs.filter(x => x.t.toLowerCase().includes(rawKw.toLowerCase()) || x.c.toLowerCase().includes(rawKw.toLowerCase()))
    : fallbackJobs;

  res.status(200).json({
    source: 'fallback',
    debug: debugStatus,
    jobs: filteredFallback.length > 0 ? filteredFallback : fallbackJobs
  });
}
