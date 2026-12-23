import { BOARD_HEIGHT, BOARD_WIDTH } from "./board.js";
import { AudioEffects } from "./audio.js";
import { Controls } from "./controls.js";
import { Game } from "./game.js";
import { COLORS, createPiece } from "./pieces.js";
import { readHighScore, saveHighScore } from "./storage.js";

const gameCanvas = document.querySelector("#game-canvas");
const gameContext = gameCanvas.getContext("2d");
const holdCanvas = document.querySelector("#hold-canvas");
const nextCanvas = document.querySelector("#next-canvas");
const elements = {
  score: document.querySelector("#score-value"),
  best: document.querySelector("#best-value"),
  level: document.querySelector("#level-value"),
  lines: document.querySelector("#lines-value"),
  status: document.querySelector("#status-label"),
  statusDot: document.querySelector("#status-dot"),
  overlay: document.querySelector("#game-overlay"),
  overlayKicker: document.querySelector("#overlay-kicker"),
  overlayTitle: document.querySelector("#overlay-title"),
  overlayCopy: document.querySelector("#overlay-copy"),
  overlayAction: document.querySelector("#overlay-action"),
  overlayActionLabel: document.querySelector("#overlay-action-label"),
  overlayHint: document.querySelector("#overlay-hint"),
  pauseButton: document.querySelector("#pause-button"),
  soundButton: document.querySelector("#sound-button"),
  helpButton: document.querySelector("#help-button"),
  helpDialog: document.querySelector("#help-dialog"),
  restartButton: document.querySelector("#restart-button"),
};

const audio = new AudioEffects();
let highScore = readHighScore();
let previousFrame = 0;
let animationFrame = 0;

function updateStats() {
  elements.score.textContent = String(game.score).padStart(6, "0");
  elements.best.textContent = String(highScore).padStart(6, "0");
  elements.level.textContent = String(game.level).padStart(2, "0");
  elements.lines.textContent = String(game.lines).padStart(2, "0");
}

function setOverlay(kind) {
  const copy = {
    ready: {
      kicker: "SHKHTETRIS / 001",
      title: "One clear<br>at a time.",
      description: "A little focus goes a long way. Stack clean, keep your cool.",
      action: "Start game",
      hint: "Press Enter or Space to begin",
    },
    paused: {
      kicker: "TAKE YOUR TIME",
      title: "Paused<br>for a moment.",
      description: "Your stack will be right here when you’re ready.",
      action: "Keep playing",
      hint: "Press P or Escape to resume",
    },
    gameover: {
      kicker: "SESSION COMPLETE",
      title: "That’s a<br>good run.",
      description: `You scored ${String(game.score).padStart(6, "0")} points. Take a breath and go again.`,
      action: "Play again",
      hint: "Press R to start a new game",
    },
  }[kind];
  elements.overlayKicker.textContent = copy.kicker;
  elements.overlayTitle.innerHTML = copy.title;
  elements.overlayCopy.textContent = copy.description;
  elements.overlayActionLabel.textContent = copy.action;
  elements.overlayHint.textContent = copy.hint;
  elements.overlay.classList.remove("is-hidden");
}

function updateStatus() {
  const labels = { ready: "READY", running: "IN PLAY", paused: "PAUSED", gameover: "FINISHED" };
  elements.status.textContent = labels[game.state];
  elements.statusDot.classList.toggle("is-paused", game.state === "paused");
  elements.pauseButton.classList.toggle("is-paused", game.state === "paused");
  elements.pauseButton.setAttribute("aria-label", game.state === "paused" ? "Resume game" : "Pause game");
  elements.pauseButton.title = game.state === "paused" ? "Resume (P)" : "Pause (P)";
  if (game.state === "ready") setOverlay("ready");
  else if (game.state === "paused") setOverlay("paused");
  else if (game.state === "gameover") setOverlay("gameover");
  else elements.overlay.classList.add("is-hidden");
}

function onGameEvent(event) {
  if (["move", "rotate", "land", "softdrop", "harddrop", "lineclear", "tetris", "gameover", "levelup"].includes(event.type)) {
    audio.play(event.type);
  }
  if (event.type === "score" || event.type === "reset" || event.type === "lineclear") {
    if (game.score > highScore) {
      highScore = game.score;
      saveHighScore(highScore);
    }
    updateStats();
  }
  if (["reset", "start", "pause", "resume", "restart", "gameover"].includes(event.type)) updateStatus();
}

const game = new Game();
game.onEvent = onGameEvent;
const controls = new Controls(game, { onStart: () => game.start() });
updateStats();
updateStatus();

function drawBlock(context, x, y, size, type, alpha = 1) {
  const inset = Math.max(1, size * 0.075);
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = COLORS[type] ?? COLORS.I;
  context.shadowColor = COLORS[type] ?? COLORS.I;
  context.shadowBlur = size * 0.24;
  context.fillRect(x * size + inset, y * size + inset, size - inset * 2, size - inset * 2);
  context.shadowBlur = 0;
  context.fillStyle = "rgb(255 255 255 / 17%)";
  context.fillRect(x * size + inset * 1.7, y * size + inset * 1.7, size - inset * 3.4, Math.max(1, size * 0.07));
  context.strokeStyle = "rgb(255 255 255 / 22%)";
  context.lineWidth = Math.max(0.6, size * 0.025);
  context.strokeRect(x * size + inset + .3, y * size + inset + .3, size - inset * 2 - .6, size - inset * 2 - .6);
  context.restore();
}

