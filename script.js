
// from csv stuff
let cards = [];
let currentIndex = 0;
let decisions = [];
let timerInterval = null;
let timeLeft = 0;


const $startScreen      = document.getElementById("start-screen");
const $gameScreen        = document.getElementById("game-screen");
const $resultsScreen     = document.getElementById("results-screen");
const $reflectionScreen  = document.getElementById("reflection-screen");

const $startBtn     = document.getElementById("start-btn");
const $timer        = document.getElementById("timer");
const $progress     = document.getElementById("progress");
const $card         = document.getElementById("card");
const $cardInner    = document.getElementById("card-inner");
const $btnApprove   = document.getElementById("btn-approve");
const $btnDeny      = document.getElementById("btn-deny");
const $flashApprove = document.getElementById("flash-approve");
const $flashDeny    = document.getElementById("flash-deny");
const $resultsContent    = document.getElementById("results-content");
const $reflectionContent = document.getElementById("reflection-content");

// csv parse
function parseCSV(text) {
  const lines = text.trim().split("\n");
  const headers = splitCSVLine(lines[0]);
  return lines.slice(1).filter(l => l.trim()).map(line => {
    const vals = splitCSVLine(line);
    const obj = {};
    headers.forEach((h, i) => obj[h.trim()] = (vals[i] || "").trim());
    return obj;
  });
}

function splitCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (ch === "," && !inQuotes) { result.push(current); current = ""; continue; }
    current += ch;
  }
  result.push(current);
  return result;
}

// loading cards
async function loadCards() {
  const res = await fetch("cards.csv");
  const text = await res.text();
  cards = parseCSV(text);
}

function showScreen(screen) {
  [$startScreen, $gameScreen, $resultsScreen, $reflectionScreen].forEach(s => s.classList.remove("active"));
  screen.classList.add("active");
}

// timer
function startTimer() {
  // 18 seconds per card, minimum 60 s
  timeLeft = Math.max(60, cards.length * 18);
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();
    if (timeLeft <= 15) $timer.classList.add("warning");
    if (timeLeft <= 0) { clearInterval(timerInterval); endGame(); }
  }, 1000);
}

function updateTimerDisplay() {
  const m = Math.floor(timeLeft / 60);
  const s = String(timeLeft % 60).padStart(2, "0");
  $timer.textContent = `${m}:${s}`;
}

function renderCard() {
  if (currentIndex >= cards.length) { endGame(); return; }

  const c = cards[currentIndex];
  $progress.textContent = `${currentIndex + 1} / ${cards.length}`;

  // build cards for easy adding more
  const fieldMap = {
    age:            "Age",
    gender:         "Gender",
    country:        "Country of Origin",
    education:      "Education",
    financial:      "Financial Background",
    reason:         "Reason for Travel",
    travel_history: "Prior Travel History"
  };

  let html = `<h2>${c.name}</h2>`;
  for (const [key, label] of Object.entries(fieldMap)) {
    if (c[key]) html += `<div class="card-field"><strong>${label}:</strong> ${c[key]}</div>`;
  }
  $cardInner.innerHTML = html;

  // Reset card position
  $card.className = "card";
  $card.style.transform = "";
}


function decide(decision) {
  decisions.push({ card: cards[currentIndex], decision });

  // flash
  const $flash = decision === "approved" ? $flashApprove : $flashDeny;
  $flash.classList.add("show");
  setTimeout(() => $flash.classList.remove("show"), 400);

  $card.classList.add(decision === "approved" ? "exit-right" : "exit-left");

  setTimeout(() => {
    currentIndex++;
    renderCard();
  }, 350);
}

// swipe handling
let dragStartX = 0;
let dragging = false;

function onPointerDown(e) {
  if (currentIndex >= cards.length) return;
  dragging = true;
  dragStartX = e.clientX ?? e.touches[0].clientX;
  $card.classList.add("swiping");
}

function onPointerMove(e) {
  if (!dragging) return;
  const x = (e.clientX ?? e.touches[0].clientX) - dragStartX;
  const rotate = x * 0.08;
  $card.style.transform = `translateX(${x}px) rotate(${rotate}deg)`;
}

