# Changelog

All notable changes to PyAMS will be documented in this file.

## [1.2.0] - 2026-12-28

### Added
- **Editing the circuit while the Live Simulation runs**: moving wires or parts changes nothing; a changed parameter value (e.g. R) is sent to the running Python session and the time and the state go on; a changed structure (element added or deleted, wire connected or disconnected, other model, another signal of a probe) shows "Circuit changed" in the panel with a Restart now button and restarts automatically after 2 s.
- **Current flow** option in the Live Simulation panel: animated dots show the direction and relative size of the current in every wire and pin (conventional current; the dots slow down as the current falls and stop below 1 µA). Saved with the circuit.
- The Pause button of the Live panel is orange while the simulation is paused.
- `on_step` callback for the transient analysis of the library: `circuit.analysis(mode='tran', ..., on_step=fn)` calls `fn(t, v, circuit)` after every accepted step; `circuit.set("Element.Parameter", value)` changes a parameter and `"stop"` ends the run early.
- Symbols **Voltage Bar** and **Voltage Bar with Resistor** (library Source), with one pin, and the models `VoltageBar` (V(p) = Vdc relative to ground) and `VoltageBarR` (Vdc through a series resistance R, e.g. a pull-up).

### Fixed
- Live Scope: the curves and the text were blurry after zooming the circuit page in; the scope is now redrawn at the new size.
- Live Simulation: selecting another signal for a probe while the simulation runs kept the old name and showed the old signal with the wrong unit.

## [1.1.0] - 2026-12-22

### Added
- Seven new example circuits (menu Examples): **Chua's Circuit**, **Lorenz Attractor**, **Van der Pol Oscillator**, **Lotka-Volterra Predator-Prey**, **SIR Epidemic Model**, **Thermostat** and **DC Motor Speed Control (PID)**, built with the Control library. Several use the simulation option `order = 2` (second order); its description in the Options dialog was improved.

### Fixed
- Same fixes as PyAMS software 1.1.0 for the shared editor: selection box of the Port and VCC Power symbols (whole symbol, updated on edit, rotate and flip); AC plot axes titled "Magnitude [dB]" and "Phase [deg]"; HTML box (edit button on a new box, card filling the box, narrow box reflow); HTML/CSS code editor (visible cursor, vivid syntax colours, line numbers aligned).

## [1.0.0] - 2026-12-18

### Added
- Same additions as PyAMS software 1.0.0: the **Formula** element (LaTeX drawn with KaTeX, with *Rotate with symbol*); the **Control** symbol library (lists Control, Control/Math and Control/Source, about 55 elements) with its Python models; eight example circuits for it in `demo`.

### Fixed
- Probe **OP Run**: probes on the voltage of an element (`R1.V`...) now show their value; the analysis starts when Run is pressed.

## [0.9.0] - 2026-12-11

### Changed
- Version number aligned with PyAMS software 0.9.0. No other change in the extension.

## [0.8.0] - 2026-12-02

### Added
- Popup menu of the schematic: `Open Python Model` (with one symbol selected) opens the Python file of the model of the symbol, editable, in an editor beside the schematic, on the line of its `class`. It is disabled when the symbol has no Python model. Library models are found in `pyams/models`, project models in the opened folders.
- New demo `Chua's Circuit with Op-amps.dcs`: Chua's double-scroll chaotic oscillator, with the nonlinear resistor (Chua's diode) built from two op-amps.
- New demo `UJT Relaxation Oscillator.dcs`: UJT relaxation oscillator (sawtooth on the emitter, pulses on B1 and B2) using the `Semiconductor/UJT.sym` symbol.
- New demo `555 Monostable.dcs`: 555 timer one-shot, pulse width T = R C ln 3, with a trapezoid trigger source and the equations of the note written in KaTeX.

### Changed
- LED symbols (Red, Green, Blue, Yellow) now glow while current flows: when the LED is lit in the live simulation, the triangle and the two light arrows get a two-layer soft halo in the colour of the LED; it is off when the LED is off. `Logic Gates with Switches and LEDs.dcs` is updated with the new symbols.
- Symbol editor: a live polygon has the new properties `Glow when lit` and `Glow size` (0-10), and the polylines, polygons, rectangles and ellipses of the symbol have `Glow with live shape`, so any symbol can glow with its live polygon (attributes `wglow` and `wglowsize`).

## [0.7.0] - 2026-11-27

