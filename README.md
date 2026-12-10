
# PyAMS
PyAMS: Python for Analog and Mixed Signals

<h1 align="center">
    <a href="https://pyams.sourceforge.io/"><img src="images/logo.png" width="180px" alt="PyAMS"></a>
</h1>

---

<p align="center">
 
 <a href="#News">
    <img src="https://img.shields.io/badge/Version-0.8.0-blue" alt="v0.8.0">
 </a>
  <a href="#Installation">
      <img src="https://img.shields.io/badge/Python->=3-blue" alt="Python 3+">
  </a>
    
  <a href="https://github.com/d-fathi/PyAMS/blob/main/LICENSE">
      <img src="https://img.shields.io/badge/MIT-blue" alt="MIT">
  </a>
  
  <a href="https://www.patreon.com/PyAMS">
      <img src="https://img.shields.io/badge/Support-PyAMS-orange?logo=patreo" alt="Support PyAMS">
  </a>
</p>


**************
What is PyAMS?
**************


**PyAMS** (*Python for Analog and Mixed Signals*) is an open-source computer-aided design (CAD) system for Python-based circuit simulation. It is built on the `pyams_lib` library, which simplifies the **simulation of electronic circuits** and the **modeling of analog elements**, and it adds a graphical environment with custom-designed symbols.

## Two ways to use PyAMS

There are two ways to use PyAMS:

- As a **Python library** (`pyams-lib`), installed with pip.
- Inside the **CAD system** (the PyAMS application or the VS Code extension).

| Feature | Python library | CAD system |
| :--- | :--- | :--- |
| **What it is** | The `pyams-lib` package, used from your own Python scripts | The PyAMS application, or the PyAMS extension for VS Code |
| **Install** | `pip install pyams-lib` | Download from https://pyams.sf.net, or install the extension in VS Code |
| **You work with** | Python code: models, circuit, analysis | Schematics, symbols, and a waveform viewer |
| **Results** | NumPy arrays, `matplotlib` plots | Interactive Plotly waveforms |
| **The library** | Installed by pip | Already included (only `numpy` and `matplotlib` are needed) |

Both use the same `pyams` library and the same models, so a model written for one works in the other. See the `installation` documentation for details.

## News

**v0.8.0 (Current)**

### Added
- **Open Python Model:** right-click a symbol and choose `Open Python Model` to open the Python file of its model (library or project) in the built-in Python editor (a single window with one tab per model), on the line of its `class`. The editor colours the Python syntax and shows syntax errors and undefined names while you type (underlined in the code, listed at the bottom; click one to go to it); `Ctrl+S` saves. The editor has its own File/Edit menus (New Model, Open, Save As, Find/Replace, Go to Line, Comment, Next Problem), and `Tools > New Python Model...` (`Ctrl+Shift+M`) creates a model from an analog, digital or blank template. In the symbol editor, under `Model.name` of the properties panel, `Edit Model (.py)` opens the model of the symbol and `New Model...` creates one in the project folder and sets it as the model of the symbol.
- **LED glow:** the Red, Green, Blue and Yellow LEDs now glow while current flows (a soft halo on the triangle and the light arrows, in the colour of the LED). The glow can be added to any symbol in the symbol editor: `Glow when lit` and `Glow size` on a live polygon, `Glow with live shape` on the other shapes.
- **New demos:** `Chua's Circuit with Op-amps` (double-scroll chaotic oscillator), `555 Monostable` (one-shot, T = R C ln 3) and `UJT Relaxation Oscillator`. Their notes write the equations with KaTeX.

### Changed
- `Logic Gates with Switches and LEDs` uses the new glowing LEDs.



## Key features

- **Free and open source**, distributed under the MIT license.
- **Analyses:**
  1. **DC analysis:** steady-state operating point and DC sweeps.
  2. **Transient (time-domain) analysis:** behavior of the circuit over time.
  3. **AC (frequency-domain) analysis:** small-signal frequency response (magnitude and phase).
- **Interactive visualization** of the results with a Plotly-based waveform viewer, or with `matplotlib` when working directly in Python.
- **Behavioral modeling:** write your own analog elements as Python classes and use them in custom circuit designs.
- **Easy to use:** a simple interface for engineers, researchers, and students, with robust simulation of analog and mixed-signal systems.

## Related projects

- **Documentation:** https://pyams-lib.readthedocs.io/
- **Source code:** https://github.com/d-fathi/pyams
- **Package on PyPI:** https://pypi.org/project/pyams-lib/
- **Circuit design with a graphical (CAD) front-end:** https://pyams.sf.net/

## License

PyAMS is free software distributed under the **MIT** license.









