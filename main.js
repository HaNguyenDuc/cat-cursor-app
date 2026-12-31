const { app, BrowserWindow, screen, Tray, Menu, nativeImage, globalShortcut, ipcMain, dialog } = require('electron');
const path = require('path');

let catWin = null;
let settingsWin = null;
let tray = null;
let isVisible = true;
let settings = {
  catSize: 64,
  catSpeed: 8,
  showCat: true,
  customCursor: false,
  clickEffect: true,
  autoStart: false,
  dontAskOnClose: false,
  closeAction: 'tray' // 'tray' hoặc 'quit'
};

app.setLoginItemSettings({
  openAtLogin: settings.autoStart,
  path: app.getPath('exe')
});

function createCatWindow() {
  const { width, height } = screen.getPrimaryDisplay().bounds;

  catWin = new BrowserWindow({
    x: 0,
    y: 0,
    width,
    height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    focusable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  catWin.setIgnoreMouseEvents(true, { forward: true });
  catWin.setAlwaysOnTop(true, 'screen-saver');
  catWin.loadFile(path.join(__dirname, 'index.html'));

  setInterval(() => {
    if (!catWin || catWin.isDestroyed() || !isVisible || !settings.showCat) return;
    const cursor = screen.getCursorScreenPoint();
    catWin.webContents.send('cursor-move', cursor);
  }, 16);
}

function createSettingsWindow() {
  if (settingsWin) {
    settingsWin.focus();
    return;
  }

  settingsWin = new BrowserWindow({
    width: 460,
    height: 560,
    resizable: false,
    title: 'Cat Cursor - Cài đặt',
    icon: nativeImage.createFromDataURL('data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#4f46e5"/><path d="M22 42 C12 42, 12 24, 20 24" fill="none" stroke="#fff" stroke-width="4"/><circle cx="34" cy="24" r="12" fill="#fff"/></svg>').toString('base64')),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, 'settings.html'));

  settingsWin.on('close', (e) => {
    if (app.isQuitting) return;
    e.preventDefault();

    if (settings.dontAskOnClose) {
      if (settings.closeAction === 'tray') {
        settingsWin.hide();
      } else {
        app.quit();
      }
    } else {
      settingsWin.webContents.send('show-close-dialog');
    }
  });
}

function createTray() {
  const icon = nativeImage.createFromDataURL(
    'data:image/svg+xml;base64,' +
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
          <circle cx="8" cy="9" r="5" fill="#222"/>
          <polygon points="4,6 6,2 8,6" fill="#222"/>
          <polygon points="8,6 10,2 12,6" fill="#222"/>
          <circle cx="6.5" cy="8.5" r="0.8" fill="#fff"/>
          <circle cx="9.5" cy="8.5" r="0.8" fill="#fff"/>
        </svg>`
      ).toString('base64')
  );

  tray = new Tray(icon);
  tray.setToolTip('Cat Cursor - Bé mèo nhà');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Cài đặt (Settings)',
      click: () => {
        if (settingsWin) settingsWin.show();
        else createSettingsWindow();
      }
    },
    {
      label: 'Ẩn / Hiện mèo (Ctrl+Alt+M)',
      click: () => {
        isVisible = !isVisible;
        if (catWin) {
          if (isVisible && settings.showCat) catWin.show();
          else catWin.hide();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Thoát (Ctrl+Alt+Q)',
      click: () => {
        app.isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    if (settingsWin) settingsWin.show();
    else createSettingsWindow();
  });
}

ipcMain.on('get-settings', (event) => {
  event.returnValue = settings;
});

ipcMain.on('update-settings', (event, newSettings) => {
  settings = { ...settings, ...newSettings };
  if (catWin && !catWin.isDestroyed()) {
    catWin.webContents.send('settings-changed', settings);
  }
  app.setLoginItemSettings({
    openAtLogin: settings.autoStart,
    path: app.getPath('exe')
  });
});

ipcMain.on('handle-close-choice', (event, { action, remember }) => {
  settings.closeAction = action;
  settings.dontAskOnClose = remember;
  if (action === 'tray') {
    if (settingsWin) settingsWin.hide();
  } else {
    app.isQuitting = true;
    app.quit();
  }
});

app.whenReady().then(() => {
  createCatWindow();
  createSettingsWindow();
  createTray();

  globalShortcut.register('CommandOrControl+Alt+M', () => {
    isVisible = !isVisible;
    if (catWin) {
      if (isVisible && settings.showCat) catWin.show();
      else catWin.hide();
    }
  });

  globalShortcut.register('CommandOrControl+Alt+Q', () => {
    app.isQuitting = true;
    app.quit();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});