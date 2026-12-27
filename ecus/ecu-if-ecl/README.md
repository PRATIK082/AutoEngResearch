# ECU-IF-ECL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ecl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md).

# ECU-IF-ECL — eCall / Emergency Services Module Deep V-Model Dossier (AECC / AECD)

**Status:** Active derivation (2026-12-26)  
**Branch:** `research/complete-ecu-vcycle-and-architecture`  
**Canonical ID:** `ECU-IF-ECL` — eCall / Emergency Services Module — [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (`DERIVED`, `ZCU-FL`, `Modem + GNSS`, `TLS, UDS, SOME/IP`, `ASIL-B`, `ZCU`)  
**Level coverage:** `DOM`, `SYS.1`, `HAZ`, `SYS.2`, `HWE`, `SWE.1`, `SWE.2`, `SWE.3`, `SWE.4` with paired `ATP` / `STP` / `ITP` / `UTP`  
**Baseline:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D5 domain specification](../domains/05-infotainment-connectivity-hmi.md) · [D5 web evidence](../web-evidence/05-infotainment-connectivity-hmi.md) · [G1-G5 gate definitions](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)  
**Toolchain contract (plain-code references; local-only paths deliberately not linked):** GitHub Spec Kit + `spec-kit-v-model` v0.7.2; ID schema `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`; `**Status**: Approved` gates and `Implements`-directive guard.  
**Input provenance:** `DERIVED` (canonical catalogue) + D5 `USER-31..39` context + web-verified primary standards `accessed 2026-12-26` (see `## References`).

---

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

## 2. Use-case catalogue (`UC-ECL-*`)

| Use case ID | Actor / trigger | Primary canonical ID | Supporting IDs | Observable outcome | Trace to requirements |
|---|---|---|---|---|---|
| `UC-ECL-001` | KL30 wake and self-test; standby armed | `ECU-IF-ECL` | `ECU-EN-PWR`, `ECU-SY-DEM` | Verified boot, backup-supply charge and antenna/modem loopback check; `ecall_state = ARMED` | `FR-ECL-001`, `SAF-ECL-002`, `DIAG-ECL-001` |
| `UC-ECL-002` | Automatic SRS crash signal | `ECU-IF-ECL` | `ECU-CH-SRS`, `ECU-IF-TEL`, `ECU-IF-IC` | Autonomous eCall origin within trigger budget, ten-field MSD [R1] and bidirectional voice on independent supply | `FR-ECL-002`, `PERF-ECL-001`, `SAF-ECL-001` |
| `UC-ECL-003` | Manual SOS button press while vehicle is stationary or moving | `ECU-IF-ECL` | `ECU-IF-IC` | Same MSD and voice path with `automatic_activation = false`; held/aborted by occupant per [R1] | `FR-ECL-002`, `SAF-ECL-003`, `IF-ECL-002` |
| `UC-ECL-004` | GNSS unavailable or post-impact antenna damage | `ECU-IF-ECL` | `ECU-IF-TEL`, `ECU-IF-IC` | Last-known position with `position_can_be_trusted = false`; MSD still transmitted if any bearer is available, else visual fault indication | `FR-ECL-003`, `PERF-ECL-002`, `SAF-ECL-004` |
| `UC-ECL-005` | 5 + 60 + 5 min duty cycle after impact | `ECU-IF-ECL` | `ECU-EN-PWR` | First voice >= 5 min, registered idle / call-back >= 60 min, second voice >= 5 min on backup supply [R1] | `FR-ECL-004`, `ENV-ECL-002`, `SAF-ECL-001` |
| `UC-ECL-006` | Workshop eCall self-test, DFC readout or RXSWIN read via OBD | `ECU-IF-ECL` | `ECU-NW-DIAG`, `ECU-SY-DEM` | UDS `0x29` Authentication (distinct from `0x27` SecurityAccess), `0x31` self-test, `0x19` DFC snapshot and RXSWIN DID read [R7][R9] | `DIAG-ECL-001`, `DIAG-ECL-003`, `VAR-ECL-002` |

---