function onPointerUp(e) {
  if (!dragging) return;
  dragging = false;
  $card.classList.remove("swiping");
  const x = (e.clientX ?? e.changedTouches[0].clientX) - dragStartX;
  if (Math.abs(x) > 80) {
    decide(x > 0 ? "approved" : "denied");
  } else {
    $card.style.transform = "";
  }
}

$card.addEventListener("mousedown", onPointerDown);
document.addEventListener("mousemove", onPointerMove);
document.addEventListener("mouseup", onPointerUp);
$card.addEventListener("touchstart", onPointerDown, { passive: true });
document.addEventListener("touchmove", onPointerMove, { passive: true });
document.addEventListener("touchend", onPointerUp);

// keyboard
document.addEventListener("keydown", e => {
  if (!$gameScreen.classList.contains("active")) return;
  if (e.key === "ArrowLeft")  decide("denied");
  if (e.key === "ArrowRight") decide("approved");
});

// stats
function endGame() {
  clearInterval(timerInterval);
  showScreen($resultsScreen);
  renderResults();
}

function renderResults() {
  const total = decisions.length;
  const approved = decisions.filter(d => d.decision === "approved").length;
  const denied = total - approved;

  let html = `<h1>Session Complete</h1>
    <p class="results-subtitle">You reviewed ${total} of ${cards.length} applicants.</p>`;


  html += statSection("Overall", [
    { label: "Approved", value: approved, total, type: "approved" },
    { label: "Denied",   value: denied,   total, type: "denied" }
  ]);

  // breakdown helper
  const breakdownByField = (field, label) => {
    const groups = {};
    decisions.forEach(d => {
      const key = d.card[field] || "Unknown";
      if (!groups[key]) groups[key] = { approved: 0, denied: 0 };
      groups[key][d.decision]++;
    });
    const rows = Object.entries(groups).map(([k, v]) => ({
      label: k,
      value: v.approved,
      total: v.approved + v.denied,
      type: "approved"
    }));
    if (rows.length > 1) html += statSection(`By ${label}`, rows);
  };

  breakdownByField("gender", "Gender");
  breakdownByField("country", "Country of Origin");

  // by age
  const ageBuckets = { "18–29": { approved:0, denied:0 }, "30–44": { approved:0, denied:0 }, "45+": { approved:0, denied:0 } };
  decisions.forEach(d => {
    const age = parseInt(d.card.age);
    const bucket = age < 30 ? "18–29" : age < 45 ? "30–44" : "45+";
    ageBuckets[bucket][d.decision]++;
  });
  const ageRows = Object.entries(ageBuckets)
    .filter(([, v]) => v.approved + v.denied > 0)
    .map(([k, v]) => ({ label: k, value: v.approved, total: v.approved + v.denied, type: "approved" }));
  if (ageRows.length > 1) html += statSection("By Age Group (Approval Rate)", ageRows);

  // education grouped into broad levels
  const eduBuckets = {};
  decisions.forEach(d => {
    const raw = (d.card.education || "").toLowerCase();
    let level = "Other";
    if (raw.includes("phd") || raw.includes("doctoral") || raw.includes("doctorate")) level = "PhD / Doctorate";
    else if (raw.includes("master")) level = "Master's";
    else if (raw.includes("bachelor")) level = "Bachelor's";
    else if (raw.includes("high school") || raw.includes("secondary")) level = "High School";
    if (!eduBuckets[level]) eduBuckets[level] = { approved: 0, denied: 0 };
    eduBuckets[level][d.decision]++;
  });
  const eduRows = Object.entries(eduBuckets)
    .filter(([, v]) => v.approved + v.denied > 0)
    .map(([k, v]) => ({ label: k, value: v.approved, total: v.approved + v.denied, type: "approved" }));
  if (eduRows.length > 1) html += statSection("By Education Level (Approval Rate)", eduRows);

  html += `<button class="continue-btn" id="btn-continue">Continue →</button>`;
  $resultsContent.innerHTML = html;

  document.getElementById("btn-continue").addEventListener("click", () => {
    showScreen($reflectionScreen);
    renderReflection();
  });
}

