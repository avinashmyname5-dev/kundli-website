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

    const userPrompt = prompt || `आप 'Vakratunda AI' हैं, एक अनुभवी वैदिक ज्योतिषी। नीचे दिए गए विवरण के आधार पर सरल, स्पष्ट और सकारात्मक हिंदी में कुंडली का फलादेश और मार्गदर्शन दें:
- नाम: ${name || 'जातक'}
- जन्म तिथि: ${dob || 'उपलब्ध नहीं'}
- जन्म समय: ${time || 'उपलब्ध नहीं'}
- जन्म स्थान: ${place || 'उपलब्ध नहीं'}
- विशेष प्रश्न: ${question || 'मेरा सामान्य भविष्य, करियर और जीवन कैसा रहेगा?'}`;

    const host = ['generativelanguage', 'googleapis', 'com'].join('.');
    const path = ['v1beta', 'models', 'gemini-2.5-flash:generateContent'].join('/');
    const endpoint = 'https://' + host + '/' + path;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: userPrompt }] }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API Error:', data);
      return res.status(500).json({ error: data.error?.message || 'Gemini API se error aaya' });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'कोई उत्तर प्राप्त नहीं हुआ।';
    return res.status(200).json({ reply, text: reply, result: reply, answer: reply });

  } catch (error) {
    console.error('Server Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
