import { BUILDABLES, TOOLS } from './config.js';

export function createInput(canvas, actions) {
  const input = { keys: new Set(), mouse: { x: 640, y: 360, worldX: 0, worldY: 0, down: false } };
  const selectByKey = (key) => {
    const def = [...BUILDABLES, ...TOOLS].find((b) => b.key === key);
    if (def) actions.selectBuild(def.id);
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    input.keys.add(key);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    selectByKey(key);
    if (key === 'e') actions.gather();
    if (key === ' ') actions.attack();
    if (key === 'f') actions.eat();
    if (key === 'c') actions.craftSelected();
    if (key === 'p') actions.togglePause();
    if (key === 'r') actions.restart();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse.down = true;
    if (event.button === 2) actions.placeSelected();
    else actions.primary();
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}
