# Power Modes, Terminals, and Sleep/Wake Behavior

**Section:** `book/01-vehicle-ee-architecture/` | **Status:** Draft research baseline, 2026-12-25.  
**Related pages:** [Section index](README.md) - [Domain vs zonal](domain-vs-zonal.md) - [Central HPC](central-hpc.md) - [Gateways and networks](gateways-and-networks.md).

Every ECU, bus, and high-performance computer in a vehicle is only useful in the right power state. This page defines the common vehicle power modes (OFF, STANDBY/SLEEP, ACC, RUN/READY), the DIN 72552 terminal conventions KL30/KL15/KL31 and their variants, wake sources and the wake path, sleep/wake sequencing, quiescent-current budgets, and behavior under low-voltage and transient disturbances (ISO 16750-2 and ISO 7637-2). It closes with body-domain implications, because the body controller and its wake logic are usually the gatekeepers of the parked vehicle.

## 1. Power Mode Model

The mode names below are an **industry-common model**, not a normative state machine: OEM terminology, transitions, and which consumers are enabled vary by vehicle. "ACC" comes from legacy ignition-switch accessory position and may not exist as a physical key position in modern or electric vehicles; electrified vehicles commonly use READY instead of engine-running states.

| Mode | Meaning | Typical powered consumers (illustrative) | Typical network state | Typical exit |
|---|---|---|---|---|
| OFF | No operational supply: battery disconnected, crash cut-off, transport/storage isolation, or complete shutdown | None intentional; isolation and protection circuits only | Unpowered | Battery connected, self-test, then STANDBY |
| STANDBY / SLEEP | Parked and locked; vehicle-level sleep state with lowest quiescent current | Wake-capable circuits: system basis chip, transceivers, RTC, keyless receiver, telematics/TCU, alarm, battery sensor; body controller in low-power mode | Buses asleep; CAN/LIN/Ethernet PHYs in sleep or selective-wake mode; partial networks off | Local wake, bus wake (selective frame), remote/telematics, charging, scheduled timer |
| ACC (accessory / infotainment) | Driver present or retained accessory power active; ignition not in driving state | Infotainment, displays, audio, power outlets, selected comfort/body loads; some ECUs remain asleep via partial networking | Relevant buses awake; others remain asleep | Start/brake -> RUN; timeout or lock -> STANDBY |
| RUN / READY | Driving-ready state; propulsion and safety systems active | Powertrain/chassis/ADAS/body systems required for driving; all safety-relevant networks awake | All required buses and backbone active | Shutdown to ACC (retained power) or directly to STANDBY, then lock |
| CRANK (ICE only, transient) | Starter motor engaged; battery voltage sags | Essential control and safety functions; non-essential loads shed | Critical buses active; comfort loads disabled | Engine running -> RUN/READY |
| After-run / post-run | Timed run-on after ignition off for cooling, DPF regeneration, lamp fade, module shutdown tasks | Timed consumers on KL30x/30g-type supplies | Network remains awake until tasks finish and NM timers expire | Timer expiry -> STANDBY |
| Service / update / transport | Special states: diagnostics, OTA or reprogramming, factory transport | Diagnostic/target ECUs, gateways, HPC; transport mode disables comfort features | Wakes relevant buses or holds them awake | Diagnostic session end, update completion, dealer exit from transport mode |

Typical mode transitions are shown below. The diagram is a simplified **illustrative** model; production vehicles add transport, factory, service, charging, and fault states.

```mermaid
stateDiagram-v2
    state "OFF - parked and inactive" as OFF
    state "STANDBY - sleep with wake circuits alive" as STANDBY
    state "ACC - accessory or infotainment on" as ACC
    state "RUN - ready to drive" as RUN
    [*] --> OFF
    OFF --> STANDBY: battery connected and self-test passed
    STANDBY --> ACC: unlock or door or local wake
    STANDBY --> RUN: remote start or scheduled charging
    ACC --> RUN: brake pressed and start
    RUN --> ACC: ignition off with retained accessory power
    RUN --> STANDBY: power off and lock
    ACC --> STANDBY: lock or accessory timeout
    STANDBY --> OFF: battery disconnect or transport isolation
```

## 2. Terminal Conventions: KL30, KL15, KL31 and Relatives

German wiring documentation uses *Klemme* (terminal) numbers from DIN 72552. The abbreviation "KL" (for example KL30) is common in German OEM and supplier documentation and in international engineering.

