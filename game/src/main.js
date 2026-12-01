import { DAY_SECONDS, PLAYER_RADIUS, VIEW, WORLD, clamp } from './config.js';
import { craftTool, eatBerry, gatherResource, placeStructure } from './crafting.js';
import { attack, nearestEnemy, nearestResource, spawnEnemy, updateEnemies, updatePlayer, updateWorldTimers } from './entities.js';
import { buildHud, updateHud } from './hud.js';
import { createInput } from './input.js';
import { drawGame } from './render.js';
import { createWorld, daylightAt, mulberry32 } from './world.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

function createState() {
  const world = createWorld(seed);
  const state = {
    seed, rand: mulberry32(seed + 99), world, resources: world.resources, structures: [], enemies: [], particles: [], floaters: [],
    player: { x: world.spawn.x, y: world.spawn.y, r: PLAYER_RADIUS, health: 100, hunger: 82, stamina: 100, face: 1, aim: -0.3, attackCd: 0, hurtCd: 0, swing: 0 },
    inventory: { wood: 0, stone: 0, berry: 1, fiber: 0, axe: false, spear: false },
    camera: { x: 0, y: 0 }, mouse: { x: 760, y: 330, worldX: world.spawn.x + 120, worldY: world.spawn.y - 30 },
    time: 0, timeOfDay: 0.36, day: 1, spawnTimer: 7, nextId: 1000, selectedBuild: 'campfire', message: 'Gather before dusk.',
    stats: { gathered: 0, built: 0, crafted: 0, repelled: 0 }, paused: false, gameOver: false, frozen: false,
  };
  return state;
}

let state = createState();

function updateCamera() {
  const off = state.camOffset || { x: 0, y: 0 };
  state.camera.x = clamp(state.player.x - VIEW.width / 2 + off.x, 0, WORLD.width - VIEW.width);
  state.camera.y = clamp(state.player.y - VIEW.height / 2 + off.y, 0, WORLD.height - VIEW.height);
  state.mouse.worldX = state.camera.x + state.mouse.x;
  state.mouse.worldY = state.camera.y + state.mouse.y;
}

function addStructure(type, dx, dy) {
  state.structures.push({ id: state.nextId++, type, x: state.player.x + dx, y: state.player.y + dy, r: type === 'leanto' ? 34 : type === 'campfire' ? 24 : type === 'wall' ? 20 : 13, hp: 80 });
  state.stats.built += 1;
}

