const pobInput = document.getElementById('pob');
const suggestionsList = document.getElementById('locationSuggestions');
const kundliForm = document.getElementById('kundliForm');
const submitBtn = document.getElementById('submitBtn');
const loadingDiv = document.getElementById('loading');
const resultSection = document.getElementById('resultSection');
const kundliSummary = document.getElementById('kundliSummary');
const aiResponse = document.getElementById('aiResponse');

let debounceTimer;

pobInput.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  const query = pobInput.value.trim();

  if (query.length < 3) {
    suggestionsList.style.display = 'none';
    return;
  }

  debounceTimer = setTimeout(async () => {
    try {
      const host = "nominatim" + ".openstreetmap.org";
      const url = `https://${host}/search?format=json&q=${encodeURIComponent(query)}&limit=5`;
      const res = await fetch(url);
      const places = await res.json();

      suggestionsList.innerHTML = '';
      if (places.length > 0) {
        places.forEach(place => {
          const li = document.createElement('li');
          li.textContent = place.display_name;
          li.addEventListener('click', () => {
            pobInput.value = place.display_name;
            suggestionsList.style.display = 'none';
          });
          suggestionsList.appendChild(li);
        });
        suggestionsList.style.display = 'block';
      } else {
        suggestionsList.style.display = 'none';
      }
    } catch (err) {
      suggestionsList.style.display = 'none';
    }
  }, 400);
});

document.addEventListener('click', (e) => {
  if (e.target !== pobInput) {
    suggestionsList.style.display = 'none';
  }
});

kundliForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('name').value.trim();
  const dob = document.getElementById('dob').value;
  const tob = document.getElementById('tob').value;
  const pob = pobInput.value.trim();
  const question = document.getElementById('question').value.trim();

  submitBtn.disabled = true;
  loadingDiv.classList.remove('hidden');
  resultSection.classList.add('hidden');

  try {
    const response = await fetch('/api/kundli-connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, dob, tob, pob, question })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Kuch gadbad ho gayi, kripya dobara koshish karein.');
    }

    kundliSummary.innerHTML = `
      <strong>नाम:</strong> ${name} | 
      <strong>जन्म तिथि:</strong> ${dob} | 
      <strong>समय:</strong> ${tob}<br>
      <strong>स्थान:</strong> ${pob}
    `;
    aiResponse.textContent = data.reply;
    resultSection.classList.remove('hidden');
    resultSection.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    alert('त्रुटि: ' + error.message);
  } finally {
    submitBtn.disabled = false;
    loadingDiv.classList.add('hidden');
  }
});