| Terminal | Traditional meaning | Modern interpretation | Typical use |
|---|---|---|---|
| KL30 / terminal 30 | Battery positive terminal, direct from battery | Unswitched positive supply, still subject to upstream fuses, protection, relays, or disconnect devices | Permanent supply to body controllers, transceivers, SBCs, battery sensor, wake-capable circuits |
| KL15 / terminal 15 | Switched positive downstream of the ignition switch | A physical switched supply or, increasingly, a logical "ignition on" state distributed on the network | Wake/activation signal; ignition-on intent; some ECUs use it as an input rather than their main power |
| KL31 / terminal 31 | Battery negative or ground return | Defined ground return path including wiring and body bonding | Ground reference and return current path |
| KL30x / 30g (also 30B) | Time-controlled or condition-controlled positive after ignition off | Switched after-run supply controlled by a timer or power management function | Post-run loads; BMW notes terminal 30g/30B relays open after a time (rule of thumb about one hour, shorter without TCU or when double locked), marking the start of sleep and closed-circuit-current measurement on affected models |
| KL50 / terminal 50 | Starter control | Crank request/control | ICE starting |
| KL87 / terminal 87 | Output of main relay | Switched load supply (relay or semiconductor) | Feeding power stages after wake-up |

Important distinctions:

- **Logical versus physical:** a software signal named "KL15" does not prove that a connector pin is energized. Interface documents must distinguish the logical ignition state from a physical terminal.
- **Terminal control versus bus wake-up:** the IEEE 802.3 automotive wake-up tutorial explains that ECUs on terminal 30 are permanently supplied and switched to sleep while parked, and that wake-up is then realized not by terminal control but by local or bus wake-up mechanisms. Terminal 15 switching is one wake path; network wake is another.
- **DIN 72552 is a designation convention**, not a requirement that every modern vehicle has a mechanical ignition switch. Engineers should treat terminal names in pinouts as legacy conventions and confirm the actual supply and wake behavior in the OEM specification.

## 3. Wake Sources and the Wake Path

While the vehicle is parked, most ECUs are unpowered or in deep sleep. Something must remain alive to detect wake events. The IEEE 802.3 tutorial describes the common pattern: wake-capable transceivers and power control are collected in a **system basis chip (SBC)**; the microcontroller is off, the transceiver or SBC is powered, and a valid wake event switches on the ECU supply.

| Wake source | Examples | Detection element | Notes |
|---|---|---|---|
| Local hardwired wake | Door handle or door switch, start button, hazard switch, crash input, RKE receiver, timer/RTC | SBC or always-on input | The first ECU is woken locally and can then wake the cluster over the bus |
| Terminal 15 / ignition on | Ignition state change or start button request | Hardwired KL15 input or network signal | May be a physical supply or a logical state on modern vehicles |
| CAN wake-up / selective wake | Bus wake-up pattern (WUP) or ISO 11898-2 selective wake-up frame (WUF) | CAN transceiver in low-power mode | Non-PN nodes wake on bus activity; PN nodes wake only on a matching wake-up frame |
| LIN wake-up | Wake-up command or pulse on the LIN bus | LIN transceiver / master node | LIN offers go-to-sleep and wake-up commands |
| FlexRay wake-up | Dedicated wake-up pattern | FlexRay transceiver | FlexRay supports sleep modes and fast wake-up |
| Ethernet wake (TC10) | WUP or WUR from a link partner; local WAKE pin pulse >40 us | 100BASE-T1 / 1000BASE-T1 PHY with wake forwarding | Forwarding can wake a chain of PHYs without CPU involvement; global wake-up objective under 250 ms |
| Telematics / remote | Remote app request, cellular paging, OTA schedule, emergency call | TCU or connectivity unit | Can remain periodically active while parked; a major quiescent-current contributor |
| Charging / preconditioning timer | Charge plug insertion, scheduled charging, cabin preconditioning | Charging controller, timer | Relevant for electrified vehicles |
| Diagnostic tester | OBD connector activity or diagnostic CAN wake frames | Gateway or bus transceiver | Requires a wake-capable path to the gateway |

The wake path has a deliberate ordering: an always-on low-power domain must detect the event and enable the main supply before the microcontroller can boot. Only after boot and self-test can the ECU join the network and wake other nodes.

```mermaid
flowchart LR
    KL30["KL30 permanent battery positive"] --> SBC["System basis chip or transceiver - always-on low-power domain"]
    W1["Local wake input - door handle, switch, crash or timer"] --> SBC
    W2["Bus wake - CAN wake-up frame, LIN wake, Ethernet WUP or WUR"] --> SBC
    SBC -->|"INH enable"| PMIC["Voltage regulator - supplies MCU rail"]
    PMIC --> MCU["ECU microcontroller - boot and self-test"]
    MCU --> NM["Network management - transmit NM message"]
    NM --> BUS["Other ECUs wake and join the network"]
```

Wake qualification is implementation-specific: pulse-width thresholds, debounce times, and wake-source masks are defined by the transceiver/SBC and OEM requirements. For example, OPEN Alliance TC10 PHYs must reject local wake pulses below 10 us and reliably detect pulses above 40 us; a CAN PN transceiver needs several CAN frames to synchronize to the bus bit rate before it can recognize a wake-up frame. Do not assume a universal wake debounce value.

