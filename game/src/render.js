import { VIEW, WORLD, clamp, distance } from './config.js';
import { placementProblem } from './crafting.js';
import { daylightAt, tileShade } from './world.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}

function shadow(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(20,35,22,0.22)'; ctx.fill();
}

function drawTerrain(ctx, state) {
  const cam = state.camera;
  const tile = 64;
  const x0 = Math.max(0, Math.floor(cam.x / tile) * tile);
  const y0 = Math.max(0, Math.floor(cam.y / tile) * tile);
  for (let y = y0; y < cam.y + VIEW.height + tile; y += tile) {
    for (let x = x0; x < cam.x + VIEW.width + tile; x += tile) {
      const tx = x / tile, ty = y / tile;
      const shade = tileShade(tx, ty);
      const patch = tileShade(tx * 3 + 40, ty * 3 + 9);
      const edge = Math.min(x, y, WORLD.width - x, WORLD.height - y);
      ctx.fillStyle = shade > 0.85 ? '#6f9d5c' : shade > 0.62 ? '#679354' : shade > 0.38 ? '#5f8a4e' : shade > 0.16 ? '#59824a' : '#517a45';
      ctx.fillRect(x - cam.x, y - cam.y, tile + 1, tile + 1);
      if (edge < 230) { ctx.fillStyle = `rgba(28,52,30,${0.10 + (1 - edge / 230) * 0.16})`; ctx.fillRect(x - cam.x, y - cam.y, tile + 1, tile + 1); }
      if (patch > 0.80) { ctx.beginPath(); ctx.ellipse(x - cam.x + 18 + patch * 28, y - cam.y + 20 + shade * 26, 15 + patch * 10, 7 + shade * 5, patch * 3, 0, Math.PI * 2); ctx.fillStyle = patch > 0.92 ? 'rgba(150,118,74,0.30)' : 'rgba(46,84,40,0.22)'; ctx.fill(); }
      if (patch > 0.45 && patch <= 0.80) {
        ctx.strokeStyle = 'rgba(34,70,32,0.35)'; ctx.lineWidth = 2;
        const gx = x - cam.x + 10 + patch * 40, gy = y - cam.y + 26 + shade * 28;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 9); ctx.moveTo(gx + 6, gy); ctx.lineTo(gx + 11, gy - 7); ctx.moveTo(gx - 6, gy); ctx.lineTo(gx - 9, gy - 8); ctx.stroke();
      }
      if (shade > 0.93) { circle(ctx, x - cam.x + 14 + patch * 34, y - cam.y + 12 + patch * 38, 2.2, 'rgba(246,193,119,0.55)'); }
    }
  }
  ctx.beginPath(); ctx.ellipse(state.world.spawn.x - cam.x, state.world.spawn.y - cam.y, 330, 210, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(190,160,105,0.16)'; ctx.fill();
  const pondX = state.world.pond.x - cam.x, pondY = state.world.pond.y - cam.y;
  ctx.beginPath(); ctx.ellipse(pondX, pondY, state.world.pond.rx + 18, state.world.pond.ry + 14, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(201,179,126,0.55)'; ctx.fill();
  const water = ctx.createRadialGradient(pondX - 60, pondY - 30, 20, pondX, pondY, state.world.pond.rx);
  water.addColorStop(0, '#7fb8c9'); water.addColorStop(1, '#4f8fa8');
  ctx.beginPath(); ctx.ellipse(pondX, pondY, state.world.pond.rx, state.world.pond.ry, 0, 0, Math.PI * 2); ctx.fillStyle = water; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(state.world.pond.x - cam.x, state.world.pond.y - cam.y, state.world.pond.rx * 0.72, state.world.pond.ry * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
  for (const d of state.world.decor) {
    const x = d.x - cam.x, y = d.y - cam.y;
    if (x < -20 || y < -20 || x > VIEW.width + 20 || y > VIEW.height + 20) continue;
    if (d.kind === 'flower') { circle(ctx, x, y, 3 * d.s, d.hue > 0.5 ? '#f6c177' : '#f4a7c3'); circle(ctx, x, y, 1.2 * d.s, '#fff7cc'); }
    else { ctx.strokeStyle = 'rgba(37,74,35,0.45)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 9 * d.s); ctx.moveTo(x + 4, y); ctx.lineTo(x + 8, y - 7 * d.s); ctx.stroke(); }
  }
}

function drawResource(ctx, state, r) {
  const x = r.x - state.camera.x, y = r.y - state.camera.y;
  if (x < -80 || y < -100 || x > VIEW.width + 80 || y > VIEW.height + 80 || r.hp <= 0) return;
  shadow(ctx, x, y + r.r * 0.65, r.r * 0.95, r.r * 0.32);
  const sway = Math.sin(state.time * 1.4 + r.sway) * 1.5;
  if (r.type === 'tree') {
    ctx.fillStyle = '#6b4427'; ctx.fillRect(x - 5, y - 8, 10, 30);
    circle(ctx, x + sway, y - 28, 27, '#2f6b3f'); circle(ctx, x - 18 + sway, y - 14, 20, '#3c7d49'); circle(ctx, x + 18 + sway, y - 14, 21, '#356f43');
    circle(ctx, x - 7 + sway, y - 36, 4, '#8bc17d'); circle(ctx, x + 12 + sway, y - 24, 3, '#8bc17d');
  } else if (r.type === 'stone') {
    ctx.fillStyle = '#8d99a6'; ctx.beginPath(); ctx.moveTo(x - 20, y + 12); ctx.lineTo(x - 10, y - 12); ctx.lineTo(x + 8, y - 17); ctx.lineTo(x + 21, y + 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3ccd4'; ctx.beginPath(); ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 7, y - 15); ctx.lineTo(x + 13, y + 2); ctx.lineTo(x - 2, y + 3); ctx.closePath(); ctx.fill();
  } else if (r.type === 'berry') {
    circle(ctx, x, y, 20, '#386b3f'); circle(ctx, x - 13, y + 4, 14, '#2f5d37'); circle(ctx, x + 13, y + 3, 14, '#437a49');
    for (const [dx, dy] of [[-9, -5], [4, -11], [11, 4], [-3, 7], [15, -6]]) circle(ctx, x + dx, y + dy, 4, '#e05a7a');
  } else {
    ctx.strokeStyle = '#7fae62'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 5, y + 14); ctx.quadraticCurveTo(x + i * 7 + sway, y - 4, x + i * 4, y - 18); ctx.stroke(); }
    circle(ctx, x, y - 16, 3, '#d9e6a3');
  }
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 18, y - r.r - 18, 36, 5);
    ctx.fillStyle = '#b7f7c5'; ctx.fillRect(x - 18, y - r.r - 18, 36 * (r.hp / r.maxHp), 5);
  }
}

