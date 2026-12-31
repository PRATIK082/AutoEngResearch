# ECU-BODY-DDM: Working Concept - Power, Thermal, Pin, Timing and Degradation Budgets

**ECU:** [ECU-BODY-DDM](README.md) | **Architecture:** [architecture.md](architecture.md) | **Status:** Draft (2026-12-25, Wave C baseline)

## 1. Purpose and Assumptions

This working concept turns the architecture of `ECU-BODY-DDM` into first-order engineering budgets: power modes and quiescent current, actuator currents, H-bridge thermal margins, wiring voltage drop and fuse sizing, MCU pin/interface allocation, startup/shutdown timing, LIN cycle timing, diagnostic/EOL timing and degradation behaviour. Every numeric value below is **(illustrative)** or an explicit **engineering assumption** unless a normative source is cited; none is a measured production value. The vehicle-level targets that these budgets must ultimately satisfy are the body system requirements `REQ-BODY-SYS-002` to `REQ-BODY-SYS-013` (sleep/wake, supply range 9 V to 16 V, EMC, temperature, diagnostics) and the door/window/mirror function blocks.

**Fixed illustrative parameters used throughout:**

| Parameter | Value | Basis |
|---|---|---|
| Nominal supply / full-function window | 13.5 V nominal; 9 V to 16 V at ECU terminals | Illustrative; aligned with `REQ-BODY-DOOR-009` and `REQ-BODY-SYS-006` (ISO 16750-2 context) |
| Ambient temperature range | -40 degC to +85 degC operating; 23 degC typical for current figures | Illustrative ECU requirement aligned with `REQ-BODY-SYS-011` (ISO 16750-4 context); confirm with OEM specification |
| Body LIN / private LIN bit rate | 19.2 kbit/s; 10 ms schedule tick; 20 ms command/status cycle | Illustrative project choice within LIN 2.2A limits (max 20 kbit/s) |
| Window motor | Running 10 A, stall 25 A max (4 s full travel) | Illustrative automotive window motor class |
| Lock motor | Running 4 A, stall 6 A max (350 ms drive) | Illustrative |
| Mirror X/Y motor | Running 1.2 A, stall 2.5 A | Illustrative |
| Mirror fold motor | Running 1.5 A, stall 3 A (10 s max) | Illustrative |
| Mirror heater (both mirrors) | 2.5 A steady | Illustrative |
| Module supply fuse | 50 A, main feed 6 mm² | Illustrative; see section 3.3 |
| Logic baseline current in RUN | 60 mA at 13.5 V | Illustrative; see section 2 |

## 2. Power Modes and Quiescent Current Budget

### 2.1 Quiescent current (SLEEP) allocation

| Block | Sleep current at 13.5 V | Notes |
|---|---|---|
| MCU in stop/standby with SRAM retention | 20 uA | Illustrative Cortex-M4F class MCU; wake on LIN wake pin / SBC interrupt |
| SBC in low-power mode (watchdog and wake logic active) | 25 uA | Illustrative automotive SBC |
| Body LIN transceiver (sleep/standby with remote wake) | 30 uA | Illustrative LIN 2.2A transceiver; dominant wake receptor active |
| Private LIN master transceiver (sleep) | 20 uA | Illustrative; private slaves also enter sleep |
| Wake input dividers, latch/handle wake comparator leakage, PCB leakage | 15 uA | Illustrative; high-value divider resistors, no back-feeding through unpowered IO |
| Design margin | 40 uA | Illustrative |
| **Total DDM sleep target** | **150 uA** | Illustrative allocation; to be verified by measurement at 13.5 V, 23 degC and at 16 V, +85 degC |

**Fit to the vehicle budget:** `PP-BODY-006` cites a parked-vehicle target of 20 to 50 mA total (illustrative; use the project target) shared by all sleepers. A 150 uA DDM allocation leaves room for the BCM, gateway and other LIN slaves (for example 20 to 30 nodes at 150 uA would already consume 3 to 4.5 mA). Leakage through unpowered or high-impedance IO, LIN bus pull-ups and wake-pin tolerances are the typical error sources; the sleep measurement must be done at the ECU connector with all wake sources quiet and after the LIN bus has been idle for at least the 10 s sleep deadline ([Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/); [`PP-BODY-006`](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md)).

### 2.2 Active current budget (RUN, logic only)

| Block | Typical current at 13.5 V | Notes |
|---|---|---|
| MCU active (80 MHz class) | 25 mA | Illustrative |
| SBC active | 5 mA | Illustrative |
| Body LIN transceiver active | 6 mA | Illustrative; bus dominant current adds load-dependent current |
| Private LIN master transceiver + 4 private nodes | 15 mA | Illustrative; 4 nodes at about 3 to 4 mA each in active mode |
| Sensor supplies and position dividers | 8 mA | Hall sensors (window x2, mirror optional), potentiometers, thermistor |
| **Logic subtotal** | **about 60 mA (0.81 W)** | Illustrative; add 20 percent margin for variant and temperature -> design 75 mA logic allocation |
| Actuator loads | see table 2.3 | Add on top of logic |

### 2.3 Actuator load budget

