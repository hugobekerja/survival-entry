import { PLAYER_RADIUS, WORLD, clamp, distance } from './config.js';
import { addFloater } from './crafting.js';
import { daylightAt } from './world.js';

export function nearestResource(state, maxDistance = 92) {
  let best = null;
  let bestD = maxDistance;
  for (const r of state.resources) {
    if (r.hp <= 0) continue;
    const d = distance(state.player, r) - r.r;
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

export function nearestEnemy(state, maxDistance = 9999) {
  let best = null;
  let bestD = maxDistance;
  for (const e of state.enemies) {
    const d = distance(state.player, e);
    if (d < bestD) { best = e; bestD = d; }
  }
  return best;
}

export function damagePlayer(state, amount, source = 'Thornmaw') {
  const p = state.player;
  if (p.hurtCd > 0 || state.gameOver) return;
  p.health = clamp(p.health - amount, 0, 100);
  p.hurtCd = 0.55;
  addFloater(state, p.x, p.y - 46, `-${amount} Health`, '#ff9a9a');
  state.message = `${source} struck you.`;
  if (p.health <= 0) {
    state.gameOver = true;
    state.message = 'The hollow went quiet.';
  }
}

export function attack(state) {
  const p = state.player;
  if (p.attackCd > 0 || state.gameOver) return false;
  p.attackCd = state.inventory.spear ? 0.34 : 0.46;
  p.swing = 0.18;
  const range = state.inventory.spear ? 104 : 72;
  const damage = state.inventory.spear ? 34 : 18;
  let hit = false;
  for (const e of state.enemies) {
    const d = distance(p, e);
    const angle = Math.atan2(e.y - p.y, e.x - p.x);
    const facing = Math.abs(Math.atan2(Math.sin(angle - p.aim), Math.cos(angle - p.aim)));
    if (d < range + e.r && facing < 1.05) {
      e.hp -= damage;
      e.flash = 0.16;
      e.x += Math.cos(angle) * 18;
      e.y += Math.sin(angle) * 18;
      for (let i = 0; i < 6; i++) state.particles.push({ x: e.x - 8 + i * 3, y: e.y - 12 + (i % 3) * 6, vx: Math.cos(angle) * (30 + i * 8), vy: -14 + i * 4, life: 0.45, kind: 'hit' });
      addFloater(state, e.x, e.y - 30, `-${damage}`, '#ffd166');
      hit = true;
    }
  }
  state.enemies = state.enemies.filter((e) => {
    if (e.hp > 0) return true;
    state.stats.repelled += 1;
    addFloater(state, e.x, e.y - 20, 'Repelled', '#b7f7c5');
    return false;
  });
  return hit;
}

function collideCircle(state, body, radius) {
  body.x = clamp(body.x, radius, WORLD.width - radius);
  body.y = clamp(body.y, radius, WORLD.height - radius);
  for (const r of state.resources) {
    if (r.hp <= 0 || r.type === 'fiber') continue;
    const d = distance(body, r);
    const min = radius + r.r * 0.55;
    if (d > 0 && d < min) {
      body.x += ((body.x - r.x) / d) * (min - d);
      body.y += ((body.y - r.y) / d) * (min - d);
    }
  }
  for (const s of state.structures) {
    if (s.type === 'campfire' || s.type === 'torch') continue;
    const d = distance(body, s);
    const min = radius + s.r * 0.72;
    if (d > 0 && d < min) {
      body.x += ((body.x - s.x) / d) * (min - d);
      body.y += ((body.y - s.y) / d) * (min - d);
    }
  }
}

export function updatePlayer(state, dt, input) {
  const p = state.player;
  p.attackCd = Math.max(0, p.attackCd - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  p.swing = Math.max(0, p.swing - dt);
  const left = input.keys.has('a') || input.keys.has('arrowleft');
  const right = input.keys.has('d') || input.keys.has('arrowright');
  const up = input.keys.has('w') || input.keys.has('arrowup');
  const down = input.keys.has('s') || input.keys.has('arrowdown');
  let mx = (right ? 1 : 0) - (left ? 1 : 0);
  let my = (down ? 1 : 0) - (up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  const sprinting = (input.keys.has('shift')) && p.stamina > 2 && (mx || my);
  const speed = sprinting ? 285 : 205;
  p.x += mx * speed * dt;
  p.y += my * speed * dt;
  if (mx || my) p.walkPhase = (p.walkPhase || 0) + dt * (sprinting ? 13 : 9);
  if (mx) p.face = Math.sign(mx);
  p.aim = Math.atan2(input.mouse.worldY - p.y, input.mouse.worldX - p.x);
  collideCircle(state, p, PLAYER_RADIUS);
  p.stamina = clamp(p.stamina + (sprinting ? -24 : 16) * dt, 0, 100);
  const hungerRate = sprinting ? 1.45 : 0.82;
  p.hunger = clamp(p.hunger - hungerRate * dt, 0, 100);
  if (p.hunger <= 0) p.health = clamp(p.health - 2.2 * dt, 0, 100);
  const nearShelter = state.structures.some((s) => s.type === 'leanto' && distance(p, s) < 92);
  const nearFire = state.structures.some((s) => s.type === 'campfire' && distance(p, s) < 88);
  if ((nearShelter || nearFire) && p.hunger > 25) p.health = clamp(p.health + (nearShelter ? 2.4 : 1.2) * dt, 0, 100);
  if (p.health <= 0) state.gameOver = true;
}

export function spawnEnemy(state, type = 'thornmaw', x = null, y = null) {
  const p = state.player;
  const angle = state.rand() * Math.PI * 2;
  const dist = 520 + state.rand() * 180;
  const ex = x ?? clamp(p.x + Math.cos(angle) * dist, 40, WORLD.width - 40);
  const ey = y ?? clamp(p.y + Math.sin(angle) * dist, 40, WORLD.height - 40);
  const mite = type === 'mite';
  state.enemies.push({
    id: state.nextId++, type, x: ex, y: ey, vx: 0, vy: 0,
    r: mite ? 13 : 24, hp: mite ? 28 : 78, maxHp: mite ? 28 : 78,
    speed: mite ? 138 : 92, damage: mite ? 5 : 11, hitCd: 0, wobble: state.rand() * 10,
  });
}

export function updateEnemies(state, dt) {
  const p = state.player;
  const day = daylightAt(state.timeOfDay);
  state.spawnTimer -= dt;
  const cap = day.isNight ? 7 + state.day : 2;
  if (state.spawnTimer <= 0 && state.enemies.length < cap) {
    spawnEnemy(state, state.rand() > 0.72 ? 'mite' : 'thornmaw');
    state.spawnTimer = day.isNight ? 4.5 : 11;
  }
  for (const e of state.enemies) {
    e.hitCd = Math.max(0, e.hitCd - dt);
    e.flash = Math.max(0, (e.flash || 0) - dt);
    e.wobble += dt * 5;
    const d = distance(e, p);
    const lightSlow = state.structures.some((s) => (s.type === 'campfire' || s.type === 'torch') && distance(e, s) < (s.type === 'campfire' ? 150 : 105)) ? 0.58 : 1;
    const speed = e.speed * lightSlow * (day.isNight ? 1.08 : 0.82);
    if (d > e.r + PLAYER_RADIUS - 2) {
      e.x += ((p.x - e.x) / d) * speed * dt;
      e.y += ((p.y - e.y) / d) * speed * dt;
    } else if (e.hitCd <= 0) {
      damagePlayer(state, e.damage, e.type === 'mite' ? 'Ember mite' : 'Thornmaw');
      e.hitCd = 0.9;
    }
    collideCircle(state, e, e.r);
  }
}

export function updateWorldTimers(state, dt) {
  for (const r of state.resources) {
    if (r.respawn > 0) {
      r.respawn -= dt;
      if (r.respawn <= 0) r.hp = r.maxHp;
    }
  }
  for (const f of state.floaters) { f.life -= dt; f.y -= 24 * dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const p of state.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.rand() < dt * 8) {
    const p = state.player;
    state.particles.push({ x: p.x + (state.rand() - 0.5) * 760, y: p.y + (state.rand() - 0.5) * 460, vx: 8 + state.rand() * 18, vy: -4 - state.rand() * 10, life: 2.4, kind: daylightAt(state.timeOfDay).isNight ? 'firefly' : 'leaf' });
  }
  for (const s of state.structures) {
    if (s.type === 'campfire' && state.rand() < dt * 7) {
      state.particles.push({ x: s.x + (state.rand() - 0.5) * 14, y: s.y - 8, vx: (state.rand() - 0.5) * 10, vy: -26 - state.rand() * 18, life: 0.9, kind: 'ember' });
    }
  }
}