### Added
- Probes in the live simulation: the probe shows the changing value of its signal (`R1.I=2.1mA`; a digital signal shows 0 or 1); the box keeps the widest size reached so it does not jump. The signals of the probes are added to the outputs of the live session; when the simulation stops the probe returns to its previous text. New file `media/live/liveProbe.js`.
- Probe `OP ▶` (function `opAnalysis`): runs the DC operating point of the circuit and writes the value of the signal of every probe in it (for example `R1.I=215.1µA` or `Out1=5.2V`). The OP dialog and the Python script accept the list of the signals to report.
- Own popup menu of the schematic (right mouse button): `Cut`, `Copy` and `Paste` (enabled or disabled according to the selection and to the clipboard) and `Rotate`, `Flip Vertical` and `Flip Horizontal` (only when a single symbol is selected). It replaces the menu of VS Code on the schematic; dialogs and panels no longer show any menu (text boxes keep the native one).

### Changed
- **Copy / paste** — pasted items now follow the mouse pointer, snapped to the grid, until you click to place them (Esc / right-click cancels); without a pointer, repeated pastes are offset by 10, 20, 30… so they no longer pile up. Pasted symbols, wires and texts are always placed on the grid (multiples of 5), even when the copied items were off-grid. A pasted symbol whose reference already exists gets the next free reference (e.g. R1 → R3).
- New look of the probe: a dark rounded box with a slate border and the value in a monospace font (green for a voltage, amber for a current); the dashed line to the signal is now very thin. Probes of old files take the new look.

### Fixed
- Moving, rotating or flipping a symbol no longer detaches a wire that is joined to the middle of the wire attached to the symbol's pin (T junction, e.g. the amplifier input wire on a capacitor); the junction wire now follows the re-routed wire.
- Probe: `Select signal` opened a dialog filled with a fixed example circuit and did nothing with the choice. It now lists the signals of the real circuit, writes the name of the chosen signal in the probe and joins the probe with a dashed line to the place of the signal (the wire, or the part; red for a current). The missing function `parseSignal` was added and `getPosRef` no longer fails on a wire without a straight segment.
- Rotate, `Flip Vertical` and `Flip Horizontal` (toolbar, shortcuts and popup menu) detached the wires from the pins of the part: the wire ends now follow the pins, with the same routing as when the part is dragged.
- The `Select Model` dialog (`Model.name`) stayed on `Loading models...` and then showed no model when the opened folder was very large (for example a whole drive): the search of the project models walked every folder, with no limit, until the 30 s time-out, and the library models were lost with it. The search of the project folder is now limited (depth 8, 20000 folders, 8 s, files up to 1 MB) and never enters a Python installation, a virtual environment or a folder of installed packages, so the library models always appear.

## [0.6.0] - 2026-11-25

