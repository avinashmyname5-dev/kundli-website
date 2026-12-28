export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel mein GEMINI_API_KEY set nahi hai.' });
    }

    const { name, dob, time, place, question, prompt } = req.body;

    // 1. हाई-वैल्यू वैदिक ज्योतिष System Instruction
    const systemInstruction = `आप 'Vakratunda AI' हैं—भारत के सर्वश्रेष्ठ वैदिक ज्योतिष, पंचांग, नक्षत्र और वास्तु शास्त्र के महाज्ञानी। 
आपका काम जातक के जन्म विवरण के आधार पर अत्यंत सटीक, तार्किक, व्यावहारिक और सकारात्मक मार्गदर्शन देना है।

आपके उत्तर की संरचना हमेशा ऐसी होनी चाहिए:
1. **मूल कुंडली सारांश:** लग्न, चंद्र राशि, जन्म नक्षत्र और वर्तमान ग्रह स्थिति का संक्षिप्त विवरण।
2. **मुख्य विश्लेषण:** जातक के प्रश्न के अनुसार करियर, व्यापार, धन, और पारिवारिक योगों की गहराई से जांच।
3. **वर्तमान गोचर (Transit) प्रभाव:** आज के समय में शनि, गुरु और राहु-केतु का जातक पर क्या असर पड़ रहा है।
4. **3 अचूक और सरल वैदिक उपाय:** बिना किसी महंगे खर्च के, सात्विक और रोज़मर्रा में किए जा सकने वाले व्यावहारिक उपाय।

नियम:
- भाषा हमेशा शुद्ध, सरल, सम्मानजनक और स्पष्ट हिंदी रखें।
- अनावश्यक डराने वाली बातें न करें; हमेशा समाधान और आत्मविश्वास बढ़ाने वाला मार्ग दिखाएं।`;

    const userPrompt = prompt || `जातक का विवरण:
- पूरा नाम: ${name || 'जातक'}
- जन्म तिथि: ${dob || 'उपलब्ध नहीं'}
- जन्म समय: ${time || 'उपलब्ध नहीं'}
- जन्म स्थान: ${place || 'उपलब्ध नहीं'}

जातक का विशेष प्रश्न:
"${question || 'मेरी कुंडली के अनुसार मेरा आने वाला समय, व्यापार/करियर और जीवन कैसा रहेगा?'}"`;

    // 2. स्मार्ट मॉडल प्राथमिकता (पहले सबसे एडवांस Pro/Flash, फिर Lite बैकअप)
    const modelsToTry = [
      'gemini-3.5-flash',
      'gemini-3.5-flash-lite'
    ];

    const host = ['generativelanguage', 'googleapis', 'com'].join('.');
    let finalData = null;
    let lastError = 'AI से संपर्क नहीं हो पाया।';

    for (const modelName of modelsToTry) {
      const path = ['v1beta', 'models', `${modelName}:generateContent`].join('/');
      const endpoint = 'https://' + host + '/' + path;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }]
            }
          ],
          // लाइव ग्रह गोचर और पंचांग की सटीक जानकारी के लिए Google Search टूल
          tools: [{ googleSearch: {} }],
          generationConfig: {
            temperature: 0.7,
            topP: 0.9,
            maxOutputTokens: 2048
          }
        })
      });

      const data = await response.json();

      if (response.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        finalData = data;
        break;
      } else {
        lastError = data.error?.message || `Model ${modelName} failed`;
        console.warn(`Fallback triggered from ${modelName}:`, lastError);
      }
    }

    if (!finalData) {
      return res.status(500).json({ error: lastError });
    }

    const reply = finalData.candidates[0].content.parts
      .map(part => part.text || '')
      .join('')
      .trim();

    return res.status(200).json({
      reply,
      text: reply,
      result: reply,
      answer: reply
    });

  } catch (error) {
    console.error('Server Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
