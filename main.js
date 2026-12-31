const { app, BrowserWindow, screen, Tray, Menu, nativeImage } = require('electron');
const path = require('path');

let win = null;
let tray = null;
let isVisible = true;

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().bounds;

  win = new BrowserWindow({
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

  win.setIgnoreMouseEvents(true, { forward: true });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile(path.join(__dirname, 'index.html'));

  setInterval(() => {
    if (!win || win.isDestroyed() || !isVisible) return;
    const cursor = screen.getCursorScreenPoint();
    win.webContents.send('cursor-move', cursor);
  }, 16);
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
  tray.setToolTip('Cat Cursor');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'An / Hien meo',
      click: () => {
        isVisible = !isVisible;
        if (isVisible) win.show();
        else win.hide();
      }
    },
    { type: 'separator' },
    {
      label: 'Thoat',
      click: () => app.quit()
    }
  ]);

  tray.setContextMenu(contextMenu);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
