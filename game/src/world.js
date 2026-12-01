import { RESOURCE_DEFS, WORLD, clamp } from './config.js';

export function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function daylightAt(timeOfDay) {
  const t = ((timeOfDay % 1) + 1) % 1;
  const sun = Math.sin((t - 0.25) * Math.PI * 2);
  const light = clamp(0.18 + Math.max(0, sun) * 0.82, 0.08, 1);
  let label = 'Night';
  if (t >= 0.24 && t < 0.34) label = 'Dawn';
  else if (t >= 0.34 && t < 0.68) label = 'Day';
  else if (t >= 0.68 && t < 0.79) label = 'Dusk';
  return { light, label, isNight: light < 0.34, sun };
}

function addResource(list, type, x, y, id) {
  const def = RESOURCE_DEFS[type];
  list.push({ id, type, x, y, r: def.radius, hp: def.hp, maxHp: def.hp, respawn: 0, sway: (id % 17) * 0.37 });
}

export function createWorld(seed = 7) {
  const rand = mulberry32(seed);
  const resources = [];
  let id = 1;
  const spawn = { x: WORLD.width / 2, y: WORLD.height / 2 };
  addResource(resources, 'tree', spawn.x + 96, spawn.y - 54, id++);
  addResource(resources, 'stone', spawn.x + 158, spawn.y + 62, id++);
  addResource(resources, 'berry', spawn.x - 128, spawn.y + 84, id++);
  addResource(resources, 'fiber', spawn.x + 42, spawn.y + 138, id++);
  addResource(resources, 'tree', spawn.x - 190, spawn.y - 96, id++);
  addResource(resources, 'stone', spawn.x - 74, spawn.y - 168, id++);

  const scatter = (type, count, minX, maxX, minY, maxY) => {
    for (let i = 0; i < count; i++) {
      const x = minX + rand() * (maxX - minX);
      const y = minY + rand() * (maxY - minY);
      if (Math.hypot(x - spawn.x, y - spawn.y) < 120) continue;
      if (Math.hypot((x - 1810) / 260, (y - 430) / 150) < 1) continue;
      addResource(resources, type, x, y, id++);
    }
  };
  scatter('tree', 74, 70, WORLD.width - 70, 70, WORLD.height - 70);
  scatter('stone', 38, 80, WORLD.width - 80, 80, WORLD.height - 80);
  scatter('berry', 30, 90, WORLD.width - 90, 90, WORLD.height - 90);
  scatter('fiber', 36, 90, WORLD.width - 90, 90, WORLD.height - 90);

  const decor = [];
  for (let i = 0; i < 980; i++) {
    const roll = rand();
    const kind = roll > 0.90 ? 'flower' : roll > 0.80 ? 'pebble' : roll > 0.62 ? 'tuft' : 'grass';
    decor.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, kind, s: 0.7 + rand() * 0.9, hue: rand() });
  }
  return { resources, decor, pond: { x: 1810, y: 430, rx: 280, ry: 160 }, spawn };
}

export function tileShade(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}
