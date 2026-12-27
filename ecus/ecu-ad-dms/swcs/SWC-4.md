# SWC-4

**Parent ECU:** `ECU-AD-DMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

### 6.4 SWC-4: `DMS-PrivacyGate` — Raw-Frame Confinement, Security and Diagnostics

**Responsibility.** Enforce the G5 privacy boundary, authenticate diagnostic and calibration access, verify SecOC/MACsec freshness on external messages and log security events without exposing cabin imagery.

**Inputs / outputs.**

| Direction | Name | Type / unit | Protection |
|---|---|---|---|
| IN | `RawFrameAccessRequest`, `ServiceRequest` | Internal authorization token, SOME/IP/DoIP request | Role whitelist + HSM challenge |
| IN | `SecurityToken`, `OTA_SlotHash`, `VariantManifest` | `0x29` token, SHA-256, signed manifest | HSM verification + freshness |
| OUT | `AccessGrant`, `DerivedStateOnly` | Token, numeric state without pixels | Enforced by partition memory protection |
| OUT | `SecurityEventLog`, `PrivacyGateStatus` | Audit record, OK/QUARANTINED | MACsec to `ECU-SY-DEM` |

**Scheduling and calibration.** Event-triggered `RE_PrivacyGate` on every frame-buffer access plus 100 ms periodic freshness/key check *(illustrative)*; WCET 2 ms *(illustrative)*. Calibrations: role whitelist, SecOC freshness window *(assumption)*, key-rotation interval *(assumption)*, transient buffer retention TTL *(assumption)*.

**Failure modes and DTC/UDS.** Unauthenticated buffer read `U1A40` *(illustrative)*, replayed or stale service frame `U1A41` *(illustrative)*, invalid signature/model/slot hash `U1A42` *(illustrative)*, privilege escalation attempt `U1A43` *(illustrative)*. Failure quarantines the requesting source, locks the raw buffer and logs a UN R155 security event.

```mermaid
flowchart LR
  REQ["Access or diagnostic request"] --> AUTH["HSM signature and 0x29 role check"]
  FR["SecOC and MACsec freshness"] --> AUTH
  SLOT["OTA slot and variant manifest"] --> AUTH
  AUTH -->|"authorised"| TOK["Issue scoped access token"]
  AUTH -->|"denied or replay"| QUAR["Quarantine source and lock raw buffer"]
  TOK --> REL["Derived numeric state only"]
  QUAR --> LOG["Security event log over MACsec"]
  QUAR --> DTC["Dem U1A40 to U1A43"]
```

```mermaid
flowchart TD
  REQ["Request received"] --> ROLE{"Role in whitelist?"}
  ROLE -->|"no"| DENY["Deny and set U1A40 or U1A43"]
  ROLE -->|"yes"| FRESH{"Signature and freshness valid?"}
  FRESH -->|"no"| DENY
  FRESH -->|"yes"| PIX{"Request asks for raw pixels?"}
  PIX -->|"yes"| LOCK["Refuse egress and keep buffer in G5 partition"]
  PIX -->|"no"| SCOPE{"Token scope covers derived field?"}
  SCOPE -->|"no"| DENY
  SCOPE -->|"yes"| GRANT["Grant and audit log"]
  LOCK --> DENY
```

```mermaid
sequenceDiagram
  participant TST as "Diagnostic tester DoIP"
  participant PRV as "DMS-PrivacyGate"
  participant HSM as "HSM key store"
  participant RAW as "Restricted frame buffer"
  participant DEM as "ECU-SY-DEM"
  TST->>PRV: "0x29 SecurityAccess request seed"
  PRV->>HSM: "Generate challenge and verify role"
  HSM-->>PRV: "Signed token and role level"
  PRV-->>TST: "Seed then authentication granted"
  TST->>PRV: "0x22 read derived DID and attempted raw-frame read"
  PRV->>RAW: "Check partition egress policy"
  PRV-->>TST: "Derived numeric state returned raw frame denied"
  Note over TST,DEM: "Fault injection: replayed seed response"
  TST-->>PRV: "Stale authentication token"
  PRV->>DEM: "Set U1A41 and log security event"
