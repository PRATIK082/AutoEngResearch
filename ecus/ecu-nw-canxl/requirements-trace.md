# ECU-NW-CANXL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

## 2. Use Cases and Mandatory Requirement Catalogue

### 2.1 Use cases (`UC-CANXL-*`)

| UC ID | Use case | Actors | Trigger | Main flow | Postcondition | Trace |
|---|---|---|---|---|---|---|
| `UC-CANXL-001` | Authenticated XL trunk activation | `ECU-NW-CGW`, `SWC-NW-CANXL-DRV`, `SWC-NW-CANXL-CSEC` | Signed wake and diagnostic session request | eFuse rail stable → `CanXL_Init` → AF/VCID/SDT filter load → HSM key slot unlock → freshness sync → 3 clean frames | XL trunk active with CANsec enabled or explicitly disabled per variant policy | `UC-NW-001`, `REQ-NW-CANXL-CFG-001` |
| `UC-CANXL-002` | Bulk flash download over XLFF frames | Workshop tester, `ECU-NW-DIAG`, `SWC-NW-CANXL-DIAG`, `SWC-NW-CANXL-BRIDGE` | `0x10 0x02` + `0x29` Authentication + `0x34` RequestDownload | 2,048-byte XLFF segments → PCRC/FCRC/CANsec verify → admission control → DoIP or ISO-TP forwarding → `0x36` TransferData + `0x37` | Inactive A/B slot staged with CRC and signature check; RXSWIN recorded | `UC-NW-011`, `REQ-NW-DIAG-004`, UN R156 01 series |
| `UC-CANXL-003` | CAN XL to CAN FD diagnostic fallback | `SWC-NW-CANXL-BRIDGE`, `ECU-NW-CGW`, rim ZCU | Bus-off, FCRC storm or freshness desync | Fail-silent on XL trunk → `Dem` event → trunk-validity flag → CAN FD ISO-TP segmentation via `ECU-NW-CGW` | Diagnostic service continues at reduced throughput; no safety loop affected | `UC-NW-006`, `REQ-NW-DIAG-003` |
| `UC-CANXL-004` | CANsec authenticated frame exchange and key refresh | `SWC-NW-CANXL-CSEC`, HSM, peer XL node | SEC bit set in XL control field | 4-byte CANsec header parse → secure channel ID and freshness check → 16-byte trailer tag verify → key-slot rotation under `0x29` | Replay and tampered frames discarded; security event logged | `UC-NW-008`, `REQ-NW-SEC-001`, CiA 613-2 |
| `UC-CANXL-005` | Priority-ID admission and long-frame anti-starvation | `SWC-NW-CANXL-BRIDGE`, XL trunk talkers | 2,048-byte bulk frame contends with arbitration-phase control frame | Priority/AF classification → token-bucket admission *(illustrative)* → defer bulk segment → forward control frame | Control-frame latency remains bounded; bulk throughput throttled | `UC-NW-004`, `REQ-NW-CANXL-PERF-002` |
| `UC-CANXL-006` | CAN CC/FD/XL mixed-frame coexistence and tunnel | `SWC-NW-CANXL-DRV`, `SWC-NW-CANXL-BRIDGE` | Legacy CAN FD frame or SDT-mapped tunnel frame on XL segment | XLFF/CF/DF classification → SDT dispatch (content-based, CAN CC/FD mapped tunneling, Ethernet node tunneling per CiA 611-1) → E2E/SecOC check → route | Legacy and XL frames coexist without cross-frame CRC confusion | `UC-NW-003`, `REQ-NW-CANXL-IF-002` |

### 2.2 Mandatory requirement types (30 rows)

All eight mandatory types from [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) §3 are covered. Every unsourced numeric value is marked *(illustrative)* or *(assumption)*.

