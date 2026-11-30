export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1700 };
export const DAY_SECONDS = 150;
export const PLAYER_RADIUS = 18;

export const ITEMS = {
  wood: { label: 'Wood', icon: '▰', color: '#b5793f' },
  stone: { label: 'Stone', icon: '◆', color: '#aeb8c4' },
  berry: { label: 'Berries', icon: '●', color: '#e05a7a' },
  fiber: { label: 'Fiber', icon: '≋', color: '#9cc184' },
  axe: { label: 'Stone Axe', icon: '⌁', color: '#d7c39a' },
  spear: { label: 'Spear', icon: '↑', color: '#f0d48a' },
};

export const BUILDABLES = [
  { id: 'campfire', name: 'Campfire', key: '1', cost: { wood: 3, stone: 2 }, radius: 24, desc: 'Light, warmth, safer nights' },
  { id: 'wall', name: 'Thorn Wall', key: '2', cost: { wood: 2, fiber: 1 }, radius: 20, desc: 'Blocks and slows creatures' },
  { id: 'torch', name: 'Torch Post', key: '3', cost: { wood: 1, fiber: 1 }, radius: 13, desc: 'A small brave light' },
  { id: 'leanto', name: 'Lean-to', key: '4', cost: { wood: 5, fiber: 3 }, radius: 34, desc: 'Rest nearby to recover' },
];

export const TOOLS = [
  { id: 'axe', name: 'Stone Axe', key: '5', cost: { wood: 2, stone: 2 }, desc: 'Gather twice as fast' },
  { id: 'spear', name: 'Spear', key: '6', cost: { wood: 3, stone: 1, fiber: 1 }, desc: 'Longer, stronger strikes' },
];

export const RESOURCE_DEFS = {
  tree: { label: 'Pine', item: 'wood', amount: 2, hp: 3, radius: 22 },
  stone: { label: 'Stone', item: 'stone', amount: 2, hp: 3, radius: 19 },
  berry: { label: 'Berry bush', item: 'berry', amount: 2, hp: 2, radius: 18 },
  fiber: { label: 'Reeds', item: 'fiber', amount: 2, hp: 2, radius: 17 },
};

export function costText(cost) {
  return Object.entries(cost).map(([item, n]) => `${n} ${ITEMS[item].label}`).join(' · ');
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
