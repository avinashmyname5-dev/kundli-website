export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const name = body.name || "जातक";
    const rawDob = body.dob || "";
    const tob = body.tob || body.time || "";
    const pob = (body.pob || body.place || "Murtizapur").trim();
    const question = body.question || "मेरी वर्तमान महादशा, अंतर्दशा और भविष्य का संक्षिप्त विश्लेषण करें।";

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY सेट नहीं है।' });
    }

    // 1. तारीख को साफ़ हिंदी शब्दों में बदलना
    const months = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    let formattedDob = rawDob;
    if (rawDob.includes("-")) {
      const parts = rawDob.split("-");
      if (parts.length === 3) {
        const monthIndex = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        if (months[monthIndex]) {
          formattedDob = `${day} ${months[monthIndex]} ${parts[0]}`;
        }
      }
    }

    // 2. आज की असली तारीख
    const now = new Date();
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

    // 3. सुपर-फास्ट लोकेशन कैश (बिना इंटरनेट देरी के तुरंत निर्देशांक)
    const fastCities = {
      "murtizapur": { lat: "20.73", lon: "77.36", name: "Murtizapur, Maharashtra" },
      "murtajapur": { lat: "20.73", lon: "77.36", name: "Murtizapur, Maharashtra" },
      "akola": { lat: "20.70", lon: "77.00", name: "Akola, Maharashtra" },
      "amravati": { lat: "20.93", lon: "77.75", name: "Amravati, Maharashtra" },
      "nagpur": { lat: "21.14", lon: "79.08", name: "Nagpur, Maharashtra" },
      "mumbai": { lat: "19.07", lon: "72.87", name: "Mumbai, Maharashtra" },
      "pune": { lat: "18.52", lon: "73.85", name: "Pune, Maharashtra" },
      "delhi": { lat: "28.70", lon: "77.10", name: "New Delhi, India" }
    };

    const cityKey = pob.toLowerCase();
    let lat = "20.73";
    let lon = "77.36";
    let displayPlace = pob;

    if (fastCities[cityKey]) {
      lat = fastCities[cityKey].lat;
      lon = fastCities[cityKey].lon;
      displayPlace = fastCities[cityKey].name;
    } else {
      // किसी नए शहर के लिए अधिकतम 1.5 सेकंड का तेज़ सर्च (ज़्यादा इंतज़ार नहीं करेगा)
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);
        const osmDomain = "nominatim." + "openstreetmap.org";
        const geoUrl = "https://" + osmDomain + "/search?q=" + encodeURIComponent(pob) + "&format=json&limit=1";
        
        const geoRes = await fetch(geoUrl, {
          headers: { 'User-Agent': 'VakratundaKundaliApp/1.0' },
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData && geoData.length > 0) {
            lat = geoData[0].lat;
            lon = geoData[0].lon;
            displayPlace = geoData[0].display_name;
          }
        }
      } catch (e) {
        // अगर 1.5 सेकंड में जवाब न आए तो तुरंत आगे बढ़ें
      }
    }

    // 4. संक्षिप्त और तेज़ वैदिक ज्योतिष प्रॉम्प्ट
    const prompt = `आप वैदिक ज्योतिषाचार्य 'Vakratunda AI' हैं। आज की तारीख: ${todayStr} है।
जातक विवरण: नाम: ${name} | जन्म तिथि: ${formattedDob} | समय: ${tob || "अज्ञात"} | स्थान: ${displayPlace} (${lat}, ${lon})
प्रश्न: "${question}"

सीधे और सटीक बुलेट पॉइंट्स में सरल हिंदी में उत्तर दें (अनावश्यक भूमिका न लिखें):
1. **मुख्य कुंडली:** सही लग्न राशि, चंद्र राशि और जन्म नक्षत्र।
2. **वर्तमान दशा (${todayStr} के अनुसार):** अभी चल रही महादशा और अंतर्दशा (कब से कब तक)।
3. **प्रश्न का सीधा उत्तर:** पूछे गए सवाल का सटीक और व्यावहारिक फल।
4. **सरल उपाय:** 2 छोटे और असरदार उपाय।`;

    // 5. तेज़ मॉडल्स की सूची (सबसे तेज़ मॉडल सबसे पहले)
    const models = [
      "gemini-3.5-flash-lite",
      "gemini-2.5-flash-lite",
      "gemini-3-flash-preview"
    ];

    const googleDomain = "generativelanguage." + "googleapis.com";
    let reply = null;
    let lastError = "";

    for (const modelName of models) {
      try {
        const apiPath = `/v1beta/models/${modelName}:generateContent?key=`;
        const geminiUrl = "https://" + googleDomain + apiPath + apiKey;

        const aiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 650
            }
          })
        });

        const aiData = await aiRes.json();

        if (aiRes.ok && aiData.candidates?.[0]?.content?.parts?.[0]?.text) {
          reply = aiData.candidates[0].content.parts[0].text;
          break;
        } else {
          lastError = aiData.error?.message || `${modelName} व्यस्त है`;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    if (!reply) {
      throw new Error(`सर्वर अभी व्यस्त है (${lastError})। कृपया कुछ सेकंड बाद प्रयास करें।`);
    }

    return res.status(200).json({ reply, analysis: reply, result: reply });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