function drawPiece(context, piece, size, ghost = false) {
  if (!piece) return;
  for (let row = 0; row < piece.matrix.length; row += 1) {
    for (let column = 0; column < piece.matrix[row].length; column += 1) {
      if (!piece.matrix[row][column]) continue;
      const x = piece.x + column;
      const y = piece.y + row;
      if (y < 0) continue;
      if (ghost) {
        context.save();
        context.strokeStyle = "rgb(0 255 30 / 49%)";
        context.lineWidth = Math.max(1, size * .065);
        context.strokeRect(x * size + size * .18, y * size + size * .18, size * .64, size * .64);
        context.restore();
      } else drawBlock(context, x, y, size, piece.type);
    }
  }
}

function drawBoard() {
  const width = gameCanvas.width;
  const height = gameCanvas.height;
  const size = width / BOARD_WIDTH;
  gameContext.clearRect(0, 0, width, height);
  gameContext.fillStyle = "#111411";
  gameContext.fillRect(0, 0, width, height);
  gameContext.strokeStyle = "rgb(132 160 133 / 9%)";
  gameContext.lineWidth = Math.max(1, size * .012);
  for (let x = 0; x <= BOARD_WIDTH; x += 1) {
    gameContext.beginPath();
    gameContext.moveTo(x * size, 0);
    gameContext.lineTo(x * size, height);
    gameContext.stroke();
  }
  for (let y = 0; y <= BOARD_HEIGHT; y += 1) {
    gameContext.beginPath();
    gameContext.moveTo(0, y * size);
    gameContext.lineTo(width, y * size);
    gameContext.stroke();
  }
  for (let row = 0; row < BOARD_HEIGHT; row += 1) {
    for (let column = 0; column < BOARD_WIDTH; column += 1) {
      const type = game.board.grid[row][column];
      if (type) drawBlock(gameContext, column, row, size, type, .79);
    }
  }
  if (game.current && game.state !== "ready" && game.state !== "gameover") {
    drawPiece(gameContext, game.getGhost(), size, true);
    drawPiece(gameContext, game.current, size);
  }
  if (game.clearFlashUntil > performance.now()) {
    gameContext.save();
    const opacity = 0.3 * ((game.clearFlashUntil - performance.now()) / 180);
    gameContext.fillStyle = `rgb(0 255 30 / ${opacity})`;
    for (const row of game.clearFlashRows) gameContext.fillRect(0, row * size, width, size);
    gameContext.restore();
  }
}

function drawPreview(canvas, type) {
  const context = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const bounds = canvas.getBoundingClientRect();
  const width = Math.max(1, bounds.width);
  const height = Math.max(1, bounds.height);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  if (!type) return;
  const matrix = createPiece(type).matrix;
  const occupied = [];
  matrix.forEach((row, y) => row.forEach((cell, x) => { if (cell) occupied.push([x, y]); }));
  const minX = Math.min(...occupied.map(([x]) => x));
  const maxX = Math.max(...occupied.map(([x]) => x));
  const minY = Math.min(...occupied.map(([, y]) => y));
  const maxY = Math.max(...occupied.map(([, y]) => y));
  const cellSize = Math.min(20, width / (maxX - minX + 1 + .6), height / (maxY - minY + 1 + .6));
  const offsetX = (width - (maxX - minX + 1) * cellSize) / 2;
  const offsetY = (height - (maxY - minY + 1) * cellSize) / 2;
  for (const [x, y] of occupied) {
    drawBlock(context, (offsetX + (x - minX) * cellSize) / cellSize, (offsetY + (y - minY) * cellSize) / cellSize, cellSize, type);
  }
}

function renderFrame(timestamp) {
  const delta = previousFrame === 0 ? 0 : (timestamp - previousFrame) / 1000;
  previousFrame = timestamp;
  controls.update(Math.min(delta, .1));
  game.tick(delta);
  drawBoard();
  drawPreview(holdCanvas, game.held);
  drawPreview(nextCanvas, game.getNext());
  animationFrame = requestAnimationFrame(renderFrame);
}

function resizeCanvas() {
  const bounds = gameCanvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(bounds.width * ratio));
  const height = Math.max(1, Math.round(bounds.height * ratio));
  if (gameCanvas.width !== width || gameCanvas.height !== height) {
    gameCanvas.width = width;
    gameCanvas.height = height;
  }
}

function resizeAll() {
  resizeCanvas();
}

const resizeObserver = new ResizeObserver(resizeAll);
resizeObserver.observe(gameCanvas);
window.addEventListener("resize", resizeAll);

elements.overlayAction.addEventListener("click", () => {
  if (game.state === "paused") game.togglePause();
  else if (game.state === "ready") game.start();
  else game.restart();
});
elements.pauseButton.addEventListener("click", () => {
  if (game.state === "ready") game.start();
  else game.togglePause();
});
elements.restartButton.addEventListener("click", () => game.restart());
elements.soundButton.addEventListener("click", () => {
  audio.setEnabled(!audio.enabled);
  elements.soundButton.setAttribute("aria-pressed", String(audio.enabled));
  const label = audio.enabled ? "Turn sound off" : "Turn sound on";
  elements.soundButton.setAttribute("aria-label", label);
  elements.soundButton.title = audio.enabled ? "Sound on" : "Sound off";
});
elements.helpButton.addEventListener("click", () => elements.helpDialog.showModal());
elements.helpDialog.addEventListener("click", (event) => {
  if (event.target === elements.helpDialog) elements.helpDialog.close();
});

document.querySelectorAll(".mobile-controls [data-control]").forEach((button) => {
  const action = button.dataset.control;
  let intervalId = 0;
  const press = () => controls.press(action);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press();
    if (["left", "right", "down"].includes(action)) {
      intervalId = window.setInterval(press, 55);
    }
  });
  const release = () => {
    window.clearInterval(intervalId);
    intervalId = 0;
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

resizeAll();
if (animationFrame) cancelAnimationFrame(animationFrame);
animationFrame = requestAnimationFrame(renderFrame);