#### 2.2.1 Functional requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-FR-001` | `ECU-NW-CANXL` shall transmit and receive CAN CC, CAN FD and CAN XL data frames per ISO 11898-1:2024, including XL frame format with 1–2,048-byte data fields in one-byte steps, via the AUTOSAR `CanXL` Driver API. | Sourced ISO 11898-1:2024 and CP R24-11 driver baseline | QM / ASIL-B(D) supervision *(illustrative)* / P1 | ISO 11898-1:2024; [CanXL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf); `REQ-NW-FR-001` | `ITP-CANXL-001` frame-format conformance capture |
| `REQ-NW-CANXL-FR-002` | The bridge shall map 11-bit priority ID, 32-bit acceptance field, 8-bit VCID and 8-bit SDT to a CRC-protected static route matrix and dispatch content-based addressing, CAN CC/FD mapped tunneling or Ethernet-frame tunneling per CiA 611-1. | CAN XL separates priority from addressing, enabling 256 logical VCID networks | ASIL-B(D) *(illustrative)* / P1 | [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl), accessed 2026-12-26; `REQ-NW-IF-003` | `ITP-CANXL-002` SDT/VCID matrix test |
| `REQ-NW-CANXL-FR-003` | The bridge shall convert authenticated UDS/ISO-TP diagnostic blocks between CAN XL XLFF frames (<= 2,048 byte), DoIP payloads and CAN FD ISO-TP multi-frame sequences without modifying application payload bytes. | Bulk flash/diagnostic workload requires crossing XL and legacy segments | ASIL-B *(illustrative)* / P1 | ISO 15765-2; ISO 13400-2:2025; `UC-NW-010` | `ITP-CANXL-003` byte-for-byte payload equivalence |
| `REQ-NW-CANXL-FR-004` | `ECU-NW-CANXL` shall never close a G1/G4 actuator loop; it shall expose only a trunk-validity supervision flag to `ECU-NW-CGW` and `ECU-SY-SAFE`. | Determinism before consolidation; fails silent on trunk loss | ASIL-D boundary *(illustrative)* / P1 | `SF-SDV-001`, `REQ-NW-SF-001`, [D7 gap G4](../web-evidence/07-zonal-gateways-and-hpc.md) | `STP-CANXL-002` safety-island independence HIL |

#### 2.2.2 Performance and timing requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-PERF-001` | The CAN XL data phase shall support up to 20 Mbit/s with CAN SIC XL transceivers and mode switching; sustained bulk diagnostic throughput shall be >= 8 Mbit/s *(assumption)* with XL bus load <= 60 % *(assumption)*. | Sourced 20 Mbit/s ceiling; engineering headroom for control frames | QM / ASIL-B *(illustrative)* / P2 | [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl), accessed 2026-12-26; `REQ-NW-PERF-002` | `STP-CANXL-001` bus-load and throughput measurement |
| `REQ-NW-CANXL-PERF-002` | Admission control shall defer bulk XLFF frames of 128–2,048 byte so arbitration-phase control frames experience <= 5 ms additional latency *(illustrative)*; CiA 613-3 fragmentation shall not be assumed available in series baseline. | Prevents long-frame blocking; fragmentation is under development | ASIL-B(D) *(illustrative)* / P1 | CiA 613-3 status on [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl), accessed 2026-12-26 | `ITP-CANXL-002` worst-case blocking HIL |
| `REQ-NW-CANXL-PERF-003` | CANsec verification (4-byte header, 16-byte trailer tag, freshness) shall complete within the receive interrupt plus main-function budget, with receive-to-route latency <= 2 ms *(illustrative)* for authenticated bulk frames. | Bounded bridge latency for diagnostic timing | ASIL-B / SEC / P1 | CiA 613-2; [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event) | `ITP-CANXL-001` timestamped trace |
| `REQ-NW-CANXL-PERF-004` | On XL trunk failure, fallback to CAN FD ISO-TP shall be established within <= 100 ms *(illustrative)* with UDS P2/P2* preserved where supported by `ECU-NW-DIAG`. | Session continuity without safety impact | ASIL-B *(illustrative)* / P2 | `REQ-NW-DIAG-003`, `UC-CANXL-003` | `STP-CANXL-002` fault-injection timing run |

