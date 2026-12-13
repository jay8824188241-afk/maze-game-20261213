// Lantern Labyrinth — game state, input and the run loop.
// Walk the hedge maze by keyboard or click-to-stroll, ink the explorer's
// map as you go, gather moon gems from dead ends, and reach the Golden
// Gate against the clock. Three garden depths, deeper every level.

import { layoutLevel, findPath, isOpen, keyOf } from "./maze.js";
import { drawBoard, drawMinimap, boardGeometry } from "./render.js";
import { playStep, playBump, playGem, playHint, playFanfare, setSoundEnabled, soundEnabled } from "./audio.js";

const DIFFICULTIES = [
  { name: "Sprout", cols: 21, rows: 15, gems: 5, note: "A gentle 21×15 hedge maze." },
  { name: "Grove", cols: 27, rows: 19, gems: 6, note: "A winding 27×19 grove with longer dead ends." },
  { name: "Thicket", cols: 33, rows: 23, gems: 8, note: "A deep 33×23 thicket. Bring every hint." },
];
const WALK_SPEED = 6.2; // cells per second
const LANTERN_REVEAL = 1.7; // cells inked onto the map around each step

const board = document.getElementById("board");
const boardCtx = board.getContext("2d");
const minimapCtx = document.getElementById("minimap").getContext("2d");
const el = (id) => document.getElementById(id);
const hud = {
  level: el("stat-level"), time: el("stat-time"), steps: el("stat-steps"),
  gems: el("stat-gems"), explored: el("stat-explored"), hintCount: el("hint-count"),
};
const overlay = el("overlay");

const state = {
  difficulty: 0,
  levelNumber: 1,
  seed: 7,
  level: null,
  player: { x: 1, y: 1, px: 1, py: 1, facing: 1 },
  explored: new Set(),
  queue: [],
  moving: false,
  steps: 0,
  gemsTaken: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  hintPath: [],
  hintUntil: 0,
  phase: "title", // title | playing | won
  startedAt: 0,
  elapsedBeforePause: 0,
  penaltySeconds: 0,
  frozenSeconds: null,
  lastGeometry: null,
};
const heldKeys = new Set();

function levelSize() {
  const base = DIFFICULTIES[state.difficulty];
  const grow = Math.min(6, (state.levelNumber - 1) * 2);
  return { cols: base.cols + grow, rows: base.rows + grow, gems: base.gems };
}

function newLevel(seed) {
  const { cols, rows, gems } = levelSize();
  state.seed = seed;
  state.level = layoutLevel(cols, rows, seed, gems);
  state.player = { x: state.level.start.x, y: state.level.start.y, px: state.level.start.x, py: state.level.start.y, facing: 1 };
  state.explored = new Set();
  state.queue = [];
  state.moving = false;
  state.steps = 0;
  state.gemsTaken = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.hintPath = [];
  state.penaltySeconds = 0;
  state.frozenSeconds = null;
  revealAround(state.player.x, state.player.y);
  updateHud();
}

function revealAround(cx, cy) {
  const r = Math.ceil(LANTERN_REVEAL);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (Math.hypot(x - cx, y - cy) <= LANTERN_REVEAL) state.explored.add(keyOf(x, y));
    }
  }
}

function exploredPercent() {
  let seenPaths = 0;
  for (const k of state.explored) {
    const [x, y] = k.split(",").map(Number);
    if (isOpen(state.level.grid, x, y)) seenPaths++;
  }
  return Math.min(100, Math.round((seenPaths / state.level.pathCells) * 100));
}

function elapsedSeconds(now) {
  if (state.frozenSeconds !== null) return state.frozenSeconds;
  if (state.phase !== "playing") return state.elapsedBeforePause + state.penaltySeconds;
  return state.elapsedBeforePause + (now - state.startedAt) / 1000 + state.penaltySeconds;
}

