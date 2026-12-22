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
  const availableTypes = Object.keys(ART_TYPES);
  const safeType = availableTypes.includes(type) ? type : "press";
  const alt = label || ART_TYPES[safeType] || "Demonstração de exercício";
  return `<img src="./assets/exercises/${safeType}.png" alt="${escapeHTML(alt)}" loading="lazy">`;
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
