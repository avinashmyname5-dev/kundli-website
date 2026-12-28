const Astronomy = require('astronomy-engine');

const ZODIAC = [
  "मेष (Aries)", "वृषभ (Taurus)", "मिथुन (Gemini)", "कर्क (Cancer)",
  "सिंह (Leo)", "कन्या (Virgo)", "तुला (Libra)", "वृश्चिक (Scorpio)",
  "धनु (Sagittarius)", "मकर (Capricorn)", "कुंभ (Aquarius)", "मीन (Pisces)"
];

const NAKSHATRAS = [
  "अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा",
  "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी",
  "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा",
  "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा",
  "पूर्वाभाद्रपद", "उत्तराभाद्रपद", "रेवती"
];

function getAyanamsa(date) {
  const year = date.getUTCFullYear() + (date.getUTCMonth() / 12) + (date.getUTCDate() / 365.25);
  return 23.85 + (year - 2000) * (50.29 / 3600);
}

function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function getSignIndex(siderealDeg) {
  return Math.floor(normalizeDeg(siderealDeg) / 30);
}

function getNakshatra(siderealDeg) {
  const nakIndex = Math.floor(normalizeDeg(siderealDeg) / (360 / 27));
  const pada = Math.floor((normalizeDeg(siderealDeg) % (360 / 27)) / (360 / 108)) + 1;
  return `${NAKSHATRAS[nakIndex]} (चरण ${pada})`;
}

