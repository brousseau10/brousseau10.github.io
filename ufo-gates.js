(() => {
  const canvas = document.querySelector('#ufo-game');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const scoreLabel = document.querySelector('#score');
  const bestLabel = document.querySelector('#best-score');
  const statusLabel = document.querySelector('#game-status');
  const thrustButton = document.querySelector('#thrust-button');
  const restartButton = document.querySelector('#restart-button');
  const width = canvas.width;
  const height = canvas.height;
  const shipX = 132;
  const shipRadius = 18;
  const gateWidth = 70;
  const gapHeight = 176;
  const gravity = 1250;
  const thrustImpulse = -410;
  let state = 'ready';
  let shipY = height * 0.5;
  let shipVelocity = 0;
  let gates = [];
  let score = 0;
  let best = readBest();
  let lastTime = 0;
  let spawnTimer = 0;
  let elapsed = 0;
  let thrustGlow = 0;
  let animationFrame = 0;
  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: .5 + Math.random() * 1.5,
    speed: 8 + Math.random() * 24,
    alpha: .25 + Math.random() * .65
  }));

  bestLabel.textContent = best;

  function readBest() {
    try {
      return Number.parseInt(localStorage.getItem('olivia-ufo-best') || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest() {
    try {
      localStorage.setItem('olivia-ufo-best', String(best));
    } catch {
      // The game still works when browser storage is unavailable.
    }
  }

  function reset() {
    state = 'ready';
    shipY = height * .5;
    shipVelocity = 0;
    gates = [];
    score = 0;
    spawnTimer = 0;
    elapsed = 0;
    thrustGlow = 0;
    scoreLabel.textContent = '0';
    statusLabel.textContent = 'Ready? Press Space or Fire thrusters to launch.';
    draw();
  }

  function thrust() {
    if (state === 'over') return;
    if (state === 'ready') {
      state = 'playing';
      statusLabel.textContent = 'Steer clear of the laser gates and space edges.';
      lastTime = performance.now();
      animationFrame = requestAnimationFrame(tick);
    }
    shipVelocity = thrustImpulse;
    thrustGlow = .16;
  }

  function addGate() {
    const margin = 82;
    const gapTop = margin + Math.random() * (height - gapHeight - margin * 2);
    gates.push({ x: width + 12, gapTop, scored: false });
  }

  function endGame() {
    state = 'over';
    if (score > best) {
      best = score;
      bestLabel.textContent = best;
      saveBest();
      statusLabel.textContent = `New best: ${score}! Press Restart to fly again.`;
    } else {
      statusLabel.textContent = `Flight ended · Score ${score}. Press Restart to try again.`;
    }
  }

  function collides(gate) {
    const crossesGate = shipX + shipRadius > gate.x && shipX - shipRadius < gate.x + gateWidth;
    if (!crossesGate) return false;
    return shipY - shipRadius < gate.gapTop || shipY + shipRadius > gate.gapTop + gapHeight;
  }

  function tick(now) {
    if (state !== 'playing') return;
    const dt = Math.min((now - lastTime) / 1000, .034);
    lastTime = now;
    elapsed += dt;
    shipVelocity += gravity * dt;
    shipY += shipVelocity * dt;
    spawnTimer += dt;
    thrustGlow = Math.max(0, thrustGlow - dt);

    if (spawnTimer >= 1.55) {
      spawnTimer -= 1.55;
      addGate();
    }

    for (const gate of gates) {
      gate.x -= 155 * dt;
      if (!gate.scored && gate.x + gateWidth < shipX) {
        gate.scored = true;
        score += 1;
        scoreLabel.textContent = score;
      }
      if (collides(gate)) endGame();
    }
    gates = gates.filter(gate => gate.x + gateWidth > -10);

    if (shipY - shipRadius < 0 || shipY + shipRadius > height) endGame();
    draw();
    if (state === 'playing') animationFrame = requestAnimationFrame(tick);
  }

  function drawBackground() {
    const space = ctx.createLinearGradient(0, 0, width, height);
    space.addColorStop(0, '#08111f');
    space.addColorStop(.55, '#101d36');
    space.addColorStop(1, '#171e38');
    ctx.fillStyle = space;
    ctx.fillRect(0, 0, width, height);

    const nebula = ctx.createRadialGradient(350, 185, 8, 350, 185, 230);
    nebula.addColorStop(0, 'rgba(103,115,184,.23)');
    nebula.addColorStop(1, 'rgba(103,115,184,0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(100, 0, 380, 430);

    for (const star of stars) {
      const drift = state === 'playing' ? elapsed * star.speed : 0;
      const x = (star.x - drift % width + width) % width;
      const twinkle = .75 + Math.sin(performance.now() / 420 + star.x) * .25;
      ctx.globalAlpha = star.alpha * twinkle;
      ctx.fillStyle = '#eaf2ff';
      ctx.beginPath();
      ctx.arc(x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawEnergyBeam(x, y, beamHeight, fromTop) {
    if (beamHeight <= 0) return;
    const center = x + gateWidth / 2;
    ctx.save();
    ctx.shadowColor = '#5cf4ff';
    ctx.shadowBlur = 19;
    ctx.fillStyle = 'rgba(54,206,237,.25)';
    ctx.fillRect(center - 12, y, 24, beamHeight);
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#46d9f2';
    ctx.fillRect(center - 4, y, 8, beamHeight);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.86)';
    ctx.fillRect(center - 1, y, 2, beamHeight);

    const capY = fromTop ? Math.max(0, y + beamHeight - 17) : y;
    const cap = ctx.createLinearGradient(x, capY, x + gateWidth, capY);
    cap.addColorStop(0, '#273b5a');
    cap.addColorStop(.5, '#647c9c');
    cap.addColorStop(1, '#1c2c46');
    ctx.fillStyle = cap;
    ctx.strokeStyle = 'rgba(219,235,255,.76)';
    ctx.lineWidth = 2;
    ctx.fillRect(x, capY, gateWidth, 17);
    ctx.strokeRect(x + 1, capY + 1, gateWidth - 2, 15);
    ctx.fillStyle = '#5cf4ff';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 11 + i * 16, capY + 7, 5, 3);
    ctx.restore();
  }

  function drawGate(gate) {
    const gapBottom = gate.gapTop + gapHeight;
    drawEnergyBeam(gate.x, 0, gate.gapTop, true);
    drawEnergyBeam(gate.x, gapBottom, height - gapBottom, false);
  }

  function drawUfo() {
    ctx.save();
    ctx.translate(shipX, shipY);
    if (state === 'playing') ctx.rotate(Math.min(.48, Math.max(-.42, shipVelocity / 950)));

    if (thrustGlow > 0) {
      const flameLength = 17 + Math.sin(performance.now() / 25) * 5;
      ctx.shadowColor = '#69e9ff';
      ctx.shadowBlur = 16;
      const flame = ctx.createLinearGradient(0, 12, 0, 12 + flameLength);
      flame.addColorStop(0, '#ffffff');
      flame.addColorStop(.35, '#61e8ff');
      flame.addColorStop(1, 'rgba(146,184,232,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-9, 11);
      ctx.lineTo(0, 12 + flameLength);
      ctx.lineTo(9, 11);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = 'rgba(92,244,255,.13)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dbe5f1';
    ctx.strokeStyle = '#8296b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92b8e8';
    ctx.beginPath();
    ctx.ellipse(0, -2, 16, 11, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath();
    ctx.ellipse(0, -2, 16, 11, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#101d36';
    for (let x = -15; x <= 15; x += 10) {
      ctx.beginPath();
      ctx.arc(x, 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOverlay(title, subtitle) {
    ctx.fillStyle = 'rgba(6,13,25,.84)';
    ctx.fillRect(39, 223, width - 78, 108);
    ctx.strokeStyle = 'rgba(146,184,232,.72)';
    ctx.strokeRect(39.5, 223.5, width - 79, 107);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '600 23px Manrope, sans-serif';
    ctx.fillText(title, width / 2, 267);
    ctx.fillStyle = '#c5e7f8';
    ctx.font = '13px "DM Mono", monospace';
    ctx.fillText(subtitle, width / 2, 297);
  }

  function draw() {
    drawBackground();
    for (const gate of gates) drawGate(gate);
    drawUfo();
    if (state === 'ready') drawOverlay('UFO: LASER RUN', 'TAP OR PRESS SPACE TO LAUNCH');
    if (state === 'over') drawOverlay('FLIGHT ENDED', `SCORE ${score}  ·  BEST ${best}`);
  }

  thrustButton.addEventListener('click', thrust);
  restartButton.addEventListener('click', reset);
  canvas.addEventListener('pointerdown', thrust);
  document.addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.repeat) {
      event.preventDefault();
      thrust();
    } else if (event.code === 'Enter' && state !== 'playing') {
      reset();
    }
  });

  reset();
  window.addEventListener('pagehide', () => cancelAnimationFrame(animationFrame), { once: true });
})();
