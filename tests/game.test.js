import test from "node:test";
import assert from "node:assert/strict";
import { Board } from "../js/board.js";
import { Game } from "../js/game.js";
import { createBag, createPiece, getRotations, TYPES } from "../js/pieces.js";
import { readHighScore, saveHighScore } from "../js/storage.js";

function startGame() {
  const game = new Game({ random: () => 0 });
  game.start();
  return game;
}

test("all seven tetrominoes have four occupied cells and four orientations", () => {
  for (const type of TYPES) {
    const rotations = getRotations(type);
    assert.equal(rotations.length, 4);
    for (const matrix of rotations) {
      assert.equal(matrix.flat().filter(Boolean).length, 4, `${type} rotation preserves four blocks`);
    }
  }
});

test("seven-bag contains every type exactly once", () => {
  const bag = createBag(() => 0.5);
  assert.equal(bag.length, 7);
  assert.deepEqual([...bag].sort(), [...TYPES].sort());
});

test("collision catches walls and locked cells; landing calculation stops above a stack", () => {
  const board = new Board();
  const piece = createPiece("O");
  assert.equal(board.collides(piece, -1, 0), true);
  assert.equal(board.collides(piece, 9, 0), true);
  board.grid[19][4] = "T";
  assert.equal(board.landingY(piece), 17);
});

test("rotation uses SRS wall kicks and rejects rotations blocked by the stack", () => {
  const game = startGame();
  game.current = { ...createPiece("T"), matrix: getRotations("T")[1], orientation: 1, x: -1 };
  assert.equal(game.rotate(-1), true);
  assert.ok(game.current.x >= 0);

  for (let y = 0; y < 6; y += 1) game.board.grid[y].fill("J");
  game.current = { ...createPiece("T"), x: 3, y: 0 };
  assert.equal(game.rotate(1), false);
});

test("a four-line clear awards classic Tetris score and clears the rows", () => {
  const game = startGame();
  for (let y = 16; y < 20; y += 1) {
    for (let x = 0; x < 10; x += 1) if (x !== 4) game.board.grid[y][x] = "J";
  }
  game.current = { ...createPiece("I"), matrix: getRotations("I")[1], orientation: 1, x: 2, y: 16 };
  game.hardDrop();
  assert.equal(game.score, 800);
  assert.equal(game.lines, 4);
  assert.equal(game.board.grid.slice(0, 4).flat().filter(Boolean).length, 0);
});

test("level increases every ten lines and line-clear points use the level before advancing", () => {
  const game = startGame();
  for (let line = 0; line < 10; line += 1) {
    game.board.grid[19] = Array(10).fill("J");
    game.board.grid[19].fill(null, 3, 7);
    game.current = { ...createPiece("I"), x: 3, y: 17 };
    game.hardDrop();
  }
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.score, 1020);
});

test("hold can be used once per piece and restart resets the session", () => {
  const game = startGame();
  const firstType = game.current.type;
  assert.equal(game.hold(), true);
  assert.equal(game.held, firstType);
  assert.equal(game.hold(), false);
  game.hardDrop();
  assert.equal(game.holdUsed, false);
  assert.equal(game.hold(), true);
  game.score = 128;
  game.restart();
  assert.equal(game.state, "running");
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.held, null);
});

test("pause freezes gravity; resume and restart restore play", () => {
  const game = startGame();
  const originalY = game.current.y;
  game.togglePause();
  game.tick(1);
  assert.equal(game.current.y, originalY);
  game.togglePause();
  for (let tick = 0; tick < 9; tick += 1) game.tick(0.1);
  assert.equal(game.current.y, originalY + 1);
  game.restart();
  assert.equal(game.state, "running");
  assert.equal(game.current.y, 0);
});

test("high score storage safely reads and writes local storage", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  assert.equal(readHighScore(storage), 0);
  saveHighScore(1234, storage);
  assert.equal(readHighScore(storage), 1234);
});
