import { BUILDABLES, ITEMS, RESOURCE_DEFS, TOOLS, distance } from './config.js';

export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([item, n]) => (inventory[item] || 0) >= n);
}

export function spend(inventory, cost) {
  if (!canAfford(inventory, cost)) return false;
  for (const [item, n] of Object.entries(cost)) inventory[item] -= n;
  return true;
}

export function addFloater(state, x, y, text, color = '#fff3c4') {
  state.floaters.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
}

export function gatherResource(state, resource) {
  if (!resource || resource.hp <= 0) return false;
  const def = RESOURCE_DEFS[resource.type];
  const power = state.inventory.axe ? 2 : 1;
  resource.hp -= power;
  const gained = resource.hp <= 0 ? def.amount + (state.inventory.axe ? 1 : 0) : 1;
  state.inventory[def.item] += gained;
  state.stats.gathered += gained;
  addFloater(state, resource.x, resource.y - 34, `+${gained} ${ITEMS[def.item].label}`, ITEMS[def.item].color);
  state.message = `${def.label} gathered.`;
  if (resource.hp <= 0) resource.respawn = 18;
  return true;
}

export function eatBerry(state) {
  if (state.inventory.berry <= 0) {
    state.message = 'No berries. Find a berry bush.';
    return false;
  }
  state.inventory.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 24);
  state.player.health = Math.min(100, state.player.health + 4);
  addFloater(state, state.player.x, state.player.y - 42, '+24 Hunger', '#ffb3c2');
  state.message = 'Berries eaten.';
  return true;
}

export function craftTool(state, toolId) {
  const tool = TOOLS.find((t) => t.id === toolId);
  if (!tool) return false;
  if (state.inventory[toolId]) {
    state.message = `${tool.name} already crafted.`;
    return false;
  }
  if (!spend(state.inventory, tool.cost)) {
    state.message = `Need ${tool.name} materials.`;
    return false;
  }
  state.inventory[toolId] = true;
  state.stats.crafted += 1;
  state.message = `${tool.name} crafted.`;
  addFloater(state, state.player.x, state.player.y - 48, tool.name, '#ffe9a8');
  return true;
}

export function placementProblem(state, type, x, y) {
  const build = BUILDABLES.find((b) => b.id === type);
  if (!build) return 'Unknown build';
  if (!canAfford(state.inventory, build.cost)) return `Need materials for ${build.name}`;
  if (distance(state.player, { x, y }) > 190) return 'Too far to build';
  if (state.resources.some((r) => r.hp > 0 && Math.hypot(r.x - x, r.y - y) < r.r + build.radius)) return 'Blocked by nature';
  if (state.structures.some((s) => Math.hypot(s.x - x, s.y - y) < s.r + build.radius)) return 'Blocked by a structure';
  return '';
}

export function placeStructure(state, type, x, y) {
  const problem = placementProblem(state, type, x, y);
  if (problem) {
    state.message = problem;
    return false;
  }
  const build = BUILDABLES.find((b) => b.id === type);
  spend(state.inventory, build.cost);
  state.structures.push({ id: state.nextId++, type, x, y, r: build.radius, hp: type === 'wall' ? 80 : 55 });
  state.stats.built += 1;
  state.message = `${build.name} built.`;
  addFloater(state, x, y - 38, build.name, '#d9f99d');
  return true;
}

export function objectiveFor(state) {
  const inv = state.inventory;
  const hasFire = state.structures.some((s) => s.type === 'campfire');
  const hasShelter = state.structures.some((s) => s.type === 'leanto');
  if (!hasFire && inv.wood < 3) return 'Gather 3 wood and 2 stone before dusk.';
  if (!hasFire) return 'Build a campfire: press 1, then click nearby.';
  if (!inv.spear && state.day === 1) return 'Craft a spear or raise thorn walls.';
  if (!hasShelter) return 'Build a lean-to and keep the fire lit.';
  return `Survive night ${state.day}. Spend berries and walls wisely.`;
}
