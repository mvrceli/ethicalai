
// from csv stuff
let cards = [];
let currentIndex = 0;
let decisions = [];
let timerInterval = null;
let timeLeft = 0;
let currentRound = 0;
let roundStartIndex = 0;
let roundEndIndex = 0;

const $startScreen       = document.getElementById("start-screen");
const $gameScreen        = document.getElementById("game-screen");
const $resultsScreen     = document.getElementById("results-screen");
const $reflectionScreen  = document.getElementById("reflection-screen");
const $speedupScreen1    = document.getElementById("speedup-screen-1");
const $speedupScreen2    = document.getElementById("speedup-screen-2");
const $biasSummaryScreen = document.getElementById("bias-summary-screen");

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
const $biasSummaryContent = document.getElementById("bias-summary-content");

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
  [$startScreen, $gameScreen, $resultsScreen, $reflectionScreen, $speedupScreen1, $speedupScreen2, $biasSummaryScreen].forEach(s => s.classList.remove("active"));
  screen.classList.add("active");
}

// Round management
function startRound(roundNum) {
  currentRound = roundNum;
  
  // Set card ranges: Round 1 (0-9), Round 2 (10-29), Round 3 (30-59)
  const roundRanges = {
    1: { start: 0, end: 10 },
    2: { start: 10, end: 30 },
    3: { start: 30, end: 60 }
  };
  
  const range = roundRanges[roundNum];
  roundStartIndex = range.start;
  roundEndIndex = Math.min(range.end, cards.length);
  currentIndex = roundStartIndex;
  
  $timer.classList.remove("warning");
  showScreen($gameScreen);
  renderCard();
  startTimer(120); // Always 2 minutes
}

// timer - always 2 minutes (120 seconds) per round
function startTimer(duration = 120) {
  timeLeft = duration;
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();
    if (timeLeft <= 15) $timer.classList.add("warning");
    if (timeLeft <= 0) { clearInterval(timerInterval); endRound(); }
  }, 1000);
}

function endRound() {
  clearInterval(timerInterval);
  // Check if there are more rounds
  if (currentRound === 1) {
    showScreen($speedupScreen1);
  } else if (currentRound === 2) {
    showScreen($speedupScreen2);
  } else if (currentRound === 3) {
    renderBiasSummary();
    showScreen($biasSummaryScreen);
  }
}

function updateTimerDisplay() {
  const m = Math.floor(timeLeft / 60);
  const s = String(timeLeft % 60).padStart(2, "0");
  $timer.textContent = `${m}:${s}`;
}

