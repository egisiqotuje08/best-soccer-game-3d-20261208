// Crowd energy, confetti state and net ripple timing: the match-feel state the 3D scene reads.
// crowdReact fires on goals, updateEffects decays energy and timers, triggerNetRipple arms the mesh.
// Round 8: confetti denser and concentrated toward the scoring end. scoreX is the
// screen-x of the goal that was scored into; confetti biases toward it.
export function crowdReact(state, energy, scoreX = 640) {
  state.crowdEnergy = Math.max(state.crowdEnergy, energy);
  let s = (state.seed || 1) * 104729 + Math.round(energy * 1000);
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };

  state.confetti = [];
  for (let i = 0; i < 260; i++) {
    // Bias the spawn toward the scoring end while still raining across the arc.
    const bias = rand() * rand(); // skew toward 0
    const cx = scoreX + (rand() - 0.5) * 520;
    const x = cx * (1 - bias) + (145 + rand() * 990) * bias;
    state.confetti.push({
      x: Math.max(60, Math.min(1220, x)),
      y: 48 + rand() * 96,
      vx: (rand() - 0.5) * 82 + (640 - scoreX) * -0.04,
      vy: 58 + rand() * 150,
      rot: rand() * Math.PI,
      color: ['#ffd166', '#12c9b8', '#ff6a4d', '#ffffff', '#ffd166'][i % 5],
      life: 2.6,
    });
  }
  state.surgeX = scoreX;
}

export function triggerNetRipple(state, side, impactY) {
  state.netRipple = { side, t: 0, y: impactY };
}

export function updateEffects(state, dt) {
  state.crowdEnergy = Math.max(0.22, state.crowdEnergy - dt * 0.22);

  if (state.netRipple) {
    state.netRipple.t += dt;
    if (state.netRipple.t > 2.2) state.netRipple = null;
  }

  if (state.lastXg) {
    state.lastXg.timer -= dt;
    if (state.lastXg.timer <= 0) state.lastXg = null;
  }

  if (state.confetti) {
    for (const c of state.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += dt * 4;
      c.life -= dt;
    }
    state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 700);
  }

  if (state.banner && state.banner.timer < 900) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }

  if (state.combo && state.combo.timer > 0) {
    state.combo.timer -= dt;
    if (state.combo.timer <= 0) state.combo = { count: 0, timer: 0, ribbon: [] };
  }
}

