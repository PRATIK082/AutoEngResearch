# Vehicle Flows, Sequence Diagrams and State Machines — SDV Zonal Architecture

**Level:** DOM / SYS.1 / SYS.2 / SWE.2 / SWE.3  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Baseline:** [sdv-architecture-overview.md](./sdv-architecture-overview.md) · [ecu-master-catalogue.md](./ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](./user-ecu-derivation-trace.md) · [level-chain.md](./level-chain.md)  
**Domain detail:** [07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) · [08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md) · [modules/02-power-modes-and-energy-orchestration.md](./modules/02-power-modes-and-energy-orchestration.md) · [modules/07-ota-and-software-lifecycle.md](./modules/07-ota-and-software-lifecycle.md)  
**Network alignment:** [book/03b-networks/README.md](../03b-networks/README.md) · [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)

---

## 1. Purpose, scope and reading key

This page is the **end-to-end interaction backbone** of the SDV four-zone architecture. Where the eight domain pages describe what each ECU contains, this page describes how the 153 canonical entries exchange signals, services, diagnostics, safety inhibits and software packages across eight vehicle-level flows:

| Flow | Section | Primary hosts | Core requirement IDs |
|---|---|---|---|
| (a) Boot and wake-up / power modes | §3 | `ZCU-*`, `HPC-CENTRAL`, `ECU-NW-CGW`, `ECU-NW-TSYNC`, `ECU-SY-SAFE` | `DOM-SDV-001`, `SYS1-SDV-001`, `SYS2-SDV-001`, `SYS2-SDV-003`, `NFR-SDV-003` |
| (b) ADAS sensor-to-actuator and MRM | §4 | `HPC-ADAS`, `ZCU-FL/FR`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-SY-SAFE` | `SYS1-SDV-002`, `SYS2-SDV-002`, `NFR-SDV-001`, `IF-SDV-004`, `SF-SDV-001` |
| (c) Zone failure and failover | §5 | All `ZCU-*`, `HPC-CENTRAL`, `ECU-NW-SW`, `ECU-SY-SAFE`, `ECU-SY-EDR` | `SYS1-SDV-002`, `SYS2-SDV-001`, `ALG-SDV-002`, `SF-SDV-001`..`003` |
| (d) OTA campaign, A/B switching and rollback | §6 | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-HSM`, all HPC/ZCU | `ALG-SDV-004`, `NFR-SDV-004`, `SEC-SDV-001`, `DOM-SDV-004` |
| (e) Diagnostic routing DoIP/UDS | §7 | `ECU-NW-DIAG`, `ECU-NW-CGW`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ZCU-*`, edge ECUs | `IF-SDV-003`, `SEC-SDV-003`, `NET-TOPO-014` |
| (f) Security incident / SecOC / key rotation | §8 | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC` | `DOM-SDV-004`, `SEC-SDV-001`..`003`, `SEC-NET-101`..`105` |
| (g) Torque and energy arbitration | §9 | `ECU-PT-VCU`, `HPC-CENTRAL`, `HPC-ADAS`, `ECU-CH-ESC`, `ECU-PT-MCU` | `ALG-SDV-003`, `SYS2-SDV-003`, `SF-SDV-002`, `NFR-SDV-001` |
| (h) Thermal management arbitration | §10 | `HPC-CENTRAL`, `ECU-PT-TMS`, `ZCU-*`, `ECU-EN-CTHERM`, `ECU-EN-PWR`, `ECU-PT-BMS` | `SYS2-SDV-003`, `DOM-SDV-003`, `IF-SDV-001`, `ALG-SDV-004` |

Secondary requirement IDs from [level-chain.md](./level-chain.md) used throughout: `DOM-SDV-002` (variant reuse), `DOM-SDV-003` (placement gates G1–G5), `ALG-SDV-001` (placement arbiter), `IF-SDV-001` (ZCU-to-HPC SOME/IP + TSN), `IF-SDV-002` (ZCU-to-rim CAN FD/LIN), `NFR-SDV-001` (ASIL-D FTTI), `NFR-SDV-002` (TSN bounded latency and redundancy), `NFR-SDV-004` (rollback within one power cycle), `SF-SDV-004` (dual-inverted safety storage / lockstep), `HWE-SDV-001`..`HWE-SDV-004`, `SWE1-SDV-001`..`SWE4-SDV-001`. Network path IDs `NET-TOPO-001`..`NET-TOPO-016`, `DOM-NET-001`..`DOM-NET-004`, `SYS1-NET-001`..`SYS1-NET-003` and `SYS2-NET-001`..`SYS2-NET-005` align with [book/03b-networks/README.md](../03b-networks/README.md).

**Notation:** all thresholds, ASIL allocations, FTTI values, latencies, bus loads, currents, power figures and memory budgets in this document are *(illustrative)* or *(assumption)* unless explicitly attributed to a cited standard. Each flow states its trigger conditions, signal names, decision gates, safe-state branch and recovery condition. Mermaid diagrams use quoted ASCII-only labels and the three permitted diagram types.

## 2. Global actor and signal legend

| Actor / symbol | Canonical ID role | Trust / safety domain *(assumption)* |
|---|---|---|
| `HPC-CENTRAL` | Vehicle orchestration, power/energy/thermal, OTA, VHM | Central compute, ASIL-B supervisor |
| `HPC-ADAS` | Fusion, planning, ADS supervision | Central compute, ASIL-D / SIL |
| `HPC-COCKPIT` | IVI, cluster, HUD, warning overlay | Cockpit, ASIL-B overlay |
| `ZCU-FL/FR/RL/RR` | Regional I/O, CAN FD/LIN gateway, eFuse, OTA staging | Zone, ASIL-B/D |
| `SAFE` | `ECU-SY-SAFE` safety supervisor | Safety island, ASIL-D |
| `EDGE` | `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-CH-ESC`, `ECU-PT-MCU`, `ECU-PT-BMS` | Safety island, ASIL-D |
| `CGW` / `SW` / `FW` | `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-NW-FW` | Backbone gateway and TSN |
| `DIAG` / `DCM` / `DEM` | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` | Diagnostic and event plane |
| `OTA` / `UCM` / `BOOT` / `HSM` | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-HSM` | Update and trust plane |
| `SEC` / `PKI` / `SOC` / `EDR` / `VHM` | `ECU-SY-SEC`, `ECU-SY-PKI`, `ECU-SY-SOC`, `ECU-SY-EDR`, `ECU-SY-VHM` | Monitoring and evidence plane |

