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

  // Gyors GPS koordináták osztrák városokhoz és tartományokhoz (0 mp késleltetés)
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
    return { lat: 47.80, lon: 15.80 }; // Ausztria átlag
  }

  try {
    const joobleUrl = `https://jooble.org{JOOBLE_KEY}`;
    const response = await fetch(joobleUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keywords: searchKw,
        location: 'Austria',
        page: 1
      })
    });

    const data = await response.json();
    const rawJobs = (data.jobs || []).slice(0, 25);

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

    res.status(200).json({ jobs: formattedJobs });
  } catch (error) {
    res.status(500).json({ jobs: [], error: error.message });
  }
}
