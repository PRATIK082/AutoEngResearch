# ECU-IF-ECL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ecl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md).

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-ECL` is the regulated accident emergency call function (AECC in-vehicle system / AECD data transmission module). Its working concept is **autonomous crash-survivable execution on `ZCU-FL` with a best-effort status proxy on `HPC-CENTRAL`**:

1. `SWC-IF-ECL-TRIG` supervises a hardwired `srs_crash` line and a manual SOS switch, debounces dual-inverted triggers, and activates an independent backup supply so an eCall does not depend on cabin comfort power or the cockpit host [R1][R3].
2. `SWC-IF-ECL-MSD` assembles the ten-element Minimum Set of Data (MSD) specified in UN R144 Rev.1 Annex 12 Table 11 (<= 140 bytes, including automatic activation, test call, position trust, vehicle type, VIN, propulsion storage type, time stamp, latitude, longitude and direction) and hands it to the ETSI TS 126 267 in-band voice modem or a documented NG-eCall IMS path [R1][R2].
3. `SWC-IF-ECL-AUDIO` establishes bidirectional PSAP audio, indicates an eCall fault to the occupant through `ECU-IF-IC` / `ECU-IF-DISP` under ISO 15008 legibility rules, and manages the 5 + 60 + 5 min backup-power duty cycle [R1][R4][R10].

Three invariants govern all design decisions:

- **No external dependency for call origin:** MS D transmission and bidirectional voice shall not require `HPC-CENTRAL`, cockpit guests, TLS back-end tunnels or `ECU-IF-TEL` data-session state; `ECU-IF-TEL` supplies cellular radio-shared context only where physically shared, and IMS emergency sessions take priority over non-emergency V2X PC5 transmission [R1][R2].
- **Independent survival path:** eCall electronic components, connectors, microphone, loudspeaker and mobile-network antenna remain operational after the prescribed impact test, with backup power sized for **>= 5 min voice communication, then 60 min registered idle / call-back, then >= 5 min voice communication** [R1].
- **No silent failure:** a detected eCall availability fault is visually indicated to the driver and latched as a regulatory DFC; UDS `0x85` never masks eCall fault events [R1][R7][R9].

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-ECL` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | Regulated availability and ASIL-B *(illustrative)* supervision, not a sub-20 ms torque/braking actuator loop; post-impact operation is a regulatory availability requirement [R1] |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Active — primary** | Hardwired SRS/SOS inputs, backup battery/supercapacitor, eCall microphone/speaker, antenna and `ZCU-FL` local power switching are physical zone I/O |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Not active for call path** | `HPC-CENTRAL` holds only a best-effort status/telemetry proxy; no cloud or cockpit dependency is permitted on the emergency path [R1] |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Active — primary** | Independent backup supply, crash-survivable clock/reference and redundant trigger sensing preserve operation after impact and LV bus collapse [R1] |
| `G5` | Certified legacy black-box algorithm retained? | **Conditional** *(assumption)* | If a market-specific certified AECD black box is carried over for a regional variant, G5 activates and integration occurs behind the `ZCU-FL` boundary [R1][R4] |

