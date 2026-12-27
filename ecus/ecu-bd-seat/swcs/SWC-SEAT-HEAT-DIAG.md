# SWC-SEAT-HEAT-DIAG

**Parent ECU:** `ECU-BD-SEAT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-seat.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-seat.md).

### 5.3 `SWC-SEAT-HEAT-DIAG` — Heater eFuse, Crank Shed and Diagnostics

**Responsibility.** Supervise heated/ventilated seat outputs through eFuse channels bound to wire gauge and I2t curves (G-09), enforce crank shedding and thermal derate, gateway UDS/UDSonLIN diagnostics and gate protected calibration behind `0x27`/`0x29` [Ref 5, Ref 14].

**Implements**: `SWE1-SEAT-001`, `REQ-SEAT-FN-003`, `REQ-SEAT-DI-003`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["SeatHeatCmd and ShedCommand"] --> E2E["RTE E2EXf and SecOC check"]
  E2E --> ARB["Heater duty and shed arbiter"]
  ADC["Heater current and junction temperature"] --> SUP["eFuse I2t and thermal supervisor"]
  CFG["NVM heater and wire I2t curves"] --> SUP
  SUP --> ARB
  ARB --> PWM["High-side and PWM heater outputs"]
  HW["Hardware comparator cut-off"] --> PWM
  SBC["SBC independent watchdog"] --> HW
  DCM["Dcm UDS L5 to L7"] --> GW["UDSonLIN 0x3C and 0x3D gateway"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> GW
  GW --> DEM["Dem and NVM calibration result"]
```

Traces: `REQ-SEAT-FN-003`, `REQ-SEAT-EN-003`, `REQ-SEAT-DI-001`, G-09.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms heater and diag runnable"] --> CFG["Variant and eFuse CRC valid"]
  CFG -->|"No"| SAFE["Heater off and Dem NVM fault"]
  CFG -->|"Yes"| DIAG["Diagnostic request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected write"]
  AUTH -->|"No"| NEG["UDS negative response and security event"]
  AUTH -->|"Yes"| ROUTE["Execute 0x31 self-test or calibration"]
  DIAG -->|"No"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Heater off, hold safe state, Dem"]
  E2E -->|"Yes"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| OFF["Shed heater and ventilation"]
  SHED -->|"No"| TRIP["eFuse I2t or hardware comparator trip"]
  TRIP -->|"Yes"| CUT["Hardware cut-off and latch DTC"]
  TRIP -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate"]
  TEMP -->|"No"| DRIVE["Apply heater duty with current supervision"]
  DERATE --> DRIVE
  ROUTE --> END["Publish HeaterStatus"]
  CUT --> DEM["Dem snapshot voltage current temperature"]
  OFF --> END
  DRIVE --> END
  HOLD --> DEM
  SAFE --> DEM
  NEG --> END
  DEM --> END
```

Traces: `REQ-SEAT-FN-003`, `REQ-SEAT-PT-002`, `REQ-SEAT-SE-002`, G-09.

#### 5.3.3 Interaction sequence (heater overcurrent and UDS readback)

```mermaid
sequenceDiagram
  participant "HPC" as HPC
  participant "SWC-SEAT-HEAT-DIAG" as HEAT
  participant "Heater eFuse and ADC" as HW
  participant "Dem" as DEM
  participant "Dcm and Tester" as DCM
  HPC->>HEAT: "SeatHeatCmd level 3 with SecOC and E2E"
  HEAT->>HW: "PWM high-side enable"
  HW-->>HEAT: "Current sense and junction temperature"
  HW-->>HEAT: "Short-to-ground and I2t limit exceeded"
  HW->>HW: "Hardware comparator latch-off"
  HEAT->>DEM: "Dem overcurrent with voltage and temperature snapshot"
  DCM->>DEM: "UDS 0x19 ReadDTCInformation"
  DEM-->>DCM: "DTC B2217-07 and snapshot"
  HEAT-->>HPC: "HeaterStatus cut-off"
