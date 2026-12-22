"use strict";

const STORAGE_KEY = "meus-treinos-state-v2";
const LEGACY_KEY = "t";
const TIMER_SECONDS = 60;

const exercise = (id, name, type, sets, reps, tip) => ({
  id, name, type, sets, reps, tip
});

const DEFAULT_ROUTINES = {
  A: {
    name: "Peito e tríceps",
    exercises: [
      exercise("supino-reto", "Supino reto vertical", "press", 4, "8–12", "Mantenha os ombros apoiados e empurre sem travar os cotovelos."),
      exercise("supino-inclinado", "Supino inclinado máquina", "press", 3, "8–12", "Ajuste o banco e empurre na linha da parte alta do peito."),
      exercise("crucifixo", "Crucifixo", "fly", 3, "10–15", "Mantenha os cotovelos levemente flexionados e controle a abertura."),
      exercise("pullover", "Pull over com halteres", "pullover", 3, "10–12", "Desça apenas até onde o ombro estiver confortável."),
      exercise("triceps-corda", "Tríceps pulley com corda", "triceps", 3, "10–15", "Mantenha os cotovelos junto ao corpo durante o movimento."),
      exercise("triceps-testa", "Tríceps testa com halteres", "extension", 3, "10–12", "Use carga confortável e mantenha os cotovelos apontados para cima."),
      exercise("triceps-frances", "Tríceps francês", "extension", 2, "10–12", "Estenda os braços sem arquear a lombar."),
      exercise("abdominal-supra", "Abdominal supra curto", "core", 3, "15–20", "Solte o ar ao subir e mantenha o movimento controlado.")
    ]
  },
  B: {
    name: "Costas e bíceps",
    exercises: [
      exercise("puxada-frente", "Puxada alta frente", "pulldown", 4, "8–12", "Puxe em direção à parte alta do peito sem balançar o tronco."),
      exercise("puxada-triangulo", "Puxada fechada triângulo", "pulldown", 3, "10–12", "Mantenha o peito aberto e conduza os cotovelos para baixo."),
      exercise("remada-fechada", "Remada fechada triângulo", "row", 3, "8–12", "Mantenha a coluna neutra e aproxime os cotovelos do corpo."),
      exercise("remada-aberta", "Remada máquina aberta", "row", 3, "10–12", "Aproxime as escápulas sem elevar os ombros."),
      exercise("rosca-direta", "Rosca direta barra W", "curl", 3, "8–12", "Deixe os cotovelos próximos ao tronco."),
      exercise("rosca-alternada", "Rosca alternada com halter", "curl", 3, "10–12", "Gire a palma para cima ao subir, sem embalar o corpo."),
      exercise("rosca-concentrada", "Rosca concentrada", "curl", 2, "12–15", "Apoie o braço na coxa e desça o peso com controle."),
      exercise("abdominal-infra", "Abdominal infra", "core", 3, "12–20", "Mantenha a lombar apoiada e evite usar impulso.")
    ]
  },
  C: {
    name: "Pernas e ombros",
    exercises: [
      exercise("leg-press", "Leg press horizontal", "legpress", 4, "10–12", "Desça com controle e não trave os joelhos ao empurrar."),
      exercise("extensora", "Cadeira extensora", "knee", 3, "10–15", "Estenda os joelhos sem impulso e volte devagar."),
      exercise("flexora", "Cadeira flexora", "knee", 3, "10–15", "Mantenha o quadril apoiado e controle a volta."),
      exercise("adutora", "Cadeira adutora", "thigh", 3, "12–15", "Feche as pernas suavemente e retorne sem deixar os pesos baterem."),
      exercise("abdutora", "Cadeira abdutora", "thigh", 3, "12–15", "Abra as pernas sem impulso e mantenha o tronco estável."),
      exercise("panturrilha", "Panturrilha sentada", "calf", 4, "15–20", "Use amplitude confortável e faça uma pausa no alto."),
      exercise("elevacao-frontal", "Elevação frontal com anilha", "raise", 2, "10–12", "Suba até a altura dos ombros sem balançar o tronco."),
      exercise("elevacao-lateral", "Elevação lateral", "raise", 3, "12–15", "Use carga leve e mantenha os ombros longe das orelhas."),
      exercise("face-pull", "Face pull", "facepull", 3, "12–15", "Puxe a corda em direção ao rosto com os cotovelos abertos."),
      exercise("abdominal-remador", "Abdominal remador", "core", 3, "12–20", "Aproxime o tronco e os joelhos com controle.")
    ]
  }
};

