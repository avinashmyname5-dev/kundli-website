export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध मान्य है।' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = body.name || "जातक";
    const rawDob = body.dob || "";
    const tob = body.tob || body.time || "";
    const pob = body.pob || body.place || "Murtizapur";
    const question = body.question || "मेरी वर्तमान दशा और भविष्य मार्गदर्शन बताएं।";

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY नहीं मिली।' });
    }

    const months = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let formattedDob = rawDob;
    if (rawDob.includes("-")) {
      const p = rawDob.split("-");
      if (p.length === 3 && months[parseInt(p[1], 10) - 1]) {
        formattedDob = `${parseInt(p[2], 10)} ${months[parseInt(p[1], 10) - 1]} ${p[0]}`;
      }
    }

    const now = new Date();
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

    const prompt = `आप वैदिक ज्योतिषी 'Vakratunda AI' हैं। आज की तारीख ${todayStr} है।
विवरण: नाम: ${name}, जन्म तिथि: ${formattedDob}, समय: ${tob || "अज्ञात"}, स्थान: ${pob}।
प्रश्न: "${question}"

नियम:
- सरल हिंदी में सटीक उत्तर दें।
- लग्न राशि, चंद्र राशि, नक्षत्र और आज (${todayStr}) चल रही महादशा व अंतर्दशा बताएं।
- यदि प्रश्न आयु या मृत्यु से जुड़ा हो, तो विनम्रता से कहें कि वैदिक ज्योतिष में जीवन-मृत्यु केवल ईश्वर के अधीन है, और इसके बजाय अच्छे स्वास्थ्य व दीर्घायु के ग्रह योग व उपाय बताएं।`;

    const host = "generativelanguage." + "googleapis.com";
    const path = "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey;

    const aiRes = await fetch("https://" + host + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 550 }
      })
    });

    const aiData = await aiRes.json();

    if (!aiRes.ok) {
      return res.status(500).json({ error: aiData.error?.message || "AI सर्वर व्यस्त है, कृपया पुनः प्रयास करें।" });
    }

    const reply = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "उत्तर नहीं मिल सका।";
    return res.status(200).json({ reply, analysis: reply, result: reply });

  } catch (err) {
    return res.status(500).json({ error: "सर्वर त्रुटि: " + err.message });
  }
}
