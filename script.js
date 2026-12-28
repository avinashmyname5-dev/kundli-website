const GRAH_LIST = [
    { n: 1, name: 'सूर्य (Sun)', en: 'Sun', icon: '☀️', desc: 'आत्मविश्वास, पिता, सरकारी काम और मान-सम्मान के कारक' },
    { n: 2, name: 'चंद्र (Moon)', en: 'Moon', icon: '🌙', desc: 'मन, माता, मानसिक शांति और धन प्रवाह के कारक' },
    { n: 3, name: 'मंगल (Mars)', en: 'Mars', icon: '🔥', desc: 'साहस, भूमि, ऊर्जा और मांगलिक दोष निवारण' },
    { n: 4, name: 'बुध (Mercury)', en: 'Mercury', icon: '🌿', desc: 'व्यापार, बुद्धि, वाणी और हिसाब-किताब के कारक' },
    { n: 5, name: 'गुरु (Jupiter)', en: 'Jupiter', icon: '🟡', desc: 'भाग्य, ज्ञान, विवाह, संतान और समृद्धि के कारक' },
    { n: 6, name: 'शुक्र (Venus)', en: 'Venus', icon: '💎', desc: 'लक्ष्मी, वैभव, प्रेम, कला और सुख-सुविधा के कारक' },
    { n: 7, name: 'शनि (Saturn)', en: 'Saturn', icon: '🪐', desc: 'कर्म, न्याय, साढ़ेसाती और ढैय्या शांति' },
    { n: 8, name: 'राहु (Rahu)', en: 'Rahu', icon: '🌑', desc: 'अचानक धन लाभ, भ्रम, विदेश और तकनीकी सफलता' },
    { n: 9, name: 'केतु (Ketu)', en: 'Ketu', icon: '☄️', desc: 'आध्यात्म, मोक्ष, गुप्त ज्ञान और बाधा निवारण' }
];

let currentKundliData = null;

