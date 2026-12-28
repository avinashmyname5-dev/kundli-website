export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'केवल POST अनुरोध स्वीकार है।' });
  }

  try {
    const { name, dob, tob, time, pob, place, question } = req.body;
    const birthTime = tob || time || "अज्ञात";
    const birthPlace = pob || place || "अज्ञात";

    if (!dob || !question) {
      return res.status(400).json({ error: 'कृपया जन्मतिथि और प्रश्न दोनों भरें।' });
    }

    // 1. तारीख (YYYY-MM-DD) को साफ़ हिंदी शब्दों में बदलें
    const months = [
      "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
      "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"
    ];
    let formattedDob = dob;
    if (dob.includes('-')) {
      const parts = dob.split('-');
      if (parts[0].length === 4) {
        formattedDob = `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
      } else {
        formattedDob = `${parseInt(parts[0], 10)} ${months[parseInt(parts[1], 10) - 1]} ${parts[2]}`;
      }
    }

    // 2. आज की तारीख निकालें
    const today = new Date();
    const currentDate = `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'सर्वर पर GEMINI_API_KEY सेट नहीं है।' });
    }

    // 3. AI के लिए सख्त निर्देश
    const prompt = `आप एक अनुभवी वैदिक ज्योतिषी हैं। नीचे दिए गए सटीक जन्म विवरण के आधार पर सरल और स्पष्ट हिंदी में उत्तर दें:

- नाम: ${name || 'जातक'}
- जन्म तिथि: ${formattedDob} (इसे बिल्कुल यही तारीख मानें, महीना और दिन न बदलें)
- जन्म समय: ${birthTime}
- जन्म स्थान: ${birthPlace}
- आज की तारीख: ${currentDate}
- प्रश्न: ${question}

उत्तर का प्रारूप:
1. मुख्य कुंडली (लग्न राशि, चंद्र राशि, जन्म नक्षत्र और चरण)
2. वर्तमान दशा (${currentDate} के अनुसार चल रही महादशा और अंतर्दशा)
3. प्रश्न का सीधा और सटीक उत्तर
4. सरल और व्यावहारिक उपाय`;

    // 4. Gemini API कॉल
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
              temperature: 0.2,
              maxOutputTokens: 750
            }
          })
        }
      );

      const data = await response.json();
      if (response.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        replyText = data.candidates[0].content.parts[0].text;
        break;
      }
    }

    if (!replyText) {
      return res.status(500).json({ error: 'AI से जवाब नहीं मिल सका। कृपया थोड़ी देर बाद प्रयास करें।' });
    }

    return res.status(200).json({ reply: replyText });

  } catch (error) {
    console.error('Backend Error:', error);
    return res.status(500).json({ error: 'सर्वर में तकनीकी समस्या आई है।' });
  }
}