| Load | Running current | Stall / inrush current | Max on-time per event | Duty / cadence | Design notes |
|---|---|---|---|---|---|
| Window motor | 10 A | 25 A (cold, stalled) | 4 s full travel; stall 100 ms timeout | Up to 3 operations in 10 s then thermal derate (illustrative) | H-bridge PWM 20 kHz with soft start; stall timeout; I^2t thermal model |
| Lock motor | 4 A | 6 A | 350 ms | Walk-away lock 1 attempt + 1 retry; central lock/unlock occasional | H-bridge or relay pair; hardware pull-downs; end-of-travel current detection |
| Mirror X/Y motor (one axis at a time) | 1.2 A | 2.5 A | Continuous while request active; stall timeout 50 ms | Low duty (driver adjustment) | H-bridge; soft travel limit |
| Mirror fold motor | 1.5 A | 3 A | 10 s max (illustrative; aligned with REQ-BODY-MIR-002) | Rare (lock/unlock, manual fold) | End-stop stall detection; max two retries (REQ-BODY-MIR-003) |
| Mirror heater (both mirrors) | 2.5 A | 2.5 A (PTC) | 15 min max continuous | While rear-window defogger/heater request from BCM is active (illustrative) | MOSFET/relay; current monitoring; thermal guard |
| Private LIN nodes (window/mirror smart nodes, if fitted) | Included in logic subtotal; motor loads as above | - | - | - | Motor power still flows from the DDM supply for safety and fuse coordination (engineering assumption) |

**Fuse and feed sizing (illustrative):** conservative simultaneous load = window stall 25 A + lock stall 6 A + mirror fold stall 3 A + heater 2.5 A + logic 0.075 A = 36.6 A. Adding 15 percent for tolerance and hot wiring: 36.6 × 1.15 = 42.1 A. A **50 A module fuse** with a 6 mm² main feed leaves about 16 percent margin against the worst-case steady sum and covers short-duration stall events via the fuse time-current curve (verify with the fuse datasheet and OEM fuse curve; engineering assumption). The DDM never drives window, lock, mirror and heater at full stall simultaneously by design (lock and window may overlap during walk-away lock with global close; mirror fold may follow lock; heater may be on), but the fuse must withstand the plausible stacking case without nuisance blowing. Alternative: BCM inhibits global close while the mirror heater is active and/or a 40 A fuse is used after a detailed load-stacking analysis - open item (section 10).

### 2.4 Power mode state table

| Mode | Static current at 13.5 V (illustrative) | Wake / exit condition | Notes |
|---|---|---|---|
| `SLEEP` | 150 uA | LIN wake pulse 250 us to 5 ms, latch/handle wake edge, SBC timer | All H-bridge/relay outputs off; private LIN in sleep; bus passive |
| `STARTUP` | 30 to 50 mA average for 100 ms | Internal completion | Boot + state reconstruction + first status frames |
| `RUN` | 60 mA + actuator loads | Sleep command from BCM / bus idle / fault | Normal operation |
| `SLEEP-PREP` | Decays from RUN to SLEEP over ~250 ms (illustrative) | SBC power-down | Drives stopped, NVM flushed, private LIN sleep sent |
| `DIAG` | RUN level + active test loads | End of session / S3 timeout | Diagnostic actuator/EOL routines bounded in time |

## 3. Current and Thermal Margins

### 3.1 H-bridge conduction loss and junction temperature

For an H-bridge with combined on-resistance `R_ds(on)` (two conducting FETs, including package and trace resistance) carrying current `I`:
`P = I^2 * R_ds(on)`; junction temperature `T_j = T_a + P * R_thJA` (steady state, first-order). Illustrative values: `R_thJA = 30 degC/W` on a 4-layer, 2 oz copper board with thermal vias (engineering assumption); device max `T_j = 150 degC`; max ambient `T_a = 85 degC`; 80 percent thermal derating applied.

| Drive stage | Combined R_ds(on) (25 degC) | Hot R_ds(on) factor | Current | P at 25 degC | P hot | Allowed continuous P at 85 degC (80 percent of (150-85)/30 = 2.17 W) | Margin / conclusion |
|---|---|---|---|---|---|---|---|
| Window H-bridge (running) | 10 mOhm (illustrative) | 1.5x at 150 degC | 10 A | 1.0 W | 1.5 W | 1.73 W | 0.23 W margin (about 13 percent); `T_j` about 130 degC hot, 20 degC margin - verify by thermal simulation and chamber test |
| Window H-bridge (stall) | 10 mOhm | 1.5x | 25 A | 6.25 W | 9.4 W | Not allowed continuously | Stall timeout 100 ms (illustrative) plus I^2t thermal model; transient `Z_th` must keep `T_j` below 150 degC; PWM soft-start and current limit reduce peak |
| Lock H-bridge / relay (running) | 40 mOhm (or relay contact drop) | 1.5x | 4 A | 0.64 W | 0.96 W | 1.73 W | 0.35 s max on-time; average power at 35 ms/s (10 percent duty) is 0.1 W; negligible steady temperature |
| Lock relay coils (if relay pair used) | - | - | 0.15 A each, 2 coils | 1.8 W each (3.6 W total) while energised | same | Not applicable (coil is not on PCB driver) | Coils energised at most 350 ms per event; average negligible; check coil thermal and contact rating 10 A |
| Mirror X/Y H-bridge (one axis) | 100 mOhm | 1.5x | 1.2 A running / 2.5 A stall | 0.14 W / 0.63 W | 0.22 W / 0.94 W | 1.73 W | More than 50 percent margin at stall; low duty |
| Mirror fold H-bridge | 100 mOhm | 1.5x | 3 A stall | 0.9 W | 1.35 W | 1.73 W | 0.38 W margin (about 22 percent) during a 10 s fold; stall timeout protects |
| Mirror heater MOSFET | 50 mOhm | 1.5x | 2.5 A | 0.31 W | 0.47 W | 1.73 W | Large margin; PTC element is self-limiting, 15 min max continuous on-time |
| **Board total (worst continuous normal use)** | - | - | window running + heater + mirror idle + logic | about 2.3 W | about 2.9 W | Depends on board `R_thJA` | Board-level thermal resistance is the limiting factor at 85 degC ambient; add thermal vias, copper spreading and a chamber test at +85 degC (engineering assumption) |