function setupShot(name) {
  state.frozen = true;
  state.inventory = { wood: 6, stone: 3, berry: 5, fiber: 2, axe: true, spear: true };
  state.stats = { gathered: 12, built: 0, crafted: 2, repelled: 0 };
  state.player.health = 88; state.player.hunger = 64; state.player.stamina = 76; state.player.swing = 0.12;
  state.mouse.x = 760; state.mouse.y = 330;
  if (name === 'cover') {
    state.camOffset = { x: -80, y: 46 };
    state.timeOfDay = 0.43; state.message = 'Camp ready. Keep the fire between you and the trees.';
    addStructure('campfire', 92, 58); addStructure('wall', 186, -34); addStructure('wall', 186, 16); addStructure('torch', -112, 82);
    spawnEnemy(state, 'thornmaw', state.player.x + 108, state.player.y - 18);
    state.enemies[0].hp = 44; state.enemies[0].flash = 0.12; state.player.aim = Math.atan2(-18, 108); state.player.walkPhase = 1.2;
    for (let i = 0; i < 8; i++) state.particles.push({ x: state.player.x + 94 + i * 3, y: state.player.y - 22 + (i % 3) * 7, vx: 18 + i * 4, vy: -8 + i, life: 0.7, kind: 'hit' });
    for (let i = 0; i < 7; i++) state.particles.push({ x: state.player.x + 78 + i * 4, y: state.player.y + 34 - i * 5, vx: 4, vy: -22 - i * 3, life: 0.9, kind: 'ember' });
    for (let i = 0; i < 6; i++) state.particles.push({ x: state.player.x - 180 + i * 52, y: state.player.y - 120 + (i % 3) * 44, vx: 14, vy: 6, life: 2.2, kind: 'leaf' });
    state.floaters.push({ x: state.player.x + 30, y: state.player.y - 88, text: '+3 Wood', color: '#ffd9a0', life: 1, maxLife: 1 });
    state.floaters.push({ x: state.player.x + 158, y: state.player.y - 44, text: '-34', color: '#ffd166', life: 1, maxLife: 1 });
  } else if (name === 'gather') {
    state.camOffset = { x: 70, y: -36 };
    state.player.x = state.world.pond.x - 470; state.player.y = state.world.pond.y + 250;
    state.inventory = { wood: 9, stone: 4, berry: 7, fiber: 6, axe: true, spear: true };
    state.stats = { gathered: 19, built: 0, crafted: 2, repelled: 0 };
    state.timeOfDay = 0.72; state.message = 'Dusk: finish the wall, then eat before dark.';
    state.selectedBuild = 'wall'; state.mouse.x = 790; state.mouse.y = 330; state.player.swing = 0;
    addStructure('campfire', 126, 54); addStructure('leanto', -170, -66); addStructure('wall', 206, -28); addStructure('wall', 206, 22); addStructure('torch', -96, 84);
    spawnEnemy(state, 'thornmaw', state.player.x + 262, state.player.y - 76);
    state.player.walkPhase = 2.6;
    for (let i = 0; i < 6; i++) state.particles.push({ x: state.player.x + 112 + i * 4, y: state.player.y + 36 - i * 5, vx: 3, vy: -20 - i * 3, life: 0.9, kind: 'ember' });
    for (let i = 0; i < 5; i++) state.particles.push({ x: state.player.x - 140 + i * 64, y: state.player.y - 90 + (i % 2) * 52, vx: 12, vy: 5, life: 2.2, kind: 'leaf' });
    state.floaters.push({ x: state.player.x + 172, y: state.player.y - 142, text: '+2 Berries', color: '#ffb3c2', life: 1, maxLife: 1 });
    state.floaters.push({ x: state.player.x - 74, y: state.player.y - 54, text: '+2 Wood', color: '#ffd9a0', life: 1, maxLife: 1 });
  } else if (name === 'night') {
    state.camOffset = { x: -46, y: -54 };
    state.inventory = { wood: 2, stone: 1, berry: 1, fiber: 0, axe: true, spear: true };
    state.stats = { gathered: 29, built: 0, crafted: 2, repelled: 5 };
    state.timeOfDay = 0.94; state.player.health = 58; state.player.hunger = 24; state.message = 'Night: stay in the firelight and strike at the edge.';
    addStructure('campfire', 86, 54); addStructure('leanto', -176, -70); addStructure('wall', 178, -58); addStructure('wall', 178, -8); addStructure('wall', 178, 42); addStructure('torch', 132, -124); addStructure('torch', -118, 84);
    spawnEnemy(state, 'thornmaw', state.player.x + 112, state.player.y - 8);
    spawnEnemy(state, 'thornmaw', state.player.x + 232, state.player.y - 8);
    spawnEnemy(state, 'mite', state.player.x - 196, state.player.y + 128);
    state.enemies[0].hp = 30; state.enemies[0].flash = 0.12; state.player.aim = Math.atan2(-8, 112); state.player.walkPhase = 0.7;
    for (let i = 0; i < 9; i++) state.particles.push({ x: state.player.x + 98 + i * 3, y: state.player.y - 14 + (i % 3) * 7, vx: 20 + i * 4, vy: -9 + i, life: 0.7, kind: 'hit' });
    for (let i = 0; i < 8; i++) state.particles.push({ x: state.player.x + 72 + i * 4, y: state.player.y + 38 - i * 5, vx: 3, vy: -22 - i * 3, life: 0.9, kind: 'ember' });
    for (let i = 0; i < 10; i++) state.particles.push({ x: state.player.x - 260 + i * 56, y: state.player.y - 150 + (i % 4) * 62, vx: 6, vy: -3, life: 2.4, kind: 'firefly' });
    state.floaters.push({ x: state.player.x + 116, y: state.player.y - 56, text: '-34', color: '#ffd166', life: 1, maxLife: 1 });
  } else if (name === 'dawn') {
    state.camOffset = { x: 64, y: 58 };
    state.player.x = state.world.spawn.x + 210; state.player.y = state.world.spawn.y + 130;
    state.inventory = { wood: 5, stone: 2, berry: 3, fiber: 4, axe: true, spear: true };
    state.stats = { gathered: 36, built: 0, crafted: 2, repelled: 8 };
    state.timeOfDay = 0.28; state.day = 2; state.player.health = 81; state.player.hunger = 52; state.player.swing = 0; state.message = 'Dawn: you survived. Gather again before the next night.';
    addStructure('campfire', -86, 72); addStructure('leanto', -190, -58); addStructure('wall', 132, -42); addStructure('wall', 132, 8); addStructure('wall', 132, 58); addStructure('torch', 74, -104); addStructure('torch', -118, 92);
    spawnEnemy(state, 'thornmaw', state.player.x + 372, state.player.y - 150);
    state.player.walkPhase = 1.9;
    for (let i = 0; i < 5; i++) state.particles.push({ x: state.player.x - 100 + i * 4, y: state.player.y + 54 - i * 5, vx: 3, vy: -18 - i * 3, life: 0.9, kind: 'ember' });
    for (let i = 0; i < 6; i++) state.particles.push({ x: state.player.x - 200 + i * 58, y: state.player.y - 110 + (i % 3) * 48, vx: 12, vy: 5, life: 2.2, kind: 'leaf' });
    state.floaters.push({ x: state.player.x - 86, y: state.player.y - 18, text: 'Survived', color: '#b7f7c5', life: 1, maxLife: 1 });
  }
  updateCamera();
}

