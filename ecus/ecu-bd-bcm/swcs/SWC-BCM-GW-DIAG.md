# SWC-BCM-GW-DIAG

**Parent ECU:** `ECU-BD-BCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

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
