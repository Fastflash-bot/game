const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("high-score");
const speciesBestLabel = document.getElementById("species-best-label");
const careerPtsEl = document.getElementById("career-pts");
const comboBadge = document.getElementById("combo-badge");
const armorBadge = document.getElementById("armor-badge");
const overlay = document.getElementById("overlay");
const statusText = document.getElementById("status-text");
const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const abilityBtn = document.getElementById("ability-btn");
const abilityNameEl = document.getElementById("ability-name");
const abilityStatusEl = document.getElementById("ability-status");
const mobileActionBtn = document.getElementById("mobile-action-btn");
const diffButtons = document.querySelectorAll(".diff-btn");
const speciesButtons = document.querySelectorAll(".species-btn");
const dpadButtons = document.querySelectorAll(".dpad-btn[data-dir]");

const gameContainer = document.querySelector(".game-container");
const controlsWrapper = document.getElementById("controls-wrapper");
const padToggleBtn = document.getElementById("pad-toggle-btn");

const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
let showOnScreenPad = isTouchDevice;

const introScreen = document.getElementById("intro-screen");
const replayIntroBtn = document.getElementById("replay-intro-btn");
const settingsBtn = document.getElementById("settings-btn");
const settingsModal = document.getElementById("settings-modal");
const closeSettingsBtn = document.getElementById("close-settings-btn");

const musicVolSlider = document.getElementById("music-vol");
const sfxVolSlider = document.getElementById("sfx-vol");
const hawkFreqSlider = document.getElementById("hawk-freq");
const mouseSpdSlider = document.getElementById("mouse-spd");

const gridSize = 20;
const tileCount = canvas.width / gridSize;

// --- Sync Menu & Keypad Visibility ---
function syncLayoutVisibility() {
  const isMenuOpen = !overlay.classList.contains("hidden") || !settingsModal.classList.contains("hidden");
  gameContainer.classList.toggle("menu-open", isMenuOpen);

  const shouldShowPad = !isMenuOpen && showOnScreenPad;
  controlsWrapper.classList.toggle("hidden", !shouldShowPad);
  padToggleBtn.classList.toggle("active-toggle", showOnScreenPad);
}

padToggleBtn.addEventListener("click", () => {
  showOnScreenPad = !showOnScreenPad;
  syncLayoutVisibility();
});

syncLayoutVisibility();

// --- Register PWA Service Worker ---
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// --- Animated Intro Splash (Plays on EVERY launch on Desktop & Mobile App) ---
let introTimer = null;
let introHideTimer = null;

function playIntroAnimation() {
  if (introTimer) clearTimeout(introTimer);
  if (introHideTimer) clearTimeout(introHideTimer);

  introScreen.classList.remove("hidden", "fade-out");
  const box = introScreen.querySelector(".emblem-box");
  box.replaceWith(box.cloneNode(true));

  introTimer = setTimeout(() => {
    introScreen.classList.add("fade-out");
    introHideTimer = setTimeout(() => introScreen.classList.add("hidden"), 600);
  }, 2400);
}

// Run automatically on every page/app load and whenever the app is restored
playIntroAnimation();
replayIntroBtn.addEventListener("click", playIntroAnimation);
window.addEventListener("pageshow", e => {
  if (e.persisted) playIntroAnimation();
});

// --- Species Definitions ---
const SPECIES = {
  boa: {
    shortName: "Boa",
    name: "Emerald Tree Boa",
    abilityName: "Prey Magnet",
    primaryColor: "#10b981",
    secondaryColor: "#047857",
    patternColor: "#d1fae5",
    eyeColor: "#facc15",
    foodMultiplier: 1.5,
    mouseMultiplier: 1.0,
    poisonImmune: false,
    rockBreaker: false,
    hasScaleArmor: false,
    cooldownTicks: 65,
    durationTicks: 30,
    unlockCost: 0
  },
  cobra: {
    shortName: "Cobra",
    name: "King Cobra",
    abilityName: "Venom Spit",
    primaryColor: "#d97706",
    secondaryColor: "#78350f",
    patternColor: "#fef3c7",
    eyeColor: "#ef4444",
    foodMultiplier: 1.0,
    mouseMultiplier: 1.0,
    poisonImmune: true,
    rockBreaker: false,
    hasScaleArmor: false,
    cooldownTicks: 50,
    durationTicks: 1,
    unlockCost: 0
  },
  mamba: {
    shortName: "Mamba",
    name: "Black Mamba",
    abilityName: "2x Hyper Dash",
    primaryColor: "#334155",
    secondaryColor: "#0f172a",
    patternColor: "#94a3b8",
    eyeColor: "#38bdf8",
    foodMultiplier: 1.0,
    mouseMultiplier: 1.0,
    poisonImmune: false,
    rockBreaker: true,
    hasScaleArmor: false,
    cooldownTicks: 70,
    durationTicks: 28,
    unlockCost: 0
  },
  adder: {
    shortName: "Kifutu",
    name: "Puff Adder (Kifutu)",
    abilityName: "Venom Nova",
    primaryColor: "#b45309",
    secondaryColor: "#451a03",
    patternColor: "#fde68a",
    eyeColor: "#f97316",
    foodMultiplier: 1.2,
    mouseMultiplier: 1.0,
    poisonImmune: true,
    rockBreaker: false,
    hasScaleArmor: true,
    cooldownTicks: 75,
    durationTicks: 1,
    unlockCost: 150
  },
  python: {
    shortName: "Chatu",
    name: "African Rock Python",
    abilityName: "Titan Freeze",
    primaryColor: "#854d0e",
    secondaryColor: "#3f2e18",
    patternColor: "#bef264",
    eyeColor: "#facc15",
    foodMultiplier: 1.0,
    mouseMultiplier: 2.0,
    poisonImmune: false,
    rockBreaker: true,
    hasScaleArmor: false,
    cooldownTicks: 80,
    durationTicks: 38,
    unlockCost: 400
  }
};

