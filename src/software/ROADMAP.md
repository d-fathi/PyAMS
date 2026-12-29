# PyAMS roadmap

Plans, not promises: the order can change.

## 1.2.0 - control from Python (released 2026-12-28)

- **Simulation callback** `on_step(t, v, circuit)` for transient analysis (done): called after each accepted time step, it can read the outputs, change parameters with `circuit.set(...)` (applied from the next step) and stop the run early.
- **Live simulation**: editing the circuit while it runs, the Current flow option, and the Voltage Bar symbols (done).
- Still to do (moved to the next releases): examples that use `on_step` (thermostat in Python, early stop) and a documentation page for it.

## 1.3.0 - microcontroller boards

- **Arduino Uno element** (Python model): pins D0-D13 (digital in/out with an internal resistance and logic threshold, PWM), A0-A5 (10 bit ADC), VCC and GND. The program is written in Python with `setup()` and `loop()` and Arduino-like calls (`digital_write`, `analog_read`, `delay`).
- **ESP32 element** (same idea, 3.3 V, more pins, 12 bit ADC, PWM). No Wi-Fi or Bluetooth.
- Examples: LED blink, temperature controller (compare with the Hysteresis block).
- Optional: run a compiled `.hex` sketch with an external AVR simulator (simavr) through the same pins; the element and its pins do not change, only the engine behind them.
