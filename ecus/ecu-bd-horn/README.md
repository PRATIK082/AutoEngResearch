# ECU-BD-HORN ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-horn.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-horn.md).

# ECU-BD-HORN — Dual-Tone Horn and Acoustic Alert Actuator: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-HORN` · **Canonical name:** Dual-tone horn and acoustic alert actuator · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-21`, hosted in `ZCU-FL`, `S32K3` SoC class, LIN + PWM/high-side actuator drive + AUTOSAR CP, ASIL-B *(illustrative pending OEM HARA)*, placement `G2` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5; [D4 derivation](../domains/04-body-comfort-lighting.md) §6).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B on horn availability is the catalogue allocation, not a certified rating; ISO 26262 ASIL attribution requires vehicle-level HARA [Ref 8, Ref 9]. DTC hex codes, NADs, current limits, acoustic test targets and task periods are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-HORN` is a **logical ECU function** hosted in `ZCU-FL`, not a separate horn relay box: it owns the dual-tone horn actuator driver and the arbitration of competing acoustic alerts — mandatory audible warning device (UN R28), theft-alarm audible warning (UN R116), lock/unlock answer-back chirp and vehicle-finder, pedestrian alerting interface, and crash/escape acoustic signalling [Ref 1, Ref 2, Ref 3, Ref 4]. It consumes priority-arbitrated requests from `ECU-BD-BCM`, `ECU-BD-PEPS`, `ECU-CH-SRS` and `HPC-CENTRAL` over CAN FD with SecOC/E2EXf, drives a local high-side relay or solid-state H-bridge with current read-back, and keeps the mandatory horn path independent of cockpit compute availability.

1. **Boot and state reconstruction.** HSM-verified A/B slot boot loads an AUTOSAR CP R26-11 image. `SWC-BD-HORN-DRIVE` initialises outputs to de-energised (fail-silent) and reconstructs last confirmed relay weld/self-test state from CRC-checked NVM; invalid NVM forces a conservative self-test on first activation *(assumption)*.
2. **Authority and message validation.** CAN FD `HornCmd`, `ChirpReq`, `AlarmAudibleReq` and `PedestrianAlertReq` I-PDUs are checked by SecOC (MAC + freshness counter at PduR/CSM) and RTE-invoked E2EXf (CRC + counter + Data-ID) before SWC delivery [Ref 10, Ref 11]. A local hardwired steering-column horn switch path bypasses comfort authentication so the mandatory audible warning remains available even when CAN FD or central compute is unavailable *(assumption, subject to OEM type-approval wiring)*.
3. **Priority arbitration.** `SWC-BD-ALERT-ARB` applies fixed priority: mandatory driver horn switch / UN R28 audible warning > crash/escape alert > theft-alarm audible warning (25–30 s per UN R116) > pedestrian alert interface > answer-back chirp / vehicle finder [Ref 1, Ref 2, Ref 4]. A lower-priority request never truncates a higher-priority acoustic signal.
4. **Actuator supervision.** `SWC-BD-HORN-DRIVE` drives the dual-tone horn pair with current-sense and relay-contact feedback, detects relay weld (current present with command OFF), coil open, short to ground/battery and overcurrent, and enforces a bounded duty cycle for chirps while preserving the regulatory horn duty *(illustrative)* [Ref 5].
5. **Alarm circuit independence.** Per UN R116 paragraph 6.2.8, shorting one warning circuit must not disable the other alarm aspects; the horn/alarm output is independent of the direction-indicator and interior-lamp alarm paths [Ref 4].
6. **Acoustic alert boundary.** Where a quiet-road-vehicle pedestrian alert is fitted, it is governed by UN R138 / FMVSS 141 with speed-gated waveforms and separate type approval — not by UN R28 horn rules [Ref 6, Ref 7]. `ECU-BD-HORN` exposes a gated actuator interface, and arbitration guarantees pedestrian alerting never suppresses the mandatory horn.
7. **Diagnostics and safe state.** `SWC-BD-HORN-DIAG` reports Dem events and supports UDS `0x19`/`0x14`/`0x2F`/`0x31` with `0x27` SecurityAccess or `0x29` Authentication for protected calibration writes [Ref 12, Ref 13].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-HORN` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / not primary.** Horn availability is ASIL-B *(illustrative)*; the hardwired horn switch and local eFuse/current cut-off run inside `ZCU-FL` I/O island, so no separate discrete edge ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** High-side/relay driver, current sense, LIN/CAN FD transceiver and local horn switch acquisition are physically hosted in `ZCU-FL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Comfort answer-back and vehicle-finder choreography stay on `HPC-CENTRAL`; the horn function executes authenticated requests and holds fail-silent state on timeout *(assumption)*. |
| **G4** | Redundancy, portability, failover across hardware | **Partial.** Alarm and chirp policy is peer-mirrored on `ZCU-RL`; hardwired mandatory horn switch path remains locally available on `ZCU-FL` *(assumption)*. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy LIN horn/alarm modules may persist during phased migration; no new horn function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary; `ZCU-RL` peer for alarm/chirp policy mirror; dual-tone horn and optional siren loads attached per variant *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R26-11 baseline [Ref 10]: Application SWCs → RTE/VFB with E2EXf → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `Dcm`, `LinTp`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Adc`, `Dio`, `Pwm`, `Gpt`, `Can`, `Lin`). R24-11 SWS mechanism definitions for E2EXf/SecOC/Dem/Dcm are cited where unchanged [Ref 10, Ref 11, Ref 12, Ref 14]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander 1–20 kbit/s (19.2 kbit/s typical) with 1–8 data bytes and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum; hardwired horn switch and high-side/relay actuator outputs *(assumption)* [Ref 15, Ref 16]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A 79–101 V with `Ri` 0.5–4 Ω / `td` 40–400 ms or clamped test B per vehicle architecture [Ref 17]. LV 124 Part I E-01..E-23 electrical tests are OEM-derived; E-19 closed-circuit current ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable Terminal 30 supply, and E-22 outputs withstand ≥ 3× nominal for 30 min at `Tmax` [Ref 18]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 17]; LV 124 Part I 12 V limits do not transfer directly [Ref 18]. |
| **Thermal / EMC** | Horn coil/relay thermal duty derate and cut-off *(illustrative thresholds pending load list)*; EMC qualified under **UN R10 07 series** (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 emissions, because ISO 16750-2 explicitly excludes EMC [Ref 7, Ref 19, Ref 17]. RF immunity must not produce spurious horn actuation or acoustic drop-out. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for mandatory audible warning and alarm availability; QM for answer-back chirp; ISO 26262-9 FFI between ASIL-B horn path and QM comfort runnables [Ref 8, Ref 9]; ISO/SAE 21434 TARA-driven SecOC freshness and `0x27`/`0x29` diagnostic gates *(assumption)*. |

### 1.4 Variant applicability

| Variant | `ECU-BD-HORN` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Dual-tone horn, lock chirp, theft-alarm horn output; pedestrian alert routed to external AVAS module | `SWC-BD-ALERT-ARB` disables local AVAS waveform; mandatory horn and alarm paths active |
| `VAR-PSUV-001` (premium SUV) | Dual-tone horn + separate alarm siren, vehicle-finder, pedestrian alert actuator shared by gated interface | Full arbitration matrix; independent siren/horn circuit supervision per UN R116 6.2.8 |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced horn duty for commercial use, reduced chirp features | 24 V coil/relay trip curve, ISO 16750-2 code E qualification, simplified arbiter priority table |

### 1.5 Diagram — logical and physical horn topology

```mermaid
flowchart TD
  SW["Hardwired steering-column horn switch"] --> ARB["SWC-BD-ALERT-ARB"]
  BCM["ECU-BD-BCM LockState alarm and chirp"] -->|"CAN FD with SecOC"| GW["ZCU-FL gateway"]
  PEPS["ECU-BD-PEPS auth and finder"] -->|"CAN FD E2E"| GW
  SRS["ECU-CH-SRS crash status"] -->|"CAN FD E2E"| GW
  HPC["HPC-CENTRAL pedestrian alert request"] -->|"SOME/IP over 1000BASE-T1"| GW
  GW --> DIAG["SWC-BD-HORN-DIAG"]
  DIAG --> ARB
  ARB --> DRV["SWC-BD-HORN-DRIVE"]
  CFG["NVM horn duty and variant map"] --> DRV
  SENS["Coil current and relay contact feedback"] --> DRV
  DRV --> HS["High-side relay or solid-state H-bridge and eFuse"]
  HS --> LOAD["Dual-tone horn pair and optional alarm siren"]
  DRV --> DEM["Dcm and Dem"]
  DIAG --> DEM
  WDG["SBC independent watchdog"] --> HS
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BD-FN-004`, `REQ-BD-SF-002`, `REQ-HRN-FN-001`..`003`, `REQ-BD-IF-001`..`004`.

### 1.6 Diagram — AUTOSAR CP R26-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BD-HORN-DRIVE"]
    A2["SWC-BD-ALERT-ARB"]
    A3["SWC-BD-HORN-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["Horn high-side relay eFuse and SBC cut-off"]
  end
  A1 --> R2
  A2 --> R2
  A3 --> R2
  R1 --> R2
  R2 --> C1
  R2 --> S1
  R2 --> S2
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C3 --> M2
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-HRN-SF-002`, `REQ-HRN-SE-001`, `REQ-HRN-IF-001`; E2EXf invoked by RTE and SecOC integrated at PduR [Ref 10, Ref 11].

