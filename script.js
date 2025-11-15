const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const resetBtn = document.getElementById('resetBtn');
const speedSelect = document.getElementById('speedSelect');

const TILE = 20; // pixels per tile
const GRID = canvas.width / TILE; // 20x20 for 400px canvas

let snake;
let food;
let dir; // current direction {x,y}
let nextDir; // queued direction change
let running = false;
let tickTimer = null;
let tickMs = parseInt(speedSelect.value, 10);
let score = 0;
let highScore = parseInt(localStorage.getItem('snakeHighScore') || '0', 10);
let canTurn = true; // prevent double turns within the same tick
let isGameOver = false;

function init() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  dir = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = score;
  highScoreEl.textContent = highScore;
  isGameOver = false;
  canTurn = true;
  placeFood();
}

function placeFood() {
  while (true) {
    const x = Math.floor(Math.random() * GRID);
    const y = Math.floor(Math.random() * GRID);
    if (!snake.some(seg => seg.x === x && seg.y === y)) {
      food = { x, y };
      break;
    }
  }
}

function start() {
  if (running) return;
  running = true;
  clearInterval(tickTimer);
  tickTimer = setInterval(tick, tickMs);
}

function pause() {
  if (!running) return;
  running = false;
  clearInterval(tickTimer);
}

function reset() {
  pause();
  init();
  draw();
}

function gameOver() {
  pause();
  isGameOver = true;
  highScore = Math.max(highScore, score);
  localStorage.setItem('snakeHighScore', String(highScore));
  highScoreEl.textContent = highScore;
  // subtle overlay
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 10);
  ctx.font = '16px system-ui';
  ctx.fillText('Press Reset or Space to play again', canvas.width / 2, canvas.height / 2 + 18);
}

function tick() {
  // apply queued direction and lock turning until next tick
  dir = nextDir;
  canTurn = true;

  const head = snake[0];
  const newHead = { x: head.x + dir.x, y: head.y + dir.y };

  // wall collision
  if (newHead.x < 0 || newHead.x >= GRID || newHead.y < 0 || newHead.y >= GRID) {
    gameOver();
    return;
  }

  // self collision
  if (snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
    gameOver();
    return;
  }

  // advance
  snake.unshift(newHead);

  // food check
  if (newHead.x === food.x && newHead.y === food.y) {
    score += 1;
    scoreEl.textContent = score;
    placeFood();
  } else {
    snake.pop(); // move forward without growing
  }

  draw();
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * TILE, y * TILE, TILE - 1, TILE - 1); // -1 for subtle grid gap
}

function draw() {
  // background
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#0b0e22');
  grad.addColorStop(1, '#0f132a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // food
  drawCell(food.x, food.y, '#f97316');

  // snake
  for (let i = 0; i < snake.length; i++) {
    const seg = snake[i];
    const color = i === 0 ? '#34d399' : '#10b981';
    drawCell(seg.x, seg.y, color);
  }
}

function setDirection(nx, ny) {
  // prevent reversing into itself
  if (nx === -dir.x && ny === -dir.y) return;
  if (!canTurn) return; // only one turn per tick
  nextDir = { x: nx, y: ny };
  canTurn = false;
}

window.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      setDirection(0, -1);
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      setDirection(0, 1);
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
      setDirection(-1, 0);
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      setDirection(1, 0);
      break;
    case ' ': // space to pause/resume or restart after game over
      if (isGameOver) {
        reset();
        start();
      } else if (running) {
        pause();
      } else {
        start();
      }
      break;
  }
});

resetBtn.addEventListener('click', reset);

speedSelect.addEventListener('change', (e) => {
  tickMs = parseInt(e.target.value, 10);
  if (running) {
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, tickMs);
  }
});

// boot
init();
draw();