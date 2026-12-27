# ECU-BD-BCM ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

# ECU-BD-BCM — Body Control Module / Zonal Body I/O: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-BCM` · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-21`, hosted in `ZCU-FL` / `ZCU-RL`, `S32K3` SoC class, CAN FD + LIN + AUTOSAR CP, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B on this dossier is the catalogue allocation, not a certified rating; ISO 26262 ASIL attribution requires vehicle-level HARA [Ref 7, Ref 8]. DTC hex codes, NADs, signal cycles, dispatcher periods and current thresholds are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-BCM` is a **logical ECU function**, not a discrete metal box: it is the body-control aggregate partitioned across `ZCU-FL` (primary) and `ZCU-RL` (mirrored peer), owning vehicle-state and power-mode arbitration, central lock/alarm policy, lamp and low-power actuator drive with electronic fuse (eFuse) supervision, and CAN FD/LIN/Diagnostics gateway duties [D4 domain derivation](../domains/04-body-comfort-lighting.md) section 6. It consumes policy from `HPC-CENTRAL` over service-oriented Ethernet, actuates local high-side outputs and commands LIN responders (door modules, rain/light sensor, interior/ambient lighting, switch matrices), and keeps the safety-relevant escape path (crash unlock, compliant exterior lighting) independent of central compute availability.

