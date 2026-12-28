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
    const question = body.question || "मेरी संपूर्ण कुंडली और वर्तमान महादशा-अंतर्दशा का विश्लेषण करें।";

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

    const cities = {
      "murtizapur": [20.73, 77.36], "murtajapur": [20.73, 77.36],
      "akola": [20.70, 77.00], "amravati": [20.93, 77.75],
      "nagpur": [21.14, 79.08], "mumbai": [19.07, 72.87],
      "pune": [18.52, 73.85], "delhi": [28.70, 77.10]
    };
    const [lat, lon] = cities[pob.toLowerCase()] || [20.73, 77.36];

    // यही एक लाइन (MakeTime) क्रैश रोकती है
    const astroTime = Astronomy.MakeTime(birthDateObj);

    const daysJ2000 = (birthDateObj.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;
    const ayanamsa = 23.853 + ((daysJ2000 / 365.25) * 0.013969);
    const norm = (d) => ((d % 360) + 360) % 360;
    const nirayana = (d) => norm(d - ayanamsa);

    const rashis = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
    const fmtDeg = (d) => `${rashis[Math.floor(d / 30)]} (${Math.floor(d % 30)}°)`;

    // लग्न की सटीक गणना (astroTime के साथ)
    const gast = Astronomy.SiderealTime(astroTime);
    const lstRad = norm((gast * 15) + lon) * Math.PI / 180;
    const latRad = lat * Math.PI / 180;
    const epsRad = 23.4393 * Math.PI / 180;
    const ascRad = Math.atan2(Math.cos(lstRad), -Math.sin(lstRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad));
    const nirayanaAsc = nirayana(norm(ascRad * 180 / Math.PI));
    const lagnaIdx = Math.floor(nirayanaAsc / 30);

    // सभी 9 ग्रहों की गणना (astroTime के साथ)
    const getBodyLon = (nameStr) => nirayana(Astronomy.Ecliptic(Astronomy.GeoVector(nameStr, astroTime, true)).elon);
    const moonLon = nirayana(Astronomy.Ecliptic(Astronomy.GeoMoon(astroTime)).elon);
    const rahuLon = nirayana(norm(125.0445 - (1934.1363 * (daysJ2000 / 36525))));
    const ketuLon = norm(rahuLon + 180);

    const grahas = [
      ["सूर्य", getBodyLon("Sun")], ["चंद्र", moonLon], ["मंगल", getBodyLon("Mars")],
      ["बुध", getBodyLon("Mercury")], ["गुरु", getBodyLon("Jupiter")], ["शुक्र", getBodyLon("Venus")],
      ["शनि", getBodyLon("Saturn")], ["राहु", rahuLon], ["केतु", ketuLon]
    ];

    const grahaSummary = grahas.map(([gName, gLon]) => {
      const house = ((Math.floor(gLon / 30) - lagnaIdx + 12) % 12) + 1;
      return `${gName}: ${fmtDeg(gLon)} [${house}वां भाव]`;
    }).join(", ");

    // नक्षत्र और विंशोत्तरी दशा
    const nakList = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वभाद्रपद", "उत्तरभाद्रपद", "रेवती"];
    const nakSpan = 360 / 27;
    const nakIdx = Math.floor(moonLon / nakSpan);
    const pada = Math.floor((moonLon % nakSpan) / (nakSpan / 4)) + 1;

    const dashas = [["केतु", 7], ["शुक्र", 20], ["सूर्य", 6], ["चंद्र", 10], ["मंगल", 7], ["राहु", 18], ["गुरु", 16], ["शनि", 19], ["बुध", 17]];
    const startIdx = nakIdx % 9;
    const remFrac = 1 - ((moonLon % nakSpan) / nakSpan);
    const now = new Date();
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const msYear = 365.2425 * 86400000;
    const fmtDate = (ms) => { const d = new Date(ms); return `${months[d.getMonth()]} ${d.getFullYear()}`; };

    let cursor = birthDateObj.getTime();
    let dashaText = "";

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
            dashaText = `महादशा: ${mName} (${fmtDate(mStart)} से ${fmtDate(mEnd)} तक) | अंतर्दशा: ${aName} (${fmtDate(aCur)} से ${fmtDate(aEnd)} तक)`;
            break;
          }
          aCur = aEnd;
        }
        break;
      }
      cursor = mEnd;
    }

    const prompt = `आप वैदिक ज्योतिषी 'Vakratunda AI' हैं। आज की तारीख ${todayStr} है।
गणित से निकाली गई 100% सटीक कुंडली (इन्हें बिल्कुल न बदलें):
- नाम: ${name} | जन्म: ${formattedDob}, समय: ${tob}, स्थान: ${pob}
- लग्न: ${fmtDeg(nirayanaAsc)} | चंद्र राशि: ${rashis[Math.floor(moonLon / 30)]} | नक्षत्र: ${nakList[nakIdx]} (चरण ${pada})
- नवग्रह स्थिति: ${grahaSummary}
- वर्तमान दशा (${todayStr}): ${dashaText}
- प्रश्न: "${question}"

निर्देश: सरल हिंदी में विस्तार से पूरा उत्तर लिखें। पहले लग्न, चंद्र राशि, नक्षत्र और वर्तमान महादशा-अंतर्दशा का फल बताएं। फिर नवग्रहों की स्थिति के आधार पर प्रश्न का सटीक उत्तर और 3 सरल उपाय पूरे लिखें।`;

    const host = "generativelanguage." + "googleapis.com";
    const path = "/v1beta/models/gemini-2.5-flash-lite:generateContent?key=" + apiKey;

    const aiRes = await fetch("https://" + host + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1600 }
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