function drawStructure(ctx, state, s) {
  const x = s.x - state.camera.x, y = s.y - state.camera.y;
  if (x < -100 || y < -100 || x > VIEW.width + 100 || y > VIEW.height + 100) return;
  shadow(ctx, x, y + s.r * 0.55, s.r, s.r * 0.3);
  if (s.type === 'campfire') {
    circle(ctx, x, y, 23, '#5b4632'); circle(ctx, x, y, 16, '#2d2119');
    const flame = 8 + Math.sin(state.time * 9 + s.id) * 2;
    circle(ctx, x, y - 5, flame, '#ff9f43'); circle(ctx, x - 3, y - 10, flame * 0.55, '#ffd166'); circle(ctx, x + 4, y - 8, flame * 0.4, '#fff3b0');
    ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 14, y + 8); ctx.lineTo(x + 13, y - 2); ctx.moveTo(x + 14, y + 8); ctx.lineTo(x - 12, y - 3); ctx.stroke();
  } else if (s.type === 'wall') {
    ctx.fillStyle = '#5d3a22'; ctx.fillRect(x - 30, y - 10, 60, 20);
    ctx.fillStyle = '#7a4a28'; ctx.fillRect(x - 30, y - 16, 60, 8);
    ctx.strokeStyle = '#2f5d2f'; ctx.lineWidth = 4;
    for (let i = -24; i <= 24; i += 8) { ctx.beginPath(); ctx.moveTo(x + i, y + 10); ctx.lineTo(x + i + 7, y - 20); ctx.stroke(); }
    ctx.strokeStyle = '#a87c4f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 30, y - 2); ctx.lineTo(x + 30, y - 2); ctx.stroke();
  } else if (s.type === 'torch') {
    ctx.fillStyle = '#6b4427'; ctx.fillRect(x - 4, y - 8, 8, 34);
    ctx.fillStyle = '#3b2a1c'; ctx.fillRect(x - 8, y - 14, 16, 8);
    circle(ctx, x, y - 18, 11 + Math.sin(state.time * 8 + s.id), '#ffb84d'); circle(ctx, x, y - 21, 5, '#fff3b0');
  } else {
    ctx.fillStyle = '#7a5a36'; ctx.beginPath(); ctx.moveTo(x - 48, y + 24); ctx.lineTo(x, y - 36); ctx.lineTo(x + 48, y + 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4b3520'; ctx.beginPath(); ctx.moveTo(x - 18, y + 24); ctx.lineTo(x, y - 10); ctx.lineTo(x + 18, y + 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5793f'; ctx.fillRect(x - 30, y + 16, 60, 7);
    ctx.strokeStyle = '#c49a63'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 48, y + 24); ctx.lineTo(x, y - 36); ctx.lineTo(x + 48, y + 24); ctx.stroke();
    ctx.strokeStyle = '#5d3a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 34, y + 10); ctx.lineTo(x + 34, y + 10); ctx.moveTo(x - 22, y - 6); ctx.lineTo(x + 22, y - 6); ctx.stroke();
  }
}

