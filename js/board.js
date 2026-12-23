export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export class Board {
  constructor(width = BOARD_WIDTH, height = BOARD_HEIGHT) {
    this.width = width;
    this.height = height;
    this.reset();
  }

  reset() {
    this.grid = Array.from({ length: this.height }, () => Array(this.width).fill(null));
  }

  collides(piece, x = piece.x, y = piece.y, matrix = piece.matrix) {
    for (let row = 0; row < matrix.length; row += 1) {
      for (let column = 0; column < matrix[row].length; column += 1) {
        if (!matrix[row][column]) continue;
        const boardX = x + column;
        const boardY = y + row;
        if (boardX < 0 || boardX >= this.width || boardY >= this.height) return true;
        if (boardY >= 0 && this.grid[boardY][boardX]) return true;
      }
    }
    return false;
  }

  lock(piece) {
    for (let row = 0; row < piece.matrix.length; row += 1) {
      for (let column = 0; column < piece.matrix[row].length; column += 1) {
        if (!piece.matrix[row][column]) continue;
        const boardX = piece.x + column;
        const boardY = piece.y + row;
        if (boardY < 0) return false;
        if (boardX < 0 || boardX >= this.width || boardY >= this.height) {
          throw new RangeError("Cannot lock a piece outside the board.");
        }
        this.grid[boardY][boardX] = piece.type;
      }
    }
    return true;
  }

  clearLines() {
    const clearedRows = [];
    for (let row = this.height - 1; row >= 0; row -= 1) {
      if (this.grid[row].every(Boolean)) {
        clearedRows.push(row);
        this.grid.splice(row, 1);
      }
    }
    for (let index = 0; index < clearedRows.length; index += 1) {
      this.grid.unshift(Array(this.width).fill(null));
    }
    return clearedRows;
  }

  landingY(piece) {
    let y = piece.y;
    while (!this.collides(piece, piece.x, y + 1)) y += 1;
    return y;
  }
}
