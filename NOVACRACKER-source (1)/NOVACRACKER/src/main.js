const { app, BrowserWindow, WebContentsView, ipcMain, shell, session, dialog } = require('electron');
const path = require('path');
const settings = require('./settings');
const { buildCSS } = require('./theme');
const { isAuthUrl } = require('./auth');

const BAR_H = 36;
const HOME = 'https://www.youtube.com/';
const ALLOWED = /(^|\.)(youtube\.com|youtu\.be|google\.com|googleusercontent\.com|gstatic\.com|ytimg\.com|ggpht\.com|googlevideo\.com|youtube-nocookie\.com|accounts\.google\.com)$/i;

let win, bar, yt, splash, settingsWin;
let cssKey = null;
let fullscreenHTML = false;

if (!app.requestSingleInstanceLock()) { app.quit(); }
else app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// Reduce GPU/CPU load on low-end machines
app.commandLine.appendSwitch('enable-features', 'CanvasOopRasterization');
app.commandLine.appendSwitch('disable-background-timer-throttling', 'false');

function isAllowed(url) {
  try { const u = new URL(url); return u.protocol === 'https:' && ALLOWED.test(u.hostname); }
  catch { return false; }
}


let authPromptOpen = false;
async function handleAuth(url) {
  if (authPromptOpen) return;
  authPromptOpen = true;
  try {
    const r = await dialog.showMessageBox(win, {
      type: 'info', title: 'Sign in to Google', buttons: ['Open YouTube in my browser', 'Cancel'], defaultId: 0, cancelId: 1,
      message: 'Google does not allow sign-in inside embedded apps.',
      detail: 'NOVACRACKER never handles your Google password. You can sign in and use your account in your default browser. ' +
              'Signing in here is not supported by Google, so account features (subscriptions, history, recommendations) are unavailable in this window.'
    });
    if (r.response === 0) shell.openExternal(HOME);
  } finally { authPromptOpen = false; }
}

function layout() {
  if (!win) return;
  const [w, h] = win.getContentSize();
  const barH = fullscreenHTML || win.isFullScreen() ? 0 : BAR_H;
  bar.setBounds({ x: 0, y: 0, width: w, height: barH });
  yt.setBounds({ x: 0, y: barH, width: w, height: h - barH });
}

async function applyTheme() {
  if (!yt || yt.webContents.isDestroyed()) return;
  const s = settings.load();
  try {
    if (cssKey) { await yt.webContents.removeInsertedCSS(cssKey).catch(() => {}); cssKey = null; }
    cssKey = await yt.webContents.insertCSS(buildCSS(s));
  } catch (e) { console.error('applyTheme', e); }
  const dark = s.theme !== 'white';
  // Best-effort: ask YouTube itself for its dark/light mode so native widgets match
  try {
    await session.fromPartition('persist:youtube').cookies.set({
      url: HOME, name: 'PREF', value: dark ? 'f6=400&tz=UTC' : 'f6=80000&tz=UTC', domain: '.youtube.com', path: '/', secure: true,
      expirationDate: Math.floor(Date.now() / 1000) + 31536000
    });
  } catch {}
  const bg = s.theme === 'white' ? '#ffffff' : s.theme === 'custom' ? s.customBg : s.theme === 'dark' ? '#151515' : '#000000';
  const fg = s.theme === 'white' ? '#000000' : s.theme === 'custom' ? s.customFg : '#ffffff';
  try { win.setTitleBarOverlay({ color: bg, symbolColor: fg, height: BAR_H }); } catch {}
  win.setBackgroundColor(bg);
  if (bar && !bar.webContents.isDestroyed()) bar.webContents.send('settings:changed', s);
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('settings:changed', s);
}

function setActivityClass(cls, on) {
  if (!yt || yt.webContents.isDestroyed()) return;
  yt.webContents.executeJavaScript(`document.documentElement.classList.toggle('${cls}', ${on})`).catch(() => {});
}

