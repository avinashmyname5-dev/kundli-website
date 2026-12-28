export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // फ्रंटएंड से आने वाले सभी नामों को स्वीकार करना ताकि कुछ भी खाली न रहे
    const body = req.body || {};
    const name = body.name || "जातक";
    const rawDob = body.dob || "";
    const tob = body.tob || body.time || "";
    const pob = body.pob || body.place || "Murtizapur, Maharashtra";
    const question = body.question || "मेरी वर्तमान महादशा, अंतर्दशा और भविष्य का संपूर्ण विश्लेषण करें।";

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY सेट नहीं है।' });
    }

    // 1. तारीख को साफ़ हिंदी शब्दों में बदलना ताकि AI दिन और महीने में कभी भ्रमित न हो
    const months = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let formattedDob = rawDob;
    if (rawDob.includes("-")) {
      // HTML date input हमेशा YYYY-MM-DD भेजता है (जैसे 2003-08-07)
      const parts = rawDob.split("-");
      if (parts.length === 3) {
        const year = parts[0];
        const monthIndex = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        if (months[monthIndex]) {
          formattedDob = `${day} ${months[monthIndex]} ${year}`;
        }
      }
    }

    // 2. आज की असली तारीख निकालना (ताकि 2026 के हिसाब से सही दशा चले)
    const now = new Date();
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

    // 3. स्थान के निर्देशांक (Latitude/Longitude) निकालना
    let lat = "20.73"; // डिफ़ॉल्ट Murtizapur
    let lon = "77.36";
    let displayPlace = pob;

    try {
      const osmDomain = "nominatim." + "openstreetmap.org";
      const geoUrl = "https://" + osmDomain + "/search?q=" + encodeURIComponent(displayPlace) + "&format=json&limit=1";
      const geoRes = await fetch(geoUrl, {
        headers: { 'User-Agent': 'VakratundaKundaliApp/1.0' }
      });
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (geoData && geoData.length > 0) {
          lat = geoData[0].lat;
          lon = geoData[0].lon;
          displayPlace = geoData[0].display_name;
        }
      }
    } catch (e) {
      console.log("Using default coordinates for Murtizapur.");
    }

    // 4. सटीक वैदिक ज्योतिष प्रॉम्प्ट
    const prompt = `आप भारत के सर्वश्रेष्ठ और अत्यंत ज्ञानी वैदिक ज्योतिषाचार्य 'Vakratunda AI' हैं।
आज की वर्तमान तारीख: ${todayStr} है। कृपया इसी तारीख के अनुसार जातक की सही वर्तमान आयु और वर्तमान महादशा व अंतर्दशा की गणना करें।

जातक का सटीक जन्म विवरण:
- पूरा नाम: ${name}
- जन्म तिथि: ${formattedDob} (असली तारीख यही है, दिन और महीने को बिल्कुल न बदलें)
- जन्म समय: ${tob ? tob : "उपलब्ध नहीं"}
- जन्म स्थान: ${displayPlace} (अक्षांश: ${lat}, देशांतर: ${lon})
- जातक का प्रश्न: "${question}"

निर्देश:
1. जवाब अत्यंत सरल, स्पष्ट और सम्मानजनक हिंदी में दें।
2. दिए गए सटीक जन्म समय (${tob}) और जन्म स्थान के आधार पर जातक की सही लग्न राशि, चंद्र राशि (Moon Sign), और जन्म नक्षत्र (चरण सहित) स्पष्ट रूप से बताएं।
3. विंशोत्तरी दशा पद्धति के अनुसार आज की तारीख (${todayStr}) पर कौन सी महादशा और कौन सी अंतर्दशा (और प्रत्यंतर दशा) चल रही है, उसकी सटीक समय-सीमा (कब से कब तक) लिखें।
4. जातक के प्रश्न का सीधा, व्यावहारिक और सकारात्मक उत्तर दें।
5. अंत में 2-3 सरल और असरदार वैदिक उपाय जरूर बताएं।`;

    // 5. Gemini API कॉल
    const googleDomain = "generativelanguage." + "googleapis.com";
    const apiPath = "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=";
    const geminiUrl = "https://" + googleDomain + apiPath + apiKey;

    const aiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3
        }
      })
    });

    const aiData = await aiRes.json();
    if (!aiRes.ok) {
      throw new Error(aiData.error?.message || 'Gemini API से जवाब नहीं मिला');
    }

    const reply = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "जवाब तैयार नहीं हो सका।";
    return res.status(200).json({ reply, analysis: reply, result: reply });

  } catch (error) {
    console.error("Server Error:", error);
    return res.status(500).json({ error: `तकनीकी त्रुटि: ${error.message}` });
  }
}