### 1.7 Diagram — operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE
  state "IDLE_SILENT" as IDLE
  state "MANDATORY_HORN" as HORN
  state "ALARM_ACTIVE" as ALARM
  state "CHIRP_FEEDBACK" as CHIRP
  state "PED_ALERT_GATED" as PED
  state "FAULT_LIMP" as FAULT
  state "DIAG_SESSION" as DIAG
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake LIN pulse CAN FD partial networking or local switch"
  WAKE --> IDLE: "SecOC E2E valid and NVM CRC valid"
  WAKE --> FAULT: "NVM CRC invalid or relay weld detected"
  IDLE --> HORN: "Hardwired switch or E2E-valid HornCmd"
  IDLE --> ALARM: "Armed alarm trigger from BCM"
  IDLE --> CHIRP: "Authenticated lock feedback and no higher priority"
  IDLE --> PED: "Speed-gated pedestrian alert and no higher priority"
  HORN --> IDLE: "Switch released or command cleared"
  ALARM --> IDLE: "25 s to 30 s elapsed or valid unset [Ref 4]"
  CHIRP --> IDLE: "Chirp pulse complete"
  PED --> IDLE: "Speed above AVAS gate or horn preempts"
  HORN --> FAULT: "Overcurrent coil open or relay weld"
  FAULT --> DIAG: "Authorised UDS session 0x10 and 0x27 or 0x29"
  DIAG --> IDLE: "Fault healed or 0x14 clear and self-test pass"
