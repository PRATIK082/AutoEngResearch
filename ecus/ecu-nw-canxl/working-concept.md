# ECU-NW-CANXL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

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
