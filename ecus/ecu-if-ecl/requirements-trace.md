# ECU-IF-ECL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ecl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md).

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
