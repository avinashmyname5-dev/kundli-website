import * as Astronomy from 'astronomy-engine';

const RASHIS = [
  "मेष (Aries)", "वृषभ (Taurus)", "मिथुन (Gemini)", "कर्क (Cancer)",
  "सिंह (Leo)", "कन्या (Virgo)", "तुला (Libra)", "वृश्चिक (Scorpio)",
  "धनु (Sagittarius)", "मकर (Capricorn)", "कुंभ (Aquarius)", "मीन (Pisces)"
];

const NAKSHATRAS = [
  "अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा",
  "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा",
  "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वभाद्रपद", "उत्तरभाद्रपद", "रेवती"
];

const RASHI_LORDS = [
  "मंगल", "शुक्र", "बुध", "चंद्र", "सूर्य", "बुध", "शुक्र", "मंगल", "बृहस्पति", "शनि", "शनि", "बृहस्पति"
];

function getLahiriAyanamsa(date) {
  const j2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
  const days = (date.getTime() - j2000) / (1000 * 60 * 60 * 24);
  const years = days / 365.25;
  return 23.853056 + (years * (50.290966 / 3600));
}

function normalizeDeg(deg) {
  let d = deg % 360;
  return d < 0 ? d + 360 : d;
}

function calculateLagna(date, lat, lon, ayanamsa) {
  const time = Astronomy.MakeTime(date);
  const gmst = Astronomy.SiderealTime(time);
  const lstHours = (gmst + lon / 15.0) % 24;
  const lstRad = (lstHours * 15.0) * Math.PI / 180.0;
  const epsRad = 23.4392911 * Math.PI / 180.0;
  const latRad = lat * Math.PI / 180.0;

  const y = Math.cos(lstRad);
  const x = -(Math.sin(lstRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  let tropLagna = Math.atan2(y, x) * 180.0 / Math.PI;
  tropLagna = normalizeDeg(tropLagna);
  return normalizeDeg(tropLagna - ayanamsa);
}

function getPlanetInfo(siderealDeg, lagnaRashiIndex) {
  const rashiIndex = Math.floor(siderealDeg / 30);
  const degInRashi = siderealDeg % 30;
  const nakshatraIndex = Math.floor(siderealDeg / (360 / 27));
  const house = ((rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
  return {
    rashi: RASHIS[rashiIndex],
    rashiIndex,
    lord: RASHI_LORDS[rashiIndex],
    degree: degInRashi.toFixed(2) + "°",
    nakshatra: NAKSHATRAS[nakshatraIndex],
    house
  };
}

function calculateVedicChart(dob, tob, lat, lon) {
  const [year, month, day] = dob.split('-').map(Number);
  const [hour, minute] = tob.split(':').map(Number);
  // Convert IST (UTC+5:30) to UTC
  const utcMillis = Date.UTC(year, month - 1, day, hour, minute) - (5.5 * 60 * 60 * 1000);
  const date = new Date(utcMillis);
  const time = Astronomy.MakeTime(date);
  const ayanamsa = getLahiriAyanamsa(date);

  const lagnaDeg = calculateLagna(date, lat, lon, ayanamsa);
  const lagnaRashiIndex = Math.floor(lagnaDeg / 30);
  const lagnaInfo = {
    rashi: RASHIS[lagnaRashiIndex],
    rashiIndex: lagnaRashiIndex,
    lord: RASHI_LORDS[lagnaRashiIndex],
    degree: (lagnaDeg % 30).toFixed(2) + "°",
    nakshatra: NAKSHATRAS[Math.floor(lagnaDeg / (360 / 27))]
  };

  const bodies = [
    { name: "सूर्य (Sun)", body: Astronomy.Body.Sun },
    { name: "चंद्र (Moon)", body: Astronomy.Body.Moon },
    { name: "मंगल (Mars)", body: Astronomy.Body.Mars },
    { name: "बुध (Mercury)", body: Astronomy.Body.Mercury },
    { name: "बृहस्पति (Jupiter)", body: Astronomy.Body.Jupiter },
    { name: "शुक्र (Venus)", body: Astronomy.Body.Venus },
    { name: "शनि (Saturn)", body: Astronomy.Body.Saturn }
  ];

  const planets = {};
  for (const item of bodies) {
    const vec = Astronomy.GeoVector(item.body, time, true);
    const ecl = Astronomy.Ecliptic(vec);
    const sidDeg = normalizeDeg(ecl.elon - ayanamsa);
    planets[item.name] = getPlanetInfo(sidDeg, lagnaRashiIndex);
  }

  // Mean Rahu & Ketu calculation
  const j2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
  const days = (date.getTime() - j2000) / (1000 * 60 * 60 * 24);
  const meanNodeTrop = normalizeDeg(125.04452 - 0.0529537648 * days);
  const rahuSid = normalizeDeg(meanNodeTrop - ayanamsa);
  const ketuSid = normalizeDeg(rahuSid + 180);

  planets["राहु (Rahu)"] = getPlanetInfo(rahuSid, lagnaRashiIndex);
  planets["केतु (Ketu)"] = getPlanetInfo(ketuSid, lagnaRashiIndex);

  return {
    lagna: lagnaInfo,
    planets,
    moonRashi: planets["चंद्र (Moon)"].rashi,
    sunRashi: planets["सूर्य (Sun)"].rashi,
    nakshatra: planets["चंद्र (Moon)"].nakshatra
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  try {
    const { action, birthDetails, message, history, planetName } = req.body || {};

    if (action === 'generate_kundli') {
      const { name, dob, tob, place, lat, lon } = birthDetails;
      const chart = calculateVedicChart(dob, tob, parseFloat(lat) || 20.73, parseFloat(lon) || 77.36);
      return res.status(200).json({ success: true, chart });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'Vercel में GEMINI_API_KEY सेट नहीं है। कृपया Vercel Settings > Environment Variables में GEMINI_API_KEY डालें और Redeploy करें।'
      });
    }

    let systemPrompt = `आप 'Vakratunda AI' हैं — एक अत्यंत विद्वान, सटीक और विनम्र वैदिक ज्योतिषी। हमेशा सरल, स्पष्ट और सम्मानजनक हिंदी में उत्तर दें।`;
    let userPrompt = message || "";

    if (birthDetails && birthDetails.chart) {
      systemPrompt += `

वर्तमान उपयोगकर्ता की सटीक वैदिक जन्म कुंडली विवरण:
नाम: ${birthDetails.name}
जन्म तिथि: ${birthDetails.dob}, समय: ${birthDetails.tob}, स्थान: ${birthDetails.place}
लग्न: ${birthDetails.chart.lagna.rashi} (${birthDetails.chart.lagna.degree})
चंद्र राशि: ${birthDetails.chart.moonRashi}, नक्षत्र: ${birthDetails.chart.nakshatra}
ग्रह स्थिति: ${JSON.stringify(birthDetails.chart.planets)}
इसी वास्तविक कुंडली के आधार पर ही सटीक फलादेश और उपाय बताएं।`;
    }

    if (action === 'planet_remedy') {
      userPrompt = `कृपया ${planetName} ग्रह के बारे में विस्तार से बताएं: इसका महत्व, शुभ-अशुभ प्रभाव, और सरल एवं प्रभावशाली वैदिक उपाय (मंत्र, दान, और दिनचर्या के उपाय) बताएं।`;
    }

    const contents = [];
    if (Array.isArray(history)) {
      for (const h of history.slice(-8)) {
        contents.push({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.text }]
        });
      }
    }
    contents.push({ role: 'user', parts: [{ text: userPrompt }] });

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents
      })
    });

    const data = await response.json();

    if (!response.ok) {
      const errMsg = data?.error?.message || 'Gemini API से संपर्क नहीं हो पाया।';
      return res.status(500).json({ error: `API Error: ${errMsg}` });
    }

    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'उत्तर प्राप्त नहीं हो सका।';
    return res.status(200).json({ success: true, reply: replyText });

  } catch (err) {
    return res.status(500).json({ error: `Server Error: ${err.message}` });
  }
}