function createSplash(s) {
  splash = new BrowserWindow({ width: 520, height: 320, frame: false, resizable: false, transparent: false, backgroundColor: '#000000', show: false, alwaysOnTop: true, skipTaskbar: true, icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  splash.loadFile(path.join(__dirname, 'splash.html'), { query: { anim: s.startup && s.anim && s.perf !== 'low' ? '1' : '0' } });
  splash.once('ready-to-show', () => splash.show());
}

function createMain() {
  const s = settings.load();
  win = new BrowserWindow({
    width: 1360, height: 820, minWidth: 900, minHeight: 600, show: false,
    backgroundColor: '#000000', title: 'NOVACRACKER',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#000000', symbolColor: '#ffffff', height: BAR_H }
  });
  win.setMenuBarVisibility(false);

  bar = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  yt = new WebContentsView({ webPreferences: { partition: 'persist:youtube', contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false, backgroundThrottling: true } });
  win.contentView.addChildView(yt);
  win.contentView.addChildView(bar);
  bar.webContents.loadFile(path.join(__dirname, 'bar.html'));
  yt.setBackgroundColor('#000000');

  const wc = yt.webContents;
  wc.setWindowOpenHandler(({ url }) => {
    if (isAuthUrl(url)) { handleAuth(url); return { action: 'deny' }; }
    if (isAllowed(url)) { wc.loadURL(url); } else if (/^https?:/i.test(url)) { shell.openExternal(url); }
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => { if (isAuthUrl(url)) { e.preventDefault(); handleAuth(url); return; } if (!isAllowed(url)) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  wc.on('will-redirect', (e, url) => { if (isAuthUrl(url)) { e.preventDefault(); handleAuth(url); } });
  wc.on('did-start-navigation', () => applyTheme());
  wc.on('dom-ready', applyTheme);
  wc.on('did-navigate-in-page', applyTheme);
  wc.on('enter-html-full-screen', () => { fullscreenHTML = true; win.setFullScreen(true); layout(); });
  wc.on('leave-html-full-screen', () => { fullscreenHTML = false; win.setFullScreen(false); layout(); });
  wc.on('did-fail-load', (_e, code, desc, url, isMain) => {
    if (isMain && code !== -3) wc.loadFile(path.join(__dirname, 'offline.html'), { query: { u: HOME, d: desc } });
  });
  wc.on('render-process-gone', () => wc.reload());

  let shown = false;
  const started = Date.now();
  const reveal = () => {
    if (shown) return; shown = true;
    const wait = Math.max(0, (s.startup && s.anim && s.perf !== 'low' ? 2200 : 400) - (Date.now() - started));
    setTimeout(() => { if (splash && !splash.isDestroyed()) splash.close(); win.show(); win.focus(); layout(); }, wait);
  };
  wc.once('did-finish-load', reveal);
  setTimeout(reveal, 12000);

  win.on('resize', layout);
  win.on('maximize', layout); win.on('unmaximize', layout);
  win.on('enter-full-screen', layout); win.on('leave-full-screen', layout);
  win.on('blur', () => setActivityClass('nc-paused', true));
  win.on('focus', () => { setActivityClass('nc-paused', false); setActivityClass('nc-min', false); });
  win.on('minimize', () => setActivityClass('nc-min', true));
  win.on('restore', () => setActivityClass('nc-min', false));
  win.on('closed', () => { win = null; app.quit(); });

  layout();
  wc.loadURL(HOME);
}

function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({ width: 560, height: 700, parent: win, modal: true, frame: false, resizable: false, show: false, backgroundColor: '#000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  settingsWin.loadFile(path.join(__dirname, 'settings.html'));
  settingsWin.once('ready-to-show', () => settingsWin.show());
  settingsWin.on('closed', () => { settingsWin = null; });
}

ipcMain.handle('settings:get', () => settings.load());
ipcMain.handle('settings:set', (_e, p) => { const s = settings.save(p); applyTheme(); return s; });
ipcMain.handle('settings:reset', () => { const s = settings.reset(); applyTheme(); return s; });
ipcMain.on('settings:open', openSettings);
ipcMain.on('settings:close', () => { if (settingsWin && !settingsWin.isDestroyed()) settingsWin.close(); });
ipcMain.on('nav', (_e, cmd) => {
  const wc = yt.webContents;
  if (cmd === 'back' && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
  else if (cmd === 'forward' && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
  else if (cmd === 'reload') wc.reload();
  else if (cmd === 'home') wc.loadURL(HOME);
  else if (cmd === 'fullscreen') win.setFullScreen(!win.isFullScreen());
});

process.on('uncaughtException', (err) => { try { dialog.showErrorBox('NOVACRACKER', String(err && err.message || err)); } catch {} });

app.whenReady().then(() => {
  const s = settings.load();
  createSplash(s);
  createMain();
});
app.on('window-all-closed', () => app.quit());
