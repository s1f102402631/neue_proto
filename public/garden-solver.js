"use strict";

function createGardenSolver(size) {
  const stride = BigInt(size);
  const cells = Array.from({ length: size ** 2 }, (_, index) => 1n << BigInt(index));
  const fullBoard = (1n << BigInt(cells.length)) - 1n;
  const leftEdge = cells.filter((_, index) => index % size === 0).reduce((mask, cell) => mask | cell, 0n);
  const rightEdge = leftEdge << BigInt(size - 1);

  function neighbors(mask) {
    return ((mask & ~leftEdge) >> 1n) | ((mask & ~rightEdge) << 1n) | (mask >> stride) | (mask << stride);
  }

  const blocked = new Map(cells.map(cell => [cell, cell | neighbors(cell)]));
  const memo = new Map([[0n, 0]]);

  // Disconnected groups are independent games. Their nimbers combine by XOR.
  function nimber(available) {
    const cached = memo.get(available);
    if (cached !== undefined) return cached;

    let component = available & -available;
    let expanded = component | (neighbors(component) & available);
    while (expanded !== component) {
      component = expanded;
      expanded |= neighbors(component) & available;
    }

    let score = 0;
    if (component !== available) {
      score = nimber(component) ^ nimber(available ^ component);
    } else {
      let outcomes = 0n;
      for (let choices = available; choices; choices &= choices - 1n) {
        const cell = choices & -choices;
        outcomes |= 1n << BigInt(nimber(available & ~blocked.get(cell)));
      }
      while (outcomes & (1n << BigInt(score))) score++;
    }
    memo.set(available, score);
    return score;
  }

  return {
    firstPlayerWins(rockIndex) {
      return nimber(fullBoard & ~cells[rockIndex]) !== 0;
    },
    bestMove(isAvailable) {
      const available = cells.reduce((mask, cell, index) => isAvailable(index) ? mask | cell : mask, 0n);
      const winning = cells.findIndex(cell => (available & cell) && nimber(available & ~blocked.get(cell)) === 0);
      return winning === -1 ? cells.findIndex(cell => available & cell) : winning;
    },
  };
}
