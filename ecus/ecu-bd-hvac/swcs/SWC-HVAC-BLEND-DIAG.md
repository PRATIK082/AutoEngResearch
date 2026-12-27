# SWC-HVAC-BLEND-DIAG

**Parent ECU:** `ECU-BD-HVAC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hvac.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hvac.md).

### 5.3 `SWC-HVAC-BLEND-DIAG` — Zone Flap, LIN Gateway and Diagnostics

**Responsibility.** Arbitrate front/rear zone setpoints, drive and learn 5–8 LIN flap end-stops, route DoIP/UDS to blower and rear-zone LIN responders, and manage NVM calibration with authentication gates [Ref 12, Ref 13, G-10].

**Implements**: `SWE1-HVAC-001`, `REQ-HVAC-DI-002`, `REQ-HVAC-CF-002`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  ZONE["Zone setpoints from CLIM-Z and HPC"] --> ARB["Setpoint to flap map"]
  DEF["WindshieldBlendCmd from DEFROST"] --> ARB
  ARB --> LIN["LIN 2.2A commander 20 kbit/s"]
  LIN --> FLAP["5 to 8 flap responders"]
  LIN --> REAR["Rear blower and climate LIN cluster"]
  DCM["Dcm UDS L5 to L7"] --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN
  CFG["LDF NAD and calibration NVM"] --> GW
  GW --> DEM["Dem and FiM"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> CFG
```

Traces: `REQ-HVAC-DI-002`, `REQ-HVAC-CF-002`, `REQ-HVAC-IF-003`, G-10.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> LDF["LDF and NAD map CRC valid"]
  LDF -->|"No"| SAFE["Safe flap position outside air and Dem"]
  LDF -->|"Yes"| DIAG["Diagnostic request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected write"]
  AUTH -->|"No"| NEG["Send UDS negative response and log event"]
  AUTH -->|"Yes"| ROUTE["Segment 0x3C and 0x3D to target NAD"]
  DIAG -->|"No"| E2E["Zone setpoint E2E OK"]
  E2E -->|"No"| HOLD["Hold last confirmed flap position and Dem"]
  E2E -->|"Yes"| STALL["Flap stall or position implausible"]
  STALL -->|"Yes"| LATCH["Latch DTC and inhibit unverified recirculation"]
  STALL -->|"No"| CMD["Publish flap target with counter"]
  ROUTE --> END["Publish gateway status"]
  CMD --> END
  LATCH --> END
  NEG --> END
```

Traces: `REQ-HVAC-DI-002`, `REQ-HVAC-DI-003`, `REQ-HVAC-SE-002`; UDS service mapping per [Ref 5, Ref 13].

#### 5.3.3 Interaction sequence (UDSonLIN flap calibration through rear gateway)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-FL" as DCM
  participant "SWC-HVAC-BLEND-DIAG" as BLEND
  participant "Rear climate LIN commander" as REAR
  participant "Flap responder NAD" as FLAP
  participant "Dem" as DEM
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 flap end-stop learn"
  DCM->>BLEND: "Gated routine request"
  BLEND->>REAR: "DoIP UDS gateway to rear climate"
  REAR->>FLAP: "UDSonLIN 0x3C segmented request"
  FLAP-->>REAR: "UDSonLIN 0x3D segmented response"
  REAR-->>BLEND: "Learn result plus checksum"
  BLEND->>DEM: "Store calibration result in NVM"
  BLEND-->>DCM: "Routine positive response"
```

