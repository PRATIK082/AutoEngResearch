# ECU-ZC-REF Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-zc-ref.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-zc-ref.md).

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-ZC-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-ZC-001` | Authenticated wake and eFuse rail sequencing | Wake source, `SWC-ZC-PWR-EFUSE`, `ZCU-FL` safety island | PEPS/door or scheduled timer *(assumption)* | Wake attribution → eFuse group soft-start with current read-back → power-mode ack to `ECU-NW-CGW` | `ZCU-FL` rails stable; safety island active | `UC-NW-001`, `REQ-NW-ENV-002` |
| `UC-ZC-002` | Rim I/O and body PDU aggregation | `SWC-ZC-RIM-IO`, rim sensors/actuators | Hardwired/LIN/CAN FD input change | Debounce → sensor plausibility → E2E-protected body PDU → safe-default substitution on invalid frame | Zone state published; no invalid PDU forwarded | `UC-NW-002`, `REQ-NW-FR-001` |
| `UC-ZC-003` | Baseline S2S PDU translation | `SWC-NW-S2S-TRANS`, `ECU-NW-CGW` | ISignal-PDU or SOME/IP event | E2E/SecOC check → COM translation → SOME/IP serialization → E2E CRC/MAC recompute | AP consumer sees valid event; CP actuator sees valid PDU | `UC-NW-003`, `REQ-NW-FR-002` |
| `UC-ZC-004` | Baseline UDS/Dem target diagnostics | `ECU-NW-DIAG`, `SWC-ZC-BASE-UPDATE` | Routed UDS `0x22`/`0x19`/`0x2E` via `ECU-NW-CGW` | `0x29` role check → DID/RID allowlist → response + own `Dem` event | Target diagnostics served under `ZCU-FL` identity; no fabricated peer DTC | `UC-NW-010`, `REQ-NW-DIAG-003` |
| `UC-ZC-005` | A/B baseline software update with rollback | `ECU-SY-UCM`, `SWC-ZC-BASE-UPDATE` | Signed campaign manifest | `0x10 0x02`, `0x28`, `0x85 02` → inactive slot staging → HSM signature check → `0x85 01`/`0x28 01` restore → trial boot | Active slot valid or last-known-good retained | `UC-NW-011`, `NFR-SDV-004` |
| `UC-ZC-006` | Degraded-zone safe state on heartbeat or eFuse fault | `ZCU-FL` safety island, `ECU-SY-SAFE` | 3-miss / 60 ms heartbeat *(illustrative)* or eFuse trip | Inhibit comfort loads → safe-default rim outputs → inherit `ZCU-FL` degraded state → report own `Dem` DFC | Brake/steer/HV loops unaffected locally | `UC-NW-006`, `ALG-SDV-002` |

### 2.2 Mandatory requirement types (32 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*. **Status**: Approved for the requirement baseline; pending OEM HARA/TARA and `ZCU-FL` integration sign-off on all illustrative values.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-FR-001` | `ECU-ZC-REF` shall aggregate regional CAN FD/LIN rim signals and expose zone state as SOME/IP events; an invalid PDU shall be substituted by a configured safe default, never forwarded. | HIL injection of corrupt PDU; verify safe-default substitution and own `Dem` event. | ASIL-B / P1 | `REQ-NW-FR-001`; `SWC-ZC-RIM-IO` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.1 |
| `REQ-ZC-FR-002` | The baseline shall translate between CP signal-based PDUs and AP SOME/IP services via the CP Translation SWC, preserving payload serialisation and recomputing E2E CRC/MAC after layout change. | CP-to-AP and AP-to-CP conformance test (`STS_S2S_00001`). | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-FR-002`, `REQ-NW-IF-003`; `SWC-NW-S2S-TRANS` | AUTOSAR CP R24-11 Layered Software Architecture [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) — accessed 2026-12-26 |
| `REQ-ZC-FR-003` | `SWC-ZC-PWR-EFUSE` shall control zonal eFuse groups with soft-start, current/voltage/temperature monitoring, overcurrent trip and wake-source attribution on the shared `ZCU-FL` hardware. | eFuse inrush and short-circuit bench test with channel read-back. | ASIL-B(D) *(illustrative)* / P1 | `UC-ZC-001`, `REQ-NW-ENV-002` | [legacy handbook](../../../ecus/zone-controller/README.md) §1; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §8 |
| `REQ-ZC-FR-004` | The baseline shall provide target-side UDS/Dem handling and A/B update staging under `ECU-SY-UCM` without creating a separate diagnostic identity or second hardware ECU *(assumption)*. | Diagnostic address map and campaign integration test. | ASIL-B / P1 | `REQ-NW-CFG-001`; `SWC-ZC-BASE-UPDATE` | AUTOSAR CP R24-11 Dcm; [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-PERF-001` | `ZoneHeartbeat` shall be emitted at 20 ms period with 3 consecutive missed frames / 60 ms debounce before zone degradation *(illustrative)*. | Timestamped heartbeat-loss HIL test. | ASIL-D supporting *(illustrative)* / P1 | `REQ-NW-PERF-003`; `ZCU-FL` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZC-PERF-002` | eFuse overcurrent trip and load shedding shall react within 10 ms *(illustrative)* while preserving independent `ZCU-FL` safety-island supply. | Current-step trip bench with safety-rail voltage trace. | ASIL-B(D) *(illustrative)* / P1 | `REQ-ZC-FR-003` | Engineering budget *(illustrative)* |
| `REQ-ZC-PERF-003` | Baseline S2S translation and PDU routing shall add <= 1.2 ms per direction *(illustrative)*; body CAN FD bus load <= 45 % at 2 Mbit/s data phase *(illustrative)*. | WCET trace and worst-case traffic-matrix bus-load measurement. | ASIL-B(D) / P2 | `REQ-NW-PERF-002` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.2 |
| `REQ-ZC-PERF-004` | Power-mode transition shall complete within 200 ms *(illustrative)* and wake propagation to `HPC-CENTRAL` <= 250 ms *(illustrative)*. | Wake and mode-transition latency bench. | QM / P2 | `REQ-NW-PERF-003` | [legacy handbook](../../../ecus/zone-controller/README.md) §5 |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-SF-001` | Baseline faults, eFuse trips or rim bus-off shall not remove braking, steering, airbag, HV contactor or propulsion-inhibition paths; those loops remain on G1/G4 safety islands with independent supply and clock. | FMEA/FTA + HIL power-cut of `ZCU-FL` application rail; verify local actuator path intact. | ASIL-D *(context from `ZCU-FL`)* / P1 | `REQ-NW-SF-001`, `HAZ-ZC-001` | ISO 26262:2018 [URL](https://www.iso.org/standard/68383.html) — accessed 2026-12-26 |
| `REQ-ZC-SF-002` | `ZCU-FL` safety island shall implement lockstep/program-flow monitoring and dual-inverted safety state detection within FTTI <= 20 ms *(illustrative)*; baseline SWCs shall not write directly to safety-state storage. | Fault injection on lockstep core and safety-state storage; API isolation audit. | ASIL-D *(host)* / P1 | `REQ-NW-SF-002`; `HAZ-ZC-001` | ISO 26262-9:2018 Clause 5.4.9/Table 1 — accessed 2026-12-26 |
| `REQ-ZC-SF-003` | Invalid rim PDU or E2E/SecOC failure shall be substituted by configured safe default within one scheduling cycle *(illustrative: 10 ms)*, never forwarded to actuators. | E2E CRC/counter/DataID fault injection. | ASIL-B(D) *(illustrative)* / P1 | `REQ-ZC-FR-001`, `REQ-ZC-PERF-003` | AUTOSAR E2E Transformer — accessed 2026-12-26 |
| `REQ-ZC-SF-004` | Freedom from interference shall be preserved between baseline QM/ASIL-B SWCs and `ZCU-FL` ASIL-D island by memory partitioning, WdgM supervision and TSN class-A separation. | FFI audit and resource-starvation stress test. | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-SF-004`; `HAZ-ZC-001` | ISO 26262-9:2018 — accessed 2026-12-26 |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-SEC-001` | Baseline CAN FD PDU groups shall carry AUTOSAR SecOC MAC and freshness counter; tampered or replayed frames shall be dropped and counted. | Wire capture + replay injection on rim CAN FD. | SEC / P1 | `REQ-NW-SEC-002` | AUTOSAR FO R24-11 SecOC; ISO/SAE 21434:2021 — accessed 2026-12-26 |
| `REQ-ZC-SEC-002` | Target-side UDS write, actuator and flash services shall require `0x29` Authentication (preferred over `0x27` SecurityAccess), standstill < 5 km/h *(illustrative)* and voltage checks; `0x27` is restricted to documented legacy G5 compatibility. | Unauthenticated `0x2E`/`0x2F`/`0x31`/`0x34` return NRC `0x33`/`0x34` *(illustrative)*. | ASIL-B / SEC / P1 | `REQ-NW-SEC-003`; `ECU-NW-DIAG` | ISO 14229-1:2026 [URL](https://www.iso.org/standard/87962.html) — accessed 2026-12-26 |
| `REQ-ZC-SEC-003` | Baseline software update shall verify HSM-backed signature and anti-rollback counter before slot activation and restore `0x85 01`/`0x28 01` on abort or timeout. | Tampered image and downgrade attack tests; forced abort test. | SEC / P1 | `REQ-ZC-FR-004`, `UC-ZC-005` | UN R156 01 series (in force 2026-06-04); ISO 21434 |
| `REQ-ZC-SEC-004` | No baseline SWC shall expose a direct OBD/DoIP socket or SOVD HTTP endpoint; external diagnostics and SOVD classic-adapter requests shall arrive only via `ECU-NW-DIAG` and `ECU-NW-CGW` with allowlisted logical addressing. | Port scan and negative routing test from OBD. | SEC / P1 | `REQ-ZC-SEC-002`; `ECU-NW-DIAG` | ISO 13400-2:2025 (TLS 3496 optional, `0xE0` central security); ISO 17978-3:2026 — accessed 2026-12-26 |

#### 2.2.5 Diagnostics requirements (UDS / DoIP / DTC / DID / RID)

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-DIA-001` | As a UDS target behind `ECU-NW-DIAG`/DoIP, the baseline shall support `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27` (legacy), `0x28`, `0x29`, `0x2E`, `0x2F`, `0x31`, `0x3E`, `0x85` under the `ZCU-FL` diagnostic identity. | Target-side UDS service matrix via routed DoIP and UDSonCAN. | ASIL-B / P1 | `REQ-NW-DIAG-002`; `SWC-ZC-BASE-UPDATE` | ISO 14229-1:2026; ISO 15765-2 — accessed 2026-12-26 |
| `REQ-ZC-DIA-002` | The baseline shall report its own `Dem` DFCs for eFuse trip, rim PDU E2E/SecOC loss, heartbeat loss and route CRC mismatch, with freeze frame and StbM timestamp; it shall **not** fabricate peer-ECU DTCs. | Branch disconnect test; verify own DFC + receiver-side generic `U0140-87` *(illustrative OEM mapping)* only on affected receiver. | ASIL-B / P2 | `REQ-NW-DIAG-003`; `HAZ-ZC-001` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.5, §9 |
| `REQ-ZC-DIA-003` | During OTA campaigns the baseline shall honor `0x28` CommunicationControl and `0x85 02` DTC suspension for its own subsystem only, and guarantee `0x85 01`/`0x28 01` restoration within <= 5 s *(illustrative)* of session end or timeout. | Campaign abort fault injection with `Dem` retention audit for safety events. | ASIL-B / P1 | `REQ-ZC-FR-004`, `REQ-ZC-SF-004` | UN R156 01 series; ISO 14229-1:2026 |
| `REQ-ZC-DIA-004` | Diagnostic data exposed to SOVD shall be mediated by the `ECU-NW-DIAG` SOVD Classic Diagnostic Adapter with OAuth role-to-`0x29` mapping; the baseline shall not accept OAuth tokens directly. | SOVD `/faults` read + direct-token denial test. | QM / SEC / P2 | `REQ-DIAG-IF-003`; `ECU-NW-DIAG` | ISO 17978-1:2026; ISO 17978-3:2026 — accessed 2026-12-26 |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-CFG-001` | `ECU-ZC-REF` shall be instantiated as a software baseline on `ZCU-FL` for `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`, never as a second hardware box *(assumption)*. | Variant BOM, partition manifest and diagnostic address map review. | QM / P2 | `REQ-NW-CFG-001` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6, §8 |
| `REQ-ZC-CFG-002` | The baseline shall load a CRC-protected static PDU route table with signed update and last-known-good fallback; a CRC mismatch shall inhibit forwarding. | Corrupt route-table NVM bench test. | ASIL-B(D) / P1 | `REQ-NW-CFG-003` | [D7 derivation](../domains/07-zonal-gateways-and-hpc.md) §3.6 |
| `REQ-ZC-CFG-003` | eFuse channel map, LIN cluster schedule, rim DID catalogue and `0x27`/`0x29` security-level assignment shall be derived from the signed `VariantManifest` with VIN/variant hash binding. | Variant-swap bench test and CRC audit. | ASIL-B / SEC / P2 | `REQ-ZC-CFG-001` | UN R156 01 series; [legacy handbook](../../../ecus/zone-controller/README.md) §2 |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-IF-001` | `VehicleSpeed` (20 ms period, 100 ms timeout *(illustrative)*), `ZoneHeartbeat`, `DoorLockCommand` *(illustrative)* and `eFuseStatus` shall carry AUTOSAR E2E CRC, alive counter and DataID; CAN FD 64-byte payload per ISO 11898-1 and LIN at 20 kbit/s per ISO 17987. | E2E profile conformance check; bus-load measurement. | ASIL-B(D) / P1 | `REQ-NW-IF-001` | ISO 11898-1:2024 [URL](https://www.iso.org/standard/86384.html); ISO 17987 — accessed 2026-12-26 |
| `REQ-ZC-IF-002` | SOME/IP and SOME/IP-SD services shall use big-endian wire serialisation per AUTOSAR SOME/IP protocol; OfferService/SubscribeEvent and eventgroups shall be gated by `BswM`/PNC state. | SOME/IP conformance capture of header, serialisation and SD entries. | ASIL-B / P1 | `REQ-NW-IF-002`; `SWC-NW-S2S-TRANS` | AUTOSAR FO R24-11 SOME/IP Protocol [URL](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) — accessed 2026-12-26 |
| `REQ-ZC-IF-003` | CP/AP interoperability shall use the Translation Software Component in CP with PortInterfaces and SOME/IP serialisation; IEEE 1722 TSCF/NTSCF ACF tunneling is a forward-compatible option only *(DRAFT / CDD-only limitation)*. | AP-CP S2S system test and ACF subtype check where enabled. | ASIL-B / P1 | `REQ-NW-IF-003` | AUTOSAR CP R24-11 `IEEE1722Tp` SWS [URL](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_IEEE1722TransportLayer.pdf) — accessed 2026-12-26 |
| `REQ-ZC-IF-004` | Baseline events shall consume `StbM` time distributed by `ECU-NW-TSYNC` over IEEE 802.1AS-2025 and provide a CAN time-sync reference where configured. | BMCA convergence and cross-node timestamp offset test. | ASIL-B / P2 | `REQ-NW-IF-004` | IEEE 802.1AS-2025 [URL](https://standards.ieee.org/ieee/802.1AS/11968) — accessed 2026-12-26 |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Acceptance / verification | ASIL / Priority | Trace | Source / basis |
|---|---|---|---|---|---|
| `REQ-ZC-ENV-001` | The baseline shall operate within `ZCU-FL` power and thermal envelope *(illustrative: 6–10 W typical, 16 W peak during eFuse inrush)* with no separate cooling provision. | Bench power and thermal soak on `ZCU-FL` hardware. | QM / P2 | `REQ-NW-ENV-001` | [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §4 |
| `REQ-ZC-ENV-002` | Parked quiescent contribution <= 2 mA *(illustrative)* within <= 5 mA per-ZCU target *(illustrative)* using TC10 sleep on 1000BASE-T1 PHYs and partial networking on CAN FD. | Quiescent-current measurement after sleep timer expiry. | QM / P2 | `REQ-NW-ENV-002` | `NFR-SDV-003` *(illustrative)* |
| `REQ-ZC-ENV-003` | Shared `ZCU-FL` hardware shall meet UN R10 EMC, ISO 16750 environmental/electrical load and LV 124 component requirements *(variant-specific test plan pending)*; safety and consumer trunks remain physically separated. | EMC chamber, thermal cycling, supply transient and load-dump tests. | ASIL-D supporting / P2 | `REQ-NW-ENV-003` | UN R10; ISO 16750; LV 124 — accessed 2026-12-26 |

---