## 4. Sleep and Wake Sequencing

### 4.1 Network-Coordinated Shutdown (AUTOSAR NM)

AUTOSAR Network Management coordinates a group of ECUs to wake up and shut down their communication stack synchronously:

1. A node that needs communication transmits periodic NM messages.
2. Receiving NM messages indicates that at least one node wants the cluster awake; nodes postpone sleep while NM messages keep arriving.
3. When a node no longer needs communication it stops sending NM messages, but stays ready to receive.
4. When a dedicated timer expires without NM messages, nodes move through prepare bus-sleep to bus-sleep and shut down their network interfaces.

Partial networking refines this: subset communication (a partial network) can remain active or be released independently while other parts of the bus sleep. See [gateways-and-networks.md](gateways-and-networks.md) for PNC bit vectors, CAN selective wake-up, and Ethernet TC10.

### 4.2 What Actually Happens in a Parked Vehicle

Real shutdown is staggered and slow. Published OEM service data shows why quiescent-current measurements must wait:

| Behaviour | Observed detail | Source |
|---|---|---|
| Staggered sleep entry | Some modules take up to 30 minutes or longer after ignition off (for example retained accessory power); periodic wake-ups for EVAP, HVAC afterblow, EV battery conditioning, or keyless polling can occur | GM TechLink, Dec 2020 |
| Initial sleep then complete power-down | Most systems reach initial sleep after about 10 minutes; periodic 1-second wake-ups can occur; complete power-down can take up to two hours | GM TechLink, Dec 2020 |
| Sleep entry window | Subaru instructs waiting 25-55 minutes post key-off; EVAP/ELCM test cycles affect measurement after key-off (the 2014 bulletin describes testing beginning after about 20 minutes and recommends waiting about 5 hours; the 2023 bulletin cites ELCM cycles at 5 hours post-key-off) | Subaru SIB 15-308-23R; Subaru SI 07-85-14 |
| Terminal-controlled after-run | Older BMW models: terminal 30g/30B relays open about one hour after ignition off (shorter without TCU or when double locked); F-series models: 9-22 mA after 30 minutes; G12: 9-22 mA after 8 minutes | BMW SI B61 08 00 (2015) |
| Fast initial drop | After about 10 minutes current should drop below 20 mA on the GM procedure; 40 mA or higher triggers fuse-voltage-drop testing | GM TechLink, Dec 2020 |
| Every variant and release matters | A single module that fails to sleep draws far more than an entire healthy parked vehicle | Engineering consequence of the figures above (illustrative calculation in Section 5) |

### 4.3 Conditions That Prevent Sleep

Service bulletins repeatedly identify the same blockers: an open door, hood, or trunk latch keeps CAN awake; a key fob left near the vehicle triggers keyless polling; approach detection or delayed lighting stays active; aftermarket accessories remain plugged in; telematics with weak cellular signal can stay awake. Subaru reports that a data communication module in low-signal conditions (for example an underground garage) can draw up to 140 mA for 14 days until hibernation. These are operating conditions, not module failures, and must be accounted for in the parked energy budget.

## 5. Quiescent-Current Budget

### 5.1 Vehicle-Level Benchmarks (OEM Service Specifications)

Vehicle-level limits are set by each OEM and depend on equipment. The figures below are service-measurement references, not a single industry limit.

| OEM / source | Published parked-current reference | Measurement conditions |
|---|---|---|
| Volkswagen TSB 2016076/13 | Nominal sleep current 40 mA for most models; 50 mA for Phaeton | Measure after vehicle untouched for 2 hours; periodic spikes are normal |
| Subaru SIB 15-308-23R and SI 07-85-14 | Acceptable parasitic draw <=70 mA; typical 30-35 mA; example measurement 32 mA | After sleep mode entry; wait 25-55 minutes |
| BMW SI B61 08 00 (2015) | Consistently over 50 mA should be investigated; older models typically 30-50 mA after 16 or 60-70 minutes; F-series 9-22 mA after 30 minutes; G12 9-22 mA after 8 minutes | After vehicle power-down; model-dependent |
| GM TechLink (Dec 2020) | After about 10 minutes current should drop to a stable value below 20 mA; 40 mA or higher is suspect; typically not more than 50 mA during the initial sleep cycle | All modules asleep; key fob away from vehicle; latches closed |
| Pico automotive test guide | Typically less than 150 mA once asleep; shutdown periods range from 30 minutes to 2 hours | Illustrative industry guidance, OEM-dependent |

### 5.2 ECU-Level and Component-Level Budgets

Because dozens of always-on circuits add up, individual ECUs and transceivers are budgeted in microamps. The 2012 IEEE 802.3 automotive wake-up tutorial gives a useful snapshot of ECU-level targets and transceiver sleep currents:

