# PyAMS
PyAMS: Python for Analog and Mixed Signals

<h1 align="center">
    <a href="https://pyams.sourceforge.io/"><img src="images/logo.png" width="180px" alt="PyAMS"></a>
</h1>

---

<p align="center">
 
 <a href="#news">
    <img src="https://img.shields.io/badge/Version-1.1.0-blue" alt="v1.1.0">
 </a>
  <a href="#installation">
      <img src="https://img.shields.io/badge/Python->=3-blue" alt="Python 3+">
  </a>
    
  <a href="https://github.com/d-fathi/PyAMS/blob/main/LICENSE">
      <img src="https://img.shields.io/badge/MIT-blue" alt="MIT">
  </a>
  
  <a href="https://www.youtube.com/@ypyams"><img src="https://img.shields.io/badge/YouTube-ypyams-red?logo=youtube" alt="YouTube"></a>
  <a href="https://www.patreon.com/PyAMS">
      <img src="https://img.shields.io/badge/Support-PyAMS-orange?logo=patreon" alt="Support PyAMS">
  </a>
</p>

**PyAMS software** is a free desktop application for drawing electronic circuits and simulating them with Python. You draw the schematic, press a button, and read the waveforms. The behaviour of every component is a short Python model that you can open, read and change, so the same tool serves students, teachers and engineers who build their own models.

<p align="center">
  <img src="images/editor.webp" width="860" alt="PyAMS software: schematic editor with a circuit and its notes">
</p>

## Contents