```

Traces: `REQ-SEAT-DI-001`, `REQ-SEAT-DI-002`, `REQ-SEAT-EN-003`; DTC hex illustrative.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "HEAT_OFF" as OFF
  state "HEAT_RUN" as RUN
  state "CRANK_SHED" as SHED
  state "THERMAL_DERATE" as DERATE
  state "EFUSE_TRIP" as TRIP
  state "DIAG_ACTIVE" as DIAG
  [*] --> OFF
  OFF --> RUN: "E2E OK and duty above zero"
  RUN --> SHED: "ShedCommand cold crank"
  SHED --> RUN: "Supply recovered and resync complete"
  RUN --> DERATE: "Junction above derate threshold"
  DERATE --> RUN: "Temperature recovered"
  RUN --> TRIP: "Hardware comparator or I2t trip"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
  OFF --> DIAG: "Authenticated UDS 0x31 routine"
  DIAG --> OFF: "Routine complete"
```

Traces: `REQ-SEAT-FN-003`, `REQ-SEAT-EN-003`, `REQ-BD-EN-004`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `SeatHeatCmd`, `ShedCommand`, `PowerModeState`, ADC current/temperature, NVM heater/I2t curves, `Dcm` requests, authentication status. |
| **Outputs** | High-side/PWM heater duty, dual-inverted hardware cut-off enable, `HeaterStatus`, UDSonLIN `0x3C` frames, `Dem` events, checksummed NVM. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; UDS gateway in 10 ms diagnostic task; hardware comparator immediately cuts output; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 17]. |
| **Calibration** | Per-channel nominal current, I2t wire curve, derate 105 °C / cut-off 125 °C, seat-surface limit *(illustrative)*, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 5, Ref 14]. |
| **Failure modes / DTC / UDS** | Heater open load `B2217-01` *(illustrative)*; short to ground `B2217-07` *(illustrative)*; thermal cut-back `B2217-08` *(illustrative)*; NVM CRC `B2217-09` *(illustrative)*; LIN timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, heater self-test via `0x31` [Ref 5, Ref 6]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define SEAT_ENABLE_OK        UINT16_C(0xA55Cu)
#define SEAT_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  occupancy_unknown;
} Seat_SafetyEnableType;

static Seat_SafetyEnableType g_seat_enable = {
    SEAT_ENABLE_OK, SEAT_ENABLE_INVERSE, 0u, 0u, 1u
};