Common signal conventions: `ZoneHeartbeat` 20 ms period with 3-miss / 60 ms debounce *(illustrative)*; gateway E2E freshness age 100 ms *(illustrative)*; ASIL-D sensor-to-actuator FTTI <= 20 ms *(illustrative, `NFR-SDV-001`)*; gPTP sync <= 1 us *(illustrative, `NFR-SDV-002`)*; rollback <= 120 s including boot *(illustrative, `NFR-SDV-004`)*; parked vehicle current <= 30 mA *(illustrative, `NFR-SDV-003`)*.

### 2.1 Flow trigger, condition, fallback and recovery ledger

Each flow below has exactly two Mermaid diagrams (16 total across flows (a)–(h)), combining `flowchart` / `stateDiagram-v2` decision or mode views with `sequenceDiagram` inter-ECU timing views, and a consistent requirement trace against [level-chain.md](./level-chain.md) and the D7/D8 domain pages.

| Flow | Diagrams | Trigger | Governing gates and decision conditions | Fallback / safe state | Recovery condition |
|---|---|---|---|---|---|
| (a) Boot and wake-up / power modes | §3.1 `stateDiagram-v2`, §3.2 `flowchart TD` | CAN FD selective wake with PNC, TC10 wake, authenticated access, timer or crash signal *(illustrative)* | G2 wake attribution at `ZCU-FL`/`ZCU-RR`; G3 gPTP convergence and `ECU-SY-BOOT`/`ECU-SY-HSM` signed slot check; `SYS1-SDV-001`, `NFR-SDV-003` | False wake ignored; invalid signature falls back to alternate signed or golden image with EDR latch; `PARK` sheds non-essential loads | Four ZCU heartbeats, grandmaster valid, SOME/IP-SD offers and `ECU-SY-SAFE` supervision enabled |
| (b) ADAS sensor-to-actuator and MRM | §4.1 `sequenceDiagram`, §4.2 `flowchart TD` | gPTP-stamped sensor frames, object/plausibility disagreement, fusion timeout or supervisor fault | G3 on `HPC-ADAS`, G4 supervisor on safety island; timebase valid and E2E counters contiguous (`IF-SDV-004`); `SYS2-SDV-002` | Restrict ADS ODD; `ECU-SY-SAFE` asserts MRM via direct ASIL-D channel to `ECU-CH-BBW`/`ECU-CH-EPS`; EDR latch | Driver acknowledgement, sensor agreement and valid timebase restored |
| (c) Zone failure and failover | §5.1 `sequenceDiagram`, §5.2 `stateDiagram-v2` | 3 missed `ZoneHeartbeat` / 60 ms *(illustrative)*, eFuse trip, bus-off, E2E failure | G2 zone isolation by `ECU-SY-SAFE`; peer ZCU comfort-only reassignment with interlock; ASIL-D backbone substitution prohibited (`HWE-SDV-002`); `ALG-SDV-002` | Safe-default substitution, invalid PDU never forwarded, corner comfort off, ring B FRER if ring A lost | eFuse recovery, bounded restart, valid-frame and fault-free cycle resync |
| (d) OTA campaign, A/B switching and rollback | §6.1 `flowchart TD`, §6.2 `sequenceDiagram` | Signed campaign manifest from backend via `ECU-IF-TEL` | G3 campaign orchestration, G4 rollback supervision; HSM signature/anti-rollback, battery SoC floor *(illustrative: 30 percent)*, standstill, parking brake, zone health, inactive slot (`ALG-SDV-004`) | Defer campaign on gate fail; active slot never overwritten; boot confirmation timeout rolls back to known-good slot with Dem/EDR evidence | `ECU-SY-BOOT` confirmation within `<= 120 s` *(illustrative, `NFR-SDV-004`)*; `0x85 01`/`0x28 01` restored |
| (e) Diagnostic routing DoIP/UDS | §7.1 `sequenceDiagram`, §7.2 `flowchart TD` | External DoIP discovery, routing activation (`0x0005`/`0x0006`) or UDS request | G3 routing at `ECU-NW-DIAG`/`ECU-NW-CGW`/`ECU-SY-DCM`; logical-address allowlist, `0x29` Authentication, standstill < 5 km/h *(illustrative)* and voltage gates (`IF-SDV-003`, `SEC-SDV-003`) | NRC `0x33`/`0x34`, reject activation, log receiver-side `U0140-87` only at receiving node | Authorised session and restored programming-session communication (`0x85 01`/`0x28 01`) |
| (f) Security incident / SecOC / key rotation | §8.1 `sequenceDiagram`, §8.2 `flowchart TD` | SecOC MAC/freshness jump, spoofed SOME/IP-SD offer, DoIP activation flood, UDS auth failure | G3 segmentation at `ECU-NW-FW`/`ECU-SY-SEC`, G4 HSM-backed rotation; incident severity/asset class (`SEC-SDV-001`..`003`) | VLAN/PDU quarantine, token-bucket drop, diagnostic write lock only; firewall never asserts actuators (`SEC-NET-106`) | Key/certificate convergence, SecOC freshness restored, backend clearance |
| (g) Torque and energy arbitration | §9.1 `flowchart TD`, §9.2 `sequenceDiagram` | Driver pedal/gear demand, ADS accel/decel request, BMS limit change or safety inhibit | G1 local `ECU-PT-VCU` arbiter, G4 supervisor; priority safety braking > driver > ADS > energy optimisation, E2E/plausibility (`ALG-SDV-003`) | Invalid request substituted by zero torque; `ECU-SY-SAFE` inhibits drive torque and requests deceleration via `ECU-CH-BBW`/`ESC` and HV contactor open | E2E-valid request, plausible limits and cleared safety inhibit |
| (h) Thermal management arbitration | §10.1 `flowchart TD`, §10.2 `sequenceDiagram` | Cell/inverter/cabin/ambient temperature thresholds, OTA thermal headroom query or pump/sensor fault | G3 supervisory `ECU-PT-TMS` on `HPC-CENTRAL`, G1 local pump/valve loops; priority safety thermal > battery > cabin > efficiency (`SYS2-SDV-003`) | HV power derate via `ECU-PT-VCU`/`ECU-PT-BMS`, fail-safe pump duty, OTA deferral, Dem/VHM degradation event | Sensor plausibility restored, loop heartbeat healthy, temperature within calibrated window |

### 2.2 Variant superset and baseline placement rule

