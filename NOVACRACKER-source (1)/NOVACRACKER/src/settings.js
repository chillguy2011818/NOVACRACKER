const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  theme: 'amoled',          // pure | amoled | dark | white | custom
  accent: '#ffffff',
  customBg: '#000000',
  customFg: '#ffffff',
  perf: 'balanced',         // low | balanced | ultra
  anim: true,
  animSpeed: 1,
  intensity: 50,
  hover: true,
  startup: true,
  bgEffect: true,
  sidebarWidth: 240,
  compact: false,
  radius: 12,
  transparency: 0,
  font: 'system',           // system | mono | serif | geometric
  spacing: 100
};

let cache = null;
const file = () => path.join(app.getPath('userData'), 'settings.json');

function load() {
  if (cache) return cache;
  try { cache = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; }
  catch { cache = { ...DEFAULTS }; }
  return cache;
}
function save(partial) {
  cache = { ...load(), ...partial };
  try { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(file(), JSON.stringify(cache, null, 2)); }
  catch (e) { console.error('settings save failed', e); }
  return cache;
}
function reset() { cache = { ...DEFAULTS }; save({}); return cache; }
module.exports = { load, save, reset, DEFAULTS };
