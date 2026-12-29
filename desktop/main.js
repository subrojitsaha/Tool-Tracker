// The Windows arrow: one small always-on-top window that grows into the list and shrinks back.
const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, nativeImage, screen, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const ARROW = { width: 52, height: 96 };   // folded, matches .mini #tab in docs/style.css
const PANEL = { width: 380, height: 620 }; // open
const SHORTCUT = 'Control+Shift+Space';
const PAGE = app.isPackaged ? path.join(process.resourcesPath, 'docs') : path.join(__dirname, '..', 'docs');

let win, tray, open = false;
const spotFile = () => path.join(app.getPath('userData'), 'spot.json');

/** Where the top right corner sits. By default just below the title bar, so it never covers a window's close button. */
function spot() {
  try {
    const s = JSON.parse(fs.readFileSync(spotFile(), 'utf8'));
    const { bounds: b } = screen.getDisplayNearestPoint({ x: s.right - 10, y: s.top });
    if (s.right - 10 >= b.x && s.right <= b.x + b.width && s.top >= b.y && s.top < b.y + b.height - 40) return s;
  } catch {}
  const a = screen.getPrimaryDisplay().workArea;
  return { right: a.x + a.width, top: a.y + 72 };
}

function place({ right, top }) {
  const a = screen.getDisplayNearestPoint({ x: right - 10, y: top }).workArea;
  const size = open ? { width: PANEL.width, height: Math.min(PANEL.height, Math.max(320, a.y + a.height - top - 8)) } : ARROW;
  win.setBounds({ x: right - size.width, y: top, ...size });
}

function fold(next) {
  const b = win.getBounds();
  const at = { right: b.x + b.width, top: b.y };
  open = next;
  // Grow before showing the list, and hide the list before shrinking, so it is never seen squashed.
  if (open) { place(at); win.webContents.send('folded', true); win.show(); win.focus(); }
  else { win.webContents.send('folded', false); setTimeout(() => place(at), 30); }
}

function create() {
  const at = spot();
  win = new BrowserWindow({
    ...ARROW, x: at.right - ARROW.width, y: at.top,
    frame: false, transparent: true, resizable: false, maximizable: false, fullscreenable: false,
    alwaysOnTop: true, skipTaskbar: true, hasShadow: false, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.setAlwaysOnTop(true, 'floating');
  win.loadFile(path.join(PAGE, 'index.html'));
  win.once('ready-to-show', () => { place(at); win.showInactive(); });
  win.on('moved', () => {
    const b = win.getBounds();
    fs.writeFile(spotFile(), JSON.stringify({ right: b.x + b.width, top: b.y }), () => {});
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

function menu() {
  const login = app.isPackaged ? [{
    label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
    click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }),
  }] : [];
  return Menu.buildFromTemplate([
    { label: 'Open or fold', accelerator: SHORTCUT, click: () => fold(!open) },
    { label: 'Move back to the corner', click: () => { fs.rmSync(spotFile(), { force: true }); place(spot()); } },
    ...login, { type: 'separator' }, { label: 'Quit', click: () => app.quit() },
  ]);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => fold(true));
  app.whenReady().then(() => {
    create();
    ipcMain.on('fold', (_e, next) => fold(next));
    if (!globalShortcut.register(SHORTCUT, () => fold(!open))) console.warn(`${SHORTCUT} is taken by another app`);
    tray = new Tray(nativeImage.createFromPath(path.join(PAGE, 'icon-180.png')).resize({ width: 16, height: 16 }));
    tray.setToolTip('Day tasks');
    tray.setContextMenu(menu());
    tray.on('click', () => fold(!open));
  });
  app.on('window-all-closed', () => app.quit());
}