```

Traces: `REQ-HRN-FN-001`..`003`, `REQ-HRN-SF-003`, `REQ-HRN-DI-002`.

---

## 2. Use-Case Catalogue (6 `UC-HRN-*`)

All ASIL tags, budgets and debounce values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-HRN-01` | Mandatory audible warning device | Driver presses horn switch, KL30 present, relay healthy | `SWC-BD-ALERT-ARB`, `SWC-BD-HORN-DRIVE` | ASIL-B regulatory | Dual-tone horn sounds immediately while switch held; UN R28 type-approved acoustic output; no dependence on `HPC-CENTRAL` | `REQ-BD-FN-004`, `REQ-HRN-FN-001`, `UC-BD-10` |
| `UC-HRN-02` | Theft-alarm audible warning with circuit independence | Vehicle locked and armed, intrusion detected | `SWC-BD-ALERT-ARB` | QM / UN R116 | Audible warning 25–30 s; shorting horn circuit does not disable indicator/lamp alarm aspects [Ref 4] | `REQ-BODY-DOOR-042`, `REQ-BODY-ACC-007`, `UC-BCM-08` |
| `UC-HRN-03` | Lock/unlock confirmation chirp and vehicle finder | Authenticated lock/unlock or finder request, all closures closed | `SWC-BD-ALERT-ARB` | QM | Short chirp only on confirmed lock; suppressed on ajar/rejected lock; duty-limited | `REQ-BODY-DOOR-043`, `UC-BD-01` |
| `UC-HRN-04` | Pedestrian alert gated arbitration | EV READY at low speed, pedestrian alert request | `SWC-BD-ALERT-ARB` | QM / UN R138 or FMVSS 141 boundary | Speed-gated waveform or pass-through to external AVAS; immediate preemption by mandatory horn | `REQ-HRN-FN-003`, `REQ-BD-SE-004` |
| `UC-HRN-05` | Relay weld and coil fault diagnosis | Command OFF with residual current, or command ON with no current | `SWC-BD-HORN-DRIVE`, `SWC-BD-HORN-DIAG` | ASIL-B *(illustrative)* | Hardware cut-off, DTC + freeze-frame, driver warning where applicable, independent alarm path retained | `REQ-HRN-DI-003`, `REQ-HRN-SF-002` |
| `UC-HRN-06` | Secured output test and duty calibration | Authorised service tester in extended session | `SWC-BD-HORN-DIAG` | QM / security-critical | `0x27`/`0x29` gate for `0x2F` output test, `0x31` acoustic self-test and `0x2E` duty coding | `REQ-HRN-SE-002`, `REQ-HRN-DI-001` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-HRN-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-FN-001` | SYS.1 | On a hardwired horn switch or E2E-valid `HornCmd`, the horn function shall energise the UN R28 type-approved dual-tone audible warning device within 50 ms *(illustrative)* and sustain output for the entire request without dependence on `HPC-CENTRAL`. | Mandatory audible warning availability and acoustic type approval. | ASIL-B *(illustrative)* | `REQ-BD-FN-004`, `REQ-BD-SF-002`, `UC-BD-10` [Ref 1] | Bench acoustic/latency test and HIL Ethernet severance | `UC-HRN-01` |
| `REQ-HRN-FN-002` | SWE.1 | When armed, the horn function shall emit the theft-alarm audible warning for 25–30 s per UN R116, stop immediately on a valid unset, and keep indicator/interior-lamp alarm aspects active if the horn circuit is shorted [Ref 4]. | Legal alarm timing and single-circuit short tolerance. | QM / P1 | `REQ-BODY-DOOR-042`, `REQ-BODY-ACC-007`, `REQ-BD-FN-004` | HIL alarm trigger matrix and output short injection | `UC-HRN-02` |
| `REQ-HRN-FN-003` | SYS.1 | Answer-back chirp and vehicle-finder shall occur only on confirmed lock/unlock and be suppressed on ajar/rejected lock; pedestrian alert requests shall be speed-gated under the applicable UN R138 / FMVSS 141 regime and shall never suppress the mandatory horn. | Prevent false feedback and preserve acoustic warning priority. | QM / P1 | `REQ-BODY-DOOR-043`, `REQ-BD-SE-004` [Ref 6, Ref 7] | HIL priority matrix and vehicle sound-level check | `UC-HRN-03`, `UC-HRN-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-PT-001` | SYS.2 | Horn activation from hardwired switch or E2E-valid CAN FD receipt shall complete within 50 ms *(illustrative)*; relay weld detection shall complete within 100 ms after command OFF *(illustrative)*; theft-alarm audible duration shall stay inside 25–30 s [Ref 4]. | Bound reaction time and satisfy UN R116 timing. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002` | HIL timing measurement and bench current trace | `UC-HRN-01`, `UC-HRN-02` |
| `REQ-HRN-PT-002` | SWE.2 | `SWC-BD-HORN-DRIVE` shall run in a 5 ms cyclic task, `SWC-BD-ALERT-ARB` in a 5 ms task and `SWC-BD-HORN-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; local switch path has a hardware interrupt path independent of the cyclic schedule *(assumption)*. | Deterministic isolation of mandatory horn from comfort tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | Target WCET measurement and schedule-table audit | `UC-HRN-01`, `UC-HRN-03` |
| `REQ-HRN-PT-003` | NFR | Horn-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 18]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-HRN-02` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-SF-001` | SYS.1 | Safety Goal: preserve mandatory audible warning and non-disabled alarm aspects under single-point faults in the horn aggregate; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*. | ISO 26262 concept-phase goal for warning-availability hazard [Ref 8, Ref 9]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA/FTA/FMEA sign-off and vehicle warning test | `UC-HRN-01`, `UC-HRN-02` |
| `REQ-HRN-SF-002` | SYS.2 | TSR: horn enable shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = de-energised horn output with remaining alarm aspects active and Dem report. | Detect systematic/random faults and enforce FFI against QM chirp runnables per ISO 26262-9 [Ref 9]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-004`, `REQ-BODY-ACC-007` | Fault injection on CRC, counter, dual-word, relay weld and watchdog | `UC-HRN-01`, `UC-HRN-05` |
| `REQ-HRN-SF-003` | SWE.1 | SSR: an absent heartbeat shall **not** assert horn output; pedestrian-alert or chirp requests shall never preempt a mandatory horn or armed alarm; E2E/SecOC rejection shall hold outputs de-energised and report `Dem` immediately, while the hardwired horn switch remains available. | Fail-silent on communication loss, fail-operational for the mandatory switch path. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-HRN-01`, `UC-HRN-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-SE-001` | SYS.2 | CAN FD `HornCmd`, `ChirpReq`, `AlarmAudibleReq` and `PedestrianAlertReq` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 11]. | Prevent nuisance horn spam and spoofed alarm/unset commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-HRN-02`, `UC-HRN-03` |
| `REQ-HRN-SE-002` | SWE.1 | Protected diagnostic writes to horn duty limits, acoustic calibration and alarm timing shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 12, Ref 13]. | Block unauthorised acoustic calibration and alarm disablement. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-HRN-06` |
| `REQ-HRN-SE-003` | SWE.2 | Pedestrian-alert waveform updates and SOME/IP service offers shall be authenticated and role-bound; rate limiting and denial-of-service supervision shall bound acoustic nuisance while preserving the hardwired mandatory horn; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface without blocking the safety path. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-HRN-04`, `UC-HRN-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-DI-001` | SYS.2 | The horn function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 12, Ref 14]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-HRN-06` |
| `REQ-HRN-DI-002` | SWE.2 | LIN alert responders, where fitted, shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the commander shall detect schedule starvation [Ref 15, Ref 16]. | Reach siren/alert LIN nodes and support EOL checks. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-HRN-06` |
| `REQ-HRN-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, ambient/junction temperature, horn coil current, relay contact state, alarm state and SecOC/E2E failure counters; `0x31` RoutineControl shall cover horn self-test and acoustic check with checksummed NVM result *(DTC hex codes illustrative)* [Ref 12]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `B1A50-13` [Ref 20] | Fault injection plus `0x19` snapshot readback | `UC-HRN-05`, `UC-HRN-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent outputs at a configuration gate rather than unconditional branching; invalid CRC defaults to mandatory-horn-only safe coding. | One binary across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-HRN-01`, `UC-HRN-04` |
| `REQ-HRN-CF-002` | SWE.2 | LDF, NAD tables, horn duty limits, alarm timing and siren/horn circuit mapping shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 4, Ref 15]. | Avoid frame collision and regulatory timing drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule timing trace | `UC-HRN-02`, `UC-HRN-06` |
| `REQ-HRN-CF-003` | SWE.3 | Market coding shall select UN R28 / UN R116 or FMVSS 141 pedestrian-alert policy by data without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 1, Ref 4, Ref 7, Ref 17]. | Regulatory compliance by configuration. | QM / ASIL-B horn *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-HRN-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 10] and SecOC MAC + freshness value on horn, chirp and alarm commands [Ref 11]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-HRN-01`, `UC-HRN-02` |
| `REQ-HRN-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; safety-relevant alert frames add a payload counter *(illustrative)* [Ref 15, Ref 16]. | Detect corrupted or stale alert data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-HRN-02` |
| `REQ-HRN-IF-003` | SWE.1 | `HornCmd`, `AlarmAudibleReq` and `PedestrianAlertReq` over SOME/IP + SD / CAN FD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall de-energise network-commanded outputs while retaining the hardwired horn switch. | Preserve fail-silent network state and local safety path. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-HRN-01`, `UC-HRN-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HRN-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture; 24 V variant uses code E 10–32 V [Ref 17]. | Electrical stress survival without spurious or missing horn output. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-HRN-01` |
| `REQ-HRN-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 18]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 7, Ref 19, Ref 17]. | RF immunity must not create spurious horn actuation or acoustic drop-out. | QM / P1 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-HRN-01`, `UC-HRN-04` |
| `REQ-HRN-EN-003` | HWE | Horn relay/high-side drivers shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 18], detect coil open/short and relay weld, and thermally derate chirp duty before thermal shutdown *(thresholds illustrative)*. | Prevent relay weld, coil burnout and nuisance chirping. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and current/contact-trip measurement | `UC-HRN-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain `DOM` → `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`

