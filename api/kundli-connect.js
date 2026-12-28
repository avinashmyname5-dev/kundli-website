import * as Astronomy from 'astronomy-engine';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Only POST allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = (body.name || "जातक").trim();
    const rawDob = (body.dob || "").trim();
    const tob = (body.tob || body.time || "10:15").trim();
    const pob = (body.pob || body.place || "Murtizapur").trim();
    const question = (body.question || "मेरी संपूर्ण कुंडली और वर्तमान महादशा-अंतर्दशा का विस्तार से विश्लेषण करें।").trim();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY नहीं मिली।' });

    const months = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let formattedDob = rawDob;
    let birthDateObj = new Date("2003-08-07T04:45:00Z");

    if (rawDob.includes("-")) {
      const p = rawDob.split("-");
      if (p.length === 3 && months[parseInt(p[1], 10) - 1]) {
        formattedDob = `${parseInt(p[2], 10)} ${months[parseInt(p[1], 10) - 1]} ${p[0]}`;
        let hour = 12, minute = 0;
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

    const cities = {
      "murtizapur": [20.7317, 77.3639], "murtajapur": [20.7317, 77.3639],
      "akola": [20.7002, 77.0082], "amravati": [20.9320, 77.7523],
      "nagpur": [21.1458, 79.0882], "mumbai": [19.0760, 72.8777],
      "pune": [18.5204, 73.8567], "delhi": [28.7041, 77.1025]
    };
    const coords = cities[pob.toLowerCase()] || [20.7317, 77.3639];
    const lat = coords[0], lon = coords[1];

    const astroTime = Astronomy.MakeTime(birthDateObj);
    const daysJ2000 = (birthDateObj.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;
    const ayanamsa = 23.853056 + ((daysJ2000 / 365.25) * 0.0139694);
    const norm = (d) => ((d % 360) + 360) % 360;
    const nirayana = (d) => norm(d - ayanamsa);

    const rashis = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
    const fmtDeg = (d) => `${rashis[Math.floor(d / 30)]} (${Math.floor(d % 30)}°${Math.floor(((d % 30) % 1) * 60)}')`;

    const lstDeg = norm((Astronomy.SiderealTime(astroTime) * 15) + lon);
    const lstRad = lstDeg * Math.PI / 180, latRad = lat * Math.PI / 180, epsRad = 23.4392911 * Math.PI / 180;
    const ascRad = Math.atan2(Math.cos(lstRad), -Math.sin(lstRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad));
    const nirayanaAsc = nirayana(norm(ascRad * 180 / Math.PI));
    const lagnaIdx = Math.floor(nirayanaAsc / 30);

    const getLon = (b) => nirayana(Astronomy.Ecliptic(Astronomy.GeoVector(b, astroTime, true)).elon);
    const rahuLon = nirayana(norm(125.04452 - (1934.136261 * (daysJ2000 / 36525))));
    const ketuLon = norm(rahuLon + 180);

    const planets = [
      ["सूर्य", getLon(Astronomy.Body.Sun)], ["चंद्र", getLon(Astronomy.Body.Moon)],
      ["मंगल", getLon(Astronomy.Body.Mars)], ["बुध", getLon(Astronomy.Body.Mercury)],
      ["गुरु", getLon(Astronomy.Body.Jupiter)], ["शुक्र", getLon(Astronomy.Body.Venus)],
      ["शनि", getLon(Astronomy.Body.Saturn)], ["राहु", rahuLon], ["केतु", ketuLon]
    ];

    const planetText = planets.map(([pName, pLon]) => {
      const house = ((Math.floor(pLon / 30) - lagnaIdx + 12) % 12) + 1;
      return `${pName}: ${fmtDeg(pLon)} (${house}वां भाव)`;
    }).join(" | ");

    const moonLon = planets[1][1];
    const nakList = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वभाद्रपद", "उत्तरभाद्रपद", "रेवती"];
    const nakSpan = 360 / 27;
    const nakIdx = Math.floor(moonLon / nakSpan);
    const pada = Math.floor((moonLon % nakSpan) / (nakSpan / 4)) + 1;

    const dashas = [
      ["केतु", 7], ["शुक्र", 20], ["सूर्य", 6], ["चंद्र", 10], ["मंगल", 7],
      ["राहु", 18], ["गुरु", 16], ["शनि", 19], ["बुध", 17]
    ];
    const startIdx = nakIdx % 9;
    const remFrac = 1 - ((moonLon % nakSpan) / nakSpan);
    const now = new Date();
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const msYear = 365.2425 * 86400000;
    const fmtDate = (ms) => { const d = new Date(ms); return `${months[d.getMonth()]} ${d.getFullYear()}`; };

    let cursor = birthDateObj.getTime();
    let dashaInfo = "";

    for (let i = 0; i < 18; i++) {
      const [mName, mYrs] = dashas[(startIdx + i) % 9];
      const mStart = cursor;
      const mEnd = mStart + ((i === 0 ? mYrs * remFrac : mYrs) * msYear);
      if (now.getTime() >= mStart && now.getTime() < mEnd) {
        const mIdx = (startIdx + i) % 9;
        let aCur = mEnd - (mYrs * msYear);
        for (let j = 0; j < 9; j++) {
          const [aName, aYrs] = dashas[(mIdx + j) % 9];
          const aEnd = aCur + (((mYrs * aYrs) / 120) * msYear);
          if (now.getTime() >= aCur && now.getTime() < aEnd) {
            dashaInfo = `महादशा: ${mName} (${fmtDate(mStart)} - ${fmtDate(mEnd)}) | अंतर्दशा: ${aName} (${fmtDate(aCur)} - ${fmtDate(aEnd)})`;
            break;
          }
          aCur = aEnd;
        }
        break;
      }
      cursor = mEnd;
    }

    const prompt = `आप वैदिक ज्योतिषाचार्य 'Vakratunda AI' हैं। आज की तारीख: ${todayStr} है।
सटीक कुंडली डेटा (इन्हें न बदलें):
- नाम: ${name} | जन्म: ${formattedDob}, समय: ${tob}, स्थान: ${pob}
- लग्न: ${fmtDeg(nirayanaAsc)} | चंद्र राशि: ${rashis[Math.floor(moonLon / 30)]} | नक्षत्र: ${nakList[nakIdx]} (चरण ${pada})
- ग्रह स्थिति: ${planetText}
- वर्तमान दशा (${todayStr}): ${dashaInfo}
- प्रश्न: "${question}"

निर्देश: सरल हिंदी में विस्तार से पूरा उत्तर लिखें। पहले कुंडली और वर्तमान दशा बताएं, फिर प्रश्न का सटीक फल दें (आयु/मृत्यु का प्रश्न हो तो कहें कि जीवन-मृत्यु ईश्वर के अधीन है और दीर्घायु व स्वास्थ्य के योग बताएं), और अंत में 3 सरल उपाय पूरे लिखें।`;

    const models = ["gemini-2.5-flash-lite", "gemini-3.5-flash-lite", "gemini-3-flash-preview"];
    const host = "generativelanguage." + "googleapis.com";
    let reply = null, lastErr = "";

    for (const mod of models) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8500);
        const r = await fetch(`https://${host}/v1beta/models/${mod}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: 2048 }
          })
        });
        clearTimeout(t);
        const d = await r.json();
        if (r.ok && d.candidates?.[0]?.content?.parts?.[0]?.text) {
          reply = d.candidates[0].content.parts[0].text;
          break;
        }
        lastErr = d.error?.message || `${mod} व्यस्त है`;
      } catch (e) { lastErr = e.message; }
    }

    if (!reply) return res.status(500).json({ error: `AI सर्वर व्यस्त है (${lastErr})। कृपया पुनः प्रयास करें।` });
    return res.status(200).json({ reply, analysis: reply, result: reply });
  } catch (err) {
    return res.status(500).json({ error: "सर्वर त्रुटि: " + err.message });
  }
}
