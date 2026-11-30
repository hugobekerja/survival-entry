import { BUILDABLES, ITEMS, TOOLS, costText } from './config.js';
import { canAfford, objectiveFor } from './crafting.js';
import { daylightAt } from './world.js';

export function buildHud(documentRef, onSelect) {
  const inventory = documentRef.querySelector('#inventory');
  inventory.innerHTML = Object.entries(ITEMS).map(([id, item]) => `
    <div class="slot" data-item="${id}"><span class="slot-icon" style="color:${item.color}">${item.icon}</span><span class="slot-label">${item.label}</span><strong class="slot-count">0</strong></div>`).join('');
  const menu = documentRef.querySelector('#build-menu');
  const buttons = [...BUILDABLES, ...TOOLS].map((b) => `
    <button class="build-btn" data-build="${b.id}" title="${b.desc}"><span><b>${b.key}</b> ${b.name}</span><small>${costText(b.cost)}</small></button>`).join('');
  menu.innerHTML = `<div class="panel-title">Build & craft</div>${buttons}`;
  menu.querySelectorAll('[data-build]').forEach((btn) => btn.addEventListener('click', () => onSelect(btn.dataset.build)));
  return {
    health: documentRef.querySelector('#health-bar'), hunger: documentRef.querySelector('#hunger-bar'), stamina: documentRef.querySelector('#stamina-bar'),
    healthText: documentRef.querySelector('#health-text'), hungerText: documentRef.querySelector('#hunger-text'),
    day: documentRef.querySelector('#day-label'), objective: documentRef.querySelector('#objective'), message: documentRef.querySelector('#message'),
    stats: documentRef.querySelector('#stats'), slots: [...inventory.querySelectorAll('.slot')], buttons: [...menu.querySelectorAll('[data-build]')],
    gameOver: documentRef.querySelector('#game-over'), finalStats: documentRef.querySelector('#final-stats'), status: documentRef.querySelector('#status'),
  };
}

export function updateHud(els, state) {
  const p = state.player;
  els.health.style.width = `${p.health}%`; els.hunger.style.width = `${p.hunger}%`; els.stamina.style.width = `${p.stamina}%`;
  els.healthText.textContent = `Health ${Math.ceil(p.health)}`;
  els.hungerText.textContent = `Hunger ${Math.ceil(p.hunger)}`;
  const day = daylightAt(state.timeOfDay);
  els.day.textContent = `Day ${state.day} · ${day.label}`;
  els.objective.textContent = objectiveFor(state);
  els.message.textContent = state.paused ? 'Paused — press P to resume' : state.message;
  els.stats.textContent = `Gathered ${state.stats.gathered} · Built ${state.stats.built} · Repelled ${state.stats.repelled}`;
  for (const slot of els.slots) {
    const id = slot.dataset.item;
    const count = slot.querySelector('.slot-count');
    count.textContent = typeof state.inventory[id] === 'boolean' ? (state.inventory[id] ? '✓' : '—') : state.inventory[id];
    slot.classList.toggle('owned', state.inventory[id] === true);
  }
  for (const btn of els.buttons) {
    const def = [...BUILDABLES, ...TOOLS].find((b) => b.id === btn.dataset.build);
    btn.classList.toggle('selected', state.selectedBuild === def.id);
    btn.classList.toggle('cant', !canAfford(state.inventory, def.cost) && !state.inventory[def.id]);
    btn.classList.toggle('owned', state.inventory[def.id] === true);
  }
  els.gameOver.hidden = !state.gameOver;
  if (state.gameOver) els.finalStats.textContent = `Survived to day ${state.day}. Gathered ${state.stats.gathered}, built ${state.stats.built}, repelled ${state.stats.repelled}.`;
  els.status.textContent = `${els.day.textContent}. ${els.objective.textContent}`;
}