| Level | Development artifact / ID | Statement | Traced REQ IDs | Paired test artifact | Verification focus | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HRN-001` | Body acoustic-warning domain intent: UN R28 audible warning, UN R116 alarm audible output, confirmed lock chirp, pedestrian-alert boundary and parked-current policy across `VAR-*` | `REQ-HRN-FN-001`..`003`, `REQ-BD-SF-001` | `ATP-HRN-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | **Status**: Approved |
| `SYS.1` | `SYS1-HRN-001` | Vehicle functional and safety goals: mandatory horn availability within 50 ms *(illustrative)*, alarm audible 25–30 s [Ref 4], chirp suppression on ajar/rejected lock [Ref 3], acoustic priority and independent alarm circuits | `REQ-HRN-FN-001`, `REQ-HRN-SF-001`, `REQ-BODY-DOOR-042`, `REQ-BODY-DOOR-043` | `ATP-HRN-002` (Vehicle Acceptance) | HARA validation, acoustic chamber, UN R28 / UN R116 witness | **Status**: Approved |
| `HAZ` | `HAZ-HRN-001` | Hazard: missing mandatory audible warning or welding of horn relay creates warning unavailability or persistent nuisance; ASIL-B *(illustrative pending OEM HARA)* | `REQ-HRN-SF-001`, `REQ-HRN-PT-001` | `ATP-HRN-002` | Hazard-to-goal trace and acoustic/latency reconciliation | **Status**: Approved |
| `SYS.2` | `SYS2-HRN-001` | Allocate drive/arbiter/diag SWCs to `ZCU-FL`, CAN FD + LIN + hardwired switch path, TSRs, SecOC/E2EXf, dual-inverted enables, G2 gate | `REQ-HRN-PT-001`, `REQ-HRN-SF-002`, `REQ-HRN-IF-001` | `STP-HRN-001` (System Test Plan) | HIL priority matrix, network fault injection, switch-path autonomy | **Status**: Approved |
| `HWE` | `HWE-HRN-001` | Horn high-side/relay H-bridge, coil current and contact feedback, independent horn/alarm circuits, SBC watchdog/cut-off, ISO 16750-2 / LV 124 / UN R10 07 series limits | `REQ-HRN-EN-001`..`003`, `REQ-HRN-SF-002` | `STP-HRN-002` (Hardware Integration Test) | Bench electrical stress, relay weld, E-19/E-22, EMC, thermal | **Status**: Approved |
| `SWE.1` | `SWE1-HRN-001` | Software safety and security requirements: dual-inverted horn enables, E2E checks, SecOC rejection, priority dominance, fail-silent network outputs, Dem reporting, FFI | `REQ-HRN-SF-003`, `REQ-HRN-SE-001`..`003` | `ITP-HRN-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | **Status**: Approved |
| `SWE.2` | `SWE2-HRN-001` / `ARCH-HRN-001` | AUTOSAR CP R26-11 SWC partitioning (3 SWCs), RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 10, Ref 11, Ref 14] | `REQ-HRN-PT-002`, `REQ-HRN-DI-002`, `REQ-HRN-CF-002` | `ITP-HRN-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | **Status**: Approved |
| `SWE.3` | `SWE3-HRN-001` / `MOD-HRN-001` | Module/detailed design: per-SWC state machines, priority table, relay-weld debounce, duty timer, bounded loop and error return codes | `REQ-HRN-DI-003`, `REQ-HRN-CF-003`, `REQ-HRN-IF-002` | `UTP-HRN-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | **Status**: Approved |
| `SWE.4` | `SWE4-HRN-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `REQ-HRN-SF-002`, `REQ-HRN-SE-002` | `UTP-HRN-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-HRN-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-HRN-001`/`002`, `HAZ-HRN-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-HRN-001`, `STP-HRN-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-HRN-001` | HARA / FTA / FMEA for horn availability, relay weld and alarm circuit independence | Feeds `SYS1-HRN-001` Safety Goal and `SYS2-HRN-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-HRN-001`, `ITP-HRN-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE1-HRN-001` at `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-HRN-001`, `UTP-HRN-001`/`002` | Module design + unit test specs | **Implements**: `ARCH-HRN-001` at `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-HRN-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements directives:** `SWE1-HRN-001` **Implements**: `SYS2-HRN-001`; `SWE2-HRN-001` / `ARCH-HRN-001` **Implements**: `SWE1-HRN-001`; `SWE3-HRN-001` / `MOD-HRN-001` **Implements**: `ARCH-HRN-001`; `SWE4-HRN-001` **Implements**: `MOD-HRN-001`. **Status**: Approved *(pending OEM HARA, UN R28 / UN R116 type-approval and acoustic calibration sign-off)*.

### 4.3 Diagram — global horn priority, alarm and fault interaction

```mermaid
sequenceDiagram
  participant "Horn Switch" as SW
  participant "ECU-BD-BCM" as BCM
  participant "HPC-CENTRAL" as HPC
  participant "SWC-BD-HORN-DIAG" as DIAG
  participant "SWC-BD-ALERT-ARB" as ARB
  participant "SWC-BD-HORN-DRIVE" as DRV
  participant "Dem" as DEM
  HPC->>DIAG: "PedestrianAlertReq SOME/IP with sequence counter"
  DIAG->>ARB: "Validated low-priority alert request"
  BCM->>DIAG: "AlarmAudibleReq CAN FD with SecOC"
  DIAG->>ARB: "Validated alarm request with top alarm priority"
  ARB->>DRV: "Alarm acoustic output 25 s to 30 s"
  SW->>ARB: "Hardwired horn switch dominant"
  ARB->>DRV: "Immediate mandatory horn preemption"
  DRV->>DEM: "Dem_SetEventStatus relay weld with voltage current"
  BCM->>DIAG: "Valid unset command SecOC freshness valid"
  DIAG->>ARB: "Alarm stop request"
  ARB->>DRV: "De-energise outputs, remaining alarm aspects intact"
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-HRN-SF-003`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | AUTOSAR partition | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|---|
| `SWC-BD-HORN-DRIVE` | `SWC-BD-HORN-DRIVE` | CP Application, ASIL-B partition | ASIL-B | Dual-tone horn high-side/relay drive, current/contact supervision, weld and overcut protection |
| `SWC-BD-ALERT-ARB` | `SWC-BD-ALERT-ARB` | CP Application, ASIL-B partition | ASIL-B | Fixed acoustic priority arbitration, alarm duration, chirp gating, pedestrian-alert boundary |
| `SWC-BD-HORN-DIAG` | `SWC-BD-DIAG` | CP Application, QM / security-critical | QM / security | SecOC/E2EXf status aggregation, UDS/UDSonLIN diagnostics, CMS-free Dem/NvM and security events |

### 5.1 `SWC-BD-HORN-DRIVE` — Horn Actuator Drive and Weld Supervision

**Responsibility.** Convert validated `AcousticDriveReq` into high-side/relay outputs with dual-inverted enables, coil current and relay-contact feedback, and hardware cut-off independent of MCU software. Implements `SWE3-HRN-001`, **Implements**: `ARCH-HRN-001`, **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  REQ["AcousticDriveReq from ALERT-ARB"] --> E2E["RTE E2EXf status gate"]
  CFG["NVM duty and variant map"] --> EN["Dual-inverted enable and duty limiter"]
  E2E --> EN
  SENS["Coil current and relay contact sense"] --> SUP["Weld open short and thermal supervisor"]
  SUP --> EN
  EN --> HS["High-side relay or solid-state H-bridge and eFuse"]
  HS --> LOAD["Dual-tone horn pair and alarm siren"]
  SUP --> FAULT["Fault classifier"]
  FAULT --> DEM["Dem event reporting"]
  WDG["SBC independent watchdog"] --> HS
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-SF-002`, `REQ-HRN-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["NVM coding CRC valid"]
  CFGOK -->|"No"| SAFE["Mandatory-horn-only safe coding and Dem NVM fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK or local switch valid"]
  E2EOK -->|"No"| SILENT["De-energise network outputs and Dem comm fault"]
  E2EOK -->|"Yes"| WELD["Command OFF with residual current above threshold"]
  WELD -->|"Yes"| CUT["Hardware cut-off, latch weld DTC, warn driver"]
  WELD -->|"No"| OC["Coil current above trip or short signature"]
  OC -->|"Yes"| CUT
  OC -->|"No"| OPEN["Command ON with no current after debounce"]
  OPEN -->|"Yes"| FAULT["Latch coil open DTC, keep independent alarm path"]
  OPEN -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["Chirp duty derate, mandatory horn retained"]
  TEMP -->|"No"| DRIVE["Dual-inverted enable and drive output"]
  DERATE --> CONF["Current and contact readback"]
  DRIVE --> CONF
  CONF --> END["Publish HornDriveStatus to ARB and DIAG"]
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-DI-003`, `REQ-HRN-EN-003`; current and debounce thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (relay weld and independent alarm output)

