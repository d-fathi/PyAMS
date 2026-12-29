# PyAMS for Visual Studio Code

<p align="center">
  <a href="https://pyams.sf.net/"><img src="image/logo.png" width="120" alt="PyAMS"></a>
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/Version-1.2.0-blue" alt="v1.2.0"></a>
  <img src="https://img.shields.io/badge/VS%20Code-%3E%3D1.74-blue" alt="VS Code 1.74+">
  <img src="https://img.shields.io/badge/Python-%3E%3D3-blue" alt="Python 3+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/MIT-blue" alt="MIT"></a>
  <a href="https://www.youtube.com/@ypyams"><img src="https://img.shields.io/badge/YouTube-ypyams-red?logo=youtube" alt="YouTube"></a>
  <a href="https://www.patreon.com/PyAMS"><img src="https://img.shields.io/badge/Support-PyAMS-orange?logo=patreon" alt="Support PyAMS"></a>
</p>

**PyAMS** (*Python for Analog and Mixed Signals*) lets you draw electronic circuits and simulate them with Python, without leaving Visual Studio Code. Open a `.dcs` file to draw and simulate a circuit, open a `.sym` file to design a symbol, and read the waveforms next to your code.

> **Prefer a stand-alone application?** The same editor and simulator are available as the **PyAMS software** for Windows and Linux, with its own Python Manager: [pyams.sf.net](https://pyams.sf.net).

<p align="center">
  <img src="https://raw.githubusercontent.com/d-fathi/PyAMS/main/images/screenshots/circuit-boost-converter.png" alt="Boost converter: schematic, waveforms and the note that explains the circuit">
  <br><em>A circuit, its waveforms and the note that explains it.</em>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/d-fathi/PyAMS/main/images/screenshots/circuit-ujt-oscillator.png" alt="UJT relaxation oscillator with the symbols library open">
  <br><em>Symbols library and a transient analysis (dark theme).</em>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/d-fathi/PyAMS/main/images/screenshots/symbol-editor.png" alt="Symbol editor with the model selection dialog">
  <br><em>Symbol editor: draw a symbol and bind it to a Python model.</em>
</p>

## Features

- **Schematic editor** for `.dcs` circuits: wires, buses (`D[0:7]`), probes, copy and paste, undo and redo, notes in HTML with formulas in LaTeX (KaTeX works offline).
- **Symbol editor** for `.sym` files: draw a symbol and bind it to a Python model.
- **Analyses:** operating point, DC sweep, transient and AC, with parameter sweeps.
- **Live simulation:** switches, push buttons, sliders and knobs change the parameters while the circuit runs; LEDs, 7-segment displays, gauges and scopes show the result.
- **Analog, digital and mixed-signal models:** passive elements, sources, diodes, BJT, MOSFET, JFET, op-amps, switches and relays, logic gates, flip-flops, counters, ADC and DAC. About 70 Python models and 90 symbols are included.
- **Waveform viewer** with zoom and hover values, a logic waveform viewer for digital signals, and export to PNG and CSV.
- **Open Python Model:** right-click a symbol to open the Python file of its model beside the schematic.
- **Python support for your own models:** `from pyams.lib import model, signal, param` is recognised in the Python files of your project (completion, hover help and no false warnings).
- **35 ready-to-run examples** in the `demo` folder of the extension, each with a note that explains it.

## Installation

1. Open VS Code and go to Extensions (`Ctrl+Shift+X`).
2. Search for **PyAMS** and click **Install**.
3. Install **Python 3** with `numpy` and `matplotlib` if you do not have them yet:

   ```bash
   pip install numpy matplotlib
   ```

The extension runs the simulations with the first Python it finds on your computer: `python`, `py -3` or `python3`, in this order. It carries the PyAMS library and its models, so you do not need to install `pyams-lib` to use the editor.

## Usage

1. Create a file with the extension `.dcs` (for example `rc.dcs`) and open it: the schematic editor starts.
2. Add components from the **Symbols library** and draw the wires.
3. Set the parameters of each part (for example `R=1KΩ`, `C=1uF`).
4. Choose an analysis, set its times or frequencies, and run it. The waveforms appear in the viewer.

To try a circuit that already works, open one of the files of the `demo` folder of the extension.

### Your own models

A model is a short Python class. Create it in your project, draw a symbol for it in a `.sym` file, and the symbol appears in the library as *Project*. The commands below make VS Code understand the PyAMS library in the Python files of your project; open the Command Palette (`Ctrl+Shift+P`):

| Command | What it does |
| --- | --- |
| `PyAMS: Recognise pyams.lib in the project's Python files` | adds the PyAMS library to the search paths of the workspace (`python.analysis.extraPaths`) |
| `PyAMS: Stop recognising pyams.lib in the project's Python files` | removes it |

## News

**v1.2.0.** Same changes as PyAMS software 1.2.0: editing the circuit while the Live Simulation runs, the Current flow option (animated dots), `on_step` / `circuit.set()` for the transient analysis, the Voltage Bar symbols and a sharp Live Scope after zooming.

**v1.1.0.** Same changes as PyAMS software 1.1.0: seven new example circuits (Chua, Lorenz, Van der Pol, Lotka-Volterra, SIR, Thermostat, DC motor with PID), a better selection box for the Port and VCC Power symbols, "Magnitude [dB]" / "Phase [deg]" titles on the AC plot, fixes of the HTML box and a code editor with a visible cursor and new syntax colours.

**v1.0.0.** Same additions as PyAMS software 1.0.0: the **Formula** element (LaTeX), the **Control** symbol library (Control, Control/Math and Control/Source) with its Python models and eight example circuits, and the OP Run fix for the probes on the voltage of an element. The history of all versions is in the [change log](CHANGELOG.md).

## Requirements

- Visual Studio Code 1.74 or newer
- Python 3 with `numpy` and `matplotlib` (the interpreter is found automatically, as described above)

## Documentation and help

- Documentation of the library, models and examples: [pyams-lib.readthedocs.io](https://pyams-lib.readthedocs.io/en/latest/)
- Website and downloads: [pyams.sf.net](https://pyams.sf.net)
- Video tutorials: [YouTube channel](https://www.youtube.com/@ypyams)
- Problems and feature requests: [github.com/d-fathi/PyAMS/issues](https://github.com/d-fathi/PyAMS/issues)

## About this folder

This is the VS Code extension of the [PyAMS repository](../../README.md). The same editor is used by the [PyAMS software](../software) (the folder `media/` is a copy: a correction made in one must be copied to the other), and the simulation engine is the [PyAMS library](../pypi-package).

| File or folder | Content |
| --- | --- |
| `extension.js`, `pyamsEditor.js` | the extension and the custom editors for `.dcs` and `.sym` |
| `pythonSupport.js` | Python completion for the project's models |
| `librarySync.js`, `symbolsSync.js`, `modelOpen.js` | library of models and symbols, *Open Python Model* |
| `media/` | the PyAMS CAD shown in the editor (webview) |
| `pyams/`, `symbols/`, `data.json` | the PyAMS Python library with its models, the symbol library |
| `demo/` | examples |

To run the extension from source, open this folder in VS Code and press `F5`. To make the package: `npx @vscode/vsce package`.

## Support PyAMS

PyAMS is free and open source. If it is useful to you, you can support its development on [Patreon](https://www.patreon.com/PyAMS). Thank you!

## License

MIT License. See the [LICENSE](LICENSE) file. &copy; D.Fathi 2017-2026