window.onload = function() {
    document.getElementById('vakratunda-app').innerHTML = `
    <header id="main-header" class="top-header">
        <div class="brand-box">
            <svg viewBox="0 0 64 64" width="38" height="38">
                <circle cx="32" cy="32" r="30" fill="#1e1b4b" stroke="#fbbf24" stroke-width="3"/>
                <text x="32" y="40" font-size="24" text-anchor="middle" fill="#fbbf24" font-weight="bold">ॐ</text>
            </svg>
            <div>
                <div class="brand-title">VAKRATUNDA <span class="pro-tag">PRO</span></div>
                <p class="brand-sub">शाही वैदिक ज्योतिष एवं AI</p>
            </div>
        </div>
        <button class="saved-top-btn" onclick="openPage('saved-page')">📂 सेव (<span id="savedCountTop">0</span>)</button>
    </header>

    <div id="home-page" class="app-page active">
        <nav class="quick-nav">
            <div class="nav-item" onclick="openPage('kundli-form-page')"><div class="icon-circle gold-glow">📜</div><span>Free Kundli</span></div>
            <div class="nav-item" onclick="openPage('chat-page')"><div class="icon-circle dark-gold-glow">✨</div><span>Vakratunda AI</span></div>
            <div class="nav-item" onclick="openPage('matching-page')"><div class="icon-circle gold-glow">💍</div><span>Matching</span></div>
            <div class="nav-item" onclick="openPage('remedies-page')"><div class="icon-circle gold-glow">🪐</div><span>9 ग्रह उपाय</span></div>
        </nav>
        <section class="hero-banner" onclick="openPage('chat-page')">
            <div class="hero-text">
                <span class="badge">✦ VAKRATUNDA AI ENGINE</span>
                <h2>भारत का सबसे एडवांस वैदिक AI — कुंडली, ग्रह दोष और भविष्य जानें</h2>
                <button class="cta-btn">AI चैट शुरू करें ➔</button>
            </div>
            <svg viewBox="0 0 64 64" width="58" height="58"><circle cx="32" cy="32" r="29" fill="#0f172a" stroke="#fbbf24" stroke-width="2.5"/><text x="32" y="41" font-size="26" text-anchor="middle" fill="#fbbf24" font-weight="bold">ॐ</text></svg>
        </section>
        <div class="card">
            <div class="card-header-row"><h3>📂 मेरी सेव की हुई कुंडली</h3><button class="link-btn" onclick="openPage('saved-page')">सभी देखें ➔</button></div>
            <div id="homeSavedList"></div>
        </div>
    </div>

    <div id="kundli-form-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('home-page')">← होम</button><h3>📜 नई जन्म कुंडली बनाएं</h3><span class="vip-pill">VIP</span></div>
        <div class="card">
            <label>पूरा नाम</label><input type="text" id="userName" placeholder="उदा. अविनाश लड़े">
            <label>जन्म तिथि</label>
            <div class="row-3"><select id="dobDay"></select><select id="dobMonth"><option value="1">जनवरी</option><option value="2">फ़रवरी</option><option value="3">मार्च</option><option value="4">अप्रैल</option><option value="5">मई</option><option value="6">जून</option><option value="7">जुलाई</option><option value="8" selected>अगस्त</option><option value="9">सितंबर</option><option value="10">अक्टूबर</option><option value="11">नवंबर</option><option value="12">दिसंबर</option></select><select id="dobYear"></select></div>
            <label>जन्म समय</label>
            <div class="row-3"><select id="tobHour"></select><select id="tobMin"></select><select id="tobAmPm"><option value="AM">सुबह (AM)</option><option value="PM">शाम/रात (PM)</option></select></div>
            <label>जन्म स्थान (शहर/गाँव)</label><input type="text" id="birthPlace" placeholder="उदा. मूर्तिजापुर, महाराष्ट्र">
            <label>विशेष प्रश्न (वैकल्पिक)</label><input type="text" id="specialQuestion" placeholder="जैसे: व्यापार, धन लाभ, या विवाह?">
            <button class="primary-btn" onclick="generateKundli()">✨ प्रीमियम कुंडली तैयार करें ➔</button>
        </div>
    </div>

    <div id="kundli-report-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('home-page')">← होम</button><h3>✨ शाही जन्म पत्रिका</h3><button id="saveKundliBtn" class="save-action-btn" onclick="saveCurrentKundli()">💾 सेव करें</button></div>
        <div class="premium-profile-card"><div class="p-badge">✦ VAKRATUNDA ROYAL REPORT</div><h2 id="repName"></h2><p id="repDetails"></p></div>
        <div class="card report-text" id="repAiOutput"></div>
        <div class="action-footer-btns"><button class="secondary-btn" onclick="openPage('kundli-form-page')">➕ नई कुंडली बनाएं</button><button class="primary-btn" style="margin-top:0;" onclick="askAboutThisKundli()">💬 इस कुंडली पर AI से बात करें</button></div>
    </div>

    <div id="saved-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('home-page')">← होम</button><h3>📂 सेव की हुई कुंडली</h3><span class="vip-pill">SAVED</span></div>
        <div id="fullSavedList"></div>
    </div>

    <div id="chat-page" class="app-page ai-pro-screen">
        <div class="ai-top-bar"><button class="ai-back-btn" onclick="openPage('home-page')">←</button><div class="ai-header-center"><span class="ai-sparkle">✦</span><span>Vakratunda AI</span><span class="ai-model-badge">PRO</span></div><button class="ai-clear-btn" onclick="clearAiChat()">नया चैट</button></div>
        <div id="chatBox" class="ai-chat-stream"></div>
        <div class="ai-input-dock"><input type="text" id="chatInput" placeholder="Vakratunda AI से कुछ भी पूछें..." onkeypress="if(event.key==='Enter') sendChat()"><button class="ai-send-circle" onclick="sendChat()">➤</button></div>
    </div>

    <div id="matching-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('home-page')">← होम</button><h3>💍 शाही गुण मिलान</h3><span class="vip-pill">36 गुण</span></div>
        <div class="card">
            <div class="match-section-title">🤵 वर (लड़के) का विवरण</div>
            <label>वर का नाम</label><input type="text" id="boyName" placeholder="उदा. अविनाश लड़े">
            <label>वर की जन्म तारीख, समय और स्थान</label><input type="text" id="boyDob" placeholder="उदा. 07/08/2003, सुबह 10:00, मूर्तिजापुर">
            <div class="match-section-title" style="margin-top:18px;">👰 वधू (लड़की) का विवरण</div>
            <label>वधू का नाम</label><input type="text" id="girlName" placeholder="वधू का पूरा नाम">
            <label>वधू की जन्म तारीख, समय और स्थान</label><input type="text" id="girlDob" placeholder="उदा. 15/05/2005, शाम 04:30, अकोला">
            <button class="primary-btn" onclick="checkMatching()">💍 AI अष्टकूट गुण मिलान करें ➔</button>
        </div>
    </div>

    <div id="matching-report-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('matching-page')">← वापस</button><h3>💍 गुण मिलान रिपोर्ट</h3><span class="vip-pill">AI</span></div>
        <div class="premium-profile-card"><div class="p-badge">✦ वैदिक विवाह मिलान</div><h2 id="matchCoupleTitle"></h2><p>अष्टकूट एवं ग्रह मैत्री विश्लेषण</p></div>
        <div class="card report-text" id="matchingAiOutput"></div>
    </div>

    <div id="remedies-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('home-page')">← होम</button><h3>🪐 नवग्रह वैदिक उपाय</h3><span class="vip-pill">9 ग्रह</span></div>
        <p class="section-hint">किसी भी ग्रह पर क्लिक करें — Vakratunda AI आपको उस ग्रह के अचूक उपाय बताएगा:</p>
        <div class="grah-grid" id="grahGridContainer"></div>
    </div>

    <div id="grah-detail-page" class="app-page">
        <div class="page-top-bar"><button class="back-btn" onclick="openPage('remedies-page')">← सभी ग्रह</button><h3 id="grahPageTitle"></h3><span class="vip-pill">AI उपाय</span></div>
        <div class="premium-profile-card"><div class="p-badge" id="grahNumberBadge"></div><h2 id="grahHeroName"></h2><p id="grahHeroDesc"></p></div>
        <div class="card report-text" id="grahAiOutput"></div>
    </div>

    <footer id="bottom-nav-bar" class="bottom-nav">
        <button class="b-nav active" id="bnav-home-page" onclick="openPage('home-page')">🏠<br>Home</button>
        <button class="b-nav" id="bnav-kundli-form-page" onclick="openPage('kundli-form-page')">📜<br>Kundli</button>
        <button class="b-nav" id="bnav-chat-page" onclick="openPage('chat-page')">✨<br>AI Pro</button>
        <button class="b-nav" id="bnav-remedies-page" onclick="openPage('remedies-page')">🪐<br>उपाय</button>
    </footer>`;

    for (let i = 1; i <= 31; i++) document.getElementById('dobDay').add(new Option(i < 10 ? '0' + i : i, i, false, i === 7));
    for (let y = 2026; y >= 1950; y--) document.getElementById('dobYear').add(new Option(y, y, false, y === 2003));
    for (let h = 1; h <= 12; h++) document.getElementById('tobHour').add(new Option(h < 10 ? '0' + h : h, h, false, h === 10));
    for (let m = 0; m <= 59; m++) document.getElementById('tobMin').add(new Option(m < 10 ? '0' + m : m, m, false, m === 0));

    document.getElementById('grahGridContainer').innerHTML = GRAH_LIST.map(g => `
        <div class="grah-card" onclick="openGrahDetail(${g.n})">
            <span class="grah-num">${g.n}</span>
            <div class="grah-icon">${g.icon}</div>
            <h4>${g.name.split(' ')[0]}</h4>
            <p>${g.en}</p>
        </div>`).join('');

    clearAiChat();
    renderSavedKundlis();
};

