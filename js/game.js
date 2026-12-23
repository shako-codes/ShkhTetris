import { Board } from "./board.js";
import { createBag, createPiece, getRotations, rotateMatrix, TYPES } from "./pieces.js";

const LINE_SCORES = [0, 100, 300, 500, 800];

const JLSTZ_KICKS = {
  "0>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "1>0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "1>2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "2>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "2>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "3>2": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "3>0": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "0>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export class Game {
  constructor({ random = Math.random, onEvent = () => {} } = {}) {
    this.random = random;
    this.onEvent = onEvent;
    this.board = new Board();
    this.state = "ready";
    this.reset();
  }

  reset() {
    this.board.reset();
    this.bag = [];
    this.queue = [];
    this.current = null;
    this.held = null;
    this.holdUsed = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.dropAccumulator = 0;
    this.clearFlashRows = [];
    this.clearFlashUntil = 0;
    this.state = "ready";
    this.fillQueue();
    this.emit("reset");
  }

  emit(type, detail = {}) {
    this.onEvent({ type, game: this, ...detail });
  }

  drawType() {
    if (this.bag.length === 0) this.bag = createBag(this.random);
    return this.bag.pop();
  }

  fillQueue() {
    while (this.queue.length < 5) this.queue.push(this.drawType());
  }

  start() {
    if (this.state === "running") return;
    if (this.state === "ready" || this.state === "gameover") this.reset();
    this.state = "running";
    this.spawnNext();
    this.emit("start");
  }

  restart() {
    this.reset();
    this.start();
    this.emit("restart");
  }

  togglePause() {
    if (this.state === "running") {
      this.state = "paused";
      this.emit("pause");
      return true;
    }
    if (this.state === "paused") {
      this.state = "running";
      this.emit("resume");
      return true;
    }
    return false;
  }

  spawnNext() {
    this.fillQueue();
    const type = this.queue.shift();
    this.queue.push(this.drawType());
    this.fillQueue();
    this.current = createPiece(type);
    this.dropAccumulator = 0;
    if (this.board.collides(this.current)) {
      this.current = null;
      this.state = "gameover";
      this.emit("gameover");
      return false;
    }
    this.emit("spawn", { type });
    return true;
  }

  tick(deltaSeconds) {
    if (this.state !== "running" || !this.current) return;
    this.dropAccumulator += Math.min(deltaSeconds, 0.1);
    const interval = Math.max(0.075, 0.8 * (0.8 ** (this.level - 1)));
    while (this.dropAccumulator >= interval && this.state === "running") {
      this.dropAccumulator -= interval;
      if (this.board.collides(this.current, this.current.x, this.current.y + 1)) this.lockCurrent();
      else this.current.y += 1;
    }
  }

  move(dx) {
    if (this.state !== "running" || !this.current) return false;
    if (this.board.collides(this.current, this.current.x + dx, this.current.y)) return false;
    this.current.x += dx;
    this.emit("move");
    return true;
  }

  softDrop() {
    if (this.state !== "running" || !this.current) return false;
    if (this.board.collides(this.current, this.current.x, this.current.y + 1)) {
      this.lockCurrent();
      return false;
    }
    this.current.y += 1;
    this.score += 1;
    this.dropAccumulator = 0;
    this.emit("softdrop");
    this.emit("score");
    return true;
  }

  hardDrop() {
    if (this.state !== "running" || !this.current) return 0;
    const landingY = this.board.landingY(this.current);
    const distance = landingY - this.current.y;
    this.current.y = landingY;
    this.score += distance * 2;
    this.emit("harddrop", { distance });
    this.lockCurrent();
    return distance;
  }

  rotate(direction = 1) {
    if (this.state !== "running" || !this.current || this.current.type === "O") return false;
    const from = this.current.orientation;
    const to = (from + (direction > 0 ? 1 : 3)) % 4;
    const matrix = rotateMatrix(this.current.matrix, direction);
    const kicks = (this.current.type === "I" ? I_KICKS : JLSTZ_KICKS)[`${from}>${to}`];
    for (const [dx, dy] of kicks) {
      if (!this.board.collides(this.current, this.current.x + dx, this.current.y + dy, matrix)) {
        this.current.x += dx;
        this.current.y += dy;
        this.current.matrix = matrix;
        this.current.orientation = to;
        this.emit("rotate", { direction });
        return true;
      }
    }
    return false;
  }

  hold() {
    if (this.state !== "running" || !this.current || this.holdUsed) return false;
    const outgoingType = this.current.type;
    if (this.held) {
      const incomingType = this.held;
      this.held = outgoingType;
      this.current = createPiece(incomingType);
      if (this.board.collides(this.current)) {
        this.current = null;
        this.state = "gameover";
        this.emit("gameover");
        return false;
      }
    } else {
      this.held = outgoingType;
      this.spawnNext();
    }
    this.holdUsed = true;
    this.emit("hold");
    return true;
  }

  lockCurrent() {
    if (!this.current) return;
    const locked = this.board.lock(this.current);
    if (!locked) {
      this.current = null;
      this.state = "gameover";
      this.emit("gameover");
      return;
    }
    this.emit("land");
    const clearedRows = this.board.clearLines();
    if (clearedRows.length > 0) {
      const previousLevel = this.level;
      this.lines += clearedRows.length;
      this.score += (LINE_SCORES[clearedRows.length] || 0) * previousLevel;
      this.level = Math.floor(this.lines / 10) + 1;
      this.clearFlashRows = clearedRows;
      this.clearFlashUntil = performance.now() + 180;
      this.emit("lineclear", { count: clearedRows.length, rows: clearedRows });
      if (clearedRows.length === 4) this.emit("tetris");
      if (this.level !== previousLevel) this.emit("levelup");
    }
    this.emit("score");
    this.current = null;
    this.holdUsed = false;
    this.spawnNext();
  }

  getGhost() {
    if (!this.current) return null;
    return { ...this.current, y: this.board.landingY(this.current) };
  }

  getNext() {
    return this.queue[0] ?? null;
  }

  getNextQueue() {
    return this.queue.slice();
  }
}

export { TYPES };