```mermaid
sequenceDiagram
  participant "SWC-BD-ALERT-ARB" as ARB
  participant "SWC-BD-HORN-DRIVE" as DRV
  participant "Relay and Current Sense" as HW
  participant "Dem" as DEM
  participant "SWC-BD-ALERT-ARB" as ARB2
  ARB->>DRV: "Horn ON dual-inverted enable"
  DRV->>HW: "High-side gate ON"
  HW-->>DRV: "Coil current and contact closed"
  ARB->>DRV: "Horn OFF"
  HW-->>DRV: "Residual current above weld threshold"
  DRV->>HW: "Independent hardware cut-off"
  DRV->>DEM: "Dem_SetEventStatus relay weld with snapshot"
  DRV-->>ARB: "Horn path unavailable, alarm siren path healthy"
  ARB2->>HW: "Independent alarm siren output active per UN R116 6.2.8"
```

Traces: `REQ-HRN-SF-002`, `REQ-HRN-DI-003`, `REQ-BODY-ACC-007` [Ref 4].

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "HORN_OFF" as OFF
  state "HORN_DRIVE" as DRIVE
  state "DUTY_DERATE" as DERATE
  state "WELD_CUT_OFF" as WELD
  state "COIL_FAULT" as COIL
  state "LIMP_INDEPENDENT" as LIMP
  [*] --> OFF
  OFF --> DRIVE: "Valid drive request and dual-inverted enable"
  DRIVE --> DERATE: "Junction above derate threshold"
  DRIVE --> WELD: "Residual current with command OFF"
  DRIVE --> COIL: "Open load or short trip"
  DERATE --> DRIVE: "Temperature recovered"
  WELD --> LIMP: "Hardware cut-off and Dem stored"
  COIL --> LIMP: "Independent alarm path retained"
  LIMP --> OFF: "Fault healed or 0x14 clear and self-test pass"
  DRIVE --> OFF: "Command OFF and contact verified open"
