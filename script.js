// ── DATA ──────────────────────────────────────────────────────────────────
const MODES       = ['E-Hailing', 'Self Drive', 'Public Transport', 'Carpool'];
const ATTRS       = ['Driving Experience', 'Cost', 'Journey Experience', 'Food Availability'];
const MODE_COLORS = ['#4f8ef7', '#38e2a4', '#f7974f', '#e25c6a'];
const ATTR_COLORS = ['#4f8ef7', '#e25c6a', '#38e2a4', '#f7c94f'];

let nUsers      = 0;
let currentUser = 0;
let currentMode = 0;
let allRanks    = [];   // [user][attr]   = rank 1-4
let allRatings  = [];   // [user][mode][attr] = rating 1-5
let tempRanks   = [];
let tempRatings = [];   // [mode][attr]

// ── PROGRESS ──────────────────────────────────────────────────────────────
function setProgress(step, total) {
  const pct = Math.round((step / total) * 100);
  document.getElementById('prog-fill').style.width  = pct + '%';
  document.getElementById('prog-pct').textContent   = pct + '%';
  document.getElementById('prog-label').textContent = `Step ${step} of ${total}`;
}

// ── STEP 0 → START ────────────────────────────────────────────────────────
function startSurvey() {
  const v   = parseInt(document.getElementById('n-users').value);
  const err = document.getElementById('err-users');
  if (!v || v < 1 || v > 30) { err.classList.add('show'); return; }
  err.classList.remove('show');

  nUsers      = v;
  currentUser = 0;
  allRanks    = Array.from({ length: nUsers }, () => Array(ATTRS.length).fill(0));
  allRatings  = Array.from({ length: nUsers }, () =>
    Array.from({ length: MODES.length }, () => Array(ATTRS.length).fill(0)));

  showStep('step-survey');
  buildUserChips();
  loadUser(0);
  setProgress(1, nUsers + 1);
}