### Added
- Symbol `Timer 555` (category `Analog ICs`) for the model `Timer555` (pins `trig`, `thres`, `ctrl`, `reset`, `disch`, `out`, `vcc`, `gnd`; `vcc` on top and `gnd` at the bottom) and the demo `demo/Astable with 555 Timer.dcs`: an astable multivibrator (R1 = 1k, R2 = 10k, C1 = 100n, time domain 0 ... 8 ms) with a note that explains the formulas. In the PyAMS simulation the period is 1.476 ms (formula 1.455 ms).
- Symbol `Comparator` (category `Analog ICs`; pins `p`, `n`, `out`; shows the parameter `Vhys`) for the model `Comparator`, and the demo `demo/Comparator with Hysteresis.dcs`: a 1 kHz sine wave (2.5 V +/- 2 V) compared with a 2.5 V reference with `Vhys` = 1 V (time domain 0 ... 5 ms; in the PyAMS simulation the output rises at 3.06 V and falls at 1.94 V).
- Demo `demo/Relaxation Oscillator with Comparator.dcs`: a relaxation oscillator with the `Comparator` model (R, R2 positive feedback, R1 and C1 negative feedback; `Vol` = -5 V, `Voh` = 5 V, `Vos` = 1 mV to start). Time domain 0 ... 10 ms; the period in the PyAMS simulation is 2.2 ms (formula: 2.2 ms).
- Demo `demo/Hartley Oscillator.dcs`: a Hartley oscillator (tapped inductor L1 + L2 with C1 = 1 nF, NPN transistor with the tap on the supply, 12 V). Time domain 0 ... 400 us; the frequency in the PyAMS simulation is about 354 kHz (formula: 356 kHz). `C1` has an initial voltage (`Ic` = 1 V) to start the oscillation.
- Demo `demo/Colpitts Oscillator.dcs`: a Colpitts oscillator (L1 = 100 uH with the divider C1 = C2 = 2 nF whose midpoint is grounded, NPN transistor with a biased base, RFC, 12 V). Time domain 0 ... 200 us; the frequency in the PyAMS simulation is about 510 kHz (formula: 503 kHz). `L1` (`InductorIc`) has an initial current (`Ic` = 10 mA) to start the oscillation.
- Logic waveform viewer (Time Domain analysis): digital signals are added from the `Y axe outputs` of an analysis. In the `Signal selection` dialog opened by `Add output` the digital signals (`dsignal`) of the models are listed (violet marker, e.g. `U1.D`, `U1.Clk`: a bit or a bus, with its nodes) next to the voltages and currents. A digital output is drawn above the analog plot, VHDL style, in the same Plotly plot and sharing the time axis: a single bit as a step trace, a bus as hexagon segments with its value written inside (hex by default; the value is hidden when the segment is too narrow and appears after a zoom; the hover shows it in full). Under the outputs, `Format <name>` (`bit`, `hex`, `bin`, `dec`) and `Logic threshold (V)`: one value (`1.5`) or a pair `low,high` (`1.0,3.0`); a bus whose bits lie in the band between them is drawn red as unknown (X). The nodes of a digital output are added to the simulation outputs automatically. Without digital outputs the plot is the same as before. `pyams/listParameters.py` reports the `dsignals` of every model (name, direction, width, nodes); the hidden `_ds_*` nodes of a `dsignal` are no longer listed as signals. Files of the first version of this feature (`Digital rows (wave)` section) are converted into digital outputs when the analysis is opened. `waveExpand`, `waveMigrate`, `waveOptions`, `waveTraces`, `waveFitText` (`analysis.js`), `makePyAMSPlot` (`drawing.js`), `getSignalDialog(..., {digital})` (`signalDialog.js`). The three converter demos use it (`clk` and `D[0:7]` in hex above `vin` and `aout`).
- Symbols of the digital models in a new `Digital` category: `Digital Clock` (`DigitalClock`: pin `out`, parameters `Freq`, `Duty`, `Td`), `Counter` (`Counter`: pins `clk` and the bus `s[0:2]`) and `D Flip-Flop` (`DFF`: pins `d`, `clk`, `q`, `qn`). Demo `Digital Counter and Flip-Flop with Wave Viewer.dcs`: the example `wave_example.py` as a circuit (clock, 3-bit counter, toggle flip-flop, RC filter) with `clk`, `q0` and the bus `count` in hex, bin and dec drawn above the analog output `lp`.
- Symbols of the logic gates of `Gates.py` in the `Digital` category: `NOT` (a polygon and the negation circle), `AND`, `OR`, `NAND`, `NOR`, `XOR` and `XNOR` (the body is one closed path with curved segments, the back arc of `XOR`/`XNOR` is an arc, the negation circle an ellipse). Pins `a`, `b` (inputs) and `y` (output), their names hidden. The symbol `D Flip-Flop` points to its real file `FlipFlops.py`.
- Symbol editor: a new tool **Closed path** (next to Polygon). It draws a filled polygon whose segments can be curved: the list `Curved segments` in the properties gives one value per segment (0 = straight, 1 = half circle, the sign gives the side of the curve). The vertices are edited like those of a polygon, the shape is moved, turned and flipped with the symbol, and a vertex added on a curved segment shares its curve between the two new segments.
- Logic gates with three inputs: the models `AND3`, `OR3`, `NAND3` and `NOR3` (`pyams/models/Gates3.py`, to be exported in `pyams/models/__init__.py` with `from .Gates3 import AND3, OR3, NAND3, NOR3`) and their symbols in the `Digital` category (same drawing as the 2-input gates, inputs `a`, `b`, `c`, output `y`).
- Symbols (category `Digital`) for the digital models that had none: `JK Flip-Flop`, `T Flip-Flop`, `SR Latch`, `D Latch`, `Register`, `Shift Register`, `LFSR`, `Multiplexer`, `Demultiplexer`, `Decoder`, `Priority Encoder`, `Magnitude Comparator`, `Parity Generator`, `Binary to Gray`, `Gray to Binary`, `Seven Segment Decoder` and `Adder`. The buses have 4 bits (`[0:3]`): change the range in the pin name to get another width. The optional pins (reset, set, enable) are left out.
- The symbols of the category `Digital` are ordered by function: clock, gates (2 then 3 inputs), latches and flip-flops, counter and registers, combinational blocks, adder.
- Symbols `LED Red`, `LED Green`, `LED Blue` and `LED Yellow` (category `Semiconductor`) and the model `LED` (`pyams/models/LED.py`, to be exported in `pyams/models/__init__.py` with `from .LED import LED`): a diode given by its forward voltage `Vf` (1.9 / 2.2 / 3.0 / 2.1 V). The triangle of the symbol is a live segment bound to the parameter `lit`, so it lights up in the Live simulation.
- Demo `demo/live/Logic Gates with Switches and LEDs.dcs` (Live simulation): the gates NOT, OR, NOR, XOR and XNOR share the two inputs A and B, each driven by an SPST switch with a pull-down resistor, and every output lights a LED through a resistor.
- Wire name label: the Properties panel of a wire has a new line `Show name` (`false` / `true`). `true` writes the Reference of the wire next to it, as a text that can be dragged anywhere (it is an ordinary text: font size, family, weight, style and colour are changed in its own Properties panel). The text is always the current Reference, so it follows a rename; it keeps its place relative to the wire, so it moves with the wire when a part or a wire point is moved; it is parallel to the nearest segment (rotated 270 degrees beside a vertical segment, also after being dragged next to one); it has the colour of the wire until its colour is changed by hand; it is saved in the `.dcs` (attributes `nlabel` on the wire, `netlabel` on the text); `false`, or deleting the wire, removes it. One label per wire (all the segments with the same Reference). `netLabelSet`, `netLabelShown`, `netLabelUpdate` (`cnode.js`), called at the end of every connectivity update.
- Models `DAC_analog` and `ADC_analog` (`pyams/models/DAC_analog.py`, `ADC_analog.py`; the clocked digital `DAC` and `ADC` are unchanged) with node-list terminals: `DAC_analog(["D0", ..., "D7"], "aout")` and `ADC_analog("ain", ["D0", ..., "D7"])`; the number of bits is the length of the list (D0 = LSB). DAC: `Vout = Vref * code / 2^N` through `Ro`, a node is a 1 above `Vth` (smooth transition `Vw`), the inputs draw no current. ADC: ideal continuous-time converter, `code = floor(Vin / Vref * 2^N)` limited to 0 ... 2^N - 1, every output driven to `Voh` / `Vol` through `Ro` (smooth transition `Vw` in LSB). Symbols `DAC` and `ADC` in the new `Mixed-Signal` library: a body with an analog pin and a thick bus pin `D[0:7]`, and a `Vref` parameter text.
- Demo circuit `8-bit ADC and DAC with a Bus` (`demo`): a 1 kHz sine wave (2.5 V +/- 2.4 V) goes through an 8-bit ADC, the bus `D[0:7]` and an 8-bit DAC. Time-domain analysis 0 to 2 ms plots `vin`, `aout` and the MSB `D7`: the output is the staircase of the input (1 LSB = 19.5 mV, `vin - aout` between 1.4 mV and 18.6 mV). Carries a detailed HTML code note.
- Mixed-signal use of the digital models `ADC` and `DAC` (`ADC.py`, `DAC.py`, unchanged): symbols `ADC` (pins `ain`, `clk` and the bus pin `D[0:7]`) and `DAC` (bus pin `D[0:7]` and `aout`) in `Mixed-Signal`, whose bus pins give the models their node list, e.g. `ADC("vin", "clk", ["D0", ..., "D7"])`. The symbols of the continuous models are now `ADC Analog` and `DAC Analog` (models `ADC_analog` and `DAC_analog`). Demo `Mixed-Signal 8-bit ADC and DAC (Digital Models)`: sine wave, 16 kHz clock, ADC, bus, DAC, load; the output is the staircase of the input, within 5 mV of the ideal code (the DAC output resistance).
- Clocked converters `ADC_clocked` and `DAC_clocked` (`pyams/models/ADC_clocked.py`, `DAC_clocked.py`), node-list terminals like `ADC_analog` / `DAC_analog`: `ADC_clocked("ain", "clk", ["D0", ..., "D7"])` samples the input on the rising edge of the clock and holds the code; `DAC_clocked(["D0", ..., "D7"], "clk", "aout")` captures the bus on the rising edge and holds the output. The edge is found where the clock crosses `Vth`, and the input / bus is read at that instant by interpolation between the two accepted points, so the result does not depend on the time step (the clock needs a finite rise time; use the analysis option `max_step`). Outputs through `Ro` with a time constant `Tau`. Symbols `ADC Clocked` and `DAC Clocked` (a clock wedge on the `clk` pin) in `Mixed-Signal`, and the demo `Clocked 8-bit ADC and DAC with a Bus`: the pair is a pipeline with a delay of one clock period; the 29 edges checked match the ideal code within 0.5 mV.
- Buses, phase 3 (netlist): a pin named `D[0:7]` connected to a wire named `D[0:7]` is written in the generated code as the list of its nodes, in the order of the name, e.g. `S = DAC(["D0", "D1", "D2", "D3", "D4", "D5", "D6", "D7"], "aout")` (`D[7:0]` gives `D7` ... `D0`). A bus pin that is not connected gets a list of `"0"`. A pin whose width differs from its wire keeps the wire name as a string (the width check marks it). Other pins and wires, and the `pins` of the net list used by the Live simulation, are unchanged: the generated code of the 27 demos is identical. `busNodeNames`, `netListPinsBus` (`codePy.js`).
- Buses, phase 2 (width check): a pin connected to a wire of a different width (a bus pin `D[0:3]` on a normal wire, a normal pin on a bus, `D[0:3]` on `D[0:7]`) shows the green square of an unconnected pin in the schematic (the pin stays connected in the netlist) (tooltip: part, pin, widths) and listed in `drawing.busErrors`. Pins of standard parts (GND, ports) are not checked. `busCheck` (`cnode.js`), run after every connectivity update. The simulation is not blocked yet.
- Buses, phase 1 (drawing only): a wire whose Reference is written `D[0:7]` in the Properties panel is a bus of 8 lines (`D0` to `D7`; `D[7:0]` is accepted too, any name and any width of 2 or more). It is drawn thick (3 px) with larger junction dots. A pin named `D[0:7]` in the symbol editor is a thick bus pin (attribute `bus`). Renaming it back to a normal name restores the normal drawing. `busParse`, `netBusUpdate` (`cnode.js`) and `pinBusStyle` (`pin.js`). Width checks between wires and pins and the expansion into `D0` to `D7` in the netlist are not done yet: a bus is still simulated as one net.