**Conclusions and required verification:**
- The window H-bridge running dissipation (about 1.5 W hot) is inside the continuous derated limit only if `R_thJA` is at or below 30 degC/W and the 85 degC ambient applies. The thermal design must be confirmed with a transient thermal simulation (Foster network), thermocouple measurement on the FETs and a chamber test at +85 degC ambient at 16 V supply (highest PWM losses) with worst-case duty.
- The stall case is inherently transient: 100 ms stall at 25 A leaves the junction below 150 degC only if the transient thermal impedance `Z_th(0.1 s)` is small enough (for a typical DPAK/SO-8 FET with thermal vias `Z_th(0.1 s)` is roughly 10 to 25 percent of `R_thJA`, illustrative). The software stall timeout plus the thermal model is therefore a safety-relevant protection; its threshold must be validated at worst-case ambient and supply.
- Supply voltage 16 V increases motor current at stall slightly and increases switching losses; all thermal checks are done at 16 V and +85 degC.

### 3.2 Motor and actuator thermal model

A first-order I^2t accumulator is used for each motor (window, lock, mirror X/Y/fold): `E(t) = integral I^2 dt` with exponential cooling `E <- E * exp(-dt / tau)` in each task cycle, warning/inhibit/recovery thresholds calibrated per motor (all values illustrative):

| Motor | Running reference | Stall reference | Energy in one full event | Warning threshold | Inhibit threshold | Cooling time constant tau | Recovery |
|---|---|---|---|---|---|---|---|
| Window motor | 10 A for 4 s -> 400 A^2s | 25 A for 0.1 s -> 62.5 A^2s | 400 A^2s (full travel) | 600 A^2s | 900 A^2s | 300 s | Below 450 A^2s (50 percent of inhibit) |
| Lock motor | 4 A for 0.35 s -> 5.6 A^2s | 6 A for 0.35 s -> 12.6 A^2s | 5.6 A^2s per actuation | 40 A^2s | 80 A^2s | 120 s | Below 40 A^2s |
| Mirror X/Y motor | 1.2 A for 10 s -> 14.4 A^2s | 2.5 A for 0.05 s -> 0.3 A^2s | 14.4 A^2s per long adjustment | 60 A^2s | 120 A^2s | 120 s | Below 60 A^2s |
| Mirror fold motor | 1.5 A for 10 s -> 22.5 A^2s | 3 A for 0.3 s -> 2.7 A^2s | 22.5 A^2s per fold/unfold | 60 A^2s | 120 A^2s | 120 s | Below 60 A^2s |

**Example window calculation (illustrative):** one full 4 s travel adds 400 A^2s (below the 600 A^2s warning). A second full travel 10 s later starts with 400 × exp(-10/300) = 387 A^2s and adds 400 -> 787 A^2s, which triggers warning and duty reduction (`ThermalDerate = true`). A third immediate attempt reaches the 900 A^2s inhibit threshold and auto-up is blocked until the accumulator cools below 450 A^2s (about 300 s × ln(900/450) = 208 s from the inhibit point, illustrative). The actual thresholds and cooling constants must be calibrated on a real motor and regulator in a climate chamber; the accumulator must use measured current and be bounded to avoid overflow.

### 3.3 Wiring, connector and voltage-drop budget

Copper resistivity at 20 degC gives about 7.4 mOhm/m for 2.5 mm², 18 mOhm/m for 1.0 mm², 24 mOhm/m for 0.75 mm² and 37 mOhm/m for 0.5 mm² (standard copper values used as engineering assumptions; harness temperature derating and terminal resistance must be added).

| Circuit | Wire cross-section | Assumed loop length | Loop resistance (wire only) | Current | Voltage drop | Margin notes |
|---|---|---|---|---|---|---|
| Window motor pair | 2.5 mm² | 4 m | 30 mOhm | 10 A running / 25 A stall | 0.30 V / 0.74 V | At 9 V terminal supply the motor sees about 8.26 V at stall; the low-voltage inhibit and PWM duty compensation must account for this. Confirm harness length and terminal resistance |
| Lock motor pair | 0.75 mm² | 3 m | 72 mOhm | 4 A running / 6 A stall | 0.29 V / 0.43 V | Acceptable; end-of-travel detection threshold must tolerate this drop |
| Mirror X/Y/fold | 0.5 mm² | 2 m | 148 mOhm | 1.2 A / 3 A stall | 0.18 V / 0.44 V | Position feedback uses ratiometric ADC so supply drop affects both bridge and sensor; keep sensor supply filtered |
| Mirror heater | 1.0 mm² | 2 m | 72 mOhm | 2.5 A | 0.18 V | Heater power about 32 W at 13 V (illustrative); PTC self-limiting |
| Module main feed | 6 mm² | 1 m plus fuse and connector | about 3 mOhm plus terminals | 37 A worst case | about 0.11 V plus terminal drop | Terminal contact resistance dominated; specify sealed automotive connector with high-current pins and verify voltage at ECU pins under 25 A pulse |

**Grounding:** the door module uses a dedicated power ground for motor returns and a separate signal ground for sensors/LIN, joined at the module star point; the door-to-body ground strap resistance must keep the ground offset below 0.2 V at 25 A (engineering assumption). Ground offset directly shifts the current-sense and position-sensor measurements and must be included in the ADC calibration.