| Element | Published figure | Source |
|---|---|---|
| Terminal 30 ECU sleep current | In the range of microamps; example requirement 100 uA | IEEE 802.3 RTPGE wake-up tutorial (2012) |
| Component-level standby target (PHY-level example) | 10 uA target in the tutorial's illustration | IEEE 802.3 RTPGE wake-up tutorial (2012) |
| LIN transceiver sleep current | 1-8 uA | IEEE 802.3 RTPGE wake-up tutorial (2012) |
| CAN transceiver sleep current | 18-30 uA | IEEE 802.3 RTPGE wake-up tutorial (2012) |
| FlexRay transceiver sleep current | 20-30 uA | IEEE 802.3 RTPGE wake-up tutorial (2012) |
| Ethernet PHY in TC10 sleep | Front end <10 uA, state machine <25 uA, single PHY allowed 35 uA; switch 25 uA + 10 uA per port | OPEN Alliance TC10 specification v2.0 |
| Automotive Ethernet PHY example | TI DP83TC813 claims 8 uA typical / 18 uA maximum sleep current at 125 degC; TC10 compliant with <20 uA sleep current | TI SNLA411; TI datasheet |
| CAN partial-networking node waiting for wake-up frame | About 500 uA, versus tens to hundreds of mA for a non-PN node in standby | TI SLLA521B |

### 5.3 Worked Example (Illustrative, Engineering Assumption)

Assume a 70 Ah battery with 20 Ah usable for parked loads while retaining cold-start capability, and an average parked current of 20 mA:

- t = 20 Ah / 0.020 A = 1000 h, about 42 days.
- If one ECU fails to sleep and adds 300 mA (total 320 mA): t = 20 Ah / 0.320 A = 62.5 h, about 2.6 days.

Example budget split (all values **illustrative**, not a measured vehicle): BCM and RF receiver 3 mA, telematics 8 mA average, alarm and intrusion sensors 1 mA, gateway 1 mA, battery sensor and other ECUs 7 mA, total 20 mA. Periodic wake-ups (cellular scans, keyless polling, EVAP tests) must be included in the average, not just the deep-sleep floor.

### 5.4 Budgeting Rules

- **Define the measurement state precisely:** temperature, time after key-off, doors/latches closed, key fob distance, charger state, telematics signal strength, and diagnostic tester disconnected.
- **Budget the average, not the instant:** short wake bursts can dominate if they occur often enough.
- **Include the network:** an ECU that sleeps but a transceiver that stays partly awake still consumes current; partial networking shifts current from the main ECU to the low-power transceiver/PHY path.
- **Verify every software release and variant:** a single module that never sleeps breaks the whole budget, which is why service procedures measure the vehicle after each software change.

## 6. Low-Voltage and Transient Behavior

### 6.1 ISO 16750-2: Electrical Loads

**Normative:** ISO 16750-2:2023 (5th edition) specifies electrical-load tests for road-vehicle E/E systems independent of mounting location. It defines both steady-state supply voltage ranges and dynamic disturbances:

| Test / parameter (12 V nominal unless noted) | What the standard specifies (public preview and secondary summaries) | Design implication for ECUs |
|---|---|---|
| DC supply voltage ranges (Table 3/4) | 12 V Codes A-D: minimum 6, 8, 9, or 10.5 V; maximum 16 V. 24 V Codes E-H: minimum 10, 16, 22, or 18 V; maximum 32 V. Functional status class A is required during active operating modes across the applicable range | Input stage and regulator must keep active functions operating across the agreed Usmin/Usmax window; which code applies is agreed per device |
| Drops or interrupts in supply voltage (4.6.1) | Defined voltage dip from Usmin (for example to 4.5 V in 12 V systems) and recovery; the 2023 edition adds micro-interruption tests | Detect brown-out, prevent corruption of non-volatile memory and outputs |
| Reset behavior at voltage drop (4.6.2, "waterfall") | Supply is stepped down in 5 percent steps of Usmin (5 s each, recovery to Usmin for at least 10 s) down to 0 V and back | Each threshold crossing must reset or behave deterministically; no undefined states or partial actuator drive |
| Starting profiles (4.6.3) | Cold crank, warm crank, and start-stop profiles; 12 V profiles include a short dip to 8 V (Level I), 4.5 V (Level II), 3 V (Level III), or 6 V (Level IV) for about 15 ms, then oscillation around an intermediate level (for example 5 V for Level III) at 2 Hz with 2 V peak-to-peak before recovery; 10 cycles | Essential functions need Functional Status A during cranking (or the agreed class); others may reset or degrade; non-essential loads are shed to protect the battery |
| Load dump (4.6.4) | Test A without centralized load-dump suppression (12 V: 79-101 V, 0.5-4 ohm, 40-400 ms); Test B with centralized suppression (clamped alternator, typically 30-40 V) | Front-end clamp/TVS and load-shedding; load dump is an energy problem, not just a voltage spike |
| Other tests | Slow decrease and increase of supply voltage, superimposed AC voltage, reverse polarity, jump start, and micro interruptions | Reverse-polarity protection, hysteretic undervoltage lockout, filtering |

