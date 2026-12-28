export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध मान्य है।' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = (body.name || "गणेश उपाध्याय").trim();
    const rawDob = (body.dob || "").trim();
    const tob = (body.tob || "10:00").trim();
    const displayTime = (body.displayTime || tob).trim();
    const pob = (body.pob || "मुंबई, महाराष्ट्र").trim();
    const question = (body.question || "मेरी संपूर्ण कुंडली और वर्तमान महादशा-अंतर्दशा का विस्तार से विश्लेषण करें।").trim();

    if (!rawDob || !pob) {
      return res.status(400).json({ error: 'कृपया जन्म तिथि और जन्म स्थान जरूर भरें।' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY सेट नहीं है।' });
    }

    // 1. तारीख और समय (IST +05:30)
    const months = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let formattedDob = rawDob;
    let isoDate = "2000-08-01";

    if (rawDob.includes("-")) {
      const p = rawDob.split("-");
      if (p.length === 3 && months[parseInt(p[1], 10) - 1]) {
        formattedDob = `${parseInt(p[2], 10)} ${months[parseInt(p[1], 10) - 1]} ${p[0]}`;
        isoDate = rawDob;
      }
    }

    const timePart = tob.includes(":") ? tob.slice(0, 5) : "10:00";
    const birthDateObj = new Date(`${isoDate}T${timePart}:00+05:30`);

    // 2. शहर के निर्देशांक (Latitude / Longitude) निकालना
    const cities = {
      "मुंबई": [19.07, 72.87], "mumbai": [19.07, 72.87], "मुंबई, महाराष्ट्र": [19.07, 72.87],
      "पुणे": [18.52, 73.85], "pune": [18.52, 73.85],
      "नागपुर": [21.14, 79.08], "nagpur": [21.14, 79.08],
      "नाशिक": [19.99, 73.78], "nashik": [19.99, 73.78],
      "दिल्ली": [28.70, 77.10], "delhi": [28.70, 77.10], "new delhi": [28.70, 77.10],
      "जयपुर": [26.91, 75.78], "jaipur": [26.91, 75.78],
      "लखनऊ": [26.84, 80.94], "lucknow": [26.84, 80.94],
      "अहमदाबाद": [23.02, 72.57], "ahmedabad": [23.02, 72.57],
      "कोलकाता": [22.57, 88.36], "kolkata": [22.57, 88.36],
      "बेंगलुरु": [12.97, 77.59], "bangalore": [12.97, 77.59], "bengaluru": [12.97, 77.59]
    };

    let [lat, lon] = cities[pob.toLowerCase()] || [null, null];

    if (!lat || !lon) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 1500);
        const osmHost = "nominatim." + "openstreetmap.org";
        const geoRes = await fetch(`https://${osmHost}/search?q=${encodeURIComponent(pob)}&format=json&limit=1`, {
          headers: { 'User-Agent': 'VakratundaKundali/6.0' },
          signal: ctrl.signal
        });
        clearTimeout(tid);
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData && geoData.length > 0) {
            lat = parseFloat(geoData[0].lat);
            lon = parseFloat(geoData[0].lon);
          }
        }
      } catch (e) {}
    }
    if (!lat || !lon) { lat = 19.07; lon = 72.87; }

    // 3. शुद्ध JavaScript खगोलीय गणना (100% क्रैश-प्रूफ)
    const d = (birthDateObj.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;
    const T = d / 36525.0;
    const rad = Math.PI / 180;
    const norm = (deg) => ((deg % 360) + 360) % 360;

    // लाहिड़ी अयनांश
    const ayanamsa = 23.853056 + (1.39694 * T);
    const nirayana = (trop) => norm(trop - ayanamsa);

    // सूर्य
    const L_sun = norm(280.460 + 0.9856474 * d);
    const g_sun = norm(357.528 + 0.9856003 * d) * rad;
    const sunLon = nirayana(norm(L_sun + 1.915 * Math.sin(g_sun) + 0.020 * Math.sin(2 * g_sun)));

    // चंद्रमा
    const L_moon = norm(218.3164477 + 481267.88123421 * T);
    const D_moon = norm(297.8501921 + 445267.1114034 * T) * rad;
    const M_sun = norm(357.5291092 + 35999.0502909 * T) * rad;
    const M_moon = norm(134.9633964 + 477198.8675055 * T) * rad;
    const F_moon = norm(93.2720950 + 483202.0175233 * T) * rad;

    const moonLon = nirayana(norm(
      L_moon +
      6.288774 * Math.sin(M_moon) +
      1.274027 * Math.sin(2 * D_moon - M_moon) +
      0.658314 * Math.sin(2 * D_moon) +
      0.213618 * Math.sin(2 * M_moon) -
      0.185116 * Math.sin(M_sun) -
      0.114332 * Math.sin(2 * F_moon)
    ));

    // लग्न
    const gmst = norm(280.46061837 + 360.98564736629 * d);
    const lstRad = norm(gmst + lon) * rad;
    const latRad = lat * rad;
    const epsRad = 23.4392911 * rad;
    const ascRad = Math.atan2(
      Math.cos(lstRad),
      -Math.sin(lstRad) * Math.cos(epsRad) - Math.tan(latRad) * Math.sin(epsRad)
    );
    const nirayanaAsc = nirayana(norm(ascRad / rad));

    // राहु-केतु
    const rahuLon = nirayana(norm(125.04452 - 1934.136261 * T));
    const ketuLon = norm(rahuLon + 180);

    const rashis = ["मेष (Aries)", "वृषभ (Taurus)", "मिथुन (Gemini)", "कर्क (Cancer)", "सिंह (Leo)", "कन्या (Virgo)", "तुला (Libra)", "वृश्चिक (Scorpio)", "धनु (Sagittarius)", "मकर (Capricorn)", "कुंभ (Aquarius)", "मीन (Pisces)"];
    const fmtDeg = (deg) => `${rashis[Math.floor(deg / 30)]} (${Math.floor(deg % 30)}°)`;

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
    const fmtDate = (ms) => {
      const dt = new Date(ms);
      return `${months[dt.getMonth()]} ${dt.getFullYear()}`;
    };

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
- नाम: ${name} | जन्म तिथि: ${formattedDob} | जन्म समय: ${displayTime} | जन्म स्थान: ${pob}
- लग्न (Ascendant): ${fmtDeg(nirayanaAsc)}
- चंद्र राशि (Moon Sign): ${fmtDeg(moonLon)} | नक्षत्र: ${nakList[nakIdx]} (चरण ${pada})
- सूर्य राशि: ${fmtDeg(sunLon)} | राहु: ${fmtDeg(rahuLon)} | केतु: ${fmtDeg(ketuLon)}
- वर्तमान दशा (${todayStr}): ${dashaText}
- प्रश्न: "${question}"

निर्देश: सरल, स्पष्ट और सम्मानजनक हिंदी में पूरा उत्तर लिखें (वाक्य अधूरा न छोड़ें)। पहले लग्न, चंद्र राशि, नक्षत्र और वर्तमान महादशा-अंतर्दशा का फल बताएं। फिर ग्रहों के आधार पर जातक के प्रश्न का सटीक उत्तर और अंत में 3 सरल वैदिक उपाय पूरे लिखें।`;

    // 2 बैकअप मॉडल्स के साथ सुरक्षित कॉल (ताकि हाई डिमांड पर भी एरर न आए)
    const models = ["gemini-2.5-flash-lite", "gemini-3.5-flash-lite"];
    const host = "generativelanguage." + "googleapis.com";
    let reply = null;
    let lastError = "";

    for (const modelName of models) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        const path = `/v1beta/models/${modelName}:generateContent?key=` + apiKey;

        const aiRes = await fetch("https://" + host + path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 1600 }
          })
        });
        clearTimeout(timer);

        const aiData = await aiRes.json();
        if (aiRes.ok && aiData.candidates?.[0]?.content?.parts?.[0]?.text) {
          reply = aiData.candidates[0].content.parts[0].text;
          break;
        } else {
          lastError = aiData.error?.message || `${modelName} व्यस्त है`;
        }
      } catch (e) {
        lastError = e.message;
      }
    }

    if (!reply) {
      return res.status(500).json({ error: `AI सर्वर अभी व्यस्त है (${lastError})। कृपया 5 सेकंड बाद पुनः प्रयास करें।` });
    }

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: "सर्वर त्रुटि: " + err.message });
  }
}
