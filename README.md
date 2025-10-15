# 🧩 EF Scaffold GUI

A lightweight **Electron-based desktop application** that provides a simple graphical interface for running **Entity Framework Core Scaffold commands** (`dotnet ef dbcontext scaffold`).

This tool is designed to make working with EF Core scaffolding easier, allowing developers to:
- Choose or create connection strings.
- Set output, context, and namespace directories via folder pickers.
- Enable or disable optional CLI arguments (e.g. `--force`, `--no-pluralize`, `--all-tables`).
- View real-time command execution logs and EF CLI output.
- Reload previous command parameters from saved logs.

---

## 🧱 Features

✅ Visual UI for `dotnet ef dbcontext scaffold`  
✅ Manage multiple database connections (CRUD support)  
✅ Folder and file selectors for all path-based arguments  
✅ Optional checkboxes for `--force` and `--all-tables`  
✅ Console output streaming from the actual CLI process  
✅ Persistent JSON logs with timestamp, status, and elapsed time  
✅ Double-click a log entry to auto-fill the form with previous parameters  
✅ TailwindCSS-based UI for modern look and feel  
✅ Detects and displays installed `dotnet ef` version  

---

## 📂 Project Structure

```bash
electron-ef-scaffold/
├── data/
├──── connections.json         # Stored connection strings (key-value)
├──── logs.json                # Command execution logs
├── renderer/
├──── renderer.js              # Frontend logic (DOM + IPC)
├──── index.html               # Main UI layout
├── package.json               # Project config & build scripts
├── main.js                    # Electron main process
├── preload.js                 # Secure IPC bridge
├── tailwind.css               # Styling via TailwindCSS
└── assets/                    # Optional app icons / resources
```

---

## ⚙️ Requirements

Before running this app, ensure you have:

- **Node.js** ≥ 18  
- **npm** ≥ 9  
- **.NET SDK 8.0+**  
- (Optional) EF CLI installed globally:
  ```bash
  dotnet tool install --global dotnet-ef
  ```

---

## 🚀 Running the App (Development Mode)

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/electron-ef-scaffold.git
   cd electron-ef-scaffold
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the app**
   ```bash
   npm start
   ```

This will launch the Electron window and automatically check for `dotnet ef` version.

---

## 🏗️ Building the App (Production)

The project uses **electron-builder** to package the app for macOS, Windows, and Linux.

Run:

```bash
npm run build
```

This will:
- Bundle all source files.
- Generate platform-specific binaries in the `dist/` folder:
  - macOS → `.app` / `.dmg`
  - Windows → `.exe` / `.msi`
  - Linux → `.AppImage` / `.deb`

You can also build for a specific platform:

```bash
npm run build -- --mac
npm run build -- --win
npm run build -- --linux
```

---

## 🧠 Usage Overview

1. **Select or create** a database connection in the *Connections* panel.  
2. **Choose folders** for:
   - Context Directory  
   - Output Directory  
   - Project File (`.csproj`)  
3. Fill in namespaces and optional parameters.  
4. Tick **Force** or **All Tables** if needed.  
5. Click **Run Scaffold** to execute.  
6. Watch live command output in the **Console** tab.  
7. Review all previous runs in the **Logs** tab — double-click any log to reload the parameters.

---

## 📄 License

MIT License © 2025 Mohamad Taufiq

---

## 💡 Notes

- The app does **not** store passwords securely — for sensitive environments, use trusted credential management instead.  
- Tested on macOS Sonoma with .NET 8 SDK and EF Core 8.  
- You can modify or extend this tool easily by editing the `renderer.js` and `main.js` files.

---

### 🖥️ Example Screenshot

> _Coming soon..._