async function askVakratundaAI(promptText) {
    const res = await fetch('/api/kundli-connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText })
    });
    const data = await res.json();
    if (!res.ok || !data.reply) throw new Error("Server Error");
    return data.reply.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
}

function openPage(pageId) {
    document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    document.getElementById('main-header').style.display = (pageId === 'home-page') ? 'flex' : 'none';
    document.getElementById('bottom-nav-bar').style.display = (pageId === 'chat-page') ? 'none' : 'flex';
    document.querySelectorAll('.b-nav').forEach(b => b.classList.remove('active'));
    const nav = document.getElementById('bnav-' + pageId);
    if (nav) nav.classList.add('active');
    if (pageId === 'home-page' || pageId === 'saved-page') renderSavedKundlis();
    window.scrollTo(0, 0);
}

async function generateKundli() {
    const name = document.getElementById('userName').value.trim();
    const place = document.getElementById('birthPlace').value.trim();
    if (!name || !place) return alert("कृपया नाम और जन्म स्थान जरूर लिखें!");

    const day = document.getElementById('dobDay').value;
    const month = document.getElementById('dobMonth').options[document.getElementById('dobMonth').selectedIndex].text;
    const year = document.getElementById('dobYear').value;
    const hour = document.getElementById('tobHour').value;
    const min = document.getElementById('tobMin').options[document.getElementById('tobMin').selectedIndex].text;
    const ampm = document.getElementById('tobAmPm').value;
    const q = document.getElementById('specialQuestion').value.trim();
    const details = `${day} ${month} ${year} | ${hour}:${min} ${ampm} | ${place}`;

    openPage('kundli-report-page');
    document.getElementById('repName').innerText = name;
    document.getElementById('repDetails').innerText = details;

    const btn = document.getElementById('saveKundliBtn');
    btn.innerText = "💾 सेव करें";
    btn.classList.remove('saved');

    const out = document.getElementById('repAiOutput');
    out.innerHTML = "⏳ <b>Vakratunda AI आपकी ग्रह स्थिति और फलादेश तैयार कर रहा है...</b>";

    try {
        const reply = await askVakratundaAI(`वैदिक ज्योतिषी के रूप में सरल हिंदी में कुंडली विश्लेषण करें: नाम ${name}, जन्म ${details}, प्रश्न: ${q || 'व्यापार, धन और भविष्य'}। लग्न/राशि, करियर/व्यापार योग और 2 अचूक उपाय बताएं।`);
        out.innerHTML = reply;
        currentKundliData = { id: Date.now(), name, details, aiText: reply };
    } catch (e) {
        out.innerHTML = "⚠️ AI सर्वर से संपर्क नहीं हो पाया। कृपया API Key और इंटरनेट जांचें।";
    }
}