#### 2.2.3 Safety requirements (ISO 26262:2018)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-SF-001` | Loss, corruption or starvation of the CAN XL trunk shall not violate G1/G4 safety goals; affected bulk traffic shall fail silent while local safety islands retain braking, steering, restraint, HV and propulsion inhibition. | Safety-goal independence ISO 26262-9:2018 Clause 5.4.9 | ASIL-D boundary *(illustrative)* / P1 | `HAZ-CANXL-001`, `SF-SDV-001`, `REQ-NW-SF-001` | `ATP-CANXL-003` HARA sign-off; `STP-CANXL-002` |
| `REQ-NW-CANXL-SF-002` | CAN XL frame reception shall check the 13-bit preface CRC (PCRC) and cascaded 32-bit frame CRC (FCRC), discard any frame with CRC or stuff error, and debounce 3 consecutive errors *(illustrative)* before trunk isolation. | Sourced HD=6 cascaded CRC detection; no corrupted payload forwarded | ASIL-B(D) *(illustrative)* / P1 | [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl), accessed 2026-12-26 | `UTP-CANXL-001` CRC fault injection |
| `REQ-NW-CANXL-SF-003` | Trunk-validity state shall be stored dual-inverted with a CRC and evaluated on lockstep safety island within FTTI <= 20 ms *(illustrative)*; a mismatch shall force fail-silent on the XL path. | Dual-inverted safety state per D7 pattern | ASIL-D *(illustrative)* / P1 | `REQ-NW-SF-002`, `SF-SDV-004` | `UTP-CANXL-002` state-corruption injection |
| `REQ-NW-CANXL-SF-004` | Dependent-failure analysis shall cover shared LV supply, clock, CANsec freshness source and `ECU-NW-CGW` route authority before any ASIL decomposition or SEooC-FFI reuse claim is accepted. | ISO 26262-9:2018 Clause 5.4.9 / Table 1 DFA obligation | ASIL-D *(illustrative)* / P1 | `HAZ-CANXL-001`; ISO 26262-9:2018 | `ATP-CANXL-003` DFA audit |

#### 2.2.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-SEC-001` | Where variant policy enables CANsec, every XLFF frame with SEC bit set shall be verified against the 4-byte CANsec header (cipher control, secure channel ID, freshness) and 16-byte authentication tag before routing; invalid frames shall be dropped and logged. | Sourced CiA 613-2 frame structure; controller-resident per R26-11 | SEC / P1 | [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl); [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event), accessed 2026-12-26 | `UTP-CANXL-003` tag and replay fault injection |
| `REQ-NW-CANXL-SEC-002` | CANsec key slots and freshness counters shall reside in HSM-backed storage with authenticated key provisioning under UDS `0x29` Authentication; key material shall never be exposed over CAN XL or DoIP. | UN R155 CSMS critical-element protection; key management listed as CiA 613-2 priority topic | SEC / P1 | ISO/SAE 21434:2021; UN R155 [2025/5]; CiA 613-2 | `ITP-CANXL-004` key-provisioning negative test |
| `REQ-NW-CANXL-SEC-003` | Diagnostic write, flash and CANsec key-refresh services shall require `0x29` Authentication (certificate/PKI); `0x27` SecurityAccess (seed/key) shall be permitted only for legacy non-flash compatibility and shall not authorise XL bulk downloads. | ISO 14229-1:2026 distinguishes `0x27` and `0x29` | SEC / P1 | ISO 14229-1:2026; `REQ-NW-SEC-003` | Negative UDS test expecting NRC `0x34` *(illustrative)* |
| `REQ-NW-CANXL-SEC-004` | `ECU-NW-CANXL` shall report CANsec tag failures, freshness gaps, unauthorised SDT/VCID use and diagnostic denials to `ECU-NW-FW` as security events with rate limiting <= 10 events/s *(illustrative)*. | UN R155 security-event monitoring and IDS mirror | SEC / P2 | `UC-NW-008`, `REQ-NW-SEC-004` | `STP-CANXL-002` IDS mirror conformance |

