// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // assets loader
    getIconPath: () => ipcRenderer.invoke('get-icon-path'),
    
    // pickers
    selectFolder: () => ipcRenderer.invoke('select-folder'),
    selectFile: () => ipcRenderer.invoke('select-file'),

    // connections CRUD
    getConnections: () => ipcRenderer.invoke('get-connections'),
    saveConnection: (name, conn) => ipcRenderer.invoke('save-connection', name, conn),
    deleteConnection: (name) => ipcRenderer.invoke('delete-connection', name),

    // logs & run
    getLogs: () => ipcRenderer.invoke('get-logs'),
    runScaffold: (payload) => ipcRenderer.invoke('run-scaffold', payload),

    // dotnet ef version (sync or subscribe)
    getDotnetVersion: () => ipcRenderer.invoke("get-dotnet-ef-version"),
    saveConfig: (path) => ipcRenderer.invoke("save-config", path),
    autoDetectDotnet: () => ipcRenderer.invoke("auto-detect-dotnet"),
    onDotnetEfVersion: (cb) => ipcRenderer.on('dotnet-ef-version', (e, v) => cb(v)),

    // streaming events
    onStdout: (cb) => ipcRenderer.on('process-stdout', (e, data) => cb(data)),
    onStderr: (cb) => ipcRenderer.on('process-stderr', (e, data) => cb(data)),
    onExit: (cb) => ipcRenderer.on('process-exit', (e, info) => cb(info))
});