function saveCurrentKundli() {
    if (!currentKundliData) return;
    let list = JSON.parse(localStorage.getItem('vakratunda_kundlis') || '[]');
    if (!list.some(i => i.id === currentKundliData.id)) {
        list.unshift(currentKundliData);
        localStorage.setItem('vakratunda_kundlis', JSON.stringify(list));
    }
    const btn = document.getElementById('saveKundliBtn');
    btn.innerText = "✅ सेव हो गई";
    btn.classList.add('saved');
    renderSavedKundlis();
}

function renderSavedKundlis() {
    let list = JSON.parse(localStorage.getItem('vakratunda_kundlis') || '[]');
    document.getElementById('savedCountTop').innerText = list.length;
    const empty = `<p class="empty-msg">अभी कोई कुंडली सेव नहीं है। "Free Kundli" पर क्लिक करके बनाएं।</p>`;

    document.getElementById('homeSavedList').innerHTML = list.length
        ? list.slice(0, 2).map(i => `<div class="saved-item-card"><div class="saved-item-info"><h4>📜 ${i.name}</h4><p>${i.details}</p></div><button class="view-btn" onclick="viewSavedKundli(${i.id})">फिर से देखें</button></div>`).join('')
        : empty;

    document.getElementById('fullSavedList').innerHTML = `<div class="card">${list.length
        ? list.map(i => `<div class="saved-item-card"><div class="saved-item-info"><h4>📜 ${i.name}</h4><p>${i.details}</p></div><div class="saved-item-actions"><button class="view-btn" onclick="viewSavedKundli(${i.id})">देखें</button><button class="del-btn" onclick="deleteSavedKundli(${i.id})">🗑️</button></div></div>`).join('')
        : empty}</div>`;
}

function viewSavedKundli(id) {
    const item = JSON.parse(localStorage.getItem('vakratunda_kundlis') || '[]').find(k => k.id === id);
    if (!item) return;
    currentKundliData = item;
    openPage('kundli-report-page');
    document.getElementById('repName').innerText = item.name;
    document.getElementById('repDetails').innerText = item.details;
    document.getElementById('repAiOutput').innerHTML = item.aiText;
    const btn = document.getElementById('saveKundliBtn');
    btn.innerText = "✅ सेव है";
    btn.classList.add('saved');
}

function deleteSavedKundli(id) {
    let list = JSON.parse(localStorage.getItem('vakratunda_kundlis') || '[]').filter(k => k.id !== id);
    localStorage.setItem('vakratunda_kundlis', JSON.stringify(list));
    renderSavedKundlis();
}

function askAboutThisKundli() {
    openPage('chat-page');
    if (currentKundliData) {
        usePrompt(`मेरी कुंडली (${currentKundliData.name}, ${currentKundliData.details}) के आधार पर मुझे व्यापार और भविष्य के लिए सबसे जरूरी सलाह दें।`);
    }
}

