export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Csak POST kérés engedélyezett' });

  const { name, birth, phone, email, address, jobs, exp, edu, lang, count } = req.body || {};
  if (!name || !jobs) return res.status(400).json({ error: 'Hiányzó név vagy munkakör' });

  const cvCount = Math.min(Math.max(parseInt(count) || 2, 1), 5);

  const prompt = `Készíts pontosan ${cvCount} darab, egymástól eltérő hangsúlyú vagy különböző munkakörökre szabott, hivatalos osztrák szabvány szerinti (Österreichischer Standard) német nyelvű önéletrajzot (Lebenslauf) és rövid motivációs levelet (Bewerbungsschreiben) az alábbi adatok alapján.
Minden változatot válassz el egyértelműen ezzel a jelöléssel: === DOKUMENTUM #1 ===, === DOKUMENTUM #2 === stb.
Ne írj magyar magyarázatot, kizárólag a kész, azonnal nyomtatható német szövegeket add vissza!

Jelentkező adatai:
- Név: ${name}
- Születési idő / hely: ${birth || 'Nincs megadva'}
- Telefon: ${phone || ''}
- E-mail: ${email || ''}
- Lakcím: ${address || ''}
- Megpályázni kívánt munkakör(ök) / állások: ${jobs}
- Szakmai tapasztalatok: ${exp || 'Általános tapasztalat, gyors tanulási készség'}
- Végzettség: ${edu || 'Szakmai / alapfokú végzettség'}
- Német nyelvtudás: ${lang || 'Alapszint (A1-A2)'}`;

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Hiányzik a GEMINI_API_KEY a Vercelen' });

    const domain = 'generativelanguage' + '.googleapis.com';
    const fullUrl = 'https://' + domain + '/v1beta/models/gemini-2.0-flash:generateContent?key=' + apiKey;

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(500).json({ error: data?.error?.message || 'Google API hiba' });
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return res.status(500).json({ error: 'Üres válasz érkezett az AI-tól' });

    return res.status(200).json({ cv: text });
  } catch (err) {
    return res.status(500).json({ error: 'Szerverhiba: ' + err.message });
  }
}
