// renderer/renderer.js

(function () {
    'use strict';
    const api = window.api;

    // Elements
    const connSelect = document.getElementById('connSelect');
    const connName = document.getElementById('connName');
    const connString = document.getElementById('connString');
    const saveConnBtn = document.getElementById('saveConnBtn');
    const delConnBtn = document.getElementById('delConnBtn');
    const loadConnBtn = document.getElementById('loadConnBtn');

    const browseContext = document.getElementById('browseContext');
    const browseOutput = document.getElementById('browseOutput');
    const browseProject = document.getElementById('browseProject');

    const contextDirEl = document.getElementById('contextDir');
    const outputDirEl = document.getElementById('outputDir');
    const projectPathEl = document.getElementById('projectPath');

    const nsEl = document.getElementById('namespace');
    const ctxNsEl = document.getElementById('contextNamespace');
    const schemaEl = document.getElementById('schema');
    const tableEl = document.getElementById('tableName');
    const allTablesEl = document.getElementById('allTables');
    const isForceEl = document.getElementById('isForce');

    const previewBtn = document.getElementById('previewBtn');
    const runBtn = document.getElementById('runBtn');

    const consoleOutput = document.getElementById('consoleOutput');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const consoleTab = document.getElementById('console');
    const logsTab = document.getElementById('logs');

    const refreshLogsBtn = document.getElementById('refreshLogs');
    const clearConsoleBtn = document.getElementById('clearConsole');
    const logTableBody = document.getElementById('logTableBody');

    // renderer.js
    document.addEventListener("DOMContentLoaded", async () => {
        const appIcon = document.getElementById("appIcon");
        const versionLabel = document.getElementById("dotnet-version");
        const settingsBtn = document.getElementById("settings-btn");
        const modal = document.getElementById("settings-modal");
        const closeBtn = document.getElementById("close-modal");
        const saveBtn = document.getElementById("save-config");
        const autoBtn = document.getElementById("auto-detect");
        const dotnetInput = document.getElementById("dotnet-path");

        // Getting icon path
        const iconPath = window.api.getIconPath();
        if (iconPath.path) {
            appIcon.src = iconPath.path;
        } else {
            appIcon.src = "../assets/icon.png";
        }

        // Check dotnet version
        const info = await window.api.getDotnetVersion();
        if (info.version) {
            versionLabel.textContent = `dotnet ef version: ${info.version}`;
        } else {
            versionLabel.textContent = "dotnet ef not found";
        }

        // Modal actions
        settingsBtn.addEventListener("click", () => {
            dotnetInput.value = info.path || "";
            modal.classList.remove("hidden");
        });

        closeBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
        });

        autoBtn.addEventListener("click", async () => {
            const detected = await window.api.autoDetectDotnet();
            dotnetInput.value = detected || "";
            alert(detected ? `Detected: ${detected}` : "dotnet not found");
        });

        saveBtn.addEventListener("click", async () => {
            await window.api.saveConfig(dotnetInput.value);
            modal.classList.add("hidden");
            alert("Configuration saved!");
            location.reload();
        });
    });

    // Tab switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => {
                b.classList.remove('bg-indigo-50', 'text-indigo-700');
                b.classList.add('bg-gray-50', 'text-gray-700');
            });
            btn.classList.remove('bg-gray-50', 'text-gray-700');
            btn.classList.add('bg-indigo-50', 'text-indigo-700');

            if (btn.dataset.tab === 'console') {
                consoleTab.classList.remove('hidden');
                logsTab.classList.add('hidden');
            } else {
                consoleTab.classList.add('hidden');
                logsTab.classList.remove('hidden');
            }
        });
    });

    // Show dotnet-ef version: try to get cached first, and subscribe to event
    (async () => {
        const ver = await api.getDotnetVersion();
        renderDotnetEfVersion(ver);
    })();
    api.onDotnetEfVersion((v) => renderDotnetEfVersion(v));

    function renderDotnetEfVersion(v) {
        if (!v) {
            versionLabel.textContent = 'dotnet ef belum terinstall';
            versionLabel.classList.remove('text-green-700');
            versionLabel.classList.add('text-red-600');
        } else {
            versionLabel.textContent = `dotnet-ef version: ${v}`;
            versionLabel.classList.remove('text-red-600');
            versionLabel.classList.add('text-green-700');
        }
    }

    // Attach streaming listeners once
    api.onStdout((chunk) => appendConsole(chunk));
    api.onStderr((chunk) => appendConsole(chunk));
    api.onExit((info) => appendConsole(`\nProcess exit: ${JSON.stringify(info)}\n`));

    // initial loads
    loadConnections();
    loadLogs();

    // Connections
    async function loadConnections() {
        const map = await api.getConnections();
        connSelect.innerHTML = '';
        const empty = document.createElement('option'); empty.value = ''; empty.textContent = '-- select --';
        connSelect.appendChild(empty);
        Object.keys(map).forEach(k => {
            const opt = document.createElement('option'); opt.value = k; opt.textContent = k;
            connSelect.appendChild(opt);
        });
    }

    saveConnBtn.addEventListener('click', async () => {
        const name = connName.value.trim();
        const conn = connString.value.trim();
        if (!name || !conn) return alert('Nama & connection string harus diisi.');
        await api.saveConnection(name, conn);
        await loadConnections();
        alert('Saved.');
    });

    delConnBtn.addEventListener('click', async () => {
        const name = connSelect.value;
        if (!name) return alert('Pilih connection dulu.');
        if (!confirm(`Delete connection "${name}"?`)) return;
        await api.deleteConnection(name);
        connName.value = ''; connString.value = '';
        await loadConnections();
    });

    loadConnBtn.addEventListener('click', async () => {
        const key = connSelect.value;
        if (!key) return alert('Pilih connection.');
        const map = await api.getConnections();
        connName.value = key; connString.value = map[key] || '';
    });

    // Pickers
    browseContext.addEventListener('click', async () => {
        const p = await api.selectFolder();
        if (p) contextDirEl.value = p;
    });
    browseOutput.addEventListener('click', async () => {
        const p = await api.selectFolder();
        if (p) outputDirEl.value = p;
    });
    browseProject.addEventListener('click', async () => {
        const p = await api.selectFile();
        if (p) projectPathEl.value = p;
    });

    // AllTables toggles table input
    allTablesEl.addEventListener('change', () => {
        tableEl.disabled = allTablesEl.checked;
        tableEl.classList.toggle('bg-gray-100', allTablesEl.checked);
    });

    // Preview
    previewBtn.addEventListener('click', async () => {
        const payload = await buildPayload();
        const arr = buildArgsArray(payload);
        appendConsole(`[Preview]\n${'dotnet ' + arr.map(a => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}\n`);
        tabBtns[0].click();
    });

    // Run scaffold
    runBtn.addEventListener('click', async () => {
        const payload = await buildPayload();
        if (!payload.connString) return alert('Connection string required.');
        if (!payload.contextDir || !payload.outputDir || !payload.projectPath) return alert('Please fill directories and project path.');

        tabBtns[0].click();
        appendConsole(`\n--- Running scaffold at ${new Date().toLocaleString()} ---\n`);

        const res = await api.runScaffold(payload);
        if (res && res.success) appendConsole('\n[SUCCESS] Command finished.\n');
        else appendConsole('\n[ERROR] Command failed. See logs tab.\n');

        await loadLogs();
    });

    // Helpers
    async function buildPayload() {
        const selectedKey = connSelect.value;
        let conn = connString.value.trim();
        if (selectedKey) {
            const map = await api.getConnections();
            if (map[selectedKey]) conn = map[selectedKey];
        }
        return {
            connName: selectedKey || null,
            connString: conn,
            contextDir: contextDirEl.value,
            outputDir: outputDirEl.value,
            namespace: nsEl.value,
            contextNamespace: ctxNsEl.value,
            schema: schemaEl.value,
            table: tableEl.value,
            allTables: allTablesEl.checked,
            isForce: isForceEl.checked,
            projectPath: projectPathEl.value
        };
    }

    function buildArgsArray(payload) {
        const arr = [
            'ef', 'dbcontext', 'scaffold',
            payload.connString,
            'Microsoft.EntityFrameworkCore.SqlServer',
            '--context-dir', payload.contextDir,
            '--output-dir', payload.outputDir,
            '-p', payload.projectPath,
            '--namespace', payload.namespace,
            '--context-namespace', payload.contextNamespace,
            '--schema', payload.schema,
            '--no-pluralize',
            '--verbose'
        ];
        if (!payload.allTables && payload.table && payload.table.trim() !== '') {
            arr.push('--table', payload.table.trim());
        }
        if (payload.isForce) arr.push('--force');
        return arr;
    }

    // Console append
    function appendConsole(text) {
        consoleOutput.textContent += text;
        consoleOutput.scrollTop = consoleOutput.scrollHeight;
    }

    clearConsoleBtn.addEventListener('click', () => { consoleOutput.textContent = ''; });

    // Logs
    refreshLogsBtn.addEventListener('click', loadLogs);

    async function loadLogs() {
        const logs = await api.getLogs();
        logTableBody.innerHTML = '';
        for (const log of logs) {
            const tr = document.createElement('tr');
            tr.classList.add('border-b');
            tr.innerHTML = `
        <td class="px-3 py-2">${new Date(log.timestamp).toLocaleString()}</td>
        <td class="px-3 py-2">${log.status}</td>
        <td class="px-3 py-2">${log.elapsedMs}</td>
        <td class="px-3 py-2">${(log.args && log.args.table) ? log.args.table : ''}</td>
        <td class="px-3 py-2">${(log.args && log.args.isForce) ? 'yes' : 'no'}</td>
        <td class="px-3 py-2">${(log.args && log.args.allTables) ? 'yes' : 'no'}</td>
        <td class="px-3 py-2">${(log.args && log.args.connName) ? log.args.connName : (log.args && log.args.connString) ? '(manual)' : ''}</td>
      `;

            tr.addEventListener('dblclick', () => {
                const a = log.args || {};
                (async () => {
                    const map = await api.getConnections();
                    let foundKey = null;
                    if (a.connName && map[a.connName]) foundKey = a.connName;
                    else {
                        const found = Object.entries(map).find(([k, v]) => v === a.connString);
                        if (found) foundKey = found[0];
                    }
                    if (foundKey) {
                        connSelect.value = foundKey;
                        connName.value = foundKey;
                        connString.value = map[foundKey] || '';
                    } else {
                        connSelect.value = '';
                        connName.value = '';
                        connString.value = a.connString || '';
                    }

                    contextDirEl.value = a.contextDir || '';
                    outputDirEl.value = a.outputDir || '';
                    projectPathEl.value = a.projectPath || '';
                    nsEl.value = a.namespace || '';
                    ctxNsEl.value = a.contextNamespace || '';
                    schemaEl.value = a.schema || '';
                    tableEl.value = a.table || '';
                    allTablesEl.checked = !!a.allTables;
                    isForceEl.checked = !!a.isForce;
                    tableEl.disabled = allTablesEl.checked;
                    if (allTablesEl.checked) tableEl.classList.add('bg-gray-100'); else tableEl.classList.remove('bg-gray-100');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                })();
            });

            logTableBody.appendChild(tr);
        }
    }
})();