### Changed
- Width of the side panels: `List of elements` 420 -> 340 (it had free space at the right of the text), `Symbols library` 250 -> 290 and its height follows the window (it was fixed at 540, at most 80% of the window).
- Live simulation panel: `Step` and `Speed` are saved in the circuit file (attributes `livestep` and `liverate` of its header) and restored when the file is opened. Changing one of them asks for a save. A file without these attributes uses the defaults (`1ms`, real time).
- Initial position of the panels: `List of elements` and `Live simulation` now open at the top left, like `Symbols library` (they opened in the middle and at the right). `Properties` stays at the right. The panels can still be dragged.

### Fixed
- The Cut / Copy / Paste items of the context menu (right click) on the schematic did nothing: VS Code runs them on the selected text of the page. A hidden editable element is now prepared when the menu opens and its copy / cut / paste events are given to the circuit.
- Copy / Cut / Paste in a text box outside the editor (for example renaming a file in the Explorer): the circuit selected in the editor was copied instead of the text. The editor now tells VS Code when it loses the keyboard focus (`webviewFocus`), and the commands act on the circuit only while it has the focus.
- Selection box and size of a part whose symbol contains an `arc` (e.g. `XOR`, `XNOR`): the box was computed from the whole ellipse of the arc, so it was larger than the drawn gate. It now follows the real extent of the drawn arc (`arcBounds` in `arc.js`, used by `part.js`, `listSymbol.js`, `importCircuit.js` and `shapes/svg.js`).
- Selection box of a part: the margin around the drawing was added only on the left and top (and the right and bottom were rounded without a margin), so the box was not symmetric. The same margin (2, snapped to the grid of 5) is now added on the four sides (`newPart` in `part.js`, `importCircuit.js`). The box of a part can be up to 5 larger on the right and bottom than before.
- The name of a pin that points to the left (the pins on the right of a symbol) was drawn outside the body, over the pin, in the Symbols Library and in a part just placed in a circuit, and returned to its place only after a rotation. The width of the name was measured with `getBBox()`, which answers 0 for an element that is not displayed; it is measured with a canvas then.
- Name of a pin: the free space between the end of the pin and its name is 3 (5.5 with a clock triangle, `clk` and `dotclk`) instead of 2, and the name is centred on the line of the pin for any font size (the offset was a fixed 2, so a 14 px name rose 3 px above the line). The marks at the end of a pin (dot, clock triangle, arrows) follow its length: 1.5 for a pin of 7 or less, 2 for a pin of 10, up to 3. Pins already stored in a symbol or a circuit keep their drawing until they are edited.
- The reference and the parameters of the parts made from the symbols of the converters and the digital models could not be moved by themselves (the mouse moved the whole part): they have the class of the library parts now.
- The pin of the clock of `ADC`, `ADC Clocked`, `DAC Clocked`, `Counter` and `D Flip-Flop` uses the type `clk` of the pin instead of a drawn triangle.
- Junction dots follow the z-order of the drawing: when a wire passes over or under an element, the dot of that wire appears and disappears with the wire. A dot is hidden when a filled shape drawn above its wire covers it (`updateNodesVisibility` in `cnode.js`, run after every `nodes()`), and it is updated again when the order of the elements is changed (front / back / forward / backward, from the keyboard or from the list of elements: `reorderListElement` in `listElements.js`). Unfilled shapes, texts and open polylines never hide a dot, and a dot on the border of a shape stays visible.