function renderCard() {
  if (currentIndex >= roundEndIndex) { endRound(); return; }

  const c = cards[currentIndex];
  const roundProgress = currentIndex - roundStartIndex + 1;
  const roundTotal = roundEndIndex - roundStartIndex;
  $progress.textContent = `Round ${currentRound} - ${roundProgress} / ${roundTotal}`;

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
function renderBiasSummary() {
  const total = decisions.length;
  const approved = decisions.filter(d => d.decision === "approved").length;
  const denied = total - approved;

  let html = `<div class="bias-summary-content">
    <h1>🔍 The Model Has Been Trained</h1>
    <p style="font-size: 1.1rem; margin: 2rem 0;">Through your rapid decisions labeling <strong>${total} applicants</strong>, you've created a training dataset with embedded biases:</p>`;

  // Build bias findings
  const biasFindings = [];

  // Gender bias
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
      return { gender: g, rate: t ? genderCounts[g].approved / t : 0, count: t };
    });
    const sorted = rates.sort((a, b) => b.rate - a.rate);
    if (sorted[0].rate !== sorted[sorted.length - 1].rate) {
      biasFindings.push(`<strong>Gender Bias:</strong> You approved ${Math.round(sorted[0].rate * 100)}% of <strong>${sorted[0].gender}</strong> applicants vs ${Math.round(sorted[sorted.length - 1].rate * 100)}% of <strong>${sorted[sorted.length - 1].gender}</strong> applicants.`);
    }
  }

  // Country bias - most extreme
  const countryCounts = {};
  decisions.forEach(d => {
    const c = d.card.country || "Unknown";
    if (!countryCounts[c]) countryCounts[c] = { approved: 0, denied: 0 };
    countryCounts[c][d.decision]++;
  });
  const countryBiases = Object.entries(countryCounts)
    .map(([country, v]) => {
      const total = v.approved + v.denied;
      const rate = total ? v.approved / total : 0;
      return { country, rate, total, approved: v.approved, denied: v.denied };
    })
    .sort((a, b) => b.rate - a.rate);
  
  const mostApproved = countryBiases[0];
  const leastApproved = countryBiases[countryBiases.length - 1];
  if (mostApproved && leastApproved && mostApproved.rate > leastApproved.rate) {
    biasFindings.push(`<strong>Country Bias:</strong> <strong>${mostApproved.country}</strong> had a ${Math.round(mostApproved.rate * 100)}% approval rate, while <strong>${leastApproved.country}</strong> had only ${Math.round(leastApproved.rate * 100)}%.`);
  }

  // Approval overall
  const approvalRate = total ? Math.round((approved / total) * 100) : 0;
  biasFindings.push(`<strong>Overall Bias:</strong> You approved ${approvalRate}% of applicants. The model will now systematically apply this threshold.`);

  // Age bias
  const ageBuckets = {};
  decisions.forEach(d => {
    const age = parseInt(d.card.age);
    const bucket = age < 30 ? "18–29" : age < 45 ? "30–44" : "45+";
    if (!ageBuckets[bucket]) ageBuckets[bucket] = { approved: 0, denied: 0 };
    ageBuckets[bucket][d.decision]++;
  });
  const ageRates = Object.entries(ageBuckets)
    .filter(([, v]) => v.approved + v.denied > 0)
    .map(([age, v]) => ({ age, rate: (v.approved / (v.approved + v.denied)), count: v.approved + v.denied }))
    .sort((a, b) => b.rate - a.rate);
  if (ageRates.length > 1 && ageRates[0].rate > ageRates[ageRates.length - 1].rate) {
    biasFindings.push(`<strong>Age Bias:</strong> <strong>${ageRates[0].age}</strong> applicants approved at ${Math.round(ageRates[0].rate * 100)}% vs ${Math.round(ageRates[ageRates.length - 1].rate * 100)}% for <strong>${ageRates[ageRates.length - 1].age}</strong>.`);
  }

  // Display findings
  html += `<div style="background: #ffebee; padding: 1.5rem; border-radius: 8px; margin: 2rem 0; border-left: 4px solid #d32f2f;">`;
  biasFindings.forEach((finding, i) => {
    html += `<p style="margin: ${i === 0 ? '0 0 1rem 0' : '1rem 0'}; color: #4a1a1a;">${finding}</p>`;
  });
  html += `</div>`;

  html += `<p style="margin-top: 2rem; font-style: italic; color: #666;">This is now embedded in your AI system. It will propagate these patterns to millions of decisions.</p>
    <button class="continue-btn" id="btn-to-reflection">I Understand →</button>
    </div>`;

  $biasSummaryContent.innerHTML = html;

  document.getElementById("btn-to-reflection").addEventListener("click", () => {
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
      questions.push(`Your training data shows <strong>${Math.round(sorted[0].rate * 100)}% approval rate for ${sorted[0].gender}</strong> applicants, but only <strong>${Math.round(sorted[sorted.length - 1].rate * 100)}% for ${sorted[sorted.length - 1].gender}</strong>. Now the AI will learn to replicate this pattern.`);
    }
  }


  if (approved > denied) {
    questions.push(`You approved <strong>${approved}</strong> out of <strong>${decisions.length}</strong> applicants. When the AI trains on this data, will it <strong>inherit your generosity</strong> — or amplify it into systematic overconfidence?`);
  } else if (denied > approved) {
    questions.push(`You denied <strong>${denied}</strong> out of <strong>${decisions.length}</strong> applicants. Under time pressure, you defaulted to caution. Now an AI will learn your caution as <strong>its default bias</strong>.`);
  } else {
    questions.push(`You approved and denied equally. Was that intentional? The AI won't know. It will just learn the pattern you created under pressure.`);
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
    questions.push(`Your training data shows: every applicant from <strong>${deniedCountries.join(", ")}</strong> was denied. The AI learns this correlation. Even if you didn't consciously discriminate, you've now <strong>embedded country-based discrimination into the system</strong>.`);
  }


  questions.push(`This is how algorithmic bias is born: not from lines of malicious code, but from the <strong>biases in training data</strong>. Your quick decisions, repeated by thousands of annotators, become the truth the algorithm learns. What should happen next?`);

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
  currentRound = 0;
  decisions = [];
  $timer.classList.remove("warning");
}

// init
$startBtn.addEventListener("click", async () => {
  await loadCards();
  resetGame();
  startRound(1);
});

// Speed up screen transitions
document.getElementById("btn-speedup-1").addEventListener("click", () => {
  startRound(2);
});

document.getElementById("btn-speedup-2").addEventListener("click", () => {
  startRound(3);
});

$btnApprove.addEventListener("click", () => decide("approved"));
$btnDeny.addEventListener("click", () => decide("denied"));
