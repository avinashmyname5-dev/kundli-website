document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  const button = document.querySelector("button");
  
  // रिजल्ट दिखाने के लिए कंटेनर खोजना या बनाना
  let resultBox = document.getElementById("result") || document.getElementById("output") || document.querySelector(".result-box");
  if (!resultBox) {
    resultBox = document.createElement("div");
    resultBox.id = "result";
    resultBox.style.marginTop = "20px";
    resultBox.style.padding = "18px";
    resultBox.style.borderRadius = "12px";
    resultBox.style.background = "rgba(255, 255, 255, 0.08)";
    resultBox.style.lineHeight = "1.7";
    resultBox.style.whiteSpace = "pre-wrap";
    (form || button.parentElement).after(resultBox);
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    // पेज के सभी इनपुट बॉक्स से सही मान निकालना
    const textInputs = Array.from(document.querySelectorAll('input[type="text"], input:not([type])'));
    const dateInput = document.querySelector('input[type="date"]');
    const timeInput = document.querySelector('input[type="time"]');
    const textarea = document.querySelector("textarea");

    const name = (document.getElementById("name")?.value || textInputs[0]?.value || "").trim();
    const dob = (document.getElementById("dob")?.value || dateInput?.value || "").trim();
    const tob = (document.getElementById("tob")?.value || document.getElementById("time")?.value || timeInput?.value || "").trim();
    const pob = (document.getElementById("pob")?.value || document.getElementById("place")?.value || textInputs[1]?.value || "").trim();
    const question = (document.getElementById("question")?.value || textarea?.value || "").trim();

    if (!dob || !pob) {
      resultBox.innerHTML = "❌ कृपया अपनी जन्म तिथि और जन्म स्थान जरूर भरें।";
      return;
    }

    if (button) {
      button.disabled = true;
      button.innerText = "⏳ कुंडली गणना हो रही है...";
    }
    resultBox.innerHTML = "🔮 Vakratunda AI आपके ग्रहों और दशा की गणना कर रहा है, कृपया प्रतीक्षा करें...";

    // आपकी वेबसाइट में जो भी API पथ बना है, उसे कॉल करना
    const endpoints = ["/api/astrologer", "/api/kundli-connect"];
    let success = false;
    let lastError = "";

    for (const url of endpoints) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name || "Avinash",
            dob: dob,
            tob: tob,
            time: tob,
            pob: pob,
            place: pob,
            question: question
          })
        });

        if (response.status === 404) continue;

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "सर्वर त्रुटि");
        }

        const answerText = data.reply || data.analysis || data.result || "कोई उत्तर नहीं मिला।";
        
        // बोल्ड टेक्स्ट (**...**) को सुंदर HTML में बदलना
        const formattedHtml = answerText
          .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>");

        resultBox.innerHTML = `
          <div style="border-bottom: 1px solid rgba(255,215,0,0.3); padding-bottom: 10px; margin-bottom: 12px; color: #ffd700; font-size: 0.95em;">
            <strong>नाम:</strong> ${name || "जातक"} | <strong>जन्म तिथि:</strong> ${dob} | <strong>समय:</strong> ${tob || "नहीं दिया"} | <strong>स्थान:</strong> ${pob}
          </div>
          <div>${formattedHtml}</div>
        `;
        success = true;
        break;
      } catch (err) {
        lastError = err.message;
      }
    }

    if (!success) {
      resultBox.innerHTML = `<span style="color: #ff6b6b;">❌ त्रुटि: ${lastError || "सर्वर से संपर्क नहीं हो सका।"}</span>`;
    }

    if (button) {
      button.disabled = false;
      button.innerText = "✨ कुंडली विश्लेषण प्राप्त करें";
    }
  };

  if (form) {
    form.addEventListener("submit", handleSubmit);
  } else if (button) {
    button.addEventListener("click", handleSubmit);
  }
});
