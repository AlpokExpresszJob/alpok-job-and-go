export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const {
      pkgName,
      price,
      couponCode,
      name,
      email,
      phone,
      address,
      birthDate,
      targetJob,
      experience,
      education,
      germanLevel,
      targetEmployers
    } = body;

    let generatedText = 'Nem történt AI önéletrajz generálás.';

    if (targetJob || experience) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Hiányzik a GEMINI_API_KEY a Vercel beállításokból!');
      }

      const prompt = `Te egy tapasztalt osztrák munkaerő-közvetítő és HR-szakértő vagy. Készíts egy profi, osztrák szabvány szerinti német nyelvű önéletrajzot (Lebenslauf) és egy rövid, meggyőző kísérőlevelet (Bewerbungsschreiben) az alábbi magyar nyelvű adatok alapján. Használj hiteles osztrák kifejezéseket (pl. Dienstgeber, Tätigkeiten, Führerschein, Staatsbürgerschaft: Ungarn). A végére tegyél egy rövid magyar nyelvű összefoglalót is a megrendelőnek.

Ügyfél adatai:
- Név: ${name || ''}
- Születési dátum: ${birthDate || ''}
- Lakcím: ${address || ''}
- Telefonszám: ${phone || ''}
- E-mail: ${email || ''}
- Megpályázott munkakör: ${targetJob || ''}
- Eddigi munkahelyek és tapasztalatok: ${experience || ''}
- Végzettség, szakma, jogosítvány: ${education || ''}
- Német nyelvtudás szintje: ${germanLevel || ''}`;

      const geminiRes = await fetch(
        `https://googleapis.com{apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );

      const geminiData = await geminiRes.json();
      generatedText =
        geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
        'Hiba történt az AI szöveg generálásakor.';
    }

    const fullMessage = `
ÚJ CSOMAG MEGRENDELÉS - ALPOK EXPRESSZ JOB & GO
================================================
Csomag: ${pkgName} (${price})
Kuponkód / Közlemény: ${couponCode || 'Nincs'}

ÜGYFÉL ADATAI:
- Név: ${name}
- E-mail: ${email}
- Telefon: ${phone || 'Nincs megadva'}
- Számlázási / Lakcím: ${address || 'Nincs megadva'}
- Születési dátum: ${birthDate || 'Nincs megadva'}
- Megpályázott munkakör: ${targetJob || 'Nincs megadva'}
- Felhívandó osztrák munkaadók (max. 3): ${targetEmployers || 'Nem kért telefonos hívást'}

================================================
AUTOMATIKUSAN GENERÁLT OSZTRÁK ÖNÉLETRAJZ ÉS KÍSÉRŐLEVÉL:
================================================

${generatedText}
`;

    const web3Res = await fetch('https://web3forms.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        access_key: 'f571e1d6-2561-4e81-9802-a1c695e99ebe',
        subject: `Új ${pkgName} megrendelés - ${name} (${couponCode})`,
        from_name: 'Alpok Expressz Job & Go',
        name: name,
        email: email,
        message: fullMessage
      })
    });

    const web3Data = await web3Res.json();
    return res.status(200).json({ success: web3Data.success });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
}
