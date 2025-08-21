// Ping Pong — improved controls and stable loop (requestAnimationFrame)
// Controls: ArrowUp/ArrowDown or W/S. Mouse/touch on left half also moves left paddle.

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 900;
canvas.height = 500;

// UI elements
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const scoreEl = document.getElementById('score');

let paddleWidth = 12;
let paddleHeight = 100;
let leftY = (canvas.height - paddleHeight) / 2;
let rightY = leftY;
let ballRadius = 10;

// velocities in pixels per second
let playerSpeed = 420;
let aiMaxSpeed = 360;
let ballSpeed = 450; // base total speed

let ballX = canvas.width / 2;
let ballY = canvas.height / 2;
let ballVX = ballSpeed * (Math.random() > 0.5 ? 1 : -1);
let ballVY = (Math.random() * 200 - 100);

let leftScore = 0;
let rightScore = 0;

let running = false;
let lastTime = null;
let rafId = null;

// keyboard state
const keys = {};

// helpers
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function resetBall(toRight = Math.random() > 0.5) {
  ballX = canvas.width / 2;
  ballY = canvas.height / 2;
  // random small vertical speed, horizontal toward loser
  const angle = (Math.random() * 0.6 - 0.3); // -0.3..0.3 radians approx
  const dir = toRight ? 1 : -1;
  ballVX = dir * ballSpeed;
  ballVY = ballSpeed * Math.sin(angle);
}

function drawRect(x,y,w,h,color='#fff'){ ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }
function drawCircle(x,y,r,color='red'){ ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }

// prevent arrow keys from scrolling page
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
});

// keyboard handlers
window.addEventListener('keydown', (e) => { keys[e.key] = true; });
window.addEventListener('keyup', (e) => { keys[e.key] = false; });

// mouse control (left half controls left paddle)
canvas.addEventListener('mousemove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const mx = ev.clientX - rect.left;
  const my = ev.clientY - rect.top;
  if (mx < canvas.width / 2) {
    leftY = clamp(my - paddleHeight / 2, 0, canvas.height - paddleHeight);
  }
});

// touch support
canvas.addEventListener('touchmove', (ev) => {
  ev.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const t = ev.touches[0];
  const tx = t.clientX - rect.left;
  const ty = t.clientY - rect.top;
  if (tx < canvas.width / 2) leftY = clamp(ty - paddleHeight / 2, 0, canvas.height - paddleHeight);
}, { passive: false });

// game update
function update(dt) {
  // player input
  if (keys['ArrowUp'] || keys['w'] || keys['W']) {
    leftY -= playerSpeed * dt;
  }
  if (keys['ArrowDown'] || keys['s'] || keys['S']) {
    leftY += playerSpeed * dt;
  }
  leftY = clamp(leftY, 0, canvas.height - paddleHeight);

  // simple AI for right paddle with max speed
  const target = ballY - paddleHeight / 2;
  const diff = target - rightY;
  const aiMove = clamp(diff, -aiMaxSpeed * dt, aiMaxSpeed * dt);
  rightY += aiMove;
  rightY = clamp(rightY, 0, canvas.height - paddleHeight);

  // move ball
  ballX += ballVX * dt;
  ballY += ballVY * dt;

  // top/bottom bounce
  if (ballY - ballRadius < 0) {
    ballY = ballRadius;
    ballVY = -ballVY;
  }
  if (ballY + ballRadius > canvas.height) {
    ballY = canvas.height - ballRadius;
    ballVY = -ballVY;
  }

  // left paddle collision
  if (ballX - ballRadius <= paddleWidth) {
    if (ballY >= leftY && ballY <= leftY + paddleHeight) {
      // collision — compute bounce based on hit position
      ballX = paddleWidth + ballRadius; // avoid sticking
      const relative = (ballY - (leftY + paddleHeight / 2)) / (paddleHeight / 2);
      const bounceAngle = relative * (Math.PI / 4); // max 45deg
      const speed = Math.hypot(ballVX, ballVY) * 1.03; // slight speedup
      ballVX = Math.abs(Math.cos(bounceAngle) * speed);
      ballVY = Math.sin(bounceAngle) * speed;
    } else {
      // missed — right scores
      rightScore++;
      updateScoreUI();
      resetBall(true);
    }
  }

  // right paddle collision
  if (ballX + ballRadius >= canvas.width - paddleWidth) {
    if (ballY >= rightY && ballY <= rightY + paddleHeight) {
      ballX = canvas.width - paddleWidth - ballRadius;
      const relative = (ballY - (rightY + paddleHeight / 2)) / (paddleHeight / 2);
      const bounceAngle = relative * (Math.PI / 4);
      const speed = Math.hypot(ballVX, ballVY) * 1.03;
      ballVX = -Math.abs(Math.cos(bounceAngle) * speed);
      ballVY = Math.sin(bounceAngle) * speed;
    } else {
      // missed — left scores
      leftScore++;
      updateScoreUI();
      resetBall(false);
    }
  }
}

function updateScoreUI() {
  scoreEl.textContent = `${leftScore} : ${rightScore}`;
}

// render
function draw() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  // center line
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 8; y < canvas.height; y += 24) {
    ctx.fillRect(canvas.width/2 - 2, y, 4, 12);
  }

  // paddles
  drawRect(0, leftY, paddleWidth, paddleHeight);
  drawRect(canvas.width - paddleWidth, rightY, paddleWidth, paddleHeight);

  // ball
  drawCircle(ballX, ballY, ballRadius);

  // optional: draw speeds (debug)
}

// main loop
function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.03, (ts - lastTime) / 1000); // cap dt to avoid huge jumps
  lastTime = ts;

  update(dt);
  draw();

  if (running) rafId = requestAnimationFrame(loop);
}

// controls
startBtn.addEventListener('click', () => {
  if (!running) {
    running = true;
    lastTime = null;
    rafId = requestAnimationFrame(loop);
  }
});

pauseBtn.addEventListener('click', () => {
  running = false;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
});

resetBtn.addEventListener('click', () => {
  running = false;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
  leftScore = 0; rightScore = 0;
  leftY = rightY = (canvas.height - paddleHeight) / 2;
  updateScoreUI();
  resetBall(Math.random() > 0.5);
  draw();
});

// start paused
updateScoreUI();
draw();
