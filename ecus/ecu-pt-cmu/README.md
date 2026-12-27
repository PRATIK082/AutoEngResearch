# ECU-PT-CMU ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-cmu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-cmu.md).

# ECU-PT-CMU — Battery Cell Monitoring Unit (slave, n-pack) Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-CMU` · **Canonical name:** Battery Cell Monitoring Unit (slave, n-pack) · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `DERIVED` — `EDGE-LOCAL` pack-mounted / `Battery monitor AFE` / `IsoSPI / daisy-chain CAN` / `ASIL-D` / `EDGE`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) §6 · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) §1.2, §2, §3, §4 `G-07` · **Companion master dossier:** [ecu-pt-bms.md](./ecu-pt-bms.md)  
**Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · **Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Diagram rules:** [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2` only; quoted ASCII labels) · **Legacy handbook index:** [ecus/README.md](../../../ecus/README.md)  
**Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` subject to OEM HARA and AFE Safety Manual FFI confirmation *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-CMU` is the pack-mounted **cell-monitoring slave** attached to the battery module stack and reporting to the single master `ECU-PT-BMS`. Each slave uses a battery-monitor analog front end (AFE) with 7–14 differential cell-voltage channels plus NTC temperature inputs, integrated passive balancing, and an isolated differential daisy-chain serial link at 2 Mbps class with 8-bit CRC and up to 63 nodes per chain ([public cell-controller datasheet factsheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf), accessed 2026-12-26). The slave count is derived as `ceil(pack series cell count / channels per AFE)`; **CAN is not the cell-monitor link** (`G-07` correction to the catalogue's "IsoSPI / daisy-chain CAN"). The AFE and CMU are **Safety Elements out of Context (SEooC)**: published devices are developed as ASIL-C qualified and can support up to ASIL-D system functions **only** when the integrator implements all Safety Manual mechanisms and satisfies assumed requirements, including freedom from interference (FFI). Independent AFE hardware OV/UV/OT comparators and a routable hardware fault pin provide a protection path that does **not** depend on CMU software or the daisy chain.

**Working concept in one paragraph.** On pack-power-up or wake from sleep, each CMU is addressed on the isolated daisy chain, verifies chain CRC and counter/loopback continuity, and begins periodic cell-voltage and temperature scans (10 ms *(illustrative)* command cadence, ADC averaging up to 256 samples *(sourced device class)*). The slave publishes cell voltages, cell/module temperatures, balancing status and AFE fault flags with 8-bit chain CRC to `ECU-PT-BMS`, which performs SOC/SOH estimation, isolation supervision and contactor control. CMU-level plausibility checks (open sense wire, shorted sense line, cell-voltage jump, temperature delta) are reported immediately so the master can enforce the goal-specific FTTI: BMS SG1 **prevent thermal runaway due to OV/UV/OC/OT = ASIL-D, FTTI <= 800 ms** and SG2 **avoid electric shock from crash/HV insulation loss = ASIL-B, FTTI <= 30 ms** ([S-06]); EU research cell thresholds give warning >60 deg C, current interrupt >65 deg C and *hardware-independent* contactor opening >70 deg C ([S-43]). Any chain CRC/counter failure, open sense wire, AFE fault-pin assertion or loss of master poll drives the fail-safe branch: inhibit balancing, assert hardware fault flag, report maximum-severity cell fault to the master and let the master/hardware path open contactors and initiate active discharge (<1 s [S-11]). The CMU has **no direct contactor, torque or charging-authority output**.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-CMU`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-CMU` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Cell OV/UV/OT detection feeds ASIL-D thermal-runaway goal (<= 800 ms [S-06]) and independent hardware trip; galvanic barrier between pack cells and LV controller | Retain pack-mounted `EDGE-LOCAL` slave with isolated differential daisy chain, AFE hardware fault pin and independent sleep-mode monitoring |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for sensing/protection; applies only to non-safety diagnostic telemetry | No migration of cell scan to `ZCU-*` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Not triggered** at slave level | `ECU-PT-BMS` aggregates to `ECU-PT-VCU`/`ECU-PT-TMS`; CMU only senses, balances and reports |
| `G4` | Shared / split logic with supervisor | **Triggered** at BMS master / AFE hardware boundary | Split safety responsibility: AFE hardware comparator + fault pin independent of software; BMS master owns contactors, isolation measurement (IMD) and HVIL |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for cell-monitor AFE SEooC, Safety Manual assumptions and balancing timer | Stable fixed AFE driver on AUTOSAR CP R24-11 master platform; SEooC-FFI evidence recorded per `HWE-CMU-001` |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, pack/module-mounted slave board on each battery module; `EDGE` placement | Slave count = `ceil(series cells / 7..14 channels per AFE)` *(sourced channel class)*; pack-mounted to minimise sense-wire length |
| SoC class | Battery monitor AFE with 7–14 differential cell-voltage channels, 7 GPIO/NTC inputs, coulomb-count/ADC averaging and isolated transceiver *(illustrative selection from catalogue; ASIL-C qualified device supporting ASIL-D system)* | Total cell-voltage measurement error ±3.9 mV max after aging (1.5–4.3 V cell range, -40..85 deg C); 0.8 mV at 3.3 V / 25 deg C *(sourced datasheet class)* |
| Stack | Isolated differential daisy-chain serial at 2.0 Mbps class, 8-bit CRC, up to 63 nodes per chain with loopback; 4 Mbps SPI option *(sourced device class)*; UDS diagnostics **proxied by `ECU-PT-BMS`** over CAN FD / DoIP | `G-07`: catalogue "IsoSPI / daisy-chain CAN" corrected; CAN FD appears only at the BMS master gateway, not on the cell-monitor chain |
| Power / thermal envelope | Cell-stack-derived supply 9.6–61.6 V (75 V transient) for 14-channel class *(sourced)*; 6–30 V for 6-channel class; board -40..+85 deg C *(sourced class)*, local cell hot-spot -30..+65 deg C *(illustrative)* | Standby/sleep-mode OV/UV/OT monitoring required; galvanic isolation between cell stack and LV bus per ISO 6469-1/-3 and UN R100 |
| Memory / CPU budget | AFE register/OTP configuration with fixed scan table *(assumption)*; 10 ms *(illustrative)* scan cadence; balancing duty limited by thermal budget | Static configuration only; no dynamic memory; bounded balancing timer |
| Safety target | `ASIL-D` *(illustrative pending OEM HARA)* supporting BMS SG1 thermal runaway <= 800 ms [S-06]; `ASIL-B` for SG2 electric shock <= 30 ms [S-06] | ISO 26262-9:2018 Clause 5.4.9 / Table 1 FFI between measurement/balancing and hardware fault pin; SEooC assumptions from AFE Safety Manual `(assumption)` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation; slave count is computed per pack topology:

| Variant | `ECU-PT-CMU` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | 96–144 series cells *(illustrative)* with 1–2 CMU slaves of 7–14 channels each; passive balancing; unidirectional DC charge | All 4 SWCs active; passive bleed balancing only; NMC sample thresholds (4.20 V nominal max, 4.15 V taper, 4.25 V fault <100 ms; 50 deg C derate, 60 deg C fault <1 s; 0 deg C charge stop *(illustrative cell chemistry [S-42])*) |
| `VAR-PSUV-001` (Premium SUV) | High-energy / dual-pack, 3–6 CMU slaves *(illustrative)*, 800 V class HV bus, active or enhanced passive balancing *(illustrative)* | All 4 SWCs active; tighter cell-delta balancing window; redundant chain loopback diagnostics; UN R180 durability evidence data |
| `VAR-CVAN-001` (Commercial van) | High-cycle-count fleet pack with extended SOH emphasis and wider temperature window *(illustrative)* | All 4 SWCs active; conservative balancing duty and extended thermal derate table; depot-charge balancing profile |

**Trace:** `REQ-PT-CFG-001`..`003`, `REQ-PT-CMU-SAF-001`..`004`, `UC-CMU-01`..`07`, [web-evidence G-07](../web-evidence/01-powertrain-propulsion.md).

---

## 2. Use-Case Catalogue (`UC-CMU-01..07`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-CMU-01` Cell voltage and temperature scan | `ECU-PT-BMS` master poll | Periodic 10 ms *(illustrative)* chain command | Chain addressed, 8-bit CRC/counter valid | `CMU_CellV[1..N]` and `CMU_CellTemp[1..M]` with CRC to BMS | Inhibit balancing, assert fault flag | `UC-PT-06`; `REQ-PT-CMU-FUN-001`, `REQ-PT-CMU-IF-001` |
| `UC-CMU-02` Cell OV / UV / OT detection and hardware fault pin | AFE comparator, BMS master | Cell outside calibrated window or temperature above warn/interrupt/trip hierarchy | Cell channels plausible | Fault pin and frame flag asserted; BMS enforces derate, current interrupt or contactor open within goal FTTI | Independent hardware contactor trip above >70 deg C *(sourced [S-43])* | `REQ-PT-CMU-SAF-001`, `REQ-PT-CMU-PERF-001` |
| `UC-CMU-03` Sense-wire open/short and chain break detection | Daisy-chain loopback, AFE diagnostics | CRC/counter mismatch, open wire, shorted sense line or missing loopback | Chain powered | Fault frame to BMS, balancing disabled, `U0293`/`P0AA6` class fault at master | Fail-silent chain, BMS opens contactors per FTTI | `G-07`; `REQ-PT-CMU-SAF-002` |
| `UC-CMU-04` Passive / active balancing execution | `ECU-PT-BMS`, balancing circuitry | Rest or charge phase with cell delta above threshold *(illustrative)* | All cell voltages/temperatures plausible and inside balancing window | Bleed/transfer executed with timer and thermal guard; SOH inputs updated | Balancing immediately inhibited on any plausibility fault | `REQ-PT-CMU-FUN-003` |
| `UC-CMU-05` Sleep-mode independent monitoring | AFE sleep comparator | Pack parked / LV sleep state | Sleep-mode OV/UV/OT enabled *(sourced device class)* | AFE wakes BMS on limit violation | Balancing off, hardware fault pin active | `REQ-PT-CMU-FUN-004`, `REQ-PT-CMU-ENV-003` |
| `UC-CMU-06` Diagnostics via BMS proxy | Authorised tester via `ECU-PT-BMS` | UDS `0x19`/`0x22`/`0x31` tunneled through master | BMS diagnostic session `0x10 0x03`, `0x27` or `0x29` passed | DID cell voltages/temperatures and RID chain-loopback or balancing self-test | Abort routine if HV energised or cell fault present | `REQ-PT-CMU-DIA-003`, `REQ-PT-CMU-SEC-002` |
| `UC-CMU-07` SEooC FFI and slave-count configuration | Boot / BMS master configuration | Signed pack topology and AFE Safety Manual configuration | HSM signature valid, chain loopback addresses all slaves | Slave count and channel map bound; missing/extra slave inhibits `READY` | All balancing disabled, contactors open | `G-07`, `REQ-PT-CMU-CFG-002` |

---

## 3. Mandatory Requirement Types (8 Groups, 26 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Traceability follows [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-01`/`G-07`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-FUN-001` | The CMU shall acquire differential cell voltages and cell/module temperatures over 7–14 voltage channels and NTC GPIO inputs and publish them with 8-bit chain CRC. | `UC-CMU-01`; [S-07] AFE class | `ATP-CMU-001`, `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-FUN-002` | The CMU shall assert an AFE hardware fault pin on OV/UV/OT independently of software and chain communication. | [S-07][S-43] | `STP-CMU-002`, `ITP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-FUN-003` | The CMU shall execute timed balancing only inside the calibrated cell-delta and temperature window and report balancing state to `ECU-PT-BMS`. | `UC-CMU-04` | `ITP-CMU-003`, `UTP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-FUN-004` | The CMU shall maintain sleep-mode OV/UV/OT monitoring and wake the master on limit breach. | [S-07] sleep-mode monitoring; `UC-CMU-05` | `STP-CMU-005` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-PERF-001` | Cell-limit violation shall be detectable within 100 ms *(sourced sample NMC OV fault <100 ms [S-42])* and reported to `ECU-PT-BMS` inside SG1 FTTI <= 800 ms [S-06]. | [S-06][S-42] | `STP-CMU-001`, `ITP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-PERF-002` | Cell-voltage measurement total error shall not exceed ±3.9 mV after aging over 1.5–4.3 V and -40..85 deg C *(sourced AFE class)*. | [S-07] and [public cell-controller datasheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf), accessed 2026-12-26 | `STP-CMU-005`, `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-PERF-003` | Isolated daisy-chain communication shall operate at 2.0 Mbps class with 8-bit CRC and loopback over up to 63 nodes *(sourced AFE class)*. | `G-07`, [S-07] | `STP-CMU-001`, `ITP-CMU-004` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-SAF-001` | **Safety Goal `SG-PT-CMU-001` (supports BMS SG1):** prevent thermal runaway from cell OV/UV/OC/OT; `ASIL-D` *(illustrative)*, FTTI <= 800 ms *(sourced [S-06])*, safe state balancing off and master-initiated current interrupt/contactor open. | ISO 26262-3 [S-01], [S-06]; >60 C warn / >65 C interrupt / >70 C independent HW trip [S-43] | `HAZ-CMU-001`, `ATP-CMU-002`, `STP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-SAF-002` | **Safety Goal `SG-PT-CMU-002` (supports BMS SG2):** avoid electric shock from crash/HV insulation loss; `ASIL-B` *(illustrative)*, FTTI <= 30 ms *(sourced [S-06])*; CMU shall not command contactors and shall report isolation-relevant cell/chain faults to BMS. | [S-06][S-09][S-10] | `HAZ-CMU-002`, `STP-CMU-002` | **Status**: Approved |
| `REQ-PT-CMU-SAF-003` | Chain CRC/counter failure, open sense wire, shorted sense line, missing slave or loopback mismatch shall disable balancing and assert the highest-severity fault report to `ECU-PT-BMS`. | [S-07] internal/external fault detection | `ITP-CMU-004`, `UTP-CMU-003` | **Status**: Approved |
| `REQ-PT-CMU-SAF-004` | SEooC-FFI: CMU integrator shall implement all AFE Safety Manual assumptions and demonstrate freedom from interference between measurement, balancing and hardware fault-pin paths. | [S-07] Safety Manual caveat; ISO 26262-9:2018 Cl. 5.4.9 / Table 1 | `STP-CMU-006`, `ITP-CMU-004` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-SEC-001` | Signed chain topology, slave addressing and calibration dataset shall be bound at `ECU-PT-BMS` boot with anti-rollback under UN R156 01 series; CMU shall accept only authenticated master commands. | UN R156 01 series; `UC-CMU-07` | `STP-CMU-004`, `ITP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-SEC-002` | Balancing or chain self-test routines tunneled by BMS shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026) at the master boundary and HV de-energisation. | ISO 14229-1:2026; `UC-CMU-06` | `ITP-CMU-004`, `UTP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-SEC-003` | Any unauthenticated or freshness-failed chain command shall be rejected fail-silent with balancing disabled and no measurement suppression. | ISO/SAE 21434:2021; `REQ-PT-SEC-006` | `ITP-CMU-004` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-DIA-001` | Cell-level faults shall be reported to `ECU-PT-BMS` for master-owned DTC storage `P0A80` (cell voltage delta / replace battery pack), `P0AA6` (HV isolation fault), `P0A93` (thermal management performance) and `U0293` (lost comm with CMU chain). | SAE J2012:202509 [S-26], ISO 15031-6 [S-27], [ecu-pt-bms.md](./ecu-pt-bms.md) §7 | `ITP-CMU-003`, `ATP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-DIA-002` | CMU-local manufacturer-specific codes `P1A81` cell OV, `P1A82` sense wire open and `P1A83` daisy-chain CRC/counter fault *(illustrative)* shall be exposed through BMS UDS proxy with freeze frame. | `UC-CMU-03` *(illustrative)* | `ITP-CMU-003`, `ITP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-DIA-003` | UDS `0x19`, `0x22` DID `0xF40B` (cell voltage/temperature vector) and `0x31` RID `0x0302` (chain loopback self-test) shall be reachable via `ECU-PT-BMS` DoIP/CAN FD gateway. | ISO 14229-1:2026, ISO 13400; [ecu-pt-bms.md](./ecu-pt-bms.md) §7 | `ITP-CMU-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-CFG-001` | Slave count and channel map shall be derived from pack series cell count divided by 7–14 AFE channels per device and verified by chain loopback at boot. | `G-07`, [S-07] | `STP-CMU-004`, `ATP-CMU-003` | **Status**: Approved |
| `REQ-PT-CMU-CFG-002` | Cell chemistry thresholds (`OV_mV`, `UV_mV`, `DerateStart_degC`, `Interrupt_degC`, `HWTrip_degC`, balancing window) shall come from a signed pack-chemistry dataset; mismatched dataset shall inhibit `READY`. | [S-42] sample NMC thresholds *(illustrative)* | `STP-CMU-004`, `ITP-CMU-004` | **Status**: Approved |
| `REQ-PT-CMU-CFG-003` | Passive-only or active balancing topology shall be variant-bound; active balancing current limit is *(assumption)* and disabled where hardware is passive. | `UC-CMU-04` | `STP-CMU-004` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-IF-001` | Cell voltage/temperature frames shall use isolated differential daisy-chain serial at 2.0 Mbps class with 8-bit CRC, device addressing and 48-bit *(sourced class)* message framing; big-endian within frame *(assumption)*. | `G-07`, [S-07] and [public cell-controller datasheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf), accessed 2026-12-26 | `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-IF-002` | CMU shall expose `CMU_CellV[1..N]` in mV, `CMU_CellTemp[1..M]` in deg C, balancing bitmask and AFE fault flags to `ECU-PT-BMS`; CAN FD is used **only** by the BMS master to VCU/TMS with E2E Profile 4/11. | `G-07`, D1 §6 | `ITP-CMU-001`, `ITP-CMU-003` | **Status**: Approved |
| `REQ-PT-CMU-IF-003` | Hardware fault-pin output shall be wired to the BMS/HV-JB independent safety path without MCU software arbitration. | [S-07][S-43] | `STP-CMU-002`, `STP-CMU-006` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-CMU-ENV-001` | The CMU/AFE and isolated daisy chain shall survive pack-level UN R10 EMC and ISO 7637-2 transients on the LV side with galvanic barrier intact. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-CMU-005` | **Status**: Approved |
| `REQ-PT-CMU-ENV-002` | Cell-voltage measurement accuracy ±3.9 mV *(sourced)* shall hold over -40..85 deg C and after aging; local thermal derate above 60 deg C *(sourced [S-43] warning class)*. | [S-07][S-43] | `STP-CMU-005`, `ITP-CMU-001` | **Status**: Approved |
| `REQ-PT-CMU-ENV-003` | Sleep-mode current shall support pack quiescent targets with AFE OV/UV/OT monitoring active; pack-side supply transient up to 75 V for 14-channel class *(sourced)*. | [S-07] datasheet class | `STP-CMU-005` | **Status**: Approved |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan executes, and each test plan carries an explicit `**Implements**:` directive.

| Level | Artefact ID | Statement / design constraint | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|
| `DOM` | `DOM-CMU-001` | D1 pack cell monitoring shall supply accurate, plausibility-checked cell data and independent hardware limit detection to `ECU-PT-BMS` across pack topologies. | `ATP-CMU-001` | **Status**: Approved | `REQ-PT-CMU-FUN-001`..`004` |
| `SYS.1` | `SYS1-CMU-001` | Vehicle-level RESS safety intent: SG1 thermal runaway prevention (ASIL-D, <= 800 ms [S-06]) and SG2 electric shock avoidance (ASIL-B, <= 30 ms [S-06]); UN R100 [S-09] and UN R180 durability [S-25]. | `ATP-CMU-002` | **Status**: Approved | `DOM-CMU-001` |
| `HAZ` | `HAZ-CMU-001` | Hazard `H-PT-CMU-01`: undetected cell OV/UV/OT causes thermal runaway; `SG-PT-CMU-001` `ASIL-D` *(illustrative)*, FTTI <= 800 ms [S-06]. | `ATP-CMU-002` | **Status**: Approved | `SYS1-CMU-001` |
| `HAZ` | `HAZ-CMU-002` | Hazard `H-PT-CMU-02`: failure to report chain/isolation-relevant fault contributes to HV shock; `SG-PT-CMU-002` `ASIL-B` *(illustrative)*, FTTI <= 30 ms [S-06]. | `ATP-CMU-003` | **Status**: Approved | `SYS1-CMU-001` |
| `SYS.2` | `SYS2-CMU-001` | Allocate cell scan, thermal flags, balancing and chain diagnostics to pack-mounted CMU slaves on isolated 2 Mbps daisy chain (`G1`/`G4`); allocate contactors, IMD and HVIL exclusively to `ECU-PT-BMS`/`HV-JB`. | `STP-CMU-001`..`004` | **Status**: Approved | `HAZ-CMU-001`, `HAZ-CMU-002` |
| `HWE` | `HWE-CMU-001` | Battery monitor AFE (7–14 channels, ±3.9 mV aged, 8-bit CRC isolated link), hardware OV/UV/OT comparator and fault pin, NTC inputs, balancing FETs, galvanic barrier, SEooC Safety Manual assumptions. | `STP-CMU-005`, `STP-CMU-006` | **Status**: Approved | `SYS2-CMU-001` |
| `SWE.1` | `SWE1-CMU-001` | SSR: CRC/counter/loopback validation, cell range/delta plausibility, balancing inhibit on any fault, fault-pin gating without software dependency, Dem reporting via BMS proxy. | `ITP-CMU-001`, `UTP-CMU-001` | **Status**: Approved | `SYS2-CMU-001`, `HWE-CMU-001` |
| `SWE.2` | `SWE2-CMU-001` | AUTOSAR CP R24-11 AFE driver plus 4 SWCs with chain framing, Dem/DCM proxy via BMS; FFI between ASIL-D measurement/protection and QM balancing. | `ITP-CMU-003`, `ITP-CMU-004` | **Status**: Approved | `SWE1-CMU-001` |
| `SWE.3` | `SWE3-CMU-001` | Module design: `CellScan_Run`, `CellTherm_Run`, `Balancing_Run`, `ChainDiag_Run` with bounded state machines and explicit fail-safe branch. | `UTP-CMU-002`, `UTP-CMU-003` | **Status**: Approved | `SWE2-CMU-001` |
| `SWE.4` | `SWE4-CMU-001` | MISRA C:2025 / CERT C implementation: static scan buffers, bounded channel loops, CRC/counter check before use, dual-inverted balancing enable, no dynamic memory. | `UTP-CMU-004` | **Status**: Approved | `SWE3-CMU-001` |

```mermaid
flowchart LR
  DOM["DOM CMU 001"] --> SYS1["SYS1 CMU 001"]
  SYS1 --> HAZ1["HAZ CMU 001"]
  SYS1 --> HAZ2["HAZ CMU 002"]
  HAZ1 --> SYS2["SYS2 CMU 001"]
  HAZ2 --> SYS2
  SYS2 --> HWE["HWE CMU 001"]
  SYS2 --> SWE1["SWE1 CMU 001"]
  SWE1 --> SWE2["SWE2 CMU 001"]
  SWE2 --> SWE3["SWE3 CMU 001"]
  SWE3 --> SWE4["SWE4 CMU 001"]
  ATP["ATP CMU 001 to 004"] -. verifies .-> HAZ1
  ATP -. verifies .-> HAZ2
  STP["STP CMU 001 to 006"] -. verifies .-> SYS2
  STP -. verifies .-> HWE
  ITP["ITP CMU 001 to 004"] -. verifies .-> SWE2
  UTP["UTP CMU 001 to 004"] -. verifies .-> SWE4
```

### 4.1 SWE.4 balancing safety gate (MISRA C:2025 / CERT C oriented)

```c
/* SWC-PT-CMU-BAL: balancing inhibit on any measurement or chain fault */
#include <stdint.h>
#include "Cmu_BalTypes.h"

#define CMU_BAL_ENABLE_ACTIVE  0x5AU
#define CMU_BAL_ENABLE_INVERSE 0xA5U

Cmu_BalCmd_t Cmu_BalGate(const Cmu_Scan_t *scan, uint8_t chain_crc_ok,
                         uint8_t hw_fault_pin, uint8_t temp_ok)
{
    Cmu_BalCmd_t out = { 0U, 0U, 0U }; /* fail-safe: all channels off */
    uint8_t ch;
    if ((scan == NULL) || (chain_crc_ok == 0U) || (hw_fault_pin != 0U) || (temp_ok == 0U)) {
        return out;
    }
    for (ch = 0U; ch < CMU_MAX_CELL_CHANNELS; ++ch) {
        if (scan->cell_mv[ch] > CMU_BAL_MAX_MV || scan->cell_mv[ch] < CMU_BAL_MIN_MV) {
            return out; /* any implausible channel inhibits whole slave */
        }
        if (scan->cell_delta_mv[ch] >= CMU_BAL_START_DELTA_MV) {
            out.mask |= (uint32_t)1U << ch;
        }
    }
    if (out.mask != 0U) {
        out.enable = CMU_BAL_ENABLE_ACTIVE;
        out.enable_inv = CMU_BAL_ENABLE_INVERSE;
    }
    return out;
}
```

**Trace:** `REQ-PT-CMU-SAF-003`, `REQ-PT-CMU-FUN-003`, `SWE4-CMU-001`, `UTP-CMU-004`.

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  CELL["Battery cell stack and NTC sensors"] --> AFE["AFE cell monitor slave 1..n"]
  AFE --> CHAIN["Isolated differential daisy chain 2 Mbps 8 bit CRC"]
  CHAIN --> BMS["ECU PT BMS master"]
  AFE --> PIN["Hardware OV UV OT fault pin"]
  PIN --> BMS
  PIN --> HJB["ECU PT HV JB independent contactor path"]
  BMS --> VCU["ECU PT VCU power limits"]
  BMS --> TMS["ECU PT TMS thermal"]
  BMS --> DEM["Dem and DCM UDS DoIP proxy"]
  DEM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
  subgraph APP["AFE and AUTOSAR CP R24-11 Slave Application Layer"]
    SCAN["SWC PT CMU CELLSCAN ASIL D"]
    THERM["SWC PT CMU THERM ASIL D"]
    BAL["SWC PT CMU BAL QM B"]
    CHK["SWC PT CMU CHAIN ASIL D"]
  end
  subgraph RTE["Chain Framing and Safety Boundary"]
    CRC["8 bit chain CRC and counter"]
    AUTH["Authenticated master poll gate"]
  end
  subgraph BSW["AFE Driver and Hardware"]
    ADC["Differential ADC and averaging"]
    CMP["Independent OV UV OT comparator and fault pin"]
    BLEED["Balancing FETs and timer"]
    ISO["Isolated daisy chain transceiver"]
  end
  ADC --> SCAN
  ADC --> THERM
  SCAN --> CRC
  THERM --> CRC
  CRC --> AUTH
  AUTH --> ISO
  SCAN --> BAL
  THERM --> BAL
  BAL --> BLEED
  CMP --> PINH["Hardware fault pin to BMS and HV JB"]
  CHK --> CRC
  CHK --> CMP
```

```mermaid
stateDiagram-v2
  [*] --> SLEEP
  SLEEP --> INIT : master_wake_or_hw_fault_pin
  INIT --> SAFE_FAULT : loopback_or_signature_or_slave_count_fail
  INIT --> SCAN_ACTIVE : addressed_crc_and_counter_ok
  SCAN_ACTIVE --> BALANCING : delta_above_threshold_and_temp_ok
  SCAN_ACTIVE --> FAULT_REPORT : cell_ov_uv_ot_or_sense_fault
  BALANCING --> SCAN_ACTIVE : delta_below_threshold_or_timer_done
  BALANCING --> FAULT_REPORT : chain_crc_fail_or_temp_fault
  FAULT_REPORT --> SAFE_FAULT : balancing_off_and_fault_pin_asserted
  SAFE_FAULT --> INIT : master_service_reset_and_loopback_ok
  SAFE_FAULT --> [*]
```

**Trace:** `REQ-PT-CMU-SAF-001`..`004`, `REQ-PT-CMU-IF-001`, `UC-CMU-01`..`UC-CMU-07`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies ID, responsibility, AUTOSAR CP/AP partitioning, signal/service contract, block architecture, decision flowchart with explicit fail-safe branch, and interaction sequence. Diagnostics are proxied by `ECU-PT-BMS` because the CMU is a daisy-chain slave.

### 6.1 `SWC-PT-CMU-CELLSCAN` — Cell Voltage Acquisition and Plausibility

**Responsibility:** command differential ADC scans with configurable averaging up to 256 samples *(sourced device class)*, validate cell-voltage range, cell-to-cell delta and voltage jump plausibility, publish `CMU_CellV[1..N]` with chain CRC. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* AFE driver/SWC. **Contract:** inputs `ADC_CellV_mV[1..14]`, `Cfg_CellLimits`, `Chain_Counter`; outputs `CMU_CellV[1..N]`, `Cmu_CellFaultFlags`, `Cmu_ScanStatus`.

```mermaid
flowchart LR
  ADC["Differential ADC averaging"] --> RANGE["Range and OV UV check"]
  CFG["Signed chemistry limits"] --> RANGE
  RANGE --> DELTA["Cell to cell delta check"]
  DELTA --> JUMP["Temporal jump plausibility"]
  JUMP --> CRC["Chain frame with 8 bit CRC"]
  CRC --> ISO["Isolated transceiver to BMS"]
  RANGE --> FAULT["Hardware fault pin and Dem proxy"]
  DELTA --> FAULT
```

```mermaid
flowchart TD
  RUN["CellScan_Run 10 ms"] --> ADC["ADC conversion and averaging done"]
  ADC -->|no| SAFE["Balancing off and master fault frame"]
  ADC -->|yes| RANGE["All cells within OV UV limits"]
  RANGE -->|no| SAFE
  RANGE -->|yes| JUMP["Voltage jumps below plausibility limit"]
  JUMP -->|no| SAFE
  JUMP -->|yes| PUB["Publish cell vector with CRC and counter"]
  SAFE --> PIN["Assert AFE hardware fault pin"]
```

```mermaid
sequenceDiagram
  participant BMS as "ECU PT BMS master"
  participant SWC as "SWC PT CMU CELLSCAN"
  participant AFE as "AFE ADC and comparator"
  BMS->>SWC: "Authenticated cell scan poll with counter"
  SWC->>AFE: "Configure averaging and start conversion"
  AFE-->>SWC: "Differential cell voltages and comparator flags"
  alt range or jump fault
    AFE->>BMS: "Independent hardware fault pin"
    SWC->>BMS: "Fault frame with balancing off"
  else plausible
    SWC->>BMS: "CMU_CellV vector with 8 bit CRC"
  end
```

### 6.2 `SWC-PT-CMU-THERM` — Cell/NTC Temperature Scan and Thermal Runaway Flags

**Responsibility:** acquire NTC temperatures through AFE GPIO inputs, check warn/interrupt/trip hierarchy (>60 deg C warn, >65 deg C current interrupt, >70 deg C independent hardware contactor open *(sourced [S-43])*), flag thermal runaway precursors and inhibit balancing above balancing window. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC plus AFE comparator. **Contract:** inputs `NTC_ADC[1..7]`, `Cfg_ThermalLimits`, `CellV_Valid_b`; outputs `CMU_CellTemp[1..M]`, `Cmu_ThermalWarn_b`, `Cmu_ThermalTrip_b`, `Cmu_BalInhibit_b`.

```mermaid
flowchart LR
  NTC["NTC GPIO inputs"] --> CONV["Resistance to deg C conversion"]
  CONV --> LIMIT["Warn interrupt trip comparison"]
  LIMIT --> PRE["Thermal runaway precursor flag"]
  PRE --> CRC["Chain frame to BMS"]
  LIMIT --> PIN["AFE hardware trip path"]
  LIMIT --> BAL["Balancing inhibit"]
```

```mermaid
flowchart TD
  RUN["CellTherm_Run 10 ms"] --> VALID["NTC inputs plausible"]
  VALID -->|no| SAFE["Thermal trip flag and balancing off"]
  VALID -->|yes| WARN["Temperature above warn threshold"]
  WARN -->|yes| INT["Temperature above interrupt threshold"]
  WARN -->|no| OK["Publish temperatures and allow balancing"]
  INT -->|yes| SAFE
  INT -->|no| DER["Warn flag and balancing inhibited"]
  SAFE --> PIN["Hardware fault pin independent of software"]
```

```mermaid
sequenceDiagram
  participant NTC as "Cell and module NTC sensors"
  participant SWC as "SWC PT CMU THERM"
  participant BMS as "ECU PT BMS master"
  participant HW as "AFE hardware fault pin"
  NTC->>SWC: "Resistance samples via AFE GPIO"
  SWC->>SWC: "Convert to deg C and compare 60 65 70 hierarchy"
  alt interrupt or trip threshold
    HW->>BMS: "Independent hardware fault pin"
    SWC->>BMS: "Thermal trip flag and balancing inhibit"
  else warn only
    SWC->>BMS: "Warn flag and derate request"
  end
```

### 6.3 `SWC-PT-CMU-BAL` — Passive/Active Balancing with Thermal Guard

**Responsibility:** apply timed bleed or active transfer strictly inside calibrated cell-delta and temperature windows, with dual-inverted enable and immediate inhibit on any chain, cell or thermal fault. **Partition:** AUTOSAR CP R24-11 QM/ASIL-B *(illustrative)* SWC segregated from ASIL-D measurement by FFI. **Contract:** inputs `CMU_CellV`, `CMU_CellTemp`, `Bms_BalEnable_b`, `Cfg_BalLimits`; outputs `Bal_ChannelMask`, `Bal_Enable`, `Bal_EnableInv`, `Bal_Status`.

```mermaid
flowchart LR
  VEC["CMU_CellV and CMU_CellTemp"] --> GATE["Fault and window gate"]
  BMS["Bms_BalEnable_b"] --> GATE
  GATE --> SEL["Select channels above delta"]
  SEL --> TIMER["Bounded balancing timer"]
  TIMER --> EN["Dual inverted FET enable"]
  EN --> FET["Passive or active balancing circuit"]
  FET --> MON["Current and temperature monitor"]
  MON --> GATE
```

```mermaid
flowchart TD
  RUN["Balancing_Run 100 ms"] --> FAULT["No cell chain or thermal fault"]
  FAULT -->|no| SAFE["All balancing FETs off dual inverted disable"]
  FAULT -->|yes| WIN["Cell delta above threshold and temp inside window"]
  WIN -->|no| OFF["Balancing off"]
  WIN -->|yes| TIMER["Activate bounded timer and current clamp"]
  TIMER --> CUR["Balancing current and temp within envelope"]
  CUR -->|no| SAFE
  CUR -->|yes| ACT["Publish active channel mask"]
  SAFE --> DTC["Report balancing inhibit via BMS proxy"]
```

```mermaid
sequenceDiagram
  participant BMS as "ECU PT BMS master"
  participant SWC as "SWC PT CMU BAL"
  participant FET as "Balancing FETs"
  BMS->>SWC: "Bms_BalEnable_b and signed balancing window"
  SWC->>SWC: "Check cell delta temperature and chain health"
  alt any fault or window breach
    SWC->>FET: "Dual inverted disable all channels off"
    SWC->>BMS: "Balancing inhibited and fault status"
  else valid
    SWC->>FET: "Channel mask and bounded timer enable"
    SWC->>BMS: "Active balancing channels and duty"
  end
```

### 6.4 `SWC-PT-CMU-CHAIN` — Daisy-Chain Framing, Loopback and SEooC Fault-Pin Gate

**Responsibility:** manage isolated differential daisy-chain addressing, 8-bit CRC and counter, loopback diagnostics, open/short wire detection and AFE fault-pin reporting to `ECU-PT-BMS`; enforce SEooC Safety Manual configuration assumptions. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Chain_RxFrame`, `Chain_Counter`, `AFE_FaultPin`, `Cfg_SlaveMap`; outputs `Chain_TxFrame`, `Cmu_ChainHealth`, `Cmu_FaultPinStatus`, `Cmu_Address`.

```mermaid
flowchart LR
  RX["Isolated chain RX"] --> CRC["8 bit CRC and counter"]
  ADDR["Device address and topology"] --> CRC
  CRC --> LOOP["Loopback and open wire check"]
  PIN["AFE hardware fault pin"] --> AGG["Fault aggregator"]
  LOOP --> AGG
  AGG --> TX["Chain frame to next node and BMS"]
  AGG --> SAFE["Balancing off and master alarm"]
```

```mermaid
flowchart TD
  RUN["ChainDiag_Run 10 ms"] --> CRC["Chain CRC and counter valid"]
  CRC -->|no| SAFE["Fail silent balancing off and fault frame"]
  CRC -->|yes| LOOP["Loopback and slave count match"]
  LOOP -->|no| SAFE
  LOOP -->|yes| PIN["AFE hardware fault pin inactive"]
  PIN -->|no| SAFE
  PIN -->|yes| OK["Publish healthy chain and fault status"]
  SAFE --> DEM["Report P1A83 or U0293 via BMS proxy"]
```

```mermaid
sequenceDiagram
  participant BMS as "ECU PT BMS master"
  participant SWC as "SWC PT CMU CHAIN"
  participant ISO as "Isolated daisy chain"
  BMS->>ISO: "Addressed poll with CRC and counter"
  ISO->>SWC: "Frame and loopback echo"
  alt CRC counter or loopback fail or fault pin active
    SWC->>BMS: "Fault frame and balancing off"
    SWC->>ISO: "Fail silent no downstream command"
  else healthy
    SWC->>ISO: "Regenerated downstream frame with CRC"
    SWC->>BMS: "Chain health and AFE fault status"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

DTC storage and UDS session handling are owned by `ECU-PT-BMS`; CMU reports cell/chain/fault-pin events over the isolated daisy chain.

| DTC (BMS-owned) | Condition | Detection SWC | Safe state | UDS service / DID / RID via BMS proxy |
|---|---|---|---|---|
| `P0A80` | Cell voltage delta above calibrated threshold *(illustrative)* | `SWC-PT-CMU-CELLSCAN`, `SWC-PT-CMU-BAL` | Derate then contactor open | `0x19`, `0x22` DID `0xF40B` |
| `P0AA6` | HV isolation resistance below UN R100 100 ohm/V DC floor | `ECU-PT-BMS` + `SWC-PT-CMU-CHAIN` fault report | Contactors open + active discharge + tell-tale | `0x19`, `0x14` |
| `P0A93` | Thermal management performance insufficient / cell overtemperature | `SWC-PT-CMU-THERM` | Charge/discharge derate, HW trip >70 deg C *(sourced [S-43])* | `0x19`, `0x22` |
| `U0293` | Lost communication with `ECU-PT-CMU` chain | `SWC-PT-CMU-CHAIN`, `ECU-PT-BMS` | Freeze power limits to zero; open contactors | `0x19`, RID `0x0302` blocked |
| `P1A81` | Cell overvoltage beyond signed chemistry limit *(illustrative manufacturer-specific)* | `SWC-PT-CMU-CELLSCAN` | Balancing off, AFE fault pin, BMS current interrupt | `0x19`, freeze frame |
| `P1A82` | Open or shorted cell sense wire *(illustrative)* | `SWC-PT-CMU-CELLSCAN`, `SWC-PT-CMU-CHAIN` | Balancing off, contactor open | `0x19`, `0x22` |
| `P1A83` | Daisy-chain CRC/counter or loopback mismatch *(illustrative)* | `SWC-PT-CMU-CHAIN` | Fail-silent chain, contactor open | `0x19`, `0x31` RID `0x0302` in `SERVICE` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-07 link and topology correction.** The 01c catalogue labels `ECU-PT-CMU` link as "IsoSPI / daisy-chain CAN". Production battery-monitor AFEs use vendor-specific galvanically isolated 2.0 Mbps differential daisy-chain serial links with 8-bit CRC, 15 or 63 nodes per chain and loopback, or 4 Mbps SPI; **CAN is not the cell-monitor link** ([public cell-controller factsheet](https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf) and [S-07]). Slave count must be computed from pack series cell count divided by 7–14 channels per AFE, with ±3.9 mV max total measurement error after aging (1.5–4.3 V, -40..85 deg C) and 0.8 mV at 3.3 V / 25 deg C. `REQ-PT-CMU-IF-001` and `REQ-PT-CMU-CFG-001` implement the correction; CAN FD E2E remains at the BMS master gateway [S-17][S-46].
2. **SEooC-FFI caveat.** The cited AFE datasheet states the device is developed as a Safety Element out of Context, ASIL-C qualified, and supports ASIL-D system functions only when the system integrator implements all Safety Manual safety mechanisms under stated conditions and fulfils assumed general and specific requirements. Therefore `ECU-PT-CMU` inherits a **conditional** ASIL-D claim, not a component ASIL-D certificate; `HAZ-CMU-001`, `REQ-PT-CMU-SAF-004` and `STP-CMU-006` make this explicit pending OEM/BMS-master FFI evidence.
3. **Goal-specific ASIL and FTTI (`G-01`).** Web-evidence [S-06] assigns BMS SG1 prevent thermal runaway (OV/UV/OC/OT) = ASIL-D, FTTI <= 800 ms and SG2 avoid electric shock from crash/HV insulation loss = ASIL-B, FTTI <= 30 ms; EU research [S-43] gives >60 deg C warn, >65 deg C current interrupt and >70 deg C *hardware independent of software* contactor opening. Sample NMC chemistry thresholds (4.20 V nominal max, 4.15 V taper, 4.25 V fault <100 ms; 50 deg C derate, 60 deg C fault <1 s; 0 deg C charge stop [S-42]) are *(illustrative cell chemistry)* and must be replaced by signed cell-supplier data. ISO 26262-3 [S-01] assigns ASIL to safety goals, not catalogue products; UN R100 [S-09] and FMVSS 305 [S-10] supply regulatory isolation floors (100 ohm/V DC, 500 ohm/V AC) and UN R180 [S-25] adds durability evidence.
4. **Diagnostic proxy and standards.** A daisy-chain slave does not expose an independent DoIP stack; UDS `0x19`, `0x22` DID `0xF40B` and `0x31` RID `0x0302` are proxied by `ECU-PT-BMS` ([ecu-pt-bms.md](./ecu-pt-bms.md) §7) over CAN FD/DoIP per ISO 14229-1:2026, with `0x27` SecurityAccess and `0x29` Authentication distinguished. SAE J2012:202509 [S-26] anchors `P0A80`, `P0AA6`, `P0A93`, `U0293`; `P1A8x` are manufacturer-specific *(illustrative)*. UN R10 / ISO 7637-2 immunity [S-50] is cited separately from ISO 16750-1/-2, which excludes EMC.
5. **Open calibration ledger.** `CellV_Min_mV`, `CellV_Max_mV`, `CellV_Fault_mV`, `CellV_Jump_mV`, `CellTemp_Warn_degC`, `CellTemp_Interrupt_degC`, `CellTemp_HWTrip_degC`, `Bal_StartDelta_mV`, `Bal_MaxCurrent_mA`, `Bal_WindowTemp_degC`, `Chain_Timeout_ms`, `ADC_AveragingSamples` and `SlaveCount` require cell-chemistry supplier data, AFE Safety Manual confirmation and BMS-master sign-off; all are *(illustrative)* or *(assumption)* in this dossier.

---

## 9. References

All sources accessed **2026-12-26**:

1. Public automotive battery cell-controller factsheet (7–14 channels, ±3.9 mV aged total error, isolated 2 Mbps differential daisy chain, 8-bit CRC, up to 63 nodes, sleep-mode OV/UV/OT monitoring, ASIL-D system support) — https://www.nxp.com/docs/en/fact-sheet/MC33771C2CFS.pdf (accessed 2026-12-26)
2. Public automotive battery cell-controller datasheet Rev. 4.1 (6 March 2026, TPL isolated daisy chain, SEooC Safety Manual conditions) — https://www.nxp.com/docs/en/data-sheet/MC33772C-DS.pdf (accessed 2026-12-26)
3. ISO 26262-3:2018, Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
4. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
5. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
6. ISO/TR 9968:2023, Application of ISO 26262 to generic rechargeable energy storage systems — https://www.iso.org/standard/83638.html (accessed 2026-12-26)
7. ISO 21448:2022, Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
8. UNECE UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
9. 49 CFR §571.305, FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
10. ISO 6469-1:2019, Electrically propelled road vehicles — Safety specifications — Part 1: RESS — https://cdn.standards.iteh.ai/samples/68665/d01b89910b5845adb8e47ee05058c2d6/ISO-6469-1-2019.pdf (accessed 2026-12-26)
11. ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html (accessed 2026-12-26)
12. UNECE proposal for UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
13. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
15. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
16. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
17. ISO 13400, Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
18. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
19. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
20. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
21. UNECE UN Regulation No. 156 (01 series) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
22. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
23. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
24. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
25. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-01]`, `[S-06]`..`[S-11]`, `[S-17]`..`[S-18]`, `[S-25]`..`[S-27]`, `[S-42]`..`[S-43]`, `[S-46]`, `[S-50]` (accessed 2026-12-26)