const DIFFICULTIES = {
  easy: {
    speed: 130,
    usePortals: false,
    obstacleCount: 0,
    poisonCount: 1,
    weather: "rain",
    baseHawkInterval: 145,
    theme: {
      bg: "#062c1e",
      grid: "#0b3d2b",
      border: "#10b981",
      rockMain: "#4d7c0f",
      rockShadow: "#365314"
    }
  },
  medium: {
    speed: 100,
    usePortals: true,
    obstacleCount: 2,
    poisonCount: 3,
    weather: "sandstorm",
    baseHawkInterval: 115,
    theme: {
      bg: "#2d1b0e",
      grid: "#3d2514",
      border: "#d97706",
      rockMain: "#b45309",
      rockShadow: "#78350f"
    }
  },
  hard: {
    speed: 82,
    usePortals: true,
    obstacleCount: 6,
    poisonCount: 4,
    weather: "fog",
    baseHawkInterval: 95,
    theme: {
      bg: "#171c14",
      grid: "#22291d",
      border: "#65a30d",
      rockMain: "#57534e",
      rockShadow: "#292524"
    }
  }
};

let careerPoints = Number(localStorage.getItem("nyokaCareerPoints")) || 0;
let speciesHighScores = JSON.parse(localStorage.getItem("nyokaSpeciesScores")) || {
  boa: 0,
  cobra: 0,
  mamba: 0,
  adder: 0,
  python: 0
};

let tuning = JSON.parse(localStorage.getItem("nyokaTuning")) || {
  musicVol: 0.5,
  sfxVol: 0.75,
  hawkFreq: 2,
  mouseSpd: 2
};

let currentSpecies = "boa";
let currentDiff = "medium";

let snake = [];
let goodFoods = [];
let poisonFoods = [];
let portals = [];
let obstacles = [];
let venomBolts = [];
let weatherParticles = [];
let hawkAttack = null;
let nextHawkTick = 100;
let scaleArmorCharges = 0;

let dx = 1;
let dy = 0;
let score = 0;
let combo = 1;
let lastEatTime = 0;
let tickCount = 0;
let gameLoop = null;
let currentSpeed = 100;
let changingDirection = false;
let isPaused = false;
let musicInterval = null;

let abilityActiveTicks = 0;
let abilityCooldownTicks = 0;

function refreshProgressionUI() {
  careerPtsEl.textContent = careerPoints;

  speciesButtons.forEach(btn => {
    const key = btn.dataset.species;
    const sp = SPECIES[key];
    const recEl = document.getElementById(`rec-${key}`);
    if (recEl) recEl.textContent = `Best: ${speciesHighScores[key] || 0}`;

    if (careerPoints >= sp.unlockCost) {
      btn.classList.remove("locked");
      const lockTag = btn.querySelector(".lock-tag");
      if (lockTag) lockTag.textContent = "🔓 Unlocked";
    }
  });

  const sp = SPECIES[currentSpecies];
  speciesBestLabel.textContent = sp.shortName;
  highScoreEl.textContent = speciesHighScores[currentSpecies] || 0;
  abilityNameEl.textContent = sp.abilityName;
}

refreshProgressionUI();

// --- Settings Modal & Sliders ---
function applyTuningUI() {
  musicVolSlider.value = Math.round(tuning.musicVol * 100);
  document.getElementById("music-vol-val").textContent = `${musicVolSlider.value}%`;

  sfxVolSlider.value = Math.round(tuning.sfxVol * 100);
  document.getElementById("sfx-vol-val").textContent = `${sfxVolSlider.value}%`;

  hawkFreqSlider.value = tuning.hawkFreq;
  document.getElementById("hawk-freq-val").textContent = ["Rare", "Normal", "Relentless"][tuning.hawkFreq - 1];

  mouseSpdSlider.value = tuning.mouseSpd;
  document.getElementById("mouse-spd-val").textContent = ["Slow", "Normal", "Hyper"][tuning.mouseSpd - 1];
}

applyTuningUI();

settingsBtn.addEventListener("click", () => {
  isPaused = true;
  settingsModal.classList.remove("hidden");
  syncLayoutVisibility();
});

closeSettingsBtn.addEventListener("click", () => {
  localStorage.setItem("nyokaTuning", JSON.stringify(tuning));
  settingsModal.classList.add("hidden");
  if (overlay.classList.contains("hidden")) {
    isPaused = false;
  }
  syncLayoutVisibility();
});

