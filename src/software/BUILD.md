# Building PyAMS software

PyAMS software is the PyAMS CAD (schematic editor, symbol editor, simulator, waveform viewer)
packaged as an **Electron** desktop application. The editor code in `media/` is the same as in
the VS Code extension; `src/` (main process) replaces `extension.js` / `pyamsEditor.js`.

## Run from source
```
npm install
npm start
```

## Make the executables
Requires Node.js 18 or newer and internet access (npm downloads Electron and electron-builder).

| Target | Command | Output (`dist/`) |
| --- | --- | --- |
| Windows installer + portable | `npm run dist:win` (or double-click `build-windows.bat`) | `PyAMS-<version>-Setup-x64.exe`, `PyAMS-<version>-Portable-x64.exe` |
| Linux | `npm run dist:linux` (or `./build-linux.sh`) | `PyAMS-<version>-x64.AppImage`, `PyAMS-<version>-x64.deb` |
| Unpacked folder (quick test) | `npm run pack` | `dist/win-unpacked/` |

Build the Windows installer on Windows. (On Linux/macOS electron-builder needs Wine for the Windows target.)

## Logo
`build/icon.ico` (your logo) is the application, installer and file-association icon.
`build/icon.png` is the same logo (256 px) used for Linux and for the start page.

## Layout
See the section *Folders* of [README.md](README.md). In short: `src/` main process, `renderer/` pages of the windows,
`media/` the PyAMS CAD (shared with the VS Code extension), `resources/` files copied next to the program
(Python library, symbols, examples), `build/` icons.

## Notes
* Simulation runs the bundled `pyams` Python library, so Python 3 + `numpy` + `matplotlib` must be installed
  on the user's computer. **Tools > Set Python Path...** selects the interpreter, and **Tools > Python Manager...** can install a Python and its packages.
* Settings (recent files, Python path) are stored in the user-data folder of the application.