## 3. Mandatory requirement catalogue (all 8 types, 30 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R11]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-ECL-001` | On KL30 wake, `ECU-IF-ECL` shall run measured boot, verify backup-supply charge, antenna and in-band modem loopback, and publish `ecall_state = ARMED` only when all checks pass | `UC-ECL-001`; [R1] | STP cold-start self-test and fault-injection bench | `ECU-IF-ECL` |
| `FR-ECL-002` | On automatic SRS trigger or manual SOS press, the AECC shall transmit the ten-element UN R144 Rev.1 Annex 12 Table 11 MSD (<= 140 bytes) and establish bidirectional PSAP audio autonomously | `UC-ECL-002`, `UC-ECL-003`; [R1][R2] | STP PSAP simulator MSD decode and audio loop test | `ECU-IF-ECL`, `ECU-CH-SRS` |
| `FR-ECL-003` | When GNSS position is unavailable, the unit shall transmit last-known position with `position_can_be_trusted = false` and still attempt call establishment | `UC-ECL-004`; UN R144 Annex 12 [R1] | STP GNSS jamming and antenna-cut test | `ECU-IF-ECL` |
| `FR-ECL-004` | The unit shall sustain >= 5 min voice + 60 min registered idle/call-back + >= 5 min voice on backup power and recover to LV supply when stable | `UC-ECL-005`; UN R144 paras 7.6.1 / 26.7 / 35.9.1 [R1] | STP timed duty-cycle test, calculation or simulation [R1] | `ECU-IF-ECL`, `ECU-EN-PWR` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-ECL-001` | Hardwired SRS-to-eCall trigger recognition shall complete within 50 ms *(illustrative)* and first MSD transmission within 10 s *(assumption)* of trigger under network availability | `UC-ECL-002`; *(illustrative / assumption)*; [R2] modem handshake context | STP trigger-to-PSAP timestamp measurement | `ECU-IF-ECL`, `ECU-CH-SRS` |
| `PERF-ECL-002` | GNSS position-fallback and `position_can_be_trusted = false` assertion shall complete within 1 s *(illustrative)* of GNSS loss | `UC-ECL-004`; *(illustrative)* | STP GNSS outage injection | `ECU-IF-ECL` |
| `PERF-ECL-003` | Visual eCall fault indication shall be asserted within 2 s *(illustrative)* of a confirmed availability fault and remain latched until service recovery | `UC-ECL-004`; UN R144 fault indication [R1] | STP fault-lamp latency bench with `ECU-IF-IC` | `ECU-IF-ECL`, `ECU-IF-IC` |

### 3.3 Safety requirements (ISO 26262 / regulatory availability / SOTIF)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-ECL-001` | Safety Goal `SG-D5-ECL-001` *(illustrative ASIL-B)* and UN R144 AECS availability: neither a cockpit compute hang nor LV bus collapse shall prevent MSD and voice transmission while backup power lasts | `HAZ-ECL-001`; UN R144 [R1]; ISO 26262 *(illustrative)* | STP crash sled + HPC power-cut + LV loss combined injection | `ECU-IF-ECL`, `HPC-CENTRAL` |
| `SAF-ECL-002` | `srs_crash`, `sos_trig`, `ecall_state` and `power_mode` shall carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall never start or abort an eCall | D5 `SAF-IF-005`; *(illustrative)* | STP E2E corruption / counter-freeze injection | `ECU-IF-ECL`, `ECU-CH-SRS` |
| `SAF-ECL-003` | Dual-inverted storage shall gate emergency activation so a single stuck-at-bit neither triggers a false call nor suppresses a real crash call *(illustrative safety mechanism)* | ISO 26262:2018 Part 6 *(illustrative mechanism)* | UTP bit-flip campaign on trigger latch | `ECU-IF-ECL` |
| `SAF-ECL-004` | SOTIF consideration ISO 21448:2022: unintended eCall activation from SOS switch bounce and failure to originate from undetected antenna damage shall be mitigated by debounce, self-test and fault indication *(assumption)* | [R11] ISO 21448:2022; D5 `UC-IF-007` | STP bounce / degraded-antenna matrix | `ECU-IF-ECL`, `ECU-IF-IC` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-ECL-001` | eCall voice and MSD paths shall be isolated from QM cockpit guests and back-end TCP tunnels by VLAN/MACsec and firewall allowlist; no raw modem socket is exposed | UN R155 [R6]; D5 `SEC-IF-002`; *(assumption)* | STP rogue SOME/IP-SD and VLAN escape attempt | `ECU-IF-ECL`, `ECU-SY-SEC` |
| `SEC-ECL-002` | Diagnostic writes, eCall self-test routines and DFC clearing shall require `0x29` Authentication over TLS DoIP / OBD with hardened `0x27` fallback *(assumption coexistence policy)*; `0x27` and `0x29` are distinct ISO 14229-1:2026 services | [R7] ISO 14229-1:2026; [R6] | ITP unauthenticated `0x2E` / `0x31` / `0x14` rejection | `ECU-IF-ECL`, `ECU-NW-DIAG` |
| `SEC-ECL-003` | Unauthorised eCall disablement, antenna tamper or diagnostic bypass shall generate gPTP-stamped security events forwarded to `ECU-SY-SOC` for CSMS continual monitoring | UN R155 [R6]; ISO/SAE 21434 [R8] | STP tamper injection + SOC event correlation | `ECU-IF-ECL`, `ECU-SY-SOC` |
| `SEC-ECL-004` | AECC software updates shall be UCM-authenticated A/B with rollback, sufficient power and RXSWIN protection; RXSWIN shall be readable via OBD UDS DID per UN R156 01-series `7.1.1.3`, `7.1.4`, `7.2.1.2` and Annex 1 | [R9] UN R156 01 series; AUTOSAR AP UCM | STP interrupted update + RXSWIN DID readout via OBD | `ECU-IF-ECL`, `ECU-SY-OTA` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD / DTC)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-ECL-001` | The unit shall expose UDS ISO 14229-1:2026 services `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85` on OBD / DoIP ISO 13400-2, plus SOVD over HTTPS/TLS on the status proxy | [R7][R8]; D5 `DIAG-IF-001` | ITP service matrix and negative-response check | `ECU-IF-ECL`, `ECU-NW-DIAG` |
| `DIAG-ECL-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `power_mode`, `ecall_state`, `backup_soc` and `gnss_fix_state` *(illustrative snapshot set)* | D5 `DIAG-IF-003`; *(illustrative)* | STP DFC injection and freeze-frame readback | `ECU-IF-ECL`, `ECU-SY-DEM` |
| `DIAG-ECL-003` | Representative DTCs shall include `U0100`, `B1291`, `B1342`, `B22A1`, `U3000` *(illustrative OEM assignments)*; DID `F190` VIN, `F195` software version and an explicit per-approval RXSWIN DID shall be readable via OBD / DoIP | D5 `DIAG-IF-003`; UN R156 01-series `7.2.1.2` [R9] | STP DTC and DID readback over OBD | `ECU-IF-ECL`, `ECU-SY-DEM` |
| `DIAG-ECL-004` | Routine Control `0x31` (eCall self-test, in-band modem loopback) shall abort while an emergency call is active; `0x85` shall never mask UN R144 safety or fault-indication events | [R1][R7] + *(assumption)* | ITP routine-abort and `0x85` masking test | `ECU-IF-ECL` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-ECL-001` | Variant coding shall select regional AECS mode (UN R144 / EU 2015/758 or separate regional regime), vehicle type, propulsion storage type and VIN source for the MSD | UN R144 [R1]; EU 2015/758 [R3]; D5 `VAR-IF-001`-`003` | ATP variant MSD golden-vector check | `ECU-IF-ECL`, `ECU-SY-OTA` |
| `VAR-ECL-002` | Coding and RXSWIN mapping shall be written only under authenticated `0x2E` into dual-bank storage and bound to the per-approval RXSWIN register | UN R156 01 series [R9]; [R7] | STP unauthorised-write rejection + register diff | `ECU-IF-ECL`, `ECU-SY-DEM` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-ECL-001` | `srs_crash` and `sos_trig` shall be hardwired E2E-protected inputs; `power_mode` and `shed_level` shall arrive over CAN FD with CRC, counter and deadline; `ecall_state` / `ecall_fault_lamp` shall be published as SOME/IP fields with E2E | D5 `IF-IF-005`; *(illustrative interface allocation)* | ITP E2E golden vectors and loss-of-signal test | `ECU-IF-ECL`, `ECU-CH-SRS`, `ECU-EN-PWR` |
| `IF-ECL-002` | MSD fields shall use UN R144 Annex 12 Table 11 encoding (<= 140 bytes) with UTC epoch time stamp, decimal degrees latitude/longitude and integer direction; in-band modem transport shall follow ETSI TS 126 267 | [R1][R2] | STP PSAP simulator byte-level decode | `ECU-IF-ECL` |
| `IF-ECL-003` | `ecall_fault_lamp` presentation on `ECU-IF-IC` and `ECU-IF-DISP` shall meet ISO 15008 legibility and ISO 15005 dialogue priority so the fault tell-tale pre-empts QM media | [R10][R12] | STP sunlight/night legibility and priority check | `ECU-IF-ECL`, `ECU-IF-IC`, `ECU-IF-DISP` |
| `IF-ECL-004` | Where radio is shared with `ECU-IF-TEL`, the IMS emergency bearers shall pre-empt non-emergency PC5 V2X transmission; no TLS back-end session is required for MSD or voice | 3GPP TS 23.287 [R1 context]; *(assumption)* | STP emergency pre-emption over active PC5 | `ECU-IF-ECL`, `ECU-IF-TEL` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-ECL-001` | Radio and AECC electronics shall meet UN R10 07-series EMC type approval including RF band/power/antenna statement and 20 MHz-6 GHz immunity, plus ISO 16750 / LV 124 transients | [R5]; D5 `ENV-IF-001` | STP EMC chamber and load-dump bench | `ECU-IF-ECL` |
| `ENV-ECL-002` | Electronic components, connectors, microphone, speaker and mobile-network antenna shall remain operational after the prescribed impact test and sustain the 5 + 60 + 5 min backup-power duty | UN R144 paras 7.6.1 / 7.7 / 26.7.1 / 35.9.1 / 35.10 / Annex 9 / Annex 11 [R1] | STP sled test + post-impact call and visual-fault assessment | `ECU-IF-ECL` |
| `ENV-ECL-003` | Modem junction limit 105 degC *(illustrative)* and RF PA derate above 90 degC *(illustrative)* shall not compromise backup-supply eCall availability | *(illustrative)*; [R1] | STP thermal chamber with active eCall | `ECU-IF-ECL` |
| `ENV-ECL-004` | During cranking dips below 9 V *(illustrative)*, `ECU-EN-PWR` shall shed RSE, amplifier and Wi-Fi before eCall and cluster safety surfaces; stay-alive quiescent < 0.05 W *(assumption)* | D5 `SAF-IF-005`, `ENV-IF-004`; *(illustrative / assumption)* | STP crank-dip and shed-order bench | `ECU-IF-ECL`, `ECU-EN-PWR` |

