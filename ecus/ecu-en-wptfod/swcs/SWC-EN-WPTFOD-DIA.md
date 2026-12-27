# SWC-EN-WPTFOD-DIA

**Parent ECU:** `ECU-EN-WPTFOD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wptfod.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wptfod.md).

### 5.5 SWC-4: `SWC-EN-WPTFOD-DIA` — Dem/Dcm, `0x27` vs `0x29`, Config and OTA Staging

**Partitioning:** AUTOSAR CP non-safety / ASIL-B *(illustrative)* diagnostic partition with freedom-from-interference boundary (no write access to inhibit latch or live sensor thresholds without `0x29` Authentication and pad-inactive precondition). Implements `REQ-WPTFOD-SEC-001..003`, `REQ-WPTFOD-DIA-001..003`, `REQ-WPTFOD-CFG-001..003`.

**Diagram 19 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Endpoints"]
        TESTER["Workshop Tester DoIP And CAN FD"]
        DCMGW["ECU-SY-DCM And ECU-SY-OTA"]
        HSM["ECU-SY-HSM"]
    end
    subgraph SWC["SWC-EN-WPTFOD-DIA"]
        AUTH["UDS 0x29 Auth And 0x27 Legacy"]
        DEM["Dem Event And Freeze Frame"]
        DID["DID 0x22 And RID 0x31"]
        CFG["Authenticated Config CRC And RXSWIN"]
        OTA["A B Slot Staging And Rollback"]
    end
    TESTER --> DCMGW
    DCMGW --> AUTH
    AUTH --> HSM
    AUTH --> DID
    AUTH --> CFG
    AUTH --> OTA
    DID --> DEM
    CFG --> INH["SWC-EN-WPTFOD-INH"]
    OTA --> INH
    DEM --> RTE["Dem NvM Storage"]
```

**Diagram 20 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS request over DoIP or CAN FD"] --> B{"Pad inactive and HV contactors open?"}
    B -->|"no"| Z["FAIL_SAFE NRC 0x22 and no calibration or clear write"]
    B -->|"yes"| C{"0x29 Authentication certificate valid or legacy 0x27 unlocked?"}
    C -->|"no"| Z
    C -->|"yes"| D{"Config CRC and monotonic version valid?"}
    D -->|"no"| Y["Inhibit transfer and flag U4011 variant coding fault"]
    D -->|"yes"| E["Execute DID read RID self test or signed A B staging"]
```

**Diagram 21 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant TST as "Workshop Tester"
    participant DCM as "ECU-SY-DCM"
    participant DIA as "SWC-EN-WPTFOD-DIA"
    participant HSM as "ECU-SY-HSM"
    participant INH as "SWC-EN-WPTFOD-INH"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM->>DIA: "Routed authenticated diagnostic session"
    DIA->>HSM: "Certificate and signature verification"
    HSM-->>DIA: "Authentication ok"
    TST->>DIA: "0x19 DTC and freeze frame or 0x31 MOD LOD self test"
    DIA-->>TST: "Response with decay evidence and channel health"
    TST->>DIA: "0x2E authenticated calibration or 0x14 clear"
    alt "CRC or signature invalid"
        DIA->>INH: "Inhibit transfer and latch U4011"
        DIA-->>TST: "NRC 0x22 or 0x31"
    else "Valid and version monotonic"
        DIA->>INH: "Publish new config CRC and version"
        DIA-->>TST: "Positive response and RXSWIN update"
    end
```

**Diagram 22 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "LOCKED Default" as LCK
    state "AUTHENTICATING 0x29 Or Legacy 0x27" as AUTH
    state "DIAGNOSTIC_SESSION Unlocked" as DIAG
    state "STAGING Signed A B Update" as STG
    state "CONFIG_INVALID Inhibit" as ERR
    [*] --> LCK
    LCK --> AUTH : "Pad inactive and UDS elevation requested"
    AUTH --> DIAG : "Certificate or seed key verified"
    AUTH --> LCK : "Authentication failed"
    DIAG --> STG : "Signed calibration or software manifest"
    STG --> LCK : "Verified and slot activated"
    STG --> ERR : "Signature CRC or version failure"
    ERR --> LCK : "Rollback to last verified slot"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `UDS request`, `RXSWIN`, `signed manifest` | bytes / string / DER | TLS/DoIP transport + HSM signature | `ECU-SY-DCM`, `ECU-SY-OTA` |