The eight flows describe the **153-entry canonical superset** of [ecu-master-catalogue.md](./ecu-master-catalogue.md); per-variant subsets are selected from `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` in [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md) *(assumption)*. `ECU-ZC-REF` is the `ecus/zone-controller` baseline software package on `ZCU-FL` (G2) and is **not** a separate hardware actor in these flows; see [domains/07-zonal-gateways-and-hpc.md](./domains/07-zonal-gateways-and-hpc.md) section 3.2 and [domains/08-safety-cyber-ota-diagnostics.md](./domains/08-safety-cyber-ota-diagnostics.md) section 2.2 for the per-variant superset mappings. Flow (b) MRM and flow (c) ASIL-D local actuation are invariant across all variants under G1/G4.

---

## 3. Flow (a) — Boot, wake-up and power modes

### 3.1 Vehicle power-mode state machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> SLEEP_KEEP_ALIVE: CAN selective wake or TC10 wake
  SLEEP_KEEP_ALIVE --> WAKE_VEHICLE: IG_ON or authenticated access
  WAKE_VEHICLE --> BOOT_VEHICLE: eFuse rails stable and wake source attributed
  BOOT_VEHICLE --> ACTIVE: Four ZCU heartbeats HPC boot and gPTP OK
  ACTIVE --> PARK: IG_OFF with stay-alive retention
  ACTIVE --> DEGRADED_ZONE: Zone heartbeat loss or eFuse trip
  ACTIVE --> DEGRADED_ADAS: HPC-ADAS or timebase fault
  DEGRADED_ZONE --> ACTIVE: Zone restart and state resync
  DEGRADED_ZONE --> SAFE_STOP: Brake steer or HV path unavailable
  DEGRADED_ADAS --> SAFE_STOP: Minimal risk manoeuvre complete
  PARK --> SLEEP_KEEP_ALIVE: Quiescent timer elapsed
  SLEEP_KEEP_ALIVE --> OFF: 12V low or sleep retention expired
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
```

### 3.2 Wake attribution, secure boot and timebase convergence

```mermaid
flowchart TD
  WAKE["Wake source PEPS timer DoIP or crash signal"] --> PN{"Partial networking PNC match and authentication"}
  PN -- "No" --> SLEEP["Ignore false wake and return to sleep"]
  PN -- "Yes" --> ZCU["ZCU-FL or ZCU-RR attributes wake source"]
  ZCU --> EF["Enable regional eFuse groups and CAN FD transceivers"]
  EF --> CGW["ECU-NW-CGW and ECU-NW-SW power TSN plane"]
  CGW --> GM["ECU-NW-TSYNC elects grandmaster and distributes gPTP"]
  GM --> BOOT["ECU-SY-BOOT verifies signed A or B slot via ECU-SY-HSM"]
  BOOT --> SLOT{"Signature and anti-rollback valid"}
  SLOT -- "No" --> GOLD["Boot golden image or alternate slot and latch EDR"]
  SLOT -- "Yes" --> SVC["HPC-CENTRAL and HPC-ADAS start AUTOSAR AP services"]
  SVC --> SD["SOME/IP-SD offers and ZCU service subscriptions"]
  SD --> HB["ECU-SY-SAFE enables heartbeat supervision"]
  HB --> ACT["ACTIVE mode with TSN schedule and energy arbitration"]
```

**Conditions and inter-ECU interaction:** `OFF` has no retained rails; a CAN FD selective-wake frame with matching PNC vector or an OPEN Alliance TC10 Ethernet wake transitions to `SLEEP_KEEP_ALIVE` (`NET-TOPO-016`). `ZCU-FL` or `ZCU-RR` validates the wake attribution before waking `ECU-NW-CGW` and `HPC-CENTRAL`, preventing false-wake battery drain (`NFR-SDV-003`). `ECU-NW-TSYNC` must provide a valid gPTP time base before `HPC-ADAS` accepts sensor frames (`IF-SDV-004`); if GNSS is unavailable, holdover is permitted within a bounded window *(illustrative: 30 s)* before BMCA peer election. `ECU-SY-BOOT` and `ECU-SY-HSM` perform the measured boot chain (`SEC-SDV-001`); failure falls back to the alternate signed slot or golden image and latches evidence in `ECU-SY-EDR`. `ECU-SY-SAFE` is powered before any HPC-dependent actuation path is enabled (`SF-SDV-002`, `HWE-SDV-002`). Power transition into `PARK` sheds `HPC-COCKPIT` and non-essential ZCU loads while retaining wake sources and VHM/SEC supervision.

Requirement trace: `DOM-SDV-001`, `SYS1-SDV-001`, `SYS2-SDV-001`, `SYS2-SDV-003`, `NFR-SDV-003`, `NFR-SDV-004`, `IF-SDV-001`, `SEC-SDV-001`, `SWE2-SDV-001`.

---

## 4. Flow (b) — ADAS sensor-to-actuator and minimal-risk manoeuvre

### 4.1 Sensor-to-actuator and MRM sequence

```mermaid
sequenceDiagram
  participant CAM as Camera radar and LiDAR front ends
  participant TS as ECU-NW-TSYNC
  participant SW as ECU-NW-SW
  participant ADAS as HPC-ADAS fusion and planning
  participant SAFE as ECU-SY-SAFE
  participant VCU as ECU-PT-VCU
  participant ACT as ECU-CH-BBW and ECU-CH-EPS
  participant HMI as HPC-COCKPIT
  TS->>CAM: gPTP Sync and gPTP Follow_Up timebase
  CAM->>SW: Timestamped frames on 10GBASE-T1 TSN class B
  SW->>ADAS: 802.1Qbv scheduled frames with E2E sequence counters
  ADAS->>ADAS: Fusion plausibility and object tracking within 20 ms illustrative
  ADAS->>SAFE: ADS supervision status and health heartbeat
  ADAS->>VCU: Constrained torque and decel request via SOME/IP safety VLAN
  ADAS->>ACT: Direct safety channel request ASIL-D illustrative
  VCU->>ACT: Arbited braking and steering demand with E2E
  ACT->>SAFE: Actuator response and watchdog feedback
  SAFE->>HMI: Driver takeover request and HUD warning overlay
  ADAS--xSAFE: Sensor disagreement or fusion timeout
  SAFE->>ACT: Force minimal risk manoeuvre safe-state gate
  ACT->>ACT: Controlled deceleration and lane centring to standstill
  SAFE->>HMI: MRM active and hazard lamps via independent ZCU path