## 4. Pin and Interface Budget

| Interface block | Signals | MCU pins (illustrative) | Electrical notes |
|---|---|---|---|
| Supply and SBC | KL30, GND power (2 pins), KL30 sense, SBC SPI/status (3 to 4), SBC watchdog trigger (1), SBC interrupt/wake (1) | 6 to 7 | Reverse-polarity protection, load-dump TVS, bulk 470 uF plus ceramic decoupling (illustrative); SBC window watchdog 50 ms (illustrative) |
| Body LIN | LIN bus (1 connector pin), transceiver TX/RX/EN or single-wire UART | 3 | LIN 2.2A slave transceiver with dominant timeout and under-voltage protection (LIN 2.2A transceiver requirements; [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf)) |
| Private LIN master | LIN bus (2 pins), TX/RX/EN | 3 | Master pull-up 1 kOhm in series with diode, slave pull-ups about 30 kOhm (typical LIN 2.x physical layer values; [TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf)) |
| Window drive | H-bridge IN1/IN2 PWM + enable (3), current sense ADC (1), Hall A/B capture (2), local switch up/down/auto (3) | 9 | 20 kHz PWM, dead-time insertion by timer; Hall inputs with RC filter and Schmitt trigger; switch inputs wake-capable and protected against short to battery/GND |
| Lock drive | Lock/relay outputs (2 to 3), current sense ADC (1), latch switch primary/secondary/ajar (3), handle switches (2), child-lock actuator output + feedback (2, rear variants) | 10 to 11 | Latch switch inputs analogue-capable (diagnostic threshold) or digital with pull-up diagnostics; outputs hardware pull-down |
| Mirror drive (driver/passenger variants) | X/Y/fold drive outputs (6), heater output (1), current sense ADC (2), position ADC (2) | 11 | Shared H-bridge driver with current sense; position inputs ratiometric, 10-bit ADC sufficient (illustrative) |
| Supply and board monitoring | Supply voltage ADC (1), board thermistor ADC (1) | 2 | Supply ADC divider accuracy 1 percent (illustrative); thermistor near H-bridges |
| Spare / debug | SWD debug (2), boot/NMI (2), spare (2 to 4) | 4 to 6 | Production debug lock per `REQ-BODY-SYS-018` |
| **Total** | - | **about 45 to 52 MCU pins** | Select a 64-pin or 100-pin automotive MCU package (illustrative); private LIN cluster has 4 slave nodes, below the LIN limit of 16 slaves |

**ADC / timer allocation (illustrative):**

| Resource | Allocation | Sampling / resolution | Notes |
|---|---|---|---|
| ADC channel | Window motor current | 10 to 20 kS/s (timer-triggered + DMA), 12-bit | Anti-pinch ripple metric and stall detection; sample jitter below 1 us |
| ADC channel | Lock motor current | 1 kS/s, 12-bit | End-of-travel and stall detection |
| ADC channels | Mirror X/Y/fold/heater current | 1 kS/s each, 12-bit (2 channels via mux or 4 channels) | Stall/open/short detection |
| ADC channels | Mirror position X/Y | 100 S/s each, 12-bit | Median filter plus plausibility |
| ADC channel | Supply voltage | 100 S/s | Low-voltage inhibit and freeze-frame |
| ADC channel | Board thermistor | 10 S/s | Thermal supervision and heater gating |
| Timer PWM | Window H-bridge (2 channels + enable), mirror X/Y/fold (6 channels), heater (1), lock (1 to 3) | 20 kHz window and mirror PWM; lock static or PWM | Complementary outputs with dead time; outputs low on reset |
| Input capture | Window Hall A/B, mirror Hall (optional) | Edge capture, 32-bit timestamps | Glitch filter (for example 10 us, illustrative) |
| Communication | Body LIN UART, private LIN UART, SBC SPI/I2C | - | LIN interrupts serviced within 20 us (illustrative) |

## 5. Startup and Shutdown Timing

### 5.1 Startup timing budget

| Event / step | Budget (illustrative) | Mechanism / notes | Verification |
|---|---|---|---|
| Wake source valid | LIN dominant pulse 250 us to 5 ms; latch/handle wake edge | LIN 2.2A wake pulse; wake inputs filtered (10 ms latch wake, 100 us glitch filter) | Wake pulse sweep, glitch test |
| SBC reset release after valid supply | 5 ms | SBC power-good and reset delay | Oscilloscope measurement |
| BSW initialization (clock, RAM/ROM CRC, WdgM, NvM read) | 20 ms | Parallel NvM reads of DTC, coding, position/fold state | Startup trace |
| Application state reconstruction and switch debounce | 30 ms | Latch switches 20 ms debounce, window/mirror position from CRC-checked NVM | State-machine unit test and HIL |
| First E2E-protected body LIN status frames | 100 ms from wake | `DDM_DoorStatus`, `DDM_WinStatus`, `DDM_MirStatus` | LIN trace measurement |
| Window anti-pinch self-test and auto-up ready | 200 ms from wake | ADC zero-drive plausibility, Hall idle level, NVM position valid | HIL self-test fault injection |
| Commands accepted | After state reconstruction + 3 valid E2E frames | Contradictory commands rejected until requalified | HIL timing test |
| Private LIN nodes available | 200 ms from wake | Private schedule started, node status frames received | Private LIN trace |

### 5.2 Shutdown timing budget

