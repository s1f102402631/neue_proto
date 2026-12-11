"use strict";

const pieces = document.querySelector("#pieces");
const sizeControl = document.querySelector("#size");
const status = document.querySelector("#status");
const analysis = document.querySelector("#analysis");
const result = document.querySelector("#result");
const cutin = document.querySelector("#cutin");
const replay = document.querySelector("#replay");
const gardenButton = document.querySelector("#garden");
const cpuButton = document.querySelector("#cpu");
const players = ["緑", "紫"];
let solver;
let solverSize;

let size;
let board;
let rockIndex;
let turn;
let moveCount;
let againstCpu = false;
let cpuTimer;

function gardenAvailable(index) {
  const row = Math.floor(index / size);
  const col = index % size;
  return index !== rockIndex && board[index] === -1
    && (row === 0 || board[index - size] === -1)
    && (row === size - 1 || board[index + size] === -1)
    && (col === 0 || board[index - 1] === -1)
    && (col === size - 1 || board[index + 1] === -1);
}

function playCpuTurn() {
  const move = solver.bestMove(gardenAvailable);
  if (move >= 0) {
    board[move] = turn;
    nextMove();
  }
}

function placeCell(button, row, col) {
  // Interpolate the edges of the flowerbed in the background photograph.
  const top = row / size;
  const bottom = (row + 1) / size;
  const edge = (x, y) => 25.2 - 7 * y + (50.3 + 14 * y) * x;
  const leftTop = edge(col / size, top);
  const rightTop = edge((col + 1) / size, top);
  const leftBottom = edge(col / size, bottom);
  const rightBottom = edge((col + 1) / size, bottom);
  const left = Math.min(leftTop, leftBottom);
  const right = Math.max(rightTop, rightBottom);
  const width = right - left;
  const x = value => ((value - left) / width * 100) + "%";
  button.style.left = ((left + right) / 2) + "%";
  button.style.top = (12.5 + 79.6 * (top + bottom) / 2) + "%";
  button.style.width = width + "%";
  button.style.height = (79.6 / size) + "%";
  button.style.setProperty("--plot", `polygon(${x(leftTop)} 0, ${x(rightTop)} 0, ${x(rightBottom)} 100%, ${x(leftBottom)} 100%)`);
  const gap = .23;
  button.style.setProperty("--soil", `polygon(${x(leftTop + gap)} 0, ${x(rightTop - gap)} 0, ${x(rightBottom - gap)} 100%, ${x(leftBottom + gap)} 100%)`);
}

function sprite(file, className) {
  const img = new Image();
  img.src = "assets/" + file;
  img.alt = "";
  img.className = className;
  img.draggable = false;
  return img;
}

function renderGarden() {
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const index = row * size + col;
      const planted = board[index];
      const available = gardenAvailable(index);
      const playable = available && (!againstCpu || turn === 0);
      const label = `${row + 1}行${col + 1}列`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cell";
      button.setAttribute("aria-label", label);
      placeCell(button, row, col);
      button.dataset.key = "cell-" + index;
      button.setAttribute("aria-disabled", String(!playable));
      if (index === rockIndex) {
        button.classList.add("rock");
        button.textContent = "🪨";
        button.setAttribute("aria-label", label + " 岩");
      } else if (planted !== -1) {
        button.setAttribute("aria-label", label + " " + players[planted] + "の苗");
        button.append(sprite("sprout.webp", planted ? "sprout purple" : "sprout"));
      } else if (!available) {
        button.classList.add("blocked");
        button.textContent = "×";
        button.setAttribute("aria-label", label + " 植えられない");
      }
      button.addEventListener("click", () => {
        if (!playable || !gardenAvailable(index)) return;
        board[index] = turn;
        nextMove();
      });
      pieces.append(button);
    }
  }
}

function render() {
  const key = document.activeElement?.dataset.key;
  pieces.replaceChildren();
  renderGarden();
  if (key) pieces.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });

  const canMove = board.some((_, index) => gardenAvailable(index));
  const names = againstCpu ? ["緑", "CPU・紫"] : players;
  const seatLabel = turn === 0 ? "先手" : "後手";
  status.textContent = canMove
    ? `${seatLabel}のターン（${names[turn]}） ・ ${moveCount}手経過`
    : `${names[1 - turn]}の勝ち ・ ${moveCount}手で決着`;
  if (!canMove && result.hidden) {
    document.querySelector("#winner").textContent = names[1 - turn] + "の勝ち";
    document.querySelector("#result-detail").textContent = names[turn] + "が植えられるマスがなくなりました。";
    pieces.inert = true;
    result.hidden = false;
    replay.focus({ preventScroll: true });
    sound.finish();
  }
}

function nextMove() {
  sound.play("garden");
  turn = 1 - turn;
  moveCount++;
  render();
  flashTurn();
  if (againstCpu && turn === 1 && result.hidden) cpuTimer = setTimeout(playCpuTurn, 600);
}

function start(cpu = againstCpu) {
  clearTimeout(cpuTimer);
  againstCpu = cpu;
  cutin.replaceChildren();
  result.hidden = true;
  pieces.inert = false;
  sound.start("garden");
  size = Number(sizeControl.value);
  board = Array(size * size).fill(-1);
  rockIndex = Math.floor(Math.random() * board.length);
  turn = 0;
  moveCount = 0;

  gardenButton.setAttribute("aria-pressed", String(!againstCpu));
  cpuButton.setAttribute("aria-pressed", String(againstCpu));
  if (solverSize !== size) {
    solver = createGardenSolver(size);
    solverSize = size;
  }
  const firstWins = solver.firstPlayerWins(rockIndex);
  analysis.textContent = "初期配置の必勝判定　" + (firstWins ? "先手（緑）" : "後手（紫）");
  render();
}

gardenButton.addEventListener("click", () => {
  if (againstCpu) start(false);
});
cpuButton.addEventListener("click", () => {
  if (!againstCpu) start(true);
});
document.querySelector("#reset").addEventListener("click", () => {
  start();
});
replay.addEventListener("click", () => {
  start();
  document.querySelector("#reset").focus({ preventScroll: true });
});
sizeControl.addEventListener("change", () => start());

function flashTurn() {
  if (!result.hidden) return;
  const strip = document.createElement("span");
  strip.className = turn === 0 ? "first-turn" : "second-turn";
  strip.textContent = turn === 0 ? "先手のターン" : "後手のターン";
  cutin.replaceChildren(strip);
}

start();