function showStep(id) {
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ── USER CHIPS ────────────────────────────────────────────────────────────
function buildUserChips() {
  const wrap = document.getElementById('user-chips');
  wrap.innerHTML = '';
  for (let u = 0; u < nUsers; u++) {
    const c = document.createElement('span');
    c.className  = 'user-chip' + (u === 0 ? ' current' : '');
    c.textContent = `U${u + 1}`;
    c.id          = `chip-${u}`;
    wrap.appendChild(c);
  }
}

function updateChips() {
  for (let u = 0; u < nUsers; u++) {
    const c = document.getElementById(`chip-${u}`);
    c.className = 'user-chip' +
      (u < currentUser  ? ' done'    :
       u === currentUser ? ' current' : '');
  }
}

// ── LOAD USER ─────────────────────────────────────────────────────────────
function loadUser(u) {
  currentUser = u;
  updateChips();
  document.getElementById('survey-card-title').textContent = `// User ${u + 1} of ${nUsers} — Survey`;
  tempRanks   = Array(ATTRS.length).fill(0);
  tempRatings = Array.from({ length: MODES.length }, () => Array(ATTRS.length).fill(0));
  currentMode = 0;

  buildRankInputs();
  document.getElementById('part-rank').style.display = '';
  document.getElementById('part-rate').style.display = 'none';
  document.getElementById('err-rank').classList.remove('show');
}

// ── RANKING UI ────────────────────────────────────────────────────────────
function buildRankInputs() {
  const wrap = document.getElementById('rank-inputs');
  wrap.innerHTML = '';
  ATTRS.forEach((a, k) => {
    const row = document.createElement('div');
    row.className = 'rank-group';
    let btns = '';
    for (let r = 1; r <= 4; r++) {
      btns += `<button class="rank-btn" id="rank-${k}-${r}" onclick="selectRank(${k},${r})">${r}</button>`;
    }
    row.innerHTML = `
      <div class="rank-row">
        <div class="rank-attr">${a}</div>
        <div class="rank-btns">${btns}</div>
      </div>`;
    wrap.appendChild(row);
  });
}

function selectRank(attrIdx, rank) {
  // Remove this rank from any other attribute first
  tempRanks.forEach((r, i) => { if (r === rank && i !== attrIdx) tempRanks[i] = 0; });
  tempRanks[attrIdx] = rank;
  refreshRankUI();
}

function refreshRankUI() {
  ATTRS.forEach((_, k) => {
    for (let r = 1; r <= 4; r++) {
      const btn       = document.getElementById(`rank-${k}-${r}`);
      const isActive  = tempRanks[k] === r;
      const isBlocked = !isActive && tempRanks.includes(r);
      btn.className   = 'rank-btn' + (isActive ? ' active' : isBlocked ? ' blocked' : '');
    }
  });
}

function submitRanking() {
  const allSet = tempRanks.every(r => r >= 1 && r <= 4);
  const unique = new Set(tempRanks).size === ATTRS.length;
  if (!allSet || !unique) { document.getElementById('err-rank').classList.add('show'); return; }
  document.getElementById('err-rank').classList.remove('show');
  allRanks[currentUser] = [...tempRanks];
  buildRatingUI();
  document.getElementById('part-rank').style.display = 'none';
  document.getElementById('part-rate').style.display = '';
}

// ── RATING UI ─────────────────────────────────────────────────────────────
function buildRatingUI() {
  const tabs = document.getElementById('mode-tabs');
  tabs.innerHTML = '';
  MODES.forEach((m, j) => {
    const t       = document.createElement('button');
    t.className   = 'mode-tab' + (j === 0 ? ' active' : '');
    t.dataset.mode = j;
    t.textContent  = m;
    t.onclick      = () => switchMode(j);
    tabs.appendChild(t);
  });
  renderModeRatings(0);
  updateRateNextBtn();
}

function switchMode(j) {
  currentMode = j;
  document.querySelectorAll('.mode-tab').forEach(t => {
    t.classList.toggle('active', parseInt(t.dataset.mode) === j);
  });
  renderModeRatings(j);
}

function renderModeRatings(j) {
  const wrap = document.getElementById('rate-inputs');
  wrap.innerHTML = '';

  const ratingLabels = {
    0: ['Unskilled',   'Below avg', 'Average', 'Skilled',   'Expert'   ],
    1: ['Very cheap',  'Cheap',     'Moderate','Expensive', 'Very exp.'],
    2: ['Very poor',   'Poor',      'Average', 'Good',      'Excellent'],
    3: ['None',        'Limited',   'Some',    'Good',      'Excellent'],
  };

  ATTRS.forEach((a, k) => {
    const g = document.createElement('div');
    g.className = 'rating-group';
    let stars = '';
    for (let v = 1; v <= 5; v++) {
      const active = tempRatings[j][k] === v ? ' active' : '';
      stars += `<button class="star-btn${active}" onclick="selectRating(${j},${k},${v})">${v}</button>`;
    }
    g.innerHTML = `
      <div class="rating-label">
        <span>${a}</span>
        <span>${ratingLabels[k][0]} → ${ratingLabels[k][4]}</span>
      </div>
      <div class="star-row" id="star-${j}-${k}">${stars}</div>`;
    wrap.appendChild(g);
  });
}

function selectRating(j, k, v) {
  tempRatings[j][k] = v;
  const row = document.getElementById(`star-${j}-${k}`);
  row.querySelectorAll('.star-btn').forEach((b, i) => {
    b.classList.toggle('active', i + 1 === v);
  });
  updateRateNextBtn();
  document.getElementById('err-rate').classList.remove('show');
}

function updateRateNextBtn() {
  const allDone = MODES.every((_, j) => ATTRS.every((_, k) => tempRatings[j][k] > 0));
  document.getElementById('rate-next-btn').textContent =
    currentUser < nUsers - 1 ? 'Next User →' : 'Calculate Results →';
}

function backToRank() {
  document.getElementById('part-rate').style.display = 'none';
  document.getElementById('part-rank').style.display = '';
}

function submitRatings() {
  const allDone = MODES.every((_, j) => ATTRS.every((_, k) => tempRatings[j][k] > 0));
  if (!allDone) { document.getElementById('err-rate').classList.add('show'); return; }
  allRatings[currentUser] = tempRatings.map(row => [...row]);

  if (currentUser < nUsers - 1) {
    setProgress(currentUser + 2, nUsers + 1);
    loadUser(currentUser + 1);
  } else {
    setProgress(nUsers + 1, nUsers + 1);
    showResults();
  }
}

// ── MODEL CALCULATION ─────────────────────────────────────────────────────
function calcModel() {
  const nM = MODES.length;
  const nA = ATTRS.length;

  const sumRatings = Array(nA).fill(0);
  const sumRanks   = Array(nA).fill(0);

  for (let u = 0; u < nUsers; u++) {
    for (let k = 0; k < nA; k++) {
      sumRanks[k] += allRanks[u][k];
      for (let j = 0; j < nM; j++) {
        sumRatings[k] += allRatings[u][j][k];
      }
    }
  }

  // W_k = sum_ratings_k / (sum_ranks_k × nUsers)
  const W = sumRatings.map((s, k) => s / (sumRanks[k] * nUsers));

  // avg_rating[j][k] = mean across users
  const avgRatings = Array.from({ length: nM }, (_, j) =>
    Array.from({ length: nA }, (_, k) => {
      let s = 0;
      for (let u = 0; u < nUsers; u++) s += allRatings[u][j][k];
      return s / nUsers;
    }));

  // V_j = Σ_k W_k * avg_rating[j][k]
  const V = MODES.map((_, j) =>
    ATTRS.reduce((sum, _, k) => sum + W[k] * avgRatings[j][k], 0));

  // P_j = softmax(V)
  const expV    = V.map(v => Math.exp(v));
  const sumExpV = expV.reduce((a, b) => a + b, 0);
  const P       = expV.map(e => e / sumExpV);

  // Per-user probabilities for market share
  const Vuser = allRatings.map(uRatings =>
    MODES.map((_, j) => ATTRS.reduce((s, _, k) => s + W[k] * uRatings[j][k], 0)));
  const Puser = Vuser.map(uV => {
    const eV = uV.map(v => Math.exp(v));
    const se = eV.reduce((a, b) => a + b, 0);
    return eV.map(e => e / se);
  });

  const shareCount = Array(nM).fill(0);
  Puser.forEach(uP => {
    const best = uP.indexOf(Math.max(...uP));
    shareCount[best]++;
  });
  const marketShare = shareCount.map(c => c / nUsers * 100);

  return { W, avgRatings, V, P, marketShare, sumRatings, sumRanks };
}

// ── SHOW RESULTS ──────────────────────────────────────────────────────────
function showResults() {
  showStep('step-results');
  const { W, avgRatings, V, P, marketShare, sumRatings, sumRanks } = calcModel();
  const bestIdx = P.indexOf(Math.max(...P));

  // Winner badge
  document.getElementById('winner-badge').innerHTML =
    `🏆 Top Choice: <strong>${MODES[bestIdx]}</strong> &nbsp;(${(P[bestIdx] * 100).toFixed(1)}%)`;

  // Formula display
  const fParts = W.map((w, k) => `(${w.toFixed(4)} × ${ATTRS[k].split(' ')[0]})`).join(' + ');
  document.getElementById('formula-display').innerHTML =
    `<span style="color:var(--muted)">W_k =</span> Σ ratings_k / (Σ ranks_k × N)<br/>` +
    `<span style="color:var(--muted)">V_j =</span> ${fParts}<br/>` +
    `<span style="color:var(--muted)">P_j =</span> exp(V_j) / Σ exp(V_k)`;

  // Result cards
  const grid = document.getElementById('results-grid');
  grid.innerHTML = '';
  P.forEach((p, j) => {
    const d = document.createElement('div');
    d.className = 'result-card' + (j === bestIdx ? ' winner' : '');
    d.innerHTML = `
      <div class="result-mode">${j === bestIdx ? '🏆 ' : ''}${MODES[j]}</div>
      <div class="result-prob" style="color:${MODE_COLORS[j]}">${(p * 100).toFixed(1)}%</div>
      <div class="result-util">Utility: ${V[j].toFixed(4)}</div>
      <div class="prob-bar">
        <div class="prob-fill" style="width:${p * 100}%;background:${MODE_COLORS[j]}"></div>
      </div>`;
    grid.appendChild(d);
  });

  renderCharts(W, avgRatings, V, P, marketShare);
  renderWeightTable(W, sumRatings, sumRanks);
  renderHeatmap(avgRatings);
}

// ── CHARTS ────────────────────────────────────────────────────────────────
let charts = {};

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

function renderCharts(W, avgRatings, V, P, marketShare) {
  Chart.defaults.color = '#6b7a99';

  // Chart 1 — Choice Probabilities
  destroyChart('prob');
  charts.prob = new Chart(document.getElementById('chart-prob'), {
    type: 'bar',
    data: {
      labels: MODES,
      datasets: [{
        data: P.map(p => +(p * 100).toFixed(2)),
        backgroundColor: MODE_COLORS.map(c => c + '99'),
        borderColor: MODE_COLORS,
        borderWidth: 2,
        borderRadius: 8
      }]
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.parsed.y.toFixed(2)}%` } }
      },
      scales: {
        x: { ticks: { color: '#6b7a99', font: { family: 'Space Mono', size: 10 } }, grid: { color: '#2a3045' } },
        y: { ticks: { color: '#6b7a99', callback: v => v + '%' }, grid: { color: '#2a3045' }, max: 100 }
      }
    }
  });

  // Chart 2 — Utility Stacked Bar
  destroyChart('util');
  charts.util = new Chart(document.getElementById('chart-util'), {
    type: 'bar',
    data: {
      labels: MODES,
      datasets: ATTRS.map((a, k) => ({
        label: a,
        data: MODES.map((_, j) => +(W[k] * avgRatings[j][k]).toFixed(4)),
        backgroundColor: ATTR_COLORS[k] + 'aa',
        borderColor: ATTR_COLORS[k],
        borderWidth: 1,
        borderRadius: 4
      }))
    },
    options: {
      plugins: { legend: { labels: { color: '#6b7a99', font: { family: 'Space Mono', size: 10 } } } },
      scales: {
        x: { stacked: true, ticks: { color: '#6b7a99', font: { family: 'Space Mono', size: 10 } }, grid: { color: '#2a3045' } },
        y: { stacked: true, ticks: { color: '#6b7a99' }, grid: { color: '#2a3045' } }
      }
    }
  });

  // Chart 3 — Attribute Weights
  destroyChart('weights');
  charts.weights = new Chart(document.getElementById('chart-weights'), {
    type: 'bar',
    data: {
      labels: ATTRS.map(a => a.split(' ')[0]),
      datasets: [{
        data: W.map(w => +w.toFixed(4)),
        backgroundColor: ATTR_COLORS.map(c => c + '99'),
        borderColor: ATTR_COLORS,
        borderWidth: 2,
        borderRadius: 6
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#6b7a99', font: { family: 'Space Mono', size: 10 } }, grid: { color: '#2a3045' } },
        y: { ticks: { color: '#6b7a99' }, grid: { color: '#2a3045' } }
      }
    }
  });

  // Chart 4 — Market Share Doughnut
  destroyChart('market');
  const nonZeroIdx = marketShare.map((v, i) => v > 0 ? i : -1).filter(i => i >= 0);
  charts.market = new Chart(document.getElementById('chart-market'), {
    type: 'doughnut',
    data: {
      labels: nonZeroIdx.map(i => MODES[i]),
      datasets: [{
        data: nonZeroIdx.map(i => marketShare[i]),
        backgroundColor: nonZeroIdx.map(i => MODE_COLORS[i] + 'cc'),
        borderColor: nonZeroIdx.map(i => MODE_COLORS[i]),
        borderWidth: 2,
        hoverOffset: 6
      }]
    },
    options: {
      cutout: '60%',
      plugins: {
        legend: { position: 'bottom', labels: { color: '#6b7a99', font: { family: 'Space Mono', size: 10 } } },
        tooltip: { callbacks: { label: ctx => `${ctx.label}: ${ctx.parsed.toFixed(1)}%` } }
      }
    }
  });
}

// ── WEIGHT TABLE ──────────────────────────────────────────────────────────
function renderWeightTable(W, sumRatings, sumRanks) {
  const t = document.getElementById('weight-table');
  t.innerHTML = `<tr>
    <th>Attribute</th><th>Σ Ratings</th><th>Σ Ranks</th><th>Weight W_k</th>
  </tr>`;
  ATTRS.forEach((a, k) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${a}</td>
      <td style="font-family:var(--mono)">${sumRatings[k]}</td>
      <td style="font-family:var(--mono)">${sumRanks[k]}</td>
      <td>
        <span class="w-pill"
          style="background:${ATTR_COLORS[k]}22;color:${ATTR_COLORS[k]};border:1px solid ${ATTR_COLORS[k]}44">
          ${W[k].toFixed(4)}
        </span>
      </td>`;
    t.appendChild(tr);
  });
}

// ── HEATMAP ───────────────────────────────────────────────────────────────
function renderHeatmap(avgRatings) {
  const wrap = document.getElementById('heatmap');
  let html = `<div style="display:grid;grid-template-columns:140px repeat(${ATTRS.length},1fr);gap:4px;font-size:12px;">`;

  // Header row
  html += `<div></div>`;
  ATTRS.forEach((a, k) => {
    html += `<div style="text-align:center;color:${ATTR_COLORS[k]};font-family:var(--mono);font-size:10px;padding:4px 0">${a.split(' ')[0]}</div>`;
  });

  // Data rows
  MODES.forEach((m, j) => {
    html += `<div style="color:${MODE_COLORS[j]};font-size:12px;font-weight:600;display:flex;align-items:center">${m}</div>`;
    ATTRS.forEach((_, k) => {
      const v         = avgRatings[j][k];
      const intensity = (v - 1) / 4;
      const bg        = `rgba(79,142,247,${(0.1 + intensity * 0.7).toFixed(2)})`;
      html += `<div style="background:${bg};border-radius:8px;padding:10px 0;text-align:center;font-family:var(--mono);font-size:13px;font-weight:700;color:#fff">${v.toFixed(2)}</div>`;
    });
  });

  html += '</div>';
  wrap.innerHTML = html;
}

// ── RESTART ───────────────────────────────────────────────────────────────
function restart() {
  Object.keys(charts).forEach(k => { charts[k].destroy(); delete charts[k]; });
  document.getElementById('n-users').value = 3;
  showStep('step-setup');
  setProgress(0, 1);
  document.getElementById('prog-label').textContent = 'Step 1 of 3';
}