```

### 4.2 Minimal-risk-manoeuvre decision flow

```mermaid
flowchart TD
  SENS["gPTP-stamped camera radar LiDAR and V2X inputs"] --> SYNC{"Timebase valid and E2E counters valid within 1 us illustrative"}
  SYNC -- "No" --> DEGR["Mark sensor invalid and restrict ADS ODD"]
  SYNC -- "Yes" --> FUSE["Fusion and object plausibility cross-check"]
  FUSE --> DIS{"Sensor disagreement or supervised fault"}
  DIS -- "No" --> PLAN["Behaviour planning and constrained request generation"]
  PLAN --> ARB["Torque and brake arbitration in ECU-PT-VCU"]
  ARB --> EXEC["Local ASIL-D illustrative execution in BBW ESC and EPS"]
  DIS -- "Yes" --> MRM{"Driver response within takeover window illustrative"}
  MRM -- "Yes" --> PLAN
  MRM -- "No" --> SAFE["ECU-SY-SAFE asserts MRM and safe-state gate"]
  DEGR --> MRM
  SAFE --> STOP["Controlled stop with steering held and HV isolation prepared"]
  STOP --> EDR["Latch pre-fault snapshots in ECU-SY-EDR and Dem"]
```

**Conditions:** sensor frames are accepted only when gPTP sync status is valid and E2E counters are contiguous (`IF-SDV-004`); a grandmaster holdover or peer re-election during ADS operation degrades the operational design domain rather than silently continuing fusion. Planning and actuation are separated: `HPC-ADAS` emits constrained requests, while `ECU-CH-BBW`, `ECU-CH-EPS` and `ECU-CH-ESC` execute closed loops locally (`SYS2-SDV-002`, `SF-SDV-002`). The direct ASIL-D safety channel bypasses the TSN fabric so a switch or ZCU fault cannot prevent a minimal-risk manoeuvre (`NFR-SDV-001`). Driver takeover is displayed through the ASIL-B *(illustrative)* HUD warning overlay on `HPC-COCKPIT`; if no response occurs, `ECU-SY-SAFE` latches the safe-state gate and `ECU-SY-EDR` preserves the pre-fault buffer (`SF-SDV-003`).

Requirement trace: `SYS1-SDV-002`, `SYS2-SDV-002`, `NFR-SDV-001`, `NFR-SDV-002`, `IF-SDV-004`, `SF-SDV-001`, `SF-SDV-002`, `SF-SDV-003`, `HWE-SDV-002`.

---

## 5. Flow (c) — Zone failure and failover

### 5.1 Zone failure detection and safe-state sequence

```mermaid
sequenceDiagram
  participant ZFL as ZCU-FL
  participant ZFR as ZCU-FR
  participant SW as ECU-NW-SW
  participant HPC as HPC-CENTRAL
  participant SAFE as ECU-SY-SAFE
  participant EDGE as Safety island brake steer and HV ECU
  participant DEM as ECU-SY-DEM and EDR
  participant VHM as ECU-SY-VHM
  loop Normal 20 ms illustrative
    ZFL->>SAFE: ZoneHeartbeat and eFuse status with counter
    ZFR->>SAFE: ZoneHeartbeat and eFuse status with counter
  end
  ZFL--xSAFE: Heartbeats stop after overcurrent eFuse trip
  SAFE->>SAFE: Debounce three missed frames within 60 ms illustrative
  SAFE->>SW: Isolate front-left zone VLAN and rim traffic
  SAFE->>EDGE: Verify local brake steer and HV contactor paths
  EDGE-->>SAFE: Local paths available and watchdog healthy
  SAFE->>HPC: Degraded zone mode and Dem event request
  HPC->>ZFL: Bounded restart command after eFuse recovery
  SAFE->>DEM: Latch fault evidence and freeze frame
  DEM->>VHM: Degradation index update
  ZFL->>SAFE: Restarted heartbeat and restored valid frames
  SAFE->>HPC: Fault-free cycles confirmed and state resync
```

### 5.2 Zone degradation state machine

```mermaid
stateDiagram-v2
  [*] --> ZONE_NOMINAL
  ZONE_NOMINAL --> E2E_INVALID: CRC counter or freshness failure
  E2E_INVALID --> ZONE_NOMINAL: Valid frames restored
  ZONE_NOMINAL --> ZONE_DEGRADED: Heartbeat debounce or eFuse trip
  ZONE_DEGRADED --> ZONE_NOMINAL: Restart and state resync
  ZONE_DEGRADED --> SAFE_STOP: Brake steer or HV path unavailable
  ZONE_DEGRADED --> BACKBONE_FAILOVER: Ring A loss during recovery
  BACKBONE_FAILOVER --> ZONE_DEGRADED: Ring B FRER stable
  SAFE_STOP --> PARK: Hazard cleared and driver acknowledgement
  PARK --> ZONE_NOMINAL: Diagnostic repair and campaign clear
```

**Conditions:** zone supervision uses `ZoneHeartbeat`, eFuse status and bus-guardian plausibility (`ALG-SDV-002`). On E2E failure the gateway substitutes a configured safe default and never forwards an invalid protected value; receiving ECUs log receiver-side `U0140-87` (FTB 0x87) on supervision timeout. On confirmed zone loss the affected corner's comfort loads are isolated while braking, steering, airbag and HV contactors remain on independent safety-island ECUs (`SF-SDV-001`, `SF-SDV-002`). If ring A fails concurrently, `ECU-NW-SW` fails over critical streams to ring B via IEEE 802.1CB FRER (`NFR-SDV-002`). Cross-zone substitution of an ASIL-D actuator loop through the backbone is explicitly prohibited because the Ethernet path is not independent of the switch fabric (`HWE-SDV-002`).

Requirement trace: `SYS1-SDV-002`, `SYS2-SDV-001`, `ALG-SDV-002`, `NFR-SDV-001`, `NFR-SDV-002`, `SF-SDV-001`..`004`, `SWE3-SDV-001`.

---

## 6. Flow (d) — OTA campaign with A/B slot switching and rollback

### 6.1 Campaign and A/B activation flow

```mermaid
flowchart TD
  MAN["Signed campaign manifest from backend via ECU-IF-TEL"] --> SIG{"ECU-SY-HSM signature and anti-rollback valid"}
  SIG -- "No" --> REJECT["Reject package and report security event to SOC"]
  SIG -- "Yes" --> PRE{"Battery state parking standstill temperature zone health and inactive slot OK"}
  PRE -- "No" --> DEFER["Defer campaign and notify VHM"]
  PRE -- "Yes" --> STAGE["ECU-SY-UCM stages image in inactive B slot"]
  STAGE --> SUSP["ECU-SY-DCM sends 0x10 0x02 0x28 0x00 and 0x85 0x02 to targets"]
  SUSP --> FLASH["Transfer data 0x34 to 0x37 through CGW and ZCU gateway"]
  FLASH --> RESTORE["0x85 0x01 and 0x28 0x01 and integrity check on B slot"]
  RESTORE --> COMMIT["ECU-SY-BOOT writes activation flag and rollback counter"]
  COMMIT --> REBOOT["Controlled reboot into B slot"]
  REBOOT --> CONF{"Boot confirmation heartbeats and safety checks pass within 120 s illustrative"}
  CONF -- "Yes" --> FLIP["Commit B as active and free A for next campaign"]
  CONF -- "No" --> ROLL["Rollback to known-good A slot and latch Dem and EDR"]
  ROLL --> REPORT["VHM and SOC campaign failure report"]
  FLIP --> REPORT