function usePrompt(t) {
    document.getElementById('chatInput').value = t;
    sendChat();
}

function clearAiChat() {
    document.getElementById('chatBox').innerHTML = `<div class="ai-welcome-box"><div class="ai-big-emblem">ॐ</div><h2>नमस्ते, मैं Vakratunda AI हूँ</h2><p>आपका व्यक्तिगत वैदिक ज्योतिष एवं भविष्य सलाहकार:</p><div class="prompt-chips"><button onclick="usePrompt('मेरी कुंडली के अनुसार व्यापार और धन लाभ के क्या योग हैं?')">💼 व्यापार और धन योग</button><button onclick="usePrompt('मेरी कुंडली में कौन सा ग्रह कमजोर है और उसे कैसे मजबूत करें?')">🪐 कमजोर ग्रह के उपाय</button><button onclick="usePrompt('मेरा भाग्योदय और सबसे अच्छा समय कब आएगा?')">✨ भाग्योदय कब होगा?</button></div></div>`;
}

async function sendChat() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if (!msg) return;

    const box = document.getElementById('chatBox');
    const w = box.querySelector('.ai-welcome-box');
    if (w) w.remove();

    box.innerHTML += `<div class="ai-user-bubble">${msg}</div>`;
    input.value = '';
    const id = 'l-' + Date.now();
    box.innerHTML += `<div class="ai-bot-bubble" id="${id}">✦ Vakratunda AI विचार कर रहे हैं...</div>`;
    box.scrollTop = box.scrollHeight;

    try {
        document.getElementById(id).innerHTML = await askVakratundaAI(`आप Vakratunda AI हैं, एक ज्ञानी वैदिक ज्योतिषी। सरल हिंदी में उत्तर दें: ${msg}`);
    } catch (e) {
        document.getElementById(id).innerHTML = "⚠️ सर्वर से जुड़ने में समस्या आ रही है। कृपया API Key जांचें।";
    }
    box.scrollTop = box.scrollHeight;
}

async function checkMatching() {
    const bN = document.getElementById('boyName').value.trim(), bD = document.getElementById('boyDob').value.trim();
    const gN = document.getElementById('girlName').value.trim(), gD = document.getElementById('girlDob').value.trim();

    if (!bN || !bD || !gN || !gD) return alert("कृपया वर और वधू दोनों का विवरण भरें!");

    openPage('matching-report-page');
    document.getElementById('matchCoupleTitle').innerText = `${bN} ❤️ ${gN}`;
    const out = document.getElementById('matchingAiOutput');
    out.innerHTML = "⏳ <b>Vakratunda AI अष्टकूट गुण मिलान कर रहा है...</b>";

    try {
        out.innerHTML = await askVakratundaAI(`वर ${bN} (${bD}) और वधू ${gN} (${gD}) का वैदिक अष्टकूट गुण मिलान (36 में से गुण), नाड़ी/भकूट/मांगलिक दोष और वैवाहिक भविष्य सरल हिंदी में बताएं।`);
    } catch (e) {
        out.innerHTML = "⚠️ गुण मिलान रिपोर्ट लोड नहीं हो सकी।";
    }
}

async function openGrahDetail(num) {
    const g = GRAH_LIST.find(x => x.n === num);
    openPage('grah-detail-page');
    document.getElementById('grahPageTitle').innerText = `${g.n}. ${g.name}`;
    document.getElementById('grahNumberBadge').innerText = `नवग्रह क्रमांक #${g.n}`;
    document.getElementById('grahHeroName').innerText = g.name;
    document.getElementById('grahHeroDesc').innerText = g.desc;

    const out = document.getElementById('grahAiOutput');
    out.innerHTML = `⏳ <b>Vakratunda AI "${g.name}" के अचूक उपाय तैयार कर रहा है...</b>`;

    try {
        out.innerHTML = await askVakratundaAI(`वैदिक ज्योतिष के अनुसार "${g.name}" ग्रह को मजबूत करने के लक्षण, सिद्ध मंत्र, सरल उपाय और दान सरल हिंदी में विस्तार से बताएं।`);
    } catch (e) {
        out.innerHTML = "⚠️ AI से उपाय लोड नहीं हो पाए।";
    }
}
