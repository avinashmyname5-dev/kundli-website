import * as Astronomy from 'astronomy-engine';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = body.name || "जातक";
    const rawDob = body.dob || "";
    const tob = body.tob || body.time || "10:15";
    const pob = body.pob || body.place || "Murtizapur";
    const question = body.question || "मेरी वर्तमान महादशा, अंतर्दशा और भविष्य मार्गदर्शन बताएं।";

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY सेट नहीं है।' });

    const months = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let formattedDob = rawDob;
    let birthDateObj = new Date("2003-08-07T04:45:00Z");

    if (rawDob.includes("-")) {
      const p = rawDob.split("-");
      if (p.length === 3 && months[parseInt(p[1], 10) - 1]) {
        formattedDob = `${parseInt(p[2], 10)} ${months[parseInt(p[1], 10) - 1]} ${p[0]}`;
        let hour = 10, minute = 15;
        const cleanTime = tob.toUpperCase();
        const m = cleanTime.match(/(\d{1,2}):(\d{2})/);
        if (m) {
          hour = parseInt(m[1], 10);
          minute = parseInt(m[2], 10);
          if (cleanTime.includes("PM") && hour < 12) hour += 12;
          if (cleanTime.includes("AM") && hour === 12) hour = 0;
        }
        birthDateObj = new Date(`${rawDob}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+05:30`);
      }
    }

    // वही जांचा-परखा तरीका जो पहले चल चुका है
    const moonVec = Astronomy.GeoMoon(birthDateObj);
    const moonEcl = Astronomy.Ecliptic(moonVec);
    const yearDiff = (birthDateObj.getFullYear() - 2000) + (birthDateObj.getMonth() / 12);
    const ayanamsa = 23.85 + (yearDiff * 0.01396);
    const nirayanaMoon = (moonEcl.elon - ayanamsa + 360) % 360;

    const rashis = ["मेष (Aries)", "वृषभ (Taurus)", "मिथुन (Gemini)", "कर्क (Cancer)", "सिंह (Leo)", "कन्या (Virgo)", "तुला (Libra)", "वृश्चिक (Scorpio)", "धनु (Sagittarius)", "मकर (Capricorn)", "कुंभ (Aquarius)", "मीन (Pisces)"];
    const exactMoonRashi = rashis[Math.floor(nirayanaMoon / 30)];

    const nakshatras = [
      "अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा",
      "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा",
      "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वभाद्रपद", "उत्तरभाद्रपद", "रेवती"
    ];
    const nakSpan = 360 / 27;
    const nakIdx = Math.floor(nirayanaMoon / nakSpan);
    const pada = Math.floor((nirayanaMoon % nakSpan) / (nakSpan / 4)) + 1;
    const exactNakshatra = `${nakshatras[nakIdx]} (चरण ${pada})`;

    // विंशोत्तरी महादशा और अंतर्दशा की गणित
    const dashaOrder = [
      { name: "केतु (Ketu)", years: 7 }, { name: "शुक्र (Venus)", years: 20 }, { name: "सूर्य (Sun)", years: 6 },
      { name: "चंद्र (Moon)", years: 10 }, { name: "मंगल (Mars)", years: 7 }, { name: "राहु (Rahu)", years: 18 },
      { name: "गुरु (Jupiter)", years: 16 }, { name: "शनि (Saturn)", years: 19 }, { name: "बुध (Mercury)", years: 17 }
    ];
    const startIdx = nakIdx % 9;
    const remFrac = 1 - ((nirayanaMoon % nakSpan) / nakSpan);
    const now = new Date();
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const msYear = 365.2425 * 24 * 60 * 60 * 1000;
    const fmtDate = (ms) => { const d = new Date(ms); return `${months[d.getMonth()]} ${d.getFullYear()}`; };

    let cursor = birthDateObj.getTime();
    let dashaText = "";

    for (let i = 0; i < 18; i++) {
      const maha = dashaOrder[(startIdx + i) % 9];
      const mStart = cursor;
      const mEnd = mStart + ((i === 0 ? maha.years * remFrac : maha.years) * msYear);
      if (now.getTime() >= mStart && now.getTime() < mEnd) {
        const mIdx = (startIdx + i) % 9;
        let aCur = mEnd - (maha.years * msYear);
        for (let j = 0; j < 9; j++) {
          const antar = dashaOrder[(mIdx + j) % 9];
          const aEnd = aCur + (((maha.years * antar.years) / 120) * msYear);
          if (now.getTime() >= aCur && now.getTime() < aEnd) {
            dashaText = `महादशा: ${maha.name} (${fmtDate(mStart)} से ${fmtDate(mEnd)} तक) | अंतर्दशा: ${antar.name} (${fmtDate(aCur)} से ${fmtDate(aEnd)} तक)`;
            break;
          }
          aCur = aEnd;
        }
        break;
      }
      cursor = mEnd;
    }

    const prompt = `आप वैदिक ज्योतिषी 'Vakratunda AI' हैं। आज की तारीख ${todayStr} है।
सटीक विवरण (इन आंकड़ों को बिल्कुल न बदलें):
- नाम: ${name} | जन्म तिथि: ${formattedDob} | समय: ${tob} | स्थान: ${pob}
- चंद्र राशि: ${exactMoonRashi} | जन्म नक्षत्र: ${exactNakshatra}
- वर्तमान दशा (${todayStr}): ${dashaText}
- प्रश्न: "${question}"

निर्देश: सरल और स्पष्ट हिंदी में पूरा उत्तर लिखें (वाक्य अधूरा न छोड़ें)। पहले लग्न, चंद्र राशि (${exactMoonRashi}), नक्षत्र (${exactNakshatra}) और वर्तमान महादशा-अंतर्दशा (${dashaText}) का फल बताएं। फिर प्रश्न का सटीक उत्तर और 3 सरल उपाय पूरे लिखें।`;

    const host = "generativelanguage." + "googleapis.com";
    const path = "/v1beta/models/gemini-2.5-flash-lite:generateContent?key=" + apiKey;

    const aiRes = await fetch("https://" + host + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1500 }
      })
    });

    const aiData = await aiRes.json();
    if (!aiRes.ok) {
      return res.status(500).json({ error: aiData.error?.message || "AI सर्वर व्यस्त है, कृपया 5 सेकंड बाद पुनः प्रयास करें।" });
    }

    const reply = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "उत्तर तैयार नहीं हो सका।";
    return res.status(200).json({ reply, analysis: reply, result: reply });
  } catch (err) {
    return res.status(500).json({ error: "सर्वर त्रुटि: " + err.message });
  }
}