```

### 6.2 OTA and rollback sequence across hosts

```mermaid
sequenceDiagram
  participant BE as OEM backend and PKI
  participant TCU as ECU-IF-TEL
  participant OTA as ECU-SY-OTA
  participant HSM as ECU-SY-HSM
  participant UCM as ECU-SY-UCM
  participant DCM as ECU-SY-DCM
  participant ZCU as ZCU-FL and ZCU-RR
  participant BOOT as ECU-SY-BOOT
  participant SAFE as ECU-SY-SAFE
  BE->>TCU: Signed campaign package over TLS 1.3
  TCU->>OTA: Manifest and package chunks
  OTA->>HSM: Verify signature chain and monotonic counter
  HSM-->>OTA: Verification positive
  OTA->>UCM: Check battery parking standstill and zone health gates
  UCM->>DCM: Request programming session and DTC suspension
  DCM->>ZCU: Route 0x10 0x02 0x28 and 0x85 to edge and zone targets
  UCM->>ZCU: Stage inactive slot image with CRC per block
  UCM->>BOOT: Write activation flag and anti-rollback counter
  BOOT->>SAFE: Confirm controlled reboot into inactive slot
  SAFE--xBOOT: Boot confirmation timeout or heartbeat fault illustrative
  BOOT->>BOOT: Restore known-good slot and latch rollback reason
  BOOT->>OTA: Rollback status
  OTA->>BE: VHM and SOC failure report with StbM timestamp
```

**Conditions:** the active slot is never overwritten; diagnostic communication is preserved through `0x10 0x02`, `0x28` CommunicationControl and `0x85 02` DTC suspension, with mandatory `0x85 01` / `0x28 01` restoration afterwards (`IF-NET-006`). Campaign gates include battery state of charge above the floor *(illustrative: 30 percent)*, standstill, parking brake applied, no active safety fault, and available A/B slot (`ALG-SDV-004`). Boot confirmation requires heartbeats, Dem status and `ECU-SY-SAFE` supervision within one power cycle *(illustrative: <= 120 s including boot, `NFR-SDV-004`)*. Rollback preserves evidence in `ECU-SY-EDR` and reports through `ECU-SY-VHM` so UNECE R156 SUMS traceability is maintained.

Requirement trace: `DOM-SDV-004`, `ALG-SDV-004`, `NFR-SDV-004`, `SEC-SDV-001`, `IF-SDV-003`, `SWE3-SDV-001`, `NET-TOPO-015`.

---

## 7. Flow (e) — Diagnostic routing DoIP/UDS across ZCU and edge ECUs

### 7.1 End-to-end DoIP-to-UDS routing sequence

```mermaid
sequenceDiagram
  participant TST as Workshop tester at OBD
  participant DIAG as ECU-NW-DIAG
  participant CGW as ECU-NW-CGW
  participant DCM as ECU-SY-DCM
  participant ZCU as ZCU-FL
  participant EDGE as Edge ECU door or lamp or seat
  participant DEM as ECU-SY-DEM
  TST->>DIAG: DoIP UDP discovery and Vehicle Announcement
  TST->>DIAG: TCP 13400 Routing Activation Request 0x0005 with TLS optional
  DIAG->>DCM: Check logical-address allowlist and diagnostic zone policy
  DCM-->>DIAG: Activation authorised
  DIAG-->>TST: Routing Activation Response positive
  TST->>DIAG: UDS 0x10 0x03 Extended Diagnostic Session
  DIAG->>CGW: Map logical address to route table entry
  CGW->>ZCU: UDSonCAN over ISO-TP or UDSonLIN via NAD
  ZCU->>EDGE: Wake sleeping target and forward request
  EDGE-->>DCM: Positive response within P2 and P2 star budgets
  TST->>DIAG: UDS 0x2E write or 0x2F actuator control
  DCM->>DCM: Require 0x29 Authentication plus standstill and voltage gates
  DCM-->>TST: NRC 0x33 or 0x34 if gates fail
  TST->>DIAG: UDS 0x19 read DTC and freeze frame
  DIAG->>DEM: Aggregate event data from target via ZCU
  DEM-->>TST: DTC snapshot with StbM timestamp
```

### 7.2 Diagnostic address and transport translation flow

```mermaid
flowchart TD
  TST["External tester DoIP port 13400 or optional TLS 3496"] --> ACT{"Routing activation type and logical address allowed"}
  ACT -- "No" --> DENY["Reject activation and log security event with time sync status"]
  ACT -- "Yes" --> SESS{"Session and 0x29 Authentication satisfied for privileged service"}
  SESS -- "No" --> NRC["Return NRC 0x33 or 0x34 and block write path"]
  SESS -- "Yes" --> MAP["ECU-NW-CGW static CRC-protected route table lookup"]
  MAP --> MED{"Target segment CAN FD or LIN or direct UDSonIP"}
  MED -- "CAN FD" --> IT["ISO-TP segmentation to ZCU then target CAN ID"]
  MED -- "LIN" --> LIN["LIN 0x3C master request and 0x3D slave response with NAD"]
  MED -- "Ethernet" --> IP["Direct UDSonIP to HPC or ZCU DCM"]
  IT --> GATE{"Standstill below 5 km/h illustrative and voltage gates"}
  LIN --> GATE
  IP --> GATE
  GATE -- "No" --> NRC
  GATE -- "Yes" --> EXEC["Execute UDS service and return response within P2 and P2 star"]
  EXEC --> DEM["Report Dem event or freeze frame where applicable"]
