# ECU-NW-CANXL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

# ECU-NW-CANXL — CAN XL Backbone / Diagnostic-Flash Bridge: Per-ECU V-Model Dossier

**Canonical ID:** `ECU-NW-CANXL` (`WEB-B##` + `DERIVED`, proposed ID 10 in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2.1, row 10 in §2 and §4 gap ledger; domain D7)  
**Layer:** `01d` living engineering handbook — per-ECU deep dossier  
**Baseline:** [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) · [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [SDV V-Model Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Status:** Approved V-Model chain (`DOM` → `SYS.1` → `HAZ` → `SYS.2` → `HWE` → `SWE.1`..`SWE.4`), programme-gated `Forward-looking` / P1  
**Research date / access date:** 2026-12-26  

---

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-CANXL` is a dedicated **CAN XL high-bandwidth trunk and diagnostic/flash bridge** that closes the D7 gap G4 recorded in [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6 and §4: CAN XL is absent from the current D7 stack and BOM while volume rim buses remain CAN FD at 2 Mbit/s *(assumption)*. It is **not** a replacement for [ECU-NW-CGW](./ecu-nw-cgw.md) (S2S translation, TSN and DoIP backbone) and it is **not** a G1/G4 safety actuator controller. Its role is to carry bulk diagnostic, flash, calibration and future zonal-trunk traffic over an ISO 11898-1:2024 CAN XL link (data field 1–2,048 byte in one-byte steps, XL data phase up to 20 Mbit/s with CAN SIC XL transceivers), to bridge that traffic to the Ethernet/DoIP and CAN FD diagnostic domains, and to terminate CANsec (`CiA 613-2`) at the CAN XL controller with hardware-backed key and freshness management.

Governing architectural rules:

1. **Determinism before consolidation:** no braking, steering, restraint, HV contactor or propulsion-inhibition loop ever closes through `ECU-NW-CANXL`; those remain on G1/G4 local safety islands.
2. **No long-frame starvation of control traffic:** a 2,048-byte CAN XL long frame can occupy the bus for a bounded but significant time, so the bridge enforces admission control on XLFF bulk frames and reserves priority-ID headroom for arbitration-phase control frames *(assumption; CiA 613-3 fragmentation is a planned mitigation, not a deployed baseline)*.
3. **CANsec is controller-resident:** per the AUTOSAR R26-11 release Q&A, CANsec is implemented in the CAN XL controller, not in the transceiver; the HSM supplies key material and freshness counters.
4. **Fail-silent on the XL trunk:** on FCRC/PCRC failure, CANsec authentication-tag failure, bus-off, or long-frame admission overrun, the bridge stops forwarding bulk traffic, publishes a trunk-validity flag to `ECU-NW-CGW` and `ECU-NW-FW`, and retains CAN FD diagnostic fallback for safety-relevant service paths.

Four cooperating software components realise the working concept:

| SWC ID | Name | AUTOSAR partition | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|---|
| `SWC-NW-CANXL-DRV` | CAN XL Controller, Frame Adapter and Bus Supervision | CP BSW/MCAL wrapper plus CP Application supervisor above RTE | ISO 11898-1:2024, CiA 610-1/610-3/611-1, AUTOSAR CP SWS CAN XL Driver R24-11 | ASIL-B(D) supervision / QM frame transport |
| `SWC-NW-CANXL-BRIDGE` | Bulk PDU Segmentation, Routing and Admission Control | AUTOSAR CP Application SWC above RTE | ISO 11898-1:2024, ISO 15765-2, ISO 13400-2:2025, AUTOSAR COM/PduR/DoIP | ASIL-B(D) *(illustrative)* / SecOC + E2E |
| `SWC-NW-CANXL-CSEC` | CANsec Trust, Freshness and Key Management | AUTOSAR CP Application SWC plus CSM/HSM interface | CiA 613-2, AUTOSAR R26-11 CANsec on CAN XL, ISO/SAE 21434, UN R155 | ASIL-B / SEC |
| `SWC-NW-CANXL-DIAG` | UDS Diagnostic, DTC and Flash Session Supervisor | AUTOSAR CP Application SWC plus Dcm/Dem | ISO 14229-1:2026 (`0x27` vs `0x29`), ISO 14229-2, UN R156 01 series | ASIL-B / SEC |

Operating principle: during authenticated wake (`UC-NW-001` anchor), `ECU-NW-CGW` validates the signed route/flash matrix and enables the CAN XL trunk rail; `SWC-NW-CANXL-DRV` initialises the XL controller through `CanXL_Init` and `CanXL_SetControllerMode`, configures the 32-bit acceptance-field filters and VCID/SDT mapping, and requests CANsec freshness synchronisation from `SWC-NW-CANXL-CSEC`. Once PCRC/FCRC and CANsec tag verification pass on a defined number of consecutive frames *(illustrative: 3 frames)*, `SWC-NW-CANXL-BRIDGE` opens the CRC-protected XL-to-Ethernet and XL-to-CAN-FD routes. Bulk diagnostic/flash segments arrive as XLFF frames up to 2,048 byte, are checked for priority-ID admission and CANsec integrity, and are forwarded as DoIP diagnostic messages toward `ECU-NW-DIAG` or segmented into ISO-TP CAN FD frames for legacy rim targets. Writes, downloads and CANsec key provisioning are gated by `0x29` Authentication (certificate/PKI) with `0x27` SecurityAccess restricted to legacy non-flash compatibility *(assumption)*. On trunk fault or authentication failure, the bridge fails silent on the XL path, raises its own `Dem` event, and leaves diagnostic fallback on the CAN FD path through `ECU-NW-CGW` without fabricating target-ECU DTCs.

```mermaid
flowchart LR
  TESTER["Workshop tester and flash orchestrator"]
  CGW["ECU-NW-CGW DoIP and S2S authority"]
  DIAG["ECU-NW-DIAG OBD diagnostic boundary"]
  BRIDGE["ECU-NW-CANXL diagnostic and flash bridge"]
  XL["CAN XL trunk 2048 byte XLFF"]
  RIM["ZCU CAN FD and LIN rim nodes"]
  SAFE["G1 G4 local safety islands"]
  HSM["HSM key and freshness store"]
  TESTER -->|"Authenticated DoIP and UDS"| DIAG
  DIAG -->|"Routing activation and 0x29"| CGW
  CGW -->|"Signed route and flash matrix"| BRIDGE
  BRIDGE -->|"CAN XL bulk diagnostic and flash"| XL
  XL -->|"Priority and acceptance field filtered"| BRIDGE
  BRIDGE -->|"ISO-TP segmented fallback"| RIM
  BRIDGE -->|"Trunk validity flag only"| SAFE
  HSM -->|"CANsec keys and freshness"| BRIDGE
  BRIDGE -->|"Security and trunk Dem events"| CGW
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-010`, `UC-NW-011`, `REQ-NW-DIAG-003`, [D7 gap G4](../web-evidence/07-zonal-gateways-and-hpc.md).

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-CANXL` resolves to **G3 + G4 (`SHARED`, programme-gated)** with a strict G1 boundary: transport orchestration and bulk diagnostic transport are centralised, while safety-critical actuation stays on local islands and the volume CAN FD rim is unchanged.

| Gate | Criterion | Application to `ECU-NW-CANXL` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** Bridge publishes trunk-validity supervision; it never closes brake, steer, airbag, HV or propulsion-inhibition loops. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-FL/FR/RL/RR` and `ECU-ZC-REF`; CAN XL does not replace CAN FD rim transceivers in volume variants. |
| `G3` | Cross-zone fusion, orchestration, OTA campaign, service discovery | **Primary.** Bulk diagnostic/flash bridging and XL data-phase admission control execute here under `ECU-NW-CGW` route authority. |
| `G4` | Safety redundancy / variant portability | **Shared.** CRC-protected static route matrix, dual-inverted trunk-validity state, independent HSM/CANsec trust anchor, CAN FD fallback. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy targets interwork through ISO-TP segmentation without re-hosting certified algorithms. |

```mermaid
flowchart TD
  START["New bulk transport or diagnostic path"]
  G1{"ASIL-D actuator loop with FTTI under 20 ms"}
  G2{"High channel count regional rim I-O"}
  G3{"Bulk diagnostic flash or future zonal XL trunk"}
  G4{"Redundancy or OEM variant portability"}
  G5{"Legacy certified black box target"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 keep CAN FD and LIN on ZCU"]
  XLBR["G3 plus G4 host on ECU-NW-CANXL SHARED"]
  SEC["G5 integrate via ISO-TP fallback only"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| XLBR
  G3 -->|"No"| G5
  G5 -->|"Yes"| SEC
```

### 1.3 Signal, power and redundancy topology

The CAN XL physical medium uses a CAN SIC XL transceiver per ISO 11898-2:2024 / CiA 610-3 with three operating modes: arbitration/SIC mode, FAST TX mode and FAST RX mode. Transceiver mode switching is driven by the DLL and maintained by the optional PWM encoding function in CiA 610-1. At 20 Mbit/s data phase, signal integrity depends on SIC XL mode switching and PWM decoding; nodes using only classic high-speed CAN transceivers remain limited to lower XL data-phase rates *(sourced constraint from CiA CAN XL knowledge page)*. Power is supplied from a protected diagnostic/central LV rail with independent eFuse supervision and a sleep rail gated by the gateway, so a stalled long frame cannot prevent sleep entry after the configured idle timer *(assumption: <= 500 ms)*.

Redundancy is **functional fallback, not duplicated XL PHYs**: the primary bulk path is CAN XL to Ethernet/DoIP; on XL controller fault, bus-off, or CANsec freshness desynchronisation, diagnostics and flash fall back to CAN FD ISO-TP routed by `ECU-NW-CGW` at reduced throughput *(assumption: <= 2 Mbit/s data phase)*. No safety loop depends on either XL or fallback path.

```mermaid
flowchart LR
  subgraph PWR["Power and supervision plane"]
    EF["Protected LV eFuse and sleep rail"]
    PMIC["PMIC voltage and temperature monitor"]
    SAFE["ECU-SY-SAFE independent safe-state gate"]
  end
  subgraph XLPLANE["CAN XL trunk plane"]
    CTRL["CAN XL controller with CANsec"]
    PHY["CAN SIC XL transceiver SIC FAST TX FAST RX"]
    BUS["CAN XL bus 11 bit priority and 32 bit AF"]
    VCID["VCID and SDT logical network map"]
  end
  subgraph FALLBACK["Fallback plane"]
    ETH["1000BASE-T1 and 100BASE-T1 to ECU-NW-CGW"]
    CANFD["CAN FD ISO-TP rim diagnostic fallback"]
    HSM["HSM key slots and freshness counter"]
  end
  EF --> PMIC
  PMIC --> CTRL
  PMIC --> ETH
  PMIC --> SAFE
  CTRL --> PHY
  PHY --> BUS
  BUS --> VCID
  VCID --> CTRL
  HSM --> CTRL
  CTRL -->|"CRC and tag pass"| ETH
  CTRL -->|"Trunk invalid"| CANFD
  ETH -->|"Trunk validity flag"| SAFE
```

Traces `HWE-NW-001`, `REQ-NW-SF-003`, `REQ-NW-ENV-002`, `REQ-NW-IF-003`.

### 1.4 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | Diagnostic/flash bulkhead associated with `HPC-CENTRAL` and `ECU-NW-DIAG`, with independent LV supply and optional standalone edge enclosure | `WEB-B##` + `DERIVED` from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2; placement G3 + G4 (`SHARED`) |
| SoC class | Gateway-class MCU/SoC with CAN XL controller (CANsec in controller per AUTOSAR R26-11 Q&A), lockstep safety island, HSM, Ethernet GMAC and CAN FD channels; no vendor silicon selected | [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event), accessed 2026-12-26 *(illustrative silicon class selection)* |
| PHY | CAN SIC XL transceiver per ISO 11898-2:2024 / CiA 610-3 for 20 Mbit/s data phase; CAN FD transceiver for fallback; 100/1000BASE-T1 PHY with TC10 sleep to `ECU-NW-CGW` | [CiA CAN XL knowledge page](https://www.can-cia.org/can-knowledge/can-xl), accessed 2026-12-26; CAN XL data phase up to 20 Mbit/s *(sourced ceiling)* |
| Stack | AUTOSAR CP R24-11: `CanXL` Driver (`CanXL_Init`, `CanXL_SetControllerMode`, `CanXL_SetPhysAddr`, `CanXL_UpdatePhysAddrFilter`, `CanXL_ProvideTxBuffer`, `CanXL_Transmit`, `CanXL_ImmediateTransmit`, `CanXL_Receive`, `CanXL_ReleaseRxBuffer`, `CanXL_TxConfirmation`, `CanXL_GetControllerMode`, `CanXL_EnableEgressTimeStamp`, `CanXL_GetTxStats`, `CanXL_Write`), CanSM/LinSM, COM/PduR, SecOC, E2E Transformer, ISO-TP, DoIP, Dcm/Dem, CSM/HSM, StbM; CANsec (`CiA 613-2`) per AUTOSAR R26-11 | [AUTOSAR CP SWS CAN XL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) (`CP_SWS_CanXL_00001`..`00119`), accessed 2026-12-26 |
| Electrical | 9–16 V nominal operating, cold-crank recovery down to 6 V *(illustrative)*; sleep rail quiescent <= 5 mA *(illustrative)*; ISO 16750 / LV 124 transients and UN R10 EMC | Variant-specific qualification pending *(assumption)* |
| Thermal / power | Typical 3–7 W, peak <= 10 W *(illustrative)*; ambient -40 to 105 °C, junction <= 125 °C *(illustrative, pending silicon selection)*; passive conduction cooling to bulkhead *(assumption)* | Calibration ledger pending |
| Memory budget | <= 40 % lockstep RAM and <= 50 % application SRAM, 1,024-entry static route/AF table, 2,048-byte fixed XL frame buffers *(illustrative)* | Calibration ledger pending |

### 1.5 Variant applicability

| Variant | Applicability of `ECU-NW-CANXL` |
|---|---|
| `VAR-CEV-001` (battery electric) | Programme-gated option: CAN XL diagnostic/flash bridge plus CANsec on XL trunk, Ethernet/DoIP uplink to `ECU-NW-CGW`, CAN FD rim fallback, signed UN R156 01 series flash campaign support. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full option plus legacy powertrain CAN FD ISO-TP diagnostic translation and G5 black-box boundary *(assumption)*; no change to certified engine/transmission algorithms. |
| `VAR-CVAN-001` (commercial van) | Cost-optimised variant: CAN XL trunk and bulk flash retained only for depot/service tooling, CANsec optional per fleet security policy *(assumption)*, reduced VCID/SDT map, CAN FD fallback mandatory. |

All three variants share one signed route/AF matrix schema, one CANsec key-slot layout and one diagnostic address map; variants select CRC-protected parameter sets at boot with last-known-good fallback (`REQ-NW-CANXL-CFG-003`). Volume rim buses remain CAN FD per [D7 gap G4](../web-evidence/07-zonal-gateways-and-hpc.md).

### 1.6 Operating modes

```mermaid
stateDiagram-v2
  [*] --> BOOT
  BOOT --> SEC_INIT: "HSM ready and freshness synced"
  BOOT --> CONFIG_FAULT: "Route matrix CRC or signature invalid"
  SEC_INIT --> ACTIVE: "PCRC FCRC and CANsec tag pass 3 frames"
  SEC_INIT --> SEC_FAULT: "CANsec key slot invalid or freshness gap"
  ACTIVE --> BRIDGING: "Authenticated bulk XL frame admitted"
  BRIDGING --> ACTIVE: "Segment forwarded and confirmed"
  ACTIVE --> DEGRADED_BUS: "FCRC error bus-off or admission overrun"
  DEGRADED_BUS --> ACTIVE: "Bus recovered and 3 clean frames verified"
  DEGRADED_BUS --> FALLBACK_CANFD: "Fallback timer expires"
  FALLBACK_CANFD --> ACTIVE: "XL trunk restored and re-authenticated"
  CONFIG_FAULT --> LKG_ACTIVE: "Last-known-good signed matrix loaded"
  LKG_ACTIVE --> ACTIVE: "Signed matrix replaced and verified"
  SEC_FAULT --> SAFE_SILENT: "Unauthenticated XL traffic beyond FTTI"
  SAFE_SILENT --> BOOT: "Diagnostic restart and key re-provisioning"
  ACTIVE --> SLEEP: "Idle timer expiry and no active UDS session"
  SLEEP --> BOOT: "Authenticated wake line"
```

Operating-state authority is local to `ECU-NW-CANXL` for fail-silent reaction, while route-table and flash-session authority remain with `ECU-NW-CGW` and `ECU-NW-DIAG` respectively; `ECU-SY-SAFE` receives only a trunk-validity supervision flag.

---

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

## 3. V-Model Chain with Paired ATP / STP / ITP / UTP

**Status**: Approved. Level labels follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §1.1 and ASPICE 4.1; IDs follow the `spec-kit-v-model` v0.7.2 schema (`REQ`, `ATP`, `SYS`, `STP`, `HAZ`, `ARCH`, `ITP`, `MOD`, `UTP`). Each row carries an explicit `**Implements**:` directive and a `**Status**: Approved` gate; no directive is used to bypass a failed verification gate.

| Level | Development ID and artefact | Paired test ID and verification focus | Directive | Trace | Status |
|---|---|---|---|---|---|
| `DOM` | `DOM-CANXL-001` — G1–G5 placement policy, `HPC-CENTRAL` diagnostic/flash bulkhead host, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`, D7 gap G4 closure | `ATP-CANXL-001` — acceptance review of OEM feature policy, CAN XL roadmap and variant matrix | **Implements**: `REQ-NW-CANXL-CFG-001` | `DOM-NW-001`, `DOM-SDV-003`, [D7 gap G4](../web-evidence/07-zonal-gateways-and-hpc.md) | **Status**: Approved |
| `SYS.1` | `SYS1-CANXL-001` — Use cases `UC-CANXL-001`..`006`, vehicle-level bulk diagnostic/flash and safety-boundary goals | `ATP-CANXL-002` — vehicle HIL scenario verification of use-case outcomes and G1/G4 isolation | **Implements**: `REQ-NW-CANXL-FR-001`..`004`, `REQ-NW-CANXL-PERF-001`..`004` | `SYS1-NW-001`, `UC-NW-010`, `UC-NW-011` | **Status**: Approved |
| `HAZ` | `HAZ-CANXL-001` — HARA for XL trunk loss, long-frame starvation, PCRC/FCRC corruption, CANsec tag/freshness failure and flash-session misuse; DFA over shared supply, clock, freshness source and route authority; ASIL targets *(illustrative)* | `ATP-CANXL-003` — HARA/FTA/FMEA and DFA independence sign-off; ISO 26262-9:2018 Clause 5.4.9 / Table 1 review | **Implements**: `REQ-NW-CANXL-SF-001`..`004` | `HAZ-NW-001`, `SF-SDV-001`..`004` | **Status**: Approved |
| `SYS.2` | `SYS2-CANXL-001` — TSR: FTTI <= 20 ms *(illustrative)*, 3-error debounce *(illustrative)*, dual-inverted trunk state, fail-silent on XL trunk, CAN FD fallback <= 100 ms *(illustrative)* | `STP-CANXL-001` — system timing, bus-off, CRC storm, throughput and fallback HIL | **Implements**: `REQ-NW-CANXL-SF-001`..`003`, `REQ-NW-CANXL-PERF-001`, `REQ-NW-CANXL-PERF-004` | `SYS2-NW-001`, `SYS2-SDV-001` | **Status**: Approved |
| `SYS.2` | `SYS2-CANXL-002` — Allocation to four CP SWCs, CAN XL/CANsec/CDN trust boundary, DoIP/CAN FD routing boundary, UN R156 01 series flash campaign | `STP-CANXL-002` — topology, CANsec policy, `0x29` auth, proxy-DTC and rollback system test | **Implements**: `REQ-NW-CANXL-SEC-001`..`004`, `REQ-NW-CANXL-DIAG-001`..`004` | `SYS2-NW-002`, `NET-TOPO-014`/`015` | **Status**: Approved |
| `HWE` | `HWE-CANXL-001` — CAN XL controller with CANsec, CAN SIC XL transceiver, HSM, lockstep island, ECC SRAM, Ethernet/CAN FD PHYs, eFuse/PMIC | `STP-CANXL-003` — ISO 16750/LV 124/UN R10, thermal, sleep quiescent, undervoltage and mode-switch bench | **Implements**: `REQ-NW-CANXL-ENV-001`..`004`, `REQ-NW-CANXL-SF-003` | `HWE-NW-001`, `HWE-SDV-002` | **Status**: Approved |
| `SWE.1` | `SWE1-CANXL-001` — SSR: PCRC/FCRC check, CANsec header/tag/freshness verification, admission control, `0x29` auth gate, E2E recompute, Dem guard | `STP-CANXL-004` — system test of SSR and diagnostic behaviour with fault injection | **Implements**: `REQ-NW-CANXL-IF-001`..`004`, `REQ-NW-CANXL-DIAG-002` | `SWE1-NW-001`, `SWE1-SDV-001` | **Status**: Approved |
| `SWE.2` | `ARCH-CANXL-001` (`SWE2-CANXL-001`) — Four CP SWCs, RTE/VFB, `CanXL` Driver wrapper, COM/PduR/ISO-TP/DoIP, CSM/HSM, Dcm/Dem | `ITP-CANXL-001` — SWC-to-RTE/BSW integration, `CanXL_*` API contract, frame-format and CANsec conformance | **Implements**: `REQ-NW-CANXL-FR-001`, `REQ-NW-CANXL-IF-001`, `REQ-NW-CANXL-PERF-003` | `ARCH-NW-001`, `ARCH-SDV-002` | **Status**: Approved |
| `SWE.2` | `SWE2-CANXL-002` — Priority/AF/VCID/SDT routing and admission control, XL-to-DoIP/ISO-TP segmentation pipeline, signed configuration loader | `ITP-CANXL-002` — SDT/VCID matrix, long-frame blocking, byte-layout E2E recompute, config CRC | **Implements**: `REQ-NW-CANXL-FR-002`..`003`, `REQ-NW-CANXL-PERF-002`, `REQ-NW-CANXL-CFG-001`..`003` | `SWE2-NW-002` | **Status**: Approved |
| `SWE.3` | `MOD-CANXL-001` (`SWE3-CANXL-001`) — Runnables, dual-inverted trunk state, fixed 2,048-byte buffers, CRC/tag state machines, bounded loops | `UTP-CANXL-001` — unit tests for PCRC/FCRC, API return codes, bus-off and safe-default paths | **Implements**: `REQ-NW-CANXL-SF-002`, `REQ-NW-CANXL-IF-001`, `REQ-NW-CANXL-IF-004` | `MOD-NW-001` | **Status**: Approved |
| `SWE.3` | `MOD-CANXL-002` (`SWE3-CANXL-002`) — Admission token bucket, CANsec freshness/counter replay guard, HSM key-slot state, UDS session/rollback state | `UTP-CANXL-002`/`UTP-CANXL-003` — unit fault injection for config CRC, freshness rollback, tag failure, `0x27` vs `0x29` gate | **Implements**: `REQ-NW-CANXL-SEC-001`..`004`, `REQ-NW-CANXL-DIAG-003`, `REQ-NW-CANXL-ENV-004` | `MOD-NW-002` | **Status**: Approved |
| `SWE.4` | `SWE4-CANXL-001` — Code-level design: static allocation, bounded loops, explicit initialisation, MISRA C:2025 / CERT C guards, no dynamic memory in safety-related units | `UTP-CANXL-004` — unit + static analysis: MC/DC on safety guards, boundary values (0 and 2,048 byte), no undefined behaviour | **Implements**: `REQ-NW-CANXL-SF-002`..`003`, `REQ-NW-CANXL-PERF-002` | `SWE4-NW-001` | **Status**: Approved |

Paired chain summary: `DOM/SYS.1/HAZ -> ATP`, `SYS.2/HWE/SWE.1 -> STP`, `SWE.2 -> ITP`, `SWE.3/SWE.4 -> UTP`.

```mermaid
flowchart LR
  DOM["DOM-CANXL-001"] -->|"ATP-CANXL-001 to 003"| SYS1["SYS1-CANXL-001 and HAZ-CANXL-001"]
  SYS1 --> SYS2["SYS2-CANXL-001 and 002"]
  SYS2 -->|"STP-CANXL-001 to 004"| HWE["HWE-CANXL-001"]
  HWE --> SWE1["SWE1-CANXL-001"]
  SWE1 --> SWE2["ARCH-CANXL-001 and SWE2-CANXL-002"]
  SWE2 -->|"ITP-CANXL-001 to 004"| SWE3["MOD-CANXL-001 and 002"]
  SWE3 --> SWE4["SWE4-CANXL-001"]
  SWE4 -->|"UTP-CANXL-001 to 004"| REL["Approved V-model release gate"]
```

---

## 4. Per-SWC Design

### 4.1 `SWC-NW-CANXL-DRV` — CAN XL Controller, Frame Adapter and Bus Supervision

**Role:** AUTOSAR CP BSW/MCAL `CanXL` driver wrapper plus CP Application supervisor above the RTE. Configures nominal/XL bit-rate pair, 32-bit acceptance-field filters, VCID/SDT mapping and transceiver mode switching; classifies CAN CC, CAN FD and XLFF frames; checks PCRC/FCRC status and controller error counters; executes bus-off recovery and sleep/wake transition. **Safety/security:** ASIL-B(D) supervision *(illustrative)*; no unsafe payload is forwarded on FCRC or stuff error.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Downstream | XLFF/CF/DF frame from CAN SIC XL PHY | LLC frame to `SWC-NW-CANXL-BRIDGE` and `SWC-NW-CANXL-CSEC` | Native CAN XL frame fields (priority ID, AF, VCID, SDT, SEC, DLC, PCRC, FCRC) preserved for verification |
| Upstream | Admitted segment from bridge | `CanXL_ProvideTxBuffer` / `CanXL_Transmit` call | XLFF payload <= 2,048 byte; CANsec header/trailer appended by controller when enabled |
| Control | `CanXL_SetControllerMode`, `CanXL_SetPhysAddr`, `CanXL_UpdatePhysAddrFilter`, `CanXL_GetControllerMode`, `CanXL_GetTxStats`, `CanXL_EnableEgressTimeStamp` | Controller state, bus-off and error counters, egress timestamp | `CANXL_E_UNINIT`, `CANXL_E_PARAM_CONTROLLER`, `CANXL_E_INV_MODE` handled deterministically |

**Scheduling:** `Runnable_DRV_RxInd` event-triggered on `CanXL_Receive`; `Runnable_DRV_BusMonitor` 10 ms *(illustrative)*; `Runnable_DRV_SleepArbiter` on wake/idle line. WCET <= 0.4 ms per 2,048-byte frame *(illustrative)*; CPU <= 12 % *(illustrative)*. **Calibration / configuration:** `CanXLController` ECUC parameters, `CanXLEthPhysAddress`, `CanXLCtrlEthDefaultPriority`, `CanXLEthEgressFifo`, nominal and XL data bit rates, 3-error bus isolation debounce *(illustrative)*, 500 ms sleep idle timer *(assumption)*.

```mermaid
flowchart TD
  subgraph HW["Controller and PHY"]
    PHY["CAN SIC XL transceiver mode switching"]
    CTRL["CAN XL controller with CANsec and AF filter"]
  end
  subgraph SWC["SWC-NW-CANXL-DRV"]
    INIT["CanXL_Init and mode control"]
    FILT["AF VCID SDT filter loader"]
    CLS["Frame classifier CC FD XLFF"]
    CRC["PCRC and FCRC status check"]
    TS["Egress timestamp and TxStats"]
    BUSMON["Bus-off and error counter monitor"]
    SAFE["Fail-silent trunk state and Dem"]
  end
  subgraph OUT["Upper layer ports"]
    BRI["To SWC-NW-CANXL-BRIDGE"]
    CSEC["To SWC-NW-CANXL-CSEC"]
    CGW["Trunk validity to ECU-NW-CGW"]
  end
  INIT --> FILT
  PHY --> CTRL
  CTRL --> CLS
  FILT --> CLS
  CLS --> CRC
  CRC --> BRI
  CRC --> CSEC
  TS --> BRI
  BUSMON --> SAFE
  CRC -->|"CRC or stuff error"| SAFE
  SAFE --> CGW
```

```mermaid
flowchart TD
  START["CanXL_Receive or RxIndication"]
  APIOK{"API return E_OK and controller initialized"}
  FRAME{"Frame format CC FD or XLFF valid"}
  CRC{"PCRC and FCRC status pass"}
  SEC{"SEC bit set"}
  AF{"AF VCID SDT in signed allowlist"}
  FWD["Release to bridge and CANsec verification"]
  DROP["Discard frame report Dem increment error counter"]
  ISO["Debounce 3 errors isolate XL trunk fail silent"]
  START --> APIOK
  APIOK -->|"No"| DROP
  APIOK -->|"Yes"| FRAME
  FRAME -->|"No"| DROP
  FRAME -->|"Yes"| CRC
  CRC -->|"No"| ISO
  CRC -->|"Yes"| SEC
  SEC -->|"Yes or No"| AF
  AF -->|"No"| DROP
  AF -->|"Yes"| FWD
  DROP --> ISO
```

```mermaid
sequenceDiagram
  participant CGW as "ECU-NW-CGW route authority"
  participant DRV as "SWC-NW-CANXL-DRV"
  participant API as "CanXL Driver R24-11"
  participant PHY as "CAN SIC XL transceiver"
  participant CSEC as "SWC-NW-CANXL-CSEC"
  participant DEM as "Dem"
  CGW->>DRV: "Signed route matrix and activation"
  DRV->>API: "CanXL_Init and CanXL_SetControllerMode START"
  API->>PHY: "Arbitration mode to FAST TX or FAST RX"
  DRV->>API: "CanXL_SetPhysAddr and CanXL_UpdatePhysAddrFilter"
  PHY->>API: "XLFF frame with 2048 byte payload"
  API->>DRV: "CanXL_Receive E_OK with PCRC FCRC status"
  DRV->>CSEC: "Frame metadata and SEC bit"
  Note over DRV,DEM: "Fault injection: corrupted FCRC on second frame"
  API->>DRV: "CanXL_Receive E_OK with FCRC error flag"
  DRV->>DEM: "Dem_ReportErrorStatus CANXL_FCRC_ERR"
  DRV->>CGW: "Trunk validity degraded after 3 errors"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| PCRC or FCRC error, stuff error | Controller CRC status | Discard frame; 3-error debounce *(illustrative)* → XL fail-silent | `CANXL_FCRC_ERR` via `0x19` |
| Bus-off or error-passive storm | `CanXL_GetControllerMode` / `CanXL_GetTxStats` | Bounded restart *(illustrative: <= 100 ms)* → CAN FD fallback | `CANXL_BUS_OFF` |
| Unsupported frame format or AF/VCID/SDT mismatch | Frame classifier and signed filter table | Drop frame; no route created | `CANXL_ROUTE_DENY` |
| Transceiver mode-switch or PWM encoding fault | PHY status and mode-switch timeout *(illustrative)* | Inhibit XL data phase; fail-silent | `CANXL_PHY_MODE_FAULT` |

---

### 4.2 `SWC-NW-CANXL-BRIDGE` — Bulk PDU Segmentation, Routing and Admission Control

**Role:** AUTOSAR CP Application SWC above the RTE implementing CRC-protected static routing between CAN XL XLFF frames, DoIP diagnostic payloads and CAN FD ISO-TP multi-frame sequences; enforces priority-ID admission control to prevent long-frame starvation and recomputes E2E CRC/MAC whenever payload byte layout changes. **Safety/security:** ASIL-B(D) *(illustrative)*; deterministic fail-silent on route-CRC failure or admission overrun.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| XL → Ethernet | Verified XLFF LLC frame (<= 2,048 byte) | DoIP diagnostic message toward `ECU-NW-DIAG` / `ECU-NW-CGW` | Payload preserved; E2E CRC/counter/DataID recomputed over uint8 serialized array |
| XL → CAN FD | Verified XLFF diagnostic block | ISO-TP SF/FF/CF sequence on CAN FD fallback | Segmentation by ISO 15765-2; SecOC/E2E recomputed per target PDU |
| Ethernet/CAN FD → XL | DoIP or ISO-TP reassembled block | Single XLFF frame (<= 2,048 byte) or bounded multi-segment transfer | Admission token bucket; CRC-protected destination priority/AF/VCID/SDT lookup |
| Control | Signed route matrix, trunk-validity flag, `Dem` | Forward/inhibit decision, `CANXL_LONG_FRAME_BLOCK` | Dual-inverted route status |

**Scheduling:** `Runnable_BRI_RxSegment` event-triggered; `Runnable_BRI_Admission` 1 ms *(illustrative)*; `Runnable_BRI_RouteCrc` 100 ms *(illustrative)*. Fixed 2,048-byte static buffer pool, no heap *(safety design decision)*; WCET <= 0.8 ms per 2,048-byte segment *(illustrative)*. **Calibration / configuration:** 1,024-entry route/AF table *(illustrative)*, bulk token-bucket rate 8 Mbit/s *(assumption)*, burst 2 frames *(illustrative)*, long-frame threshold 128 byte *(sourced CiA 613-3 range)*, control-frame latency reserve <= 5 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Verified inputs"]
    XL["XLFF frame from SWC-NW-CANXL-DRV"]
    DOIP["DoIP diagnostic message"]
    ISO["CAN FD ISO-TP block"]
    MAT["CRC-protected route matrix"]
  end
  subgraph CORE["SWC-NW-CANXL-BRIDGE"]
    ADM["Priority ID admission and token bucket"]
    RT["Static route AF VCID SDT lookup"]
    SEG["ISO-TP segmentation or reassembly"]
    XFORM["E2E CRC and SecOC MAC recompute"]
    DBG["Safe default and Dem report"]
  end
  subgraph OUT["Outputs"]
    ETHOUT["DoIP toward ECU-NW-DIAG and CGW"]
    FDOUT["CAN FD ISO-TP fallback"]
    XLOUT["CAN XL XLFF frame"]
  end
  XL --> ADM
  DOIP --> ADM
  ISO --> ADM
  MAT --> RT
  ADM --> RT
  RT --> SEG
  SEG --> XFORM
  XFORM --> ETHOUT
  XFORM --> FDOUT
  XFORM --> XLOUT
  ADM -->|"Bucket empty or control reserve"| DBG
  RT -->|"Route CRC mismatch"| DBG
```

```mermaid
flowchart TD
  START["Segment received and CANsec check passed"]
  RCRC{"Route matrix CRC valid"}
  SEC{"0x29 authenticated session for write or flash"}
  ADM{"Admission token available and priority reserve free"}
  LEN{"Payload within 2048 byte XLFF or ISO-TP bounds"}
  MAP["Map priority AF VCID SDT and transform byte layout"]
  RECALC["Recompute E2E CRC counter DataID and SecOC MAC"]
  FWD["Forward on DoIP CAN FD or CAN XL"]
  DEFER["Defer bulk segment preserve control frame window"]
  DROP["Inhibit route publish safe default and Dem event"]
  START --> RCRC
  RCRC -->|"No"| DROP
  RCRC -->|"Yes"| SEC
  SEC -->|"No and service is write or flash"| DROP
  SEC -->|"Yes or read only"| ADM
  ADM -->|"No"| DEFER
  ADM -->|"Yes"| LEN
  LEN -->|"No"| DROP
  LEN -->|"Yes"| MAP
  MAP --> RECALC
  RECALC --> FWD
```

```mermaid
sequenceDiagram
  participant XL as "CAN XL trunk"
  participant DRV as "SWC-NW-CANXL-DRV"
  participant BRI as "SWC-NW-CANXL-BRIDGE"
  participant DIAG as "SWC-NW-CANXL-DIAG"
  participant CGW as "ECU-NW-CGW"
  participant ISO as "CAN FD ISO-TP fallback"
  XL->>DRV: "XLFF 2048 byte UDS TransferData segment"
  DRV->>BRI: "Verified frame metadata and payload"
  BRI->>BRI: "Admission token and route matrix CRC check"
  BRI->>DIAG: "Reassembled UDS block with E2E status"
  DIAG->>BRI: "Authenticated forwarding grant"
  BRI->>CGW: "DoIP diagnostic segment with recomputed E2E"
  Note over XL,ISO: "Fault injection: XL bus-off during flash campaign"
  DRV->>BRI: "Trunk validity false and CANXL_BUS_OFF"
  BRI->>ISO: "Remaining TransferData blocks via ISO-TP fallback"
  BRI->>CGW: "CANXL_FLASH_ABORT if fallback deadline expires"
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> ACTIVE: "Signed route matrix CRC OK"
  INIT --> LKG_ACTIVE: "Route CRC mismatch load last-known-good"
  ACTIVE --> ADMITTING: "Bulk segment token available"
  ADMITTING --> ACTIVE: "Segment forwarded"
  ACTIVE --> DEFERRED: "Control frame priority reserve active"
  DEFERRED --> ACTIVE: "Token replenished"
  ACTIVE --> FALLBACK_CANFD: "XL trunk invalid and fallback granted"
  FALLBACK_CANFD --> ACTIVE: "XL trunk recovered and re-authenticated"
  LKG_ACTIVE --> ACTIVE: "Signed matrix replaced and verified"
  ACTIVE --> SAFE_SILENT: "Route CRC or admission integrity unrecoverable"
  SAFE_SILENT --> INIT: "Bounded restart"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (bounded XLFF admission guard):**

```c
/* SWE4-CANXL-001: bounded, statically allocated XLFF admission guard.
   MISRA C:2025 / CERT C oriented: no heap, bounded loop, explicit
   initialization, checked API/status returns, fail-silent default. */
#include <stdint.h>
#include <stdbool.h>

#define CANXL_XLFF_MAX_PAYLOAD 2048U
#define CANXL_LONG_FRAME_MIN   128U
#define CANXL_ADMIT_MAX_TOKENS 2U

typedef enum {
    CANXL_ADMIT_OK = 0,
    CANXL_ADMIT_REJECT_RANGE,
    CANXL_ADMIT_REJECT_TOKEN,
    CANXL_ADMIT_REJECT_ROUTE
} CanXL_AdmitResult;

typedef struct {
    uint16_t length;
    uint32_t acceptance_field;
    uint8_t  vcid;
    uint8_t  sdt;
    bool     secure_verified;
} CanXL_FrameMeta;

static uint8_t tokens = CANXL_ADMIT_MAX_TOKENS;

CanXL_AdmitResult CanXL_AdmitSegment(const CanXL_FrameMeta *meta,
                                     const uint8_t *buf,
                                     uint16_t buf_capacity,
                                     bool route_crc_ok,
                                     bool control_reserve_active)
{
    CanXL_AdmitResult result = CANXL_ADMIT_REJECT_ROUTE; /* fail-silent default */

    if ((meta == NULL) || (buf == NULL) ||
        (route_crc_ok == false) || (meta->secure_verified == false)) {
        return CANXL_ADMIT_REJECT_ROUTE;
    }
    if ((meta->length == 0U) ||
        (meta->length > CANXL_XLFF_MAX_PAYLOAD) ||
        (meta->length > buf_capacity)) {
        return CANXL_ADMIT_REJECT_RANGE;
    }
    if ((meta->length >= CANXL_LONG_FRAME_MIN) && (control_reserve_active == true)) {
        return CANXL_ADMIT_REJECT_TOKEN;
    }
    if (meta->length >= CANXL_LONG_FRAME_MIN) {
        if (tokens == 0U) {
            return CANXL_ADMIT_REJECT_TOKEN;
        }
        tokens--;
    }
    /* Bounded payload digest check; no reliance on unchecked CRC fields. */
    uint16_t idx = 0U;
    uint32_t acc = 0U;
    while (idx < meta->length) {
        acc = (acc + (uint32_t)buf[idx]) & 0xFFFFFFFFUL;
        idx++;
    }
    if (acc == 0U) {
        /* All-zero payload is not a valid diagnostic segment. */
        result = CANXL_ADMIT_REJECT_RANGE;
    } else {
        result = CANXL_ADMIT_OK;
    }
    return result;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Route-matrix CRC or signature mismatch | Boot and 100 ms CRC task *(illustrative)* | Inhibit XL routing; load last-known-good; fail-closed | `CANXL_CFG_CRC` via `0x19` |
| Bulk long frame starves control priority | Token bucket and control reserve timer | Defer bulk segment, never drop control frame | `CANXL_LONG_FRAME_BLOCK` |
| Byte-layout transformation invalidates E2E/SecOC | Explicit recompute stage | Recompute CRC/MAC over uint8 serialized payload; drop if recompute fails | `CANXL_E2E_RECOMPUTE` |
| Flash session aborted mid-transfer | Fallback deadline or `0x31` abort routine | `0x85 01` / `0x28 01` restore; rollback inactive slot | `CANXL_FLASH_ABORT` |

---

### 4.3 `SWC-NW-CANXL-CSEC` — CANsec Trust, Freshness and Key Management

**Role:** AUTOSAR CP Application SWC interfacing with CSM/HSM and the controller-resident CANsec engine. Implements CiA 613-2 CANsec control/data-plane handling: parses the 4-byte header (cipher control information, secure channel ID, freshness value), verifies the 16-byte authentication tag in the trailer, enforces monotonic freshness across sleep/wake, and provisions key slots only under authenticated UDS `0x29` sessions. **Security:** SEC; ASIL-B *(illustrative)* supervision of fail-silent reaction. Per AUTOSAR R26-11 Q&A, CANsec resides in the controller, not the transceiver, and AUTOSAR R26-11 supports CANsec on CAN XL while extension to CAN FD awaits the CiA specification.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Receive | XLFF frame with SEC bit set and CANsec trailer | Accept/discard verdict to `SWC-NW-CANXL-BRIDGE` | 4-byte CANsec header + 16-byte tag; freshness monotonic check |
| Transmit | Admitted segment from bridge | Secure channel ID + freshness request to controller | Controller appends CANsec header/trailer using HSM key slot |
| Provisioning | `0x29` Authentication result, signed key blob | HSM key-slot update and channel activation | No key material on CAN XL or DoIP; rollback-protected freshness counter |

**Scheduling:** `Runnable_CSEC_RxVerify` event-triggered; `Runnable_CSEC_FreshnessSync` 10 ms *(illustrative)*; `Runnable_CSEC_KeyRotate` only in authenticated diagnostic session. **Calibration / configuration:** freshness jump window *(assumption: <= 16)*, channel ID allowlist, key-rotation interval *(assumption: per OEM CSMS policy)*, security-event rate limit <= 10 events/s *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Inputs"]
    XL["XLFF with SEC bit from DRV"]
    UDS["0x29 authentication result from DIAG"]
    HSM["HSM key slots and monotonic freshness"]
  end
  subgraph CORE["SWC-NW-CANXL-CSEC"]
    HDR["4 byte CANsec header parse"]
    CHAN["Secure channel ID allowlist"]
    FRESH["Freshness and anti-replay check"]
    TAG["16 byte authentication tag verify"]
    KEY["Authenticated key slot provisioning"]
    LOG["Security event and Dem report"]
  end
  subgraph OUT["Outputs"]
    PASS["Authenticated frame to BRIDGE"]
    FAIL["Discard and fail-silent XL security state"]
  end
  XL --> HDR
  HDR --> CHAN
  CHAN --> FRESH
  HSM --> FRESH
  FRESH --> TAG
  HSM --> TAG
  TAG -->|"Pass"| PASS
  TAG -->|"Fail"| FAIL
  UDS --> KEY
  KEY --> HSM
  CHAN -->|"Deny"| LOG
  FRESH -->|"Rollback or gap"| LOG
  TAG -->|"Tag mismatch"| LOG
  LOG --> FAIL
```

```mermaid
sequenceDiagram
  participant DIAG as "SWC-NW-CANXL-DIAG"
  participant CSEC as "SWC-NW-CANXL-CSEC"
  participant HSM as "HSM key and freshness store"
  participant CTRL as "CAN XL controller CANsec"
  participant BRI as "SWC-NW-CANXL-BRIDGE"
  participant FW as "ECU-NW-FW IDS mirror"
  DIAG->>CSEC: "0x29 Authentication pass and key refresh request"
  CSEC->>HSM: "Unlock signed key slot and read freshness"
  HSM->>CSEC: "Channel ID and monotonic freshness value"
  CSEC->>CTRL: "Provision secure channel and freshness baseline"
  CTRL->>CSEC: "SEC bit frame with 4 byte header and 16 byte trailer"
  CSEC->>CSEC: "Verify channel ID freshness and authentication tag"
  CSEC->>BRI: "Authenticated payload release"
  Note over CSEC,FW: "Fault injection: replay frame with stale freshness"
  CTRL->>CSEC: "Replayed SEC bit frame"
  CSEC->>FW: "CANXL_CSEC_TAG_FAIL and freshness rollback event"
  CSEC->>BRI: "Inhibit route and fail silent on XL security state"
```

```mermaid
stateDiagram-v2
  [*] --> LOCKED
  LOCKED --> PROVISIONING: "0x29 Authentication pass"
  PROVISIONING --> ACTIVE_CHANNEL: "Signed key slot and freshness baseline stored"
  PROVISIONING --> LOCKED: "Signature invalid or freshness rollback"
  ACTIVE_CHANNEL --> VERIFYING: "SEC bit frame received"
  VERIFYING --> ACTIVE_CHANNEL: "Tag and freshness valid"
  ACTIVE_CHANNEL --> CHANNEL_CLOSED: "Tag mismatch or replay detected"
  CHANNEL_CLOSED --> LOCKED: "Security event logged and keys sealed"
  ACTIVE_CHANNEL --> SLEEP_SEALED: "Sleep request with monotonic counter persisted"
  SLEEP_SEALED --> PROVISIONING: "Authenticated wake"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Authentication tag mismatch | 16-byte trailer verification | Drop frame, close secure channel, fail-silent on XL | `CANXL_CSEC_TAG_FAIL` |
| Freshness rollback or excessive jump | Monotonic HSM counter check | Reject frame, seal key slot, require authenticated re-provisioning | `CANXL_CSEC_FRESHNESS` |
| Unauthorised SEC-bit or SDT/VCID combination | Channel and filter allowlist | Drop frame, rate-limited security event to `ECU-NW-FW` | `CANXL_CSEC_CHANNEL_DENY` |
| Key provisioning without `0x29` Authentication | Dcm session gate | NRC `0x34` *(illustrative)*; no key-slot modification | `CANXL_DIAG_AUTH_DENIED` |

---

### 4.4 `SWC-NW-CANXL-DIAG` — UDS Diagnostic, DTC and Flash Session Supervisor

**Role:** AUTOSAR CP Application SWC working with Dcm/Dem and `ECU-NW-DIAG` to supervise UDS sessions (`0x10`, `0x22`, `0x2E`, `0x31`, `0x34`/`0x36`/`0x37`, `0x28`, `0x85`, `0x19`), authenticate writes and flash with `0x29` Authentication per ISO 14229-1:2026, keep `0x27` SecurityAccess solely for legacy non-flash compatibility, enforce standstill/voltage preconditions, and coordinate signed UN R156 01 series flash campaigns with `ECU-SY-UCM`. **Safety/security:** ASIL-B / SEC; no XL bulk download authorised without `0x29`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Diagnostic | UDS request from `ECU-NW-DIAG` via DoIP or CAN FD | UDS response, NRC, `0x19` DTC snapshot | ISO 14229-1:2026 / ISO 15765-2 / ISO 13400-2:2025 |
| Auth | `0x29` Authentication (`0x01`/`0x02`/`0x03`) or legacy `0x27` SecurityAccess | Session security level and write/download grant | Certificate/PKI vs seed/key distinctly tracked; `0x27` cannot grant `0x34` on XL |
| Flash | Signed campaign manifest, RXSWIN, inactive A/B slot | `0x34`/`0x36`/`0x37` staging, CRC/signature check, `0x85 01`/`0x28 01` restore | UN R156 01 series SUMS/RXSWIN; rollback on abort or timeout |

**Scheduling:** `Runnable_DIAG_Session` event-triggered on Dcm callback; `Runnable_DIAG_Precondition` 100 ms *(illustrative)*; watchdog-supervised session timeout *(assumption: 5 s P2* max)*. **Calibration / configuration:** standstill < 5 km/h *(illustrative)*, voltage window 11–16 V *(illustrative)*, signature algorithm per OEM PKI *(assumption)*, CAN FD fallback grant after 100 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Diagnostic inputs"]
    TEST["UDS request via ECU-NW-DIAG"]
    VCOND["Standstill and voltage precondition"]
    MAN["Signed flash manifest and RXSWIN"]
  end
  subgraph CORE["SWC-NW-CANXL-DIAG DCM and DEM"]
    SESS["0x10 session control"]
    AUTH29["0x29 Authentication PKI"]
    AUTH27["0x27 SecurityAccess legacy gate"]
    PRE["Precondition and write gate"]
    FLASH["0x34 0x36 0x37 staging"]
    RESTORE["0x85 01 and 0x28 01 restore"]
    DEM["Own Dem events and 0x19 read"]
  end
  subgraph OUT["Outputs"]
    GRANT["Grant to BRIDGE and CSEC"]
    ROLL["Rollback to ECU-SY-UCM"]
    NRC["UDS negative response"]
  end
  TEST --> SESS
  SESS --> AUTH29
  SESS --> AUTH27
  AUTH29 --> PRE
  AUTH27 -->|"Non flash read only"| PRE
  AUTH27 -->|"Flash or key refresh"| NRC
  VCOND --> PRE
  MAN --> FLASH
  PRE --> FLASH
  PRE --> GRANT
  FLASH --> RESTORE
  FLASH -->|"Signature or CRC fail"| ROLL
  RESTORE --> DEM
  DEM --> TEST
```

```mermaid
flowchart TD
  START["UDS service request received"]
  SESS{"Session 0x10 0x02 or extended allowed"}
  AUTH{"0x29 Authentication valid for write or flash"}
  PRE{"Standstill less than 5 km/h and 11 to 16 V"}
  SIG{"Signed manifest and RXSWIN valid"}
  RUN["Execute read write or flash via BRIDGE"]
  RESTORE["On end abort or timeout restore 0x85 01 and 0x28 01"]
  NRC["Return NRC 0x34 or 0x22 and report Dem"]
  START --> SESS
  SESS -->|"No"| NRC
  SESS -->|"Yes"| AUTH
  AUTH -->|"No for write flash or key refresh"| NRC
  AUTH -->|"Yes or read only"| PRE
  PRE -->|"No"| NRC
  PRE -->|"Yes"| SIG
  SIG -->|"No for flash"| NRC
  SIG -->|"Yes or non flash"| RUN
  RUN --> RESTORE
  RUN -->|"Abort or deadline miss"| RESTORE
```

```mermaid
sequenceDiagram
  participant TST as "Workshop tester"
  participant DIAG as "ECU-NW-DIAG"
  participant CXLDIAG as "SWC-NW-CANXL-DIAG"
  participant CSEC as "SWC-NW-CANXL-CSEC"
  participant BRI as "SWC-NW-CANXL-BRIDGE"
  participant UCM as "ECU-SY-UCM"
  TST->>DIAG: "0x10 0x02 ProgrammingSession"
  DIAG->>CXLDIAG: "Authenticated routing activation"
  CXLDIAG->>TST: "0x29 0x01 requestChallengeForAuthentication"
  TST->>CXLDIAG: "0x29 0x02 verifyProofOfAuthentication certificate"
  CXLDIAG->>CSEC: "Authentication pass and key refresh grant"
  CXLDIAG->>CXLDIAG: "Check standstill and voltage"
  TST->>BRI: "0x34 RequestDownload via XLFF 2048 byte"
  BRI->>UCM: "Staged inactive A/B slot with signed manifest"
  Note over TST,UCM: "Fault injection: forced abort before 0x37"
  CXLDIAG->>UCM: "Rollback to last-known-good slot"
  CXLDIAG->>TST: "0x85 01 and 0x28 01 restored with CANXL_FLASH_ABORT"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Unauthenticated write or CANsec key refresh | Dcm `0x29` gate | NRC `0x34` *(illustrative)*; no key or slot modification | `CANXL_DIAG_AUTH_DENIED` |
| Legacy `0x27` used to request XL bulk download | Service-level policy guard | Reject with NRC `0x34` *(illustrative)*; require `0x29` | `CANXL_DIAG_LEGACY_SEED_DENY` |
| Precondition violation or session timeout | 100 ms monitor and watchdog | Abort staging, restore `0x85 01` / `0x28 01` | `CANXL_FLASH_ABORT` |
| Signature or CRC mismatch of staged image | Post-transfer verification | Rollback to last-known-good A/B slot; RXSWIN unchanged | `CANXL_FLASH_SIG_FAIL` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DFC / UDS handling |
|---|---|---|---|
| CAN XL frame CRC / stuff error | 13-bit PCRC + cascaded 32-bit FCRC, HD=6 *(sourced)* | Discard frame; 3-error debounce *(illustrative)* → XL fail-silent | `CANXL_FCRC_ERR` via `0x19` |
| CAN XL bus-off or PHY mode-switch fault | `CanXL_GetControllerMode`, `CanXL_GetTxStats`, PHY status | Bounded restart → CAN FD ISO-TP fallback | `CANXL_BUS_OFF`, `CANXL_PHY_MODE_FAULT` |
| Long-frame starvation | Priority/AF classification and token bucket | Defer 128–2,048-byte bulk frames; protect control frames | `CANXL_LONG_FRAME_BLOCK` |
| CANsec tag or freshness failure | 4-byte header + 16-byte tag verification, HSM monotonic counter | Drop frame, close secure channel, seal key slot | `CANXL_CSEC_TAG_FAIL`, `CANXL_CSEC_FRESHNESS` |
| Signed route-matrix mismatch | Boot and 100 ms CRC + signature check | Last-known-good matrix or XL fail-silent | `CANXL_CFG_CRC` |
| Diagnostic misuse | `0x29` Authentication, standstill and voltage checks | NRC `0x34` *(illustrative)*, rate-limited security event | `CANXL_DIAG_AUTH_DENIED` |
| Thermal / low-voltage | PMIC sensors and supply monitor | Shed bulk XL flash, preserve CAN FD fallback and validity flag | `CANXL_THERMAL_DERATE`, `CANXL_LV_RECOVERY` |

End-to-end worst-case authenticated bulk-segment budget *(illustrative)*: PHY receive and mode-switch <= 0.2 ms + `CanXL_Receive` and CRC check <= 0.4 ms + CANsec tag/freshness verify <= 0.4 ms + admission and route lookup <= 0.3 ms + E2E recompute and DoIP/ISO-TP handover <= 0.7 ms = **<= 2.0 ms** inside the <= 2 ms receive-to-route target; control-frame deferral bound <= 5 ms *(illustrative)*; fallback switch <= 100 ms *(illustrative)*. These are engineering budgets, not measured production values. No target-ECU DTC is fabricated on a proxy path: each receiving node logs its own network-loss DTC such as `U0140-87` *(illustrative OEM-specific mapping)*.

---

## Reality Cross-Check

1. **CAN XL is real and normatively specified, but not a volume rim bus.** ISO 11898-1:2024 defines XLFF data fields from 1 to 2,048 byte in one-byte steps and CAN XL nodes able to receive all ISO 11898-1 frame formats; 20 Mbit/s data phase requires CAN SIC XL transceivers per CiA 610-3 with arbitration/SIC, FAST TX and FAST RX mode switching maintained by optional PWM coding per CiA 610-1. [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6 and §4 G4 records that public CAN XL IP/tool evidence remains evaluation-board/FPGA-stage, so this dossier scopes `ECU-NW-CANXL` as `Forward-looking` P1 for diagnostic/flash and future zonal trunks while leaving CAN FD on the volume rim.
2. **Priority and addressing are separated in CAN XL.** Unlike CAN CC/FD where the CAN-ID serves both arbitration and addressing, CAN XL uses an 11-bit priority ID plus a 32-bit acceptance field in the controller hardware filter, with an 8-bit VCID (up to 256 logical networks) and an 8-bit SDT indicating the next OSI protocol (CiA 611-1: content-based addressing, CAN CC/FD mapped tunneling, Ethernet-frame tunneling nodes). `SWC-NW-CANXL-DRV` and `SWC-NW-CANXL-BRIDGE` are specified against these actual fields rather than treating CAN XL as a wider CAN FD identifier.
3. **Error detection is stronger than CAN FD, but long frames can block arbitration.** CAN XL cascades a 13-bit preface CRC (PCRC) with a 32-bit frame CRC (FCRC), giving a true Hamming distance of 6 and detection of any five randomly distributed bit errors. CiA 613-3 LLC frame fragmentation is explicitly *under development* to prevent 128–2,048-byte long frames from blocking high-priority control traffic; therefore `REQ-NW-CANXL-PERF-002` uses admission control and deferral in the bridge instead of assuming fragmentation exists in series silicon.
4. **CANsec is controller-resident, optional at DLL level, and R26-11 supports it on CAN XL only.** Per [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl), CiA 613-2 is an optional DLL security add-on indicated by the SEC bit, with a 4-byte header (cipher control information, secure channel ID, freshness value) and a 16-byte authentication-tag trailer; key management remains a priority topic. The [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event) Q&A confirms CANsec on CAN XL in R26-11, planned extension to CAN FD once CiA publishes that specification, and explicitly states CANsec is implemented in the controller with no plans to extend the transceiver. Consequently `REQ-NW-CANXL-CFG-002` gates CANsec by variant and `REQ-NW-CANXL-SEC-002` places keys and freshness in the HSM.
5. **AUTOSAR CP driver support is concrete in R24-11.** [AUTOSAR CP SWS CAN XL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) (`CP_SWS_CanXL_00001`..`00119`) specifies the `CanXL_*` API surface, ECUC parameters including `CanXLController`, `CanXLEthPhysAddress`, `CanXLCtrlEthDefaultPriority` and `CanXLEthEgressFifo`, and references CiA 610-1, CiA 611-1, ISO 11898, the CP CAN XL Transceiver Driver and the Ethernet Driver/Interface. This dossier's `SWC-NW-CANXL-DRV` uses those exact API and error names rather than inventing a proprietary driver contract.
6. **UDS `0x27` and `0x29` are distinct.** ISO 14229-1:2026 defines `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate/PKI) as different services; following the D7 baseline (`REQ-NW-SEC-003`), `SWC-NW-CANXL-DIAG` requires `0x29` for XL bulk downloads, diagnostic writes and CANsec key provisioning, with `0x27` limited to legacy non-flash compatibility *(assumption)*.
7. **Open calibration and programme gaps.** The 8 Mbit/s sustained throughput assumption, <= 5 ms control deferral, <= 2 ms receive-to-route latency, <= 100 ms fallback switch, 1,024-entry route table, 3-error debounce, 3–7 W typical / <= 10 W peak power, <= 5 mA sleep quiescent, 6 V cold-crank recovery, 105 °C ambient, 11–16 V flash window, standstill < 5 km/h, <= 10 events/s security-event rate and 2.0 ms path budget are *(illustrative)* or *(assumption)* and must be replaced with measured SIC XL PHY, HSM and vehicle/HIL data per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. SIC XL transceiver qualification, CANsec key/counter policy and bus-load/flash-time measurement remain open items in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §4. The split of duty between `ECU-NW-CANXL`, `ECU-NW-CGW`, `ECU-NW-DIAG` and `ECU-NW-FW` remains an OEM architecture decision; ISO 21448:2022 SOTIF does not apply directly to this transport bridge, while ISO 26262:2018 ASIL/DFA/SEooC-FFI caveats remain pending OEM HARA and ISO/SAE 21434 TARA.

---

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. ISO — ISO 11898-1:2024, Road vehicles — Controller area network (CAN) — Part 1: Data link layer and physical coding sublayer (CAN XL XLFF, 1–2,048-byte data field, all frame formats) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
2. CiA — CAN XL data link layer and physical coding sublayer knowledge page (11-bit priority ID, 32-bit acceptance field, 8-bit VCID/SDT, 13-bit PCRC + 32-bit FCRC HD=6, CAN SIC XL / CiA 610-3 mode switching, PWM coding CiA 610-1, CiA 611-1 SDT values, CiA 613-2 CANsec 4-byte header and 16-byte tag, CiA 613-3 fragmentation under development) — <https://www.can-cia.org/can-knowledge/can-xl> — accessed 2026-12-26.
3. AUTOSAR — CP SWS CAN XL Driver R24-11 (`CanXL_*` API, `CP_SWS_CanXL_00001`..`00119`, `CanXLController`, `CanXLEthPhysAddress`, `CanXLCtrlEthDefaultPriority`, `CanXLEthEgressFifo`, citations CiA 610-1 / 611-1 / ISO 11898) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf> — accessed 2026-12-26.
4. AUTOSAR — R26-11 release event Q&A (CANsec on CAN XL supported in R26-11; extension to CAN FD planned after CiA specification; CANsec implemented in controller and not transceiver) — <https://www.autosar.org/news-events/release-event> — accessed 2026-12-26.
5. AUTOSAR — CP R24-11 Layered Software Architecture (Signal-Service-Translation, Translation SWC, E2E CRC/MAC recomputation on uint8 payload) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
6. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS) — Application layer (`0x27` SecurityAccess vs `0x29` Authentication) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
7. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP) — Part 2: Network and transport layer requirements — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
8. ISO — ISO 15765-2:2024 (DoCAN ISO-TP) and ISO 17987 (LIN transport protocol and network layer services), catalogued with ISO 11898-1:2024 in [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5 — primary entry <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
9. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety, including ISO 26262-9:2018 Clause 5.4.9 / Table 1 dependent-failure analysis — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
10. ISO / SAE — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
11. UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26; UN Regulation No. 156 01 series, Software updates and software update management system (in force 2026-06-04) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-updates-and-software-update-management> — accessed 2026-12-26.
12. AUTOSAR — CP SWS Diagnostic Communication Manager R24-11 (Dcm session/security gate and `0x29` Authentication handling) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.

---

*End of `ECU-NW-CANXL` dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*