```

Traces: `REQ-HRN-FN-001`, `REQ-HRN-SF-002`, `REQ-HRN-EN-003`.

#### 5.1.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `AcousticDriveReq`, `PowerModeState` via RTE; hardwired horn switch; coil current/contact/temperature ADC; NVM duty and variant map; `E2EXf` return code. |
| **Outputs** | `HornDriveStatus`, `HornFaultBitmap`, `Dem` events, high-side/relay command, dual-inverted safety word to SBC cut-off logic. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; hardware interrupt/current comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 9]. |
| **Calibration** | Coil nominal current, weld threshold, open-load debounce, overcurrent trip curve, chirp duty, thermal derate/cut-off *(illustrative)*; CRC-protected NVM per `VAR-*` [Ref 18]. |
| **Failure modes / DTC / UDS** | Alarm/horn circuit open `B1A50-13` *(canonical diagnostic catalogue)*; relay weld `B2221-01` *(illustrative)*; coil open `B2221-02`; short to ground/battery `B2221-03`; overcurrent/thermal `B2221-04`; E2E invalid `U0140`; read via `0x19`, clear via `0x14`, output test via `0x2F`, self-test via `0x31` [Ref 12, Ref 20]. |

### 5.2 `SWC-BD-ALERT-ARB` — Acoustic Priority Arbitration

**Responsibility.** Arbitrate competing acoustic requests with fixed priority, enforce UN R116 alarm timing and chirp suppression, and guarantee the mandatory horn path dominates all comfort and pedestrian alerts. Implements `SWE3-HRN-001`, **Implements**: `ARCH-HRN-001`, **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  SW["Hardwired horn switch"] --> PRI["Fixed-priority arbiter"]
  HORN["HornCmd CAN FD E2E"] --> VAL["E2E and SecOC validity filter"]
  ALARM["AlarmAudibleReq"] --> VAL
  CHIRP["ChirpReq and finder"] --> VAL
  PED["PedestrianAlertReq"] --> VAL
  VAL --> PRI
  CFG["NVM priority and market coding"] --> PRI
  TIM["Alarm 25 s to 30 s timer and chirp duty timer"] --> PRI
  PRI --> OUT["AcousticDriveReq to HORN-DRIVE"]
  PRI --> LAMP["Alarm optical aspect request to BCM"]
  PRI --> DEM["Dem event reporting"]
```

Traces: `REQ-HRN-FN-001`..`003`, `REQ-HRN-SF-003`, `REQ-BODY-ACC-007`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["Variant and market coding CRC valid"]
  CFGOK -->|"No"| FALLBACK["Mandatory switch horn only, Dem coding fault"]
  CFGOK -->|"Yes"| SWITCH["Hardwired horn switch active"]
  SWITCH -->|"Yes"| MAND["Priority 1 mandatory horn ON"]
  SWITCH -->|"No"| ALARM["Armed alarm trigger and elapsed below 30 s"]
  ALARM -->|"Yes"| ARMOUT["Priority 2 alarm audible ON"]
  ALARM -->|"No"| VALID["Request E2E and SecOC valid"]
  VALID -->|"No"| SILENT["De-energise network outputs and Dem"]
  VALID -->|"Yes"| PED["Pedestrian alert speed gate and horn idle"]
  PED -->|"Yes"| PEDOUT["Priority 3 pedestrian alert or external AVAS gate"]
  PED -->|"No"| CHIRP["Confirmed lock and no ajar veto and duty OK"]
  CHIRP -->|"Yes"| CHIRPOUT["Priority 4 chirp pulse"]
  CHIRP -->|"No"| IDLE["Acoustic outputs OFF"]
  MAND --> END["Publish AcousticDriveReq and active source"]
  ARMOUT --> END
  PEDOUT --> END
  CHIRPOUT --> END
  IDLE --> END
  SILENT --> END
  FALLBACK --> END
```

Traces: `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-HRN-SF-003`; priority order *(illustrative)*.

#### 5.2.3 Interaction sequence (alarm preemption and chirp veto)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-BD-HORN-DIAG" as DIAG
  participant "SWC-BD-ALERT-ARB" as ARB
  participant "SWC-BD-HORN-DRIVE" as DRV
  participant "Dem" as DEM
  BCM->>DIAG: "ChirpReq LOCK_CONFIRMED SecOC"
  DIAG->>ARB: "Validated chirp request"
  ARB->>DRV: "Priority 4 short chirp"
  BCM->>DIAG: "AlarmAudibleReq INTRUSION SecOC"
  DIAG->>ARB: "Validated alarm trigger"
  ARB->>DRV: "Priority 2 alarm audible 25 s to 30 s"
  BCM->>DIAG: "LockState AJAR_UNKNOWN"
  DIAG->>ARB: "Veto state update"
  ARB->>ARB: "Suppress comfort chirp while alarm active"
  BCM->>DIAG: "Valid unset command"
  DIAG->>ARB: "Alarm stop"
  ARB->>DRV: "De-energise acoustic output"
  ARB->>DEM: "Dem alarm activation and duration record"
```

Traces: `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-BODY-DOOR-043`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "IDLE_SILENT" as IDLE
  state "MANDATORY_HORN" as HORN
  state "ALARM_25_30S" as ALARM
  state "PED_GATED" as PED
  state "CHIRP_PULSE" as CHIRP
  state "SUPPRESSED" as SUP
  [*] --> IDLE
  IDLE --> HORN: "Switch or HornCmd priority 1"
  IDLE --> ALARM: "Armed intrusion priority 2"
  IDLE --> PED: "Speed-gated pedestrian request priority 3"
  IDLE --> CHIRP: "Confirmed lock and duty OK priority 4"
  HORN --> IDLE: "Request cleared"
  ALARM --> IDLE: "Timer expired or valid unset"
  PED --> IDLE: "Speed gate exited"
  CHIRP --> IDLE: "Pulse complete"
  ALARM --> HORN: "Mandatory horn preempts alarm"
  PED --> HORN: "Mandatory horn preempts pedestrian alert"
  CHIRP --> SUP: "Ajar veto or rejected lock"
  SUP --> IDLE: "Veto cleared"