const ART_TYPES = {
  press: "Supino",
  fly: "Crucifixo",
  pullover: "Pull over",
  triceps: "Tríceps na polia",
  extension: "Extensão de tríceps",
  pulldown: "Puxada alta",
  row: "Remada",
  curl: "Rosca de bíceps",
  legpress: "Leg press",
  knee: "Extensão ou flexão de joelhos",
  thigh: "Adutora ou abdutora",
  calf: "Panturrilha",
  raise: "Elevação de ombros",
  facepull: "Face pull",
  core: "Abdominal"
};

const $ = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const makeId = () => globalThis.crypto?.randomUUID?.() || `exercise-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_ROUTINES));
}

function readState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.routines && parsed.history && typeof parsed.routines === "object" && Array.isArray(parsed.history)) {
        return {
          routines: parsed.routines,
          history: parsed.history,
          activeSessions: parsed.activeSessions || {},
          completed: parsed.completed || {}
        };
      }
      return { routines: cloneDefaults(), history: [], activeSessions: {}, completed: {}, warning: "Os dados salvos estavam incompletos; os treinos padrão foram carregados." };
    }

    const completed = JSON.parse(localStorage.getItem(LEGACY_KEY) || "{}");
    const migrated = { A: [], B: [], C: [] };
    for (const [routineId, routine] of Object.entries(DEFAULT_ROUTINES)) {
      routine.exercises.forEach((item, index) => {
        if (completed[`${routineId}${index}`]) migrated[routineId].push(item.id);
      });
    }
    return { routines: cloneDefaults(), history: [], activeSessions: {}, completed: migrated };
  } catch {
    return { routines: cloneDefaults(), history: [], activeSessions: {}, completed: {}, warning: "Não foi possível ler os dados salvos. Confira o armazenamento deste aparelho." };
  }
}

const state = readState();
let currentRoutine = "A";
let currentScreen = "workouts";
let timerInterval = 0;
let timerEnd = 0;
let timerRemaining = TIMER_SECONDS;
let toastTimeout = 0;

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function saveState(message = "") {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (message) showToast(message);
    return true;
  } catch {
    showToast("Não foi possível salvar. Verifique o espaço disponível no aparelho.");
    return false;
  }
}

function getRoutine() {
  return state.routines[currentRoutine];
}

function getExercise(id) {
  for (const [routineId, routine] of Object.entries(state.routines)) {
    const item = routine.exercises.find((exerciseItem) => exerciseItem.id === id);
    if (item) return { ...item, routineId };
  }
  return null;
}

function illustration(type, label = "") {
  const markerId = `arrow-${makeId()}`;
  const action = {
    press: `<path d="M75 143h155M105 126l27-19 30 1 21 21M136 108l-14-28m40 29 15-28" class="person"/><circle cx="102" cy="111" r="10" class="skin"/><path d="M115 73h42m-35-9v18m27-18v18M127 96l-8-17m41 17 10-17" class="gear"/><path d="M123 54v-9m35 9v-9" class="arrow"/>`,
    fly: `<path d="M75 143h155M105 126l27-19 30 1 21 21M136 108l-18-23m48 24 19-24" class="person"/><circle cx="102" cy="111" r="10" class="skin"/><path d="M109 76l10 9m47 0 10-9M111 72l-7-8m79 8 7-8" class="gear"/><path d="M95 57q30-26 57-4m-5-8 7 9-11 2" class="arrow"/>`,
    pullover: `<path d="M70 145h160M109 127l25-18 29 2 19 18M137 109l-4-26m30 28 14-25" class="person"/><circle cx="104" cy="112" r="10" class="skin"/><path d="M105 78q22-30 52-28m-8-7 9 7-9 7" class="gear"/><path d="M135 83q-5-20 15-30" class="arrow"/>`,
    triceps: `<path d="M121 144l2-51m2 12 23-22m-23 23-19 21m17-35 22 15m-18 56 1-19m-1 19 25 0" class="person"/><circle cx="124" cy="81" r="10" class="skin"/><path d="M144 82v29m-8 0h16m-8 0v9m-15-23 1 19" class="gear"/><path d="M160 112v24m-5-6 5 7 5-7" class="arrow"/>`,
    extension: `<path d="M122 143v-48m0 12 20-20m-20 20-20 19m19-34 25 16m-23 35 1-18m-1 18 26 0" class="person"/><circle cx="123" cy="81" r="10" class="skin"/><path d="M139 87l9-15m-9 15 13 9" class="gear"/><path d="M151 62l-8 12" class="arrow"/>`,
    pulldown: `<path d="M86 56h124m-10 0v43m-108-43v43m-15 0h140m-117 0v42m79-42v42m-87 0h94" class="gear"/><path d="M127 112v-14m0 14-16 20m16-20 16 20m-16-18-22-20m22 20 23-20" class="person"/><circle cx="127" cy="89" r="9" class="skin"/><path d="M110 65h35m-17-10v10" class="gear"/><path d="M127 69v14m-5-5 5 6 5-6" class="arrow"/>`,
    row: `<path d="M82 135h147M104 135v-23h50v23m-40-23 17-11 21 10m-21-9 28-14" class="gear"/><path d="M126 95l-13 18m13-18 15 18m-15-18-21-10m21 10 21 13" class="person"/><circle cx="126" cy="84" r="9" class="skin"/><path d="M165 87h-24m8-5-9 5 9 5" class="arrow"/>`,
    curl: `<path d="M124 143l2-49m0 14-20 18m20-18 20 2m-21 33-1-18m1 18 22 0" class="person"/><circle cx="126" cy="82" r="10" class="skin"/><path d="M106 126l-3-14m-5 0h16m-12-5v7m18-6q16-14 3-24" class="gear"/><path d="M148 118q14-16 2-31" class="arrow"/>`,
    legpress: `<path d="M78 144h144m-106-1v-42h49v42m-36-42-10-25m42 25 23-37m-13-8h45m-26 0 21 67" class="gear"/><path d="M131 96l25 13m-25-13-17-12m17 12-10 20m35-7 23-16" class="person"/><circle cx="128" cy="82" r="9" class="skin"/><path d="M163 116l16-12m-5 0 6-1-1 6" class="arrow"/>`,
    knee: `<path d="M85 137h147m-117 0v-43h67v43m-49-43-4-22m44 22 12-22" class="gear"/><path d="M128 91l-6 22 26 8m-26-8-16 18m42-10 15 16" class="person"/><circle cx="129" cy="78" r="9" class="skin"/><path d="M151 119q22 0 24-19m-5 5 6-6 1 8" class="arrow"/>`,
    thigh: `<path d="M81 139h154m-116 0v-39h77v39m-61-39-5-22m43 22 6-22m-49 61h53" class="gear"/><path d="M126 100v23m0-16-20 13m20-13 20 13m-20 3-13 16m13-16 14 16" class="person"/><circle cx="126" cy="87" r="9" class="skin"/><path d="M105 119l-9-5m13 1-13 4m49 0 9-5m-13 1 13 4" class="arrow"/>`,
    calf: `<path d="M103 145h83m-50 0 2-45 19-18m-19 18 19 8 13 29" class="person"/><circle cx="142" cy="67" r="10" class="skin"/><path d="M131 100h26m-27 4 25 7m31 34v-25m-6 7 6-8 6 8" class="gear"/><path d="M153 115l-2-12" class="arrow"/>`,
    raise: `<path d="M127 143v-53m0 15-27-12m27 12 28-12m-28 50-16 0m16 0 17 0" class="person"/><circle cx="127" cy="77" r="10" class="skin"/><path d="M100 93l-7-9m62 9 7-9m-75 0h12m63 0h12" class="gear"/><path d="M86 111q1-19 10-25m63 0q10 6 11 25m-68-2-5-7m8 7-8-2m73 2 5-7m-8 7 8-2" class="arrow"/>`,
    facepull: `<path d="M81 58h148m-17 0v44m-117-44v44m-12 0h141m-105 0v39m77-39v39" class="gear"/><path d="M128 108v-19m0 19-19 20m19-20 19 20m-19-19-21-15m21 15 23-15" class="person"/><circle cx="128" cy="78" r="9" class="skin"/><path d="M108 74h38m-19-16v16" class="gear"/><path d="M152 76q-8 5-13 3m5-5-6 5 7 2" class="arrow"/>`,
    core: `<path d="M76 143h154m-115-4 17-26 28 1 19 23m-43-25-14-19m14 19 20-18m-39 49-13 1m55-1 16 1" class="person"/><circle cx="111" cy="89" r="9" class="skin"/><path d="M115 93q29-32 48-13m-8-2 9 1-3 8" class="arrow"/>`
  };
  const drawing = action[type] || action.press;
  return `<svg viewBox="0 0 300 180" role="img" aria-label="${escapeHTML(label || ART_TYPES[type] || "Demonstração de exercício")}">
    <defs><marker id="${markerId}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0v6l7-3z" fill="#c6931f"/></marker></defs>
    <rect width="300" height="180" rx="18" fill="#f2f0e7"/>
    <g fill="none" stroke="#647365" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${drawing}</g>
    <g fill="#e7b08b" stroke="none"><circle cx="0" cy="0" r="0"/></g>
    <style>.person{stroke:#3e5846}.skin{fill:#e5ad87}.gear{stroke:#a8a99d;stroke-width:5}.arrow{stroke:#c6931f;stroke-width:3;stroke-dasharray:5 4;marker-end:url(#${markerId})}</style>
    <text x="150" y="167" text-anchor="middle" fill="#71756b" font-size="10" font-family="system-ui,sans-serif">${escapeHTML(ART_TYPES[type] || "Movimento")}</text>
  </svg>`;
}

function renderRoutineTabs() {
  $("routine-tabs").innerHTML = Object.entries(state.routines).map(([id, routine]) => `
    <button class="routine-tab" type="button" role="tab" data-routine="${escapeHTML(id)}" aria-selected="${id === currentRoutine}">
      <strong>Treino ${escapeHTML(id)}</strong><span>${escapeHTML(routine.name)}</span>
    </button>`).join("");
}

function renderWorkouts() {
  renderRoutineTabs();
  const routine = getRoutine();
  if (!routine) return;
  const completed = new Set(state.completed[currentRoutine] || []);
  const count = routine.exercises.filter((item) => completed.has(item.id)).length;
  $("routine-kicker").textContent = `TREINO ${currentRoutine}`;
  $("routine-title").textContent = routine.name;
  $("routine-count").textContent = `${count}/${routine.exercises.length}`;
  $("routine-progress").style.width = `${routine.exercises.length ? (count / routine.exercises.length) * 100 : 0}%`;
  $("exercise-list").innerHTML = routine.exercises.length ? routine.exercises.map((item) => {
    const isDone = completed.has(item.id);
    return `<article class="exercise-card${isDone ? " is-done" : ""}">
      <div class="exercise-art">${illustration(item.type, item.name)}</div>
      <div class="exercise-info">
        <h3>${escapeHTML(item.name)}</h3>
        <p class="exercise-meta">${Number(item.sets)} séries · ${escapeHTML(item.reps)} repetições</p>
        <p class="exercise-tip">${escapeHTML(item.tip || "Toque em Como fazer para ver a demonstração.")}</p>
        <div class="exercise-actions">
          <button class="text-button" type="button" data-action="details" data-id="${escapeHTML(item.id)}">Como fazer</button>
          <button class="text-button muted" type="button" data-action="edit" data-id="${escapeHTML(item.id)}">Editar</button>
          <button class="check-button" type="button" data-action="toggle" data-id="${escapeHTML(item.id)}" aria-pressed="${isDone}">${isDone ? "✓ Feito" : "Marcar feito"}</button>
          <button class="text-button" type="button" data-action="log" data-id="${escapeHTML(item.id)}">Registrar carga</button>
        </div>
      </div>
    </article>`;
  }).join("") : `<div class="empty-state">Este treino ainda não tem exercícios.<br>Use “+ Exercício” para começar.</div>`;
  const active = state.activeSessions[currentRoutine];
  $("finish-workout").textContent = active?.entries?.length ? `Finalizar treino · ${active.entries.length} registros` : "Finalizar treino";
}

function allEntries() {
  return state.history.flatMap((session) => (session.entries || []).map((entry) => ({
    ...entry, sessionDate: session.date, sessionName: session.routineName, sessionId: session.id
  })));
}

function renderProgress() {
  const entries = allEntries();
  $("sessions-count").textContent = state.history.length;
  $("records-count").textContent = entries.length;
  const previous = $("chart-exercise").value;
  const names = [...new Set(entries.map((entry) => entry.exerciseName))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  $("chart-exercise").innerHTML = names.length
    ? names.map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join("")
    : `<option value="">Sem registros</option>`;
  if (names.includes(previous)) $("chart-exercise").value = previous;
  renderChart(entries);
  $("history-list").innerHTML = state.history.length
    ? [...state.history].reverse().slice(0, 12).map((session) => `
      <article class="history-item">
        <div><strong>Treino ${escapeHTML(session.routineId)} · ${escapeHTML(session.routineName)}</strong>
        <span>${session.entries.length} registros · ${session.entries.reduce((sum, item) => sum + Number(item.sets || 0), 0)} séries</span></div>
        <time datetime="${escapeHTML(session.date)}">${formatDate(session.date)}</time>
      </article>`).join("")
    : `<div class="empty-state">Seu histórico aparece aqui quando você finalizar um treino.</div>`;
}

function renderChart(entries) {
  const selected = $("chart-exercise").value;
  const records = entries.filter((entry) => entry.exerciseName === selected && Number(entry.weight) > 0)
    .sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));
  const chart = $("chart-wrap");
  if (!records.length) {
    chart.innerHTML = `<div class="chart-empty">${selected ? "Registre uma carga maior que 0 kg para ver a evolução." : "Registre cargas e finalize um treino para começar a acompanhar seu progresso."}</div>`;
    return;
  }
  const width = 620, height = 190, pad = { top: 24, right: 20, bottom: 32, left: 42 };
  const values = records.map((entry) => Number(entry.weight));
  const min = Math.min(...values), max = Math.max(...values);
  const spread = Math.max(1, max - min);
  const points = records.map((entry, index) => {
    const x = pad.left + (records.length === 1 ? (width - pad.left - pad.right) / 2 : index * (width - pad.left - pad.right) / (records.length - 1));
    const y = pad.top + (height - pad.top - pad.bottom) * (1 - (Number(entry.weight) - min + spread * .12) / (spread * 1.24));
    return { x, y, weight: Number(entry.weight), date: entry.sessionDate };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const dots = points.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="5" fill="#496c4d"><title>${point.weight} kg · ${formatDate(point.date)}</title></circle>`).join("");
  const labels = [points[0], points[points.length - 1]].map((point) => `<text x="${point.x}" y="${height - 5}" text-anchor="middle" fill="#75796f" font-size="11">${formatDate(point.date)}</text>`).join("");
  chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolução de carga de ${escapeHTML(selected)}">
    <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${height - pad.bottom}" stroke="#e7e5dc"/>
    <line x1="${pad.left}" y1="${height - pad.bottom}" x2="${width - pad.right}" y2="${height - pad.bottom}" stroke="#e7e5dc"/>
    <polyline points="${line}" fill="none" stroke="#496c4d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}${labels}
    <text x="${pad.left}" y="15" fill="#20231f" font-size="12" font-weight="700">${max === min ? max : `${min}–${max}`} kg</text>
  </svg>`;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(date);
}

function render() {
  const now = new Date();
  $("today-label").textContent = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(now);
  const progress = currentScreen === "progress";
  $("workouts-screen").hidden = progress;
  $("progress-screen").hidden = !progress;
  $("page-title").textContent = progress ? "Seu progresso." : "Um passo de cada vez.";
  $("page-subtitle").textContent = progress ? "Cada treino conta. Olha só o quanto você já fez." : "Seu treino, no seu ritmo.";
  document.querySelectorAll(".main-tab").forEach((tab) => {
    const active = tab.dataset.screen === currentScreen;
    tab.classList.toggle("is-active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  renderWorkouts();
  if (progress) renderProgress();
}

function showDetails(item) {
  const steps = item.tip ? [item.tip, "Faça cada repetição com controle e respire sem prender o ar.", "Interrompa se sentir dor aguda ou desconforto incomum."] : [
    "Comece com uma carga confortável e ajuste a posição do corpo.",
    "Faça o movimento devagar, mantendo o controle na ida e na volta.",
    "Respire sem prender o ar; interrompa se sentir dor aguda."
  ];
  $("exercise-detail").innerHTML = `
    <p class="eyebrow">${escapeHTML(state.routines[item.routineId]?.name || "EXERCÍCIO")}</p>
    <h2>${escapeHTML(item.name)}</h2>
    <div class="detail-art">${illustration(item.type, `Ilustração de ${item.name}`)}</div>
    <div class="detail-facts"><span>${Number(item.sets)} séries</span><span>${escapeHTML(item.reps)} repetições</span><span>${escapeHTML(ART_TYPES[item.type] || "Movimento")}</span></div>
    <h3>Como fazer</h3>
    <ol class="detail-steps">${steps.map((step) => `<li>${escapeHTML(step)}</li>`).join("")}</ol>
    <p class="detail-note">Ilustração esquemática. Se tiver dúvidas sobre a técnica ou sentir dor, peça orientação a um profissional.</p>`;
  $("detail-dialog").showModal();
}

function populateTypeSelect() {
  $("edit-type").innerHTML = Object.entries(ART_TYPES).map(([key, name]) => `<option value="${key}">${escapeHTML(name)}</option>`).join("");
}

function openEditor(item = null) {
  $("editor-form").reset();
  $("edit-id").value = item?.id || "";
  $("edit-name").value = item?.name || "";
  $("edit-sets").value = item?.sets || 3;
  $("edit-reps").value = item?.reps || "8–12";
  $("edit-type").value = item?.type || "press";
  $("edit-tip").value = item?.tip || "";
  $("editor-title").textContent = item ? "Editar exercício" : "Novo exercício";
  $("delete-exercise").hidden = !item;
  $("editor-dialog").showModal();
  $("edit-name").focus();
}

function openLog(item) {
  $("log-form").reset();
  $("log-id").value = item.id;
  $("log-title").textContent = item.name;
  $("log-sets").value = item.sets || 3;
  const defaultReps = String(item.reps).match(/\d+/)?.[0] || 10;
  $("log-reps").value = defaultReps;
  $("log-dialog").showModal();
}

function sessionFor(routineId) {
  if (!state.activeSessions[routineId]) {
    state.activeSessions[routineId] = {
      id: makeId(),
      routineId,
      routineName: state.routines[routineId].name,
      date: new Date().toISOString(),
      entries: []
    };
  }
  return state.activeSessions[routineId];
}

function finishWorkout() {
  const session = state.activeSessions[currentRoutine];
  const count = (state.completed[currentRoutine] || []).length;
  if (!session?.entries?.length && !count) {
    showToast("Marque ou registre pelo menos um exercício antes de finalizar.");
    return;
  }
  const routine = getRoutine();
  const finished = session || {
    id: makeId(), routineId: currentRoutine, routineName: routine.name,
    date: new Date().toISOString(), entries: []
  };
  finished.routineName = routine.name;
  finished.date = new Date().toISOString();
  finished.exercisesCompleted = count;
  state.history.push(finished);
  delete state.activeSessions[currentRoutine];
  state.completed[currentRoutine] = [];
  saveState("Treino finalizado e salvo no histórico.");
  render();
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = 0;
  $("timer-start").textContent = "Iniciar";
}

function updateTimer() {
  const minutes = Math.floor(timerRemaining / 60);
  const seconds = timerRemaining % 60;
  $("timer").textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  if (timerRemaining <= 0) {
    stopTimer();
    $("timer-start").textContent = "De novo";
    if ("vibrate" in navigator) navigator.vibrate([250, 120, 250]);
  }
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.close !== undefined) {
    button.closest("dialog")?.close();
    return;
  }
  if (button.dataset.screen) {
    currentScreen = button.dataset.screen;
    render();
    return;
  }
  if (button.dataset.routine) {
    currentRoutine = button.dataset.routine;
    render();
    return;
  }
  if (button.dataset.action) {
    const item = getExercise(button.dataset.id);
    if (!item) return;
    if (button.dataset.action === "details") showDetails(item);
    if (button.dataset.action === "edit") openEditor(item);
    if (button.dataset.action === "log") openLog(item);
    if (button.dataset.action === "toggle") {
      const completed = new Set(state.completed[item.routineId] || []);
      if (completed.has(item.id)) completed.delete(item.id);
      else completed.add(item.id);
      state.completed[item.routineId] = [...completed];
      saveState();
      render();
    }
    return;
  }
  if (button.id === "new-exercise") openEditor();
  if (button.id === "finish-workout") finishWorkout();
  if (button.id === "reset-workout") {
    state.completed[currentRoutine] = [];
    saveState("Exercícios desmarcados.");
    render();
  }
  if (button.id === "delete-exercise") {
    const id = $("edit-id").value;
    const routine = getRoutine();
    if (!id || !routine.exercises.some((item) => item.id === id)) return;
    routine.exercises = routine.exercises.filter((item) => item.id !== id);
    state.completed[currentRoutine] = (state.completed[currentRoutine] || []).filter((itemId) => itemId !== id);
    $("editor-dialog").close();
    saveState("Exercício excluído.");
    render();
  }
  if (button.id === "timer-start") {
    if (timerInterval) {
      timerRemaining = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
      stopTimer();
      updateTimer();
    } else {
      if (timerRemaining <= 0) timerRemaining = TIMER_SECONDS;
      timerEnd = Date.now() + timerRemaining * 1000;
      timerInterval = setInterval(() => {
        timerRemaining = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
        updateTimer();
      }, 250);
      $("timer-start").textContent = "Pausar";
    }
  }
  if (button.id === "timer-reset") {
    stopTimer();
    timerRemaining = TIMER_SECONDS;
    updateTimer();
  }
});

$("editor-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const routine = getRoutine();
  const id = $("edit-id").value;
  const item = {
    id: id || makeId(),
    name: $("edit-name").value.trim(),
    type: $("edit-type").value,
    sets: Number($("edit-sets").value),
    reps: $("edit-reps").value.trim(),
    tip: $("edit-tip").value.trim()
  };
  if (!item.name || !item.reps || !Number.isInteger(item.sets) || item.sets < 1) {
    showToast("Confira o nome, as séries e as repetições.");
    return;
  }
  const index = routine.exercises.findIndex((entry) => entry.id === id);
  if (index >= 0) routine.exercises[index] = item;
  else routine.exercises.push(item);
  $("editor-dialog").close();
  saveState(id ? "Exercício atualizado." : "Exercício adicionado.");
  render();
});

$("log-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const item = getExercise($("log-id").value);
  if (!item) return;
  const sets = Number($("log-sets").value);
  const reps = Number($("log-reps").value);
  const weight = $("log-weight").value === "" ? 0 : Number($("log-weight").value);
  if (!Number.isInteger(sets) || sets < 1 || !Number.isInteger(reps) || reps < 1 || !Number.isFinite(weight) || weight < 0) {
    showToast("Confira os valores das séries, repetições e carga.");
    return;
  }
  const session = sessionFor(item.routineId);
  session.entries.push({
    exerciseId: item.id,
    exerciseName: item.name,
    sets,
    reps,
    weight
  });
  const completed = new Set(state.completed[item.routineId] || []);
  completed.add(item.id);
  state.completed[item.routineId] = [...completed];
  $("log-dialog").close();
  saveState("Registro salvo neste aparelho.");
  render();
});

$("chart-exercise").addEventListener("change", () => renderChart(allEntries()));
populateTypeSelect();
render();
updateTimer();
if (state.warning) showToast(state.warning);
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => showToast("Não foi possível ativar o modo offline neste navegador."));
}