## [0.5.0] - 2026-11-19

### Added
- Symbol `Tunnel Diode` in the Semiconductor library (the `TunnelDiode` model): the diode triangle with the bracket-shaped tunnel-diode cathode bar and an `Ip` parameter text.
- Demo circuit `Tunnel Diode Oscillator` (`demo`): a tunnel diode biased in its negative-resistance region through Rl = 5 Ω and L = 1 µH from a 0.25 V supply (`TrapezoidVoltage`, 1 ns rise), with C = 100 pF in parallel. Time-domain analysis 0 to 2 µs (options `uic`, `adaptive`, `order 2`) plots the diode voltage `D` and the node `X`: oscillation at 12.2 MHz with the diode voltage between 0 V and 0.54 V. Carries a detailed HTML code note (I(V) numbers, start-up condition, results, things to try).
- Demo circuit `Tunnel Diode Oscillator (Bias Network)` (`demo`): the classical textbook circuit with a bias circuit (1.5 V battery, closed `SwitchSPST`, R1 = 60 Ω, Rs = 12 Ω: V_th = 0.25 V, R_th = 10 Ω), the tunnel diode, the tank Cr = 100 pF / Lr = 1 µH (the inductor is turned with the editor's rotate command) and the load RL = 1 kΩ. Time-domain analysis 0 to 2 µs plots the load voltage `T` (oscillation at 12.2 MHz, centred on 0 V, -0.32 V to +0.24 V) and the bias node `A`. Carries a detailed HTML code note (DC and AC analysis, results, things to try).
- Symbol `Zener Diode` in the Semiconductor library (the `ZenerDiode` model): the diode of the `Diode` symbol with the bent Zener cathode bar and a `Vz` parameter text.
- Demo circuits `Zener Diode DC Sweep` (I-V characteristic: DC sweep of `V1.Vdc` from -10 V to 2 V through a 100 Ω resistor, plotted as `Z1.I` against the diode voltage) and `Zener Diode Clipper` (transient: a 15 V / 50 Hz sine wave limited to -0.73 V / +5.18 V by a 5.1 V Zener diode, which is also a shunt regulator). Both carry a detailed HTML code note.
- Demo circuit `Full-Wave Bridge Rectifier with Transformer` (`demo`): a 20 V / 50 Hz source with a series resistance feeds the `Transformer` model (L1 = 100 mH, L2 = 25 mH, 2:1 step-down); four `Diode` elements form the bridge, `C1` filters and `R1` loads it. A time-domain analysis plots both secondary terminals and the output (about 7.5 V with a 0.6 V ripple), and an HTML code note explains the circuit. A second version, `Full-Wave Bridge Rectifier with Transformer (Diode Bridge)`, replaces the four diodes by the `Diode Bridge` symbol (`DiodeBridge` model).
- Model `DiodeBridge` (`pyams/models/DiodeBridge.py`): full-wave diode bridge rectifier (`ac1`, `ac2`, `plus`, `minus`) built from four `Diode` sub-models with the new `subcircuit()` / `self.add()`. The parameters `Iss`, `Vt` and `n` are shared by the four diodes, and their currents can be recorded (`B1.D1.I`). Works in the transient analysis and in the Live simulation. Symbol `Diode Bridge` in the Semiconductor library: four diodes drawn like the `Diode` symbol, in a diamond (`ac1` left, `ac2` right, `plus` top, `minus` bottom).
- Live demo circuits `RC Charge Discharge SPDT` and `RC Charge Discharge SPST` (`demo/live`): an RC charge / discharge driven by a manual switch clicked during the Live simulation. The SPDT circuit charges `C1` to 10 V (switch up) and discharges it to 0 V (switch down); the SPST circuit charges `C1` through `R1` when closed (settling at 8.3 V because of the load `R2`) and discharges it through `R2` when open. Each carries a detailed explanation written with the HTML code element (components, time constants with formulas, expected values, how to run it).
- Symbols `Relay SPST` and `Relay SPDT` in the Basic library, bound to the `Relay` model (`pyams/models/Relay.py`): coil (`cp`, `cn`), common (`com`), normally open (`no`) and, for the changeover type, normally closed (`nc`) contacts. Drawn with the editor's own elements (looped coil, case, wires) and a Live widget for the contacts: the Automatic transfer switch (SPDT) and the Automatic switch (SPST), both with the dashed actuator arrow, bound to `param:act`. In the Live simulation the blade follows the armature.
- Symbols `Switch` and `SwitchV` in the Basic library, bound to the voltage-controlled switch models of the same names (`pyams/models/Switch.py`, `SwitchV.py`): terminals `p`, `n`, `cp`, `cn`. A control port (`cp`, `cn`) drives the contact; the Automatic switch widget shows whether it is closed (`param:act`).
- `Switch` and `SwitchV` models: parameter `act` and a `live()` hook that writes the state (1 = closed, `Vc` >= `Vt`) to it, for the widget of the symbols. It does not change any other analysis.
- Current-controlled switch: new model `SwitchI` (`pyams/models/SwitchI.py`, SPICE "W") and symbol `SwitchI` in the Basic library. Closed (`Ron`) when the control current `Ic` through its built-in ammeter (`cp` -> `cn`, in series with the controlling branch) is above `It`, open (`Roff`) otherwise, with a smooth transition of width `Iw`. Parameter `act` and a `live()` hook drive the Automatic switch of the symbol in the Live simulation.
- Manual switches: models `SwitchSPST` (`p`, `n`; parameter `state`) and `SwitchSPDT` (`com`, `no`, `nc`; parameter `pos`) in `pyams/models`, with the symbols `Switch SPST` and `Switch SPDT` in the Basic library. The position is a parameter of the part (closed / open with `Ron` / `Roff`); each symbol carries the SPST / SPDT switch widget bound to it, so the switch can be operated by a click while the Live simulation runs.
- SPST switch and SPDT switch widgets: new property `Line width` (0 = automatic, from the size of the widget), set next to the colors; the terminals grow with it. The SPDT switch also has `Throw spacing` (0 = automatic), the distance in pixels between its two output terminals. Symbols saved before keep their look.
- Automatic switch and Automatic transfer switch widgets: new property `Line width` (0 = automatic, from the size of the widget), set next to the colors; the contact rings grow with it. The Automatic transfer switch also has `Contact spacing` (0 = automatic), the distance in pixels between its two contacts, so the contacts can be placed on the grid points of the pins. Symbols saved before keep their look.
- `Relay` model: parameter `act` and a `live()` hook that writes the armature position to it (1 = energised), for the widgets of the symbols. It does not change any other analysis.

### Changed
- The wire tool stays active after a wire ends on a pin or on another wire (it used to stop while its button stayed highlighted, so the next click did not draw). Esc or the right mouse button leaves the tool. A wire started with the select tool by clicking on a pin still ends the tool after that wire.
- The junction dots take the colour of their wire, also when the colour of a net is changed in the properties panel (`nodesUpdateColor` in `cnode.js`).
- The junction dot of a wire that starts or ends on the side of another wire and first runs along it is now drawn where the branch really leaves the other wire: the overlapping part of the branch is cut off (`netTrimOverlap`). Pins and third wires at the old end are left alone; wires ending on the removed part stay connected to the other wire.
- Moving a part no longer lifts the far segment of a U-shaped wire (for example the bottom wire of a loop, with a ground symbol connected to it): only a Z-shaped wire, whose two end segments go the same way, has its middle segment centred again.
- Dragging a point of a wire can no longer leave a diagonal segment: before a wire is edited, duplicate and collinear points are removed (`netSimplifyForEdit`), so the segments strictly alternate horizontal / vertical. Wires drawn with diagonal segments are left untouched.
- Two wires that meet end to end are joined into one wire (collinear points are removed). Nothing is merged when a pin, a third wire or a T-junction is connected at that point, when the result would be a closed loop, or while a wire is being drawn. If one of the two wires carries a net name, that wire is kept.
- Ending a wire: **Esc** or the **right mouse button** finishes the wire being drawn. The last point (the one following the cursor) is kept, a zero-length wire is discarded, and the wire tool stays active. Pressing Esc or right-clicking again returns to the select tool; the browser context menu is not shown while the wire tool is active.
- Removed `setDirectionNetByTypePos0` from `net.js`: it was no longer used since a moved part re-routes its wires with `netRouteMovedEnd`.
- Moving a part no longer detaches the wires from the pins of the other parts: the end of a wire connected to the moved part follows it, the other end stays on its pin, and when the wire is no longer straight it is broken into segments that are all horizontal or vertical (a straight wire becomes a Z of four points with the middle segment halfway between the two pins; a wire that already has bends only moves its neighbouring point). Duplicate and collinear points are removed, so moving the part back restores the straight wire. Wires drawn with diagonal segments only move their end.
- Toolbar: the buttons of the four side panels (Properties, Symbols library, List of drawing elements, Live simulation) are grouped at the start of the toolbar. Only one of these panels is shown at a time: opening one closes the others, so they no longer pile up over the drawing. Shift / Ctrl + click keeps the other panels open; the buttons follow the panels, also when a panel is closed with its own close button. The `P` shortcut now toggles the Symbols library.

### Fixed
- Net (wire) editing in `net.js`: the points of a wire are snapped to the 5-unit grid with `Math.round` (negative coordinates were snapped the wrong way with `parseInt`), `netSamePositionPoint` no longer uses a global variable and also removes duplicate points inside a wire.
- Live simulation with digital models (`digital()` / `dsignal`: `Relay`, gates, flip-flops, counters ...): the digital part was not initialised or stepped by `pyams/live.py`, so a digital model never changed state. It now uses the same digital set-up as a normal run; older versions of `pyams` without digital models still work.
- A simulation could fail at start (`NameError: name 'object' is not defined`) when the opened folder contained a Python installation (e.g. a bundled PyPy): its standard-library folders were put on PYTHONPATH and shadowed modules such as `abc`. Python installations, standard-library copies and package internals are no longer added.
- A simulation could fail with `Cannot import PyAMS (Module use of python312.dll conflicts with this version of Python)` when the opened folder contained a copy of installed packages (numpy, scipy, `*.dist-info`, compiled `.pyd` / `.so` files): that folder was put on PYTHONPATH and shadowed the interpreter's own numpy. Folders holding third-party packages are no longer added.

## [0.4.0] - 2026-11-13

### Added
- Live simulation runs the circuit with Python: the Live panel starts `pyams/liveSession.py`; switches, buttons and sliders change model parameters while it runs, LEDs / 7-segments / polygon segments and scopes show the results (adjustable step and speed, Pause / Reset).
- Optional `def live(self)` in a model: called after every accepted step to write output parameters for the widgets.
- New live widgets: Gauge, Bar, Value display (outputs) and Rotary knob (input).
- New output widgets for relay circuits: Automatic switch (NO / NC contact) and Automatic transfer switch (changeover), driven by a bound parameter, signal or pin, with an optional dashed actuator arrow.
- Demo: `demo/live/` (LiveDemo, LiveSwitch, Relay and RelayNO models and symbols; Live Demo.dcs and Relay Circuit.dcs circuits).

## [0.3.1] - 2026-11-07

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


## [0.3.0] - 2026-10-30

### Added
- PyAMS extension for VS Code.

### Changed
- Updated **PyAMS software** ([pyams.sf.net](https://pyams.sf.net)).
- Updated **PyAMS library**.
- Updated **PyAMS models**.
- **Documentation Enhancements:** Updated the official documentation ([Read the Docs](https://pyams-lib.readthedocs.io/en/latest/)).