```

Traces: `REQ-HRN-FN-002`, `REQ-HRN-FN-003`, `REQ-HRN-SF-003`.

#### 5.2.5 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `HornCmd`, `ChirpReq`, `AlarmAudibleReq`, `PedestrianAlertReq`, `LockState`, `VehicleSpeed`, `PowerModeState` via RTE; hardwired horn switch; NVM market coding. |
| **Outputs** | `AcousticDriveReq`, `ActiveAlertSource`, `AlarmOpticalReq`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; preemption evaluated every cycle; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Priority table, alarm audible window 25–30 s [Ref 4], chirp pulse length/duty, pedestrian speed gate per UN R138 / FMVSS 141 [Ref 6, Ref 7]. |
| **Failure modes / DTC / UDS** | Missing E2E `U0140`; SecOC reject `U0100`; alarm timer overrun `B2221-06` *(illustrative)*; read via `0x19`, coding via `0x2E` behind `0x27`/`0x29`. |

### 5.3 `SWC-BD-HORN-DIAG` — Communication Gateway and Diagnostics

**Responsibility.** Validate SecOC/E2EXf status, gateway UDS/UDSonLIN diagnostics, manage Dem/NvM and forward security events without exporting key material. Implements `SWE3-HRN-001`, **Implements**: `ARCH-HRN-001`, **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDUs and SOME/IP requests"] --> SEC["SecOC verify and E2EXf inverse"]
  SEC --> ROUTE["Signal and diagnostic router"]
  LIN["LIN 2.2A 0x3C and 0x3D"] --> ROUTE
  ROUTE --> ARB["ALERT-ARB and DRIVE ports"]
  DCM["Dcm UDS L5 to L7"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> ROUTE
  ROUTE --> DEM["Dem and FiM"]
  DEM --> NVM["NvM CRC-checked dataset"]
  ROUTE --> SYSEC["ECU-SY-SEC security event"]
```

Traces: `REQ-HRN-DI-001`, `REQ-HRN-DI-002`, `REQ-HRN-SE-001`..`003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> AUTH["Protected write authenticated 0x27 or 0x29"]
  AUTH -->|"No"| DENY["Reject NRC 0x33 and log security event"]
  AUTH -->|"Yes"| SEC["SecOC MAC freshness and E2E OK"]
  SEC -->|"No"| DROP["Drop PDU, Dem comm fault, network outputs silent"]
  SEC -->|"Yes"| NAD["LIN NAD and schedule healthy"]
  NAD -->|"No"| LIMP["LIMP_GW, mandatory switch horn retained"]
  NAD -->|"Yes"| OK["Route acoustic requests and diagnostics normally"]
```

Traces: `REQ-HRN-SE-001`, `REQ-HRN-DI-002`, `REQ-HRN-SF-003`.

#### 5.3.3 Interaction sequence (UDSonLIN and secured output test)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TEST
  participant "SWC-BD-HORN-DIAG" as DIAG
  participant "Dcm and Dem" as DEM
  participant "LIN Alert Node" as NODE
  TEST->>DIAG: "UDS 0x10 extendedDiagnosticSession"
  DIAG->>DEM: "Security event and session log"
  TEST->>DIAG: "UDS 0x29 Authentication"
  DIAG-->>TEST: "Authentication OK"
  TEST->>DIAG: "UDS 0x2F OutputControl horn test"
  DIAG->>NODE: "UDSonLIN 0x3C NAD or local output"
  NODE-->>DIAG: "UDSonLIN 0x3D classic checksum"
  TEST->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>TEST: "DTC and snapshot voltage current alarm state"