---

## 4. V-Model chain and paired ATP / STP / ITP / UTP

### 4.1 Derivation chain (`DOM` -> `SWE.4`) with hazard level

| Level | Level-chain ID | Work product / design statement | Trace to canonical IDs | Verification gate | Paired test artifact |
|---|---|---|---|---|---|
| `DOM` | `CH-ECL-IF-001` | Domain intent: regulated AECS availability, ten-field MSD [R1], fault indication and no cockpit/back-end dependency on the emergency path | `ECU-IF-ECL`, `ECU-IF-TEL`, `ECU-IF-IC` | `**Status**: Approved` DOM review | `ATP-ECL-001` |
| `SYS.1` | `SYS1-ECL-001` | Vehicle safety goal `SG-D5-ECL-001` *(illustrative ASIL-B)*, UN R144 AECS obligation [R1], EU 2015/758 type-approval scope [R3], CSMS coverage [R6] | `ECU-IF-ECL`, `ECU-CH-SRS`, `ECU-IF-IC` | `**Status**: Approved` SYS.1 review + HARA | `ATP-ECL-002` |
| `HAZ` | `HAZ-ECL-001` | Hazard: no MSD / no PSAP voice after crash due to LV loss, cockpit hang or antenna damage; *(illustrative ASIL-B, FTTI 10 s assumption)*; SOTIF false-trigger and missed-trigger analysis [R11] | `ECU-IF-ECL` | `**Status**: Approved` HARA / SOTIF review | `ATP-ECL-002`, `STP-ECL-002` |
| `SYS.2` | `SYS2-ECL-001` | TSR/FTTI allocation, `G2 + G4` autonomous `ZCU-FL` partition, hardwired SRS path, backup-power shed order, status-only `HPC-CENTRAL` mirror | `ECU-IF-ECL`, `ECU-EN-PWR`, `ECU-NW-CGW` | `**Status**: Approved` SYS.2 review + TARA | `STP-ECL-001` |
| `HWE` | `HWE-ECL-001` | Crash-survivable AECC board, eCall baseband + GNSS, dual-inverted trigger latch, backup supply and antenna/mic/speaker diversity [R1][R5] | `ECU-IF-ECL` | `**Status**: Approved` HWE review | `STP-ECL-002` |
| `SWE.1` | `SWE1-ECL-001` | SSR: E2E CRC/counter/deadline, dual-inverted trigger gating, MSD trust-bit fallback, backup-power duty scheduler, UDS authorisation and Dem reporting | `ECU-IF-ECL`, `ECU-SY-DEM` | `**Status**: Approved` SWE.1 review | `STP-ECL-003` |
| `SWE.2` | `SWE2-ECL-001` | Three SWC partitions (`SWC-IF-ECL-TRIG`, `SWC-IF-ECL-MSD`, `SWC-IF-ECL-AUDIO`), `ara::com` status ports, CP safety runnables, `ara::diag` proxy | `ECU-IF-ECL` (SWCs in §5) | `**Status**: Approved` SWE.2 review | `ITP-ECL-001` |
| `SWE.3` | `SWE3-ECL-001` | Module design: trigger debounce state machine, Annex 12 Table 11 MSD builder [R1], in-band modem handshake, 5 + 60 + 5 min power scheduler, UDS gate | `ECU-IF-ECL` | `**Status**: Approved` SWE.3 review | `UTP-ECL-001` |
| `SWE.4` | `SWE4-ECL-001` | Code-level constructs: static buffers, bounded loops, dual-inverted enable, CRC before transmit, explicit return-code propagation, MISRA C:2025 / CERT C | `ECU-IF-ECL` | `**Status**: Approved` SWE.4 review + static analysis | `UTP-ECL-002` |