#### 2.2.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-DIAG-001` | The bridge shall support UDS `0x10` DiagnosticSessionControl, `0x22` ReadDataByIdentifier, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl, `0x34`/`0x36`/`0x37` download/transfer/exit, `0x28` CommunicationControl, `0x85` DTCSettingControl and `0x19` ReadDTCInformation with ISO-TP and DoIP transport mapping. | Unified diagnostic service baseline across XL and fallback paths | ASIL-B *(illustrative)* / P1 | ISO 14229-1:2026, ISO 15765-2, ISO 13400-2:2025; `REQ-NW-DIAG-001` | `ITP-CANXL-003` UDS conformance suite |
| `REQ-NW-CANXL-DIAG-002` | `ECU-NW-CANXL` shall report its own `Dem` events (`CANXL_FCRC_ERR`, `CANXL_BUS_OFF`, `CANXL_CSEC_TAG_FAIL`, `CANXL_LONG_FRAME_BLOCK`, `CANXL_FLASH_ABORT`, `CANXL_CFG_CRC`) via `0x19` and shall not fabricate target-ECU DTCs on proxy paths. | D7 proxy diagnostic ownership rule | ASIL-B *(illustrative)* / P1 | `REQ-NW-DIAG-003` | `STP-CANXL-002` disconnect test: receiver logs its own `U0140-87` *(illustrative OEM-specific mapping)* |
| `REQ-NW-CANXL-DIAG-003` | Before a CAN XL bulk download, the supervisor shall authenticate with `0x29` Authentication, enforce standstill < 5 km/h *(illustrative)* and voltage window 11–16 V *(illustrative)*, and restore `0x85 01` and `0x28 01` on session end, abort or timeout. | Authenticated flash safety and communication restoration | ASIL-B / SEC / P1 | `REQ-NW-DIAG-004`, UN R156 01 series | `ITP-CANXL-004` forced-abort campaign test |
| `REQ-NW-CANXL-DIAG-004` | Flash campaigns routed through the bridge shall carry a signed manifest and RXSWIN record coordinated with `ECU-SY-UCM`, with inactive A/B slot staging and last-known-good rollback. | UN R156 01 series (in force 2026-06-04) SUMS/RXSWIN obligation | ASIL-B / SEC / P1 | UN R156 01 series; `NFR-SDV-004` | `STP-CANXL-002` rollback HIL |

