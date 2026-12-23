const CONTROL_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space", "KeyZ", "KeyC", "KeyP", "Escape", "KeyR", "Enter"]);
const DAS_DELAY = 155;
const ARR_INTERVAL = 42;

export class Controls {
  constructor(game, { onStart = () => {} } = {}) {
    this.game = game;
    this.onStart = onStart;
    this.heldDirections = new Map();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", () => this.heldDirections.clear());
  }

  handleKeyDown(event) {
    if (!CONTROL_KEYS.has(event.code)) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    if (document.querySelector("dialog[open]")) return;
    event.preventDefault();
    if (event.repeat && event.code !== "ArrowLeft" && event.code !== "ArrowRight" && event.code !== "ArrowDown") return;

    switch (event.code) {
      case "ArrowLeft":
        if (!this.heldDirections.has(event.code)) this.game.move(-1);
        this.heldDirections.set(event.code, { elapsed: 0, repeatElapsed: 0 });
        break;
      case "ArrowRight":
        if (!this.heldDirections.has(event.code)) this.game.move(1);
        this.heldDirections.set(event.code, { elapsed: 0, repeatElapsed: 0 });
        break;
      case "ArrowDown":
        if (!event.repeat) this.game.softDrop();
        this.heldDirections.set(event.code, { elapsed: 0, repeatElapsed: 0 });
        break;
      case "ArrowUp": this.game.rotate(1); break;
      case "KeyZ": this.game.rotate(-1); break;
      case "Space":
        if (this.game.state === "ready") this.onStart();
        else this.game.hardDrop();
        break;
      case "KeyC": this.game.hold(); break;
      case "KeyP":
      case "Escape": this.game.togglePause(); break;
      case "KeyR": this.game.restart(); break;
      case "Enter":
        if (this.game.state === "ready" || this.game.state === "gameover") this.onStart();
        else if (this.game.state === "paused") this.game.togglePause();
        break;
      default: break;
    }
  }

  handleKeyUp(event) {
    this.heldDirections.delete(event.code);
  }

  update(deltaSeconds) {
    for (const [key, state] of this.heldDirections) {
      state.elapsed += deltaSeconds * 1000;
      if (state.elapsed < DAS_DELAY) continue;
      state.repeatElapsed += deltaSeconds * 1000;
      while (state.repeatElapsed >= ARR_INTERVAL) {
        state.repeatElapsed -= ARR_INTERVAL;
        if (key === "ArrowLeft") this.game.move(-1);
        else if (key === "ArrowRight") this.game.move(1);
        else if (key === "ArrowDown") this.game.softDrop();
      }
    }
  }

  press(action) {
    if (action === "left") this.game.move(-1);
    else if (action === "right") this.game.move(1);
    else if (action === "rotate") this.game.rotate(1);
    else if (action === "down") this.game.softDrop();
    else if (action === "drop") this.game.hardDrop();
    else if (action === "hold") this.game.hold();
  }
}