```

**Conditions:** DoIP routing activation (`0x0005` default, `0x0006` central security) is enforced at `ECU-NW-DIAG`; DoIP base transport has no built-in authentication, so TLS and `0x29` Authentication are explicit engineering choices (`SEC-SDV-003`, `IF-NET-005`). Gateway routing overhead is bounded at <= 10 ms per direction *(illustrative)* while preserving ISO 14229-2 P2/P2* timing. Receiver-side network-loss DTC `U0140-87` (FTB 0x87) is logged by the receiving ECU, not by the absent sender; diagnostic responses must never create a false self-fault at the gateway. Programming-session DTC suspension and restoration follow flow (d) (`IF-NET-006`).

Requirement trace: `IF-SDV-003`, `SEC-SDV-003`, `DOM-NET-004`, `SYS2-NET-001`, `NET-TOPO-008`, `NET-TOPO-009`, `NET-TOPO-014`.

---

## 8. Flow (f) — Security incident, SecOC and key rotation

### 8.1 Intrusion detection and key rotation sequence

```mermaid
sequenceDiagram
  participant EXT as External or consumer interface
  participant FW as ECU-NW-FW
  participant SW as ECU-NW-SW
  participant SEC as ECU-SY-SEC IDS
  participant HSM as ECU-SY-HSM
  participant PKI as ECU-SY-PKI
  participant SOC as ECU-SY-SOC
  participant SAFE as ECU-SY-SAFE
  EXT->>FW: Spoofed SOME/IP-SD offer and CAN FD SecOC replay
  FW->>SW: VLAN deny and 802.1Qci per-stream rate limit
  FW->>SEC: Reject counter and packet mirror
  SEC->>SEC: Correlate SecOC freshness jump and DoIP activation flood
  SEC->>SOC: Security incident with StbM sync status
  SOC->>PKI: Request revocation and key rotation campaign
  PKI->>HSM: Provision new asymmetric and SecOC keyset with counter increment
  HSM->>FW: Install MACsec and SecOC freshness keyset
  HSM->>EXT: Reject packets signed with revoked key
  SEC->>SAFE: Request diagnostic write lock only
  SAFE-->>SEC: Safety inhibit and safe-state gate remain independent
  SOC->>SOC: Mutual TLS 1.3 SIEM evidence upload
```

### 8.2 Security incident triage and containment flow

```mermaid
flowchart TD
  OBS["IDS sensor firewall reject SecOC MAC fail or UDS auth failure"] --> CLASS{"Incident severity and asset class"}
  CLASS -- "Low anomaly" --> RATE["Rate limit and continue telemetry"]
  CLASS -- "High or safety-relevant" --> CONTAIN["Deny-by-default quarantine of source VLAN and PDU group"]
  CONTAIN --> FF["Freedom-from-interference gate: no direct actuator assertion"]
  FF --> LOCK["Diagnostic write lock and certificate revocation request"]
  LOCK --> ROT["ECU-SY-PKI and ECU-SY-HSM rotate keys with monotonic counter"]
  ROT --> EVID["Timestamp evidence with StbM sync status and latch EDR"]
  EVID --> UP["ECU-SY-SOC uploads signed incident report over mutual TLS"]
  UP --> VERIFY["Confirm SecOC freshness and MACsec keyset convergence"]
  VERIFY --> RESUME["Restore authorised traffic after backend clearance"]
```

**Conditions:** SecOC protects designated CAN FD PDU groups with MAC and freshness counters against spoofing and replay, complementing AUTOSAR E2E CRC/counter/DataID for random faults; MACsec/IPsec protects Ethernet backbone links and TLS 1.3 protects backend sessions (`SEC-SDV-002`). `ECU-SY-HSM` stores private keys and monotonic anti-rollback counters and rejects packages or keys with regressed counters (`SEC-SDV-001`). Timestamped security events carry synchronisation status — synchronised, holdover or free-running — so UNECE R155 post-production monitoring remains ordered (`SEC-NET-105`). Critically, firewall drops and authentication failures can only lock diagnostics or isolate zones; they never assert an actuator output, preserving ISO 26262 safety inhibits (`SEC-NET-106`, `SF-SDV-002`).

Requirement trace: `DOM-SDV-004`, `SEC-SDV-001`, `SEC-SDV-002`, `SEC-SDV-003`, `SEC-NET-101`..`105`, `SWE4-SDV-001`.

---

## 9. Flow (g) — Torque and energy arbitration

### 9.1 Arbitration priority and plausibility flow

```mermaid
flowchart TD
  DRV["Driver pedal and gear demand via ZCU and ECU-PT-VCU"] --> ARB["ECU-PT-VCU torque and energy arbiter"]
  ADS["HPC-ADAS constrained accel and decel request"] --> PL{"E2E CRC counter and timebase valid"}
  PL -- "No" --> ZERO["Reject ADS request and substitute zero torque"]
  PL -- "Yes" --> ARB
  CENT["HPC-CENTRAL energy optimisation and drive-mode request"] --> ARB
  SAF["ECU-SY-SAFE safety inhibit and HV contactor status"] --> PRI{"Safety braking and HV inhibit active"}
  PRI -- "Yes" --> SAFE["Safe state: regen and drive torque inhibited deceleration via BBW ESC"]
  PRI -- "No" --> ORDER{"Priority: safety braking greater than driver demand greater than ADS demand greater than energy optimisation"}
  ORDER --> LIMIT["Apply traction battery and thermal power limits from BMS and HPC-CENTRAL"]
  LIMIT --> SPLIT["Distribute torque to ECU-PT-MCU ECU-PT-EAXLE or ISG"]
  SPLIT --> EST["ECU-CH-ESC and ECU-CH-BBW blend friction and regenerative braking"]
  EST --> FB["Wheel speed and actual torque feedback to VCU ESC and HPC-ADAS"]
  FB --> ARB
