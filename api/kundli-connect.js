export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { dob, time, place, question } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel में GEMINI_API_KEY नहीं मिली।' });
    }

    // 1. स्थान के निर्देशांक (Latitude/Longitude) निकालना
    let lat = "20.73"; // डिफ़ॉल्ट Murtizapur
    let lon = "77.36";
    let displayPlace = place || "Murtizapur, Maharashtra";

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
    } catch (geoError) {
      console.log("Location lookup skipped, using default coordinates.");
    }

    // 2. Vakratunda AI के लिए निर्देश
    const prompt = `आप वैदिक ज्योतिषी 'Vakratunda AI' हैं। नीचे दिए गए जन्म विवरण के आधार पर सरल और सटीक हिंदी में कुंडली विश्लेषण करें:
- जन्म तिथि: ${dob}
- जन्म समय: ${time}
- जन्म स्थान: ${displayPlace} (Lat: ${lat}, Lon: ${lon})
- प्रश्न: ${question || "सामान्य भविष्य और जीवन मार्गदर्शन"}

ग्रहों की स्थिति, राशि, नक्षत्र और पूछे गए प्रश्न का स्पष्ट उत्तर दें।`;

    // 3. नए मॉडल (gemini-3.5-flash-lite) को कॉल करना
    const googleDomain = "generativelanguage." + "googleapis.com";
    const apiPath = "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=";
    const geminiUrl = "https://" + googleDomain + apiPath + apiKey;

    const aiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const aiData = await aiRes.json();

    if (!aiRes.ok) {
      throw new Error(aiData.error?.message || 'Gemini API ने जवाब नहीं दिया');
    }

    const reply = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "जवाब तैयार नहीं हो सका।";

    return res.status(200).json({ reply, analysis: reply, result: reply });

  } catch (error) {
    console.error("Backend Error:", error);
    return res.status(500).json({ error: `तकनीकी त्रुटि: ${error.message}` });
  }
}