- [News](#news)
- [Features](#features)
- [Screenshots](#screenshots)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Examples](#examples)
- [Other ways to use PyAMS](#other-ways-to-use-pyams)
- [Repository](#repository)
- [Documentation](#documentation)
- [Publications](#publications)
- [Support PyAMS](#support-pyams)
- [License](#license)

## News

**v1.1.0**

- **Seven new examples** for the Control library: Chua's circuit, Lorenz attractor, Van der Pol oscillator, Lotka-Volterra, SIR epidemic model, thermostat and DC motor with PID. Several use the second order solver option `order = 2`.
- **Port and VCC Power**: the selection box surrounds the whole symbol and follows edits, rotation and flip.
- **AC plot**: the axes are titled *Magnitude [dB]* and *Phase [deg]*.
- **HTML box**: the edit button works on new boxes, the card fills the box and narrow boxes stack their columns.
- **Code editor** (HTML/CSS): visible cursor, new syntax colours, aligned line numbers.
- **Software**: examples open without a "modified" mark; a new circuit no longer opens in symbol mode by mistake.
- The VS Code extension has the same changes.

**v1.0.0**

- **Formula element.** A mathematical formula written in LaTeX and drawn with KaTeX (offline), in circuits and in symbols, with the option *Rotate with symbol*.
- **Control library** for block diagrams, in volts, about 55 elements with their Python models, in three lists: *Control* (Gain, Integrator, Derivative, Sum, PID, transfer functions, Saturation, Delay, Sample and Hold, Hysteresis, I2V, V2I...), *Control/Math* (Mul, Division, Pow, Exp, Log, Sin, Cos, Sqrt, Abs, Min, Max...) and *Control/Source* (Step, Ramp, Constant, Time, Sine, Square, Sawtooth, Triangle...). Eight example circuits are included.
- **OP Run** shows the voltage of an element on its probe (`R1.V`), and starts as soon as Run is pressed.
- The VS Code extension has the same additions.

**v0.9.0**

- **New layout.** One icon row above the tabs: *File* (New, Open, Save, Save As, Close), *Edit* (Undo, Redo, Cut, Copy, Paste) and the drawing tools of the active schematic or symbol. Icons are enabled only when they can be used. The side panels (Symbols, Properties, List of elements, Live simulation) are docked on the left beside the drawing, and the rulers use the colours of the application.
- **Python Manager** (`Tools > Python Manager...`). Download a compressed Python (latest, 3.14, 3.13 or 3.12, from a URL or from a file on your disk), unpack it into the application folder and use it as the interpreter. Install, remove and list packages with pip, `numpy` and `matplotlib` in one click.
- Clicking an element of a file you just opened no longer marks it as modified; tabs no longer move when the mouse reaches them.
- *Support PyAMS* links in the Help menu, the Start page and the About window.

The full history is in the [change log](src/software/CHANGELOG.md).

## Features

- **Schematic capture** with wires, buses (`D[0:7]`), junctions, labels, probes, copy and paste, undo and redo, rotation and flipping.
- **Symbol design.** Draw your own symbols (lines, rectangles, ellipses, arcs, polygons, closed paths, pins, text) and bind each one to a Python model.
- **Analyses.** Operating point, DC sweep, transient (time domain) and AC (frequency domain), with parameter sweeps.
- **Live simulation.** Run a circuit while you operate it: switches, push buttons, sliders and knobs change the parameters; LEDs, 7-segment displays, gauges and scopes show the result.
- **Analog and mixed-signal models.** Resistors, capacitors, inductors, transformers, diodes (Zener, tunnel, LED), BJTs, MOSFETs, op-amps, switches and relays, sources, logic gates, flip-flops, counters, ADC and DAC. More than 90 models ship with the application.
- **Waveform viewer.** Interactive plots with zoom, hover values, logic waveforms for digital signals, and export to PNG and CSV.
- **Built-in Python editor** to write and test models, with *Open Python Model* from the schematic.
- **Notes in HTML** inside the circuit, with formulas written in LaTeX (KaTeX works offline).
- **Python Manager** to install a private Python and its packages from inside the application.
- Windows and Linux. Open source, MIT licence.

## Screenshots

| Start page | Simulation |
|:---:|:---:|
| <img src="images/start.webp" alt="Start page" width="420"> | <img src="images/simulate.webp" alt="Transient analysis" width="420"> |
| **Symbol editor** | **Python editor** |
| <img src="images/symbol.webp" alt="Symbol editor" width="420"> | <img src="images/pyeditor.webp" alt="Python editor for models" width="420"> |

## Installation

1. **Install Python 3** with `numpy` and `matplotlib`. The simulations run in Python. If you do not have it, the application can install one for you: `Tools > Python Manager...`.
2. **Download PyAMS software** from [SourceForge](https://sourceforge.net/projects/pyams/):
   - **Windows:** the installer (Setup, x64), or the portable version (unzip and run `PyAMS.exe`). If Windows SmartScreen warns about an unknown publisher, click *More info* then *Run anyway*.
   - **Linux:** the AppImage (`chmod +x PyAMS-*.AppImage && ./PyAMS-*.AppImage`) or the `.deb` package (`sudo apt install ./pyams-*.deb`).
3. Start PyAMS. `Tools > Check Python Environment` tells you whether the interpreter and its packages are found; `Tools > Python Manager...` fixes what is missing.

**Run from source** (needs [Node.js](https://nodejs.org/)):

```bash
cd src/software
npm install
npm start
```

## Quick start

1. **New Circuit** on the Start page (`Ctrl+N`).
2. Open the **Symbols library** and place a source, a resistor and a capacitor. Draw the wires with the *Wire* tool.
3. Double-click a part to set its parameters (for example `R=1KΩ`, `C=1uF`).
4. Choose the analysis (*Time Domain*), set the start, stop and step times, and press **Run**.
5. Pick the signals to display in the waveform viewer.

Or open one of the examples from the Start page and press **Run**.

## Examples

The application ships with ready-to-run circuits, each with a note that explains it:

- **Rectifiers and filters:** half-wave and full-wave rectifiers, diode bridge with transformer, RC transient, RLC band-pass, Chebyshev low-pass filter.
- **Amplifiers:** common-emitter amplifier, inverting amplifier, current mirror.
- **Oscillators and timers:** 555 astable and monostable, op-amp astable, relaxation oscillators (DIAC, UJT, comparator), Hartley, Colpitts, MOSFET ring oscillator, Chua's circuits (BJT and op-amp), tunnel-diode oscillator.
- **Nonlinear and threshold circuits:** Schmitt triggers, Zener clipper and DC sweep.
- **Digital and mixed signal:** counter with flip-flops and wave viewer, 8-bit ADC and DAC with a bus (clocked and with digital models).
- **Live simulation:** switches, LEDs, relays and widgets you can operate while the simulation runs.

## Other ways to use PyAMS

The application is the easiest way to start. The same engine is available in two other forms:

- **PyAMS extension for Visual Studio Code.** Schematic capture, symbol design and simulation inside VS Code. See [`src/vscode-extension`](src/vscode-extension).
- **PyAMS library for Python** ([`pyams-lib` on PyPI](https://pypi.org/project/pyams-lib/)). Describe the circuit in a script and plot the results with `matplotlib`:

  ```bash
  pip install pyams-lib
  ```

  ```python
  from pyams.lib import circuit
  from pyams.models.TrapezoidVoltage import TrapezoidVoltage
  from pyams.models.Resistor import Resistor
  from pyams.models.Capacitor import Capacitor

  cir = circuit()
  cir.addElements({
      'V1': TrapezoidVoltage('in', '0'),
      'R1': Resistor('in', 'out'),
      'C1': Capacitor('out', '0'),
  })
  cir.elements['V1'].setParams('V0=0V V1=5V Tr=10us Tf=10us')
  cir.elements['V1'].setParams('Tw=5ms T=10ms')
  cir.elements['R1'].setParams('R=1KΩ')
  cir.elements['C1'].setParams('C=1uF')
  cir.setOutPuts('in', 'out')
  cir.analysis(mode='tran', start=0, stop=0.02, step=1e-5)
  cir.run()
  cir.plot()
  ```

## Repository

```
PyAMS/
├── src/
│   ├── software/          PyAMS software (Electron application)   <-- main product
│   ├── vscode-extension/  PyAMS extension for Visual Studio Code
│   └── pypi-package/      PyAMS library for Python (pyams-lib)
├── images/                pictures used by this page
└── README.md
```

## Documentation

- Documentation, models and examples: [pyams-lib.readthedocs.io](https://pyams-lib.readthedocs.io)
- Website and downloads: [pyams.sf.net](https://pyams.sf.net)
- Video tutorials: [YouTube channel](https://www.youtube.com/@ypyams)
- Report a problem or ask for a feature: [Issues](https://github.com/d-fathi/PyAMS/issues)

## Publications

Articles published about PyAMS (click a DOI to open the article):

1. [10.3906/elk-1601-156](https://doi.org/10.3906/elk-1601-156) (2016)
2. [10.18178/ijeetc.10.4.233-242](https://doi.org/10.18178/ijeetc.10.4.233-242) (2021)
3. [10.1007/s10825-026-02536-1](https://doi.org/10.1007/s10825-026-02536-1) (2026)

If PyAMS helps your research or teaching, please cite these articles.

## Support PyAMS

PyAMS is free and open source. If it is useful to you, you can support its development on [Patreon](https://www.patreon.com/PyAMS). Thank you!

## License

[MIT License](LICENSE) &copy; D.Fathi 2017-2026