uint8_t Seat_IsEnableValid(const Seat_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SEAT_ENABLE_OK) &&
        (p->inverse == SEAT_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any E2E/SecOC, occupancy or thermal fault: clear the dual-inverted
   enable word, force heater/motor off or UNKNOWN, and call Dem_SetEventStatus. */
```

Traces: `REQ-SEAT-SF-002`, `REQ-SEAT-SF-003`, `REQ-SEAT-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Mat ADC out of range / moisture | Range and plausibility check | `OccupancyState = UNKNOWN`, validity false | `B2217-01`, `B2217-02` | `0x19` snapshot, `0x31` mat learn | `REQ-SEAT-FN-001`, [Ref 18] |
| Buckle or seat-position contradiction | Cross-signal plausibility | `UNKNOWN`, restraint controller decides | `B2217-03` | `0x19`, `0x22` occupancy DID | `REQ-SEAT-SF-002` |
| Seat motor obstruction / Hall stall | Current signature vs Hall progress | Motor cut-off, recall aborted | `B2217-04`, `B2217-05` | `0x19`, `0x31` end-stop learn | `REQ-SEAT-FN-002` |
| Heater open load / short to ground | Off-state diagnostic window + eFuse comparator | Heater off, latch DTC | `B2217-06`, `B2217-07` | `0x19`, `0x14`, `0x31` eFuse self-test | `REQ-SEAT-FN-003`, G-09 |
| Thermal overload | Junction temperature and seat-surface model | PWM derate then cut-off | `B2217-08` | `0x22` temperature DID | `REQ-SEAT-EN-003` |
| NVM calibration CRC invalid | Double-buffer CRC compare | Heater off, motion disabled, `UNKNOWN` | `B2217-09` | `0x31` restore calibration | `REQ-SEAT-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, safe state, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-SEAT-SE-001` |

---

## Reality Cross-Check

- **Occupancy sensing is not a restraint decision.** A seat mat measures pressure or electrical-field change; it does not establish a person's identity, age or airbag strategy. An occupant classification system combines sensing, interpretation and defined interfaces, and the restraint controller applies its own deployment strategy using multiple inputs; dynamic automatic suppression systems (DASS) sense occupant location and characteristics to control airbag deployment [Ref 15]. `ECU-BD-SEAT` therefore publishes classified state plus validity, never commands deployment, and ASIL-B remains *(illustrative)* pending OEM restraint HARA (SEooC-FFI caveat).
- **Moisture and systematic faults are real field issues.** Service bulletins document capacitive occupancy-mat faults caused by moisture, showing that plausibility monitoring, `UNKNOWN` fallback and DTC snapshots are necessary rather than theoretical [Ref 18]. ISO 21448:2022 SOTIF scenario analysis applies to occupancy misclassification from luggage, child seats or posture *(assumption)* [Ref 19].
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the receiving SWC must evaluate the return code [Ref 2]; SecOC is at PduR with CSM and a Freshness Manager [Ref 3]; AUTOSAR FO R24-11 Safety Overview describes how ASIL attributes are inherited via allocation of safety requirements to safety goals [Ref 4]. Dcm handles OSI layers 5–7 [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Logical function vs persistent seat modules (G-02, G-10, G-11).** Per-seat control modules with local motor drivers and heater power stages persist in production; ZCU failover cannot host-swap those power stages without duplicated high-side drivers [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11. Where a seat DCU is LIN commander to leaf responders, the ZCU routes DoIP/UDS to the DCU as diagnostic gateway [G-10].
- **Normative vs illustrative numbers.** The only normative envelope here is ISO 16750-2:2023 supply code A (6–16 V) / code E (10–32 V for 24 V) [Ref 13] and LV 124 E-19 / E-22 test conditions [Ref 14]; <100 µA per 12 V ECU is a *[sourced OEM target]*, not a homologation limit [D4 web-evidence G-01]. All ASIL labels, 100 ms occupancy latency, 20 ms cut-off, 5/10 ms tasks, 105/125 °C derate/cut-off, 50–150 ms stagger and DTC hex codes are *(illustrative)* / *(assumption)*.
- **Electrical and EMC scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 13]; LV 124 Part I is not an EMC standard [Ref 14]. EMC is qualified separately under CISPR 25, ISO 11452 and UN R10. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback of occupancy/heater calibration [Ref 16].
- **Open calibration ledger.** OEM restraint HARA and ASIL sign-off; mat offset/gain, temperature/moisture compensation and classification thresholds; seat-surface thermal limit and eFuse I2t vs wire gauge [G-09]; µA sleep allocation and wake duty [G-01]; LDF/NAD map and hierarchical UDSonLIN gateway [G-10]; production DID/RID/DTC numbers; 24 V supply-code qualification; motor-start stagger and obstruction thresholds.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [classic platform overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_FO_EXP_SafetyOverview R24-11 (ASIL configuration and allocation)](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) and [AUTOSAR_CP_TR_Methodology R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
7. ISO. [ISO 17987-1 road vehicles — LIN](https://www.iso.org/standard/66365.html) (accessed 2026-12-26).
8. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) (accessed 2026-12-26).
9. ISO. [ISO 26262-3:2018 — concept phase](https://www.iso.org/standard/68383.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
10. ISO. [ISO 26262-6:2018 — product development at the software level](https://www.iso.org/standard/68392.html) (accessed 2026-12-26).
11. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
12. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) and [UN R155 cybersecurity](https://unece.org/vehicles-standards/un-regulation-no-155-cybersecurity-and-cybersecurity-management-system) (accessed 2026-12-26).
13. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
15. Transport Canada. [TSD 208 — Occupant Crash Protection, Rev.3 (dynamic automatic suppression system / DASS definition, effective 2026-08-31)](https://tc.canada.ca/sites/default/files/2026-08/tsd-208-rev-3.pdf) (accessed 2026-12-26).
16. AUTOSAR. [AUTOSAR_FO_EXP_SafetyOverview R24-11 (ASIL allocation and inheritance)](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-26).
17. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1)](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
18. NHTSA. [Service bulletin MC-10227568-9999 — front passenger seat occupancy detection capacitive mat malfunction and moisture fault](https://static.nhtsa.gov/odi/tsbs/2022/MC-10227568-9999.pdf) (accessed 2026-12-26).
19. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).
