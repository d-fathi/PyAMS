# PyAMS software

<p align="center">
  <a href="https://pyams.sf.net/"><img src="../../images/logo.png" width="120" alt="PyAMS"></a>
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/Version-1.1.0-blue" alt="v1.1.0"></a>
  <img src="https://img.shields.io/badge/Windows%20%7C%20Linux-blue" alt="Windows | Linux">
  <img src="https://img.shields.io/badge/Electron-37-blue" alt="Electron 37">
  <a href="LICENSE"><img src="https://img.shields.io/badge/MIT-blue" alt="MIT"></a>
  <a href="https://www.youtube.com/@ypyams"><img src="https://img.shields.io/badge/YouTube-ypyams-red?logo=youtube" alt="YouTube"></a>
  <a href="https://www.patreon.com/PyAMS"><img src="https://img.shields.io/badge/Support-PyAMS-orange?logo=patreon" alt="Support PyAMS"></a>
</p>

**PyAMS software** is the desktop application of [PyAMS](../../README.md) (*Python for Analog and Mixed Signals*): schematic capture, symbol design, circuit simulation and a waveform viewer in one window. It is an [Electron](https://www.electronjs.org/) application. The simulations are run by the PyAMS Python library, which is bundled with the application.

This page is for people who **build, run or modify** the application. If you only want to use it, download it from [SourceForge](https://sourceforge.net/projects/pyams/) and read the [main page](../../README.md).

## Contents

- [Run from source](#run-from-source)
- [Build the installers](#build-the-installers)
- [How it works](#how-it-works)
- [Folders](#folders)
- [Python](#python)
- [Files written on the user's computer](#files-written-on-the-users-computer)
- [Shared code with the VS Code extension](#shared-code-with-the-vs-code-extension)
- [Checking a change](#checking-a-change)
- [More documents](#more-documents)

## Run from source

You need [Node.js](https://nodejs.org/) 18 or newer, and Python 3 with `numpy` and `matplotlib` for the simulations (the application can install a Python itself: `Tools > Python Manager...`).

```bash
cd src/software
npm install
npm start
```

## Build the installers

| Target | Command | Output in `dist/` |
| --- | --- | --- |
| Windows installer and portable | `npm run dist:win` or `build-windows.bat` | `PyAMS-<version>-Setup-x64.exe`, `PyAMS-<version>-Portable-x64.exe` |
| Linux | `npm run dist:linux` or `./build-linux.sh` | `PyAMS-<version>-x64.AppImage`, `PyAMS-<version>-x64.deb` |
| Unpacked folder (quick test) | `npm run pack` | `dist/win-unpacked/` or `dist/linux-unpacked/` |

Build the Windows installer on Windows (on Linux, electron-builder needs Wine for that target). Details are in [BUILD.md](BUILD.md).

To publish a version: change `version` in `package.json`, describe the changes in [CHANGELOG.md](CHANGELOG.md), build, and upload the files of `dist/` to SourceForge.

## How it works

- **Main process** (`src/main.js`). Creates the window, the menus, the tabs, reads and writes files, keeps the undo and redo history of each document, and starts the Python processes.
- **Window.** The main window (`renderer/shell.html`) holds three things: the *icon row* (File, Edit and the drawing tools of the active tab), the *tab bar*, and the *status bar*. Each tab is a separate view (`WebContentsView`) that shows `renderer/editor.html`, which loads the drawing code of `media/`.
- **Icon row.** File and Edit icons act on the active tab. The drawing tools are a mirror of the toolbar of the editor page: the editor sends the list of its buttons (`toolbarSync`), the main window draws them, and a click is sent back (`toolClick`). The state of Cut, Copy, Paste, Undo and Redo follows the selection, the clipboard and the history.
- **Shared editor code.** `media/` was written for the VS Code extension, which talks to the editor with `acquireVsCodeApi()`. `renderer/host-shim.js` supplies the same interface on top of Electron (`preload.js`), so the drawing code runs unchanged.
- **Simulation.** The main process runs the circuit with the user's Python with the bundled `pyams` library on its path and returns the results to the editor.
- **Other windows.** Python editor for models (`src/pyedit.js`), Python Manager (`src/pythonManager.js`), About, and the Start page (a tab).
- **Security.** Windows use `contextIsolation`, no `nodeIntegration`, and a content security policy. Each preload script exposes only the few functions its page needs.

## Folders

```
src/software/
├── src/                    main process
│   ├── main.js             windows, menus, tabs, files, history, Python processes
│   ├── preload*.js         bridges to the pages (editor, shell, start, About, Python editor, Python Manager)
│   ├── pythonManager.js    Tools > Python Manager (install Python from an archive, pip)
│   ├── pyedit.js           window of the Python editor for models
│   ├── pyCheck.js          syntax check of model code while it is typed
│   ├── modelOpen.js / modelTemplates.js   open or create the Python file of a model
│   ├── librarySync.js / symbolsSync.js    library of models and symbols (same code as the extension)
│   ├── workspace.js        project folder (the folder of the open file)
│   └── settings.js         settings file (recent files, Python path)
├── renderer/               pages of the windows
│   ├── shell.html/.js/.css       icon row, tabs, status bar
│   ├── editor.html, editor-main.js, editor.css, host-shim.js   editor page and its adaptation to Electron
│   ├── start.*  about.*  pyedit.*  pyman.*
│   └── symbolModel.js
├── media/                  the PyAMS CAD: schematic and symbol editor, plots, live simulation, dialogs
├── resources/              files that stay real files on the disk (copied next to the program)
│   ├── pyams/              the PyAMS Python library and its models
│   ├── symbols/            symbol library (.sym)
│   ├── demo/               examples (.dcs), with demo/live/
│   └── data.json           list of the symbol library
├── build/                  icons of the application and of the file types (.dcs, .sym)
├── build-windows.bat, build-linux.sh
├── package.json            scripts and the electron-builder configuration
├── CHANGELOG.md, BUILD.md, FEATURES.md, LICENSE
```

## Python

The application needs a Python 3 with `numpy` and `matplotlib`. It picks the interpreter in this order:

1. the path set in **Tools > Set Python Path...** (or by the Python Manager);
2. `python`, `py -3` or `python3` found on the system (**Use Automatic Detection**).

**Tools > Check Python Environment** shows what was found. **Tools > Python Manager...** can download a compressed Python (`.zip`, `.tar.gz`), unpack it into the user-data folder, make it the interpreter, and install packages with pip. If Python's own connection to the internet is broken (an antivirus or a proxy), pip falls back to the connection of the application through a small relay on `127.0.0.1`.

## Files written on the user's computer

In the user-data folder of the application (on Windows `%APPDATA%\PyAMS`):

| Path | Content |
| --- | --- |
| `settings.json` | recent files, Python path, last folder |
| `examples/<version>/` | the examples, copied there when they are opened (so they can be edited) |
| `python/<name>/` | Pythons installed by the Python Manager |

## Shared code with the VS Code extension

`media/` and the files `librarySync.js`, `symbolsSync.js`, `modelOpen.js` come from the [VS Code extension](../vscode-extension). They are **copies**, not links, so a correction made in one place must be copied to the other. The application's copy of `media/` differs on purpose in two places:

- `media/cad/drawing.js`: an action that leaves the circuit unchanged (a click on an element) does not mark the file as modified (`lastContent`).
- `media/cad/shapes/plots.js`: the plot background option is called *Local theme* here and *VS Code theme* in the extension.

Everything else that is specific to Electron (layout, colours of the rulers, docked panels) lives in `renderer/editor.css`, `renderer/editor-main.js` and `renderer/host-shim.js`, not in `media/`.

## Checking a change

The project has no automated tests yet. Before a release, check by hand:

1. Start Page: New Circuit, New Symbol, Open, a recent file and an example open correctly.
2. Draw a circuit (source, resistor, capacitor, wires), run *Time Domain*, and look at the waveforms.
3. Icon row: Save and Edit icons are disabled on the Start page; Cut and Copy follow the selection; Undo and Redo follow the history.
4. Open a file and click an element: the tab does not show the modified dot.
5. Live simulation, Python editor (`Open Python Model`), plot dialog (Save PNG, Save CSV).
6. `Tools > Python Manager...`: install packages with pip, and (optional) a Python from an archive.
7. Build the installer and install it on a clean machine.

## More documents

- [CHANGELOG.md](CHANGELOG.md): history of the versions.
- [BUILD.md](BUILD.md): building the executables.
- [FEATURES.md](FEATURES.md): features of the PyAMS library.
- Documentation of the library: [pyams-lib.readthedocs.io](https://pyams-lib.readthedocs.io). Website: [pyams.sf.net](https://pyams.sf.net). Video tutorials: [YouTube](https://www.youtube.com/@ypyams).
- Support the project: [patreon.com/PyAMS](https://www.patreon.com/PyAMS).

[MIT License](LICENSE) &copy; D.Fathi 2017-2026