```

### 9.2 Torque request and safe-state sequence

```mermaid
sequenceDiagram
  participant PED as Pedal and driver input via ZCU
  participant ADAS as HPC-ADAS
  participant CENT as HPC-CENTRAL
  participant VCU as ECU-PT-VCU
  participant SAFE as ECU-SY-SAFE
  participant BMS as ECU-PT-BMS
  participant MCU as ECU-PT-MCU and eAxle
  participant ESC as ECU-CH-ESC and BBW
  PED->>VCU: Driver torque demand with local E2E
  ADAS->>VCU: Constrained ADS accel and decel request over safety VLAN
  CENT->>VCU: Energy and thermal power envelope
  BMS->>VCU: Charge discharge current and temperature limits
  VCU->>VCU: Priority and plausibility arbitration per ALG-SDV-003
  VCU->>MCU: Arbited torque command with E2E and timeout supervision
  VCU->>ESC: Friction braking blend request
  ESC-->>VCU: Actual deceleration and wheel slip feedback
  SAFE->>VCU: Independent safety inhibit status and watchdog
  SAFE--xVCU: Safety fault or implausible torque persistence
  SAFE->>ESC: Assert safe-state deceleration and inhibit drive torque
  SAFE->>BMS: HV contactor safe-state request
```

**Conditions:** priority order is safety braking > driver demand > ADS demand > energy optimisation (`ALG-SDV-003`). Every external request is checked for E2E integrity, freshness and plausibility against vehicle speed, wheel slip and battery limits; invalid requests are substituted by zero torque rather than held at the last value. `ECU-PT-VCU` arbitrates but does not replace the local deterministic motor and brake loops (`DOM-SDV-003` gate G1, `SF-SDV-002`). Regenerative braking is coordinated with `ECU-CH-ESC` so friction blending preserves stability; HV contactor and insulation interlocks remain on `ECU-PT-BMS` and `ECU-PT-HV-JB` (`HWE-SDV-004`).

Requirement trace: `DOM-SDV-003`, `SYS2-SDV-003`, `ALG-SDV-003`, `NFR-SDV-001`, `IF-SDV-001`, `IF-SDV-002`, `SF-SDV-001`, `SF-SDV-002`, `HWE-SDV-004`.

---

## 10. Flow (h) — Thermal management arbitration

### 10.1 Thermal demand and coolant-loop arbitration flow

```mermaid
flowchart TD
  SENS["Battery cell temperatures inverter junction cabin and ambient sensors"] --> ZCU["ZCU regional CAN FD and LIN acquisition"]
  ZCU --> TMS["ECU-PT-TMS supervisory thermal strategy on HPC-CENTRAL"]
  CENT["HPC-CENTRAL energy and drive-mode forecast"] --> TMS
  OTA["ECU-SY-OTA campaign power gate"] --> TMS
  TMS --> PRI{"Priority: safety thermal limits greater than battery protection greater than cabin comfort greater than efficiency"}
  PRI -- "Battery or inverter over-temperature" --> DERATE["Request power derating from ECU-PT-VCU and ECU-PT-BMS"]
  PRI -- "Cabin demand" --> CAB["Allocate coolant and heat-pump flow to HVAC loops"]
  DERATE --> ACT["Command pumps valves fans and chiller via ZCU rim buses"]
  CAB --> ACT
  ACT --> LOC["Local closed-loop control in ECU-EN-CTHERM ECU-EN-PWR and ECU-EN-BTHERM"]
  LOC --> FB["Temperature and flow feedback to TMS and VHM"]
  FB --> DEM["Over-temperature Dem event and VHM degradation index if sustained"]
  FB --> CHECK{"Local loop heartbeat and sensor plausibility OK"}
  CHECK -- "No" --> SAFE["Thermal safe state: limit HV power and hold cooling pump on fail-safe duty"]
  CHECK -- "Yes" --> TMS
```

### 10.2 Thermal arbitration and OTA interlock sequence

```mermaid
sequenceDiagram
  participant CELL as ECU-PT-CMU and ECU-PT-BMS
  participant ZCU as ZCU-FR and ZCU-RR
  participant TMS as ECU-PT-TMS on HPC-CENTRAL
  participant VCU as ECU-PT-VCU
  participant OTA as ECU-SY-OTA and UCM
  participant THERM as ECU-EN-CTHERM and ECU-EN-PWR
  participant VHM as ECU-SY-VHM
  CELL->>ZCU: Cell module temperatures and coolant inlet outlet sensors
  ZCU->>TMS: SOME/IP thermal telemetry with E2E
  TMS->>TMS: Compare against battery inverter and cabin limits illustrative
  TMS->>VCU: Power derating envelope request
  TMS->>THERM: Pump duty valve position and chiller demand via ZCU CAN FD or LIN
  THERM-->>TMS: Flow and temperature feedback with local closed-loop supervision
  OTA->>TMS: Query thermal headroom before programming session
  TMS-->>OTA: Campaign power gate and temperature window status
  THERM--xTMS: Pump stall or sensor implausibility
  TMS->>VCU: Immediate HV power derate and safe thermal request
  TMS->>VHM: Degradation event and workshop diagnostic entry