1. **Boot and state reconstruction.** HSM-verified A/B slot selection boots an AUTOSAR Classic Platform (CP) R24-11 image. `SWC-BCM-PWRMODE` reconstructs last confirmed lock, alarm-armed and lamp states from CRC-checked double-buffered NVM; corrupt or absent NVM defaults to `AJAR_UNKNOWN`, alarm disarmed and lamps safe-off *(assumption)*.
2. **Wake qualification.** KL30-fed wake inputs (PEPS LF/UWB, local switch matrix, LIN responder wake, CAN FD partial networking) qualify in the system basis chip (SBC) before the MCU leaves sleep; `ECU-EN-PWR` / `ECU-EN-EFUSE` distribute power-mode and shed commands *(assumption)*.
3. **Authority and message validation.** CAN FD command I-PDUs are checked by AUTOSAR SecOC (MAC + freshness counter via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE) before delivery to SWCs [Ref 1, Ref 2, Ref 3]. Comfort authentication never blocks the independently E2E-monitored `CrashUnlockReq` from `ECU-CH-SRS` [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
4. **Power-mode arbitration.** `SWC-BCM-PWRMODE` arbitrates KL15, wake source, SOME/IP power mode, crank dip and crash escalation with fixed priority; on loss of `PowerModeState` it holds the last safe local state rather than transitioning to an unverified mode *(assumption)*.
5. **Lamp and actuator supervision.** `SWC-BCM-LAMP-EFUSE` drives high-side/eFuse channels with current-sense and temperature feedback, detects open load, short to ground/battery and overcurrent, and enforces thermal derating and hardware trip independence from software [Ref 5, Ref 6].
6. **Gateway and diagnostics.** `SWC-BCM-GW-DIAG` routes CAN FD ↔ LIN signal frames, performs UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` gatewaying to LIN responders over `0x3C`/`0x3D`, and gates protected writes behind `0x27` SecurityAccess / `0x29` Authentication [Ref 4, Ref 5, Ref 6, Ref 9].
7. **Safe-state and load shedding.** During cold-crank dip or thermal stress, comfort loads are shed before exterior lighting, PEPS wake and emergency unlock; on `ZCU-FL` heartbeat loss `ZCU-RL` enters `DEGRADED_ZONE` and takes over configurable non-safety loads [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.
8. **Service and update lifecycle.** DoIP/UDS diagnostic sessions and signed A/B image updates preserve lock state and fail-safe output defaults on rollback; security events are forwarded to `ECU-SY-SEC` without exposing key material *(assumption)*.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-BCM` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / not primary.** BCM owns ASIL-B *(illustrative)* body policy; local anti-pinch reversal and wiper stall cut-off stay in the ZCU I/O island with FHTI <= 200 ms *(illustrative)*, so no separate discrete edge ECU is created by BCM [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** CAN FD zone access, LIN 2.2A commander channels, high-side/eFuse lamp and lock outputs and local switch acquisition are physically hosted in `ZCU-FL` / `ZCU-RL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Vehicle access policy, welcome choreography and OTA campaign orchestration remain on `HPC-CENTRAL` / `HPC-HMI`; BCM executes authenticated commands and holds last safe state on timeout [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G4** | Redundancy, portability, failover across hardware | **Active.** `SWC-BCM-PWRMODE` and `SWC-BCM-GW-DIAG` are peer-mirrored on `ZCU-RL` with a configurable non-safety load takeover and crash-unlock bypass [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy body binaries may persist on the CAN FD trunk during phased migration; no new BCM function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary, `ZCU-RL` peer mirror; LIN responder clusters attached per variant topology *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with hardware security module, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim is made without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `WdgIf`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. Signal-to-service translation for SOME/IP power-mode requests follows the R24-11 E2EXf methodology [Ref 2]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless contract states otherwise), LIN 2.2A / ISO 17987 commander on 1–20 kbit/s, 1–8 data bytes, PID parity and classic/enhanced checksum; `0x3C` master request and `0x3D` slave response always use classic checksum [Ref 6, Ref 9]; 1000BASE-T1 + SOME/IP + SOME/IP-SD to `HPC-CENTRAL`, DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous (functional status A in active modes), 18 V / 60 min at `(Tmax - 20) °C` long-term overvoltage (status C minimum), 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage (status B minimum), load dump test A 79–101 V with `Ri` 0.5–4 Ω and `td` 40–400 ms or test B clamped 27/30/32/35 V per vehicle architecture [Ref 5]. LV 124 E-01 long-term overvoltage 17 V (+4 %, 0 %) / 60 min and E-02..E-23 electrical tests as OEM-derived [Ref 6]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 5]; LV 124 Part I 12 V limits do **not** transfer directly [Ref 6]. |
| **Quiescent / output current** | LV 124 E-19 closed-circuit target ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` and ≤ 0.2 mA above `+40 °C` for DUTs required to operate after Terminal 15 OFF [Ref 6]; E-22 electronic outputs withstand at least 3× nominal load for 30 min at `Tmax` without damage, with functional status C permitted where overload detection exists [Ref 6]. Per-output nominal currents (e.g. 0.5 A lamp, 10 A lock/relay group) are *(illustrative)* pending load list. |
| **Thermal / EMC** | Junction derate start at 110 °C and cut-back at 125 °C *(illustrative)*; ambient class and heat-sink budget *(assumption)*. ISO 16750-2 explicitly excludes EMC [Ref 5]; emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for crash-unlock, power-mode safety state and lighting availability; QM for comfort choreography; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 7]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-BCM` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2 front door lock channels; no rear-zone mirror; reduced ambient channel map; single-zone shed table | `SWC-BCM-LAMP-EFUSE` disables unused eFuse groups by NVM configuration gate; `SWC-BCM-PWRMODE` uses 2-door ajar veto |
| `VAR-PSUV-001` (premium SUV) | 4 powered door lock channels, tailgate latch supervision, extended interior/welcome lamp groups, 4-zone shed table | Full eFuse group map; peer mirror takeover active on `ZCU-RL` |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced horn/load duty, cargo-area lamp group, simplified comfort and no sunroof | 24 V eFuse trip curve and ISO 16750-2 code E qualification; shed order prioritises lighting and access |

### 1.5 Diagram — logical and physical BCM topology

```mermaid
flowchart TD
  HPC["HPC-CENTRAL policy and HPC-HMI requests"] -->|"SOME/IP and SD over 1000BASE-T1"| GW["ZCU-FL backbone gateway"]
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD with independent E2E"| PWR["SWC-BCM-PWRMODE"]
  PWRMGR["ECU-EN-PWR and ECU-EN-EFUSE"] -->|"ShedCommand and power mode"| PWR
  GW --> CAN["CAN FD zone bus"]
  GW --> PWR
  CAN --> LIN["SWC-BCM-GW-DIAG"]
  LIN -->|"LIN 2.2A commander 0x3C and 0x3D"| DCM["ECU-BD-DCM-FL FR RL RR"]
  LIN --> RLS["ECU-BD-RLS"]
  LIN --> IL["ECU-BD-IL and ECU-BD-AMB"]
  PWR -->|"VehicleState and PowerMode"| LAMP["SWC-BCM-LAMP-EFUSE"]
  PWR -->|"LockPolicy and CrashUnlock"| LIN
  LAMP --> EFUSE["High-side eFuse groups and current sense"]
  EFUSE --> OUT["Exterior lamps, lock actuators, horn and interior lamps"]
  LAMP -->|"Dem event"| DIAG["Dcm and Dem"]
  LIN --> DIAG
  PWR -->|"WdgM alive"| SBC["SBC independent watchdog and hardware cut-off"]
  DIAG --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BCM-FN-001`..`003`, `REQ-BD-IF-001`..`004`, `REQ-BD-CF-001`.

### 1.6 Diagram — AUTOSAR CP R24-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BCM-LAMP-EFUSE"]
    A2["SWC-BCM-PWRMODE"]
    A3["SWC-BCM-GW-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["RTE E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with CanTp and LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["eFuse drivers and SBC watchdog"]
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
  C4 --> S1
  C3 --> M2
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-BCM-SW-001`..`003`, `REQ-BD-SE-002`; SecOC PduR/CSM integration and RTE-invoked E2EXf per [Ref 2, Ref 3].

---

## 2. Use-Case Catalogue (8 `UC-BCM-*`)

All ASIL tags, budgets and debounce values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-BCM-01` | Walk-away locking with ajar veto | All fobs outside interior zone, all latch switches closed, SecOC freshness valid | `SWC-BCM-PWRMODE`, `SWC-BCM-GW-DIAG` | QM policy, ASIL A local veto | Lock command to all four door modules within 2 s *(illustrative)*; veto if any latch `AJAR` or `AJAR_UNKNOWN` | `UC-BD-01`, `REQ-BODY-DOOR-014`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` |
| `UC-BCM-02` | Crash unlock and emergency lighting | E2E-valid `CrashUnlockReq` from `ECU-CH-SRS` | `SWC-BCM-PWRMODE`, `SWC-BCM-LAMP-EFUSE` | ASIL-B escape path *(illustrative)* | Bypass comfort authentication, unlock latches, hazard/interior lamps ON, inhibit closing motion | `UC-BD-10`, `REQ-BD-FN-004` |
| `UC-BCM-03` | Power-mode distribution and wake arbitration | KL30 present; PEPS, local switch, LIN or CAN FD partial-networking wake | `SWC-BCM-PWRMODE` | QM / ASIL-B *(illustrative)* | Deterministic transition through `SLEEP`, `WAKE`, `ACCESS`, `RUN`; hold last safe state on SOME/IP timeout | `REQ-BD-IF-002`, `REQ-BD-EN-004` |
| `UC-BCM-04` | Cold-crank load shedding and recovery | ISO 16750-2 starting profile / `ShedCommand` | `SWC-BCM-PWRMODE`, `SWC-BCM-LAMP-EFUSE` | ASIL-B lighting retention *(illustrative)* | Shed seats, blower, ambient and sunroof first; retain PEPS wake, lock state and exterior lighting | `UC-BD-11`, `REQ-BD-EN-001`, `REQ-BD-EN-004` |
| `UC-BCM-05` | Lamp and low-power actuator drive with eFuse supervision | Authenticated lighting or lock command, output group enabled | `SWC-BCM-LAMP-EFUSE` | ASIL-B lighting availability *(illustrative)* | PWM/high-side drive with current and temperature supervision; derate or trip on fault, report Dem | `REQ-BODY-EXT-011`, `REQ-BD-SF-004` |
| `UC-BCM-06` | Automatic exterior lamp fallback | `ECU-BD-RLS` LIN rain/lux frame lost or invalid | `SWC-BCM-LAMP-EFUSE`, `SWC-BCM-GW-DIAG` | ASIL-B *(illustrative)* | On LIN timeout *(illustrative 150 ms)* fall back to compliant low beam with manual switch retained | `UC-BD-04`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012` |
| `UC-BCM-07` | CAN FD ↔ LIN gateway and UDSonLIN diagnostics | Authorised tester via DoIP/CAN FD targets a LIN responder NAD | `SWC-BCM-GW-DIAG` | QM / security-critical | `0x3C`/`0x3D` gateway routing with segmentation, `0x27`/`0x29` gate for protected writes | `UC-BD-12`, `REQ-BD-DI-002`, `REQ-BD-SE-003` |
| `UC-BCM-08` | Alarm supervision, tamper and security event logging | Terminal 15 OFF, armed state, door/latch intrusion or SecOC MAC failure | `SWC-BCM-PWRMODE`, `SWC-BCM-GW-DIAG` | QM / ASIL-B *(illustrative)* | Horn/lamp alert *(illustrative)*, DTC snapshot, security event forwarded to `ECU-SY-SEC` | `REQ-BD-SE-004`, `REQ-BD-DI-003` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-BCM-*` IDs below are dossier-local derivations that **trace to** (never replace) the canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-FN-001` | SYS.1 | On `CrashUnlockReq` with valid independent E2E check, the BCM shall bypass comfort authentication, command all latch unlocks, enable hazard and interior lamps and inhibit all closing motion within the safety FTTI *(illustrative 200 ms)*. | Post-crash escape and visibility dominate comfort policy. | ASIL-B *(illustrative)* | `REQ-BD-FN-004`, `REQ-BD-IF-004`, `UC-BD-10` | HIL crash fault injection and vehicle escape test | `UC-BCM-02` |
| `REQ-BCM-FN-002` | SWE.1 | Walk-away locking shall be suppressed whenever any latch reports `AJAR` or `AJAR_UNKNOWN`, or a key remains localised inside the interior zone; confirmed lock state shall be reported over CAN FD. | Prevent lock-in and lock-on-ajar. | QM / P1 (local veto ASIL A *(illustrative)*) | `REQ-BODY-DOOR-014`, `REQ-BD-FN-001`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | HIL veto matrix with forced `AJAR_UNKNOWN` | `UC-BCM-01` |
| `REQ-BCM-FN-003` | SWE.1 | On loss of automatic lux/rain LIN frames or an open/short lamp output, the BCM shall command a compliant exterior lighting fallback and report a Dem event without disabling manual lamp control. | Preserve legal visibility under single faults. | ASIL-B *(illustrative)* | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BD-FN-003`, `UC-BD-04` | Bench lamp fault injection and HIL LIN timeout | `UC-BCM-05`, `UC-BCM-06` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-PT-001` | SYS.2 | Crash-unlock command issuance from E2E-valid receipt shall complete within 50 ms *(illustrative)* and the end-to-end escape path within FTTI <= 200 ms *(illustrative)*, with no dependence on `HPC-CENTRAL` or 1000BASE-T1 availability. | Bound the safety reaction inside the ZCU I/O island. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002`, `HAZ-BD-001` | HIL worst-case latency measurement with Ethernet severed | `UC-BCM-02` |
| `REQ-BCM-PT-002` | SWE.2 | `SWC-BCM-LAMP-EFUSE` shall run in a 5 ms cyclic task, `SWC-BCM-PWRMODE` in a 10 ms task, and `SWC-BCM-GW-DIAG` gateway in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN 2.2A commander schedules run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6, Ref 9]. | Deterministic isolation of safety-relevant tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET measurement on target and schedule-table audit | `UC-BCM-03`, `UC-BCM-05` |
| `REQ-BCM-PT-003` | NFR | BCM-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable Terminal 30 supply [Ref 6]; per-ZCU allocation < 5 mA front-left *(assumption)* shall be reconciled against that limit. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 closed-circuit bench measurement over 12 h | `UC-BCM-08` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-SF-001` | SYS.1 | Safety Goal: preserve emergency unlock, legal exterior lighting and safe power-mode state under single-point faults in the body control aggregate; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*. | ISO 26262 concept-phase safety goal derived from severity, exposure and controllability [Ref 7, Ref 8]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA review and FTA/FMEA sign-off | `UC-BCM-02`, `UC-BCM-05` |
| `REQ-BCM-SF-002` | SYS.2 | TSR: safety-relevant lock/lamp enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = lamps compliant low / unlock permitted / outputs off. | Detect systematic and random faults; ensure freedom from interference with QM comfort runnables per ISO 26262-9 coexistence rules [Ref 8]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on CRC, counter, dual-word and watchdog | `UC-BCM-01`, `UC-BCM-02` |
| `REQ-BCM-SF-003` | SWE.1 | SSR: an absent heartbeat shall **not** assert crash unlock, and a `ShedCommand` shall never shed PEPS wake, confirmed lock state or emergency unlock; E2E/SecOC rejection shall hold last safe state and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-EN-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-BCM-02`, `UC-BCM-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-SE-001` | SYS.2 | CAN FD lock, power-mode and lighting command I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Authenticity and freshness of actor commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-BCM-01` |
| `REQ-BCM-SE-002` | SWE.1 | Protected diagnostic writes to eFuse trip curves, shed order and lamp calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 4, Ref 5]. | Block unauthorised calibration and downgrade. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass test and signed-rollback test | `UC-BCM-07` |
| `REQ-BCM-SE-003` | SWE.2 | The gateway shall reject unauthenticated DoIP routing activation, duplicate LIN NAD responses and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-BCM-07`, `UC-BCM-08` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-DI-001` | SYS.2 | The BCM shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` handling OSI layers 5–7 and `Dem` storing events and snapshots; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 5, Ref 9]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-BCM-07` |
| `REQ-BCM-DI-002` | SWE.2 | LIN responders shall be reachable via UDSonLIN segmented transport on `0x3C` master request / `0x3D` slave response with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the BCM gateway shall detect schedule starvation [Ref 6, Ref 9]. | Reach door, sensor and lighting slaves. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-BCM-07` |
| `REQ-BCM-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, ambient/junction temperature, output current, LIN node state and SecOC/E2E failure counters; `0x31` RoutineControl shall cover eFuse self-test and lamp calibration with checksummed NVM result *(DTC hex codes illustrative)* [Ref 4, Ref 5]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-BCM-05`, `UC-BCM-08` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent outputs at a configuration gate rather than by unconditional software branching; invalid CRC defaults to safe coding. | One binary across variants, deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-BCM-03`, `UC-BCM-05` |
| `REQ-BCM-CF-002` | SWE.2 | LIN Description Files (LDF), NAD tables, schedule tables and eFuse trip curves shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 6, Ref 9]. | Avoid frame collision and calibration drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule timing trace | `UC-BCM-07` |
| `REQ-BCM-CF-003` | SWE.3 | Market coding shall select UN R48 / UN R21 or FMVSS 101/118 telltale and lamp-fallback policy by data, without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 5]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-BCM-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` protection via RTE [Ref 2] and SecOC MAC + freshness value on lock, power-mode and lighting commands [Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-BCM-01`, `UC-BCM-02` |
| `REQ-BCM-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for diagnostic frames `0x3C`/`0x3D`; safety-relevant motion/lock frames add a payload counter *(illustrative)* [Ref 6, Ref 9]. | Detect corrupted or stale LIN data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-BCM-01`, `UC-BCM-07` |
| `REQ-BCM-IF-003` | SWE.1 | `PowerModeState` and `ShedCommand` over SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe local state; `CrashUnlockReq` carries independent E2E and top priority. | Preserve safe state on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-BCM-02`, `UC-BCM-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B as specified by the vehicle electrical architecture; 24 V variant uses code E 10–32 V [Ref 5]. | Electrical stress survival without unsafe output state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-BCM-04` |
| `REQ-BCM-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 6]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 5]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-BCM-05` |
| `REQ-BCM-EN-003` | HWE | eFuse and lamp drivers shall derate output current on junction-temperature rise and cut back to a compliant lighting state before thermal shutdown *(derate threshold 110 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 6]. | Prevent thermal damage and sudden lighting loss. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and eFuse trip measurement | `UC-BCM-04`, `UC-BCM-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-BCM-001` | Body-control domain intent: access policy, legal lighting, crash escape, power-mode/load shedding, parked-current and diagnostic service across `VAR-*` | `ATP-BCM-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance of body functions | `REQ-BCM-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-BCM-001` | Vehicle functional and safety goals: 2 s walk-away *(illustrative)*, crash unlock and emergency lighting, <= 100 N pinch upstream [Ref 10], compliant lighting fallback | `ATP-BCM-002` (Vehicle Acceptance) | HARA validation, track test, UN R48 / UN R21 / FMVSS 118 witness [Ref 10] | `REQ-BCM-FN-001`, `REQ-BCM-SF-001`, `REQ-BODY-DOOR-014` | **Status**: Approved |
| `SYS.2` | `SYS2-BCM-001` | Allocation to `ZCU-FL` / `ZCU-RL`, CAN FD + LIN + 1000BASE-T1, TSRs, FTTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G4 gates | `STP-BCM-001` (System Test Plan) | HIL network fault injection, FTTI timing, zone failover, cold-crank dips | `REQ-BCM-PT-001`, `REQ-BCM-SF-002`, `REQ-BCM-IF-001` | **Status**: Approved |
| `HWE` | `HWE-BCM-001` | High-side/eFuse groups, current and temperature sensing, LIN/CAN FD transceivers, SBC watchdog and hardware cut-off, ISO 16750-2 / LV 124 limits | `STP-BCM-002` (Hardware Integration Test) | Bench electrical stress, short circuit, E-19/E-22, thermal derate | `REQ-BCM-EN-001`..`003`, `REQ-BD-SF-004` | **Status**: Approved |
| `SWE.1` | `SWE1-BCM-001` | Software safety and security requirements: dual-inverted enables, E2E checks, SecOC rejection, crash dominance, shed priority, Dem reporting, FFI | `ITP-BCM-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-BCM-SF-003`, `REQ-BCM-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-BCM-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-BCM-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-BCM-PT-002`, `REQ-BCM-DI-002`, `REQ-BCM-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-BCM-001` | Module/detailed design: per-SWC state machines, arbitration tables, eFuse debounce/plausibility, bounded loop and error return codes | `UTP-BCM-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-BCM-DI-003`, `REQ-BCM-CF-003`, `REQ-BCM-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-BCM-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-BCM-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-BCM-SF-002`, `REQ-BCM-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-BCM-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-BCM-001`/`002`, `HAZ-BCM-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-BCM-001`, `STP-BCM-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-BCM-001` | HARA / FTA / FMEA for crash unlock, lighting, power mode, eFuse | Feeds `SYS1-BCM-001` Safety Goal and `SYS2-BCM-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-BCM-001`, `ITP-BCM-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-BCM-001`, `UTP-BCM-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-BCM-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — global power-mode, crash and cold-crank interaction

```mermaid
sequenceDiagram
  participant "Tester or HPC" as HPC
  participant "ECU-CH-SRS" as SRS
  participant "ECU-EN-PWR" as PWRMGR
  participant "SWC-BCM-PWRMODE" as PM
  participant "SWC-BCM-LAMP-EFUSE" as LAMP
  participant "SWC-BCM-GW-DIAG" as GW
  participant "Dem and Dcm" as DEM
  HPC->>GW: "PowerModeState SOME/IP with sequence counter"
  GW->>PM: "Validated PowerMode via RTE"
  PM->>LAMP: "VehicleState RUN and lamp enable"
  PWRMGR->>PM: "ShedCommand cold crank"
  PM->>LAMP: "Shed comfort groups, keep exterior lighting"
  LAMP->>DEM: "Dem event if eFuse group trips"
  SRS->>GW: "CrashUnlockReq CAN FD with E2E"
  GW->>PM: "E2E OK, top priority"
  PM->>LAMP: "Hazard and interior lamps ON"
  PM->>GW: "UnlockPolicy to LIN door responders"
  GW->>DEM: "Snapshot battery voltage and lock state"
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-004`, `REQ-BCM-SF-003`, `REQ-BCM-EN-001`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-BCM-LAMP-EFUSE` | `SWC-BD-DIAG` + lamp/actuator driver partition of `ECU-BD-BCM` | ASIL-B | Lamp and low-power actuator drive, eFuse supervision, open/short load, thermal derate |
| `SWC-BCM-PWRMODE` | `SWC-BD-PWRMODE`, `SWC-BD-CENTLOCK`, `SWC-BD-ALARM` | ASIL-B | Vehicle-state and power-mode arbitration, central lock/alarm policy, crash override, load shedding |
| `SWC-BCM-GW-DIAG` | `SWC-BD-DIAG` | QM / security-critical | CAN FD ↔ LIN gateway, SecOC/E2EXf status aggregation, UDS / UDSonLIN diagnostics |

---

### 5.1 `SWC-BCM-LAMP-EFUSE` — Lamp / Actuator Driver and eFuse Supervision

**Responsibility.** Convert validated `LampCmd`, `LockActuatorCmd` and `CrashLampReq` into high-side/PWM outputs with eFuse current and temperature supervision. Safety-relevant outputs use dual-inverted enables and hardware cut-off independent of MCU software [Ref 5, Ref 6].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["LampCmd and CrashLampReq from PWRMODE"] --> E2E["RTE E2EXf check"]
  IN2["LockActuatorCmd from GW-DIAG"] --> E2E
  SENS["ADC current sense and die temperature"] --> SUP["eFuse supervisor"]
  CFG["NVM eFuse trip curves and variant map"] --> SUP
  E2E --> DRV["Output arbitration and dual-inverted enable"]
  SUP --> DRV
  DRV --> HS["High-side and PWM pre-driver"]
  HS --> LOAD["Exterior lamps, interior lamps and lock actuators"]
  SUP --> FAULT["Fault classifier and derate controller"]
  FAULT --> DEM["Dem event reporting"]
  FAULT --> DRV
  WDG["SBC independent watchdog"] --> HS
```

Traces: `REQ-BCM-FN-003`, `REQ-BCM-SF-002`, `REQ-BCM-EN-003`.

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms runnable entry"] --> CFGOK["Variant and NVM CRC valid"]
  CFGOK -->|"No"| SAFE["Safe-off and Dem NVM fault"]
  CFGOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK"]
  E2EOK -->|"No"| HOLD["Hold last safe state and Dem E2E fault"]
  E2EOK -->|"Yes"| TRIP["eFuse current above trip threshold"]
  TRIP -->|"Yes"| CUT["Hardware cut-off and Dem overcurrent"]
  TRIP -->|"No"| SHORT["Short-to-ground or open-load signature"]
  SHORT -->|"Yes"| REPORT["Classify fault, latch DTC, disable group"]
  SHORT -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate, lighting compliance check"]
  TEMP -->|"No"| DRIVE["Apply dual-inverted enable and drive output"]
  DERATE --> CONF["Read back current and output status"]
  DRIVE --> CONF
  CONF --> END["Publish output status to PWRMODE and GW-DIAG"]
```

Traces: `REQ-BCM-FN-003`, `REQ-BCM-DI-003`, `REQ-BCM-EN-003`; current and temperature thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (lamp fault and diagnostic readback)

```mermaid
sequenceDiagram
  participant "SWC-BCM-PWRMODE" as PM
  participant "SWC-BCM-LAMP-EFUSE" as LAMP
  participant "ADC and eFuse" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  PM->>LAMP: "LampCmd low beam ON with E2E"
  LAMP->>HW: "Dual-inverted enable and PWM"
  HW-->>LAMP: "Current sense and temperature"
  HW-->>LAMP: "Overcurrent trip on group 2"
  LAMP->>HW: "Hardware cut-off group 2"
  LAMP->>DEM: "Dem_SetEventStatus overcurrent with snapshot"
  DCM->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>DCM: "DTC and snapshot voltage temperature current"
  LAMP-->>PM: "LampStatus degraded compliant fallback"
```

Traces: `REQ-BCM-DI-001`, `REQ-BCM-DI-003`, `REQ-BCM-SF-002`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "LAMP_OFF" as LAMP_OFF
  state "DRIVE" as DRIVE
  state "CURRENT_LIMIT" as CURRENT_LIMIT
  state "THERMAL_DERATE" as THERMAL_DERATE
  state "EFUSE_TRIP" as EFUSE_TRIP
  state "SAFE_FALLBACK" as SAFE_FALLBACK
  [*] --> LAMP_OFF
  LAMP_OFF --> DRIVE: "E2E OK and enable valid"
  DRIVE --> THERMAL_DERATE: "Junction above derate threshold"
  DRIVE --> CURRENT_LIMIT: "Current above soft limit"
  DRIVE --> EFUSE_TRIP: "Hardware comparator trip"
  THERMAL_DERATE --> DRIVE: "Temperature recovered"
  CURRENT_LIMIT --> DRIVE: "Current normal for 2 cycles"
  EFUSE_TRIP --> SAFE_FALLBACK: "Dem stored and ignition cycle or 0x14 clear"
  SAFE_FALLBACK --> DRIVE: "Root cause cleared and calibrated retry"
  DRIVE --> LAMP_OFF: "Command OFF"
  EFUSE_TRIP --> SAFE_FALLBACK: "CrashLampReq overrides non-faulted groups"
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-003`, `REQ-BCM-EN-003`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `LampCmd`, `CrashLampReq`, `LockActuatorCmd`, `ShedCommand` via RTE; `PowerModeState`; ADC current/temperature; NVM eFuse curves; `E2EXf` return code. |
| **Outputs** | `LampStatus`, `OutputFaultBitmap`, `Dem` events, high-side/PWM command to pre-driver, dual-inverted safety word to SBC cut-off logic. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; immediate interrupt path for eFuse comparator hardware cut-off;WCET <= 30 % of period *(illustrative)* [Ref 1, Ref 8]. |
| **Calibration** | Per-channel nominal current, soft limit, eFuse trip curve, derate start/cut-off temperature, open-load detection window and debounce *(illustrative)*; CRC-protected NVM dataset selected by `VAR-*` [Ref 6]. |
| **Failure modes / DTC / UDS** | Open load `B2215-01` *(illustrative)*; short to ground `B2215-02` *(illustrative)*; short to battery / overcurrent `B2215-03` *(illustrative)*; thermal cut-back `B2215-04` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` RoutineControl [Ref 4, Ref 5, Ref 9]. |

---

### 5.2 `SWC-BCM-PWRMODE` — Vehicle State and Power-Mode Arbitration

**Responsibility.** Arbitrate wake and power modes, distribute `VehicleState` and `ShedCommand` to body consumers, execute central lock/alarm policy and guarantee crash-unlock dominance over comfort authentication [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  W1["KL15 and PEPS wake"] --> ARB["Priority arbiter"]
  W2["SOME/IP PowerModeState"] --> SEC["SecOC and E2E status"]
  W3["CAN FD ShedCommand"] --> SEC
  W4["ECU-CH-SRS CrashUnlockReq"] --> E2EC["Independent E2E monitor"]
  SEC --> ARB
  E2EC --> ARB
  NVM["Double-buffered NVM lock and armed state"] --> ARB
  ARB --> VST["VehicleState and PowerMode publisher"]
  ARB --> LOCK["Central lock and ajar veto policy"]
  ARB --> ALARM["Alarm supervision and tamper latch"]
  LOCK --> GW["To SWC-BCM-GW-DIAG and door responders"]
  ALARM --> DEM["Dem and security event log"]
  ARB --> LAMP["To SWC-BCM-LAMP-EFUSE"]
  ARB --> WDG["WdgM alive and safe-state latch"]
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-002`, `REQ-BCM-SF-003`, `REQ-BCM-IF-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  ENTRY["10 ms arbitration runnable"] --> CRASH["CrashUnlockReq E2E valid"]
  CRASH -->|"Yes"| ESCAPE["CRASH_ESCAPE: unlock all, lamps ON, inhibit close"]
  CRASH -->|"No"| FRESH["SecOC and E2E on power and shed commands OK"]
  FRESH -->|"No"| LASTSAFE["Hold last safe local state and Dem timeout"]
  FRESH -->|"Yes"| SHED["ShedCommand active or supply below crank threshold"]
  SHED -->|"Yes"| PRIO["Drop comfort loads only, retain lighting and PEPS"]
  SHED -->|"No"| KL15["KL15 ON or authenticated RUN"]
  KL15 -->|"Yes"| RUN["RUN mode publish"]
  KL15 -->|"No"| WAKE["Qualified wake source present"]
  WAKE -->|"Yes"| ACCESS["ACCESS mode, check walk-away preconditions"]
  WAKE -->|"No"| SLEEP["Request sleep after debounce and NVM save"]
  ACCESS --> AJAR["All latches closed and no fob inside"]
  AJAR -->|"No"| VETO["VETO_AJAR: suppress lock, report status"]
  AJAR -->|"Yes"| LOCKCMD["Issue locked command and confirm two cycles"]
```

Traces: `REQ-BCM-FN-002`, `REQ-BCM-FN-004`, `REQ-BCM-SF-003`, `REQ-BCM-PT-003`.

#### 5.2.3 Interaction sequence (walk-away, crank and crash priority)

```mermaid
sequenceDiagram
  participant "ECU-BD-PEPS" as PEPS
  participant "ECU-BD-DCM-FL" as DCM
  participant "ECU-EN-PWR" as PWRMGR
  participant "ECU-CH-SRS" as SRS
  participant "SWC-BCM-PWRMODE" as PM
  participant "SWC-BCM-GW-DIAG" as GW
  participant "Dem" as DEM
  PEPS->>GW: "WalkAwayLockReq SecOC MAC and freshness"
  GW->>PM: "Authenticated WalkAwayLockReq"
  PM->>GW: "LatchState query via LIN"
  GW-->>PM: "One latch AJAR"
  PM->>DEM: "Dem ajar veto event"
  PM-->>GW: "VETO_AJAR, no lock command"
  PWRMGR->>PM: "ShedCommand cold crank"
  PM->>PM: "Enter CRANK_SHED, retain lighting and unlock"
  SRS->>GW: "CrashUnlockReq E2E valid"
  GW->>PM: "Crash priority override"
  PM->>GW: "UnlockPolicy to all door NADs"
  GW-->>PM: "Latch confirmation after two frames"
```

Traces: `REQ-BCM-FN-001`, `REQ-BCM-FN-002`, `REQ-BCM-IF-001`, `REQ-BCM-IF-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE" as WAKE
  state "ACCESS" as ACCESS
  state "RUN" as RUN
  state "CRANK_SHED" as CRANK_SHED
  state "CRASH_ESCAPE" as CRASH_ESCAPE
  state "DEGRADED_ZONE" as DEGRADED_ZONE
  [*] --> SLEEP
  SLEEP --> WAKE: "KL30 wake source qualified"
  WAKE --> ACCESS: "PEPS or local switch authenticated"
  WAKE --> RUN: "KL15 ON"
  ACCESS --> RUN: "Start request and immobiliser OK"
  RUN --> CRANK_SHED: "Supply dip or ShedCommand"
  CRANK_SHED --> RUN: "Supply recovered and state resync"
  RUN --> SLEEP: "KL15 OFF and sleep debounce elapsed"
  ACCESS --> SLEEP: "No wake for parked timeout"
  RUN --> CRASH_ESCAPE: "CrashUnlockReq E2E valid"
  ACCESS --> CRASH_ESCAPE: "CrashUnlockReq E2E valid"
  CRASH_ESCAPE --> DEGRADED_ZONE: "Crash latch cleared and peer mirror check"
  RUN --> DEGRADED_ZONE: "Peer ZCU heartbeat loss"
  DEGRADED_ZONE --> RUN: "Full zone authority restored"
```

Traces: `REQ-BCM-FN-004`, `REQ-BCM-PT-001`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | KL15/KL30 discrete, PEPS `WalkAwayLockReq`, `KeyAuthStatus`, door `LatchState` / `DoorAjar`, `ShedCommand`, `PowerModeState`, `CrashUnlockReq`, NVM lock/armed state. |
| **Outputs** | `VehicleState`, `PowerMode`, `LockPolicy`, `CrashEscapeActive`, `AlarmState`, `ShedAck`, `Dem` events, `WdgM` alive. |
| **Scheduling** | 10 ms cyclic runnable in ASIL-B partition; crash path event-triggered with priority above comfort runnables; FFI enforced by OS partition and timing budget *(assumption)* [Ref 1, Ref 8]. |
| **Calibration** | Walk-away confirmation window 2 s *(illustrative)*; switch/latch debounce 20 ms *(illustrative)*; crank voltage threshold *(illustrative, ISO 16750-2 starting profile reference [Ref 5])*; parked-current sleep delay *(assumption)*; shed priority table by `VAR-*` [Ref 6]. |
| **Failure modes / DTC / UDS** | SOME/IP power-mode timeout `U0140` *(illustrative)*; lost SRS heartbeat without crash assertion *(no spurious unlock)*; NVM CRC invalid `B2215-05` *(illustrative)*; SecOC freshness rollback `U0100` *(illustrative)*; alarm tamper `B2215-06` *(illustrative)*; read via `0x19`, clear via `0x14`, power-mode DID via `0x22` [Ref 4, Ref 5]. |

---

### 5.3 `SWC-BCM-GW-DIAG` — LIN / CAN Gateway and Diagnostics

**Responsibility.** Route CAN FD ↔ LIN signal frames with freshness/checksum validation, aggregate SecOC and E2EXf status for the other SWCs, and implement Dcm/Dem-backed diagnostic gatewaying including UDSonLIN `0x3C`/`0x3D` segmentation and security gating [Ref 2, Ref 3, Ref 4, Ref 5, Ref 6, Ref 9].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD PduR and CanIf"] --> SEC["SecOC verify MAC and freshness"]
  SEC --> ROUTE["PduR gateway routing table"]
  LIN["LIN 2.2A LinIf commander"] --> LDF["LDF schedule and NAD map"]
  LDF --> ROUTE
  ROUTE --> E2E["E2EXf and payload counter check"]
  E2E --> PORTS["RTE ports to PWRMODE and LAMP-EFUSE"]
  DIAG["Dcm UDS L5 to L7"] --> GATE["0x27 and 0x29 security gate"]
  GATE --> LINTP["LinTp 0x3C and 0x3D"]
  LINTP --> NAD["Responder NAD and segmented transport"]
  E2E --> DEM["Dem and FiM"]
  SEC --> DEM
  DEM --> DIAG
  NVM["NvM variant LDF and NAD table"] --> LDF
```

Traces: `REQ-BCM-DI-001`, `REQ-BCM-DI-002`, `REQ-BCM-SE-001`, `REQ-BCM-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  RX["I-PDU or diagnostic request received"] --> SECOK["SecOC MAC and freshness OK"]
  SECOK -->|"No"| DROP["Drop PDU, Dem security event, no RTE delivery"]
  SECOK -->|"Yes"| E2EOK["E2E CRC counter Data-ID OK"]
  E2EOK -->|"No"| STALE["Mark signal invalid, hold last safe state, Dem E2E"]
  E2EOK -->|"Yes"| ISUDS["Diagnostic service addressed to LIN responder"]
  ISUDS -->|"No"| ROUTE["Map to RTE ports and LIN schedule slots"]
  ISUDS -->|"Yes"| AUTH["Protected DID or routine requires 0x27 or 0x29"]
  AUTH -->|"Yes and not unlocked"| DENY["UDS negative response 0x33, Dem log"]
  AUTH -->|"No or authenticated"| SEG["Segmentation needed over 6-byte LIN SF"]
  SEG -->|"Yes"| MULTI["First Frame and Consecutive Frames on 0x3C and 0x3D"]
  SEG -->|"No"| SINGLE["Single Frame on 0x3C and 0x3D with classic checksum"]
  ROUTE --> STARVE["Schedule starvation or NAD collision"]
  STARVE -->|"Yes"| DEGRADE["LIMP_GW and Dem communication fault"]
  STARVE -->|"No"| OK["Gateway healthy"]
```

Traces: `REQ-BCM-DI-002`, `REQ-BCM-SE-001`, `REQ-BCM-SE-003`; 6-byte LIN single-frame limit per [Ref 9].

#### 5.3.3 Interaction sequence (UDSonLIN routed diagnostic write)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TEST
  participant "Dcm" as DCM
  participant "SWC-BCM-GW-DIAG" as GW
  participant "LinTp" as LINTP
  participant "LIN Responder NAD" as RESP
  participant "Dem" as DEM
  TEST->>DCM: "UDS 0x27 SecurityAccess seed request"
  DCM-->>TEST: "Seed"
  TEST->>DCM: "UDS 0x27 key"
  DCM-->>TEST: "Positive response, security level unlocked"
  TEST->>DCM: "UDS 0x2E WriteDataByIdentifier calibration"
  DCM->>GW: "Gateway request with target NAD"
  GW->>LINTP: "Segment 0x3C master request frames"
  LINTP->>RESP: "0x3C with NAD and classic checksum"
  RESP-->>LINTP: "0x3D slave response frames"
  LINTP-->>GW: "Reassembled UDS response"
  GW-->>DCM: "Forwarded positive response"
  GW->>DEM: "Dem calibration write and authentication event"
```

Traces: `REQ-BCM-DI-001`, `REQ-BCM-DI-002`, `REQ-BCM-SE-002`; `0x3C`/`0x3D` and checksum rules per [Ref 6, Ref 9].

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "GW_IDLE" as GW_IDLE
  state "ROUTING" as ROUTING
  state "DIAG_SESSION" as DIAG_SESSION
  state "AUTH_PENDING" as AUTH_PENDING
  state "LIMP_GW" as LIMP_GW
  state "BUS_OFF" as BUS_OFF
  [*] --> GW_IDLE
  GW_IDLE --> ROUTING: "PowerMode RUN and schedule active"
  ROUTING --> DIAG_SESSION: "UDS 0x10 diagnostic session"
  DIAG_SESSION --> AUTH_PENDING: "Protected 0x2E or 0x31 request"
  AUTH_PENDING --> DIAG_SESSION: "0x27 or 0x29 positive response"
  AUTH_PENDING --> DIAG_SESSION: "Negative 0x33 and Dem security event"
  DIAG_SESSION --> ROUTING: "S3Server timeout or 0x10 default session"
  ROUTING --> LIMP_GW: "Schedule starvation or E2E loss"
  LIMP_GW --> ROUTING: "Schedule recovered and counters resynced"
  ROUTING --> BUS_OFF: "CAN FD bus-off and error passive"
  BUS_OFF --> GW_IDLE: "Bus-off recovery and NVM reload"
```

Traces: `REQ-BCM-DI-002`, `REQ-BCM-SE-003`, `REQ-BCM-SE-001`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | CAN FD I-PDUs via PduR/CanIf, LIN responder frames via LinIf, Dcm UDS requests, SecOC/E2EXf status, NVM LDF/NAD tables, diagnostic session state. |
| **Outputs** | Routed I-PDUs, validated RTE signals, `0x3C`/`0x3D` segmented requests, reassembled UDS responses, `Dem` events, security event forward to `ECU-SY-SEC`. |
| **Scheduling** | 10 ms cyclic gateway runnable plus event-triggered Dcm/LinTp callbacks; functional NAD `0x7E` single-frame only, no segmentation *(standard behaviour [Ref 9])*. |
| **Calibration** | NAD assignments, LDF schedule slots, LIN bit rate 19.2 kbit/s *(illustrative within 1–20 kbit/s [Ref 6])*, frame and heartbeat timeouts *(illustrative 150 ms)*, P2/P2*/S3 *(illustrative calibration)*, SecOC freshness window *(assumption)*. |
| **Failure modes / DTC / UDS** | LIN no-response / schedule starvation `U0140` *(illustrative)*; SecOC MAC fail `U0100` *(illustrative)*; NAD collision / diagnostic timeout `B2215-07` *(illustrative)*; UDS negative `0x33` security denied, `0x31` routineSequenceFailed for eFuse self-test; clear via `0x14` [Ref 4, Ref 5, Ref 9]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define BCM_ENABLE_OK        UINT16_C(0xA55Cu)
#define BCM_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
} Bcm_SafetyEnableType;

static Bcm_SafetyEnableType g_bcm_enable = {
    BCM_ENABLE_OK, BCM_ENABLE_INVERSE, 0u, 0u
};

uint8_t Bcm_IsSafeEnableValid(const Bcm_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == BCM_ENABLE_OK) &&
        (p->inverse == BCM_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check: hold last safe state, call Dem_SetEventStatus,
   and never assert the dual-inverted enable word. */
```

Traces: `REQ-BCM-SF-002`, `REQ-BCM-SE-001`, `REQ-BCM-SF-003`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| eFuse overcurrent / short to ground | Hardware comparator + ADC current sense | Group cut-off, compliant lighting fallback | `B2215-02`, `B2215-03` | `0x19`, `0x14`, `0x31` eFuse self-test | `REQ-BCM-EN-003` |
| Lamp open load | Off-state current / diagnostic window | Disable group, report status | `B2215-01` | `0x19` snapshot | `REQ-BCM-FN-003` |
| Thermal overload | Junction temperature model / sensor | PWM derate then cut-back | `B2215-04` | `0x22` temperature DID | `REQ-BCM-EN-003` |
| Crash signal lost heartbeat | Independent E2E monitor | **No** spurious unlock; crash only on valid message | `U0100` | `0x19` | `REQ-BCM-SF-003` |
| SOME/IP power-mode timeout | Sequence counter + SD TTL | Hold last safe local state | `U0140` | `0x19`, `0x22` | `REQ-BCM-IF-003` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, log security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-BCM-SE-001` |
| LIN schedule starvation / NAD collision | Commander schedule watchdog | `LIMP_GW`, hold last confirmed latch state | `B2215-07` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-BCM-DI-002` |
| NVM calibration CRC invalid | CRC on double-buffered dataset | Safe coding, safe outputs off | `B2215-05` | `0x31` restore calibration | `REQ-BCM-CF-001` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-BCM` as one canonical entry, but D4 reality analysis resolves the body aggregate across four zonal controllers plus LIN responders; BCM owns arbitration, policy and I/O supervision rather than all 29 D4 functions [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. Any claim of a single standalone BCM metal ECU in a zonal E/E architecture is an oversimplification.
- **AUTOSAR CP R24-11 mechanism precision.** E2EXf is invoked by the RTE and treats the communication stack as a QM black channel; the receiving SWC **must evaluate the E2E check return code** or corrupted data may be consumed [Ref 2]. SecOC is integrated at PduR with CSM and an external Freshness Manager, adding MAC and optional freshness value to the secured I-PDU [Ref 3]. Dcm is network-independent at OSI layers 5–7, with PduR handling network-specific transport [Ref 4, Ref 5]. These are real BSW contracts, not SWC-level inventions.
- **LIN 2.2A terminology and checksum split.** LIN 2.2A (2010) uses master/slave and specifies 1–20 kbit/s, 1–8 data bytes and little-endian multi-byte entities; diagnostic frames `0x3C`/`0x3D` always use classic checksum, while LIN 2.x signal frames use enhanced checksum [Ref 6]. ISO 17987:2025 adopts commander/responder terminology and adds auto-addressing [Ref 6b]; UDSonLIN single frames carry at most 6 diagnostic payload bytes [Ref 9]. This dossier uses commander/responder in prose and preserves `0x3C`/`0x3D` frame IDs.
- **UDS service-number correction.** `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2020+; the 01c D4 page's label of `0x29` as SecurityAccess is corrected here [Ref 9].
- **Electrical stress scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 5]; LV 124 Part I covers 12 V electrical tests E-01..E-23 but is not an EMC standard either [Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md). Load dump test A/B applicability and 24 V `VAR-CVAN-001` code E limits must be specified by the vehicle electrical architecture, not assumed from a 12 V BCM baseline.
- **Quiescent-current tension.** LV 124 E-19 states ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for DUTs that remain active after Terminal 15 OFF [Ref 6], whereas the D4 domain page allocates < 5 mA per ZCU front-left *(assumption)*. The 5 mA figure cannot be treated as a compliant target for a permanently wake-capable supply without an OEM closed-circuit-current exemption; this is an open calibration conflict, not a reconciled number.
- **ASIL and timing honesty.** ASIL-B on `ECU-BD-BCM`, 50 ms crash command issuance, 200 ms FTTI, 5/10 ms task periods, 19.2 kbit/s LIN and all DTC hex values are *(illustrative)* / *(assumption)* pending OEM HARA, TARA, network design and diagnostic specification [Ref 7, Ref 8]. ISO 26262-9 governs ASIL decomposition, coexistence criteria and dependent-failure analysis; an ASIL-B label alone does not prove freedom from interference between ASIL-B crash/lighting runnables and QM comfort runnables.
- **Open calibration ledger.** Confirm HARA/ASIL for crash unlock, lighting availability and power-mode; crash FTTI and WCET budgets; eFuse trip curves, derate thresholds and E-22 output class; E-19 parked-current exemption vs per-ZCU allocation; LDF schedules, NAD assignments and LIN frame timeouts; SecOC freshness/counter sync and key provisioning; production DID/RID/DTC numbers; SOME/IP-SD TTL and MACsec scope; 24 V variant supply-code qualification; UN R48 / UN R21 / FMVSS 118 market-coding matrix.

---
`ECU-BD-BCM` I/O abstraction, load control and power-state governance trace to `G5-005`, `G5-006`, `G2-003`, `W2-024` and `W2-027`.

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_TR_Methodology, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
5. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing for electrical and electronic equipment, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of ISO 16750-2:2023 clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
6. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), public copy including E-01, E-17, E-19, E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
6b. LIN-CiA. [LIN standards and specifications, LIN 2.2A and ISO 17987 series](https://lin-cia.org/standards) and [LIN technology overview](https://lin-cia.org/technology/); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
7. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262 series update and ASIL definition](https://www.iso.org/news/ref2358.html) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
9. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [Diagnostics over LIN transport and addressing reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
10. UNECE / eCFR. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).
11. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticCommunicationManager, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)