**`Implements` directives:** `SWE1-ECL-001` **Implements** `SYS2-ECL-001`, `SAF-ECL-001`..`004`, `FR-ECL-001`..`004`; `SWE2-ECL-001` **Implements** `SWE1-ECL-001`; `SWE3-ECL-001` **Implements** `SWE2-ECL-001` and `HAZ-ECL-001` safety mechanisms; `SWE4-ECL-001` **Implements** `SWE3-ECL-001`. `**Status**: Approved` on every level gate above.

### 4.2 Paired ATP / STP / ITP / UTP specification

| Artifact ID | Paired development level | Objective and test basis | Representative cases | Status gate |
|---|---|---|---|---|
| `ATP-ECL-001` | `DOM` | Validate charter, UN R144 / EU 2015/758 scope and variant MSD coding against `UC-ECL-001`-`006` | CEV/PSUV/CVAN MSD golden vectors; no-cockpit-dependency check | `**Status**: Approved` |
| `ATP-ECL-002` | `SYS.1` / `HAZ` | Validate `SG-D5-ECL-001`, hazard coverage and SOTIF false/missed trigger [R1][R11] | SRS/SOS trigger matrix; antenna-loss hazard review; SOS bounce FMEA | `**Status**: Approved` |
| `STP-ECL-001` | `SYS.2` | Validate `G2 + G4` split, E2E crash path, shed order and status-proxy isolation | CRC/counter injection; crank dip; `HPC-CENTRAL` power-cut during call | `**Status**: Approved` |
| `STP-ECL-002` | `HWE` | Validate post-impact survival, backup supply and UN R10 EMC | Sled test + Annex 11 evaluation; 5 + 60 + 5 min duty; antenna/mic cut; EMC chamber [R1][R5] | `**Status**: Approved` |
| `STP-ECL-003` | `SWE.1` | Validate SSR: dual-inverted trigger, trust-bit fallback, `0x29` authorisation, RXSWIN DID | Stuck-at-bit injection; GNSS loss; unauthenticated `0x31` / `0x14`; OBD RXSWIN read | `**Status**: Approved` |
| `ITP-ECL-001` | `SWE.2` | Validate SWC integration over hardwired trigger, E2E CAN FD, in-band modem API and status SOME/IP | E2E golden vectors; modem handshake timeout; status-proxy restart isolation | `**Status**: Approved` |
| `UTP-ECL-001` | `SWE.3` | Validate trigger state machine, MSD field encoding, 5 + 60 + 5 min scheduler and UDS gate | Counter wrap; MSD > 140 bytes rejection; callback idle expiry; `0x85` masking | `**Status**: Approved` |
| `UTP-ECL-002` | `SWE.4` | Validate defensive C behaviour, dual-inverted latch, static bounds and return codes | Bit-flip campaign; short-frame input; MISRA/CERT clean static-analysis report | `**Status**: Approved` |

### 4.3 Traceability discipline and domain-SWC reconciliation

Spec Kit supplies `spec.md`, `plan.md` and `tasks.md` scaffolding; `spec-kit-v-model` v0.7.2 supplies the `REQ` -> `ATP` -> `SYS` -> `STP` -> `HAZ` -> `ARCH` -> `ITP` -> `MOD` -> `UTP` chain with bidirectional traceability and `**Status**: Approved` gates. Local-only toolchain directories are referenced as plain code only. D5 domain §6 names three SWCs for `ECU-IF-ECL`; this dossier keeps those exact names and refines their boundaries without adding a competing canonical ID:

| D5 SWC | Dossier responsibility | Refinement |
|---|---|---|
| `SWC-IF-ECL-TRIG` | Trigger arbitration, dual-inverted latch, backup-supply and shed supervision | Owns `srs_crash`, `sos_trig` and power-mode gating |
| `SWC-IF-ECL-MSD` | Ten-field Annex 12 MSD builder, GNSS trust, in-band modem / NG-eCall handoff | Owns `<= 140 byte` encoding and PSAP data delivery |
| `SWC-IF-ECL-AUDIO` | Bidirectional voice, fault tell-tale, UDS/diagnostic server and OTA status | Owns 5 + 60 + 5 min duty reporting and DFC latch |

### 4.4 Overall ECU operational state machine (Diagram 2 — `stateDiagram-v2`)

Traces `SYS2-ECL-001`, `SWE1-ECL-001` and `FR-ECL-001`..`004`.

```mermaid
stateDiagram-v2
  state "Boot_SelfTest" as E0
  state "Armed_Standby" as E1
  state "Call_Originating" as E2
  state "Voice_Active" as E3
  state "Callback_Idle" as E4
  state "Fault_Indicated" as E5
  state "Diagnostic_Session" as E6
  [*] --> E0: "KL30 stable"
  E0 --> E1: "Self-test and backup charge OK"
  E0 --> E5: "Self-test or antenna fault"
  E1 --> E2: "SRS crash or SOS press"
  E5 --> E2: "SRS crash or SOS press"
  E2 --> E3: "PSAP connected and audio open"
  E2 --> E4: "PSAP busy and registered idle"
  E2 --> E5: "No bearer and duty expired"
  E3 --> E4: "Call ended and callback armed"
  E3 --> E1: "Call ended and LV supply restored"
  E4 --> E3: "PSAP call-back within 60 min"
  E4 --> E5: "Backup supply depleted"
  E5 --> E1: "Fault repaired and self-test OK"
  E1 --> E6: "UDS diagnostic session"
  E5 --> E6: "DFC readout or self-test"
  E6 --> E1: "Session closed and no fault"
  E6 --> E5: "Latched fault remains"
  E2 --> E6: "Diagnostic request rejected"
```

---

## 5. Per-SWC design

### 5.1 `SWC-IF-ECL-TRIG` — Emergency Trigger & Backup Power Supervisor

**Responsibility:** De-bounce and arbitrate hardwired `srs_crash` and `sos_trig`, enforce dual-inverted emergency-enable storage, command backup-supply switchover, and supervise `power_mode` / `shed_level`. AUTOSAR **Classic (CP)** ASIL-B *(illustrative)* on `ZCU-FL`. Traces `FR-ECL-001`, `FR-ECL-002`, `SAF-ECL-001`..`003`, `ENV-ECL-004`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  SRS["Hardwired srs_crash input"] --> DB["Debounce and dual-inverted latch"]
  SOS["Manual SOS switch"] --> DB
  PWR["CAN FD E2E power_mode and shed_level"] --> E2E["CRC counter deadline check"]
  E2E --> ARB["Emergency priority arbiter"]
  DB --> ARB
  BKP["Backup supply charge and voltage monitor"] --> ARB
  ARB --> SW["Backup supply switchover command"]
  ARB --> WAKE["Wake MSD and AUDIO SWCs"]
  ARB --> LAMP["ecall_fault_lamp request"]
  ARB --> DEM["Dem event and snapshot reporter"]
  WD["Independent watchdog"] --- ARB