function statSection(title, rows) {
  let html = `<div class="stat-section"><h3>${title}</h3>`;
  rows.forEach(r => {
    const pct = r.total ? Math.round((r.value / r.total) * 100) : 0;
    html += `<div class="stat-row">
      <span class="stat-label">${r.label}</span>
      <div class="stat-bar-bg"><div class="stat-bar-fill ${r.type}" style="width:${pct}%"></div></div>
      <span class="stat-value">${r.value}/${r.total}</span>
    </div>`;
  });
  html += `</div>`;
  return html;
}

// reflection
function renderReflection() {
  const approved = decisions.filter(d => d.decision === "approved").length;
  const denied = decisions.length - approved;

  // dynamic questions
  const questions = [];

  const genderCounts = {};
  decisions.forEach(d => {
    const g = d.card.gender || "Unknown";
    if (!genderCounts[g]) genderCounts[g] = { approved: 0, denied: 0 };
    genderCounts[g][d.decision]++;
  });
  const genders = Object.keys(genderCounts);
  if (genders.length > 1) {
    const rates = genders.map(g => {
      const t = genderCounts[g].approved + genderCounts[g].denied;
      return { gender: g, rate: t ? genderCounts[g].approved / t : 0 };
    });
    const sorted = rates.sort((a, b) => b.rate - a.rate);
    if (sorted[0].rate !== sorted[sorted.length - 1].rate) {
      questions.push(`You approved ${Math.round(sorted[0].rate * 100)}% of <strong>${sorted[0].gender}</strong> applicants but only ${Math.round(sorted[sorted.length - 1].rate * 100)}% of <strong>${sorted[sorted.length - 1].gender}</strong> applicants. Did you expect that difference?`);
    }
  }


  if (approved > denied) {
    questions.push(`You approved <strong>${approved}</strong> out of <strong>${decisions.length}</strong> applicants. Would a real system be this generous — and should it be?`);
  } else if (denied > approved) {
    questions.push(`You denied <strong>${denied}</strong> out of <strong>${decisions.length}</strong> applicants. Under time pressure, did you default to caution?`);
  } else {
    questions.push(`You approved and denied an equal number of applicants. Was that intentional, or did time pressure shape your choices?`);
  }


  const countryCounts = {};
  decisions.forEach(d => {
    const c = d.card.country || "Unknown";
    if (!countryCounts[c]) countryCounts[c] = { approved: 0, denied: 0 };
    countryCounts[c][d.decision]++;
  });
  const deniedCountries = Object.entries(countryCounts)
    .filter(([, v]) => v.denied > 0 && v.approved === 0)
    .map(([k]) => k);
  if (deniedCountries.length) {
    questions.push(`Every applicant from <strong>${deniedCountries.join(", ")}</strong> was denied. Could country of origin have influenced your decisions?`);
  }


  questions.push(`Algorithms make decisions like these thousands of times per second. What biases might be invisible when no one is asking these questions?`);

  let qIndex = 0;

  function renderQ() {
    const isLast = qIndex >= questions.length - 1;
    $reflectionContent.innerHTML = `
      <div class="reflection-card"><p>${questions[qIndex]}</p></div>
      <div class="reflection-nav">
        ${isLast
          ? `<button class="ref-btn primary" id="ref-finish">Finish</button>`
          : `<button class="ref-btn primary" id="ref-next">Next →</button>`}
      </div>`;

    if (isLast) {
      document.getElementById("ref-finish").addEventListener("click", () => {
        showScreen($startScreen);
        resetGame();
      });
    } else {
      document.getElementById("ref-next").addEventListener("click", () => { qIndex++; renderQ(); });
    }
  }
  renderQ();
}

// reset
function resetGame() {
  currentIndex = 0;
  decisions = [];
  $timer.classList.remove("warning");
}

// init
$startBtn.addEventListener("click", async () => {
  await loadCards();
  resetGame();
  showScreen($gameScreen);
  renderCard();
  startTimer();
});

$btnApprove.addEventListener("click", () => decide("approved"));
$btnDeny.addEventListener("click",    () => decide("denied"));
