# ECU-NW-TSYNC Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-tsync.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-tsync.md).

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-TSYNC-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-TSYNC-001` | GNSS qualification and grandmaster startup | GNSS receiver, `SWC-NW-TSYNC-GNSS`, `SWC-NW-GPTP-GM` | Authenticated wake and 1PPS acquisition | 1PPS plausibility → oscillator steering → PHC lock → primary domain enable → `StbM` valid | Qualified primary timebase active | `UC-NW-001`, `REQ-NW-PERF-001` |
| `UC-TSYNC-002` | Primary gPTP domain distribution | `SWC-NW-GPTP-GM`, `ECU-NW-SW`, end stations | Periodic `Sync`/`Follow_Up`/`Announce` | Static port config or BTCA → PHC timestamp → residence correction at bridges → `StbM` and DDS timestamp coherence | <= 1 us target over <= 7 hops *(illustrative)* | `UC-NW-005`, `REQ-NW-IF-004` |
| `UC-TSYNC-003` | Dual-domain hot standby and IWF selection | `SWC-NW-GPTP-HSBY`, `HPC-ADAS` secondary GM | Primary GM or path loss | Domain quality check → Drift_Tracking TLV → IWF time transform → hot-standby selection without BMCA → `syncStatus` update | Fusion keeps valid time or rejects frames | `UC-NW-005`, `REQ-NW-PERF-001` |
| `UC-TSYNC-004` | GNSS spoof / 1PPS loss and holdover | `SWC-NW-TSYNC-GNSS`, OCXO/TCXO | 1PPS jump, spoof suspicion or antenna loss | Plausibility rejection → freeze steering → OCXO/TCXO holdover → report `HOLDOVER` and oscillator drift bounds | Bounded drift inside calibration budget | `REQ-NW-SF-003`, `REQ-NW-IF-004` |
| `UC-TSYNC-005` | Time-integrity skew rejection and ADS safe reaction | `SWC-NW-GPTP-HSBY`, `HPC-ADAS`, safety island | Phase/frequency discontinuity or dual-domain skew | Reject high-skew update → publish `TIME_INVALID` → fusion discards stamped frames → MRM request over independent channel | No ADS action on invalid time | `UC-NW-007`, `REQ-NW-SF-003` |
| `UC-TSYNC-006` | CAN time reference and authenticated calibration | `SWC-NW-TSYNC-STBM`, `ZCU-*`, `ECU-NW-DIAG` | Periodic CAN sync or `0x29`-authenticated calibration write | `StbM` → CAN time reference / E2E supervision → DID/RID readout → signed calibration activation or rollback | Rim nodes aligned or explicitly unsynchronised | `REQ-NW-IF-004`, `REQ-NW-CFG-001` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-FR-001` | `ECU-NW-TSYNC` shall act as gPTP time transmitter for the primary domain, transmitting IEEE 802.1AS-2025 `Sync`, `Follow_Up`, `Announce` and responding to pDelay using a PHC disciplined by qualified GNSS 1PPS. | Normative gPTP grandmaster baseline | ASIL-D *(illustrative)* / P1 | `REQ-NW-PERF-001`, `REQ-NW-IF-004`, IEEE 802.1AS-2025 | `STP-TSYNC-001` gPTP conformance |
| `REQ-TSYNC-FR-002` | On ADS variants, the time authority shall support two gPTP domains with hot standby without BMCA dependency, domain quality determination, an interworking function transforming two domain times to one application time, and the `Drift_Tracking` TLV. | IEEE 802.1ASdm-2024 consolidated into 802.1AS-2025 Clause 18 | ASIL-D *(ADS variant, assumption)* / P1 | `REQ-NW-PERF-001`, `UC-NW-005` | `STP-TSYNC-002` dual-domain failover |
| `REQ-TSYNC-FR-003` | The time authority shall publish AUTOSAR `StbM` time with an explicit `syncStatus` (synced / holdover / free-running / invalid) and provide a CAN time-sync reference to zone/rim consumers. | `REQ-NW-IF-004`; AP/CP time distribution | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, `IF-SDV-004` | `ITP-TSYNC-001` StbM/CAN reference |
| `REQ-TSYNC-FR-004` | The time authority shall reject gPTP updates with phase/frequency discontinuity or dual-domain skew above the calibrated threshold and publish `TIME_INVALID` instead of a silently corrected time. | Time integrity per IEEE 802.1AS-2025 | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-003`, `UC-NW-007` | `STP-TSYNC-002` skew-injection test |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-PERF-001` | Primary gPTP shall maintain <= 1 us accuracy over <= 7 hops *(illustrative target; IEEE 802.1AS / 802.1ASdm drift TLV cites 1 us over 100 hops)* with an automotive fusion budget of +/- 500 ns *(assumption; TU/e measures < +/- 100 ns at 3 hops on NXP switch hardware)*. | Sourced accuracy envelope; vehicle budget pending calibration | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5, §4 | `STP-TSYNC-001` offset measurement |
| `REQ-TSYNC-PERF-002` | Dual-domain hot-standby failover shall complete within a measured end-station recovery budget *(secondary field report measured 180 ms vs 50 ms assumed budget; measured value is a calibration gate, not an assumed pass)* without discontinuity in application time. | Field lesson: recovery can exceed budget | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3, §2.5 | `STP-TSYNC-002` GM-cut recovery bench |
| `REQ-TSYNC-PERF-003` | GNSS 1PPS loss shall transition to OCXO/TCXO holdover with drift <= 1 us over <= 30 s *(illustrative)*, and `syncStatus` shall indicate `HOLDOVER` within <= 20 ms *(illustrative)*. | Bounded holdover and immediate status propagation | ASIL-D *(illustrative)* / P1 | `REQ-NW-IF-004`, `REQ-NW-SF-003` | `STP-TSYNC-001` GNSS cut HIL |
| `REQ-TSYNC-PERF-004` | `StbM` time distribution and `syncStatus` propagation to `HPC-ADAS` and `ECU-NW-SW` shall add <= 1 ms *(illustrative)* so fusion validity flags stay within the <= 20 ms supervision FTTI. | Fusion deadline alignment | ASIL-D *(illustrative)* / P1 | `REQ-NW-PERF-003`, `REQ-NW-IF-004` | `ITP-TSYNC-001` timestamped HIL |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-SF-001` | No `ECU-NW-TSYNC` fault shall remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those remain on G1/G4 local islands with independent supply and clock. | Time is an enabling signal, not an actuator path | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-001`, `SF-SDV-001` | FMEA/FTA + `ATP-TSYNC-003` |
| `REQ-TSYNC-SF-002` | On GNSS spoof/plausibility fault, oscillator fault, Announce timeout or holdover expiry, the time authority shall invalidate `syncStatus` within FTTI <= 20 ms *(illustrative)* and `HPC-ADAS` shall reject unsynchronised sensor frames and request MRM over the independent safety channel. | Prevent unsafe use of invalid time | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-003`, `UC-NW-007` | `STP-TSYNC-002` fault injection + MRM |
| `REQ-TSYNC-SF-003` | Primary/secondary time selection, skew-validity bitmap and holdover timer shall be stored dual-inverted with independent CRC and monitored by the lockstep safety core, with freedom from interference against QM GNSS/V2X workloads. | ISO 26262-6 Annex D/E; FFI | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-004`, `HWE-SDV-003` | `UTP-TSYNC-003` MC/DC + FFI stress |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-SEC-001` | GNSS 1PPS and time-of-day shall be subject to plausibility checks (jump rate, satellite count, spoof/anomaly indicator *(assumption)*) before disciplining the PHC; unqualified sources shall not steer the vehicle timebase. | GNSS spoofing/jamming TARA | ASIL-D / SEC / P1 | `REQ-NW-SEC-002`, ISO/SAE 21434 TARA | `STP-TSYNC-002` spoof/jump injection |
| `REQ-TSYNC-SEC-002` | gPTP `Announce`/`Sync` on safety domains shall be statically configured or authenticated per CSMS; rogue timeTransmitter announcements shall be rejected and reported as SEv/QSEv to `ECU-NW-FW` IdsM. | Static external port configuration preferred for automotive hot standby | SEC / P1 | `REQ-NW-SEC-001`, IEEE 802.1AS-2025 hot standby | `ITP-TSYNC-002` rogue GM test |
| `REQ-TSYNC-SEC-003` | Time calibration, domain selection and holdover parameter writes shall require `0x29` Authentication (with `0x27` only for legacy workshop compatibility) and HSM-verified signed calibration; time-integrity failures shall produce StbM-timestamped QSEv. | ISO 14229-1:2026; UN R155/R156 | SEC / P1 | `REQ-NW-SEC-003`, `REQ-NW-SEC-004` | `STP-TSYNC-003` auth bypass test |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-DIAG-001` | `ECU-NW-TSYNC` shall report only its own Dem DFCs — `TSYNC_GNSS_PLAUSIBILITY`, `TSYNC_HOLDOVER_ACTIVE`, `TSYNC_HOLDOVER_EXPIRED`, `TSYNC_DUAL_DOMAIN_SKEW`, `TSYNC_DISCONTINUITY`, `TSYNC_PHC_FAULT`, `TSYNC_TIME_INVALID` — via `0x19` through the diagnostic gateway. | No proxy-path target-DTC fabrication | ASIL-D *(illustrative)* / P1 | `REQ-NW-DIAG-003`, `SF-SDV-003` | `STP-TSYNC-003` DFC sweep |
| `REQ-TSYNC-DIAG-002` | The time authority shall support `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E` and DID/RID readouts for `syncStatus`, domain numbers, PHC offset, GNSS quality, holdover drift and failover count *(numbers at variant freeze)*. | Field diagnosability of time integrity | ASIL-D *(illustrative)* / P2 | `REQ-NW-DIAG-002` | `STP-TSYNC-003` UDS sweep |
| `REQ-TSYNC-DIAG-003` | During OTA time-calibration campaigns the authority shall stage inactive calibration, verify CRC/signature, and activate at a domain epoch boundary with LKG rollback within <= 5 s *(illustrative)* on abort. | UN R156 safe update | ASIL-D *(illustrative)* / P1 | `REQ-NW-DIAG-004`, `NFR-SDV-004` | OTA abort/rollback test |
| `REQ-TSYNC-DIAG-004` | Time faults shall not fabricate consumer ECU DTCs; receiving nodes log their own sync-loss DFCs, while TSYNC reports only its own grandmaster/holdover DFCs and QSEv. | Fault attribution discipline | ASIL-D *(illustrative)* / P2 | `REQ-NW-DIAG-003` | `STP-TSYNC-003` disconnect test |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-CFG-001` | `ECU-NW-TSYNC` shall select one signed time configuration for `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` at boot from the active A/B slot with last-known-good fallback. | Variant portability | ASIL-D *(illustrative)* / P1 | `REQ-NW-CFG-001`, `DOM-SDV-003` | `ATP-TSYNC-001` variant matrix |
| `REQ-TSYNC-CFG-002` | Dual-domain hot standby, domain numbers, static external port-configuration map, IWF placement, `Drift_Tracking` TLV enablement, per-hop asymmetry compensation and skew threshold shall be signed calibration per IEEE 802.1AS-2025 / 802.1DG-2025. | Production dual-domain layout varies by OEM | ASIL-D *(assumption)* / P1 | `REQ-NW-CFG-002`, `REQ-NW-PERF-001` | Config audit + `STP-TSYNC-002` |
| `REQ-TSYNC-CFG-003` | Holdover duration, GNSS plausibility thresholds and recovery-budget targets shall be measured on target hardware and frozen per variant; dual-domain hot standby is ADS-grade, not a universal volume default. | Field lesson: assumed recovery budgets can fail | ASIL-D *(assumption)* / P1 | [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.3, §6 G3 | `STP-TSYNC-002` measurement sign-off |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-IF-001` | gPTP interface shall conform to IEEE 802.1AS-2025 `Sync`, `Follow_Up`, `Announce`, pDelay and, where dual-domain is enabled, `Drift_Tracking` TLV and phase/frequency discontinuity indication; 802.1ASdm-2024 hot standby is consolidated in AS-2025. | Primary standard baseline | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, IEEE 802.1AS-2025 | `STP-TSYNC-001` protocol conformance |
| `REQ-TSYNC-IF-002` | AUTOSAR `StbM` shall expose `TimeBaseIndication`, `syncStatus` and qualified time to AP `ara::com`, DDS participants and CP COM consumers, with E2E/CRC protection of status where safety-relevant. | Cross-platform time distribution | ASIL-D *(assumption)* / P1 | `REQ-NW-IF-004`, `IF-SDV-004` | `ITP-TSYNC-001` StbM conformance |
| `REQ-TSYNC-IF-003` | A CAN time-sync reference shall be emitted on configured rim buses at a variant-calibrated period *(illustrative: 100 ms)* for legacy consumers, with explicit unsynchronised indication when `syncStatus` is invalid. | Legacy CAN consumer alignment | QM / ASIL-B *(illustrative)* / P2 | `REQ-NW-IF-004` | `ITP-TSYNC-001` CAN capture |
| `REQ-TSYNC-IF-004` | GNSS 1PPS and time-of-day interface shall provide validity/spoof indicators *(assumption)*; 100/1000BASE-T1 PHC timestamped ports shall connect through `ECU-NW-SW` for both primary and secondary domains. | Sensor and transport boundary | ASIL-D *(assumption)* / P1 | `REQ-NW-PERF-001`, `REQ-NW-IF-004` | `STP-TSYNC-001` GNSS + PHC bench |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-TSYNC-ENV-001` | Time/GNSS hardware shall meet UN R10 EMC, ISO 16750 electrical/environmental loads and LV 124 qualification *(variant-specific test plan pending)*; GNSS antenna path shall tolerate conducted/radiated interference without corrupting PHC discipline. | Regulatory and timing integrity under EMC | ASIL-D *(supporting, illustrative)* / P1 | `REQ-NW-ENV-003` | `STP-TSYNC-003` EMC/LV 124 |
| `REQ-TSYNC-ENV-002` | OCXO/TCXO holdover accuracy shall be verified over -40 to 105 °C ambient *(illustrative envelope; silicon/oscillator limit sourced at variant freeze)*; thermal derate shall prioritise time integrity over non-safety workloads. | Oscillator drift is temperature-dependent | ASIL-D *(illustrative)* / P1 | `REQ-NW-ENV-004` | `STP-TSYNC-003` thermal chamber |
| `REQ-TSYNC-ENV-003` | Independent filtered supply shall survive cold-crank from 6 V *(illustrative)*; whole-vehicle parked quiescent <= 30 mA *(illustrative)* with GNSS/OCXO sleep scheduling; supply transients shall not create a phase discontinuity. | Power-transient time integrity | ASIL-D *(illustrative)* / P2 | `REQ-NW-ENV-002`, `REQ-NW-ENV-004` | `STP-TSYNC-003` power cycling |

### 2.3 Hardware / Partition Architecture (HWE)

```mermaid
flowchart LR
  subgraph TIME["Time sources and oscillator"]
    GNSS["GNSS antenna receiver 1PPS ToD validity"]
    OCXO["OCXO TCXO holdover oscillator"]
    PPS["1PPS plausibility comparator"]
  end
  subgraph HOST["HPC-CENTRAL time partition"]
    PHC["Dual-domain PHC and timestamp unit"]
    M7["Lockstep safety monitor dual-inverted state"]
    A53["AP gPTP daemon IWF StbM"]
    HSM["HSM signed calibration and crypto"]
    XRDC["Hypervisor and XRDC isolation"]
  end
  subgraph NET["External time consumers"]
    SW["ECU-NW-SW dual-domain gPTP transit"]
    GM2["HPC-ADAS secondary GM domain"]
    STB["StbM and CAN time-sync reference"]
    SAFE["ECU-SY-SAFE independent safety gate"]
  end
  GNSS --> PPS
  OCXO --> PPS
  PPS --> PHC
  PHC --> A53
  PHC --> M7
  HSM --> A53
  HSM --> M7
  XRDC --> A53
  XRDC --> M7
  A53 --> SW
  GM2 --> SW
  A53 --> STB
  M7 -->|"syncStatus invalidation"| SAFE
```

Traces `HWE-NW-001`, `REQ-TSYNC-SF-003`, `REQ-TSYNC-ENV-002`.

---