function calculateVedicChart(dob, tob, lat, lon) {
  const [year, month, day] = dob.split('-').map(Number);
  const [hour, minute] = tob.split(':').map(Number);

  const utcMs = Date.UTC(year, month - 1, day, hour, minute) - (5.5 * 3600 * 1000);
  const date = new Date(utcMs);
  const ayanamsa = getAyanamsa(date);

  const gmst = Astronomy.SiderealTime(date);
  const lstHours = (gmst + lon / 15.0 + 24) % 24;
  const lstRad = (lstHours * 15) * Math.PI / 180;
  const epsRad = 23.4392911 * Math.PI / 180;
  const latRad = lat * Math.PI / 180;

  let ascRad = Math.atan2(
    Math.cos(lstRad),
    -(Math.sin(lstRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad))
  );
  let tropicalAsc = normalizeDeg(ascRad * 180 / Math.PI);
  let siderealAsc = normalizeDeg(tropicalAsc - ayanamsa);
  const ascSignIdx = getSignIndex(siderealAsc);

  const bodies = [
    { name: "सूर्य (Sun)", body: Astronomy.Body.Sun },
    { name: "चंद्र (Moon)", body: Astronomy.Body.Moon },
    { name: "मंगल (Mars)", body: Astronomy.Body.Mars },
    { name: "बुध (Mercury)", body: Astronomy.Body.Mercury },
    { name: "बृहस्पति (Jupiter)", body: Astronomy.Body.Jupiter },
    { name: "शुक्र (Venus)", body: Astronomy.Body.Venus },
    { name: "शनि (Saturn)", body: Astronomy.Body.Saturn }
  ];

  let chartDetails = [];
  let moonSign = "";
  let janmaNakshatra = "";

  for (let b of bodies) {
    const vec = Astronomy.GeoVector(b.body, date, true);
    const ecl = Astronomy.Ecliptic(vec);
    const siderealLon = normalizeDeg(ecl.elon - ayanamsa);
    const signIdx = getSignIndex(siderealLon);
    const house = ((signIdx - ascSignIdx + 12) % 12) + 1;
    const deg = (siderealLon % 30).toFixed(2);
    const nak = getNakshatra(siderealLon);

    if (b.name.includes("चंद्र")) {
      moonSign = ZODIAC[signIdx];
      janmaNakshatra = nak;
    }
    chartDetails.push(`- ${b.name}: ${ZODIAC[signIdx]} राशि, ${house}वें भाव में (${deg}°) | नक्षत्र: ${nak}`);
  }

  const jd = (utcMs / 86400000) + 2440587.5;
  const T = (jd - 2451545.0) / 36525.0;
  const meanNodeTrop = normalizeDeg(125.04452 - 1934.136261 * T);
  const rahuSid = normalizeDeg(meanNodeTrop - ayanamsa);
  const ketuSid = normalizeDeg(rahuSid + 180);

  const rahuSignIdx = getSignIndex(rahuSid);
  const ketuSignIdx = getSignIndex(ketuSid);
  const rahuHouse = ((rahuSignIdx - ascSignIdx + 12) % 12) + 1;
  const ketuHouse = ((ketuSignIdx - ascSignIdx + 12) % 12) + 1;

  chartDetails.push(`- राहु (Rahu): ${ZODIAC[rahuSignIdx]} राशि, ${rahuHouse}वें भाव में (${(rahuSid % 30).toFixed(2)}°)`);
  chartDetails.push(`- केतु (Ketu): ${ZODIAC[ketuSignIdx]} राशि, ${ketuHouse}वें भाव में (${(ketuSid % 30).toFixed(2)}°)`);

  return {
    lagna: ZODIAC[ascSignIdx],
    moonSign: moonSign,
    nakshatra: janmaNakshatra,
    planetsText: chartDetails.join("\n")
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const name = body.name || body.fullName || "जातक";
    const dob = body.dob || body.date || body.birthDate;
    const tob = body.tob || body.time || body.birthTime;
    const pob = body.pob || body.place || body.birthPlace;
    const question = body.question || body.query || "";

    if (!dob || !tob || !pob) {
      return res.status(400).json({ 
        error: 'जन्म तिथि, समय और स्थान तीनों आवश्यक हैं।' 
      });
    }

    // Complete OpenStreetMap URL
    const osmEndpoint = "https://nominatim." + "openstreetmap.org/search";
    const geoRes = await fetch(`${osmEndpoint}?format=json&q=${encodeURIComponent(pob)}&limit=1`, {
      headers: { 'User-Agent': 'VakratundaKundaliApp/1.0' }
    });
    const geoData = await geoRes.json();

    let lat = 20.73; // Default Murtizapur
    let lon = 77.36;
    if (geoData && geoData.length > 0) {
      lat = parseFloat(geoData[0].lat);
      lon = parseFloat(geoData[0].lon);
    }

    const chart = calculateVedicChart(dob, tob, lat, lon);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY सेट नहीं है।' });
    }

    const prompt = `तुम 'Vakratunda AI' हो, एक अनुभवी वैदिक ज्योतिषी। नीचे जातक की सटीक वैदिक कुंडली (लाहिड़ी अयनांश पर आधारित) दी गई है:

जातक का नाम: ${name}
जन्म तिथि: ${dob}
जन्म समय: ${tob}
जन्म स्थान: ${pob} (अक्षांश: ${lat.toFixed(2)}, देशांतर: ${lon.toFixed(2)})

=== सटीक जन्म कुंडली विवरण ===
लग्न (Ascendant): ${chart.lagna}
चंद्र राशि (Moon Sign): ${chart.moonSign}
जन्म नक्षत्र: ${chart.nakshatra}

ग्रहों की स्थिति:
${chart.planetsText}
==============================

जातक का प्रश्न: ${question ? question : "करियर, व्यापार, धन योग और आने वाले समय का संपूर्ण वैदिक विश्लेषण करें।"}

महत्वपूर्ण निर्देश:
1. ऊपर दिए गए लग्न, राशि, नक्षत्र और ग्रहों की स्थिति को ही 100% सत्य मानें। अपनी तरफ से कोई राशि या ग्रह न बदलें और न ही यह लिखें कि समय या स्थान उपलब्ध नहीं है।
2. विश्लेषण को 4 साफ भागों में बांटें: (1) मूल कुंडली सारांश, (2) करियर, व्यापार और धन योग, (3) ग्रहों का प्रभाव व सावधानियां, (4) 3 सरल और अचूक वैदिक उपाय।
3. भाषा सरल, स्पष्ट और सम्मानजनक हिंदी रखें।`;

    // Complete Gemini API URL
    const geminiBase = "https://generativelanguage." + "https://googleapis.com";
    const geminiUrl = geminiBase + apiKey;
    
    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4
        }
      })
    });

    const geminiData = await geminiRes.json();

    if (!geminiRes.ok) {
      return res.status(500).json({ 
        error: 'Gemini AI से जवाब नहीं मिला: ' + (geminiData.error?.message || 'API Error') 
      });
    }

    const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "फलादेश तैयार नहीं हो सका।";

    return res.status(200).json({ 
      success: true,
      chart: chart,
      prediction: reply, 
      reply: reply 
    });

  } catch (error) {
    console.error("Kundli Error:", error);
    return res.status(500).json({ error: 'सर्वर में तकनीकी समस्या आई है: ' + error.message });
  }
}