function formatTime(totalSeconds) {
  const s = Math.floor(totalSeconds);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function updateHud(now = performance.now()) {
  hud.level.textContent = state.levelNumber + " · " + DIFFICULTIES[state.difficulty].name;
  hud.time.textContent = formatTime(elapsedSeconds(now));
  hud.steps.textContent = String(state.steps);
  hud.gems.textContent = state.gemsTaken + " / " + state.level.gems.length;
  hud.explored.textContent = exploredPercent() + "%";
  hud.hintCount.textContent = String(state.hintsLeft);
  el("btn-hint").disabled = state.hintsLeft <= 0 || state.phase !== "playing";
}

function announce(message) {
  el("status").textContent = message;
}

function startRun() {
  state.phase = "playing";
  state.startedAt = performance.now();
  state.elapsedBeforePause = 0;
  overlay.classList.add("hidden");
  announce("The lantern is lit. Find the Golden Gate.");
  updateHud();
}

function showTitle() {
  state.phase = "title";
  el("overlay-kicker").textContent = "A MOONLIT HEDGE MAZE";
  el("overlay-title").textContent = "Find the Golden Gate";
  el("overlay-text").textContent =
    "Carry your lantern through the sunken garden. The map fills in as you walk — gather moon gems from the dead ends, then slip out through the glowing gate.";
  el("overlay-stats").innerHTML = "";
  el("btn-start").textContent = "Light the lantern →";
  overlay.classList.remove("hidden");
}

function starRating(seconds) {
  const par = state.level.shortest * 1.15;
  let stars = 1;
  if (seconds <= par * 1.6) stars++;
  if (state.gemsTaken >= Math.ceil(state.level.gems.length / 2)) stars++;
  if (state.gemsTaken === state.level.gems.length && state.hintsUsed === 0) stars++;
  return Math.min(3, stars);
}

function winRun(now) {
  state.phase = "won";
  state.frozenSeconds = elapsedSeconds(now);
  state.queue = [];
  playFanfare();
  const stars = starRating(state.frozenSeconds);
  el("overlay-kicker").textContent = "THE GATE SWINGS OPEN";
  el("overlay-title").textContent = "You escaped the garden!";
  el("overlay-text").textContent =
    "Moonlight, stone paths and one very relieved lantern keeper. Deeper hedges wait below — the next garden is larger.";
  el("overlay-stats").innerHTML =
    `<span class="chip"><b>${"★".repeat(stars)}${"☆".repeat(3 - stars)}</b></span>` +
    `<span class="chip">Time <b>${formatTime(state.frozenSeconds)}</b></span>` +
    `<span class="chip">Steps <b>${state.steps}</b></span>` +
    `<span class="chip">Gems <b>${state.gemsTaken} / ${state.level.gems.length}</b></span>` +
    `<span class="chip">Explored <b>${exploredPercent()}%</b></span>`;
  el("btn-start").textContent = "Deeper into the garden →";
  overlay.classList.remove("hidden");
  announce("You reached the Golden Gate in " + formatTime(state.frozenSeconds) + ".");
  updateHud(now);
}

function arriveAtCell(x, y, now) {
  state.player.x = x;
  state.player.y = y;
  state.steps++;
  revealAround(x, y);
  const gem = state.level.gems.find((g) => !g.taken && g.x === x && g.y === y);
  if (gem) {
    gem.taken = true;
    state.gemsTaken++;
    playGem();
    announce("Moon gem gathered, " + state.gemsTaken + " of " + state.level.gems.length + ".");
  } else {
    playStep();
  }
  if (x === state.level.exit.x && y === state.level.exit.y) winRun(now);
  updateHud(now);
}

function queueStep(dx, dy) {
  if (state.phase !== "playing" || state.queue.length > 0) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (dx !== 0) state.player.facing = dx;
  if (!isOpen(state.level.grid, nx, ny)) {
    playBump();
    return;
  }
  state.queue = [{ x: nx, y: ny }];
}

function strollTo(x, y) {
  if (state.phase !== "playing" || !isOpen(state.level.grid, x, y)) return;
  const path = findPath(state.level.grid, { x: state.player.x, y: state.player.y }, { x, y });
  if (path.length > 1) state.queue = path.slice(1);
}

function spendHint(now) {
  if (state.phase !== "playing" || state.hintsLeft <= 0) return;
  state.hintsLeft--;
  state.hintsUsed++;
  state.penaltySeconds += 10;
  state.hintPath = findPath(state.level.grid, { x: state.player.x, y: state.player.y }, state.level.exit).slice(1);
  state.hintUntil = now + 3600;
  playHint();
  announce("The true route sparkles for a few seconds. Ten seconds added.");
  updateHud(now);
}

const KEY_DIRECTIONS = {
  arrowup: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
};

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (KEY_DIRECTIONS[key]) {
    event.preventDefault();
    heldKeys.add(key);
    const [dx, dy] = KEY_DIRECTIONS[key];
    queueStep(dx, dy);
  } else if (key === "h") {
    spendHint(performance.now());
  } else if (key === " " || key === "enter") {
    if (state.phase !== "playing") {
      event.preventDefault();
      advanceFromOverlay();
    }
  }
});
window.addEventListener("keyup", (event) => heldKeys.delete(event.key.toLowerCase()));

board.addEventListener("click", (event) => {
  if (!state.lastGeometry) return;
  const rect = board.getBoundingClientRect();
  const scaleX = board.width / rect.width;
  const scaleY = board.height / rect.height;
  const { cell, ox, oy } = state.lastGeometry;
  const x = Math.floor(((event.clientX - rect.left) * scaleX - ox) / cell);
  const y = Math.floor(((event.clientY - rect.top) * scaleY - oy) / cell);
  strollTo(x, y);
});