**Active gate set:** `G2 + G4` — consistent with D5 domain §6 (18/18 D5 IDs) and the canonical catalogue entry.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Primary physical host | `ZCU-FL` AECC partition with independent power domain | Catalogue + D5 §6 (2026-12-26) |
| Status proxy host | `HPC-CENTRAL` best-effort `ecall_state` / DFC mirror *(never on call critical path)* | D5 §5.9 + *(assumption)* |
| SoC class *(illustrative selection)* | Automotive cellular baseband + GNSS receiver + safety MCU with lockstep core, eUICC and HSM, backup supercapacitor or Li cell | D5 §6 `Modem + GNSS`; part selection *(assumption)* |
| Software stack | AUTOSAR Classic on the ASIL-B *(illustrative)* trigger and power supervisor; AUTOSAR Adaptive `ara::com` / `ara::diag` for the `HPC-CENTRAL` status proxy only | *(assumption)* partition split + [R8] |
| External protocols | ETSI TS 126 267 in-band voice modem over circuit-switched / IMS emergency bearer; NG-eCall IMS voice; GNSS L1/L5; CAN FD E2E `srs_crash`; SOME/IP status; UDS ISO 14229-1:2026 over DoIP / OBD | [R1][R2][R7][R9] + D5 `IF-IF-005` |
| Backup-power duty | >= 5 min voice + 60 min registered idle/call-back + >= 5 min voice, demonstrated by test, calculation or simulation | UN R144 Rev.1 paras 7.6.1 / 26.7 / 35.9.1 [R1] |
| Nominal supply / peak current | 12 V nominal LV bus *(illustrative)*; peak TX 2.5 A at 12 V *(illustrative)*; backup supply sized to R144 duty [R1] | *(illustrative)* except [R1] |
| Quiescent / sleep | Stay-alive standby < 0.05 W *(assumption)*; retained last in load-shed order with cluster safety surfaces | D5 `ENV-IF-004`, `SAF-IF-005` + *(assumption)* |
| Thermal / EMC | Junction limit 105 degC *(illustrative)*; RF derate above 90 degC *(illustrative)*; UN R10 07-series EMC and post-impact operational check | [R5][R1] + *(illustrative)* |

### 1.4 Variant applicability

| Variant | eCall mode | Fault indication | Backup supply | Notes |
|---|---|---|---|---|
| `VAR-CEV-001` (compact EV) | **Mandatory** UN R144 AECS [R1] | `ECU-IF-IC` tell-tale + `ECU-IF-DISP` ISO 15008 text [R10] | 5 + 60 + 5 min [R1] | Propulsion storage type = high-voltage battery in MSD [R1] |
| `VAR-PSUV-001` (premium SUV) | **Mandatory** UN R144 AECS + NG-eCall IMS *(assumption)* | Cluster + centre display [R10] | 5 + 60 + 5 min [R1] | Full cabin audio path for PSAP voice *(assumption)* |
| `VAR-CVAN-001` (commercial van) | **Mandatory where in UN R144 scope** [R1][R3] | Cluster tell-tale [R10] | 5 + 60 + 5 min [R1] | Vehicle type and mass coding in MSD calibrated per approval [R1] |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-ECL-001`, `HWE-ECL-001`, `SAF-ECL-001`, `HAZ-ECL-001`.

```mermaid
flowchart LR
  subgraph AECC["ZCU-FL autonomous AECC"]
    SRS["Hardwired srs_crash and SOS switch"]
    TRIG["SWC-IF-ECL-TRIG"]
    BKP["Independent backup supply and clock"]
    MSD["SWC-IF-ECL-MSD"]
    GNSS["GNSS receiver and antenna"]
    AUD["SWC-IF-ECL-AUDIO"]
    MODEM["eCall modem and in-band voice PA"]
    MIC["Crash-survivable mic and speaker"]
  end
  subgraph PROXY["HPC-CENTRAL best-effort proxy"]
    STATUS["ecall_state status publisher"]
    DEM["ECU-SY-DEM and UCM"]
  end
  subgraph PEERS["Vehicle peers and external"]
    PWR["ECU-EN-PWR power_mode"]
    IC["ECU-IF-IC and ECU-IF-DISP tell-tale"]
    TEL["ECU-IF-TEL shared radio context"]
    DIAG["ECU-NW-DIAG OBD and DoIP tester"]
    PSAP["112 PSAP voice and MSD"]
  end
  SRS --> TRIG
  BKP --> TRIG
  BKP --> MODEM
  TRIG --> MSD
  GNSS --> MSD
  MSD --> MODEM
  AUD --> MODEM
  MIC --> AUD
  TRIG --> AUD
  TRIG -- "E2E protected status only" --> STATUS
  STATUS <--> DEM
  PWR -- "CAN FD E2E" --> TRIG
  TRIG -- "ecall_fault_lamp" --> IC
  MODEM -- "ETSI TS 126 267 in-band MSD and voice" --> PSAP
  TEL -- "IMS emergency priority request" --> MODEM
  DIAG -- "UDS 0x29 and 0x22 over OBD or DoIP" --> DEM
```

---
