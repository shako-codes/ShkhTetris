export const TYPES = Object.freeze(["I", "O", "T", "S", "Z", "J", "L"]);

export const COLORS = Object.freeze({
  I: "#00FFCB",
  O: "#46FF00",
  T: "#00ff1e",
  S: "#fa5b0f",
  Z: "#ec1839",
  J: "#1854b4",
  L: "#f021b2",
});

const BASE_SHAPES = Object.freeze({
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
});

export function rotateMatrix(matrix, direction = 1) {
  const size = matrix.length;
  const rotated = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (direction > 0) rotated[y][x] = matrix[size - 1 - x][y];
      else rotated[y][x] = matrix[x][size - 1 - y];
    }
  }
  return rotated;
}

export function getRotations(type) {
  const rotations = [BASE_SHAPES[type].map((row) => row.slice())];
  for (let turn = 1; turn < 4; turn += 1)
    rotations.push(rotateMatrix(rotations[turn - 1]));
  return rotations;
}

export function createPiece(type) {
  const matrix = BASE_SHAPES[type];
  if (!matrix) throw new RangeError(`Unknown tetromino type: ${type}`);
  return {
    type,
    matrix: matrix.map((row) => row.slice()),
    orientation: 0,
    x: Math.floor((10 - matrix[0].length) / 2),
    y: 0,
  };
}

export function createBag(random = Math.random) {
  const bag = TYPES.slice();
  for (let index = bag.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [bag[index], bag[swapIndex]] = [bag[swapIndex], bag[index]];
  }
  return bag;
}