The functional status classes (A through E) come from ISO 16750-1 and are agreed between vehicle manufacturer and supplier. Public secondary sources note that many OEMs maintain their own, often stricter, specs rather than adopting ISO 16750-2 verbatim; for example VW's LV 124 cold-crank profile is more demanding in some phases.

### 6.2 ISO 7637-2: Electrical Transients Along Supply Lines

**Normative:** ISO 7637-2:2011 specifies bench tests for conducted electrical transients on 12 V and 24 V supply lines and Annex A functional performance status classification. It covers pulses 1, 2a, 2b, 3a, and 3b; pulses 4, 5a, and 5b moved to ISO 16750-2 and ISO 21848. Representative 12 V parameters from public TI reference-design documentation:

| Pulse | Physical cause | Representative 12 V stress | Protection concern |
|---|---|---|---|
| Pulse 1 | Disconnection of an inductive load in parallel with the DUT (supply collapsed, negative kick) | Roughly -75 V to -100 V into 10 ohm with about 2 ms decay in the TI table (other public sources quote generator levels up to -150 V) | Reverse-voltage tolerance, clamp/TVS rating, no latch-up |
| Pulse 2a | Sudden interruption of current in a circuit in parallel with the DUT (harness inductance) | +37 V to +50 V, 2 ohm, about 50 us | Positive clamp and transient immunity |
| Pulse 2b | DC motor acting as generator as it spins down after ignition off | Positive transient from motor | Clamp/absorb inductive energy |
| Pulse 3a / 3b | Switching arcs and relay transients | Fast bursts up to 112-150 V (12 V systems) with 50 ohm source and nanosecond rise times | High-frequency filtering, layout and grounding |
| Load dump | Alternator charging with battery disconnected | Now ISO 16750-2 4.6.4, not ISO 7637-2 | Clamping and load shedding |

OEM specifications commonly tailor pulse severity, repetition, and required functional status; the standard itself notes it is the vehicle manufacturer's responsibility to define which test pulses apply to a specific device.

### 6.3 Behavioural Design Rules

- **Define reset behavior, not just survival:** for every undervoltage threshold, state whether the ECU resets, holds last outputs, enters a safe state, and how it recovers when voltage returns.
- **Protect non-volatile memory:** detect impending brown-out early enough to avoid partial writes; keep diagnostic freeze frames and trip counters consistent.
- **Keep wake capability alive:** an ECU in sleep must still detect a wake event at low battery voltage; validate wake thresholds across the ISO 16750-2 voltage range.
- **Coordinate cranking with power mode:** during CRANK, non-essential loads (comfort, lighting, infotainment) are typically shed; they must restore or stay off deterministically after RUN is reached.
- **Test the whole sleep/wake cycle under disturbance:** a cold-crank or load-dump event while the vehicle is parked or waking must not create an unintended wake or a false fault that keeps the network awake.

## 7. Body-Domain Relevance

Body electronics sit at the center of power-mode behavior:

- **The BCM is the classic always-on controller.** Body control modules are permanently supplied from KL30 because they must react to the key, door handles, and switches while the vehicle is parked. Their supply path includes reverse-polarity protection, transient suppressors, and filters against ISO 16750-2 and ISO 7637-2 events; a system basis chip combines wake sources and switches the MCU supply back on.
- **Wake and sleep are body functions.** Door ajar/handle detection, welcome lighting, central locking, alarm, wiper park, and interior lighting timers all depend on wake logic and state retention across sleep. Door latch state, after-run timers, and lighting fade are common reasons a vehicle stays awake longer than expected.
- **Quiescent current is dominated by body and connectivity loads.** BCM plus RF receiver polling, alarm, telematics, and battery sensor make up most of the parked budget in the public examples in Section 5. Body-domain requirements should therefore state a current budget per ECU and per variant, not only per feature.
- **Partial networking serves body loads.** AUTOSAR lists seat control among partial-network use cases; mirror, seat, and climate modules can stay asleep while the rest of the vehicle is awake.
- **Zonal power distribution changes the mechanism.** BMW's Neue Klasse uses Smart eFuses (replacing up to 150 conventional fuses) with selective activation to create intelligent power modes for driving, parking, charging, and upgrading, contributing to an approximately 20 percent energy-efficiency improvement (vendor claim). In such designs the zone controller, not only the BCM, becomes responsible for branch-level power gating and wake coordination.
- **Smart actuators must fail safe at low voltage.** Window anti-pinch, power sliding doors, seat motors, and lamp drivers need defined behavior during brown-out, crank, and reset. A window or door that reverses unpredictably under low voltage is both a comfort defect and a safety concern.