| Input | `dem_event`, `freeze_frame`, `inhibit_fault_event` | uint16 + struct | Dem debounce | `MOD`, `LOD`, `INH` |
| Output | `config_crc_ok`, `auth_trip_clear`, `calibration_id`, `security_event` | bool / uint32 / enum | CRC + monotonic version + `0x29` | `INH`, Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `DemEventHandler` | Event driven, P3 | <= 200 us *(illustrative)* | Non-blocking, bounded NvM queue |
| `DcmAuthHandler` | Event driven, P3 | *(assumption, HSM latency)* | Never preempts P1 safety runnables |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_SECURITY_SERVICE` | `0x29` Authentication for calibration/trip clear; `0x27` legacy SecurityAccess only | ISO 14229-1:2026 baseline |
| `C_DIAG_PAD_INACTIVE` | Pad inactive and HV contactors open required for `0x31`/`0x2E` | `REQ-WPTFOD-DIA-002`, NRC `0x22` otherwise |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Config CRC or version invalid | CRC32 + monotonic counter | Inhibit transfer, do not apply calibration | `U4011` Variant coding invalid *(illustrative)*; `0x2E`, `0x22` |
| OTA boot or signature failure | HSM signature + boot counter | Rollback previous verified slot, inhibit transfer | `U2101` Boot verification failed *(illustrative)* |
| Unauthorised trip-clear attempt | Auth state + pad-active check | Reject with NRC `0x22` or `0x33`, log security event | `U4012` Security access denied *(illustrative)*; `0x19` |

### 5.6 Consolidated SWC interface and freedom-from-interference summary

| SWC | AUTOSAR partition | ASIL *(illustrative)* | Dominant safety duty | Non-interference rule |
|---|---|---|---|---|
| `SWC-EN-WPTFOD-MOD` | CP safety core A + CDD | ASIL-D | MOD coil classification and channel health | Cannot assert `transfer_gate`; output is a predicate only |
| `SWC-EN-WPTFOD-LOD` | CP safety core B | ASIL-D | LOD fusion, motion re-check, field decay | Cannot clear an inhibit latch directly |
| `SWC-EN-WPTFOD-INH` | CP safety core A/B + comparator CDD | ASIL-D | Sole `transfer_gate` authority and hardwired shutdown | Hardware comparator overrides any software state |
| `SWC-EN-WPTFOD-DIA` | CP QM/ASIL-B diagnostic partition | ASIL-B / QM | Dem/Dcm, `0x27`/`0x29`, config CRC, OTA | No live write to inhibit latch or safety thresholds without pad-inactive precondition |

### 5.7 SWE.4 MISRA C:2025 / CERT C-oriented fail-closed guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed dual-channel WPTFOD inhibit gate */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    bool     mod_clear;
    bool     lod_clear;
    bool     field_decayed;
    bool     comparator_feedback_ok;
    bool     e2e_valid;
    bool     config_crc_ok;
    bool     hvil_isolation_ok;
    bool     auth_trip_clear;
    uint32_t pending_trip_count;
} WptFodInhibitInputsType;

/* Returns true only when every independent safety predicate is satisfied.
   Any NULL pointer or false predicate returns false (fail-closed). */
bool WptFod_ReleaseTransferGate(const WptFodInhibitInputsType *in)
{
    bool release = false;

    if (in != NULL) {
        if (in->pending_trip_count == 0U) {
            release = in->mod_clear && in->lod_clear &&
                      in->field_decayed && in->comparator_feedback_ok &&
                      in->e2e_valid && in->config_crc_ok &&
                      in->hvil_isolation_ok && in->auth_trip_clear;
        }
    }
    return release;
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from [ISO 14229-1:2026](https://www.iso.org/standard/72474.html) (accessed 2026-12-26). Services `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` follow the D6 diagnostic baseline. **`0x27` SecurityAccess is legacy seed/key elevation; `0x29` Authentication is the certificate-based service used for calibration writes and trip clear.** Diagnostic access runs over CAN FD (ISO 14229-3) and DoIP (ISO 13400) via `ECU-SY-DCM`, never over the hard-wired inhibit path.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `MOD` | Metal object above MOD/FOD threshold | Inverter inhibit + field decay | `0x19`, DID `0xF2E1` |
| `U1012` | `MOD` | MOD coil open/short or excitation loss | `mod_clear = false`, fail silent | `0x31` MOD coil self-test |
| `U1013` | `MOD` | Baseline drift or contamination out of range | Conservative inhibit | `0x22` MOD channel health |
| `U2011` | `LOD` | Living object present or entering air gap | Hardwired shutdown + field decay | `0x19` with decay evidence |
| `U2012` | `LOD` | Field decay not confirmed | Restart blocked, inhibit latched | `0x31` field decay self-test |
| `U2013` | `LOD` | LOD sensor fault or blind spot | Conservative inhibit | `0x22` DID `0xF2E2` |
| `U3011` | `INH` | Inhibit latch vs comparator feedback disagreement | Fail-safe latch-off | `0x19`, DID `0xF2E3` |
| `U3012` | `INH` | E2E / SecOC loss on safety PDUs | Default to inhibit | `0x19` security/integrity event |
| `U3013` | `INH` | FTTI watchdog or lockstep error | Comparator inhibit + shutdown | `0x31` latch self-test |
| `U4011` | `DIA` | Variant coding / calibration CRC or version invalid | Inverter inhibited | `0x2E`, `0x22` |
| `U2101` | `DIA` | OTA boot or signature verification failure | Rollback to previous verified slot | `0x19` (`REQ-WPTFOD-SEC-003`) |
| `U4012` | `DIA` | Unauthorised trip-clear or calibration attempt | Reject NRC `0x22`/`0x33`, log event | `0x29` Authentication / `0x27` legacy |

---

## 7. Failure Modes, Minimum-Risk Behaviour, SOTIF and OTA Notes

| Failure class | Detection mechanism | Minimum-risk behaviour | Governing requirement |
|---|---|---|---|
| MOD/FOD metal or foreign object | Dedicated coil array, thermal/inductive channels, 13-object calibrated classifier | Dual hard-wired inverter inhibit + field decay + DTC | `REQ-WPTFOD-FUN-001`, `REQ-WPTFOD-FUN-003` |
| LOD living object, including motion into field | Multi-modal LOD fusion + moving-object re-check | Immediate shutdown from detection + two-phase decay validation | `REQ-WPTFOD-PER-001`, `REQ-WPTFOD-PER-003` |
| Sensor open/short, contamination, drift | Excitation monitor, range/plausibility, baseline CRC | Fail silent / conservative inhibit, never bias to release | `REQ-WPTFOD-SAF-003`, `REQ-WPTFOD-ENV-003` |
| MCU, lockstep, watchdog or E2E failure | Lockstep compare, WdgM, E2E CRC + counter, SecOC MAC | Independent analogue comparator gate-off + `ECU-SY-SAFE` | `REQ-WPTFOD-SAF-003`, `REQ-WPTFOD-PER-004` |
| Diagnostic or OTA tampering | HSM signature, `0x29` Authentication, monotonic version, RXSWIN | Reject write, inhibit transfer, rollback to verified slot | `REQ-WPTFOD-SEC-001..003` |

**Limp-home / minimum-risk:** there is no safe degraded WPT transfer with an unconfirmed FOD/LOD channel. Limp-home is **inhibit-only** (no resonant gate drive, HV contactor open via `ECU-SY-SAFE`), with the vehicle remaining fully driveable on its HV traction battery; conduction charging via `ECU-EN-OBC` / `ECU-EN-CCM` is unaffected *(assumption)*.

**SOTIF (ISO 21448:2022):** the [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) review explicitly flags small-object detection accuracy as an unresolved challenge (accessed 2026-12-26). Trigger conditions below MOD/LOD resolution, sensor blind spots, severe contamination and non-standard objects are handled in `REQ-WPTFOD-SAF-004` by pre-energisation sweep, conservative margins, field-decay confirmation and OEM SOTIF acceptance testing; these are not covered by ISO 26262 E/E-failure safety goals alone.

**OTA / RXSWIN (UN R156 01 series, in force 2026-06-04):** any change to `C_WPTFOD_FTTI_MS`, MOD 13-object reference scores, LOD thresholds or field-decay threshold changes the safety case and requires re-certification evidence; rollback on signature or boot failure is mandatory (`REQ-WPTFOD-SEC-003`).

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `< 50 ms FOD trip` (01c D6 baseline) and `FTTI < 20 ms` (01d D6 baseline) | [D6 web evidence §5 `G-D6-02`](../web-evidence/06-energy-charging-thermal.md) and [D6 domain §11](../domains/06-energy-charging-thermal.md) mark these as *(illustrative)*; [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) and [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26) describe shutdown from detection plus subsequent magnetic-field decay verification, with no universal fixed millisecond limit. | **Rejected as normative.** `C_WPTFOD_FTTI_MS` must be derived per installation from sensor latency, inhibit/shutdown latency and certified field-decay time against ISO 5474-4:2025 / SAE J2954_202408. |
| SAE J2954 MOD/LOD test basis | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26): SAE J2954 requires MOD and LOD throughout charging; **13 sample metal objects** with **ignition tests and temperature-increase tests**; LOD product validation in **two phases** (shutdown from detection + subsequent magnetic-field decay time; detection of living objects moving into the space). | `SWC-EN-WPTFOD-MOD` and `SWC-EN-WPTFOD-LOD` decompose these into separate sensor/classifier/decay chains with moving-object re-check; exact sample geometries and acceptance temperatures remain OEM/standards-test calibration. |
| ISO 5474-4:2025 vs ISO 19363:2020 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) and [official preview PDF](https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf) supersede withdrawn ISO 19363:2020 for on-board MF-WPT functional and safety requirements; compatibility class A **79–90 kHz**, **100–250 mm** ground clearance, ±**75 / ±100 mm** XY, up to **11.1 kW** (accessed 2026-12-26). | On-board FOD/LOD safety requirements cite ISO 5474-4:2025; `G-D6-02` remains closed only after field-decay and EMF-exposure safety-case sign-off. |
| Off-board vs on-board scope | [IEC 61980-3:2022](https://webstore.iec.ch/en/publication/66059) (accessed 2026-12-26) applies to **off-board** stationary MF-WPT supply equipment up to **1 000 V AC / 1 500 V DC**; [SAE J2954_202408](https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology) sets interoperability including WPT1–3 power classes and Z-classes (accessed 2026-12-26). | GA-side FOD/LOD and power-stage certification stay with the charging-equipment supplier; `ECU-EN-WPTFOD` owns only the vehicle-side safety chain and hard-wired interface to `ECU-EN-WPT` / `ECU-SY-SAFE`. |
| Sensor modality and small-object limits | [MDPI Electronics 9(5):805](https://www.mdpi.com/2079-9292/9/5/805) (accessed 2026-12-26): passive electromagnetic MOD methods work only during charging, active methods suit both MOD and LOD, and small-object detection accuracy needs improvement. | Pre-energisation sweep, active MOD coil array, multi-modal LOD and SOTIF small-object boundary tests are required; the specific sensor supplier and geometry are open *(assumption)*. |
| UDS security edition and role split | [ISO 14229-1:2026](https://www.iso.org/standard/72474.html) distinguishes `0x27` SecurityAccess (legacy seed/key) from `0x29` Authentication (certificate-based); ISO 15118-20 WPT EVCC TLS 1.3 mutual X.509 is a session-layer concern on `ECU-EN-ISO15118`. | `0x29` is used for calibration writes and trip clear; `0x27` is legacy-only; ISO 15118-20 session state never gates an FOD/LOD trip. |
| ASIL and diagnostic allocations | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) assigns ASIL to safety goals, not to ECUs as products (accessed 2026-12-26); no public standard allocates OEM DTC/DID/RID hex codes. | All ASIL, cadence, WCET, quiescent power and hex DTC/DID/RID values are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, DFA and diagnostic specification. |

**Open calibration ledger:** (1) go/no-go per variant and WPT/Z-class selection; (2) MOD coil array and LOD sensor modality/geometry versus the 13-object reference set; (3) `C_WPTFOD_FTTI_MS` derived from ISO 5474-4:2025 field-decay and EMF-exposure safety case plus two-phase LOD validation; (4) residual-field decay threshold and moving-object re-check criterion; (5) SOTIF trigger-condition matrix for small objects, contamination and blind spots; (6) comparator inhibit electrical interface and DFA freedom-from-interference evidence with `ECU-EN-WPT` and `ECU-SY-SAFE`; (7) concrete DTC/DID/RID allocation and diagnostic timing (`P2Server`, `P2*`) to OEM diagnostic specification.

---

## References

- ISO 5474-4:2025 — Electrically propelled road vehicles — Functional and safety requirements for power transfer between vehicle and external electric circuit — Part 4: Magnetic field wireless power transfer: https://www.iso.org/standard/81300.html ; official preview PDF https://cdn.standards.iteh.ai/samples/81300/e6017daa4a454f24bddca5695f927a2e/ISO-5474-4-2025.pdf (accessed 2026-12-26)
- SAE J2954_202408 — Wireless Power Transfer for Light-Duty Plug-in/Electric Vehicles and Alignment Methodology: https://saemobilus.sae.org/standards/j2954_202408-wireless-power-transfer-light-duty-plug-electric-vehicles-alignment-methodology ; overview https://www.sae.org/standards/content/j2954_202408 (accessed 2026-12-26)
- IEC 61980-3:2022 — Electric vehicle wireless power transfer (WPT) systems — Part 3: Specific requirements for magnetic field wireless power transfer systems: https://webstore.iec.ch/en/publication/66059 ; IEC PAS 61980-5:2024 (dynamic WPT) https://webstore.iec.ch/en/publication/64273 (accessed 2026-12-26)
- MDPI Electronics 2020, 9(5), 805 — Review of Foreign-Object Detection Methods for Electric Vehicle Wireless Charging (MOD/LOD, 13 metal-object samples, two-phase LOD shutdown and field-decay validation): https://www.mdpi.com/2079-9292/9/5/805 (accessed 2026-12-26)
- ISO 19363:2020 (withdrawn, superseded by ISO 5474-4:2025): https://www.iso.org/standard/73547.html (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and safety goals), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 21448:2022 — SOTIF: https://www.iso.org/standard/69893.html (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrical safety (100 ohm/V DC, 500 ohm/V AC): https://www.iso.org/standard/81746.html ; UN Regulation No. 100 Rev.3: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 14229-1:2026 (UDS application layer, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/72474.html ; ISO 13400 (DoIP): https://www.iso.org/standard/77899.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles cybersecurity engineering: https://www.iso.org/standard/70918.html ; UN R155: https://unece.org/sites/default/files/2025-02/R155r3e.pdf ; UN R156 01 series: https://unece.org/sites/default/files/2025-03/R156r1e.pdf (accessed 2026-12-26)
- ISO 15118-20:2022 — Vehicle to grid communication interface Part 20 (EVCC TLS client, TLS 1.3 mutual X.509): https://www.iso.org/standard/77845.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 (electrical loads); ISO 16750-4 (climatic loads): https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
