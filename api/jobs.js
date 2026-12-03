export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const kw = (req.query.kw || '').toLowerCase();

  // Tartalék és alap osztrák adatbázis (ha a külső API lassú vagy nincs találat)
  const baseJobs = [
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
    t: j.t,
    h: j.h,
    c: j.c,
    lat: j.lat,
    lon: j.lon,
    s: j.s,
    url: 'https://' + 'europa.eu/eures/portal/jv-se/search?page=1&resultsPerPage=10&orderBy=BEST_MATCH&keywordsEverywhere=' + encodeURIComponent(j.kw) + '&locationCodes=at&lang=hu'
  }));

  try {
    // Élő német/osztrák állás API lekérdezése
    const apiRes = await fetch('https://arbeitnow.com');
    const apiData = await apiRes.json();
    const liveAtJobs = (apiData.data || [])
      .filter(item => {
        const loc = (item.location || '').toLowerCase();
        return loc.includes('austria') || loc.includes('österreich') || loc.includes('wien') || loc.includes('vienna') || loc.includes('graz') || loc.includes('linz') || loc.includes('salzburg') || loc.includes('innsbruck');
      })
      .map(item => ({
        t: item.title,
        h: item.company_name || 'Osztrák munkáltató',
        c: item.location || 'Ausztria',
        lat: 48.21,
        lon: 16.37,
        s: 'Osztrák bejelentett bér (KV szerint)',
        url: item.url
      }));

    const combined = [...liveAtJobs, ...baseJobs];
    const filtered = (kw && kw !== 'hotel')
      ? combined.filter(x => x.t.toLowerCase().includes(kw) || x.c.toLowerCase().includes(kw) || x.h.toLowerCase().includes(kw))
      : combined;

    res.status(200).json({ jobs: filtered.length > 0 ? filtered : baseJobs });
  } catch (e) {
    res.status(200).json({ jobs: baseJobs });
  }
}
