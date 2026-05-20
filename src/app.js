import {
  adjustCritterCount,
  createGameState,
  findHitCritter,
  getCritterCounts,
  nextCritter,
  resizeGame,
  setSpeed,
  stepCritter
} from "./game.js";

const canvas = document.querySelector("#play-canvas");
const ctx = canvas.getContext("2d");
const hud = document.querySelector("#hud");
const score = document.querySelector("#score");
const speed = document.querySelector("#speed");
const unlock = document.querySelector("#unlock");
const lock = document.querySelector("#lock");
const fullscreen = document.querySelector("#fullscreen");
const soundToggle = document.querySelector("#sound-toggle");
const countButtons = [...document.querySelectorAll("[data-count-action]")];
const countValues = [...document.querySelectorAll("[data-count-value]")];

const state = createGameState({
  width: window.innerWidth,
  height: window.innerHeight,
  seed: Date.now()
});

let lastFrame = performance.now();
let audioContext = null;
let soundEnabled = true;

resizeCanvas();
syncCounts();
requestAnimationFrame(loop);

window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", () => setTimeout(resizeCanvas, 120));

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  const point = canvasPoint(event);
  const critter = findHitCritter(state, point.x, point.y);

  if (critter) {
    chirp();
    nextCritter(state, critter);
    score.textContent = String(state.score);
  }
});

speed.addEventListener("input", () => {
  setSpeed(state, speed.value);
});

for (const button of countButtons) {
  button.addEventListener("click", () => {
    const type = button.dataset.critter;
    const delta = button.dataset.countAction === "up" ? 1 : -1;
    adjustCritterCount(state, type, delta);
    syncCounts();
  });
}

lock.addEventListener("click", () => {
  document.body.classList.add("controls-hidden");
  lock.setAttribute("aria-pressed", "true");
});

unlock.addEventListener("click", () => {
  document.body.classList.remove("controls-hidden");
  lock.setAttribute("aria-pressed", "false");
});

fullscreen.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen?.();
  } else {
    await document.exitFullscreen?.();
  }
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.textContent = soundEnabled ? "Sound" : "Mute";
});

function loop(now) {
  const delta = (now - lastFrame) / 1000;
  lastFrame = now;

  stepCritter(state, delta);
  draw();
  requestAnimationFrame(loop);
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  resizeGame(state, width, height);
}

function draw() {
  const width = state.width;
  const height = state.height;
  const firstCritter = state.critters[0];

  canvas.dataset.targetX = String(Math.round(firstCritter.x));
  canvas.dataset.targetY = String(Math.round(firstCritter.y));
  canvas.dataset.targetCount = String(state.critters.length);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#071014");
  gradient.addColorStop(0.52, "#102527");
  gradient.addColorStop(1, "#182210");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  drawFloor(width, height);
  drawRipples();
  for (const critter of state.critters) {
    drawCritter(critter);
  }
}

function drawFloor(width, height) {
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "#d9f8df";
  ctx.lineWidth = 1;

  const spacing = 70;
  const offset = ((state.critters[0]?.age || 0) * 18) % spacing;
  for (let x = -spacing + offset; x < width + spacing; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - height * 0.45, height);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRipples() {
  for (const ripple of state.ripples) {
    const progress = ripple.age / ripple.life;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = ripple.color;
    ctx.lineWidth = 5 * (1 - progress) + 1;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, 24 + progress * 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCritter(critter) {
  const angle = Math.atan2(critter.vy, critter.vx);
  const bob = Math.sin(critter.age * 10) * 3;

  ctx.save();
  ctx.translate(critter.x, critter.y + bob);
  ctx.rotate(angle);

  if (critter.type === "bug") drawBug(critter);
  if (critter.type === "fish") drawFish(critter);
  if (critter.type === "snack") drawSnack(critter);
  if (critter.type === "rat") drawRat(critter);

  ctx.restore();
}

function drawBug(critter) {
  glow(critter.accent, 24);
  ctx.fillStyle = "#63c7ff";
  ellipse(0, 0, 1, 0.72, critter.radius);
  ctx.fillStyle = "#12325a";
  ellipse(11, 0, 0.55, 0.5, critter.radius);
  ctx.strokeStyle = "#bdefff";
  ctx.lineWidth = 4;
  for (const y of [-18, -7, 7, 18]) {
    ctx.beginPath();
    ctx.moveTo(-8, y * 0.5);
    ctx.lineTo(-28, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#071014";
  dot(17, -7, 3);
  dot(17, 7, 3);
}

function drawFish(critter) {
  glow(critter.accent, 28);
  ctx.fillStyle = "#4bd6ff";
  ellipse(0, 0, 1.12, 0.58, critter.radius);
  ctx.fillStyle = "#ff7a7a";
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-58, -24);
  ctx.lineTo(-52, 0);
  ctx.lineTo(-58, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#dfffff";
  dot(23, -7, 7);
  ctx.fillStyle = "#071014";
  dot(25, -7, 3);
}

function drawSnack(critter) {
  glow(critter.accent, 24);
  ctx.fillStyle = "#ffcf69";
  roundedRect(-33, -26, 66, 52, 16);
  ctx.fillStyle = "#8a4a24";
  dot(-14, -8, 5);
  dot(10, -3, 4);
  dot(0, 13, 5);
  ctx.strokeStyle = "#fff0a8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, -25);
  ctx.quadraticCurveTo(2, -36, 20, -24);
  ctx.stroke();
}

function drawRat(critter) {
  glow(critter.accent, 22);
  ctx.fillStyle = "#c8b8a5";
  ellipse(0, 0, 1.1, 0.55, critter.radius);
  ctx.fillStyle = "#e7d5c5";
  dot(24, -19, 9);
  dot(24, 19, 9);
  ctx.strokeStyle = "#d8afa2";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-36, 2);
  ctx.bezierCurveTo(-63, 12, -70, -18, -92, -5);
  ctx.stroke();
  ctx.fillStyle = "#071014";
  dot(30, -6, 3);
  ctx.fillStyle = "#ff9aa6";
  dot(39, 1, 4);
}

function ellipse(x, y, scaleX, scaleY, radius) {
  ctx.beginPath();
  ctx.ellipse(x, y, radius * scaleX, radius * scaleY, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function dot(x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function glow(color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

function syncCounts() {
  const counts = getCritterCounts(state);
  for (const value of countValues) {
    value.textContent = String(counts[value.dataset.countValue]);
  }
}

function chirp() {
  if (!soundEnabled) return;
  audioContext ||= new AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(620, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(980, audioContext.currentTime + 0.06);
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.1);

  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.11);
}
