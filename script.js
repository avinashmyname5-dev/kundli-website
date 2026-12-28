document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('form');
  const submitBtn = document.querySelector('button[type="submit"], button');

  async function handleKundliSubmit(e) {
    if (e) e.preventDefault();

    // Smart Input Finder (chahe ID kuch bhi ho)
    const nameInput = document.querySelector('#name, #fullName, input[placeholder*="नाम"], input[type="text"]');
    const dobInput = document.querySelector('#dob, #date, #birthDate, input[type="date"]');
    const tobInput = document.querySelector('#tob, #time, #birthTime, input[type="time"]');
    const allTextInputs = Array.from(document.querySelectorAll('input[type="text"]'));
    const pobInput = document.querySelector('#pob, #place, #birthPlace, input[placeholder*="स्थान"], input[placeholder*="शहर"]') || allTextInputs[1];
    const questionInput = document.querySelector('#question, #query, textarea, input[placeholder*="प्रश्न"]') || allTextInputs[2];

    const name = nameInput ? nameInput.value.trim() : "";
    const dob = dobInput ? dobInput.value.trim() : "";
    const tob = tobInput ? tobInput.value.trim() : "";
    const pob = pobInput ? pobInput.value.trim() : "";
    const question = questionInput ? questionInput.value.trim() : "";

    if (!dob || !tob || !pob) {
      alert("कृपया जन्म तिथि, जन्म समय और जन्म स्थान तीनों भरें!");
      return;
    }

    // Result dikhane wala box dhoondhna ya banana
    let resultBox = document.querySelector('#result, #prediction, #output, .result-box, .prediction-box');
    if (!resultBox) {
      resultBox = document.createElement('div');
      resultBox.id = 'result';
      resultBox.style.cssText = 'margin-top:20px; padding:20px; background:rgba(255,255,255,0.08); border-radius:12px; line-height:1.7; text-align:left;';
      (form || document.body).appendChild(resultBox);
    }

    resultBox.style.display = 'block';
    resultBox.innerHTML = `<p style="text-align:center; font-weight:bold;">🔮 Vakratunda AI आपकी सटीक वैदिक कुंडली की गणना कर रहा है... कृपया प्रतीक्षा करें।</p>`;
    if (submitBtn) submitBtn.disabled = true;

    try {
      const response = await fetch('/api/kundli-connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, dob, tob, pob, question })
      });

      const data = await response.json();

      if (data.prediction || data.reply) {
        const text = data.prediction || data.reply;
        const formatted = text
          .replace(/### (.*)/g, '<h3 style="color:#ffd700; margin-top:15px;">$1</h3>')
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n/g, '<br>');

        resultBox.innerHTML = `
          <div style="border-bottom:1px solid rgba(255,255,255,0.2); padding-bottom:10px; margin-bottom:15px;">
            <strong>नाम:</strong> ${name || 'जातक'} | <strong>जन्म तिथि:</strong> ${dob} | <strong>समय:</strong> ${tob} | <strong>स्थान:</strong> ${pob}
          </div>
          <div>${formatted}</div>
        `;
      } else {
        resultBox.innerHTML = `<p style="color:#ff6b6b;">❌ त्रुटि: ${data.error || "कुंडली विश्लेषण में समस्या आई।"}</p>`;
      }
    } catch (err) {
      resultBox.innerHTML = `<p style="color:#ff6b6b;">❌ सर्वर से संपर्क नहीं हो सका। कृपया इंटरनेट चेक करें।</p>`;
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  if (form) {
    form.addEventListener('submit', handleKundliSubmit);
  } else if (submitBtn) {
    submitBtn.addEventListener('click', handleKundliSubmit);
  }
});