```

Traces: `REQ-HRN-DI-001`, `REQ-HRN-DI-002`, `REQ-HRN-SE-002`.

#### 5.3.4 Interface, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs, SOME/IP requests, UDS frames, LIN `0x3D` responses, SecOC/E2EXf status codes. |
| **Outputs** | Validated RTE signals, UDSonLIN `0x3C` requests, `Dem`/`NvM` updates, `ECU-SY-SEC` events. |
| **Scheduling** | 10 ms cyclic runnable in QM/security partition; UDS timing P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 12]. |
| **Calibration** | NAD/LDF table, SD TTL *(3 s assumption)*, SecOC freshness sync, diagnostic session timeouts [Ref 15, Ref 16]. |
| **Failure modes / DTC / UDS** | LIN starvation / NAD collision `B2221-07` *(illustrative)*; SecOC replay `U0100`; `0x19`/`0x14`/`0x2F`/`0x31`, UDSonLIN `0x3C`/`0x3D`. |

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Relay weld / stuck closed | Command OFF with residual current and contact feedback | Independent hardware cut-off, remaining alarm aspects active | `B2221-01` | `0x19`, `0x14`, `0x31` self-test | `REQ-HRN-EN-003`, `REQ-HRN-SF-002` |
| Horn coil open / short to ground or battery | Current-sense window and output diagnostics | De-energise affected output, independent alarm path retained | `B1A50-13`, `B2221-02`, `B2221-03` | `0x19`, `0x2F` output test | `REQ-HRN-FN-001`, `REQ-HRN-DI-003` |
| Overcurrent / thermal overload | Hardware comparator + junction model | Cut back chirp duty, mandatory horn within thermal envelope | `B2221-04` | `0x22` temperature DID | `REQ-HRN-EN-003` |
| CAN FD / SOME/IP timeout | Sequence counter + SD TTL | Network-commanded outputs silent, hardwired horn switch retained | `U0140` | `0x19`, `0x22` | `REQ-HRN-SF-003`, `REQ-HRN-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Drop PDU, log security event | `U0100` | `0x19`, `0x27`/`0x29` gate for writes | `REQ-HRN-SE-001`, `REQ-HRN-SE-002` |
| LIN schedule starvation / NAD collision | Commander schedule watchdog | `LIMP_GW`, mandatory switch horn unaffected | `B2221-07` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-HRN-DI-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-HORN` as one canonical entry, but D4 reality analysis resolves horn/alarm actuation across the front ZCU high-side outputs, LIN alert nodes and the body-control aggregate [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. The mandatory horn path must not be modelled as a pure CAN FD command through `HPC-CENTRAL`; a local hardwired switch path is needed for regulatory availability *(assumption)*.
- **UN R28 type-approval boundary.** UN R28 governs audible warning devices (dual-tone horn sound pressure and frequency requirements for type approval) and is the normative anchor for `ECU-BD-HORN` [Ref 1, Ref 21]. Numeric acoustic limits are intentionally **not asserted** here: exact dB(A) and frequency-band limits vary by vehicle category and amendment series and must be read from the current consolidated UN R28 text plus the homologation certificate before type-approval use. `ECU-BD-HORN` specifies the control/arbitration/supervision V-cycle, not an acoustic certification claim.
- **UN R116 alarm circuit independence.** UN R116 paragraphs 6.3.1.1, 6.3.2.2, 6.3.3.2 and 6.2.8 define audible warning 25–30 s, optical warning 25 s to 5 min and the requirement that shorting one warning circuit must not disable the other alarm aspects [Ref 2, Ref 3, Ref 4]. The horn function therefore shares arbitration with, but keeps independent output drive from, the indicator/interior-lamp alarm paths.
- **UN R21 anti-pinch not applicable.** UN R21 para 5.8.3.1 / FMVSS 118 govern power-operated window and roof anti-pinch reversal (100 N, 4–200 mm) [Ref 5]. These clauses do **not** apply to horn actuation; the horn dossier applies UN R28 and UN R116 instead, and records this as an explicit scope boundary against the brief's D4-wide regulatory checklist.
- **Pedestrian-alert regime separation.** A quiet-road-vehicle acoustic pedestrian alert is governed by UN R138 / FMVSS 141 with speed-gated waveforms and separate type approval, not UN R28 [Ref 6, Ref 7]. Sharing an actuator or an `ECU-BD-HORN` arbitration SWC is a packaging choice that requires separate acoustic validation and priority interlocks so AVAS never blocks the mandatory horn.
- **UN R10 07-series EMC split.** ISO 16750-2:2023 and LV 124 Part I cover electrical loads and closed-circuit current, not EMC [Ref 17, Ref 18]. Emissions and immunity must be qualified under UN R10 07 series (30 V/m over >90% of 20–2000 MHz with 25 V/m minimum; 10 V/m over >90% of 2000–6000 MHz with 8 V/m minimum for vehicle/ALSES methods) plus CISPR 25 [Ref 7, Ref 19]. Spurious horn actuation under RF injection is a specific failure criterion.
- **UDS service-number precision.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026; UDSonLIN `0x3C`/`0x3D` always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 12, Ref 13, Ref 15, Ref 16].
- **Quiescent-current tension.** LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 18] conflicts with the D4 domain page's < 5 mA per front ZCU *(assumption)* unless an OEM closed-circuit-current exemption exists; this remains an open calibration conflict.
- **Open calibration ledger.** Confirm HARA/ASIL for horn availability and relay weld; horn activation latency and alarm duration tolerances; UN R28 acoustic type-approval certificate and market amendment series; UN R116 siren/horn/indicator circuit independence test; UN R138 / FMVSS 141 AVAS boundary and speed gate; LV 124 E-19 exemption vs per-ZCU budget; LDF schedule, NAD assignments and LIN timeouts; SecOC freshness sync and key provisioning; production DID/RID/DTC numbers; UN R10 07-series EMC matrix; 24 V code E variant qualification.

---

## References

1. UNECE. [UNECE WP.29 vehicle regulations portal (UN Regulation No. 28 — audible warning devices and motor vehicle audible signals)](https://unece.org/transport/vehicle-regulations) (accessed 2026-12-26).
2. UNECE. [UN Regulation No. 116 Rev.1, protection of motor vehicles against unauthorized use](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) and [UN R116 Amendment 1, paragraph 8.3.1.1](https://unece.org/sites/default/files/2024-05/R116r1am1e.pdf) (accessed 2026-12-26).
3. UNECE. [UN R116 Amendment 6 (paragraph 1.9 radio-frequency exclusion)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2019/E-ECE-324-Rev.2-Add.115-Amend.6.pdf) and [Transport Canada immobilizer and UN R97/R116/R162 background](https://tc.canada.ca/en/corporate-services/consultations/updating-canada-s-theft-protection-options-new-vehicles/background-vehicle-immobilizers) (accessed 2026-12-26).
4. Vehicle regulation reference. [UN R116 paragraphs 6.2.1, 6.2.8, 6.3, 7.3 alarm signal durations and circuit independence](https://vehicleregulation.com/regulations/un-r116/) (accessed 2026-12-26).
5. UNECE / eCFR. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).
6. UNECE. [UN Regulation No. 138 — Quiet road transport vehicles (pedestrian alerting)](https://unece.org/transport/vehicle-regulations) (accessed 2026-12-26).
7. eCFR / UNECE / EUR-Lex. [49 CFR 571.141 — FMVSS No. 141 pedestrian safety exterior sound](https://www.ecfr.gov/current/title-49/section-571.141), [UN Regulation No. 10, 07 series (EUR-Lex 2026/2583)](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) and [UN R10 07 series, R10r6am4e](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 concept phase](https://www.iso.org/standard/68385.html) (accessed 2026-12-26).
9. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR standards portal (R26-11 baseline)](https://www.autosar.org/standards/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
11. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [AUTOSAR_FO_PRS_E2EProtocol, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
12. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
13. ISO. [ISO/SAE 21434:2021 — Cybersecurity engineering](https://www.iso.org/standard/70918.html) and [ISO 21448:2022 — Safety of the intended functionality](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).
14. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
15. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
16. ISO / UDSonLIN reference. [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf), [ISO 17987-4:2025 — LIN EPL](https://www.iso.org/standard/85128.html) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
17. ISO. [ISO 16750-2:2023 — electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
18. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-19 and E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
19. UNECE. [WP.29-2024/90 EMC test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) (accessed 2026-12-26).
20. Body diagnostics catalogue. [DTC catalogue (`B1A50-13` alarm siren/horn circuit open)](../../02-domains/body/07-diagnostics/dtc-catalogue.md) (accessed 2026-12-26).
21. UNECE. [UN Regulation No. 155 (Cyber security and cyber security management system)](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md).