```

**Conditions:** supervisory thermal strategy runs on `HPC-CENTRAL` (`ECU-PT-TMS`) while fast local pump, valve and compressor loops remain edge-local (`DOM-SDV-003`, `SYS2-SDV-003`). Priority is safety thermal limits > battery protection > cabin comfort > efficiency *(assumption)*. A local loop heartbeat loss or sensor implausibility triggers a fail-safe cooling duty and HV power derate via `ECU-PT-VCU`, preserving safe state without depending on the TSN backbone. OTA campaigns query thermal headroom before `DOWNLOAD`/`INSTALL` and defer if the temperature window is exceeded (`ALG-SDV-004`), while `ECU-SY-VHM` records sustained over-temperature trends for maintenance.

Requirement trace: `DOM-SDV-003`, `SYS2-SDV-003`, `ALG-SDV-003`, `ALG-SDV-004`, `IF-SDV-001`, `IF-SDV-002`, `HWE-SDV-004`, `NET-TOPO-015`.

---

## 11. Cross-flow timing, power and resource budgets

All figures below are engineering targets, not measured production results, and are *(illustrative)* or *(assumption)*.

| Budget item | Target | Basis and caveat |
|---|---|---|
| ASIL-D sensor-to-actuator FTTI | <= 20 ms *(illustrative)* | `NFR-SDV-001`; must hold independent of Ethernet backbone health |
| CAN FD to CAN FD gateway forwarding | <= 20 ms *(illustrative)* | Aligned with `book/03b-networks/level-chain.md` `NFR-NET-001` |
| CAN FD to SOME/IP forwarding and body command end-to-end | <= 100 ms / <= 30 ms *(illustrative)* | `NFR-NET-001` and topology-catalogue budget table |
| TSN gPTP synchronisation accuracy | <= 1 us *(illustrative)* | `NFR-SDV-002`, IEEE 802.1AS-2025 / 802.1DG-2025 profile tuning |
| Wake propagation CAN FD selective wake to central gateway | <= 250 ms *(illustrative)* | `NET-TOPO-016`, OPEN Alliance TC10 objective magnitude |
| Zone heartbeat period and debounce | 20 ms / 3 misses or 60 ms *(illustrative)* | `ALG-SDV-002` |
| OTA A/B rollback within one power cycle | <= 120 s including boot *(illustrative)* | `NFR-SDV-004` |
| Diagnostic routing overhead per direction | <= 10 ms *(illustrative)* | Preserves ISO 14229-2 P2/P2* |
| Central backbone steady-state utilisation | <= 50 percent of 1 Gbit/s *(assumption)* | `NET-TOPO-012` |
| Parked vehicle quiescent current | <= 30 mA total, <= 5 mA per ZCU *(illustrative)* | `NFR-SDV-003` |
| Zone controller static RAM / ROM | <= 256 KiB / <= 1 MiB *(illustrative)* | `NFR-NET-002` |

## 12. Cross-flow failure mode and safe-state matrix

| Triggering fault | Affected flows | Detection | Safe state | Recovery |
|---|---|---|---|---|
| ZCU heartbeat loss or eFuse trip | (a), (c), (e), (g), (h) | `ECU-SY-SAFE` debounce, eFuse and bus guardian | Corner loads off; braking, steering and HV on local safety island | Bounded restart and fault-free cycle resync |
| `HPC-CENTRAL` loss | (a), (d), (g), (h) | Heartbeat loss at `ECU-SY-SAFE` and ZCUs | Last authoritative mode held; controlled deceleration if required | Reboot or redundant compute with UCM confirmation |
| `HPC-ADAS` or gPTP timebase fault | (b), (g) | Safety-island cross-check, DDS liveness, sync-status flag | Minimal risk manoeuvre and safe stop | Driver acknowledgement and sensor/timebase recovery |
| TSN ring A or switch plane failure | (a), (b), (c) | Link down, 802.1CB elimination gap, Announce timeout | Ring B FRER active; ASIL-D local loops unaffected | Replace plane and resync gPTP |
| OTA signature or boot confirmation failure | (a), (d), (f) | `ECU-SY-HSM` verify fail, `ECU-SY-BOOT` timeout | Known-good A/B slot active; EDR/Dem evidence latched | Backend re-sign or workshop recovery |
| DoIP spoof, SecOC replay or key compromise | (e), (f) | Firewall/IDS counter, freshness jump, HSM counter anomaly | Fail-closed external writes; safety inhibit unaffected | Key rotation and certificate re-provisioning |
| Thermal loop stall or battery over-temperature | (g), (h), (d) | Local loop supervision, BMS temperature limits | HV power derate, fail-safe cooling duty, OTA deferral | Loop repair and Dem healing |

## 13. Open calibration items

- Validate end-to-end ASIL-D FTTI and heartbeat/debounce windows on selected safety-island silicon and OEM HARA (`NFR-SDV-001`, `ALG-SDV-002`).
- Calibrate TSN 802.1Qbv gate schedules, FRER path selection and gPTP grandmaster holdover timing against measured variant traffic matrices (`NFR-SDV-002`).
- Fix OTA battery, temperature, standstill, parking and boot-confirmation thresholds per UNECE R156 SUMS process and variant `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001`.
- Agree DoIP routing activation types, TLS enablement, `0x29` Authentication policy, diagnostic logical-address map and DTC/EDR trigger thresholds with the OEM CSMS and diagnostics authorities.
- Confirm torque priority ties, regeneration blending limits and thermal derating curves with powertrain and chassis calibration teams.
- Verify wake-source attribution and 72 h quiescent-current behaviour across all ZCU and HPC PHY selections (`NFR-SDV-003`).

## Reality Cross-Check

- These eight flows are **derived engineering interaction models** for a canonical 153-entry superset, not a claim about any single production vehicle; per-variant subsets are defined in [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md) and [ecu-master-catalogue.md](./ecu-master-catalogue.md).
- DoIP base transport does not authenticate by itself (ISO 13400-2:2025 optional TLS/firewall); MACsec, SecOC, TLS and `0x29` Authentication are therefore explicit architectural selections marked *(assumption)* where thresholds are involved.
- No ASIL, FTTI, latency, power, current, bus-load or memory value is a certified OEM figure; all must be closed by HARA, TARA, timing analysis, HIL fault injection and thermal validation.
- The invariant that ASIL-D actuation never depends solely on the Ethernet backbone, ZCU or HPC is consistent with `SF-SDV-001`, `SF-SDV-002`, `HWE-SDV-002` and placement gates G1–G5 in [sdv-architecture-overview.md](./sdv-architecture-overview.md).

## References

1. ISO 26262:2018 (Road vehicles — Functional safety), Parts 3–6 — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
2. ISO 21448:2022 (SOTIF) — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
3. ISO/SAE 21434:2021 (Road vehicles — Cybersecurity engineering) — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
4. UNECE R155 — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
5. UNECE R156 — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
6. ISO 24089:2023 — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
7. ISO 14229-1:2026 / 14229-2:2021 / 14229-3:2022 (UDS), ISO 13400-2:2025 (DoIP), ISO 15765-2:2024 (ISO-TP), ISO 11898-1:2024 (CAN FD), ISO 17987 (LIN) — <https://www.iso.org/standard/76744.html>, <https://www.iso.org/standard/74846.html> — accessed 2026-12-26.
8. IEEE 802.1AS-2025, IEEE 802.1Q-2022, IEEE 802.1CB, IEEE 802.1DG-2025, IEEE 802.3bw/bp/ch — <https://standards.ieee.org/ieee/802.1AS/>, <https://standards.ieee.org/ieee/802.1DG/> — accessed 2026-12-26.
9. AUTOSAR Classic Platform and Adaptive Platform R25-11, SOME/IP, SOME/IP-SD, DCM, Dem, SecOC, UCM, StbM — <https://www.autosar.org/standards/> — accessed 2026-12-26.
10. Public silicon documentation: Infineon AURIX TC3x/TC4x, NXP S32G3/S32Z/S32K3, Renesas R-Car, NVIDIA DRIVE Orin/Thor — <https://www.infineon.com/>, <https://www.nxp.com/> — accessed 2026-12-26.
11. Repository baseline: [level-chain.md](./level-chain.md), [book/03b-networks/README.md](../03b-networks/README.md), [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — repository documents, 2026-12-26.

