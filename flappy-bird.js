(() => {
  const canvas = document.querySelector('#flappy-game');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const scoreLabel = document.querySelector('#score');
  const bestLabel = document.querySelector('#best-score');
  const statusLabel = document.querySelector('#game-status');
  const flapButton = document.querySelector('#flap-button');
  const restartButton = document.querySelector('#restart-button');
  const width = canvas.width;
  const height = canvas.height;
  const floorY = 548;
  const birdX = 132;
  const birdRadius = 16;
  const pipeWidth = 72;
  const gapHeight = 166;
  const gravity = 1350;
  const flapImpulse = -425;
  let state = 'ready';
  let birdY = height * 0.43;
  let birdVelocity = 0;
  let pipes = [];
  let score = 0;
  let best = readBest();
  let lastTime = 0;
  let spawnTimer = 0;
  let animationFrame = 0;

  bestLabel.textContent = best;

  function readBest() {
    try {
      return Number.parseInt(localStorage.getItem('olivia-flappy-best') || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest() {
    try {
      localStorage.setItem('olivia-flappy-best', String(best));
    } catch {
      // The game still works when browser storage is unavailable.
    }
  }

  function reset() {
    state = 'ready';
    birdY = height * 0.43;
    birdVelocity = 0;
    pipes = [];
    score = 0;
    spawnTimer = 0;
    scoreLabel.textContent = '0';
    statusLabel.textContent = 'Ready? Press Space or Flap to start.';
    draw();
  }

  function flap() {
    if (state === 'over') return;
    if (state === 'ready') {
      state = 'playing';
      statusLabel.textContent = 'Nice! Keep clear of the pipes.';
      lastTime = performance.now();
      animationFrame = requestAnimationFrame(tick);
    }
    birdVelocity = flapImpulse;
  }

  function addPipe() {
    const margin = 88;
    const gapTop = margin + Math.random() * (floorY - gapHeight - margin * 2);
    pipes.push({ x: width + 8, gapTop, scored: false });
  }

  function endGame() {
    state = 'over';
    if (score > best) {
      best = score;
      bestLabel.textContent = best;
      saveBest();
      statusLabel.textContent = `New best: ${score}! Press Restart to play again.`;
    } else {
      statusLabel.textContent = `Game over · Score ${score}. Press Restart to try again.`;
    }
  }

  function collides(pipe) {
    const overlapsX = birdX + birdRadius > pipe.x && birdX - birdRadius < pipe.x + pipeWidth;
    if (!overlapsX) return false;
    return birdY - birdRadius < pipe.gapTop || birdY + birdRadius > pipe.gapTop + gapHeight;
  }

  function tick(now) {
    if (state !== 'playing') return;
    const dt = Math.min((now - lastTime) / 1000, 0.034);
    lastTime = now;
    birdVelocity += gravity * dt;
    birdY += birdVelocity * dt;
    spawnTimer += dt;

    if (spawnTimer >= 1.55) {
      spawnTimer -= 1.55;
      addPipe();
    }

    for (const pipe of pipes) {
      pipe.x -= 155 * dt;
      if (!pipe.scored && pipe.x + pipeWidth < birdX) {
        pipe.scored = true;
        score += 1;
        scoreLabel.textContent = score;
      }
      if (collides(pipe)) endGame();
    }
    pipes = pipes.filter(pipe => pipe.x + pipeWidth > -10);

    if (birdY - birdRadius < 0 || birdY + birdRadius > floorY) endGame();
    draw();
    if (state === 'playing') animationFrame = requestAnimationFrame(tick);
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, '#b9d4ed');
    sky.addColorStop(1, '#e6edf3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, floorY);

    ctx.fillStyle = 'rgba(255,255,255,.58)';
    drawCloud(70, 98, 1);
    drawCloud(344, 174, .72);
    drawCloud(276, 62, .52);

    ctx.fillStyle = '#d5e1ec';
    ctx.beginPath();
    ctx.moveTo(0, 430);
    ctx.lineTo(92, 350);
    ctx.lineTo(172, 435);
    ctx.lineTo(266, 332);
    ctx.lineTo(368, 439);
    ctx.lineTo(438, 374);
    ctx.lineTo(width, 435);
    ctx.lineTo(width, floorY);
    ctx.lineTo(0, floorY);
    ctx.fill();

    ctx.strokeStyle = 'rgba(16,29,54,.08)';
    ctx.lineWidth = 1;
    for (let y = 32; y < floorY; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function drawCloud(x, y, scale) {
    ctx.beginPath();
    ctx.arc(x, y, 18 * scale, Math.PI * .5, Math.PI * 1.5);
    ctx.arc(x + 23 * scale, y - 9 * scale, 24 * scale, Math.PI, Math.PI * 1.85);
    ctx.arc(x + 50 * scale, y, 17 * scale, Math.PI * 1.5, Math.PI * .5);
    ctx.closePath();
    ctx.fill();
  }

  function drawPipe(pipe) {
    const bottomY = pipe.gapTop + gapHeight;
    const gradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + pipeWidth, 0);
    gradient.addColorStop(0, '#263d5e');
    gradient.addColorStop(.18, '#385579');
    gradient.addColorStop(1, '#1b2e4b');
    ctx.fillStyle = gradient;
    ctx.strokeStyle = '#172943';
    ctx.lineWidth = 3;
    ctx.fillRect(pipe.x + 5, 0, pipeWidth - 10, pipe.gapTop - 18);
    ctx.strokeRect(pipe.x + 5, -2, pipeWidth - 10, pipe.gapTop - 16);
    ctx.fillRect(pipe.x, pipe.gapTop - 18, pipeWidth, 18);
    ctx.strokeRect(pipe.x, pipe.gapTop - 18, pipeWidth, 18);
    ctx.fillRect(pipe.x + 5, bottomY + 18, pipeWidth - 10, floorY - bottomY);
    ctx.strokeRect(pipe.x + 5, bottomY + 18, pipeWidth - 10, floorY - bottomY + 2);
    ctx.fillRect(pipe.x, bottomY, pipeWidth, 18);
    ctx.strokeRect(pipe.x, bottomY, pipeWidth, 18);
    ctx.fillStyle = 'rgba(214,231,248,.28)';
    ctx.fillRect(pipe.x + 12, 0, 5, Math.max(0, pipe.gapTop - 19));
    ctx.fillRect(pipe.x + 12, bottomY + 19, 5, Math.max(0, floorY - bottomY));
  }

  function drawBird() {
    ctx.save();
    ctx.translate(birdX, birdY);
    if (state === 'playing') ctx.rotate(Math.min(Math.PI / 3, Math.max(-.45, birdVelocity / 900)));
    ctx.fillStyle = 'rgba(16,29,54,.18)';
    ctx.beginPath();
    ctx.ellipse(1, 19, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f7f8fa';
    ctx.strokeStyle = '#263d5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, birdRadius, birdRadius - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8c4e2';
    ctx.beginPath();
    ctx.ellipse(-5, 4 + Math.sin(performance.now() / 95) * 2, 8, 5, -.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92b8e8';
    ctx.beginPath();
    ctx.moveTo(13, -2);
    ctx.lineTo(25, 2);
    ctx.lineTo(13, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#101d36';
    ctx.beginPath();
    ctx.arc(6, -6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGround() {
    ctx.fillStyle = '#f7f8fa';
    ctx.fillRect(0, floorY, width, height - floorY);
    ctx.fillStyle = '#92b8e8';
    ctx.fillRect(0, floorY, width, 7);
    ctx.strokeStyle = 'rgba(16,29,54,.11)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, floorY + 12);
      ctx.lineTo(x + 15, height);
      ctx.stroke();
    }
  }

  function drawOverlay(title, subtitle) {
    ctx.fillStyle = 'rgba(16,29,54,.82)';
    ctx.fillRect(39, 223, width - 78, 108);
    ctx.strokeStyle = 'rgba(255,255,255,.48)';
    ctx.strokeRect(39.5, 223.5, width - 79, 107);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '600 25px Manrope, sans-serif';
    ctx.fillText(title, width / 2, 267);
    ctx.fillStyle = '#d8e5f3';
    ctx.font = '13px "DM Mono", monospace';
    ctx.fillText(subtitle, width / 2, 297);
  }

  function draw() {
    drawBackground();
    for (const pipe of pipes) drawPipe(pipe);
    drawGround();
    drawBird();
    if (state === 'ready') drawOverlay('FLAPPY BIRD', 'TAP OR PRESS SPACE TO PLAY');
    if (state === 'over') drawOverlay('GAME OVER', `SCORE ${score}  ·  BEST ${best}`);
  }

  flapButton.addEventListener('click', flap);
  restartButton.addEventListener('click', reset);
  canvas.addEventListener('pointerdown', flap);
  document.addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.repeat) {
      event.preventDefault();
      flap();
    } else if (event.code === 'Enter' && state !== 'playing') {
      reset();
    }
  });

  reset();
  window.addEventListener('pagehide', () => cancelAnimationFrame(animationFrame), { once: true });
})();