| Event / step | Budget (illustrative) | Mechanism / notes | Verification |
|---|---|---|---|
| Detect Go-to-Sleep (`0x3C`, data `00 FF ...`) or LIN bus idle | One schedule cycle; bus idle rule about 4 s (LIN 2.2A: prepared after about 4 s, must sleep no later than 10 s after bus idle) | [`Twincomm`](https://twincomm.nl/en/know-how/lin/sleepmode/), [LIN 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) | HIL sleep test |
| Stop all drives safely | 50 ms | Window/lock/mirror H-bridges off, heater off, outputs hardware pull-downs | Current and scope measurement |
| Flush pending NVM writes | 50 ms | DTC, snapshot, learned position, fold state, reset reason with CRC | Power-cut injection during flush |
| Send private LIN Go-to-Sleep and stop private schedule | 20 ms | Private slaves sleep; DDM stops driving private LIN dominant | Private LIN trace |
| Request SBC low-power mode and enter sleep | 100 ms after request | SBC stops regulators/oscillator, enables wake comparators | Current measurement |
| Sleep quiescent current reached | 150 uA within 250 ms after bus idle trigger | Worst case total shutdown about 250 ms, far inside the 4 to 10 s LIN sleep window | Current measurement at 13.5 V and 16 V, 23 degC and +85 degC |

### 5.3 Reset and wake edge cases

- **Reset while driving:** hardware pull-downs turn all H-bridge/relay outputs off within 1 ms; the window stops (not reversed) and after reset `PosValid` is recomputed; if position was being written at reset, the CRC-protected NVM block keeps the previous valid value or marks it invalid (`REQ-DDM-WIN-009`).
- **Wake pulse shorter than 250 us:** filtered and ignored (100 us glitch filter, illustrative); the LIN master repeats the wake pulse if the node does not wake.
- **Repeated wake/latch bounce:** latch wake qualification uses the same 20 ms debounce as application sampling, preventing repeated wake bursts (`PP-BODY-001`).
- **Diagnostic wake:** LIN diagnostic traffic keeps the DDM awake through the normal LIN wake path; S3Server timeout (5000 ms default) returns the session to default and allows sleep when the BCM stops the schedule.

## 6. Diagnostic, LIN and EOL Timing Budgets

### 6.1 LIN schedule timing budget

| Path | Slot wait (max) | Frame time (illustrative) | Software reaction | Total (illustrative) | Requirement fit |
|---|---|---|---|---|---|
| BCM lock/walk-away command -> DDM lock drive start | 20 ms | about 4 ms | 1 to 10 ms (E2E + validation + state machine) | about 25 to 34 ms | Within the 2 s walk-away budget (`REQ-BODY-DOOR-014`) and 1 s remote lock target (`REQ-BODY-DOOR-002`) |
| DDM lock drive (max) -> status at BCM | 0 | about 4 ms | 350 ms drive + status frame wait up to 40 ms | about 0.4 s after command | BCM lock-confirmation budget 300 ms report after debounced request (`REQ-BODY-DOOR-001`) and 1.5 s confirmation in `specs/001-walk-away-locking` REQ-006 must be checked against the 20 ms frame cycle |
| BCM window command -> SWC-DDM-WIN motion start | 20 ms | about 4 ms | 1 to 10 ms | about 25 to 34 ms | Within `specs/003-anti-pinch-window` REQ-NF-001 command-to-motion latency budget of 100 ms (illustrative) |
| Window obstacle -> motor reversed | not on LIN | not on LIN | local 1 ms detection + 50 ms reversal | at most 50 ms | Anti-pinch is independent of LIN; response per FMVSS 118 / UN R21 compliance test |
| DDM window status -> BCM | 20 ms | about 4 ms | event-driven pack | about 24 to 44 ms | Position/anti-pinch event reported in status |
| Latch edge -> BCM ajar state | 20 ms debounce | about 4 ms | 20 ms frame cycle | about 40 to 65 ms | BCM ajar telltale within 200 ms (`REQ-BODY-DOOR-007`) |

The LIN schedule time base and slot layout are in [architecture.md](architecture.md) section 4. At 19.2 kbit/s a full 8-byte frame occupies about 3 to 4 ms including header, response and inter-frame space (illustrative; confirm against LIN 2.2A bit timing and oscillator tolerance). The 20 ms command cycle keeps command-to-motion latency well inside the 100 ms budget and the 100 ms timeout equals three missed frames.

### 6.2 UDS / LIN diagnostic timing

| Timer / operation | Value | Source / note |
|---|---|---|
| P2Server_max | 50 ms default | ISO 14229-1 default ([uds-services.md](../../book/03-platform/diagnostics/uds-services.md)); the LIN slot wait (up to 20 ms) plus frame time (about 4 ms) plus stack processing (about 5 to 10 ms) gives a worst case of about 35 ms for single-frame services, margin about 15 ms |
| P2*Server_max | 5000 ms default | Used after NRC `0x78` (requestCorrectlyReceived-ResponsePending) for multi-frame reads, routine starts and NVM writes |
| S3Server | 5000 ms default; tester sends TesterPresent every 2000 ms (S3Client default) | Session returns to default on timeout; security re-locked |
| Multi-frame request (for example 0x2E coding write of 20 bytes = 3 LIN diagnostic frames) | Up to 20 ms per frame slot -> about 60 ms transport | The server sends NRC `0x78` if the final response cannot be produced before P2Server_max expires; final response within P2* |
| Diagnostic transport timeout | 1 s (illustrative) | Incomplete request reassembly discarded |
| Actuator test routine timeout | 10 s (illustrative) | Auto-stop on timeout, S3 loss, precondition violation or tester stop |
| Window position learn routine | Up to 15 s (illustrative) | Requires full up/down travel at reduced PWM; NRC `0x78` keepalive |
| Mirror calibration routine | Up to 10 s (illustrative) | X/Y travel and fold end-stop check |
| A complete EOL sequence (self-test, coding, learn, calibration, actuator tests, finalization) | about 60 to 120 s (illustrative) | Includes two full window travels and mirror motion; factory cycle-time target to be confirmed |
| DTC debounce | 100 ms typical electrical faults; 20 ms stall; 100 ms latch bounce timeout (illustrative) | Prevents transient fault storage |
| Snapshot NVM write | At most 50 ms asynchronous (illustrative) | Must complete before sleep; power-loss-safe CRC blocks |
| NVM write endurance | Approximately 100k writes per block target (illustrative) | DTC occurrence writes must be filtered so frequent faults do not wear out NVM |

### 6.3 Walk-away locking end-to-end budget (illustrative)

| Segment | Budget | Notes |
|---|---|---|
| BCM key-fob exit detection, authentication, debounce | BCM-owned (the bulk of the 2 s budget) | Defined in `REQ-BODY-DOOR-014` and `specs/001-walk-away-locking` (`REQ-NF-001` 2 s, `REQ-006` 1.5 s confirmation) |
| BCM lock command -> DDM receives `DDM_LockCmd` | 24 ms (slot wait + frame) | 20 ms cycle, 19.2 kbit/s |
| DDM E2E validation, latch check, state machine | 10 ms | 1 ms motor loop + 10 ms application task |
| Lock actuator drive | 350 ms max (typically 150 to 250 ms) | End-of-travel detection may terminate earlier |
| DDM confirmation status -> BCM | 24 to 44 ms | Next two `DDM_DoorStatus` frames |
| BCM verification and feedback trigger | BCM-owned | BCM re-checks latch state and drives feedback |
| **DDM-attributable total** | **about 0.41 to 0.45 s** | Leaves more than 1.5 s of the 2 s budget for BCM fob-exit detection, authentication and policy |

This budget shows that the DDM execution side is not the critical path; the BCM detection and authentication timing is. Any change to the LIN schedule period (for example the 100 ms schedule mentioned in `specs/001-walk-away-locking` REQ-IF-001) must be reconciled with the 20 ms cycle assumed here (open item).

## 7. Degradation and Fault-Handling Concept

| Degradation mode | Trigger | DDM behaviour | BCM / driver indication | Recovery | Linked requirements |
|---|---|---|---|---|---|
| Anti-pinch degraded | Hall fault, current-sense plausibility fault, anti-pinch self-test failure | Motor off; auto-up and global close inhibited; no closing without a trustworthy anti-pinch chain (manual closing only if permitted by homologation) | `WinFault`, `PosValid`/anti-pinch availability flags to BCM; DTC stored (via DIAG) | Self-test passes, fault absent, window position learned | `REQ-DDM-WIN-008`, `-010`, `-018`, `-020`; `REQ-BODY-SYS-027` |
| Position invalid / unlearned | Battery disconnect, NVM CRC error, interrupted learn, stall outside end stop | `PosValid = false`; one-touch auto-up refused; manual movement and learn routine available | Status flag to BCM; DTC for NVM/position if applicable | Complete learn routine | `REQ-DDM-WIN-009`, `-010` |
| Window motor electrical fault | H-bridge open load / short / overcurrent debounced 100 ms | Outputs off; window stopped; auto-up inhibited if sensing or drive integrity affected | `WinFault`, DTC | Fault absent, self-test pass, learn if position lost | `REQ-DDM-WIN-017`; `REQ-DDM-DIAG-015` |
| Thermal inhibit | I^2t model above inhibit threshold | Motor off, auto-up blocked, `ThermalDerate`/inhibit reported | Status flag, DTC if repeated | Cool-down below recovery threshold | `REQ-DDM-WIN-011`, `-012` |
| Lost LIN communication (BCM) | Lock/mirror command frames missing for 100 ms; window one-touch/global close command missing for 300 ms (`REQ-BODY-WIN-009`) | No new drives from LIN; active lock/mirror drives stop safely; one-touch and global close stop and hold position; local manual window operation with local anti-pinch remains available; lock state and positions held; `CommFault` status flag | DTC `U0140`-type stored; BCM observes invalid DDM status (BCM-side DTC) | Three consecutive valid frames + healing cycles | `REQ-DDM-LOCK-014`, `REQ-DDM-WIN-016`, `REQ-DDM-MIR-012`, `REQ-DDM-DIAG-017` |
| Lock actuator fault | Open/short/stall | Outputs off, state unchanged or `LockResult = FAILED`, retry at most once for walk-away lock | Failure reported in `DDM_DoorStatus`; DTC; BCM does not announce walk-away success | Fault healed and new request; mechanical release always available | `REQ-DDM-LOCK-007`, `-015` |
| Latch switch plausibility fault | Impossible switch combination or bounce > 100 ms | Fail-safe `DoorAjar = true`, `LatchFault`; walk-away lock vetoed; deadlock refused | Ajar state to BCM; DTC | Plausible switches for 500 ms and healing cycles | `REQ-DDM-LOCK-001`, `-002`, `-012`; `REQ-DDM-DIAG-015` |
| Door ajar / handle pulled at walk-away lock | Local latch not `FULLY_LATCHED` or handle switch active | Walk-away lock vetoed, door stays unlocked, `LockResult = VETO_AJAR`/`VETO_HANDLE` | BCM must not confirm lock; driver feedback per BCM policy | Door closed/requalified and BCM retries | `REQ-DDM-LOCK-012`; `SCN-BODY-DOOR-022` |
| Mirror drive or sensor fault | Overcurrent/stall persistent, open/short, position sensor invalid | Mirror stopped in last visible position; auto-fold inhibited; heater off on heater fault | `MirFault`, position invalid; DTC | Fault absent and request/self-test | `REQ-DDM-MIR-009` to `-011` |
| Supply out of range | Below 9 V or above 16 V (illustrative) | New drives and heater inhibited, active drives stopped safely, state held | Supply DTC candidate; status flags | Valid supply for 200 ms | `REQ-DDM-LOCK-016`, `REQ-DDM-WIN-015`, `REQ-DDM-MIR-013` |
| NVM / coding invalid | CRC error, interrupted write | Lock and window operate in safe degraded mode; coding-dependent variants use fail-safe defaults; EOL recode required | NVM/coding DTC; identification DID reports not coded | Valid write + reset | `REQ-DDM-DIAG-011`, `-020` |
| Internal ECU fault / watchdog | RAM/ROM CRC, watchdog, ADC reference failure | Reset; outputs off; self-test failure keeps fail-safe state | Internal fault DTC, reset reason stored | Reset with passing self-test | `REQ-DDM-DIAG-020` |
| Sleep / wake transition | Go-to-Sleep, bus idle, wake pulse | Drives stopped, NVM flushed, state restored and requalified before commands accepted; no unintended motion after wake | First status frames within 100 ms of wake | Normal operation | `REQ-DDM-LOCK-017`, `REQ-DDM-WIN-014`, `REQ-DDM-MIR-015`; `REQ-BODY-SYS-002`, `-003` |

**Hardware fail-safe rules:** all actuator outputs have pull-downs (off on reset); H-bridges use break-before-make dead time and hardware current limit; LIN transceiver has dominant timeout and thermal/under-voltage protection; SBC has independent watchdog and supply monitor; the mechanical interior/exterior release remains functional when the module is unpowered or deadlocked is not active.

## 8. Environmental, EMC and Verification Notes

- **Supply:** operating 9 V to 16 V (illustrative), survive cold crank, load dump, overvoltage and reverse polarity according to `REQ-BODY-SYS-006` to `REQ-BODY-SYS-009` (ISO 16750-2 context); protection components (reverse-polarity FET, TVS, bulk capacitor) selected for load-dump pulse class specified by the OEM (engineering assumption).
- **EMC:** UN R10 context (`REQ-BODY-SYS-010`); 20 kHz PWM with controlled slew rate, motor harness ferrite/RC snubbers, H-bridge freewheeling path close to the connector, twisted motor pair, LIN bus ESD and short-to-battery/GND robustness per LIN 2.2A transceiver requirements ([TI SLLA383A](https://www.ti.com/lit/an/slla383a/slla383a.pdf)). Conducted and radiated emissions tests on the door harness representatively routed.
- **Climate and mechanical:** -40 degC to +85 degC operating (`REQ-BODY-SYS-011`, ISO 16750-4 context), thermal shock, vibration, humidity and salt spray for the door environment (OEM specification). Thermal chamber tests at +85 degC ambient with worst-case window duty are mandatory before release.
- **Command supervision:** lock and mirror command frames use a 100 ms timeout (three missed 20 ms frames, illustrative); window one-touch/global-close supervision uses 300 ms aligned with `REQ-BODY-WIN-009`, after which local manual operation with local anti-pinch stays available.
- **Verification matrix:** each budget above maps to measurement or analysis: current measurement at ECU connector in every power mode; thermocouple/thermal chamber measurements on H-bridges; voltage-drop measurement at the motor connector; scope timing of wake, sleep, LIN frames and anti-pinch reversal; HIL fault injection for every degradation row (see [requirements-trace.md](requirements-trace.md)).

## 9. Traceability of Budgets to Requirements

| Budget / concept | SWC / ECU requirements | Body requirements | Body scenarios |
|---|---|---|---|
| Sleep current, wake/sleep timing | `REQ-DDM-LOCK-017`, `REQ-DDM-WIN-014`, `REQ-DDM-MIR-015`, `REQ-DDM-DIAG-017` | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-005`, `REQ-BODY-DOOR-009` | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-003`, `SCN-BODY-SYS-005` |
| Supply window 9 V to 16 V, low-voltage inhibit | `REQ-DDM-LOCK-016`, `REQ-DDM-WIN-015`, `REQ-DDM-MIR-013` | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-DOOR-009` | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007`, `SCN-BODY-DOOR-009` |
| Window H-bridge and motor thermal margins | `REQ-DDM-WIN-011`, `REQ-DDM-WIN-012`, `REQ-DDM-WIN-007` | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010`, `REQ-BODY-SYS-027` | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005`, `SCN-BODY-SYS-027` |
| Wiring drop and fuse coordination | `REQ-DDM-WIN-011`, `REQ-DDM-LOCK-007`, `REQ-DDM-MIR-009` | `REQ-BODY-SYS-006` to `REQ-BODY-SYS-010`, `REQ-BODY-SYS-027` | `SCN-BODY-SYS-006` to `SCN-BODY-SYS-010`, `SCN-BODY-SYS-027` |
| LIN schedule and diagnostic timing | `REQ-DDM-DIAG-001`, `-002`, `-003`, `-018`, `REQ-DDM-LOCK-004`, `-014`, `REQ-DDM-WIN-001`, `-016`, `REQ-DDM-MIR-001`, `-012` | `REQ-BODY-SYS-012`, `-015`, `-020`, `-021`, `REQ-BODY-DOOR-014` | `SCN-BODY-SYS-012`, `-015`, `-020`, `-021`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| Walk-away lock timing budget | `REQ-DDM-LOCK-011`, `-013` | `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| Degradation and fail-safe behaviour | `REQ-DDM-WIN-018`, `REQ-DDM-LOCK-012`, `-015`, `REQ-DDM-MIR-010`, `REQ-DDM-DIAG-020` | `REQ-BODY-SYS-027`, `REQ-BODY-DOOR-009`, `REQ-BODY-WIN-001` | `SCN-BODY-SYS-027`, `SCN-BODY-DOOR-009`, `SCN-BODY-DOOR-022`, `SCN-BODY-WIN-001` |
| EOL calibration and coding timing | `REQ-DDM-DIAG-011`, `-013`, `-014` | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-029` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-029` |

## 10. Open Questions and Assumptions

- All numeric current, thermal, wire, fuse, pin, timing and threshold values in this document are illustrative or engineering assumptions and must be replaced by OEM requirements, component datasheets and measurements.
- **Thermal feasibility:** the 85 degC ambient with window running + heater may require `R_thJA` below 30 degC/W, a larger H-bridge package, more copper or a duty limit on simultaneous loads. Confirm with transient thermal simulation and chamber measurement.
- **Fuse and feed:** 50 A fuse / 6 mm² feed versus a 40 A fuse with BCM load-stacking restrictions; confirm fuse time-current curve against the 100 ms 25 A stall and 37 A worst-case stacking.
- **Bus schedule alignment:** the 20 ms command cycle used here differs from the 100 ms LIN schedule in `specs/001-walk-away-locking` (`REQ-IF-001`) and the 10 ms master command frame in `specs/003-anti-pinch-window` (`REQ-IF-001`); the 10 ms latch debounce in `specs/001` (`REQ-IF-005`) differs from the 20 ms debounce used here (within the 20 to 50 ms range of [door-control.md](../../book/02-domains/body/03-functions/door-control.md)). Reconcile one schedule and debounce baseline across the specifications.
- **Sleep current verification conditions:** temperature, voltage and measurement method for the 150 uA target must match the OEM parked-current specification.
- **Wake filter:** the 100 us wake glitch filter and 10 ms latch wake filter are illustrative; confirm against LIN 2.2A wake pulse minimum (250 us) and switch bounce data.
- **Motor and lock actuator parameters:** the actual motor resistances, inductances, gear ratios, Hall pole pairs, lock actuator type (motor versus relay) and harness lengths are vehicle-specific.
- **Diagnostic parameters:** NAD, DIDs, RIDs, DTC numbers, security levels, lockout counts/delays, NRC `0x78` thresholds and EOL sequence duration are OEM/ODX-defined placeholders.

## 11. References

- [LIN Specification Package 2.2A](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - bit rate, frame timing, sleep/wake pulse and go-to-sleep rules (normative specification); accessed 2026-12-25.
- [Twincomm - LIN sleep and wake-up](https://twincomm.nl/en/know-how/lin/sleepmode/) - Go-to-Sleep frame `0x3C` data `00 FF ...`, 4 s/10 s sleep window, 250 us to 5 ms wake pulse; accessed 2026-12-25.
- [TI SLLA383A - LIN Protocol and Physical Layer Requirements](https://www.ti.com/lit/an/slla383a/slla383a.pdf) - LIN physical layer, transceiver wake and dominant timeout (vendor application note); accessed 2026-12-25.
- [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) and repository [uds-services.md](../../book/03-platform/diagnostics/uds-services.md) - P2Server_max 50 ms, P2*Server_max 5000 ms, S3Server 5000 ms defaults, NRC `0x78`; accessed 2026-12-25.
- [ISO 14229-7:2022](https://www.iso.org/standard/81381.html) - UDSonLIN transport; accessed 2026-12-25.
- [AUTOSAR E2E Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) - E2E protection and timeout supervision; accessed 2026-12-25.
- [49 CFR 571.118 - FMVSS No. 118](https://www.law.cornell.edu/cfr/text/49/571.118) and [UN Regulation No. 21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) - anti-pinch force limit and reversal/reopening requirements; accessed 2026-12-25.
- [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155](https://unece.org/sites/default/files/2023-02/R155e%20%282%29.pdf), [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) - safety, cybersecurity and software-update context; accessed 2026-12-25.
- Repository pages: [requirements-catalogue.md](../../book/02-domains/body/04-requirements/requirements-catalogue.md) (`REQ-BODY-SYS-*`), [traceability.md](../../book/02-domains/body/04-requirements/traceability.md), [door-control.md](../../book/02-domains/body/03-functions/door-control.md), [window-control.md](../../book/02-domains/body/03-functions/window-control.md), [mirror-control.md](../../book/02-domains/body/03-functions/mirror-control.md), [body diagnostics DTC catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [body interfaces matrix](../../book/02-domains/body/06-interfaces/interface-matrix.md), [`PP-BODY-001`](../../book/07-problem-patterns/PP-BODY-001-door-module-repeated-wake.md), [`PP-BODY-003`](../../book/07-problem-patterns/PP-BODY-003-window-anti-pinch-false-reversal.md), [`PP-BODY-006`](../../book/07-problem-patterns/PP-BODY-006-quiescent-current-drain-lin-sleep.md), [specs/001-walk-away-locking/v-model/requirements.md](../../specs/001-walk-away-locking/v-model/requirements.md), [specs/003-anti-pinch-window/v-model/requirements.md](../../specs/003-anti-pinch-window/v-model/requirements.md); accessed 2026-12-25.