Traces: `REQ-HVAC-DI-002`, `REQ-HVAC-DI-003`, `REQ-BD-SE-003`, G-10.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "FLAP_INIT" as INIT
  state "FLAP_TRACK" as TRACK
  state "FLAP_LEARN" as LEARN
  state "FLAP_STALL" as STALL
  state "GATEWAY_ACTIVE" as GW
  state "FLAP_SAFE" as SAFE
  [*] --> INIT
  INIT --> TRACK: "End-stop learn valid"
  TRACK --> LEARN: "UDS 0x31 with authentication"
  LEARN --> TRACK: "Learn result checksummed in NVM"
  TRACK --> STALL: "Position stall or LIN timeout"
  STALL --> SAFE: "Outside air, recirculation inhibited"
  SAFE --> TRACK: "Fault cleared and end-stop relearned"
  TRACK --> GW: "Diagnostic session active"
  GW --> TRACK: "Session timeout S3Server"
```

Traces: `REQ-HVAC-FN-002`, `REQ-HVAC-DI-002`, `REQ-HVAC-DI-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `ClimateSetpoint`, `WindshieldBlendCmd`, `RecircVeto`, LDF/NAD NVM, UDS requests from `Dcm`, LIN flap position/counter frames. |
| **Outputs** | LIN flap targets, UDSonLIN `0x3C` segmented frames, `FlapPosState`, `Dem` events, checksummed NVM calibration. |
| **Scheduling** | 20 ms cyclic runnable in QM partition with ASIL-B flap veto port; UDSonLIN gateway in 10 ms diagnostic task; WCET <= 30 % of period *(illustrative)* [Ref 1, Ref 13]. |
| **Calibration** | 5–8 flap NAD map, 2–5 s full travel *[sourced]*, 150 ms LIN frame timeout *(illustrative)*, end-stop learn offsets, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 12, Ref 13]. |
| **Failure modes / DTC / UDS** | Flap stall `B2216-05` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; NAD collision `B2216-07` *(illustrative)*; NVM calibration CRC `B2216-06` *(illustrative)*; read via `0x19`, clear via `0x14`, learn via `0x31` [Ref 5, Ref 13]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define HVAC_ENABLE_OK        UINT16_C(0xA55Cu)
#define HVAC_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  defrost_veto;
} Hvac_SafetyEnableType;

static Hvac_SafetyEnableType g_hvac_enable = {
    HVAC_ENABLE_OK, HVAC_ENABLE_INVERSE, 0u, 0u, 1u
};

