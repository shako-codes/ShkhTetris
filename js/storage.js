const HIGH_SCORE_KEY = "shkhtetris.highScore";

export function readHighScore(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const value = Number.parseInt(target?.getItem(HIGH_SCORE_KEY) ?? "0", 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch (error) {
    console.warn("ShkhTetris could not read the saved high score.", error);
    return 0;
  }
}

export function saveHighScore(score, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    target?.setItem(HIGH_SCORE_KEY, String(Math.max(0, Math.floor(score))));
  } catch (error) {
    console.warn("ShkhTetris could not save the high score.", error);
  }
}
