// main.js
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const { getAssetPath } = require('./helper')
const path = require('path');
const fs = require('fs-extra');
const os = require('os');
const { execSync, spawn, exec } = require('child_process');

// Load users environemnt variables
const fixPath = require('fix-path');
(fixPath.default || fixPath)();

const DATA_DIR = path.join(os.homedir(), '.efscafold');
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}
const CONFIG_FILE = path.join(DATA_DIR, "config.json");
const CONNECTIONS_FILE = path.join(DATA_DIR, 'connections.json');
const LOG_FILE = path.join(DATA_DIR, 'logs.json');
const ICON_PATH = getAssetPath("icon.png");

// Allow override via environment if dotnet not in GUI PATH:
// e.g. export DOTNET_EXEC="/usr/local/share/dotnet/dotnet"
const DOTNET_EXEC = process.env.DOTNET_EXEC || 'dotnet';

function ensureDataFiles() {
    fs.ensureDirSync(DATA_DIR);
    if (!fs.existsSync(CONFIG_FILE)) fs.writeJsonSync(CONFIG_FILE, {});
    if (!fs.existsSync(CONNECTIONS_FILE)) fs.writeJsonSync(CONNECTIONS_FILE, {});
    if (!fs.existsSync(LOG_FILE)) fs.writeJsonSync(LOG_FILE, []);
}

let mainWindow;
let cachedDotnetEfVersion = null;

function getDotnetPath() {
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
    if (config.dotnetPath && fs.existsSync(config.dotnetPath)) {
        return config.dotnetPath;
    }

    try {
        const autoPath =
            process.platform === "win32"
                ? execSync("where dotnet").toString().split("\n")[0].trim()
                : execSync("which dotnet").toString().trim();
        if (autoPath && fs.existsSync(autoPath)) {
            return autoPath;
        }
    } catch (err) {
        console.error("dotnet not found in PATH");
    }

    return "dotnet"; // fallback
}

function createWindow() {
    mainWindow = new BrowserWindow({
        icon: ICON_PATH,
        width: 1100,
        height: 820,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

    // When window finished load, send cached version if checked already
    mainWindow.webContents.on('did-finish-load', () => {
        if (cachedDotnetEfVersion !== null) {
            mainWindow.webContents.send('dotnet-ef-version', cachedDotnetEfVersion);
        }
    });
}

app.whenReady().then(async () => {
    ensureDataFiles();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle("get-icon-path", async () => {
    return { path: ICON_PATH };
});

/* ---------- IPC: allow renderer to request version or subscribe ---------- */

ipcMain.handle("get-dotnet-ef-version", async () => {
    const dotnetExec = getDotnetPath();
    try {
        const version = execSync(`"${dotnetExec}" ef --version`).toString().trim();
        return { version, path: dotnetExec };
    } catch (err) {
        return { version: null, path: dotnetExec };
    }
});

/* ---------- App Configuration ---------- */

ipcMain.handle("save-config", (event, newPath) => {
    const config = { dotnetPath: newPath };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    return { success: true };
});

ipcMain.handle("auto-detect-dotnet", () => {
    try {
        const autoPath =
            process.platform === "win32"
                ? execSync("where dotnet").toString().split("\n")[0].trim()
                : execSync("which dotnet").toString().trim();
        if (autoPath && fs.existsSync(autoPath)) {
            return autoPath;
        }
    } catch (err) {
        console.error(err);
    }
    return "";
});


/* ---------- Folder & File pickers ---------- */
ipcMain.handle('select-folder', async () => {
    const res = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'] });
    if (res.canceled) return null;
    return res.filePaths[0];
});
ipcMain.handle('select-file', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [{ name: 'C# Project', extensions: ['csproj'] }]
    });
    if (res.canceled) return null;
    return res.filePaths[0];
});

/* ---------- Connections CRUD ---------- */
ipcMain.handle('get-connections', async () => {
    ensureDataFiles();
    try { return fs.readJsonSync(CONNECTIONS_FILE); } catch (e) { return {}; }
});
ipcMain.handle('save-connection', async (event, name, connString) => {
    ensureDataFiles();
    const map = fs.readJsonSync(CONNECTIONS_FILE);
    map[name] = connString;
    fs.writeJsonSync(CONNECTIONS_FILE, map, { spaces: 2 });
    return true;
});
ipcMain.handle('delete-connection', async (event, name) => {
    ensureDataFiles();
    const map = fs.readJsonSync(CONNECTIONS_FILE);
    delete map[name];
    fs.writeJsonSync(CONNECTIONS_FILE, map, { spaces: 2 });
    return true;
});

/* ---------- Logs ---------- */
ipcMain.handle('get-logs', async () => {
    ensureDataFiles();
    try { return fs.readJsonSync(LOG_FILE); } catch (e) { return []; }
});

/* ---------- Run scaffold ---------- */
ipcMain.handle('run-scaffold', async (event, payload) => {
    ensureDataFiles();
    const start = Date.now();

    const {
        connString, contextDir, outputDir, namespace: ns, contextNamespace, schema, table, allTables, isForce, projectPath
    } = payload;

    const args = [
        'ef', 'dbcontext', 'scaffold',
        connString,
        'Microsoft.EntityFrameworkCore.SqlServer',
        '--context-dir', contextDir,
        '--output-dir', outputDir,
        '-p', projectPath,
        '--namespace', ns,
        '--context-namespace', contextNamespace,
        '--schema', schema,
        '--no-pluralize',
        '--verbose'
    ];

    if (!allTables && table && table.trim() !== '') {
        args.push('--table', table.trim());
    }
    if (isForce) args.push('--force');

    return new Promise((resolve) => {
        let stdoutAcc = '';
        let stderrAcc = '';

        const child = spawn(DOTNET_EXEC, args, { cwd: process.cwd() });

        child.stdout.on('data', (chunk) => {
            const s = chunk.toString();
            stdoutAcc += s;
            mainWindow.webContents.send('process-stdout', s);
        });

        child.stderr.on('data', (chunk) => {
            const s = chunk.toString();
            stderrAcc += s;
            mainWindow.webContents.send('process-stderr', s);
        });

        child.on('error', (err) => {
            const elapsedMs = Date.now() - start;
            const logEntry = {
                timestamp: new Date().toISOString(),
                status: 'error',
                elapsedMs,
                args: payload,
                output: err.message
            };
            saveLog(logEntry);
            mainWindow.webContents.send('process-exit', { code: null, signal: null });
            resolve({ success: false, log: logEntry });
        });

        child.on('close', (code) => {
            const elapsedMs = Date.now() - start;
            const success = code === 0;
            const output = stdoutAcc + (stderrAcc ? '\n' + stderrAcc : '');
            const logEntry = {
                timestamp: new Date().toISOString(),
                status: success ? 'success' : 'error',
                elapsedMs,
                args: payload,
                output
            };
            saveLog(logEntry);
            mainWindow.webContents.send('process-exit', { code });
            resolve({ success, log: logEntry });
        });
    });
});

function saveLog(entry) {
    ensureDataFiles();
    const logs = fs.readJsonSync(LOG_FILE);
    logs.unshift(entry);
    fs.writeJsonSync(LOG_FILE, logs, { spaces: 2 });
}