function drawEnemy(ctx, state, e) {
  const x = e.x - state.camera.x, y = e.y - state.camera.y;
  if (x < -80 || y < -80 || x > VIEW.width + 80 || y > VIEW.height + 80) return;
  shadow(ctx, x, y + e.r * 0.7, e.r, e.r * 0.32);
  const bob = Math.sin(e.wobble) * 2;
  const vr = e.type === 'mite' ? e.r * 1.3 : e.r * 1.25;
  if (e.type === 'mite') {
    circle(ctx, x, y + bob, vr, '#3b2d4d'); circle(ctx, x - 6, y - 4 + bob, 3.6, '#ffb84d'); circle(ctx, x + 6, y - 4 + bob, 3.6, '#ffb84d');
    ctx.strokeStyle = '#241a33'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, y + 10); ctx.lineTo(x + i * 15, y + 20); ctx.stroke(); }
  } else {
    ctx.fillStyle = '#2d2438'; ctx.beginPath(); ctx.ellipse(x, y + bob, 34, 23, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, x + 25, y - 6 + bob, 16, '#372b47');
    ctx.fillStyle = '#1f1829'; ctx.beginPath(); ctx.moveTo(x + 15, y - 20 + bob); ctx.lineTo(x + 22, y - 35 + bob); ctx.lineTo(x + 29, y - 19 + bob); ctx.closePath(); ctx.fill();
    circle(ctx, x + 30, y - 9 + bob, 3.6, '#ffdf6b');
    ctx.strokeStyle = '#17111f'; ctx.lineWidth = 5;
    for (const dx of [-20, -6, 10, 22]) { ctx.beginPath(); ctx.moveTo(x + dx, y + 15 + bob); ctx.lineTo(x + dx + Math.sin(e.wobble + dx) * 5, y + 30); ctx.stroke(); }
    ctx.strokeStyle = '#4d7c4a'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - 22 + i * 10, y - 15 + bob); ctx.lineTo(x - 27 + i * 11, y - 27 + bob); ctx.stroke(); }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - vr, y - vr - 18, vr * 2, 5);
  ctx.fillStyle = '#ff8fa3'; ctx.fillRect(x - vr, y - vr - 18, vr * 2 * clamp(e.hp / e.maxHp, 0, 1), 5);
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const x = p.x - state.camera.x, y = p.y - state.camera.y;
  shadow(ctx, x, y + 20, 22, 8);
  const hurt = p.hurtCd > 0.35;
  ctx.save(); ctx.translate(x, y); ctx.scale(1.45, 1.45);
  ctx.fillStyle = hurt ? '#ff8a7a' : '#315f7d'; ctx.beginPath(); ctx.ellipse(0, 2, 14, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c99a'; circle(ctx, 0, -15, 10, '#f2c99a');
  ctx.fillStyle = '#24445c'; ctx.beginPath(); ctx.arc(0, -17, 12, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a28'; ctx.fillRect(-16, -3, 8, 15);
  ctx.strokeStyle = '#f2c99a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const handX = Math.cos(p.aim) * 17, handY = Math.sin(p.aim) * 12;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.strokeStyle = state.inventory.spear ? '#d9b36a' : '#9a6a3f'; ctx.lineWidth = 4;
  const reach = state.inventory.spear ? 38 : 24;
  const swing = p.swing > 0 ? Math.sin((0.18 - p.swing) / 0.18 * Math.PI) * 10 : 0;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + Math.cos(p.aim) * (reach + swing), handY + Math.sin(p.aim) * (reach + swing)); ctx.stroke();
  if (state.inventory.spear) { ctx.fillStyle = '#e8edf2'; ctx.beginPath(); ctx.moveTo(handX + Math.cos(p.aim) * (reach + 10), handY + Math.sin(p.aim) * (reach + 10)); ctx.lineTo(handX + Math.cos(p.aim + 0.35) * reach, handY + Math.sin(p.aim + 0.35) * reach); ctx.lineTo(handX + Math.cos(p.aim - 0.35) * reach, handY + Math.sin(p.aim - 0.35) * reach); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

function drawLighting(ctx, state) {
  const day = daylightAt(state.timeOfDay);
  const alpha = clamp(0.62 - day.light * 0.58, 0.02, 0.58);
  ctx.fillStyle = `rgba(8,12,34,${alpha})`; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, color) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  glow(state.player.x - state.camera.x, state.player.y - state.camera.y, day.isNight ? 150 : 70, 'rgba(255,220,150,0.20)');
  for (const s of state.structures) {
    if (s.type === 'campfire') glow(s.x - state.camera.x, s.y - state.camera.y, 230, 'rgba(255,160,70,0.34)');
    if (s.type === 'torch') glow(s.x - state.camera.x, s.y - state.camera.y, 145, 'rgba(255,190,90,0.28)');
  }
  ctx.restore();
  const v = ctx.createRadialGradient(640, 360, 260, 640, 360, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawGhost(ctx, state) {
  if (!state.mouse || state.gameOver) return;
  const type = state.selectedBuild;
  if (!['campfire', 'wall', 'torch', 'leanto'].includes(type)) return;
  const x = state.mouse.worldX - state.camera.x, y = state.mouse.worldY - state.camera.y;
  const problem = placementProblem(state, type, state.mouse.worldX, state.mouse.worldY);
  ctx.save(); ctx.globalAlpha = 0.62;
  ctx.strokeStyle = problem ? '#ff8a7a' : '#b7f7c5'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(x, y, type === 'leanto' ? 34 : 22, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]); ctx.fillStyle = problem ? 'rgba(255,120,100,0.18)' : 'rgba(140,255,170,0.18)'; ctx.fill();
  ctx.restore();
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawTerrain(ctx, state);
  const sorted = [
    ...state.resources.map((r) => ({ y: r.y, draw: () => drawResource(ctx, state, r) })),
    ...state.structures.map((s) => ({ y: s.y + 8, draw: () => drawStructure(ctx, state, s) })),
    ...state.enemies.map((e) => ({ y: e.y + 10, draw: () => drawEnemy(ctx, state, e) })),
    { y: state.player.y + 12, draw: () => drawPlayer(ctx, state) },
  ].sort((a, b) => a.y - b.y);
  for (const item of sorted) item.draw();
  for (const p of state.particles) {
    const x = p.x - state.camera.x, y = p.y - state.camera.y;
    circle(ctx, x, y, p.kind === 'hit' ? 4 : p.kind === 'firefly' ? 2.4 : 3, p.kind === 'hit' ? 'rgba(255,170,80,0.95)' : p.kind === 'firefly' ? 'rgba(255,240,160,0.85)' : 'rgba(190,220,130,0.55)');
  }
  drawGhost(ctx, state);
  drawLighting(ctx, state);
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.fillStyle = f.color; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3;
    const x = f.x - state.camera.x, y = f.y - state.camera.y;
    ctx.strokeText(f.text, x, y); ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5;
  const mx = state.mouse.x, my = state.mouse.y;
  ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx - 13, my); ctx.lineTo(mx - 5, my); ctx.moveTo(mx + 5, my); ctx.lineTo(mx + 13, my); ctx.stroke();
}