musicVolSlider.addEventListener("input", e => {
  tuning.musicVol = Number(e.target.value) / 100;
  document.getElementById("music-vol-val").textContent = `${e.target.value}%`;
});

sfxVolSlider.addEventListener("input", e => {
  tuning.sfxVol = Number(e.target.value) / 100;
  document.getElementById("sfx-vol-val").textContent = `${e.target.value}%`;
});

hawkFreqSlider.addEventListener("input", e => {
  tuning.hawkFreq = Number(e.target.value);
  document.getElementById("hawk-freq-val").textContent = ["Rare", "Normal", "Relentless"][tuning.hawkFreq - 1];
});

mouseSpdSlider.addEventListener("input", e => {
tuning.mouseSpd = Number(e.target.value);
document.getElementById("mouse-spd-val").textContent = ["Slow", "Normal", "Hyper"][tuning.mouseSpd - 1];
});
// --- Web Audio API Synthesizer ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
if (tuning.sfxVol <= 0) return;
if (audioCtx.state === "suspended") audioCtx.resume();
const vol = tuning.sfxVol;
const osc = audioCtx.createOscillator();
const gain = audioCtx.createGain();
osc.connect(gain);
gain.connect(audioCtx.destination);
const now = audioCtx.currentTime;
if (type === "eat") {
osc.type = "sine";
osc.frequency.setValueAtTime(420 + combo * 45, now);
osc.frequency.exponentialRampToValueAtTime(840, now + 0.1);
gain.gain.setValueAtTime(0.18 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
osc.start(now);
osc.stop(now + 0.1);
} else if (type === "ability") {
osc.type = "triangle";
osc.frequency.setValueAtTime(320, now);
osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
gain.gain.setValueAtTime(0.22 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
osc.start(now);
osc.stop(now + 0.22);
} else if (type === "armor") {
osc.type = "square";
osc.frequency.setValueAtTime(520, now);
osc.frequency.exponentialRampToValueAtTime(180, now + 0.3);
gain.gain.setValueAtTime(0.25 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
osc.start(now);
osc.stop(now + 0.3);
} else if (type === "hawk_warn") {
osc.type = "sawtooth";
osc.frequency.setValueAtTime(920, now);
osc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
gain.gain.setValueAtTime(0.18 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
osc.start(now);
osc.stop(now + 0.35);
} else if (type === "hawk_strike") {
osc.type = "square";
osc.frequency.setValueAtTime(160, now);
osc.frequency.exponentialRampToValueAtTime(45, now + 0.28);
gain.gain.setValueAtTime(0.26 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
osc.start(now);
osc.stop(now + 0.28);
} else if (type === "poison") {
osc.type = "sawtooth";
osc.frequency.setValueAtTime(180, now);
osc.frequency.linearRampToValueAtTime(90, now + 0.25);
gain.gain.setValueAtTime(0.22 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
osc.start(now);
osc.stop(now + 0.25);
} else if (type === "smash") {
osc.type = "square";
osc.frequency.setValueAtTime(140, now);
osc.frequency.exponentialRampToValueAtTime(55, now + 0.15);
gain.gain.setValueAtTime(0.22 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
osc.start(now);
osc.stop(now + 0.15);
} else if (type === "portal") {
osc.type = "triangle";
osc.frequency.setValueAtTime(280, now);
osc.frequency.exponentialRampToValueAtTime(720, now + 0.16);
gain.gain.setValueAtTime(0.16 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
osc.start(now);
osc.stop(now + 0.16);
} else if (type === "gameover") {
osc.type = "sawtooth";
osc.frequency.setValueAtTime(280, now);
osc.frequency.linearRampToValueAtTime(65, now + 0.5);
gain.gain.setValueAtTime(0.26 * vol, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
osc.start(now);
osc.stop(now + 0.5);
}
}
const synthNotes = [110, 130.81, 146.83, 164.81, 196, 164.81, 146.83, 130.81];
let noteStep = 0;
function startSynthMusic() {
stopSynthMusic();
musicInterval = setInterval(() => {
if (tuning.musicVol <= 0 || isPaused || !overlay.classList.contains("hidden")) return;
if (audioCtx.state === "suspended") audioCtx.resume();
const osc = audioCtx.createOscillator();
const gain = audioCtx.createGain();
osc.type = "triangle";
osc.frequency.setValueAtTime(synthNotes[noteStep % synthNotes.length], audioCtx.currentTime);
gain.gain.setValueAtTime(0.08 * tuning.musicVol, audioCtx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.22);
osc.connect(gain);
gain.connect(audioCtx.destination);
osc.start();
osc.stop(audioCtx.currentTime + 0.22);
noteStep++;
}, 240);
}
function stopSynthMusic() {
if (musicInterval) clearInterval(musicInterval);
}
// --- Species & Habitat Selectors ---
speciesButtons.forEach(btn => {
btn.addEventListener("click", () => {
const key = btn.dataset.species;
if (careerPoints < SPECIES[key].unlockCost) return;
speciesButtons.forEach(b => b.classList.remove("active"));
btn.classList.add("active");
currentSpecies = key;
refreshProgressionUI();
});
});
diffButtons.forEach(btn => {
btn.addEventListener("click", () => {
diffButtons.forEach(b => b.classList.remove("active"));
btn.classList.add("active");
currentDiff = btn.dataset.diff;
});
});
pauseBtn.addEventListener("click", () => {
if (overlay.classList.contains("hidden") && settingsModal.classList.contains("hidden")) {
isPaused = !isPaused;
pauseBtn.textContent = isPaused ? "▶" : "❚❚";
}
});
// --- Active Species Powers ---
function triggerAbility() {
if (!overlay.classList.contains("hidden") || !settingsModal.classList.contains("hidden") || isPaused) return;
if (abilityCooldownTicks > 0 || abilityActiveTicks > 0) return;
const sp = SPECIES[currentSpecies];
abilityActiveTicks = sp.durationTicks;
abilityCooldownTicks = sp.cooldownTicks;
playSound("ability");
if (currentSpecies === "cobra") {
venomBolts.push({
x: snake[0].x + dx,
y: snake[0].y + dy,
vx: dx,
vy: dy
});
}
if (currentSpecies === "mamba") {
restartLoop(Math.floor(DIFFICULTIES[currentDiff].speed * 0.55));
}
if (currentSpecies === "adder") {
const hx = snake[0].x;
const hy = snake[0].y;
obstacles = obstacles.filter(o => Math.hypot(o.x - hx, o.y - hy) > 4.5);
for (let i = poisonFoods.length - 1; i >= 0; i--) {
const p = poisonFoods[i];
if (Math.hypot(p.x - hx, p.y - hy) <= 4.5) {
poisonFoods.splice(i, 1);
goodFoods.push({ x: p.x, y: p.y, type: "mouse" });
poisonFoods.push(getFreeTile());
}
}
score += 30;
updateScoreUI();
}
updateAbilityUI();
}
abilityBtn.addEventListener("click", triggerAbility);
mobileActionBtn.addEventListener("pointerdown", e => {
e.preventDefault();
triggerAbility();
});
function updateAbilityUI() {
const sp = SPECIES[currentSpecies];
abilityNameEl.textContent = sp.abilityName;
if (abilityActiveTicks > 0 && sp.durationTicks > 1) {
abilityBtn.disabled = true;
abilityBtn.classList.add("active-now");
abilityStatusEl.textContent = 'ACTIVE (${abilityActiveTicks})';
} else if (abilityCooldownTicks > 0) {
abilityBtn.disabled = true;
abilityBtn.classList.remove("active-now");
abilityStatusEl.textContent = 'Cooldown ${Math.ceil(abilityCooldownTicks / 10)}s';
} else {
abilityBtn.disabled = false;
abilityBtn.classList.remove("active-now");
abilityStatusEl.textContent = "Ready [E]";
}
}
function restartLoop(speed) {
currentSpeed = speed;
if (gameLoop) clearInterval(gameLoop);
gameLoop = setInterval(update, currentSpeed);
}
// --- Weather Particle System ---
function initWeather(type) {
weatherParticles = [];
const count = type === "fog" ? 8 : 45;
for (let i = 0; i < count; i++) {
weatherParticles.push({
x: Math.random() * canvas.width,
y: Math.random() * canvas.height,
size: type === "fog" ? 45 + Math.random() * 45 : 1 + Math.random() * 2,
speedX: type === "rain" ? -1.5 : type === "sandstorm" ? 4.5 + Math.random() * 3 : 0.6 + Math.random() * 0.6,
speedY: type === "rain" ? 7 + Math.random() * 4 : type === "sandstorm" ? 0.8 : 0.15
});
}
}
function updateAndDrawWeather(type) {
ctx.save();
if (type === "rain") {
ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
ctx.lineWidth = 1.2;
weatherParticles.forEach(p => {
p.x += p.speedX;
p.y += p.speedY;
if (p.y > canvas.height) { p.y = -10; p.x = Math.random() * canvas.width; }
if (p.x < 0) p.x = canvas.width;
ctx.beginPath();
ctx.moveTo(p.x, p.y);
ctx.lineTo(p.x - 3, p.y + 10);
ctx.stroke();
});
} else if (type === "sandstorm") {
ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
weatherParticles.forEach(p => {
p.x += p.speedX;
p.y += p.speedY;
if (p.x > canvas.width) { p.x = -5; p.y = Math.random() * canvas.height; }
if (p.y > canvas.height) p.y = 0;
ctx.beginPath();
ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
ctx.fill();
});
} else if (type === "fog") {
weatherParticles.forEach(p => {
p.x += p.speedX;
if (p.x - p.size > canvas.width) p.x = -p.size;
const grad = ctx.createRadialGradient(p.x, p.y, 5, p.x, p.y, p.size);
grad.addColorStop(0, "rgba(163, 230, 53, 0.14)");
grad.addColorStop(1, "rgba(163, 230, 53, 0)");
ctx.fillStyle = grad;
ctx.beginPath();
ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
ctx.fill();
});
}
ctx.restore();
}
// --- Game Initialization ---
function getTunedHawkInterval() {
const base = DIFFICULTIES[currentDiff].baseHawkInterval;
const multipliers = [1.45, 1.0, 0.65];
return Math.round(base * multipliers[tuning.hawkFreq - 1]);
}
function initGame() {
const settings = DIFFICULTIES[currentDiff];
const sp = SPECIES[currentSpecies];
canvas.style.borderColor = settings.theme.border;
snake = [
{ x: 10, y: 10 },
{ x: 9, y: 10 },
{ x: 8, y: 10 },
{ x: 7, y: 10 }
];
dx = 1;
dy = 0;
score = 0;
combo = 1;
tickCount = 0;
lastEatTime = 0;
venomBolts = [];
hawkAttack = null;
nextHawkTick = getTunedHawkInterval();
abilityActiveTicks = 0;
abilityCooldownTicks = 0;
scaleArmorCharges = sp.hasScaleArmor ? 1 : 0;
isPaused = false;
changingDirection = false;
pauseBtn.textContent = "❚❚";
scoreEl.textContent = score;
comboBadge.classList.add("hidden");
armorBadge.classList.toggle("hidden", scaleArmorCharges === 0);
overlay.classList.add("hidden");
syncLayoutVisibility();
refreshProgressionUI();
updateAbilityUI();
initWeather(settings.weather);
generateObstacles(settings.obstacleCount);
generatePortals(settings.usePortals);
spawnAllFoods(settings.poisonCount);
restartLoop(settings.speed);
startSynthMusic();
}
function isTileOccupied(x, y) {
return (
snake.some(s => s.x === x && s.y === y) ||
obstacles.some(o => o.x === x && o.y === y) ||
portals.some(p => p.x === x && p.y === y) ||
goodFoods.some(f => f.x === x && f.y === y) ||
poisonFoods.some(p => p.x === x && p.y === y)
);
}
function getFreeTile() {
let x, y;
do {
x = Math.floor(Math.random() * tileCount);
y = Math.floor(Math.random() * tileCount);
} while (isTileOccupied(x, y));
return { x, y };
}
function generateObstacles(count) {
obstacles = [];
for (let i = 0; i < count; i++) {
let tile;
do {
tile = getFreeTile();
} while (tile.y === 10 && tile.x >= 6 && tile.x <= 16);
obstacles.push(tile);
}
}
function generatePortals(enabled) {
portals = [];
if (!enabled) return;
portals.push(getFreeTile());
portals.push(getFreeTile());
}
function spawnAllFoods(poisonCount) {
goodFoods = [];
poisonFoods = [];
addGoodFood();
addGoodFood();
for (let i = 0; i < poisonCount; i++) {
poisonFoods.push(getFreeTile());
}
}
function addGoodFood() {
const tile = getFreeTile();
const type = Math.random() < 0.4 ? "mouse" : "apple";
goodFoods.push({ ...tile, type });
}
// --- Scurrying Mouse AI ---
function updateMovingPrey() {
const isMagnetActive = currentSpecies === "boa" && abilityActiveTicks > 0;
const isTitanFrozen = currentSpecies === "python" && abilityActiveTicks > 0;
if (isMagnetActive || isTitanFrozen) return;
const tickMod = tuning.mouseSpd === 1 ? 4 : tuning.mouseSpd === 2 ? 2 : 1;
if (tickCount % tickMod !== 0) return;
goodFoods.forEach(f => {
if (f.type !== "mouse") return;
const dist = Math.hypot(snake[0].x - f.x, snake[0].y - f.y);
if (dist <= 4.2) {
const dirs = [
{ x: 1, y: 0 },
{ x: -1, y: 0 },
{ x: 0, y: 1 },
{ x: 0, y: -1 }
];
let bestTile = null;
let maxDist = dist;
dirs.forEach(d => {
const nx = f.x + d.x;
const ny = f.y + d.y;
if (nx >= 0 && nx < tileCount && ny >= 0 && ny < tileCount && !isTileOccupied(nx, ny)) {
const newDist = Math.hypot(snake[0].x - nx, snake[0].y - ny);
if (newDist > maxDist) {
maxDist = newDist;
bestTile = { x: nx, y: ny };
}
}
});
if (bestTile) {
f.x = bestTile.x;
f.y = bestTile.y;
}
}
});
}
// --- Boss Predator (Swooping Hawk) ---
function updateHawkBoss() {
const isTitanFrozen = currentSpecies === "python" && abilityActiveTicks > 0;
if (isTitanFrozen) return false;
if (!hawkAttack && tickCount >= nextHawkTick) {
const targetX = Math.min(tileCount - 2, Math.max(1, snake[0].x + Math.floor(Math.random() * 5) - 2));
const targetY = Math.min(tileCount - 2, Math.max(1, snake[0].y + Math.floor(Math.random() * 5) - 2));
hawkAttack = {
x: targetX,
y: targetY,
radius: 1,
countdown: 24,
maxCountdown: 24,
strikeFlash: 0
};
playSound("hawk_warn");
}
if (hawkAttack) {
if (hawkAttack.countdown > 0) {
hawkAttack.countdown--;
if (hawkAttack.countdown === 0) {
playSound("hawk_strike");
hawkAttack.strikeFlash = 5;
const isEvading = currentSpecies === "mamba" && abilityActiveTicks > 0;
const hitSnake = snake.some(
part =>
Math.abs(part.x - hawkAttack.x) <= hawkAttack.radius &&
Math.abs(part.y - hawkAttack.y) <= hawkAttack.radius
);
if (hitSnake && !isEvading) {
if (consumeScaleArmor()) {
hawkAttack = null;
nextHawkTick = tickCount + getTunedHawkInterval();
return false;
}
draw();
gameOver("CAUGHT BY THE HAWK!");
return true;
} else {
score += 15;
updateScoreUI();
}
}
} else if (hawkAttack.strikeFlash > 0) {
hawkAttack.strikeFlash--;
if (hawkAttack.strikeFlash === 0) {
hawkAttack = null;
nextHawkTick = tickCount + getTunedHawkInterval();
}
}
}
return false;
}
function consumeScaleArmor() {
if (scaleArmorCharges > 0) {
scaleArmorCharges--;
armorBadge.classList.add("hidden");
playSound("armor");
dx = -dx;
dy = -dy;
return true;
}
return false;
}
// --- Core Game Loop ---
function update() {
if (isPaused) return;
changingDirection = false;
tickCount++;
const species = SPECIES[currentSpecies];
if (abilityActiveTicks > 0) {
abilityActiveTicks--;
if (abilityActiveTicks === 0 && currentSpecies === "mamba") {
restartLoop(DIFFICULTIES[currentDiff].speed);
}
} else if (abilityCooldownTicks > 0) {
abilityCooldownTicks--;
}
updateAbilityUI();
if (currentSpecies === "boa" && abilityActiveTicks > 0) {
goodFoods.forEach(f => {
const distX = snake[0].x - f.x;
const distY = snake[0].y - f.y;
if (Math.abs(distX) <= 5 && Math.abs(distY) <= 5) {
if (distX !== 0) f.x += Math.sign(distX);
else if (distY !== 0) f.y += Math.sign(distY);
}
});
}
updateMovingPrey();
for (let i = venomBolts.length - 1; i >= 0; i--) {
const b = venomBolts[i];
b.x += b.vx;
b.y += b.vy;
if (b.x < 0 || b.x >= tileCount || b.y < 0 || b.y >= tileCount) {
venomBolts.splice(i, 1);
continue;
}
const hitObs = obstacles.findIndex(o => o.x === b.x && o.y === b.y);
if (hitObs !== -1) {
obstacles.splice(hitObs, 1);
score += 25;
updateScoreUI();
playSound("smash");
venomBolts.splice(i, 1);
continue;
}
const hitPoison = poisonFoods.findIndex(p => p.x === b.x && p.y === b.y);
if (hitPoison !== -1) {
const pos = poisonFoods[hitPoison];
poisonFoods.splice(hitPoison, 1);
goodFoods.push({ x: pos.x, y: pos.y, type: "mouse" });
poisonFoods.push(getFreeTile());
playSound("eat");
venomBolts.splice(i, 1);
}
}
let head = { x: snake[0].x + dx, y: snake[0].y + dy };
if (portals.length === 2) {
if (head.x === portals[0].x && head.y === portals[0].y) {
head = { x: portals[1].x + dx, y: portals[1].y + dy };
playSound("portal");
} else if (head.x === portals[1].x && head.y === portals[1].y) {
head = { x: portals[0].x + dx, y: portals[0].y + dy };
playSound("portal");
}
}
if (
head.x < 0 ||
head.x >= tileCount ||
head.y < 0 ||
head.y >= tileCount ||
snake.some(part => part.x === head.x && part.y === head.y)
) {
if (consumeScaleArmor()) {
draw();
return;
}
gameOver("HUNT OVER");
return;
}
const obsIndex = obstacles.findIndex(o => o.x === head.x && o.y === head.y);
if (obsIndex !== -1) {
if (species.rockBreaker) {
obstacles.splice(obsIndex, 1);
score += 20;
updateScoreUI();
playSound("smash");
} else if (consumeScaleArmor()) {
obstacles.splice(obsIndex, 1);
} else {
gameOver("CRASHED INTO BOULDER!");
return;
}
}
snake.unshift(head);
const goodIdx = goodFoods.findIndex(f => f.x === head.x && f.y === head.y);
if (goodIdx !== -1) {
const eaten = goodFoods[goodIdx];
goodFoods.splice(goodIdx, 1);
const now = Date.now();
combo = now - lastEatTime < 3800 ? Math.min(combo + 1, 5) : 1;
lastEatTime = now;
const basePts = eaten.type === "mouse" ? 25 * species.mouseMultiplier : 10;
const dashBonus = currentSpecies === "mamba" && abilityActiveTicks > 0 ? 2 : 1;
score += Math.round(basePts * combo * species.foodMultiplier * dashBonus);
updateScoreUI();
playSound("eat");
addGoodFood();
} else if (poisonFoods.some(p => p.x === head.x && p.y === head.y)) {
const poisonIdx = poisonFoods.findIndex(p => p.x === head.x && p.y === head.y);
poisonFoods.splice(poisonIdx, 1);
poisonFoods.push(getFreeTile());
if (species.poisonImmune) {
score += 15;
updateScoreUI();
playSound("eat");
} else {
playSound("poison");
score = Math.max(0, score - 20);
combo = 1;
updateScoreUI();
snake.pop();
snake.pop();
snake.pop();
if (snake.length < 2) {
gameOver("POISONED!");
return;
}
}
} else {
snake.pop();
}
if (updateHawkBoss()) return;
draw();
}
function updateScoreUI() {
scoreEl.textContent = score;
if (combo > 1) {
comboBadge.textContent = `${combo}x`;
comboBadge.classList.remove("hidden");
} else {
comboBadge.classList.add("hidden");
}
if (score > (speciesHighScores[currentSpecies] || 0)) {
speciesHighScores[currentSpecies] = score;
localStorage.setItem("nyokaSpeciesScores", JSON.stringify(speciesHighScores));
highScoreEl.textContent = score;
}
}
// --- Rendering ---
function draw() {
const settings = DIFFICULTIES[currentDiff];
const theme = settings.theme;
ctx.fillStyle = theme.bg;
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.strokeStyle = theme.grid;
for (let i = 0; i < tileCount; i++) {
ctx.beginPath();
ctx.moveTo(i * gridSize, 0);
ctx.lineTo(i * gridSize, canvas.height);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(0, i * gridSize);
ctx.lineTo(canvas.width, i * gridSize);
ctx.stroke();
}
obstacles.forEach(obs => {
const cx = obs.x * gridSize + gridSize / 2;
const cy = obs.y * gridSize + gridSize / 2;
ctx.fillStyle = theme.rockMain;
ctx.beginPath();
ctx.arc(cx, cy, gridSize / 2 - 1, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = theme.rockShadow;
ctx.beginPath();
ctx.arc(cx - 2, cy + 2, gridSize / 3, 0, Math.PI * 2);
ctx.fill();
});
portals.forEach(p => {
const cx = p.x * gridSize + gridSize / 2;
const cy = p.y * gridSize + gridSize / 2;
ctx.strokeStyle = "#38bdf8";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.arc(cx, cy, gridSize / 2 - 2, 0, Math.PI * 2);
ctx.stroke();
ctx.lineWidth = 1;
});
venomBolts.forEach(b => {
const cx = b.x * gridSize + gridSize / 2;
const cy = b.y * gridSize + gridSize / 2;
ctx.fillStyle = "#a3e635";
ctx.beginPath();
ctx.arc(cx, cy, 5, 0, Math.PI * 2);
ctx.fill();
});
goodFoods.forEach(f => {
const cx = f.x * gridSize + gridSize / 2;
const cy = f.y * gridSize + gridSize / 2;
if (f.type === "apple") {
ctx.fillStyle = "#ef4444";
ctx.beginPath();
ctx.arc(cx, cy + 1, 7, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#22c55e";
ctx.fillRect(cx, cy - 8, 4, 3);
} else {
ctx.fillStyle = "#e2e8f0";
ctx.beginPath();
ctx.ellipse(cx, cy, 8, 5, 0, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#94a3b8";
ctx.beginPath();
ctx.arc(cx + 3, cy - 4, 2.5, 0, Math.PI * 2);
ctx.arc(cx + 3, cy + 4, 2.5, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#f472b6";
ctx.beginPath();
ctx.arc(cx + 8, cy, 2, 0, Math.PI * 2);
ctx.fill();
}
});
poisonFoods.forEach(p => {
const cx = p.x * gridSize + gridSize / 2;
const cy = p.y * gridSize + gridSize / 2;
ctx.fillStyle = "#a855f7";
ctx.beginPath();
ctx.arc(cx, cy, 7, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#4ade80";
ctx.beginPath();
ctx.arc(cx - 3, cy - 2, 2, 0, Math.PI * 2);
ctx.arc(cx + 3, cy + 2, 2, 0, Math.PI * 2);
ctx.fill();
});
drawRealisticSnake();
if (hawkAttack) {
const zoneSize = (hawkAttack.radius * 2 + 1) * gridSize;
const zx = (hawkAttack.x - hawkAttack.radius) * gridSize;
const zy = (hawkAttack.y - hawkAttack.radius) * gridSize;
const centerX = hawkAttack.x * gridSize + gridSize / 2;
const centerY = hawkAttack.y * gridSize + gridSize / 2;
if (hawkAttack.countdown > 0) {
const progress = 1 - hawkAttack.countdown / hawkAttack.maxCountdown;
ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + progress * 0.25})`;
ctx.fillRect(zx, zy, zoneSize, zoneSize);
ctx.strokeStyle = "#ef4444";
ctx.lineWidth = 2;
ctx.strokeRect(zx, zy, zoneSize, zoneSize);
ctx.lineWidth = 1;
const wingSpan = (1.6 - progress * 0.8) * zoneSize * 0.65;
ctx.fillStyle = `rgba(0, 0, 0, ${0.25 + progress * 0.45})`;
ctx.beginPath();
ctx.moveTo(centerX, centerY - wingSpan * 0.35);
ctx.quadraticCurveTo(centerX + wingSpan, centerY - wingSpan * 0.5, centerX + wingSpan, centerY + 6);
ctx.lineTo(centerX, centerY + wingSpan * 0.3);
ctx.lineTo(centerX - wingSpan, centerY + 6);
ctx.quadraticCurveTo(centerX - wingSpan, centerY - wingSpan * 0.5, centerX, centerY - wingSpan * 0.35);
ctx.fill();
} else if (hawkAttack.strikeFlash > 0) {
ctx.fillStyle = "rgba(254, 202, 202, 0.75)";
ctx.fillRect(zx, zy, zoneSize, zoneSize);
}
}
updateAndDrawWeather(settings.weather);
}
function drawRealisticSnake() {
const species = SPECIES[currentSpecies];
if (currentSpecies === "boa" && abilityActiveTicks > 0) {
const hx = snake[0].x * gridSize + gridSize / 2;
const hy = snake[0].y * gridSize + gridSize / 2;
ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(hx, hy, gridSize * 4.5, 0, Math.PI * 2);
ctx.stroke();
ctx.lineWidth = 1;
}
if (currentSpecies === "python" && abilityActiveTicks > 0) {
ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
ctx.fillRect(0, 0, canvas.width, canvas.height);
}
for (let i = snake.length - 1; i >= 1; i--) {
const part = snake[i];
const cx = part.x * gridSize + gridSize / 2;
const cy = part.y * gridSize + gridSize / 2;
const progress = i / snake.length;
const baseThick = currentSpecies === "python" ? 1.15 : 1.0;
const radius = Math.max(3.5, (gridSize / 2 - 1) * baseThick * (1 - progress * 0.65));
if (currentSpecies === "mamba" && abilityActiveTicks > 0) {
ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#0284c7";
} else {
ctx.fillStyle = i % 2 === 0 ? species.primaryColor : species.secondaryColor;
}
ctx.beginPath();
ctx.arc(cx, cy, radius, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = species.patternColor;
ctx.beginPath();
ctx.arc(cx, cy, radius * 0.35, 0, Math.PI * 2);
ctx.fill();
}
const head = snake[0];
const hx = head.x * gridSize + gridSize / 2;
const hy = head.y * gridSize + gridSize / 2;
ctx.save();
ctx.translate(hx, hy);
ctx.rotate(Math.atan2(dy, dx));
if (tickCount % 6 < 3) {
ctx.strokeStyle = "#f43f5e";
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.moveTo(8, 0);
ctx.lineTo(15, 0);
ctx.lineTo(18, -3);
ctx.moveTo(15, 0);
ctx.lineTo(18, 3);
ctx.stroke();
}
ctx.fillStyle = species.primaryColor;
ctx.beginPath();
ctx.ellipse(1, 0, 10, 7.5, 0, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = species.eyeColor;
ctx.beginPath();
ctx.arc(4, -4, 2.3, 0, Math.PI * 2);
ctx.arc(4, 4, 2.3, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#000";
ctx.fillRect(3.5, -4.5, 1.2, 2);
ctx.fillRect(3.5, 3.5, 1.2, 2);
ctx.restore();
}
function gameOver(reasonText = "HUNT OVER") {
clearInterval(gameLoop);
stopSynthMusic();
playSound("gameover");
careerPoints += score;
localStorage.setItem("nyokaCareerPoints", careerPoints);
refreshProgressionUI();
abilityBtn.disabled = true;
abilityBtn.classList.remove("active-now");
statusText.textContent = reasonText;
statusText.style.color = "#f87171";
startBtn.textContent = "Hunt Again";
overlay.classList.remove("hidden");
syncLayoutVisibility();
}
// --- Input Handling ---
function setDirection(newDir) {
if (changingDirection || isPaused) return;
const goingUp = dy === -1;
const goingDown = dy === 1;
const goingRight = dx === 1;
const goingLeft = dx === -1;
if (newDir === "left" && !goingRight) { dx = -1; dy = 0; changingDirection = true; }
else if (newDir === "up" && !goingDown) { dx = 0; dy = -1; changingDirection = true; }
else if (newDir === "right" && !goingLeft) { dx = 1; dy = 0; changingDirection = true; }
else if (newDir === "down" && !goingUp) { dx = 0; dy = 1; changingDirection = true; }
}
document.addEventListener("keydown", e => {
if (e.code === "Space" && overlay.classList.contains("hidden") && settingsModal.classList.contains("hidden")) {
isPaused = !isPaused;
pauseBtn.textContent = isPaused ? "▶" : "❚❚";
return;
}
const key = e.key.toLowerCase();
if (key === "e" || e.key === "Shift") {
triggerAbility();
return;
}
if (key === "arrowleft" || key === "a") setDirection("left");
else if (key === "arrowup" || key === "w") setDirection("up");
else if (key === "arrowright" || key === "d") setDirection("right");
else if (key === "arrowdown" || key === "s") setDirection("down");
});
dpadButtons.forEach(btn => {
btn.addEventListener("pointerdown", e => {
e.preventDefault();
setDirection(btn.dataset.dir);
});
});
let touchStartX = 0;
let touchStartY = 0;
canvas.addEventListener("touchstart", e => {
touchStartX = e.changedTouches[0].screenX;
touchStartY = e.changedTouches[0].screenY;
}, { passive: true });
canvas.addEventListener("touchend", e => {
const diffX = e.changedTouches[0].screenX - touchStartX;
const diffY = e.changedTouches[0].screenY - touchStartY;
if (Math.abs(diffX) < 20 && Math.abs(diffY) < 20) return;
if (Math.abs(diffX) > Math.abs(diffY)) {
setDirection(diffX > 0 ? "right" : "left");
} else {
setDirection(diffY > 0 ? "down" : "up");
}
}, { passive: true });
startBtn.addEventListener("click", initGame);