if (shot) setupShot(shot);

const els = buildHud(document, (id) => selectBuild(id));

function selectBuild(id) {
  state.selectedBuild = id;
  state.message = `${id === 'axe' || id === 'spear' ? 'Press C or click to craft' : 'Right-click nearby to build'}: ${id}.`;
}

function gather() {
  const resource = nearestResource(state);
  if (resource) gatherResource(state, resource);
  else state.message = 'Move close to a pine, stone, berry bush, or reeds.';
}

function placeSelected() {
  updateCamera();
  if (state.selectedBuild === 'axe' || state.selectedBuild === 'spear') craftTool(state, state.selectedBuild);
  else placeStructure(state, state.selectedBuild, state.mouse.worldX, state.mouse.worldY);
}

function primary() {
  updateCamera();
  const enemy = nearestEnemy(state, 130);
  const resource = nearestResource(state, 96);
  if (enemy && Math.hypot(enemy.x - state.mouse.worldX, enemy.y - state.mouse.worldY) < 120) attack(state);
  else if (resource) gatherResource(state, resource);
  else if (!attack(state)) placeSelected();
}

function restart() {
  state = createState();
  window.__gameState = state;
  state.message = 'A new morning in Emberfall Hollow.';
}

const input = createInput(canvas, {
  selectBuild, gather, attack: () => attack(state), eat: () => eatBerry(state), craftSelected: () => craftTool(state, state.selectedBuild),
  placeSelected, primary, togglePause: () => { state.paused = !state.paused; }, restart,
});
state.mouse = input.mouse;
document.querySelector('#restart').addEventListener('click', restart);
window.__gameState = state;

function advanceClock(dt) {
  const before = daylightAt(state.timeOfDay);
  state.timeOfDay += dt / DAY_SECONDS;
  if (state.timeOfDay >= 1) { state.timeOfDay -= 1; state.day += 1; state.message = `Day ${state.day}. The hollow breathes again.`; }
  const after = daylightAt(state.timeOfDay);
  if (!before.isNight && after.isNight) state.message = 'Night falls. Firelight is safety.';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
  last = now;
  state.mouse = input.mouse;
  updateCamera();
  if (!state.paused && !state.gameOver && !state.frozen) {
    state.time += dt;
    advanceClock(dt);
    updatePlayer(state, dt, input);
    updateEnemies(state, dt);
    updateWorldTimers(state, dt);
  } else if (state.frozen) {
    state.time += dt * 0.25;
  }
  updateCamera();
  drawGame(ctx, state);
  updateHud(els, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
