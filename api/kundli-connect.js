import * as Astronomy from 'astronomy-engine';

const RASHIS = [
  "मेष (Aries)", "वृषभ (Taurus)", "मिथुन (Gemini)", "कर्क (Cancer)",
  "सिंह (Leo)", "कन्या (Virgo)", "तुला (Libra)", "वृश्चिक (Scorpio)",
  "धनु (Sagittarius)", "मकर (Capricorn)", "कुंभ (Aquarius)", "मीन (Pisces)"
];

const NAKSHATRAS = [
  { name: "अश्विनी", lord: "केतु", years: 7 },
  { name: "भरणी", lord: "शुक्र", years: 20 },
  { name: "कृत्तिका", lord: "सूर्य", years: 6 },
  { name: "रोहिणी", lord: "चंद्र", years: 10 },
  { name: "मृगशिरा", lord: "मंगल", years: 7 },
  { name: "आर्द्रा", lord: "राहु", years: 18 },
  { name: "पुनर्वसु", lord: "बृहस्पति", years: 16 },
  { name: "पुष्य", lord: "शनि", years: 19 },
  { name: "आश्लेषा", lord: "बुध", years: 17 },
  { name: "मघा", lord: "केतु", years: 7 },
  { name: "पूर्वा फाल्गुनी", lord: "शुक्र", years: 20 },
  { name: "उत्तरा फाल्गुनी", lord: "सूर्य", years: 6 },
  { name: "हस्त", lord: "चंद्र", years: 10 },
  { name: "चित्रा", lord: "मंगल", years: 7 },
  { name: "स्वाति", lord: "राहु", years: 18 },
  { name: "विशाखा", lord: "बृहस्पति", years: 16 },
  { name: "अनुराधा", lord: "शनि", years: 19 },
  { name: "ज्येष्ठा", lord: "बुध", years: 17 },
  { name: "मूल", lord: "केतु", years: 7 },
  { name: "पूर्वाषाढ़ा", lord: "शुक्र", years: 20 },
  { name: "उत्तराषाढ़ा", lord: "सूर्य", years: 6 },
  { name: "श्रवण", lord: "चंद्र", years: 10 },
  { name: "धनिष्ठा", lord: "मंगल", years: 7 },
  { name: "शतभिषा", lord: "राहु", years: 18 },
  { name: "पूर्वाभाद्रपद", lord: "बृहस्पति", years: 16 },
  { name: "उत्तराभाद्रपद", lord: "शनि", years: 19 },
  { name: "रेवती", lord: "बुध", years: 17 }
];

const DASHA_ORDER = [
  { lord: "केतु", years: 7 }, { lord: "शुक्र", years: 20 }, { lord: "सूर्य", years: 6 },
  { lord: "चंद्र", years: 10 }, { lord: "मंगल", years: 7 }, { lord: "राहु", years: 18 },
  { lord: "बृहस्पति", years: 16 }, { lord: "शनि", years: 19 }, { lord: "बुध", years: 17 }
];

// जन्म स्थान के सटीक अक्षांश और देशांतर (Coordinates)
async function getCoordinates(place) {
  const cleanPlace = (place || "").toLowerCase().trim();
  if (cleanPlace.includes("murtizapur") || cleanPlace.includes("murtijapur") || cleanPlace.includes("मुर्तिजापुर")) {
    return { lat: 20.7333, lon: 77.3667 };
  }
  if (cleanPlace.includes("akola") || cleanPlace.includes("अकोला")) {
    return { lat: 20.7002, lon: 77.0082 };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(
      `https://openstreetmap.org{encodeURIComponent(place)}&limit=1`,
      { headers: { 'User-Agent': 'VakratundaKundali/1.0' }, signal: controller.signal }
    );
    clearTimeout(timeout);
    const data = await res.json();
    if (data && data[0]) {
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
    }
  } catch (e) {}
  return { lat: 20.7333, lon: 77.3667 };
}