function advanceFromOverlay() {
  if (state.phase === "won") {
    state.levelNumber++;
    newLevel(state.seed + 101 * state.levelNumber);
  }
  startRun();
}

el("btn-start").addEventListener("click", advanceFromOverlay);
el("btn-hint").addEventListener("click", () => spendHint(performance.now()));
el("btn-new").addEventListener("click", () => {
  newLevel((Math.random() * 1e9) | 0);
  showTitle();
});
el("btn-sound").addEventListener("click", (event) => {
  setSoundEnabled(!soundEnabled());
  event.currentTarget.textContent = soundEnabled() ? "Sound on" : "Sound off";
});
document.querySelectorAll(".diff").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".diff").forEach((b) => b.classList.remove("active"));
    button.classList.add("active");
    state.difficulty = Number(button.dataset.difficulty);
    state.levelNumber = 1;
    el("difficulty-note").textContent = DIFFICULTIES[state.difficulty].note;
    newLevel(state.seed);
    showTitle();
  });
});

// Screenshot staging (?shot=start|play|deep|end&seed=N): walk the keeper
// partway along the true route so each still shows a real, honest state
// of the game — map partly inked, gems gathered, clock running.
function stageShot(shot, seed) {
  const plans = {
    start: { difficulty: 0, fraction: 0, gems: 0, seconds: 0, title: true },
    play: { difficulty: 0, fraction: 0.52, gems: 2, seconds: 84, title: false },
    deep: { difficulty: 1, fraction: 0.74, gems: 3, seconds: 167, title: false, hint: true },
    end: { difficulty: 0, fraction: 1, gems: 4, seconds: 132, title: false, won: true },
  };
  const plan = plans[shot];
  if (!plan) return false;
  state.difficulty = plan.difficulty;
  document.querySelectorAll(".diff").forEach((b) => b.classList.toggle("active", Number(b.dataset.difficulty) === plan.difficulty));
  el("difficulty-note").textContent = DIFFICULTIES[plan.difficulty].note;
  newLevel(seed);
  const route = findPath(state.level.grid, state.level.start, state.level.exit);
  const walked = Math.floor((route.length - 1) * plan.fraction);
  for (let i = 1; i <= walked; i++) {
    revealAround(route[i].x, route[i].y);
    // A few curious detours ink extra branches onto the map.
    if (i % 6 === 0) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const bx = route[i].x + dx * 2;
        const by = route[i].y + dy * 2;
        if (isOpen(state.level.grid, bx, by)) revealAround(bx, by);
      }
    }
  }
  const here = route[walked];
  state.player = { x: here.x, y: here.y, px: here.x, py: here.y, facing: 1 };
  state.steps = walked + Math.floor(walked * 0.35);
  state.level.gems.slice(0, plan.gems).forEach((gem) => { gem.taken = true; });
  state.gemsTaken = plan.gems;
  state.frozenSeconds = plan.seconds;
  if (plan.hint) {
    state.hintsLeft = 2;
    state.hintPath = findPath(state.level.grid, here, state.level.exit).slice(1);
    state.hintUntil = performance.now() + 60_000;
  }
  if (plan.title) {
    showTitle();
  } else if (plan.won) {
    state.phase = "playing";
    overlay.classList.add("hidden");
    winRun(performance.now());
    state.frozenSeconds = plan.seconds;
  } else {
    state.phase = "playing";
    overlay.classList.add("hidden");
  }
  updateHud();
  return true;
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.phase === "playing") {
    if (state.queue.length === 0 && heldKeys.size > 0) {
      const [dx, dy] = KEY_DIRECTIONS[[...heldKeys].pop()];
      queueStep(dx, dy);
    }
    const target = state.queue[0];
    state.moving = Boolean(target);
    if (target) {
      const dx = target.x - state.player.px;
      const dy = target.y - state.player.py;
      const dist = Math.hypot(dx, dy);
      const travel = WALK_SPEED * dt;
      if (dx !== 0) state.player.facing = Math.sign(dx);
      if (dist <= travel) {
        state.player.px = target.x;
        state.player.py = target.y;
        state.queue.shift();
        arriveAtCell(target.x, target.y, now);
      } else {
        state.player.px += (dx / dist) * travel;
        state.player.py += (dy / dist) * travel;
      }
    }
    if (Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) updateHud(now);
  }
  state.lastGeometry = drawBoard(boardCtx, state, now);
  drawMinimap(minimapCtx, state);
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get("seed"));
newLevel(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 11);
if (!stageShot(params.get("shot"), state.seed)) showTitle();
updateHud();
requestAnimationFrame(frame);