```

#### 5.1.2 Decision flowchart — trigger validation and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SAF-ECL-002`, `SAF-ECL-003`, `FR-ECL-002`; implements the dual-inverted fail-safe rule *(illustrative)*.

```mermaid
flowchart TD
  START["Trigger input sampled"] --> INV["Dual-inverted latch agrees"]
  INV -- "No" --> FS["Fail-safe: hold no-call and latch B1342"]
  INV -- "Yes" --> DEB["Debounce window passed"]
  DEB -- "No" --> FS
  DEB -- "Yes" --> E2E["power_mode E2E valid or backup active"]
  E2E -- "No" --> BK["Force backup supply and continue"]
  E2E -- "Yes" --> ORIG["Activate MSD and AUDIO"]
  BK --> ORIG
  ORIG --> CHK["Backup supply above minimum duty threshold"]
  CHK -- "No" --> LAMP["Fail-safe: assert visual fault lamp and DFC B1291"]
  CHK -- "Yes" --> CALL["Commit emergency call sequence"]
  FS --> DEM["Report Dem event and gPTP snapshot"]
  LAMP --> DEM
  CALL --> END["End"]
  DEM --> END
```

#### 5.1.3 Interaction sequence — SRS crash, power collapse and status mirror (Diagram 5 — `sequenceDiagram`)

Traces `UC-ECL-002`, `UC-ECL-005`, `IF-ECL-001`.

```mermaid
sequenceDiagram
  participant SRS as "ECU-CH-SRS"
  participant TRIG as "SWC-IF-ECL-TRIG"
  participant BKP as "Backup supply"
  participant MSD as "SWC-IF-ECL-MSD"
  participant AUD as "SWC-IF-ECL-AUDIO"
  participant PWR as "ECU-EN-PWR"
  participant HPC as "HPC-CENTRAL status proxy"
  SRS->>TRIG: "Hardwired srs_crash pulse"
  TRIG->>TRIG: "Dual-inverted latch and debounce"
  PWR-->>TRIG: "CAN FD power_mode = CRANK_LOSS"
  TRIG->>BKP: "Switch to independent backup supply"
  BKP-->>TRIG: "Backup voltage within duty envelope"
  TRIG->>MSD: "Originate eCall with SRS trigger source"
  TRIG->>AUD: "Open PSAP voice and fault-lamp channel"
  TRIG-->>HPC: "Best-effort ecall_state = ORIGINATING"
  Note over TRIG,HPC: "Status mirror is non-essential and call continues if HPC is unavailable"
  MSD-->>TRIG: "MSD transmit acknowledged"
  AUD-->>TRIG: "Bidirectional voice active"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-ECL-TRIG`, ASIL-B *(illustrative)*, lockstep core on `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | Hardwired `srs_crash`, `sos_trig`; CAN FD E2E `power_mode`, `shed_level`; `backup_voltage`, `backup_soc`, watchdog status | D5 `IF-IF-005` + *(assumption)* |
| Outputs | `ecall_trigger`, `backup_active`, `ecall_state`, `ecall_fault_lamp`, Dem events, status proxy field | D5 §6 signal set + *(assumption)* |
| Scheduling | 10 ms cyclic E2E and supply supervision; event-triggered hardwired ISR <= 1 ms *(illustrative)*; priority above all comfort runnables | *(illustrative / assumption)* |
| Calibration | SOS debounce 200 ms *(illustrative)*, SRS validation window 50 ms *(illustrative)*, backup undervoltage threshold *(assumption)*, shed order [R1] | *(illustrative)* + [R1] |
| Failure modes / DTC | Lost `srs_crash` E2E `U0100` *(illustrative)*; backup supply depleted `B1291` *(illustrative)*; dual-inverted latch mismatch `B1342` *(illustrative)*; watchdog reset `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC + snapshot `power_mode` / `backup_soc`; `0x31` trigger-loop self-test aborts while `backup_active = true`; `0x85` cannot mask safety events | [R7] + *(assumption)* |

### 5.2 `SWC-IF-ECL-MSD` — Minimum Set of Data Builder & Modem Handoff

**Responsibility:** Assemble the ten UN R144 Rev.1 Annex 12 Table 11 MSD elements (<= 140 bytes), apply GNSS position trust and fallback, and hand the encoded MSD to the ETSI TS 126 267 in-band voice modem or NG-eCall IMS path. AUTOSAR **Classic (CP)** ASIL-B *(illustrative)* on `ZCU-FL`. Traces `FR-ECL-002`, `FR-ECL-003`, `PERF-ECL-001`, `PERF-ECL-002`, `IF-ECL-002`.

#### 5.2.1 Block architecture (Diagram 6 — `flowchart`)

```mermaid
flowchart TD
  TRIG["ecall_trigger and activation source"] --> BUILDER["Annex 12 Table 11 MSD builder"]
  VIN["Variant coding VIN vehicle type propulsion"] --> BUILDER
  GNSS["GNSS UTC position direction fix quality"] --> TRUST["Position trust and last-known fallback"]
  TRUST --> BUILDER
  BUILDER --> LEN["140-byte cap and schema check"]
  LEN --> ENC["MSD bitfield encoder"]
  ENC --> MODEM["ETSI TS 126 267 in-band modem"]
  ENC --> IMS["NG-eCall IMS data bearer optional"]
  MODEM --> PSAP["112 PSAP"]
  IMS --> PSAP
  LEN -- "Invalid payload" --> FS["Fail-safe: suppress MSD, request visual fault lamp"]
  DEM["Dem reporter"] --- TRUST
  DEM --- LEN
```

#### 5.2.2 Decision flowchart — MSD trust and bearer selection (Diagram 7 — `flowchart`)

Traces `FR-ECL-003`, `IF-ECL-002`; implements UN R144 Annex 12 Table 11 [R1] and in-band modem [R2].

