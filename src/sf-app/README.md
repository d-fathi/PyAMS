# Welcome to the PyAMS documentation

[![PyPI version](https://img.shields.io/pypi/v/pyams-lib.svg)](https://pypi.org/project/pyams-lib/)
[![Supported Python versions](https://img.shields.io/pypi/pyversions/pyams-lib.svg)](https://pypi.org/project/pyams-lib/)
[![License](https://img.shields.io/github/license/d-fathi/pyams_lib.svg)](https://github.com/d-fathi/pyams_lib/blob/main/LICENSE)

## What is PyAMS?

**PyAMS** (*Python for Analog and Mixed Signals*) is a Python library for modeling and simulating analog and mixed-signal electronic circuits. It provides:

- The ability to create **custom models** of electronic components.
- **Simulation** of circuits in different modes of operation: DC, transient (TR) and AC.
- **Visualization** of the results with `matplotlib` in Python, or with `Plotly` in the CAD system.
- Compatibility with **Python 3+ and PyPy**, on Linux, Windows and macOS.
- **Circuit design** (schematic capture, symbol design and simulation) in a CAD environment, using either:
  1. **VS Code**, with the *PyAMS extension*.
  2. The **PyAMS software**: [pyams.sf.net](https://pyams.sf.net)


## What’s New 

**v0.9.0 (Current)**

### Added
- **New layout:** one icon row above the tabs (File: New, Open, Save, Save As, Close; Edit: Undo, Redo, Cut, Copy, Paste; then the drawing tools of the active schematic or symbol). The icons are enabled or disabled according to the state (Cut/Copy need a selection, Paste a copied part, Undo/Redo follow the history). The side panels (Symbols, Properties, List of elements, Live simulation) are docked on the left, beside the drawing, and the properties panel is open when a document is first displayed.
- **Python Manager** (`Tools > Python Manager...`): download a compressed Python (latest, 3.14, 3.13 or 3.12, from a URL or a file on the disk), unpack it into the application folder and use it as the interpreter; install, remove and list packages with pip (numpy and matplotlib in one click), with a fallback to the application's own internet connection when the connection of Python is broken by an antivirus or a proxy.

### Fixed
- Clicking an element of a freshly opened file no longer marks the file as modified.
- Tabs no longer move a little when the mouse reaches them.

### Changed
- Plot dialog: `Local theme` instead of `VS Code theme`.

**v0.8.0**

### Added
- **Open Python Model:** right-click a symbol and choose `Open Python Model` to open the Python file of its model (library or project) in the built-in Python editor (a single window with one tab per model), on the line of its `class`. The editor colours the Python syntax and shows syntax errors and undefined names while you type (underlined in the code, listed at the bottom; click one to go to it); `Ctrl+S` saves. The editor has its own File/Edit menus (New Model, Open, Save As, Find/Replace, Go to Line, Comment, Next Problem), and `Tools > New Python Model...` (`Ctrl+Shift+M`) creates a model from an analog, digital or blank template. In the symbol editor, under `Model.name` of the properties panel, `Edit Model (.py)` opens the model of the symbol and `New Model...` creates one in the project folder and sets it as the model of the symbol.
- **LED glow:** the Red, Green, Blue and Yellow LEDs now glow while current flows (a soft halo on the triangle and the light arrows, in the colour of the LED). The glow can be added to any symbol in the symbol editor: `Glow when lit` and `Glow size` on a live polygon, `Glow with live shape` on the other shapes.
- **New demos:** `Chua's Circuit with Op-amps` (double-scroll chaotic oscillator), `555 Monostable` (one-shot, T = R C ln 3) and `UJT Relaxation Oscillator`. Their notes write the equations with KaTeX.

### Changed
- `Logic Gates with Switches and LEDs` uses the new glowing LEDs.

**v0.7.0**

### Added
- **Probes with live values and operating point:** during the live simulation a probe shows the changing value of its signal (`R1.I=2.1mA`, or 0/1 for a digital signal). The new `OP ▶` button of the probe runs the DC operating point and writes the value of every probe (`R1.I=215.1µA`, `Out1=5.2V`).
- **Popup menu of the schematic:** right-click gives `Cut`, `Copy`, `Paste` (enabled or disabled according to the selection and the clipboard) and, with a single symbol selected, `Rotate`, `Flip Vertical` and `Flip Horizontal`.

### Changed
- **Copy / Paste:** the pasted items follow the mouse pointer on the grid until you click (Esc or right-click cancels). Pasted items are always placed on the grid (multiples of 5), and a pasted symbol whose reference already exists gets the next free one (R1 → R3).
- **New probe look:** dark rounded box with the value in monospace (green for voltage, amber for current) and a very thin dashed line to the signal.

### Fixed
- **Wires follow symbols:** rotating, flipping or moving a symbol no longer detaches its wires, including wires joined to the middle of another wire.
- **Probe `Select signal`:** lists the signals of your real circuit and joins the probe to the signal with a dashed line.
- **`Select Model` dialog:** no longer stays on *Loading models…* when the opened folder is very large.

**v0.6.0**

### Added
- **Digital design and logic waveforms:** a logic waveform viewer in the Time Domain analysis (digital signals shown from the `Y axe outputs`), a new `Digital` symbol category (clock, gates NOT / AND / OR / NAND / NOR / XOR / XNOR, 3-input gates, latches, flip-flops, counter, registers, shift register, LFSR, multiplexers, adders...) and the models `AND3`, `OR3`, `NAND3`, `NOR3`.
- **Buses:** a wire or pin named `D[0:7]` is a bus of 8 lines. Drawing, width check between pins and wires, and the generated netlist (list of nodes) are supported.
- **Mixed-signal converters:** `ADC` / `DAC` symbols and the models `ADC_analog`, `DAC_analog`, `ADC_clocked`, `DAC_clocked`, with an 8-bit ADC, bus and DAC demo.
- **New symbols:** Timer 555, Comparator, and LEDs (Red, Green, Blue, Yellow) with the `LED` model.
- **Symbol editor:** new *Closed path* tool (filled polygon with curved segments).
- **Wire name label:** *Show name* option in the wire properties.
- **New demos:** astable 555, comparator with hysteresis, relaxation oscillator, Hartley and Colpitts oscillators, logic gates with switches and LEDs (live), 8-bit ADC and DAC with a bus.

### Changed
- **Panels:** *List of elements* and *Live simulation* open at the top left like *Symbols library*; Properties stays on the right. Better panel widths, and the symbols library height follows the window.
- **Live simulation:** *Step* and *Speed* are saved in the circuit file.

### Fixed
- **Copy / Cut / Paste:** the context-menu items now work, and copying inside a text box (dialogs, Explorer rename) no longer copies the circuit.
- **Selection box and pin names:** the box of parts containing arcs (XOR, XNOR) and its margins are symmetric; pin names are placed correctly.
- **Junction dots** follow the z-order of the wires.

**v0.5.0**

### Added
- **Switches and relays:** manual switches (SPST, SPDT), voltage- and current-controlled switches (`Switch`, `SwitchV`, `SwitchI`) and relays (SPST, SPDT) with their symbols and models. The switch widgets have a *Line width* property.
- **New symbols:** Zener Diode, Tunnel Diode and Diode Bridge (the `DiodeBridge` model is built with the new `subcircuit()`).
- **New demos:** RC charge / discharge with SPDT and SPST switches (live), a full-wave bridge rectifier fed by a transformer (with discrete diodes and with the Diode Bridge), Zener DC sweep and clipper, and two tunnel diode oscillators. Each demo has a detailed HTML note.

### Changed
- **Better wire (net) editing:**
  - Moving a part keeps its wires attached to the pins; a wire that is no longer straight is broken into horizontal / vertical segments.
  - A dragged wire point never leaves a diagonal segment.
  - Two wires that meet end to end become one wire.
  - Junction dots are drawn where a branch really leaves the other wire, and take the colour of the wire.
  - **Esc** or the **right mouse button** ends the wire being drawn, and the wire tool stays active for the next wire.

### Fixed
- Live simulation of digital models (relays, gates, flip-flops, counters): the digital part was never stepped, so a digital model did not change state.
- A simulation could fail at start when the opened folder contained a Python installation or a copy of installed packages (`numpy`, `scipy`, compiled `.pyd` files).

**v0.4.0**

### Added
- **Live simulation:** run a circuit with Python while you operate it. Switches, push buttons, sliders and rotary knobs change model parameters; LEDs, 7-segments, gauges, bars, value displays, polygon segments and scopes show the results. Step and speed (real time) are adjustable, with Pause and Reset.
- **Live widgets** drawn in the symbol editor and bound to a parameter, signal or pin of the model, including SPST / SPDT / push switches and the automatic switch and automatic transfer switch for relay circuits.
- Optional `def live(self)` in a model, called after every accepted step to write output parameters for the widgets.
- Demos in `demo/live/`: Live Demo and Relay Circuit.

**v0.3.1** 

1. Updated PyAMS extension for VS Code.
1. Updated **PyAMS software** ([pyams.sf.net](https://pyams.sf.net)).
2. Updated **PyAMS library**.
3. Updated **PyAMS models**.
4. **Documentation Enhancements:** Updated the official documentation ([Read the Docs](https://pyams-lib.readthedocs.io/en/latest/)).

### Added
- Added new demo circuits: half-wave rectifier, common-emitter amplifier, inverting amplifier, DIAC Relaxation Oscillator, and RLC Band-Pass Filter.
- Added support for rendering math formulas in HTML notes using KaTeX (fully functional offline under webview CSP).
- Added project `.sym` files to the symbols panel list (appended after library models, named "Project" or "Project/sub...").
- Added automatic inclusion of project folders containing `.py` files to `PYTHONPATH` when running a circuit.

### Changed
- **Major Architecture Change:** All analyses now run exclusively through the native PyAMS engine.
- "PyAMS Circuit" across the user interface.
- Updated DC operating point analysis to use native PyAMS methods (`startPyAMSOp`/`stopPyAMSOp`), removing legacy `parseSpiceResults_` and `execOp` functions.
- Updated drawing area and grid colors to align with the new PyAMS logo.
- Improved the HTML editor and optimized HTML notes to display as thumbnails with Home zoom.
- Standardized time unit labels on schematics (e.g., "Sec", "sec", "seconds" are now uniformly displayed as "s").


### Fixed
- Fixed an issue where project models were not found when the project directory was located inside the extension folder.
- Fixed symbol linking in the "Select Model" dialog to correctly preserve the origin of chosen project models and generate accurate import statements (e.g., `from MyResistor import MyResistor`).
- Fixed a missing `break` statement in `OPCheck` within the properties dialog.


## Key Features
- **Graphical Schematic Designer:** Intuitive interface for drawing and designing circuit schematics.
- **Advanced Simulation Engine:** Powered by **pyams.lib** for accurate analog and mixed-signal circuit simulations (DC, AC, Transient).
- **Interactive Waveform Viewer:** Visualize and analyze simulation results with an interactive graph viewer, featuring PNG export capabilities.
- **Extensive Component Library:** Includes a wide range of **pyams.models**  (BJT, MOSFET, JFET, Diodes, OP-AMPs, and more).
- **Cross-Platform:** Built with ElectronJS, offering a seamless experience on Windows and Linux.

## Installation

### PyAMS software (desktop application, Electron)
1. Install **Python 3** with `numpy` and `matplotlib` (`pip install numpy matplotlib`).
2. Install PyAMS with `PyAMS-<version>-Setup-x64.exe` (or run the portable `.exe`, or the Linux `AppImage` / `.deb`).
3. Start **PyAMS**. If Python is not found automatically, click the Python indicator in the status bar
   (or **Tools > Set Python Path...**). **Tools > Check Python Environment** shows what is detected.

Build it yourself: see [BUILD.md](BUILD.md).

### PyAMS extension (VS Code)
The same CAD system is also available as a VS Code extension (Extensions > search "PyAMS" > Install).

## Usage
1. Start PyAMS: the start page offers **New Circuit**, **New Symbol**, **Open File...**, recent files and examples.
   Every file opens in its own tab.
2. Add components from the library and draw the schematic. The folder of the open file is the *project*:
   its `.sym` symbols (list "Project") and its Python models (`.py`) are available automatically.
3. Run the simulation and view the waveform results.
4. Save with **Ctrl+S**. Circuits are `.dcs` files and symbols are `.sym` files.

## Requirements
- Windows 10/11 (x64) or Linux (x64)
- Python 3 with `numpy` and `matplotlib`

## Document
- https://pyams-lib.readthedocs.io

## License
MIT License - See LICENSE file for details

## Support
For issues and feature requests, please visit: https://github.com/d-fathi/PyAMS/issues