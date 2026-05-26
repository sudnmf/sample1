const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');

let noteWindow;
let tray;
let monitorTimer;
let isQuitting = false;

const NOTE_WIDTH = 620;
const NOTE_HEIGHT = 430;
const TOP_TRIGGER_PX = 4;
const HIDE_GRACE_PX = 8;

function getStorePath() {
  return path.join(app.getPath('userData'), 'note.json');
}

function getTrayIcon() {
  const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'tray.png'));
  return icon.isEmpty() ? nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.ico')) : icon;
}

async function readNote() {
  try {
    const raw = await fs.readFile(getStorePath(), 'utf8');
    const note = JSON.parse(raw);
    return {
      html: typeof note.html === 'string' ? note.html : '',
      updatedAt: note.updatedAt ?? null
    };
  } catch {
    return {
      html: '',
      updatedAt: null
    };
  }
}

async function writeNote(note) {
  const next = {
    html: typeof note?.html === 'string' ? note.html : '',
    updatedAt: new Date().toISOString()
  };

  await fs.mkdir(app.getPath('userData'), { recursive: true });
  await fs.writeFile(getStorePath(), JSON.stringify(next, null, 2), 'utf8');
  return next;
}

async function exportNoteFile(_event, note) {
  const current = await writeNote(note);
  const result = await dialog.showSaveDialog(noteWindow, {
    title: '保存便签文件',
    defaultPath: path.join(app.getPath('documents'), '我的便签.sticky-note.json'),
    filters: [
      { name: 'Sticky Note', extensions: ['json'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  await fs.writeFile(result.filePath, JSON.stringify(current, null, 2), 'utf8');
  return { canceled: false, filePath: result.filePath, note: current };
}

async function importNoteFile() {
  const result = await dialog.showOpenDialog(noteWindow, {
    title: '打开便签文件',
    properties: ['openFile'],
    filters: [
      { name: 'Sticky Note', extensions: ['json', 'html'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (result.canceled || !result.filePaths.length) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const raw = await fs.readFile(filePath, 'utf8');
  let html = raw;

  try {
    const parsed = JSON.parse(raw);
    html = typeof parsed.html === 'string' ? parsed.html : '';
  } catch {
    html = raw;
  }

  const note = await writeNote({ html });
  return { canceled: false, filePath, note };
}

function activeDisplay() {
  const point = screen.getCursorScreenPoint();
  return screen.getDisplayNearestPoint(point);
}

function placeWindow() {
  const display = activeDisplay();
  const { x, y, width } = display.workArea;
  const nextX = Math.round(x + (width - NOTE_WIDTH) / 2);
  noteWindow.setBounds({ x: nextX, y, width: NOTE_WIDTH, height: NOTE_HEIGHT }, false);
}

function showNote() {
  if (!noteWindow || noteWindow.isDestroyed()) return;

  placeWindow();
  if (!noteWindow.isVisible()) {
    noteWindow.show();
    noteWindow.webContents.send('note:focusEditor');
  }
}

function hideNoteIfPointerLeft() {
  if (!noteWindow || noteWindow.isDestroyed() || !noteWindow.isVisible()) return;
  if (noteWindow.webContents.isDevToolsOpened()) return;

  const cursor = screen.getCursorScreenPoint();
  const bounds = noteWindow.getBounds();
  const insideX = cursor.x >= bounds.x && cursor.x <= bounds.x + bounds.width;
  const insideY = cursor.y >= bounds.y && cursor.y <= bounds.y + bounds.height + HIDE_GRACE_PX;

  if (!(insideX && insideY)) {
    noteWindow.webContents.send('note:saveNow');
    noteWindow.hide();
  }
}

function monitorCursor() {
  if (noteWindow?.isVisible()) {
    hideNoteIfPointerLeft();
    return;
  }

  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);

  if (cursor.y <= display.workArea.y + TOP_TRIGGER_PX) {
    showNote();
  }
}

function createWindow() {
  noteWindow = new BrowserWindow({
    width: NOTE_WIDTH,
    height: NOTE_HEIGHT,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    transparent: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  noteWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  noteWindow.setAlwaysOnTop(true, 'floating');
  noteWindow.loadFile(path.join(__dirname, 'index.html'));

  noteWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      noteWindow.hide();
    }
  });
}

function createTray() {
  const icon = getTrayIcon();
  tray = new Tray(icon);
  tray.setToolTip('Top Hover Sticky Note');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示便签', click: showNote },
    { label: '隐藏便签', click: () => noteWindow?.hide() },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]));
  tray.on('click', showNote);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  monitorTimer = setInterval(monitorCursor, 120);
});

app.on('window-all-closed', (event) => {
  event.preventDefault();
});

app.on('before-quit', () => {
  isQuitting = true;
  if (monitorTimer) clearInterval(monitorTimer);
});

ipcMain.handle('note:load', readNote);
ipcMain.handle('note:save', (_event, note) => writeNote(note));
ipcMain.handle('note:exportFile', exportNoteFile);
ipcMain.handle('note:importFile', importNoteFile);
ipcMain.handle('note:show', showNote);
ipcMain.handle('note:hide', () => noteWindow?.hide());
ipcMain.handle('note:getStorePath', getStorePath);