```

```mermaid
stateDiagram-v2
  state "LOCKED default deny" as LOCK
  state "AUTHENTICATE challenge and signature" as AUTH
  state "GRANT scoped derived access" as GRANT
  state "AUDIT security event logging" as AUDIT
  state "QUARANTINE source locked" as QUAR
  [*] --> LOCK
  LOCK --> AUTH : "authorised service or internal token"
  AUTH --> GRANT : "signature freshness and role valid"
  AUTH --> QUAR : "replay or invalid signature"
  GRANT --> LOCK : "token expired or access complete"
  QUAR --> AUDIT : "log UN R155 security event"
  AUDIT --> LOCK : "buffer locked and source isolated"
  QUAR --> LOCK : "authenticated reset and key refresh"
```

---

## 7. Consolidated DTC / UDS and Calibration Ledger

| DTC *(illustrative numbering, aligned to D3 `U1A10`–`U1A3F`)* | SWC owner | Fault condition | Default reaction | UDS service / DID / RID |
|---|---|---|---|---|
| `U1A10` | `DMS-NIRCapture` | Link CRC or E2E counter error | 3-cycle debounce then source quarantine | `0x19`, `0x22` frame counter |
| `U1A11` | `DMS-NIRCapture` | Frame timeout >100 ms *(illustrative)* | Fail-safe UNAVAILABLE | `0x19`, `0x31` link self-test |
| `U1A12` / `U1A13` | `DMS-NIRCapture` | LED open/short or sensor over-temperature | Exposure derate then quarantine | `0x22` LED current and sensor temperature |
| `U1A14` | `DMS-NIRCapture` | Intrinsics or exposure-table checksum invalid | Load golden calibration slot | `0x2E` under `0x29`, `0x31` checksum RID |
| `U1A20`..`U1A24` | `DMS-GazeInfer` | Confidence collapse, non-finite value, stale input, model-hash mismatch, SOTIF glare | State `UNKNOWN`, zero availability contribution | `0x19`, `0x22` confidence and model hash |
| `U1A30`..`U1A34` | `DMS-Availability` | Stale classification, criteria conflict, warning actuator fault, dual-inverted mismatch, watchdog/E2E loss | Force `UNAVAILABLE`, transition demand / MRM request | `0x19`, `0x22` DARS criteria vector |
| `U1A40`..`U1A43` | `DMS-PrivacyGate` | Unauthenticated read, replay, invalid OTA/model signature, privilege escalation | Lock raw buffer, quarantine source, security log | `0x29`, `0x19`, `0x22` security event counter |

Calibration and parametric evidence ledger:

| Parameter | Value | Source / status |
|---|---|---|
| Long distraction glance | 3–4 s single off-road gaze after 4 s on-road gaze | Sourced: Euro NCAP Driver Engagement v1.2 Sec. 1.2.1, accessed 2026-12-26 |
| Short distraction VATS | 10 s cumulative off-road within 30 s | Sourced: Euro NCAP v1.2 Sec. 1.2.2 |
| Drowsiness threshold | KSS >7 at the latest, or equivalent risky-sleepiness metric; functional from 50 km/h, <=10 min learning | Sourced: Euro NCAP v1.2 Sec. 1.3.2 |
| Microsleep / sleep / unresponsive | 1–2 s closure / >=3 s closure / >=6 s closure or no return within 3 s after warning | Sourced: Euro NCAP v1.2 Sec. 1.3.3–1.3.5 |
| Emergency Function timing | Distinct warning <1 s, EF <=5 s after warning, 12–13 s from eyes-off-road | Sourced: Euro NCAP v1.2 Sec. 1.4.3.3 |
| Forward Support Sensitivity | >=200 ms FCW/AEB trigger-time difference; activation <=1 s | Sourced: Euro NCAP v1.2 Sec. 1.4.3.1 |
| Occlusion notification | <=10 s visual/auditory notice; repeat visual permanently or every 10 min | Sourced: Euro NCAP v1.2 Sec. 1.1.1.2 |
| Driver Engagement points | 25 Driver Monitoring of 30 Driver Engagement | Sourced: Euro NCAP v1.2 Scoring |
| DARS availability | Presence plus >=2 independent criteria over last 30 s; 10 s ALKS transition demand | Sourced: UNECE UN R157 press release and ALKS summary, accessed 2026-12-26 |
| Driver population / noise variables | Age 16–80, stature AF05–AM95, Fitzpatrick 1–6, eyelid aperture 6.0–12.0 mm, 1–100,000 lux | Sourced: Euro NCAP v1.2 Sec. 1.1.1 |
| DMS power, FTTI, cycles, DTC codes | 2–4 W, 150 ms FTTI, 20/50 ms cycles, `U1A10`–`U1A43` | *(illustrative)* / *(assumption)* as marked in body |

---

## 8. Working Concept

**Nominal L2 journey.** At journey start DMS defaults ON; `DMS-NIRCapture` acquires NIR frames behind the G5 privacy partition and emits face/eye landmarks with gPTP timestamps; `DMS-GazeInfer` fuses gaze, head pose and PERCLOS with speed/steering entropy; `DMS-Availability` issues graduated visual plus haptic/audible warnings under ISO 15005 dialogue principles and requests Forward/Lane Support Sensitivity changes rather than direct actuation. Raw pixels never leave the restricted partition; `DMS-PrivacyGate` returns derived numeric state only.

**L3 ALKS handover.** With `ALKSActive` and valid ODD, `DMS-Availability` builds a 30 s two-criteria availability vector combining DMS observations with driver-exclusive control inputs and seat-belt presence. On unavailability it emits a transition demand to `ECU-AD-ADS` and an independent fail-safe unavailable signal to `SAFETY-ISLAND`; non-driving displays are suspended and DSSAD records the event. If the driver does not resume inside the OEM-calibrated window *(assumption)*, `ECU-AD-ADS` escalates to MRM with `SAFETY-ISLAND` supervision.

**Degradation and safe state.** Glare, eyewear, mask or model-confidence loss moves the ECU to DEGRADED_OCCLUSION with a <=10 s driver notice; persistent frame loss, E2E failure, dual-inverted mismatch or watchdog expiry forces `UNAVAILABLE` within the 150 ms *(assumption)* FTTI, sets the source DTC and holds the transition demand. The DMS never asserts `AVAILABLE` on an unknown or faulty input.

---

## Reality Cross-Check

- **Regulatory and rating pressure is real and dated.** Euro NCAP Driver Engagement Protocol v1.2 (implementation 1 January 2026, version July 2026) makes Driver Monitoring worth 25 of 30 Driver Engagement points, covering transient distraction/phone use and non-transient impairment, microsleep, sleep and unresponsive states; fitment is required for a five-star rating under the expanded 2026 Driver Engagement Protocol. UN R157 ALKS mandates a Driver Availability Recognition System checking presence plus availability with at least two criteria over 30 s, a 10 s transition period and DSSAD event recording. These are cited in Sec. 3 and Sec. 7 rather than invented.
- **Catalogue vs production reality.** The master catalogue allocates `ECU-AD-DMS` as one ASIL-B *(illustrative)* HPC partition on `HPC-COCKPIT`. In production, the NIR front-end is commonly a supplier-certified sensor/SEooC module with its own face/landmark outputs, while warning escalation and ALKS availability arbitration sit in the OEM domain controller; this is why G5 is the primary placement gate and why this dossier splits front-end capture from availability arbitration. No single production vehicle implements the full 22-ID D3 superset as 22 metal ECUs (D3 domain Reality Cross-Check).
- **ASIL boundary tension.** A pure ASIL-B *(illustrative)* DMS cannot by itself justify suppressing an L3 transition demand. The dossier therefore treats every internal DMS fault as fail-safe `UNAVAILABLE` and routes availability/transition-demand status across an E2E-protected, FFI-isolated interface to `ECU-AD-ADS` and `SAFETY-ISLAND` (ASIL-D *(illustrative)*), consistent with `REQ-AD-SAF-004`, `REQ-AD-SAF-007`. The ASIL decomposition and FTTI numbers remain *(assumption)* pending OEM HARA.
- **Safety vs intended functionality.** ISO 21448:2022 SOTIF covers correct-but-insufficient perception under glare, skin-tone, eyewear and posture variation; ISO 26262 covers random/systematic E/E faults. Euro NCAP noise-variable ranges (1–100,000 lux, Fitzpatrick 1–6, AF05–AM95, 6.0–12.0 mm eyelid aperture) are used as the SOTIF validation envelope, while DTC/Dual-inverted/E2E mechanisms cover functional-safety faults.
- **HMI and privacy constraints.** ISO 15005:2017 governs driver-in-motion dialogue management; Euro NCAP forbids momentary single-push deactivation and user-adjustable sensitivity. Privacy law and cabin HMI sharing require raw-frame confinement behind the G5 partition; this dossier specifies derived-feature-only egress, which is an architectural assumption *(assumption)* rather than a quoted statutory clause.
- **Open calibration ledger.** OEM-specific transition-demand window, PERCLOS/KSS mapping curve, gaze-zone polygons, SecOC freshness window, key rotation interval, W/B hardware budgets, DTC hex allocations and test coverage targets are marked *(assumption)* / *(illustrative)* and must be closed with vehicle-level HARA, TARA, optical eye-safety certification and Euro NCAP SD-201 dossier evidence.

---

## References

**Primary standards and public regulations (all accessed 2026-12-26):**

- UNECE press release — UN Regulation No. 157 ALKS milestone, Driver Availability Recognition System, presence and >=2 availability criteria over 30 s, DSSAD: https://unece.org/transport/press/un-regulation-automated-lane-keeping-systems-milestone-safe-introduction-automated — accessed 2026-12-26.
- UNECE — UN Regulation No. 157 Amendment 4 official text (ALKS safety requirements, transition demand, HMI, DSSAD data elements): https://unece.org/sites/default/files/2024-07/R157am4e_1.pdf — accessed 2026-12-26.
- UNECE press release — UN R157 ALKS extended to trucks, buses and coaches, driver availability recognition for heavy vehicles: https://unece.org/sustainable-development/press/un-regulation-automated-lane-keeping-systems-alks-extended-trucks — accessed 2026-12-26.
- Euro NCAP — Safe Driving Driver Engagement Protocol v1.2, July 2026 (scoring, general requirements, noise variables, transient/non-transient states, warning and intervention timing): https://cdn.euroncap.com/cars/assets/Euro_NCAP_Protocol_Safe_Driving_Driver_Engagement_v1_2_ebce03a443.pdf — accessed 2026-12-26.
- Euro NCAP — Safe Driving protocols and technical bulletins index: https://www.euroncap.com/safe-driving/ — accessed 2026-12-26.
- Euro NCAP — Technical Bulletin SD 202 Driver Monitoring Test Procedure v1.2: https://cdn.euroncap.com/cars/assets/SD_202_Driver_Monitoring_Test_Procedure_v1_2_d3420cb629.pdf — accessed 2026-12-26.
- ISO 15005:2017 — Road vehicles, ergonomic aspects of transportation and control systems, dialogue management principles and compliance procedures: https://www.iso.org/standard/69238.html — accessed 2026-12-26.
- ISO/TC 22/SC 32 catalogue — ISO 26262:2018 functional safety and ISO 21448 SOTIF: https://www.iso.org/committee/5383636/x/catalogue/p/1/u/1/w/0/d/0 — accessed 2026-12-26.
- SOTIF / ISO 21448 scope and relationship to ISO 26262: https://www.dspace.com/en/pub/home/applicationfields/portfolio/iso_21448_sotif.cfm — accessed 2026-12-26.
- ISO 26262 vs ISO 21448 SOTIF vs ISO/SAE 21434 boundary analysis: https://iotdigitaltwinplm.com/iso-26262-vs-sotif-iso-21448-vs-iso-sae-21434-functional-safety-intended-functionality-and-cybersecurity-compa — accessed 2026-12-26.

**Repository baseline (published, relative links):**

- [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)
- [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)
- [01d handbook](../README.md)
- [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)
- [D3 domain V-Model derivation](../domains/03-adas-autonomous-driving.md)
