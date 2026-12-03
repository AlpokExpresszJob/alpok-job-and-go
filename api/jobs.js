export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const JOOBLE_KEY = 'a8a19185-a6cc-42f1-9754-33ec3f35f495';
  
  // Magyar keresőszavak automatikus fordítása németre az osztrák adatbázishoz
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

  try {
    // Élő Jooble Austria API lekérdezés (egész Ausztria)
    const joobleUrl = `https://jooble.org{JOOBLE_KEY}`;
    const response = await fetch(joobleUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keywords: searchKw,
        location: 'Österreich',
        page: 1
      })
    });

    const data = await response.json();
    const rawJobs = (data.jobs || []).slice(0, 20);

    // Osztrák városok GPS koordinátáinak lekérése a pontos km számításhoz
    const formattedJobs = await Promise.all(rawJobs.map(async (j) => {
      const city = j.location || 'Ausztria';
      let lat = 47.52, lon = 14.55;

      try {
        const cleanCity = city.split(',')[0].trim();
        const geoRes = await fetch(`https://openstreetmap.org{encodeURIComponent(cleanCity)}&country=Austria&format=json&limit=1`, {
          headers: { 'User-Agent': 'AlpokExpresszJobAndGo/1.0' }
        });
        const geoData = await geoRes.json();
        if (geoData && geoData[0]) {
          lat = parseFloat(geoData[0].lat);
          lon = parseFloat(geoData[0].lon);
        }
      } catch (e) {}

      return {
        t: j.title || 'Osztrák állásajánlat',
        h: j.company || 'Osztrák munkáltató',
        c: city,
        lat: lat,
        lon: lon,
        s: j.salary ? j.salary : 'Osztrák kollektív szerződés (KV) szerint',
        url: j.link
      };
    }));

    res.status(200).json({ jobs: formattedJobs });
  } catch (error) {
    res.status(500).json({ jobs: [], error: error.message });
  }
}