```mermaid
flowchart TD
  START["MSD build requested"] --> GN["GNSS fix valid and trusted"]
  GN -- "Yes" --> LIVE["Use live UTC position and direction"]
  GN -- "No" --> LAST["Last-known position available"]
  LAST -- "Yes" --> FALL["Use last-known position with trust false"]
  LAST -- "No" --> ZERO["Use default fields with trust false"]
  LIVE --> ENC["Encode 10 elements in <= 140 bytes"]
  FALL --> ENC
  ZERO --> ENC
  ENC --> OK["Encoding passed schema check"]
  OK -- "No" --> FS["Fail-safe: abort MSD, assert fault lamp and DFC B1291"]
  OK -- "Yes" --> IB["In-band modem available"]
  IB -- "Yes" --> TXIB["Transmit via ETSI TS 126 267 in-band path"]
  IB -- "No" --> NG["NG-eCall IMS path available"]
  NG -- "Yes" --> TXNG["Transmit via IMS emergency bearer"]
  NG -- "No" --> FS
  TXIB --> ACK["PSAP acknowledgement recorded"]
  TXNG --> ACK
  FS --> END["End"]
  ACK --> END
```

#### 5.2.3 Interaction sequence — MSD encoding and PSAP delivery (Diagram 8 — `sequenceDiagram`)

Traces `UC-ECL-002`, `UC-ECL-004`, `IF-ECL-002`.

```mermaid
sequenceDiagram
  participant TRIG as "SWC-IF-ECL-TRIG"
  participant MSD as "SWC-IF-ECL-MSD"
  participant GNSS as "GNSS receiver"
  participant CFG as "Variant coding and VIN"
  participant MOD as "ETSI TS 126 267 in-band modem"
  participant PSAP as "112 PSAP"
  TRIG->>MSD: "ecall_trigger with automatic_activation"
  MSD->>GNSS: "Request UTC time position direction trust"
  GNSS-->>MSD: "Valid fix or fallback with trust false"
  MSD->>CFG: "Read VIN vehicle type propulsion storage type"
  CFG-->>MSD: "Coded values"
  MSD->>MSD: "Encode 10 elements and verify <= 140 bytes"
  MSD->>MOD: "Hand over MSD frame and in-band handshake"
  MOD->>PSAP: "Establish emergency voice and transmit MSD"
  PSAP-->>MOD: "MSD acknowledged"
  MOD-->>MSD: "Transmission confirmed"
  MSD-->>TRIG: "MSD delivered or fault lamp request"
```

#### 5.2.4 State machine — MSD encoder states (Diagram 9 — `stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "Idle_Armed" as D0
  state "Collecting_Fields" as D1
  state "Encoding_MSD" as D2
  state "Modem_Handshake" as D3
  state "Transmitted" as D4
  state "Retry_Backoff" as D5
  state "MSD_Fault" as D6
  [*] --> D0: "Boot self-test OK"
  D0 --> D1: "ecall_trigger"
  D1 --> D2: "Fields collected or fallback applied"
  D1 --> D6: "VIN or coding invalid"
  D2 --> D3: "Length and schema valid"
  D2 --> D6: "Encoding failure"
  D3 --> D4: "PSAP acknowledgement"
  D3 --> D5: "Handshake timeout"
  D5 --> D3: "Retry within duty budget"
  D5 --> D6: "Retry limit exhausted"
  D6 --> D0: "Fault cleared"
  D4 --> D0: "Call ended"
```

#### 5.2.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-ECL-MSD`, ASIL-B *(illustrative)*, on `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | `ecall_trigger`, activation source, GNSS UTC/position/direction/trust, VIN, vehicle type, propulsion storage type, variant coding | [R1] Annex 12 Table 11 |
| Outputs | Encoded MSD (<= 140 bytes), `position_can_be_trusted`, `msd_tx_state`, Dem events | [R1][R2] |
| Scheduling | Event-triggered build with 10 s *(assumption)* first-transmission budget; retry backoff bounded by backup-power duty | *(assumption)* + [R1] |
| Calibration | Retry count *(illustrative 3)*, GNSS fallback timeout 1 s *(illustrative)*, regional AECS mode, in-band vs NG-eCall selection | *(illustrative / assumption)* + [R1][R2][R3] |
| Failure modes / DTC | MSD encode failure `B1342` *(illustrative)*; GNSS antenna fault `B22A1` *(illustrative)*; no bearer / backup depleted `B1291` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x22` reads `ecall_state` / last MSD diagnostic snapshot (no personal-data export without `0x29`); `0x31` MSD self-test only when not in call | [R7] + *(assumption)* |

### 5.3 `SWC-IF-ECL-AUDIO` — PSAP Voice, Fault Indication & Diagnostics

**Responsibility:** Manage bidirectional PSAP audio, crash-survivable microphone/speaker routing, 5 + 60 + 5 min duty reporting, visual fault indication via `ECU-IF-IC` / `ECU-IF-DISP`, and the UDS / RXSWIN diagnostic server on the status path. AUTOSAR **Adaptive (AP)** status proxy with **CP** audio safety driver *(assumption)*. Traces `FR-ECL-004`, `SAF-ECL-004`, `PERF-ECL-003`, `DIAG-ECL-001`..`004`.

#### 5.3.1 Block architecture (Diagram 10 — `flowchart`)

```mermaid
flowchart TD
  TRIG["ecall_trigger and backup_active"] --> DUTY["5 plus 60 plus 5 min duty scheduler"]
  MOD["In-band modem audio codec"] --> MIX["PSAP bidirectional audio router"]
  MIC["Crash-survivable mic"] --> MIX
  SPK["Crash-survivable speaker"] --> MIX
  DUTY --> MIX
  DUTY --> LAMP["Fault lamp and ISO 15008 text request"]
  LAMP --> IC["ECU-IF-IC and ECU-IF-DISP"]
  DUTY --> DM["UDS 0x29 gate and Dem DFC"]
  DIAG["OBD or DoIP tester"] --> DM
  DM --> RX["Per-approval RXSWIN DID"]
  DM --> UCM["A/B update and rollback status"]
```

#### 5.3.2 Decision flowchart — fault indication and diagnostic gate (Diagram 11 — `flowchart`)

Traces `PERF-ECL-003`, `DIAG-ECL-004`, `SEC-ECL-002`; note UDS `0x27` vs `0x29` separation [R7].

