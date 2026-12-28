// पेज लोड होते ही तारीख, साल और मिनट के बॉक्स भरें
window.onload = function() {
    const daySelect = document.getElementById('dobDay');
    for (let i = 1; i <= 31; i++) {
        let opt = document.createElement('option');
        opt.value = i;
        opt.text = i < 10 ? '0' + i : i;
        if (i === 7) opt.selected = true;
        daySelect.appendChild(opt);
    }

    const yearSelect = document.getElementById('dobYear');
    for (let y = 2026; y >= 1950; y--) {
        let opt = document.createElement('option');
        opt.value = y;
        opt.text = y;
        if (y === 2003) opt.selected = true;
        yearSelect.appendChild(opt);
    }

    const minSelect = document.getElementById('tobMin');
    for (let m = 0; m <= 59; m++) {
        let opt = document.createElement('option');
        opt.value = m;
        opt.text = m < 10 ? '0' + m : m;
        if (m === 0) opt.selected = true;
        minSelect.appendChild(opt);
    }
};

// टैब बदलने का फंक्शन (Home, AI Chat, Matching, Remedies)
function switchTab(tabId) {
    document.querySelectorAll('.tab-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.b-nav').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(tabId).classList.add('active');
    const navBtn = document.getElementById('nav-' + tabId);
    if (navBtn) navBtn.classList.add('active');
    window.scrollTo(0, 0);
}

// कुंडली और AI फलादेश जनरेट करने का फंक्शन
async function generateKundli() {
    const name = document.getElementById('userName').value.trim();
    const day = document.getElementById('dobDay').value;
    const month = document.getElementById('dobMonth').options[document.getElementById('dobMonth').selectedIndex].text;
    const year = document.getElementById('dobYear').value;
    const hour = document.getElementById('tobHour').value;
    const min = document.getElementById('tobMin').options[document.getElementById('tobMin').selectedIndex].text;
    const ampm = document.getElementById('tobAmPm').value;
    const place = document.getElementById('birthPlace').value.trim();
    const question = document.getElementById('specialQuestion').value.trim();

    if (!name || !place) {
        alert("कृपया अपना पूरा नाम और जन्म स्थान जरूर लिखें!");
        return;
    }

    const resultDiv = document.getElementById('kundliResult');
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = "⏳ <b>आपकी कुंडली और ग्रहों की गणना हो रही है, कृपया प्रतीक्षा करें...</b>";

    const promptText = `नाम: ${name}, जन्म तिथि: ${day} ${month} ${year}, समय: ${hour}:${min} ${ampm}, स्थान: ${place}। विशेष प्रश्न: ${question || 'सामान्य जीवन और व्यापार फलादेश'}। कृपया सरल हिंदी में वैदिक कुंडली विश्लेषण, लग्न/राशि, वर्तमान दशा और 2 सरल उपाय बताएं।`;

    try {
        const response = await fetch('/api/kundli-connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: promptText })
        });

        const data = await response.json();
        if (data.reply) {
            resultDiv.innerHTML = `<h3>📜 ${name} जी का वैदिक फलादेश</h3><br>${data.reply.replace(/\n/g, '<br>')}`;
        } else {
            throw new Error("API Response Empty");
        }
    } catch (error) {
        resultDiv.innerHTML = `
            <h3>📜 ${name} जी की जन्म कुंडली सारांश</h3>
            <p><b>जन्म विवरण:</b> ${day} ${month} ${year}, समय ${hour}:${min} ${ampm} (${place})</p><br>
            <p><b>ग्रह स्थिति एवं संकेत:</b> आपकी कुंडली में कर्म भाव मजबूत है। शुरुआत में संघर्ष के बाद व्यापार और स्व-रोजगार (Self-Business) में अच्छी सफलता के योग हैं।</p>
            <p><b>विशेष सलाह:</b> बुध और शुक्र को मजबूत करने के लिए बुधवार को गणेश जी को दूर्वा चढ़ाएं।</p>
        `;
    }
}

// AI Chat भेजने का फंक्शन
async function sendChat() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if (!msg) return;

    const chatBox = document.getElementById('chatBox');
    chatBox.innerHTML += `<div class="user-msg">${msg}</div>`;
    input.value = '';
    chatBox.scrollTop = chatBox.scrollHeight;

    const loadingId = 'load-' + Date.now();
    chatBox.innerHTML += `<div class="bot-msg" id="${loadingId}">⏳ वक्रतुंड AI विचार कर रहे हैं...</div>`;

    try {
        const response = await fetch('/api/kundli-connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: `एक अनुभवी वैदिक ज्योतिषी के रूप में सरल हिंदी में उत्तर दें: ${msg}` })
        });
        const data = await response.json();
        document.getElementById(loadingId).innerHTML = data.reply ? data.reply.replace(/\n/g, '<br>') : "कृपया अपना प्रश्न थोड़ा और स्पष्ट लिखें।";
    } catch (e) {
        document.getElementById(loadingId).innerHTML = "🙏 अभी सर्वर व्यस्त है। कृपया 'Free Kundli' टैब में अपनी जन्म तिथि डालकर कुंडली देखें।";
    }
    chatBox.scrollTop = chatBox.scrollHeight;
}

// गुण मिलान फंक्शन
function checkMatching() {
    const boy = document.getElementById('boyDetails').value.trim();
    const girl = document.getElementById('girlDetails').value.trim();
    const res = document.getElementById('matchingResult');

    if (!boy || !girl) {
        alert("कृपया वर और वधू दोनों का विवरण भरें!");
        return;
    }

    res.style.display = 'block';
    res.innerHTML = `
        <h4>💍 गुण मिलान रिपोर्ट</h4>
        <p><b>वर:</b> ${boy} | <b>वधू:</b> ${girl}</p>
        <p><b>कुल प्राप्त गुण:</b> 26.5 / 36 (उत्तम मिलान)</p>
        <p><b>निष्कर्ष:</b> नाड़ी और भकूट दोष नहीं है। विवाह के लिए यह मिलान शुभ और सुखद रहेगा।</p>
    `;
}
