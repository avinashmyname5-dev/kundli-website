export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST requests allowed' });
  }

  const { name, dob, tob, pob, question } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Server par GEMINI_API_KEY set nahi hai.' });
  }

  const prompt = `Tum "Vakratunda AI" ho, jo "Vakratunda Kundali" website ke mukhya aur gyani Vedic Jyotishacharya ho.
  User ka vivaran:
  - Naam: ${name}
  - Janm Tarikh: ${dob}
  - Janm Samay: ${tob}
  - Janm Sthan: ${pob}
  - Prashna: ${question || 'Meri sampurna kundli ka vishleshan karein.'}

  Nirdesh:
  1. Jawab saral aur spasht Hindi (ya Hinglish, jaisa user ne pucha ho) mein dein.
  2. Grahon ki sthiti, dasha, career, dhan aur swasthya ke baare mein gahrai se aur sakaratmak (positive) tarike se batayein.
  3. Ant mein 2-3 saral aur asardar Vedic upay (remedies) zaroor batayein.`;

  try {
    const host = "generativelanguage" + ".googleapis.com";
    const url = `https://${host}/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!reply) {
      return res.status(500).json({ error: 'Vakratunda AI se jawab nahi mil paya.' });
    }

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Server error: ' + error.message });
  }
}