#### 2.2.6 Configuration and variant requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-CFG-001` | Variant configuration shall select CAN XL bit-rate pair (nominal arbitration, XL data phase), CANsec enable flag, VCID/SDT map, priority-ID admission thresholds and CAN FD fallback policy from a signed parameter set. | `CanXlProps` / ECUC parameter sets per R24-11; variant portability G4 | ASIL-B *(illustrative)* / P1 | [CanXL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf); `REQ-NW-CFG-001` | `STP-CANXL-001` variant parameter audit |
| `REQ-NW-CANXL-CFG-002` | CANsec shall be variant-gated: enabled on `VAR-CEV-001` flash trunks and optionally on `VAR-CVAN-001` fleet tools; disabled trunks shall enforce physical/service isolation so unauthenticated XL frames cannot reach safety or flash services. | CANsec is optional add-on in CiA 613-2; R26-11 supports CAN XL but not yet CAN FD | SEC / P1 | CiA 613-2; AUTOSAR R26-11 Q&A | `ITP-CANXL-004` negative connect test |
| `REQ-NW-CANXL-CFG-003` | Route/AF matrix, admission thresholds and CANsec channel IDs shall be CRC-protected and signature-checked at boot with last-known-good fallback; unsigned or corrupt configuration shall force XL fail-silent. | Static signed configuration prevents silent policy drift | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-CFG-003` | `UTP-CANXL-002` config-corruption injection |

#### 2.2.7 Interface requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-IF-001` | The driver shall expose the AUTOSAR CP `CanXL` API (`CanXL_Init`, `CanXL_SetControllerMode`, `CanXL_SetPhysAddr`, `CanXL_UpdatePhysAddrFilter`, `CanXL_ProvideTxBuffer`, `CanXL_Transmit`, `CanXL_ImmediateTransmit`, `CanXL_Receive`, `CanXL_ReleaseRxBuffer`, `CanXL_TxConfirmation`, `CanXL_GetControllerMode`, `CanXL_EnableEgressTimeStamp`, `CanXL_GetTxStats`, `CanXL_Write`) and report `CANXL_E_UNINIT`, `CANXL_E_PARAM_CONTROLLER` and `CANXL_E_INV_MODE` deterministically. | Sourced API and error names from SWS R24-11 | QM / ASIL-B(D) *(illustrative)* / P1 | [CanXL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) `CP_SWS_CanXL_00001`..`00119` | `UTP-CANXL-001` API contract test |
| `REQ-NW-CANXL-IF-002` | The bridge shall preserve the separation of 11-bit priority ID from 32-bit acceptance field, interpret SEC bit and SDT per CiA 610-1 / 611-1, and map VCID 0–255 to isolated logical diagnostic networks *(assumption: <= 16 active VCIDs per variant)*. | CAN XL frame structure; 256 logical VCID capacity | ASIL-B / SEC / P1 | [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl); `REQ-NW-IF-003` | `ITP-CANXL-002` capture decode |
| `REQ-NW-CANXL-IF-003` | External interfaces shall comprise CAN XL via CAN SIC XL transceiver, CAN FD ISO-TP fallback, 100/1000BASE-T1 Ethernet to `ECU-NW-CGW`/`ECU-NW-DIAG`, and OBD activation line supervision via `ECU-NW-DIAG`; LIN is not terminated on this ECU. | Boundary clarity against ZCU rim I/O | ASIL-B *(illustrative)* / P1 | `REQ-NW-IF-001`..`004`; D7 topology | `STP-CANXL-001` interface inventory |
| `REQ-NW-CANXL-IF-004` | Bulk segment handover to `ECU-NW-CGW` shall carry E2E CRC, alive counter and DataID, and a 1 ms *(illustrative)* egress timestamp where `CanXL_EnableEgressTimeStamp` is supported; E2E CRC/MAC shall be recomputed after any byte-layout transformation. | AUTOSAR E2E Transformer contract and `safeTranslation` rule | ASIL-B(D) *(illustrative)* / P1 | `REQ-NW-IF-002`, AUTOSAR CP R24-11 S2S rule | `ITP-CANXL-003` E2E recompute test |

#### 2.2.8 Environmental, EMC, thermal and power requirements

| ID | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification |
|---|---|---|---|---|---|
| `REQ-NW-CANXL-ENV-001` | Hardware shall withstand ISO 16750 and LV 124 electrical transients and UN R10 EMC limits while maintaining CAN SIC XL mode-switch integrity at 20 Mbit/s data phase. | High-speed XL data phase susceptibility and automotive transient baseline | QM / P1 | `REQ-NW-ENV-001`; ISO 16750, LV 124, UN R10 | `STP-CANXL-003` EMC and transient bench |
| `REQ-NW-CANXL-ENV-002` | Sleep rail quiescent current shall be <= 5 mA *(illustrative)* with TC10/partial network sleep and XL transceiver in sleep mode; wake latency <= 50 ms *(illustrative)*. | Whole-vehicle quiescent target `NFR-SDV-003` | QM / P2 | `REQ-NW-ENV-002`, `NFR-SDV-003` | `STP-CANXL-003` quiescent measurement |
| `REQ-NW-CANXL-ENV-003` | At ambient 105 °C *(illustrative)* or supply below 9 V *(illustrative)*, the bridge shall shed bulk XL flash traffic and preserve CAN FD diagnostic fallback plus trunk-validity reporting. | Thermal/low-voltage derating without silent diagnostic loss | ASIL-B *(illustrative)* / P2 | `REQ-NW-ENV-003` | `STP-CANXL-003` thermal and undervoltage test |
| `REQ-NW-CANXL-ENV-004` | CANsec freshness counter persistence across sleep/wake shall survive power cycles using HSM-monotonic storage, and a freshness rollback shall close the secure channel. | Anti-replay across power cycle | SEC / P1 | CiA 613-2; `REQ-NW-CANXL-SEC-001` | `UTP-CANXL-003` power-cycle replay test |