## 8. Open Questions

- What are the real quiescent-current contributions of always-on Ethernet backbones, zone controllers, and connected HPC wake domains in production zonal vehicles?
- How do OEMs reconcile frequent OTA and telematics wake-ups with 12 V battery health, especially for vehicles parked for weeks?
- What standard test will replace or update ISO 7637-2 pulse coverage as ISO 16750-2:2023 and ISO 11898-2:2026 evolve?
- How should wake debounce and qualification times be specified so they work across LIN, CAN selective wake, and Ethernet TC10 without missing valid events?
- Which body loads will move to smart eFuse branch control in zonal architectures, and what diagnostics replace fuse-based fault isolation?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| DIN 72552: terminal 30 is battery positive direct, terminal 15 is switched positive from the ignition switch, terminal 31 is ground/return; terminal 30x is a time-controlled or condition-controlled supply for post-run | [IEEE 802.3 RTPGE - Tutorial for Wake Up Schemes and Requirements for Automotive Communication Networks (PDF)](https://grouper.ieee.org/groups/802/3/RTPGE/public/july12/hoganmuller_02a_0712.pdf), [DIN 72552 terminal table (Kramp PDF)](https://documents.kramp.com/VLC2537_EN.pdf), [ilexa - Common terminal designations according to DIN 72552](https://www.ilexa.co.uk/technical-information/standard-tables-and-charts/374-common-terminal-designations.html) | accessed 2026-12-25; IEEE tutorial is industry-authored (Daimler, Bosch, Renault, BMW, NXP, Continental and others), terminal tables are secondary references |
| ECUs on terminal 30 stay permanently supplied and enter sleep while parked; wake-up is mainly by local wake (switch, RKE receiver) or bus wake, with the first ECU then waking the cluster; transceivers use an INH pin to enable ECU power | [IEEE 802.3 RTPGE wake-up tutorial (PDF)](https://grouper.ieee.org/groups/802/3/RTPGE/public/july12/hoganmuller_02a_0712.pdf) | accessed 2026-12-25; tutorial dated 2012, numerical examples are illustrative for that period |
| Terminal 30 ECUs require sleep current in the microamp range (example 100 uA); LIN transceiver 1-8 uA, CAN 18-30 uA, FlexRay 20-30 uA; PHY-level target 10 uA | [IEEE 802.3 RTPGE wake-up tutorial (PDF)](https://grouper.ieee.org/groups/802/3/RTPGE/public/july12/hoganmuller_02a_0712.pdf) | accessed 2026-12-25; vintage component figures, current parts differ |
| A logical "KL15" state does not prove a pin is energized; interface documents must distinguish logical state from physical terminal | [SDV Atlas - Power distribution, eFuses and power modes](https://sdvatlas.com/wiki/ee-architecture/power-distribution/) | accessed 2026-12-25; industry wiki, secondary source; reflects modern networked power-state practice |
| AUTOSAR NM coordinates synchronous wake-up and shutdown via periodic NM messages and timers; partial networking uses PNC bit vectors and is supported on Ethernet via UdpNm | [AUTOSAR Network Management Protocol PRS R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_NetworkManagementProtocol.pdf), [AUTOSAR Requirements on NM R25-11 (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_NetworkManagement.pdf) | accessed 2026-12-25; normative specifications |
| BMW terminal 30g/30B relays open about one hour after ignition off, shorter without TCU or when double locked, and their opening marks sleep start; published closed-circuit currents: older models about 40-50 mA, F-series and G12 9-22 mA | [BMW SI B61 08 00, closed circuit current (PDF, 2015)](https://static.nhtsa.gov/odi/tsbs/2015/MC-10147825-9999.pdf) | accessed 2026-12-25; OEM service bulletin, model-specific and partially historical |
| VW nominal sleep current 40 mA (Phaeton 50 mA) measured after 2 hours untouched; periodic spikes are normal | [VW TSB 2016076/13 (PDF, 2025 revision)](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) | accessed 2026-12-25; OEM service bulletin covering model years 2000-2026 |
| Subaru acceptable parasitic draw <=70 mA, typical 30-35 mA; sleep mode entry 25-55 minutes; weak-signal DCM can draw up to 140 mA for 14 days until hibernation | [Subaru SIB 15-308-23R (PDF)](https://static.nhtsa.gov/odi/tsbs/2026/MC-11036807-0001.pdf), [Subaru SI 07-85-14 (PDF)](https://static.nhtsa.gov/odi/tsbs/2014/SB-10068295-0699.pdf) | accessed 2026-12-25; OEM service bulletins |
| After about 10 minutes modules should drop below 20 mA; 40 mA or more triggers diagnostics; some modules take 30 minutes or longer; complete power-down can take up to two hours; initial sleep cycle typically <=50 mA | [GM TechLink, December 2020 (PDF)](https://gm-techlink.com/wp-content/uploads/2021/01/GM_TechLink_24_Mid-December_2020.pdf) | accessed 2026-12-25; OEM technical publication |
| ISO 16750-2:2023 defines 12 V supply ranges 6-16 V (Code A), 8-16 V (B), 9-16 V (C), 10.5-16 V (D), functional status A across the range, waterfall reset test, starting profiles down to 3 V for 15 ms at Level III, and load dump Test A 79-101 V / 40-400 ms | [ISO 16750-2:2023 catalogue page](https://www.iso.org/standard/76119.html), [ISO 16750-2:2023 public preview (PDF)](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf), [How2Power - TI guide to ISO 16750-2 (PDF)](https://www.how2power.com/newsletters/2205/articles/H2PToday2205_design_TexasInstruments_part1.pdf) | accessed 2026-12-25; standard is paywalled, values cross-checked in public preview and TI article; OEM profiles may be stricter |
| ISO 7637-2:2011 covers pulses 1, 2a, 2b, 3a, 3b on 12 V and 24 V supply lines and moved pulses 4, 5a, 5b to ISO 16750-2 and ISO 21848; 12 V pulse 1 is about -75 to -100 V into 10 ohm per TI reference design table | [ISO 7637-2:2011 preview (PDF)](https://preview.sist.si/sist-preview/50925/cb6a3838eb064cb1b2175258d6a49516/ISO-7637-2-2011.pdf), [TI - Automotive 12- and 24-V Battery Input Protection Reference Design (PDF)](https://www.ti.com/lit/ug/tiduc41a/tiduc41a.pdf), [Analog Devices - LTspice models of ISO 7637-2 and ISO 16750-2 transients](https://www.analog.com/en/resources/technical-articles/ltspice-models-of-iso-7637-2-iso-16750-2-transients.html) | accessed 2026-12-25; pulse values vary by source and OEM specification |
| OPEN Alliance TC10: WUP 1 ms +/- 0.3 ms, local wake pulse >40 us, PHY front-end <10 uA, single-PHY quiescence <=35 uA, global wake-up objective <250 ms; TI DP83TC813 sleep current 8 uA typical / 18 uA max at 125 degC | [OPEN Alliance TC10 specification v2.0 (PDF)](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf), [TI SNLA411 (PDF)](https://www.ti.com/lit/an/snla411/snla411.pdf), [TI DP83TC813-Q1 datasheet (PDF)](https://www.ti.com/lit/ds/symlink/dp83tc813s-q1.pdf) | accessed 2026-12-25; specification and vendor data |
| CAN partial-networking node waiting for a wake-up frame draws about 500 uA versus tens to hundreds of mA for a non-PN node in standby | [TI - How Selective Wake Enables Partial Networking, SLLA521B (PDF)](https://www.ti.com/lit/an/slla521b/slla521b.pdf) | accessed 2026-12-25; vendor application note |
| BMW Neue Klasse uses Smart eFuses replacing up to 150 fuses, selective power modes for driving, parking, charging, and upgrading, and reports about 20 percent improved energy efficiency | [BMW press release PDF (German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) | accessed 2026-12-25; vendor claim |
| Unnecessary wake-ups from open latches, key fob proximity, and diagnostics are common reasons a vehicle fails to sleep | [Subaru SIB 15-308-23R (PDF)](https://static.nhtsa.gov/odi/tsbs/2026/MC-11036807-0001.pdf), [GM TechLink December 2020 (PDF)](https://gm-techlink.com/wp-content/uploads/2021/01/GM_TechLink_24_Mid-December_2020.pdf) | accessed 2026-12-25; OEM service guidance |

## References

1. [IEEE 802.3 RTPGE - Tutorial for Wake Up Schemes and Requirements for Automotive Communication Networks (PDF, 2012)](https://grouper.ieee.org/groups/802/3/RTPGE/public/july12/hoganmuller_02a_0712.pdf) - accessed 2026-12-25.
2. [Kramp - Relay terminal designations according to DIN 72552 (PDF)](https://documents.kramp.com/VLC2537_EN.pdf) - accessed 2026-12-25.
3. [ilexa - Common Terminal Designations according to DIN 72552](https://www.ilexa.co.uk/technical-information/standard-tables-and-charts/374-common-terminal-designations.html) - accessed 2026-12-25.
4. [SDV Atlas - Power distribution, eFuses and power modes](https://sdvatlas.com/wiki/ee-architecture/power-distribution/) - accessed 2026-12-25.
5. [Autoxium - Body Control Module (BCM)](https://autoxium.com/articles/bcm) - accessed 2026-12-25.
6. [AUTOSAR R25-11 - Specification of the AUTOSAR Network Management Protocol (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_NetworkManagementProtocol.pdf) - accessed 2026-12-25.
7. [AUTOSAR R25-11 - Requirements on AUTOSAR Network Management (PDF)](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_NetworkManagement.pdf) - accessed 2026-12-25.
8. [ISO 16750-2:2023 catalogue page](https://www.iso.org/standard/76119.html) - accessed 2026-12-25.
9. [ISO 16750-2:2023 public preview (PDF)](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) - accessed 2026-12-25.
10. [How2Power - A Guide to Power Electronics Design for Off-Battery Automotive (Part 1), TI (PDF)](https://www.how2power.com/newsletters/2205/articles/H2PToday2205_design_TexasInstruments_part1.pdf) - accessed 2026-12-25.
11. [ISO 7637-2:2011 preview (PDF)](https://preview.sist.si/sist-preview/50925/cb6a3838eb064cb1b2175258d6a49516/ISO-7637-2-2011.pdf) - accessed 2026-12-25.
12. [TI - Automotive 12- and 24-V Battery Input Protection Reference Design, TIDUC41A (PDF)](https://www.ti.com/lit/ug/tiduc41a/tiduc41a.pdf) - accessed 2026-12-25.
13. [Analog Devices - LTspice Models of ISO 7637-2 and ISO 16750-2 Transients](https://www.analog.com/en/resources/technical-articles/ltspice-models-of-iso-7637-2-iso-16750-2-transients.html) - accessed 2026-12-25.
14. [Analog Devices - Low Quiescent Current Surge Stopper: Robust Automotive Supply Protection for ISO 7637-2 and ISO 16750-2 Compliance](https://www.analog.com/en/resources/technical-articles/low-quiescent-current-surge-stopper-robust-automotive-supply-protection.html) - accessed 2026-12-25.
15. [Microchip - Automotive Cold Crank and Load Dump Standards (PDF)](https://ww1.microchip.com/downloads/aemDocuments/documents/APID/ApplicationNotes/ApplicationNotes/Automotive-Cold-Crank-Load-Dump-Standards-DS00006186.pdf) - accessed 2026-12-25.
16. [Volkswagen TSB 2016076/13 - Battery discharged, diagnosis for excessive static current draw (PDF)](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) - accessed 2026-12-25.
17. [Subaru SIB 15-308-23R - Testing telematics systems for dark/standby current (PDF)](https://static.nhtsa.gov/odi/tsbs/2026/MC-11036807-0001.pdf) - accessed 2026-12-25.
18. [Subaru SI 07-85-14 - Measurement of dark current (PDF)](https://static.nhtsa.gov/odi/tsbs/2014/SB-10068295-0699.pdf) - accessed 2026-12-25.
19. [BMW SI B61 08 00 - Closed circuit current needs to be measured (PDF)](https://static.nhtsa.gov/odi/tsbs/2015/MC-10147825-9999.pdf) - accessed 2026-12-25.
20. [GM TechLink - Parasitic Draws, December 2020 (PDF)](https://gm-techlink.com/wp-content/uploads/2021/01/GM_TechLink_24_Mid-December_2020.pdf) - accessed 2026-12-25.
21. [Pico Automotive - Parasitic battery drain (clamp method)](https://www.picoauto.com/library/automotive-guided-tests/charging-starting/charging/AGT-783-parasitic-battery-drain-clamp-method/) - accessed 2026-12-25.
22. [OPEN Alliance - TC10 Sleep/Wake-up Specification for Automotive Ethernet v2.0 (PDF)](https://opensig.org/wp-content/uploads/2024/01/TC10-Wake-up-and-Sleep-Specification-for-Automotive-Ethernet_11-2017.pdf) - accessed 2026-12-25.
23. [TI - System Implementation of Open Alliance TC10 Sleep/Wake-up, SNLA411 (PDF)](https://www.ti.com/lit/an/snla411/snla411.pdf) - accessed 2026-12-25.
24. [TI - DP83TC813x-Q1 datasheet (PDF)](https://www.ti.com/lit/ds/symlink/dp83tc813s-q1.pdf) - accessed 2026-12-25.
25. [TI - How Selective Wake Enables Partial Networking, SLLA521B (PDF)](https://www.ti.com/lit/an/slla521b/slla521b.pdf) - accessed 2026-12-25.
26. [ISO 11898-2:2016 catalogue page](https://www.iso.org/standard/67244.html) - accessed 2026-12-25.
27. [BMW - Vier Superbrains fuer die Neue Klasse (press release PDF, German)](https://newsroom.bmwgroup.com/emea/download/16c6d9c1-ea1c-4a0f-b835-c15bd76c13fe/20260921080148611-311.pdf) - accessed 2026-12-25.
28. [Motor Magazine - Eye on Electronics: Premature Battery Loss (2016)](https://www.motor.com/magazine-summary/eye-on-electronics-march-2016/) - accessed 2026-12-25.