uint8_t Hvac_IsDefrostEnableValid(const Hvac_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == HVAC_ENABLE_OK) &&
        (p->inverse == HVAC_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->defrost_veto == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check: hold last safe outside-air defrost state,
   call Dem_SetEventStatus, and never assert the dual-inverted enable word. */
```

Traces: `REQ-HVAC-SF-002`, `REQ-HVAC-SF-003`, `REQ-HVAC-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Blower motor stall / open load | Current-sense vs speed feedback, off-state diagnostic window | Cut blower group, preserve defrost demand and report | `B2216-01`, `B2216-03` | `0x19`, `0x14`, `0x31` blower self-test | `REQ-HVAC-FN-003` |
| Blower short to ground or overcurrent | Hardware comparator + I2t wire model | Hardware latch-off, Dem snapshot | `B2216-02`, `B2216-04` | `0x19` snapshot, `0x22` current DID | `REQ-HVAC-EN-003`, G-09 |
| Thermal overload | Junction temperature model / sensor | PWM derate then cut-back, defrost minimum retained if feasible | `B2216-04` | `0x22` temperature DID | `REQ-HVAC-EN-003` |
| Flap stall or LIN timeout | Position plausibility + LIN frame counter | Outside air, recirculation inhibited | `B2216-05`, `U0140` | `0x19`, UDSonLIN `0x3C`/`0x3D` | `REQ-HVAC-DI-002` |
| NVM calibration CRC invalid | Double-buffer CRC compare | Safe defrost-capable coding | `B2216-06` | `0x31` restore calibration | `REQ-HVAC-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, hold last safe state, log security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-HVAC-SE-001` |
| SOME/IP climate request timeout | Sequence counter + SD TTL | Hold last safe defrost-capable state | `U0140` | `0x19`, `0x22` | `REQ-HVAC-IF-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-HVAC` as one canonical entry, but D4 reality analysis splits HVAC control logic (ZCU/HPC) from air-handling power electronics (front/rear blower modules and 5–8 LIN flap actuators) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §4 G-08. Treating all HVAC functions as software inside `ZCU-FL` without describing the edge blower power stage is an oversimplification.
- **Flap count, bit rate and travel time.** 5–8 LIN flap nodes at 20 kbit/s and 2–5 s full travel are *[sourced]* production-cluster characteristics [Ref 12]; 0.1 K tracking / 0.3 K disturbance rejection is a research MPC benchmark, **not** a normative requirement. All defrost FTTI, 150 ms LIN timeout, 30 % WCET, 105/125 °C derate/cut-off and DTC hex values remain *(illustrative)* / *(assumption)* pending OEM HARA, TARA, thermal and electrical validation.
- **Parked-current reconciliation (G-01).** Superseded 01c D4 figures (<5 mA per ZCU, <25 mA aggregate) are replaced here by <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, allocated across ZCU sleep blocks and always-on LIN wake circuitry; LV 124 E-19 is measured after 2 h soak with periodic wake duty accounted separately [Ref 10, G-01].
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE and treats the communication stack as a QM black channel; the receiving SWC **must evaluate the E2E check return code** [Ref 2]. SecOC is integrated at PduR with CSM and a Freshness Manager [Ref 3]. Dcm is network-independent at OSI layers 5–7, with PduR handling network-specific transport [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Safety attribution and SEooC caveat (G-03).** ASIL-B on defrost is the catalogue allocation pending OEM HARA; ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs ASIL decomposition and coexistence criteria, and no FFI claim is made without a partition proof [Ref 6, Ref 7]. Where automatic frost-risk inference uses sensor fusion, ISO 21448:2022 SOTIF plausibility analysis is an *(assumption)* follow-up; UN R156 01 series (in force 2026-06-04) applies to signed A/B climate-map updates [Ref 11].
- **Electrical and EMC scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 8]; LV 124 Part I covers electrical tests E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) but is not an EMC standard [Ref 10]. EMC is qualified separately under CISPR 25, ISO 11452 and UN R10.
- **Failover honesty (G-11).** Climate policy may fail over logically to a peer ZCU, but blower and flap power stages cannot be host-swapped at runtime without duplicated high-side drivers; safe-state proof must cover ZCU reset, eFuse trip and Ethernet loss [G-11].
- **Open calibration ledger.** OEM HARA/ASIL sign-off for defrost; eFuse I2t curve per wire gauge and blower inrush [G-09]; µA sleep allocation and wake duty cycle [G-01]; LDF schedules, NAD assignments and rear-zone UDSonLIN gateway hierarchy [G-10]; SecOC freshness sync and HSM key provisioning; production DID/RID/DTC numbers; 24 V `VAR-CVAN-001` supply-code qualification; thermal derate curves and 2 h E-19 soak results.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [current release overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_TR_Methodology R24-11 (E2E Transformer and SecOC integration)](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) and [UDSonLIN addressing reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
6. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-3:2018 — concept phase](https://www.iso.org/standard/68383.html) (accessed 2026-12-26).
7. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
8. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
9. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2 (9–16 V, -30 °C to 80 °C)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
10. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests, public copy (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [test overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).
11. UNECE. [UN Regulation No. 156, 01 series (software updates and software update management system, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) and [UN R155 cybersecurity](https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system) (accessed 2026-12-26).
12. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html); [HVAC ECU architecture guide (5–8 LIN flap nodes, 20 kbit/s, 2–5 s travel, 0.1 K / 0.3 K research controller)](https://www.embien.com/automotive-insights/climate-control-module-ecu-hvac-architecture) (accessed 2026-12-26).
13. ISO. [ISO 14229-7 sample — UDSonLIN 0x3C/0x3D and NAD addressing](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf); AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
14. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).