### 2.3 Hardware block architecture (HWE)

```mermaid
flowchart LR
  subgraph EXT["External planes"]
    XLBUS["CAN XL bus CAN SIC XL"]
    ETH["1000BASE-T1 and 100BASE-T1"]
    CANFD["CAN FD diagnostic fallback"]
    WAKE["Authenticated wake line"]
  end
  subgraph BOARD["ECU-NW-CANXL board"]
    SICXL["CAN SIC XL transceiver SIC FAST TX FAST RX"]
    XLCTRL["CAN XL controller CANsec PCRC FCRC AF filter"]
    FDC["CAN FD controller and transceiver"]
    GMAC["Ethernet MAC and PHY with TC10"]
    M7["Lockstep real-time cores safety island"]
    A53["Application CPU cluster CP BSW and SWCs"]
    HSM["HSM key slots freshness and secure boot"]
    PMIC["PMIC eFuse voltage and thermal sensors"]
    SRAM["ECC SRAM dual-inverted trunk state"]
  end
  XLBUS --> SICXL
  SICXL --> XLCTRL
  XLCTRL --> M7
  XLCTRL --> A53
  HSM --> XLCTRL
  HSM --> M7
  M7 --> SRAM
  A53 --> SRAM
  A53 --> GMAC
  A53 --> FDC
  GMAC --> ETH
  FDC --> CANFD
  WAKE --> PMIC
  PMIC --> XLCTRL
  PMIC --> GMAC
  PMIC --> M7
```

Traces `HWE-CANXL-001`, `REQ-NW-CANXL-SF-003`, `REQ-NW-CANXL-ENV-001`, `REQ-NW-CANXL-IF-003`.

### 2.4 AUTOSAR CP software layering

`ECU-NW-CANXL` is an AUTOSAR CP node: `SWC-NW-CANXL-DRV` supervises the `CanXL` driver wrapper (MCAL/BSW) through RTE ports for controller mode, frame counters and error status; `SWC-NW-CANXL-BRIDGE`, `SWC-NW-CANXL-CSEC` and `SWC-NW-CANXL-DIAG` are Application SWCs above the RTE using COM/PduR, ISO-TP, SecOC, E2E Transformer, CSM/HSM, Dcm and Dem. AUTOSAR AP services on `HPC-CENTRAL` interact through `ECU-NW-CGW`; no Adaptive Platform partition is hosted locally *(assumption)*.

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP Application SWCs above RTE"]
    DRV["SWC-NW-CANXL-DRV frame adapter"]
    BRI["SWC-NW-CANXL-BRIDGE segmentation"]
    CSEC["SWC-NW-CANXL-CSEC CANsec trust"]
    DIAG["SWC-NW-CANXL-DIAG UDS flash"]
  end
  subgraph RTE["RTE and VFB"]
    PORTS["Sender Receiver and Client Server ports"]
  end
  subgraph BSW["AUTOSAR CP BSW"]
    COM["COM PduR CanSM LinSM"]
    XFER["E2E Transformer SecOC ISO-TP"]
    CANXL["CanXL Driver R24-11"]
    DCM["Dcm Dem BswM WdgM CSM"]
    DOIP["DoIP Socket Ethernet Driver"]
  end
  subgraph HSM["HSM and controller"]
    KEY["Key slots and freshness counter"]
    CSECCTRL["CANsec in CAN XL controller"]
  end
  DRV --> PORTS
  BRI --> PORTS
  CSEC --> PORTS
  DIAG --> PORTS
  PORTS --> COM
  PORTS --> DCM
  COM --> XFER
  XFER --> CANXL
  XFER --> DOIP
  DCM --> CANXL
  CSEC --> KEY
  KEY --> CSECCTRL
  CANXL --> CSECCTRL
```

Traces `ARCH-CANXL-001`, `REQ-NW-CANXL-IF-001`, `SWE2-NW-001`.

---