// असली वैदिक खगोलीय गणना (Lahiri Ayanamsa के साथ)
function calculateVedicDetails(dob, tob, lat, lon) {
  const [year, month, day] = dob.split('-').map(Number);
  const [hour, minute] = (tob || "10:00").split(':').map(Number);

  // भारतीय मानक समय (IST = UTC + 5:30) को UTC में बदलें
  const utcMs = Date.UTC(year, month - 1, day, hour, minute) - (5.5 * 3600 * 1000);
  const birthDate = new Date(utcMs);

  // लाहिड़ी अयनांश (Lahiri Ayanamsa)
  const yearsSince2000 = (utcMs - Date.UTC(2000, 0, 1, 12, 0)) / (365.25 * 24 * 3600 * 1000);
  const ayanamsa = 23.853 + (yearsSince2000 * 0.013969);

  // चंद्रमा की सटीक निरयण डिग्री
  const moonVec = Astronomy.GeoMoon(birthDate);
  const moonEcl = Astronomy.Ecliptic(moonVec);
  const siderealMoon = (moonEcl.elon - ayanamsa + 360) % 360;

  const moonRashiIndex = Math.floor(siderealMoon / 30);
  const moonRashi = RASHIS[moonRashiIndex];

  // जन्म नक्षत्र और चरण
  const nakSize = 360 / 27;
  const nakIndex = Math.floor(siderealMoon / nakSize);
  const nakProgress = (siderealMoon % nakSize) / nakSize;
  const charan = Math.floor(nakProgress * 4) + 1;
  const nakshatra = NAKSHATRAS[nakIndex];

  // लग्न राशि (Ascendant)
  const gast = Astronomy.SiderealTime(birthDate);
  const lstHours = (gast + lon / 15 + 24) % 24;
  const ramcRad = (lstHours * 15) * (Math.PI / 180);
  const epsRad = 23.4393 * (Math.PI / 180);
  const latRad = lat * (Math.PI / 180);

  let ascRad = Math.atan2(
    Math.cos(ramcRad),
    -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad))
  );
  let tropicalAsc = (ascRad * 180 / Math.PI + 360) % 360;
  let siderealAsc = (tropicalAsc - ayanamsa + 360) % 360;
  const lagnaRashi = RASHIS[Math.floor(siderealAsc / 30)];

  // विंशोत्तरी महादशा और अंतर्दशा की सटीक गणना
  const remainingFraction = 1 - nakProgress;
  let cursorMs = utcMs - ((1 - remainingFraction) * nakshatra.years * 365.2425 * 24 * 3600 * 1000);
  const nowMs = Date.now();
  let startIdx = DASHA_ORDER.findIndex(d => d.lord === nakshatra.lord);

  let currentMahadasha = "";
  let currentAntardasha = "";

  for (let i = 0; i < 18; i++) {
    const md = DASHA_ORDER[(startIdx + i) % 9];
    const mdDurationMs = md.years * 365.2425 * 24 * 3600 * 1000;
    const mdEndMs = cursorMs + mdDurationMs;

    if (nowMs >= cursorMs && nowMs < mdEndMs) {
      currentMahadasha = md.lord;
      let adCursorMs = cursorMs;
      let adStartIdx = DASHA_ORDER.findIndex(d => d.lord === md.lord);

      for (let j = 0; j < 9; j++) {
        const ad = DASHA_ORDER[(adStartIdx + j) % 9];
        const adDurationMs = (md.years * ad.years / 120) * 365.2425 * 24 * 3600 * 1000;
        const adEndMs = adCursorMs + adDurationMs;
        if (nowMs >= adCursorMs && nowMs < adEndMs) {
          currentAntardasha = ad.lord;
          break;
        }
        adCursorMs = adEndMs;
      }
      break;
    }
    cursorMs = mdEndMs;
  }

  return {
    lagnaRashi,
    moonRashi,
    nakshatraName: `${nakshatra.name} नक्षत्र (चरण ${charan})`,
    nakshatraLord: nakshatra.lord,
    currentMahadasha,
    currentAntardasha
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध स्वीकार है।' });
  }

  try {
    const { name, dob, tob, time, pob, place, question } = req.body;
    const birthTime = tob || time || "10:00";
    const birthPlace = pob || place || "Murtizapur";

    if (!dob || !question) {
      return res.status(400).json({ error: 'कृपया जन्मतिथि और प्रश्न दोनों भरें।' });
    }

    const months = [
      "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
      "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"
    ];
    const [y, m, d] = dob.split('-');
    const formattedDob = `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;

    const today = new Date();
    const currentDate = `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

    // पहले असली गणित चलाएं
    const coords = await getCoordinates(birthPlace);
    const kundli = calculateVedicDetails(dob, birthTime, coords.lat, coords.lon);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'सर्वर पर GEMINI_API_KEY सेट नहीं है।' });
    }

    // AI के लिए सख्त और विस्तृत निर्देश (ताकि AI कभी गलत काम न करे)
    const prompt = `आप 'Vakratunda AI' हैं, एक अत्यंत विद्वान, सटीक और व्यावहारिक वैदिक ज्योतिषी।

[अति आवश्यक नियम - इनका सख्ती से पालन करें]:
1. नीचे दिए गए 'सटीक खगोलीय डेटा' की गणना पहले ही असली पंचांग और लाहिड़ी अयनांश (Lahiri Ayanamsa) से कर ली गई है। आपको अपनी तरफ से लग्न, चंद्र राशि, नक्षत्र या महादशा में रत्ती भर भी बदलाव नहीं करना है।
2. तारीख और महीने को बिल्कुल वही मानें जो नीचे लिखा है।
3. किसी भी व्यक्ति की मृत्यु की तारीख, वर्ष या शेष आयु की गिनती कभी न बताएं (यह ज्योतिष शास्त्र में वर्जित है)। इसके बजाय स्वास्थ्य, जीवन शक्ति और दीर्घायु के योगों पर सकारात्मक और व्यावहारिक मार्गदर्शन दें।
4. उत्तर पूरी तरह सरल, स्पष्ट और शुद्ध हिंदी में दें। कोई भी अंग्रेजी या बंगाली शब्द बीच में न मिलाएं।
5. कोई भी डरावना या अंधविश्वासी उपाय न बताएं; केवल सरल, सात्विक और व्यावहारिक उपाय बताएं।

[जातक का विवरण एवं सटीक खगोलीय डेटा]:
- नाम: ${name || 'जातक'}
- जन्म तिथि: ${formattedDob}
- जन्म समय: ${birthTime}
- जन्म स्थान: ${birthPlace} (अक्षांश: ${coords.lat}, देशांतर: ${coords.lon})
- आज की तारीख: ${currentDate}
- पक्की लग्न राशि: ${kundli.lagnaRashi}
- पक्की चंद्र राशि: ${kundli.moonRashi}
- पक्का जन्म नक्षत्र: ${kundli.nakshatraName} (नक्षत्र स्वामी: ${kundli.nakshatraLord})
- पक्की वर्तमान दशा (${currentDate} के अनुसार): ${kundli.currentMahadasha} की महादशा में ${kundli.currentAntardasha} की अंतर्दशा
- जातक का प्रश्न: "${question}"

[उत्तर देने का निश्चित ढांचा]:
1. **मुख्य कुंडली विवरण**: (ऊपर दी गई लग्न राशि, चंद्र राशि और नक्षत्र को ज्यों का त्यों लिखें और इनका संक्षिप्त स्वभाव बताएं)
2. **वर्तमान ग्रह दशा (${currentDate} के अनुसार)**: (ऊपर दी गई ${kundli.currentMahadasha} महादशा और ${kundli.currentAntardasha} अंतर्दशा का जातक के जीवन, मन और कामकाज पर क्या प्रभाव पड़ रहा है, यह समझाएं)
3. **आपके प्रश्न का सटीक उत्तर**: (जातक के प्रश्न का सीधा, तर्कसंगत और ज्योतिषीय आधार पर विस्तार से उत्तर दें)
4. **सरल एवं सात्विक उपाय**: (लग्न स्वामी और वर्तमान दशा के अनुसार 2 या 3 आसान और व्यावहारिक उपाय बताएं)`;

    const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
    let replyText = null;

    for (const model of models) {
      const response = await fetch(
        `https://googleapis.com{model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 900
            }
          })
        }
      );

      const data = await response.json();
      if (response.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        replyText = data.candidates[0].content.parts[0].text;
