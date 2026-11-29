const { app, BrowserWindow, ipcMain, Menu, Tray, shell } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

let mainWindow = null;
let tray = null;
let localServer = null;

const isDev = process.env.ELECTRON_DEV === 'true' || process.env.NODE_ENV === 'development' || !app.isPackaged;
const CHROME_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

/**
 * Lightweight local HTTP server for production build.
 * Serves files under http://localhost:<port> instead of file://
 * This ensures Firebase Auth, Google OAuth, and Firestore origin checks succeed seamlessly.
 */
function startLocalServer(callback) {
  const distPath = path.join(__dirname, '../dist');
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };

  const server = http.createServer((req, res) => {
    try {
      const parsedUrl = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(parsedUrl.pathname);
      if (pathname === '/' || pathname === '') {
        pathname = '/index.html';
      }

      let filePath = path.join(distPath, pathname);

      // Prevent directory traversal
      if (!filePath.startsWith(distPath)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      // If file does not exist or is a directory, fallback to index.html for SPA routes
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distPath, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes[ext] || 'application/octet-stream';

      fs.readFile(filePath, (err, content) => {
        if (err) {
          res.statusCode = 500;
          res.end('Server Error');
        } else {
          // Allow cross-origin and security headers suitable for local desktop app
          res.writeHead(200, {
            'Content-Type': contentType,
            'Access-Control-Allow-Origin': '*',
          });
          res.end(content);
        }
      });
    } catch (e) {
      res.statusCode = 500;
      res.end('Server Error');
    }
  });

  server.listen(0, 'localhost', () => {
    const port = server.address().port;
    localServer = server;
    callback(port);
  });
}

function createWindow(loadUrl) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    frame: false, // Custom frameless title bar
    title: 'LMS TOEIC MR NAM - Trung Tâm Quản Trị',
    icon: path.join(__dirname, 'assets/icon.png'),
    backgroundColor: '#1c1610',
    show: false, // Prevent flicker until ready
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
    },
  });

  // Set clean Chrome User-Agent to avoid Google OAuth "disallowed_useragent" blocking
  mainWindow.webContents.setUserAgent(CHROME_USER_AGENT);

  // Show window smoothly when content is ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Window state notification to renderer for custom titlebar maximize/restore icon toggle
  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximizedChange', true);
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximizedChange', false);
  });

  // Handle popups & external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Check if this is an OAuth or Firebase authentication popup
    const isAuthPopup =
      url.includes('accounts.google.com') ||
      url.includes('firebaseapp.com/__/auth/') ||
      url.includes('apis.google.com') ||
      url.includes('google.com/signin');

    if (isAuthPopup) {
      // Allow popup window inside Electron so Firebase postMessage/credential flow completes
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          modal: false,
          autoHideMenuBar: true,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: false,
            userAgent: CHROME_USER_AGENT,
          },
        },
      };
    }

    // Normal external links open in system default browser (Chrome, Edge, etc.)
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // Clean User-Agent for child popup windows (e.g. Google Sign-In popup)
  mainWindow.webContents.on('did-create-window', (childWindow) => {
    childWindow.webContents.setUserAgent(CHROME_USER_AGENT);
  });

  // Load target URL
  mainWindow.loadURL(loadUrl).catch((err) => {
    console.warn('Failed to load application URL, retrying in 1s...', err.message);
    setTimeout(() => mainWindow?.loadURL(loadUrl), 1000);
  });

  setupMenu();
  setupTray();
}

function setupMenu() {
  const template = [
    {
      label: 'Hệ thống',
      submenu: [
        {
          label: 'Tải lại (Reload)',
          accelerator: 'F5',
          click: () => mainWindow?.webContents.reload(),
        },
        {
          label: 'Làm mới bộ nhớ đệm (Force Reload)',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => mainWindow?.webContents.reloadIgnoringCache(),
        },
        { type: 'separator' },
        {
          label: 'In / Xuất PDF (Print)',
          accelerator: 'CmdOrCtrl+P',
          click: () => mainWindow?.webContents.print(),
        },
        { type: 'separator' },
        {
          label: 'Toàn màn hình (Full Screen)',
          accelerator: 'F11',
          click: () => mainWindow?.setFullScreen(!mainWindow.isFullScreen()),
        },
        {
          label: 'Công cụ phát triển (DevTools)',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => mainWindow?.webContents.toggleDevTools(),
        },
        { type: 'separator' },
        {
          label: 'Thoát ứng dụng',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit(),
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function setupTray() {
  if (tray) return;

  const iconPath = path.join(__dirname, 'assets/icon.png');
  try {
    tray = new Tray(iconPath);
    tray.setToolTip('LMS TOEIC MR NAM - Trung Tâm Quản Trị');

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Mở Trung Tâm Quản Trị',
        click: () => {
          if (!mainWindow) {
            initApp();
          } else {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      {
        label: 'Tải lại (F5)',
        click: () => mainWindow?.webContents.reload(),
      },
      { type: 'separator' },
      {
        label: 'Thoát ứng dụng',
        click: () => app.quit(),
      },
    ]);

    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (err) {
    console.warn('System tray initialization skipped:', err.message);
  }
}

// IPC Handlers
ipcMain.on('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.on('window:maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('window:isMaximized', () => {
  return mainWindow?.isMaximized() || false;
});

ipcMain.handle('app:getVersion', () => {
  return app.getVersion();
});

ipcMain.handle('app:print', async (_event, options = {}) => {
  if (!mainWindow) return { success: false, error: 'No active window' };
  try {
    mainWindow.webContents.print(
      {
        silent: options.silent || false,
        printBackground: true,
        ...options,
      },
      (success, failureReason) => {
        if (!success) {
          console.warn('Print canceled or failed:', failureReason);
        }
      }
    );
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.on('shell:openExternal', (_event, url) => {
  if (url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:'))) {
    shell.openExternal(url);
  }
});

ipcMain.on('shell:showItemInFolder', (_event, fullPath) => {
  if (fullPath) {
    shell.showItemInFolder(fullPath);
  }
});

function initApp() {
  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:3000';
    createWindow(devUrl);
  } else {
    startLocalServer((port) => {
      createWindow(`http://localhost:${port}`);
    });
  }
}

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    initApp();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        initApp();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
