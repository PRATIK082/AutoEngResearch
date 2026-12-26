# Module and Code-Level Design: 105 — Zonal Power-Mode, LV/eFuse and Failover Engineering

**Feature Branch**: `research/complete-ecu-vcycle-and-architecture`  
**Feature ID**: `105-zonal-power-failover`  
**Created**: 2026-12-26  
**Status**: Approved  
**V-Model Levels**: SWE.2 (SWC architecture) · SWE.3 (module design) · SWE.4 (code-level design)  
**Upstream**: [specification.md](specification.md) · [plan.md](plan.md) · [tasks.md](tasks.md) · [traceability-matrix.md](traceability-matrix.md) · [level-chain.md](level-chain.md)  
**Canonical baseline**: [ecu-master-catalogue.md](../../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (153 entries) · [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md)

---

## 1. Design Scope and Invariants

This document realises `ARCH-ZPF-001..010` and `MOD-ZPF-001..010` for the 12 primary canonical entries `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-BD-BCM`, `ECU-EN-EFUSE`, `ECU-SY-SAFE`, `ECU-NW-TSYNC`, `ECU-NW-FW` and their D6/D7/D8 partners.

**Invariant 1 — Independent feeds and returns before decomposition credit.** No `ASIL-B(D)` decomposed requirement is credited unless the dependent safety path has an independent 12 V feed, dual chassis ground strap, independent clock/reset and an eFuse channel outside the zonal comfort bank. `SWC-ZPF-SUP` and `MOD-ZPF-009` enforce the measurement/plausibility side; physical separation is a hardware DFA obligation (`ARCH-ZPF-001`, ISO 26262-9:2018 Cl. 5.4.9 / Table 1 and Cl. 7 DFA).

**Invariant 2 — Local eFuse protection and interlocked transfer.** I2t discrimination and stuck-on FET detection remain local to `ECU-EN-EFUSE` inside each ZCU so a stalled CAN FD or HPC partition cannot leave a shorted branch energised. Peer comfort reassignment may be asserted only after an eFuse rail-transfer confirmation from the target-zone power authority; failed interlock leaves corner comfort off.

**Invariant 3 — Alive-age and supervisor cross-monitor.** Heartbeat acceptance requires E2E CRC/counter/DataID **plus** alive-counter age **plus** an independent local power/clock supervisor check. `ECU-SY-SAFE` is cross-monitored by zone safety islands and actuator ECUs on independent windowed watchdogs; supervisor silence triggers local fail-safe outputs without waiting for a supervisor verdict.

**Invariant 4 — Distinct power/clock domains for dual-domain gPTP.** `ECU-NW-TSYNC` primary and `HPC-ADAS` standby time transmitters shall not share a 12 V eFuse channel, oscillator or reset supervisor; `HPC-COCKPIT` is a time client and Qbv/Qci traffic adversary, never a time authority. Interworking and phase/frequency discontinuity indication follow IEEE 802.1AS-2025 / 802.1ASdm-2024; fusion rejects invalid StbM sync status per ISO 21448:2022.

**Invariant 5 — Authenticated freshness resync only.** After LV recovery, ZCU restart or bus-off, E2E and SecOC freshness values are resynchronised only through an HSM-backed monotonic handshake with bounded offline tolerance *(assumption: <= 3 freshness steps)*; expired or wrapped counters reject to last safe state.

---

## 2. SWE.2 SWC Partitioning (7 Concrete Components)

| SWC | Host Canonical ID(s) | Trigger / Runnable | Inputs | Outputs | ASIL / CAL | Implements |
|---|---|---|---|---|---|---|
| `SWC-ZPF-MODE` | `ECU-EN-PWR` on `HPC-CENTRAL`; `ZCU-FL/FR/RL/RR`; `ECU-BD-BCM` bridge | `PowerMode_Run` 20 ms cyclic *(illustrative)*; `WakeAttribute_Run` on wake event | Wake source, `ECU-EN-IBS` voltage/SoC, four ZCU heartbeats, rail-stable flags, gPTP validity, `ECU-SY-SAFE` enable | `PowerMode`, `shed_level`, wake verdict, brown-out reset request, EDR wake event | ASIL-B(D) decomposed *(assumption)* | `ARCH-ZPF-005`, `MOD-ZPF-001`, `MOD-ZPF-004` |
| `SWC-ZPF-EFUSE` | `ECU-EN-EFUSE` on `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | `EfuseChannel_Run` local hard real-time; `CoordTransfer_Run` on peer request | `shed_level`, local SPI `i_out`/`v_out`/temp/fault, I2t curve CRC, peer rail-transfer token | Switch drive, inrush limit, trip latch, hard-wired safe Enable, Dem trip freeze frame | ASIL-B *(illustrative)* | `ARCH-ZPF-003`, `ARCH-ZPF-006`, `MOD-ZPF-002`, `MOD-ZPF-005` |
| `SWC-ZPF-SUP` | `ECU-SY-SAFE`; zone safety islands; `ECU-CH-ESC`/`ECU-PT-VCU` cross-monitor | `Supervise_Run` independent clock; `HoldupHealth_Run` | Dual-feed/return sense, safety-rail voltage, supervisor heartbeat, independent windowed watchdog | Fail-safe request, drive inhibit, hold-up health DID, Dem/EDR supervisor-loss latch | ASIL-D *(illustrative)* | `ARCH-ZPF-001`, `ARCH-ZPF-002`, `MOD-ZPF-006`, `MOD-ZPF-009` |
| `SWC-ZPF-FAILOVER` | `ZCU-FL/FR/RL/RR`; `ECU-SY-SAFE`; `ECU-NW-CGW` | `ZoneHealth_Run` 20 ms; `PeerTransfer_Run` on zone-loss verdict | E2E/SecOC heartbeat, alive age, bus-off status, eFuse rail state, local power/clock check | `DEGRADED_ZONE` vote, interlocked peer transfer command, safe-stop request, frozen-frame evidence | ASIL-D / ASIL-B(D) *(assumption)* | `ARCH-ZPF-007`, `MOD-ZPF-002`, `MOD-ZPF-006` |
| `SWC-ZPF-TSYNC` | `ECU-NW-TSYNC` primary; `HPC-ADAS` standby; `HPC-COCKPIT` client; `ECU-NW-SW` | `GptpDomain_Run` on Sync/Announce; `SkewGate_Run` on timebase update | GNSS 1PPS, primary/standby Announce, drift TLV, interworking state, OCXO holdover | Time-transmitter selection, StbM sync status, skew-reject flag, QSEv on time discontinuity | ASIL-D fusion timebase *(illustrative)* | `ARCH-ZPF-004`, `ARCH-ZPF-008`, `MOD-ZPF-003`, `MOD-ZPF-007` |
| `SWC-ZPF-FRESH` | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-NW-TSYNC`, `ZCU-FL/FR` | `FreshnessResync_Run` on LV recovery / bus-off / key rotation | Monotonic HSM freshness counter, E2E alive counter, SecOC MAC/FV, rotation epoch | Authenticated resync PDU, accept/reject verdict, replay QSEv, safe-state request | ASIL-D + CAL4 *(assumption)* | `ARCH-ZPF-009`, `MOD-ZPF-003`, `MOD-ZPF-008` |
| `SWC-ZPF-DIAG` | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-OTA` | `DidRead_Run` on `0x22`/SOVD; `DtcLatch_Run` on fault event; `ManifestCheck_Run` at boot | Rail/ground/supervisor/sync telemetry, DTC status, signed variant manifest, `0x29`/`0x27` verdict | DID/SOVD payload, DTC/freeze frame/EDR record, conservative calibration fallback, QSEv | ASIL-B *(illustrative)* + SEC | `ARCH-ZPF-010`, `MOD-ZPF-003`, `MOD-ZPF-010` |

---

## 3. Diagram 1 — Block Architecture and Plane Separation (`flowchart TB`)

Traces `SYS-ZPF-001`..`SYS-ZPF-010`, `ARCH-ZPF-001`..`ARCH-ZPF-010` and the DFA boundary.

```mermaid
flowchart TB
  subgraph LV["D6 LV Energy and Independent Supplies"]
    IBS["ECU-EN-IBS voltage and SoC"]
    DCDC["ECU-EN-DCDC 12V source"]
    RES["Independent safety supply and 10s hold-up reserve"]
    DUAL["Dual 12V feeds and dual chassis ground straps"]
  end
  subgraph MODE["Vehicle Power-Mode Plane"]
    PWR["ECU-EN-PWR and SWC-ZPF-MODE"]
    CGW["ECU-NW-CGW SOME/IP and S2S"]
    BCM["ECU-BD-BCM body I/O bridge"]
  end
  subgraph ZONES["Four Zonal Power and Failover Instances"]
    ZFL["ZCU-FL ECU-EN-EFUSE"]
    ZFR["ZCU-FR ECU-EN-EFUSE"]
    ZRL["ZCU-RL ECU-EN-EFUSE"]
    ZRR["ZCU-RR ECU-EN-EFUSE"]
  end
  subgraph SAFETY["Independent ISO 26262 Safety Plane"]
    SAFE["ECU-SY-SAFE SWC-ZPF-SUP"]
    FO["SWC-ZPF-FAILOVER and zone safety islands"]
    ACT["ECU-CH-BBW-RED ECU-CH-EPS ECU-PT-HV-JB"]
  end
  subgraph TIME["Dual-Domain Timebase and Freshness Plane"]
    TSYNC["ECU-NW-TSYNC primary GM"]
    ADAS["HPC-ADAS standby GM and fusion"]
    COCK["HPC-COCKPIT time client and Qbv adversary"]
    SW["ECU-NW-SW interworking and Qbv Qci"]
    HSM["ECU-SY-HSM and ECU-SY-SEC"]
    FW["ECU-NW-FW firewall and IDS"]
  end
  IBS -->|"E2E voltage and SoC"| PWR
  DCDC -->|"Main 12V rail"| ZFL
  DCDC -->|"Main 12V rail"| ZFR
  DCDC -->|"Main 12V rail"| ZRL
  DCDC -->|"Main 12V rail"| ZRR
  RES -->|"Independent safety island feed"| SAFE
  DUAL -->|"Independent feeds and returns"| ACT
  PWR -->|"shed_level and PowerMode"| CGW
  CGW -->|"CAN FD and SOME/IP S2S"| ZFL
  CGW -->|"CAN FD and SOME/IP S2S"| ZFR
  CGW -->|"CAN FD and SOME/IP S2S"| ZRL
  CGW -->|"CAN FD and SOME/IP S2S"| ZRR
  BCM -->|"Legacy body I/O"| ZFL
  BCM -->|"Legacy body I/O"| ZRL
  SAFE -->|"Heartbeat debounce and safe-state gate"| FO
  FO -->|"Alive-age and interlocked transfer"| ZFL
  FO -->|"Alive-age and interlocked transfer"| ZFR
  FO -->|"Alive-age and interlocked transfer"| ZRL
  FO -->|"Alive-age and interlocked transfer"| ZRR
  ACT -->|"Actuator-side watchdog cross-monitor"| SAFE
  TSYNC -->|"Primary gPTP domain A"| SW
  ADAS -->|"Standby gPTP domain B"| SW
  COCK -->|"Time client and Qbv burst"| SW
  SW -->|"Sync status and skew flag"| ADAS
  SW -->|"Sync status"| ZFL
  HSM -->|"Monotonic freshness and resync"| FW
  FW -->|"Rate-limited authenticated PDU"| FO
  PWR -->|"Read-only time validity vote"| SAFE
  SAFE -->|"Hard-wired inhibit only"| ACT
  FW -.->|"No actuator write path"| ACT
```

---

## 4. Interface Contract (SWE.2 / SWE.3)

| Interface | Provider -> Consumer | Protocol / Payload | Protection | Implements |
|---|---|---|---|---|
| `IF-ZPF-PWRMODE` | `SWC-ZPF-MODE` -> `SWC-ZPF-EFUSE` and `ECU-BD-BCM` | `PowerMode`, `shed_level`, wake attribution, brown-out reset confirm; 20 ms cycle *(illustrative)* | AUTOSAR E2E CRC/counter/DataID + SecOC MAC/FV on CAN FD; ISO 11898-1:2024 framing | `REQ-ZPF-IF-001`, `REQ-ZPF-SEC-001` |
| `IF-ZPF-EFUSESTAT` | `SWC-ZPF-EFUSE` -> `SWC-ZPF-MODE` / `SWC-ZPF-FAILOVER` | Per-channel `i_out`, `v_out`, temp, trip energy, stuck-on flag, rail-transfer token | Local SPI to switch array; E2E/SecOC on CAN FD telemetry | `REQ-ZPF-FUN-004`, `REQ-ZPF-FUN-006` |
| `IF-ZPF-HB` | `ZCU-FL/FR/RL/RR` -> `ECU-SY-SAFE` / `SWC-ZPF-FAILOVER` | E2E heartbeat with alive counter, alive age, local power/clock status | E2E Profile 4/5 + independent alive-age and supervisor check *(illustrative: <= 60 ms debounce)* | `REQ-ZPF-FUN-005`, `REQ-ZPF-IF-002` |
| `IF-ZPF-CROSSWDT` | Zone safety islands / `ECU-CH-ESC` / `ECU-PT-VCU` -> `ECU-SY-SAFE` | Independent windowed watchdog supervision and fail-safe assertion | Independent clock, supply and ground return; no shared supervisor reset | `REQ-ZPF-SAFE-006`, `REQ-ZPF-PERF-004` |
| `IF-ZPF-TSYNC` | `ECU-NW-TSYNC` + `HPC-ADAS` -> `HPC-ADAS`, `ECU-NW-SW`, ZCUs, `ECU-NW-BGW` | gPTP Sync/Follow_Up/Announce, drift TLV, interworking state, StbM sync status | IEEE 802.1AS-2025 / 802.1ASdm-2024; skew rejection; QSEv on discontinuity | `REQ-ZPF-FUN-007`, `REQ-ZPF-IF-003` |
| `IF-ZPF-RESYNC` | `ECU-SY-HSM` / `ECU-SY-SEC` -> `SWC-ZPF-FRESH` -> actuators | Monotonic freshness value, E2E alive counter, SecOC MAC/FV, rotation epoch | HSM non-exportable key; dual independent counters; bounded offline tolerance *(assumption)* | `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004` |
| `IF-ZPF-DIAG` | `SWC-ZPF-DIAG` -> `ECU-SY-DCM` / SOVD / `ECU-SY-EDR` | Power mode, eFuse trip energy, ground drop, hold-up, supervisor and sync status DIDs; DTC/freeze frame | UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, ISO 13400-2:2025 DoIP, SOVD auth | `REQ-ZPF-DIAG-001`..`004` |

---

## 5. Diagram 2 — Power-Mode and LV Recovery Sequence (`sequenceDiagram`)

Traces `UC-ZPF-001`..`UC-ZPF-004`, `HAZ-ZPF-002`, `HAZ-ZPF-003`, `ATP-ZPF-FUN-001`..`ATP-ZPF-FUN-004`.

```mermaid
sequenceDiagram
  autonumber
  participant IBS as "ECU-EN-IBS"
  participant ZFL as "ZCU-FL and ZCU-RR wake"
  participant EF as "ECU-EN-EFUSE"
  participant PWR as "ECU-EN-PWR on HPC-CENTRAL"
  participant Z4 as "Four ZCU safety islands"
  participant SAFE as "ECU-SY-SAFE"
  participant TSYNC as "ECU-NW-TSYNC"
  participant EDR as "ECU-SY-DEM and ECU-SY-EDR"
  IBS->>ZFL: "12V voltage and wake attribution challenge"
  alt "Unattributed wake"
    ZFL->>EF: "Deny rail enable"
    ZFL->>EDR: "Latch unattributed wake event"
    EF-->>PWR: "All rails remain de-energised"
  else "Authenticated PEPS timer or crash wake"
    ZFL->>EF: "Attributed wake and rail enable request"
    EF->>EF: "Inrush limit and I2t discrimination per channel"
    EF-->>PWR: "Rail-stable confirmation"
    PWR->>Z4: "Four-ZCU heartbeat and state resync query"
    Z4-->>PWR: "E2E heartbeats with alive-age and power status"
    PWR->>TSYNC: "Timebase validity query"
    TSYNC-->>PWR: "StbM sync status and skew verdict"
    PWR->>SAFE: "Supervision enable and read-only safe-state vote"
    SAFE-->>PWR: "Safety island stable and hold-up reserve OK"
    PWR->>EF: "Grant BOOT_VEHICLE to ACTIVE with shed_level zero"
  end
  IBS->>PWR: "Crank dip or low lv_soc voltage"
  PWR->>EF: "Staged SHED-1 then SHED-2 then SHED-3 then SHED-4"
  EF-->>PWR: "PWR-LV-CRITICAL retained and safety rail last"
  EF->>EDR: "Latch channel trip current and energy freeze frame"
```

---

## 6. Diagram 3 — DFA Independence Decision Flow (`flowchart TD`)

Traces `REQ-ZPF-SAFE-001`, `REQ-ZPF-SAFE-002`, `REQ-ZPF-ENV-002` and P0-1 (`VLP-008`, `VLP-025`, `VLP-026`, `VLP-027`).

```mermaid
flowchart TD
  START["Decomposed ASIL-B(D) safety requirement candidate"] --> Q1["Independent 12V feed from main eFuse bank"]
  Q1 -->|No| FAIL["Reject decomposition credit and assert ASIL-D single-channel proof"]
  Q1 -->|Yes| Q2["Dual chassis ground straps with return-drop sense"]
  Q2 -->|No| FAIL
  Q2 -->|Yes| Q3["Independent clock and reset supervisor"]
  Q3 -->|No| FAIL
  Q3 -->|Yes| Q4["Actuator-side windowed watchdog on supervisor silence"]
  Q4 -->|No| FAIL
  Q4 -->|Yes| Q5["ISO 26262-9 Cl. 7 DFA and HIL ground-open LV-sag pass"]
  Q5 -->|No| FAIL
  Q5 -->|Yes| PASS["Credit decomposition with FMEDA evidence and Dem trend"]
  FAIL --> SAFE["Fail-safe output and EDR latch"]
```

---

## 7. Diagram 4 — Dual-Domain gPTP Hot-Standby State Machine (`stateDiagram-v2`)

Traces `MOD-ZPF-007`, `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-IF-003` and IEEE 802.1AS-2025 / 802.1ASdm-2024.

```mermaid
stateDiagram-v2
  [*] --> PrimaryValid
  PrimaryValid --> Holdover: "Primary GM or GNSS 1PPS loss"
  PrimaryValid --> SkewReject: "Phase or frequency discontinuity detected"
  Holdover --> StandbyActive: "Standby time transmitter selected with interworking"
  Holdover --> TimeInvalid: "Holdover expired without valid standby"
  SkewReject --> StandbyActive: "Standby domain skew within budget"
  SkewReject --> TimeInvalid: "Standby skew also rejected"
  StandbyActive --> PrimaryValid: "Primary domain recovered and skew cleared"
  StandbyActive --> TimeInvalid: "Standby oscillator or supply fault"
  TimeInvalid --> StandbyActive: "Valid timebase restored and discontinuity signalled"
  PrimaryValid --> [*]
```

---

## 8. Diagram 5 — Authenticated Freshness Resync Sequence (`sequenceDiagram`)

Traces `UC-ZPF-010`, `HAZ-ZPF-007`, `ATP-ZPF-FUN-008`, `ATP-ZPF-SEC-003` and P0-3 (`VLP-012`).

```mermaid
sequenceDiagram
  autonumber
  participant HSM as "ECU-SY-HSM"
  participant SEC as "ECU-SY-SEC"
  participant FW as "ECU-NW-FW"
  participant ZCU as "ZCU-FL safety island"
  participant ACT as "ECU-CH-EPS and ECU-CH-BBW"
  participant DEM as "ECU-SY-DEM and ECU-SY-EDR"
  ZCU->>SEC: "LV recovery or bus-off freshness resync request"
  SEC->>HSM: "Read monotonic freshness counter and rotation epoch"
  HSM-->>SEC: "Authenticated counter and key epoch"
  SEC->>FW: "Signed resync challenge with bounded offline tolerance"
  FW->>ACT: "E2E and SecOC dual-counter resync PDU"
  alt "Counter replay wrap or expired freshness"
    ACT->>ACT: "Reject to last safe state with zero-torque or brake hold"
    ACT->>DEM: "Latch E2E SecOC desync DTC and EDR evidence"
    SEC->>SEC: "Emit QSEv and hold resync gate closed"
  else "Monotonic freshness accepted"
    ACT-->>FW: "Authenticated resync acknowledgement"
    FW-->>SEC: "Resync convergence status"
    SEC->>DEM: "Log resync event and gPTP sync status"
  end
```

---

## 9. Diagram 6 — Zone-Loss and Interlocked Failover Flow (`flowchart TD`)

Traces `MOD-ZPF-005`, `MOD-ZPF-006`, `REQ-ZPF-FUN-005`, `REQ-ZPF-FUN-006`, `REQ-ZPF-SAFE-005` (`VLP-005`, `VLP-006`).

```mermaid
flowchart TD
  HB["Incoming zone heartbeat"] --> E2E{"E2E CRC counter DataID valid"}
  E2E -->|No| LOSS["Declare zone loss"]
  E2E -->|Yes| AGE{"Alive-counter age and local power clock OK"}
  AGE -->|No| LOSS
  AGE -->|Yes| OK["Zone healthy"]
  LOSS --> SAFE["DEGRADED_ZONE and safe-state vote"]
  SAFE --> ASIL{"Comfort load or ASIL-D loop"}
  ASIL -->|"ASIL-D brake steer EPB HV"| NOPE["Never reassign to peer ZCU or HPC-CENTRAL"]
  ASIL -->|"Comfort load"| ILOCK{"eFuse rail transfer confirmed"}
  ILOCK -->|No| OFF["Corner comfort off and EDR latch"]
  ILOCK -->|Yes| PEER["Peer control asserted after confirmation"]
  NOPE --> STOP["SAFE_STOP or MRM via local safety island"]
```

---

## 10. SWE.3 Module Contracts and Fail-Safe Logic

### 10.1 `MOD-ZPF-004` `PowerModeController`

Bounded state machine over `OFF`, `ACCESSORY`, `BOOT_VEHICLE`, `ACTIVE`, `DEGRADED_ZONE`, `DEGRADED_TIME`, `MRM`, `SAFE_STOP`, `PARK`, `QUIESCENT`. `BOOT_VEHICLE` -> `ACTIVE` requires a four-ZCU quorum, `ECU-EN-EFUSE` rail-stable flags, valid StbM sync status and `ECU-SY-SAFE` enable. On unattributed wake, rails stay de-energised and an EDR event is latched. **Implements**: `ARCH-ZPF-005`, `REQ-ZPF-FUN-001`, `REQ-ZPF-FUN-002`, `REQ-ZPF-SAFE-004`.

### 10.2 `MOD-ZPF-005` `EfuseChannelGuard`

Per-channel I2t energy accumulator with capacitive inrush mode, desat/short discrimination and stuck-on FET detection against commanded OFF. Peer transfer token is accepted only when the target-zone `ECU-EN-EFUSE` confirms rail state; otherwise corner comfort loads remain off. **Implements**: `ARCH-ZPF-003`, `ARCH-ZPF-006`, `REQ-ZPF-FUN-004`, `REQ-ZPF-FUN-006`, `REQ-ZPF-PERF-001`.

### 10.3 `MOD-ZPF-006` `ZoneSupervisor`

Combines E2E CRC/counter/DataID, alive-counter age and local power/clock supervision. On `ECU-SY-SAFE` silence, the zone safety island and actuator ECU assert fail-safe outputs via independent windowed watchdogs. **Implements**: `ARCH-ZPF-002`, `ARCH-ZPF-007`, `REQ-ZPF-FUN-005`, `REQ-ZPF-SAFE-005`, `REQ-ZPF-SAFE-006`, `REQ-ZPF-PERF-004`.

### 10.4 `MOD-ZPF-007` `TimebaseArbiter`

Implements 802.1AS-2025 / 802.1ASdm-2024 time-transmitter selection with interworking, drift/discontinuity TLV handling and skew rejection. Publishes StbM sync status; invalid time forces `HPC-ADAS` fusion rejection and `DEGRADED_TIME`/`MRM`. **Implements**: `ARCH-ZPF-004`, `ARCH-ZPF-008`, `REQ-ZPF-FUN-007`, `REQ-ZPF-PERF-002`, `REQ-ZPF-SEC-002`.

### 10.5 `MOD-ZPF-008` `FreshnessResync`

Monotonic HSM-backed resync handshake after LV recovery, restart or bus-off; maintains dual independent E2E and SecOC counters with bounded offline tolerance *(assumption: <= 3 freshness steps)* and replay rejection across wrap. **Implements**: `ARCH-ZPF-009`, `REQ-ZPF-FUN-008`, `REQ-ZPF-SEC-001`, `REQ-ZPF-SEC-003`, `REQ-ZPF-IF-004`.

---

## 11. SWE.4 Code-Level Guard Snippet (MISRA C / CERT C Oriented, *illustrative*)

`MOD-ZPF-009` guards the three P0 invariants: dual-rail/ground independence evidence, alive-age with E2E validity, and authenticated freshness-resync acceptance. No dynamic allocation, bounded loops, explicit initialisation and fail-safe default.

```c
#include <stdint.h>
#include <stdbool.h>
#include <stddef.h>

#define ZPF_QUORUM_ZCUS         4U
#define ZPF_MAX_OFFLINE_STEPS   3U
#define ZPF_ALIVE_AGE_MAX_MS    60U
#define ZPF_HOLDUP_MIN_MS       10000U
#define ZPF_DEM_DFA_VIOLATION   0x1051U
#define ZPF_DEM_FROZEN_HB       0x1052U
#define ZPF_DEM_RESYNC_REJECT   0x1053U

typedef struct {
    bool     e2e_ok;
    uint16_t alive_age_ms;
    bool     local_supervisor_ok;
    bool     independent_feed_ok;
    bool     independent_ground_ok;
} ZpfZoneHealth;

typedef struct {
    uint32_t freshness_value;
    uint32_t auth_epoch;
    bool     hsm_mac_ok;
    uint8_t  offline_steps;
} ZpfFreshness;

static bool Zpf_IsDecompositionIndependent(const ZpfZoneHealth *health)
{
    bool result = false;
    if (health != NULL) {
        result = health->independent_feed_ok &&
                 health->independent_ground_ok &&
                 health->local_supervisor_ok;
    }
    return result;
}

static bool Zpf_IsZoneAlive(const ZpfZoneHealth *health)
{
    bool result = false;
    if (health != NULL) {
        if (health->e2e_ok && health->local_supervisor_ok &&
            (health->alive_age_ms <= ZPF_ALIVE_AGE_MAX_MS)) {
            result = true;
        } else {
            (void)Zpf_Dem_SetEvent(ZPF_DEM_FROZEN_HB);
        }
    }
    return result;
}

static bool Zpf_AcceptFreshnessResync(const ZpfFreshness *rx,
                                      uint32_t last_fv,
                                      uint32_t current_epoch)
{
    bool accepted = false;
    if ((rx == NULL) || (!rx->hsm_mac_ok) || (rx->auth_epoch != current_epoch)) {
        (void)Zpf_Dem_SetEvent(ZPF_DEM_RESYNC_REJECT);
        return false;
    }
    if (rx->offline_steps > ZPF_MAX_OFFLINE_STEPS) {
        (void)Zpf_Dem_SetEvent(ZPF_DEM_RESYNC_REJECT);
        return false;
    }
    if (rx->freshness_value > last_fv) {
        accepted = true;
    } else if (rx->freshness_value == 0U) {
        accepted = (last_fv == UINT32_MAX);
    } else {
        (void)Zpf_Dem_SetEvent(ZPF_DEM_RESYNC_REJECT);
    }
    return accepted;
}

static uint8_t Zpf_CountHealthyZones(const ZpfZoneHealth health[ZPF_QUORUM_ZCUS])
{
    uint8_t count = 0U;
    uint8_t idx;
    for (idx = 0U; idx < ZPF_QUORUM_ZCUS; ++idx) {
        if (Zpf_IsZoneAlive(&health[idx])) {
            ++count;
        }
    }
    return count;
}

void Zpf_PowerModeGate_Run(const ZpfZoneHealth zones[ZPF_QUORUM_ZCUS],
                           const ZpfZoneHealth *decomposed_path,
                           const ZpfFreshness *resync,
                           uint32_t last_fv,
                           uint32_t epoch,
                           bool rail_stable,
                           bool time_valid,
                           bool supervisor_enable,
                           bool *active_grant)
{
    bool grant = false;
    if (active_grant != NULL) {
        if ((decomposed_path != NULL) && (!Zpf_IsDecompositionIndependent(decomposed_path))) {
            (void)Zpf_Dem_SetEvent(ZPF_DEM_DFA_VIOLATION);
        } else if (rail_stable && time_valid && supervisor_enable &&
                   (Zpf_CountHealthyZones(zones) == ZPF_QUORUM_ZCUS) &&
                   Zpf_AcceptFreshnessResync(resync, last_fv, epoch)) {
            grant = true;
        } else {
            grant = false;
        }
        *active_grant = grant;
    }
}
```

**Static policy (`MOD-ZPF-010`).** All buffers are statically allocated; loops are bounded by `ZPF_QUORUM_ZCUS`; no dynamic allocation after initialisation; E2E/SecOC checks precede any state transition; `ZPF_HOLDUP_MIN_MS` is *(assumption: 10 s)* and is verified by `ATP-ZPF-ENV-004` discharge measurement rather than by code assertion.

---

## Reality Cross-Check

| Design choice | Primary-source reality | Verdict / calibration action |
|---|---|---|
| Dual 12 V feed, dual ground strap and supervisor cross-monitor before decomposition credit | ISO 26262-9:2018 Cl. 5.4.9 / Table 1 decomposes safety **requirements**; Cl. 7 DFA explicitly covers shared ground, supply, clock and reset | Supported by `ARCH-ZPF-001`, `ARCH-ZPF-002` and `MOD-ZPF-009`; physical separation and measured return drop remain OEM DFA evidence |
| Local eFuse I2t and discrimination | [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md) §1.2 describes two SPI parameters (nominal current, shutoff energy), capacitive charging and digital I2t; `< 20 ms` discrimination and `500 A²·s` examples are study-specific | Marked *(illustrative)*; OEM harness/load survey must freeze channel curves |
| 10 s safety supply hold-up | Derived safe-stop energy assumption, not an ISO 26262 / LV 124 / ISO 16750-2 figure | Marked *(assumption)*; `ATP-ZPF-ENV-004` requires end-of-life battery and load-profile discharge proof |
| Dual-domain gPTP hot standby | IEEE 802.1ASdm-2024 hot standby consolidated into IEEE 802.1AS-2025; `P802.1DGei` is still in development, automotive profile is IEEE 802.1DG-2025 | `MOD-ZPF-007` anchors to 802.1AS-2025 / 802.1ASdm-2024, not to an unapproved profile; switchover and holdover values *(illustrative)* |
| E2E/SecOC resync after LV recovery | AUTOSAR CP/AP R26-11 E2E Profile 4/5 and SecOC AEAD/nonce interfaces supply mechanisms, not a vehicle-level resync policy | `MOD-ZPF-008` defines the authenticated handshake; offline tolerance *(assumption)* pending OEM TARA and bench desync tests |
| Diagnostics | ISO 14229-1:2026 retains `0x29` and `0x27`; ISO 13400-2:2025 marks DoIP TLS/firewall optional | `SWC-ZPF-DIAG` gates privileged operations per variant; no implicit TLS assumption |
| Relative links | `../../../../docs/`, `../../../01c-sdv-zonal-architecture/`, `../../ecus/`, `../../audits/` resolve from this directory | All links resolve under `node scripts/check_repo.mjs` |

---

## References

1. [specification.md](specification.md), [plan.md](plan.md), [tasks.md](tasks.md), [traceability-matrix.md](traceability-matrix.md), [level-chain.md](level-chain.md), accessed 2026-12-26.
2. [vehicle-level-failure-point-audit.md](../../audits/vehicle-level-failure-point-audit.md), [ecu-en-efuse.md](../../ecus/ecu-en-efuse.md), [zcu-fl.md](../../ecus/zcu-fl.md), [zcu-fr.md](../../ecus/zcu-fr.md), [zcu-rl.md](../../ecus/zcu-rl.md), [zcu-rr.md](../../ecus/zcu-rr.md), accessed 2026-12-26.
3. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 21448:2022](https://www.iso.org/standard/77490.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26.
4. [LV 124:2013 Part I](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf), [testxchange LV 124 overview](https://www.testxchange.com/magazine/lab-tests-lv-124), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 11898-1:2024](https://www.iso.org/standard/86384.html), accessed 2026-12-26.
5. [IEEE 802.1AS-2025](https://standards.ieee.org/standard/802_1AS-2025.html), [IEEE 802.1ASdm-2024](https://ieeexplore.ieee.org/document/10707145), [IEEE 802.1DG-2025](https://standards.ieee.org/ieee/802.1DG/7480/), accessed 2026-12-26.
6. [AUTOSAR R26-11 release overview](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available), [AUTOSAR CP SWS E2E Library R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR FO PRS SecOC Protocol R26-11](https://www.autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_PRS_SecOCProtocol.pdf), [ISO 14229-1:2026](https://www.iso.org/standard/87962.html), [ISO 13400-2:2025](https://www.iso.org/standard/13400-2), accessed 2026-12-26.
