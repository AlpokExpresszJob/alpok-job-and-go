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

  let lastError = '';

  // 1. ELSŐDLEGES: GROQ AI
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const gHost = 'api.groq' + '.com';
      const gUrl = 'https://' + gHost + '/openai/v1/chat/completions';
      const gRes = await fetch(gUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + groqKey
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5
        })
      });
      const gData = await gRes.json();
      const gText = gData?.choices?.[0]?.message?.content;
      if (gRes.ok && gText) {
        return res.status(200).json({ cv: gText });
      }
      lastError = 'Groq hiba: ' + (gData?.error?.message || gRes.status);
    } catch (e) {
      lastError = 'Groq kapcsolat: ' + e.message;
    }
  } else {
    lastError = 'Nincs GROQ_API_KEY a Vercelen';
  }

  // 2. TARTALÉK: GOOGLE GEMINI (gemini-3.5-flash-lite)
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const domain = 'generativelanguage' + '.googleapis.com';
      const fullUrl = 'https://' + domain + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + geminiKey;
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (response.ok && text) {
        return res.status(200).json({ cv: text });
      }
      lastError += ' | Google hiba: ' + (data?.error?.message || response.status);
    } catch (err) {
      lastError += ' | Google kapcsolat: ' + err.message;
    }
  }

  return res.status(500).json({ error: lastError });
}
