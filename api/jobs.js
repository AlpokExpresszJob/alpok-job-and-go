export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const kw = req.query.kw || 'Hotel';
  const loc = (req.query.loc || '').toLowerCase();

  try {
    const r = await fetch('https://europa.eu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        resultsPerPage: 30,
        page: 1,
        sortSearch: 'BEST_MATCH',
        keywords: [{ keyword: kw, searchScope: 'ALL' }],
        locationCodes: ['AT'],
        publicationPeriod: 'LAST_MONTH'
      })
    });
    const d = await r.json();
    const raw = d.jvs || [];

    const jobs = await Promise.all(raw.map(async (j) => {
      const title = j.title || 'Osztrák állásajánlat';
      const company = (j.employer && j.employer.name) ? j.employer.name : 'Osztrák munkáltató';
      const city = (j.locations && j.locations[0] && j.locations[0].cityName) ? j.locations[0].cityName : 'Ausztria';
      const zip = (j.locations && j.locations[0] && j.locations[0].postalCode) ? j.locations[0].postalCode : '';
      let lat = 47.52, lon = 14.55;

      try {
        const gRes = await fetch(`https://openstreetmap.org{zip}&city=${encodeURIComponent(city)}&country=Austria&format=json&limit=1`, {
          headers: { 'User-Agent': 'AlpokExpresszJobAndGo/1.0' }
        });
        const gData = await gRes.json();
        if (gData && gData[0]) {
          lat = parseFloat(gData[0].lat);
          lon = parseFloat(gData[0].lon);
        }
      } catch (e) {}

      return {
        t: title,
        h: company,
        c: zip ? `${zip} ${city}` : city,
        lat: lat,
        lon: lon,
        s: j.salary ? `${j.salary} €` : 'Kollektív szerződés szerint (KV)',
        url: 'https://europa.eu' + j.id + '?lang=hu'
      };
    }));

    const filtered = loc ? jobs.filter(x => x.c.toLowerCase().includes(loc)) : jobs;
    res.status(200).json({ jobs: filtered });
  } catch (e) {
    res.status(500).json({ jobs: [], error: e.message });
  }
}