```mermaid
flowchart TD
  START["Fault or diagnostic request"] --> ACT["Emergency call active"]
  ACT -- "Yes" --> SUPP["Fail-safe: suppress non-essential diagnostics and keep voice"]
  ACT -- "No" --> SESS["Need write or DFC clear"]
  SESS -- "Yes" --> AUTH["0x29 Authentication passed"]
  AUTH -- "No" --> DENY["Fail-safe: NRC 0x33 and security event"]
  AUTH -- "Yes" --> EXEC["Execute 0x2E 0x31 or 0x14"]
  SESS -- "No" --> READ["Read-only 0x19 0x22 including RXSWIN"]
  READ --> LAMPCHK["Availability fault confirmed"]
  LAMPCHK -- "Yes" --> LAMP["Assert visual eCall fault tell-tale"]
  LAMPCHK -- "No" --> CLEAR["No fault indication"]
  EXEC --> LAMPCHK
  SUPP --> END["End"]
  DENY --> END
  LAMP --> END
  CLEAR --> END
```

#### 5.3.3 Interaction sequence — authenticated diagnostic and fault-lamp flow (Diagram 12 — `sequenceDiagram`)

Traces `UC-ECL-006`, `DIAG-ECL-001`, `DIAG-ECL-003`, `SEC-ECL-004`.

```mermaid
sequenceDiagram
  participant TST as "OBD or DoIP tester"
  participant DM as "SWC-IF-ECL-AUDIO diagnostic server"
  participant SEC as "ECU-SY-SEC and ECU-SY-SOC"
  participant IC as "ECU-IF-IC and ECU-IF-DISP"
  participant UCM as "ECU-SY-OTA and UCM"
  TST->>DM: "0x10 ExtendedDiagnosticSession"
  TST->>DM: "0x29 Authentication APCE"
  DM->>SEC: "Verify certificate chain and revocation"
  SEC-->>DM: "Authentication granted"
  TST->>DM: "0x31 eCall self-test and 0x19 DFC readout"
  DM-->>TST: "Self-test result and DFC snapshot"
  TST->>DM: "0x22 RXSWIN and integrity-validation DID"
  DM->>UCM: "Read per-approval RXSWIN register"
  UCM-->>DM: "Signed RXSWIN mapping"
  DM-->>TST: "RXSWIN over OBD"
  DM->>IC: "ecall_fault_lamp and ISO 15008 text"
  DM->>SEC: "gPTP-stamped security event if tamper detected"
```

#### 5.3.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | CP audio safety driver + AP `ara::diag` status proxy *(assumption)*; QM guest has no diagnostic write authority | D5 §6 + *(assumption)* |
| Inputs | `ecall_trigger`, `backup_active`, `msd_tx_state`, in-band modem audio codec, mic/speaker status, OBD/DoIP UDS requests | [R1][R2][R7] |
| Outputs | Bidirectional PSAP audio, `ecall_fault_lamp`, DFC/DID responses, RXSWIN readout, security events | [R1][R7][R9] |
| Scheduling | Audio streaming hard real-time on CP *(assumption)*; 100 ms duty scheduler *(illustrative)*; AP diagnostics best-effort | *(illustrative / assumption)* |
| Calibration | Fault-lamp latency 2 s *(illustrative)*, 5 + 60 + 5 min duty timers [R1], `0x27` HMAC-SHA256 fallback policy *(assumption)* | [R1][R7] + *(illustrative)* |
| Failure modes / DTC | Mic/speaker fault `B22A1` *(illustrative)*; fault lamp / display path `B1291` *(illustrative)*; internal fault `B1342` *(illustrative)*; policy violation `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`; `0x27` SecurityAccess and `0x29` Authentication are distinct services in [R7]; `0x85` never masks UN R144 events | [R7][R9] |

### 5.4 Shared diagnostic and DTC/UDS matrix

| Service / DTC | Pairing SWC | Gate / interlock | Source / marker |
|---|---|---|---|
| `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x85`, `0x86` | `SWC-IF-ECL-AUDIO` (server) with `TRIG` / `MSD` data providers | `0x29` before `0x2E` / `0x31` / `0x14`; `0x27` HMAC-SHA256 fallback *(assumption)*; `0x31` aborts during active eCall; `0x85` never masks safety events | [R7][R8] |
| `U0100` Lost communication with `ECU-CH-SRS` / `ECU-EN-PWR` | `TRIG` | E2E deadline timeout; snapshot `power_mode` | *(illustrative OEM assignment)* |
| `B1291` eCall backup-supply, antenna or fault-indication fault | `TRIG` / `AUDIO` | UN R144 visual fault indication [R1] | *(illustrative OEM assignment)* |
| `B1342` ECU internal / dual-inverted latch fault | All three SWCs | Dem immediate latch and safe state | *(illustrative OEM assignment)* |
| `B22A1` GNSS, microphone or speaker fault | `MSD` / `AUDIO` | MSD trust-bit fallback | *(illustrative OEM assignment)* |
| `U3000` Control module internal / policy violation | `AUDIO` / `TRIG` | Security-event log to `ECU-SY-SOC` | *(illustrative OEM assignment)* |

**ISO 15118 / RXSWIN OBD note:** [ISO 15118-20:2022 + Amd 1:2026](https://www.iso.org/standard/77845.html) governs EV charging EVCC<->SECC communication and is **not** an eCall or workshop-diagnostic protocol; it is owned by `ECU-EN-ISO15118` / `ECU-EN-OBC`. RXSWIN readability is a separate UN R156 01-series obligation fulfilled via UDS `0x22` DID on the OBD/DoIP interface [R9].

---

## 6. Open calibration ledger

1. OEM HARA/TARA sign-off on `ASIL-B` versus `QM` split, measured SRS-to-MSD FTTI and false/missed-trigger SOTIF budgets *(illustrative today)* [R11].
2. Market-by-market UN R144 Rev.1 type-approval scope versus ERA-GLONASS or other regional AECS regimes and choice of ETSI TS 126 267 in-band modem versus NG-eCall IMS [R1][R2][R3][R4].
3. Post-impact component boundary, antenna/mic/speaker placement and backup-power chemistry/sizing for the 5 + 60 + 5 min duty [R1].
4. Ten Annex 12 Table 11 MSD field encodings, <= 140 byte cap, VIN source and propulsion storage type coding per variant [R1].
5. Fault-indicator legibility and dialogue priority verification with `ECU-IF-IC` / `ECU-IF-DISP` under ISO 15008 / ISO 15005 sunlight and night conditions [R10][R12].
6. UN R10 07-series RF band/power/antenna statement and 20 MHz-6 GHz immunity margin shared with `ECU-IF-TEL` / `ECU-IF-WIFI` [R5].
7. Diagnostic DID/RID numeric allocation, DTC encoding and `0x29` / `0x27` coexistence policy with `ECU-SY-DEM` and `ECU-SY-SEC` [R7].
8. Per-approval RXSWIN register, OBD DID read path, manipulation protection and UCM A/B rollback proof [R9].
9. LV shed order and cranking dip thresholds with `ECU-EN-PWR` ensuring eCall is retained last with cluster safety surfaces.

---

## Reality Cross-Check

| Claim | Primary-source basis | Limitation / reality gap |
|---|---|---|
| UN R144 Rev.1 governs AECC/AECD/AECS, ten MSD elements in Annex 12 Table 11 (<= 140 bytes), post-impact operational verification (para 7.7 / 35.10) and 5 min voice + 60 min call-back idle + 5 min voice backup duty (para 7.6.1 / 26.7 / 35.9.1) | [R1] (accessed 2026-12-26) | Clause 1.2 excludes communication-module/antenna functionality unless expressly prescribed and excludes extra data beyond MSD; ERA-GLONASS is a separate regional regime not certified by UN R144 |
| ETSI TS 126 267 V19.0.0 (2025-10, 3GPP TS 26.267 Release 19) specifies the eCall in-band voice modem used for MSD and voice over a normal cellular voice call | [R2] (accessed 2026-12-26) | NG-eCall IMS paths (IETF RFC 8147 / EU 2024/1180 packet-switched mandate) and PSAP acceptance differ by market; the dossier's 50 ms trigger and 10 s first-MSD budgets are *(illustrative / assumption)*, not standard-mandated |
| EU Regulation 2015/758 and Commission Delegated Regulation 2025/1871 establish EU type-approval and technical requirements for 112-based eCall | [R3][R4] (accessed 2026-12-26) | Regional scope and transitional timing must be confirmed per target market and vehicle class |
| UN R10 07-series RF band/power/antenna statement and EMC immunity apply to the eCall radio assembly | [R5] (accessed 2026-12-26) | Exact band/SKU matrix and RF coexistence margin require OEM/Tier-1 measurement |
| ISO 14229-1:2026 Edition 4 retains `0x29` Authentication (introduced 2020) alongside `0x27` SecurityAccess; UN R156 01 series (in force 2026-06-04) requires dedicated per-approval RXSWIN readable at least via OBD | [R7][R9] (accessed 2026-12-26) | Exact DID/RID numbers, `0x27` seed/key algorithm and RXSWIN register contents are OEM assignments *(illustrative)* |
| ISO 15008 / ISO 15005 and ISO 21448:2022 supply display legibility, dialogue priority and SOTIF acceptance context | [R10][R11][R12] (accessed 2026-12-26) | Neither standard fixes a numerical fault-lamp latency or ASIL; those remain *(illustrative / assumption)* pending OEM HARA |
| `G2 + G4` autonomous `ZCU-FL` placement and three-SWC refinement match the canonical catalogue and D5 domain derivation | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D5 domain](../domains/05-infotainment-connectivity-hmi.md) (2026-12-26) | Physical crash-survival layout, partition budgets and backup-supply sizing are *(illustrative / assumption)* pending sled and endurance testing |

---

## References

1. `[R1]` UNECE, [UN Regulation No. 144 Rev.1 — Accident Emergency Call Systems (AECS)](https://unece.org/transport/documents/2023/02/standards/un-regulation-no-144-rev1), [base text R144](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2018/R144e.pdf), [WP.29-198-16e authorisation overview](https://unece.org/sites/default/files/2026-03/WP.29-198-16e.pdf) — accessed 2026-12-26.
2. `[R2]` ETSI, [TS 126 267 V19.0.0 (2025-10) (3GPP TS 26.267 Release 19) — eCall data transfer, in-band modem solution](https://www.etsi.org/deliver/etsi_ts/126200_126299/126267/19.00.00_60/ts_126267v190000p.pdf), [3GPP specification record](https://portal.3gpp.org/desktopmodules/Specifications/SpecificationDetails.aspx?specificationId=1445) — accessed 2026-12-26.
3. `[R3]` European Union, [Regulation (EU) 2015/758 — 112-based eCall in-vehicle service](https://eur-lex.europa.eu/eli/reg/2015/758/oj/eng) — accessed 2026-12-26.
4. `[R4]` European Union, [Commission Delegated Regulation (EU) 2025/1871](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) — accessed 2026-12-26.
5. `[R5]` UNECE, [UN Regulation No. 10, 07 series of amendments — EMC](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf), [R10 06/Amend.1 RF statement](https://unece.org/sites/default/files/2021-05/R010r6am1e.pdf), [WP.29-2024/90 test methods](https://unece.org/sites/default/files/2025-01/ECE-TRANS-WP.29-2024-90e_1.pdf) — accessed 2026-12-26.
6. `[R6]` European Union, [UN Regulation No. 155 [2025/5] — CSMS](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) — accessed 2026-12-26.
7. `[R7]` ISO, [ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4)](https://www.iso.org/standard/87962.html) — accessed 2026-12-26.
8. `[R8]` AUTOSAR, [Adaptive Platform R24-11 — Specification of Diagnostics](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_Diagnostics.pdf), [Specification of Update and Configuration Management](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) — accessed 2026-12-26.
9. `[R9]` UNECE, [UN Regulation No. 156 01 series — WP.29-2025-142 (in force 2026-06-04, RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, Annex 1 OBD readability)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), [R156 base text](https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf) — accessed 2026-12-26.
10. `[R10]` ISO, [ISO 15008:2017 — Road vehicles, ergonomic aspects of transport information and control systems, specifications and test procedures for in-vehicle visual presentation](https://www.iso.org/standard/62784.html?browse=tc) — accessed 2026-12-26.
11. `[R11]` ISO, [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/77490.html) — accessed 2026-12-26.
12. `[R12]` ISO, [ISO 15005:2017 — Dialogue management principles and compliance procedures](https://www.iso.org/standard/69238.html?browse=tc), [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) and [Amd 1:2026](https://www.iso.org/standard/87920.html) (charging scope note only) — accessed 2026-12-26.

