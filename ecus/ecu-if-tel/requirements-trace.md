# ECU-IF-TEL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-tel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md).

## 3. Mandatory requirement catalogue (all 8 types, 37 rows)

All engineering numbers not quoted from a cited primary standard are marked *(illustrative)* or *(assumption)*. Reference tags `[R1]`–`[R8]` resolve to URL citations with `accessed 2026-12-26` in `## References`.

### 3.1 Functional requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `FR-TEL-001` | On KL30 wake, `ECU-IF-TEL` shall boot the modem stack, verify HSM/eUICC presence, register on at least one authorised PLMN and publish only allowlisted SOME/IP services | `UC-TEL-001`; catalogue `SHARED` placement; [R1] registration logic | ATP boot matrix across the three variants with service-offer audit | `ECU-IF-TEL`, `ECU-NW-CGW` |
| `FR-TEL-002` | The unit shall establish a mutually authenticated TLS 1.3 tunnel to the back-end, relay telemetry/DID requests and quarantine unauthenticated payloads | `UC-TEL-002`; UN R155 back-end threat controls [R3]; ISO/SAE 21434 Clause 15 TARA [R5] | STP invalid-certificate, downgrade and replay penetration test | `ECU-IF-TEL`, `ECU-SY-SEC` |
| `FR-TEL-003` | On automatic SRS trigger or manual SOS press, the unit shall transmit the UN R144 Annex 12 Table 11 MSD (10 element fields) and establish bidirectional audio, with a visual fault indication if unavailable | UN R144 Parts Ia/Ib/II/III and Annex 12 Table 11 [R4]; D5 `FR-IF-003` | ATP network-simulator MSD field check plus post-impact sled functional check [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-IC` |
| `FR-TEL-004` | The unit shall authorise PC5 LTE/NR and Uu V2X radio resources from serving-cell SIB or ME/UICC provisioning, expose path quality to `ECU-AD-V2X`, and suppress PC5 transmission when unauthorised | 3GPP TS 23.287 clauses 4.1 / 5.1.2 / 5.2.1 [R1]; D5 `IF-IF-004` | STP serving-cell, out-of-coverage and unauthorised-frequency injection | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `FR-TEL-005` | For NR PC5 unicast, the unit shall manage long-term credentials, `KNRP`, `KNRP-sess`, `NRPIK` and `NRPEK` and enforce the provisioned signalling/user-plane security policy | 3GPP TS 33.536 clauses 5.3.2 / 5.3.3.1 [R2] | STP REQUIRED/PREFERRED/NOT NEEDED policy matrix and replay test [R2] | `ECU-IF-TEL`, `ECU-SY-PKI` |
| `FR-TEL-006` | The unit shall isolate cabin Wi-Fi hotspot traffic in a guest VLAN with WPA3 and no route to the safety bus, with cellular/Wi-Fi coexistence arbitration *(assumption)* | `UC-TEL-006`; UN R155 separation and firewall expectations [R3] | STP rogue-AP, VLAN-escape and concurrent-TX coexistence test | `ECU-IF-TEL`, `ECU-IF-WIFI` |

### 3.2 Performance / timing requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `PERF-TEL-001` | Modem PLMN attach and allowlisted SOME/IP-SD service offer shall complete within 3 s *(illustrative)* from KL30 stable power; service takeover after `HPC-CENTRAL` restart within 100-500 ms *(illustrative)* | D5 `PERF-IF-003` baseline *(illustrative)* | STP cold-start and restart timing trace | `ECU-IF-TEL`, `ECU-NW-CGW` |
| `PERF-TEL-002` | SRS-to-eCall trigger recognition shall complete within 50 ms *(illustrative)*; MSD generation and first PSAP data transmission within 10 s *(assumption)* of trigger under network availability; IMS emergency session takes precedence over PC5 V2X [R1] | [R1] clause 5.2.1 IMS priority; numeric budget *(illustrative / assumption)* | STP fault-injection latency campaign and IMS/PC5 contention test | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `PERF-TEL-003` | GNSS position fallback to last-known position with `position_can_be_trusted = false` *(assumption encoding of UN R144 Annex 12 field)* shall occur within 1 s *(illustrative)* of GNSS loss | UN R144 Annex 12 Table 11 "Position can be trusted" [R4] | STP GNSS-denied replay and MSD confidence-bit check | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `PERF-TEL-004` | Security-event log write to `ECU-SY-SOC` shall complete within 500 ms *(illustrative)* and survive abrupt power loss via atomic record commit *(assumption)* | UN R155 forensic data capability [R3] | STP power-cut during log write and log-integrity check | `ECU-IF-TEL`, `ECU-SY-SOC` |

### 3.3 Safety requirements (ISO 26262 / regulatory availability)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SAF-TEL-001` | Safety Goal `SG-D5-001` *(illustrative ASIL-B)*: mandatory driver warning and emergency-call availability shall not be lost due to telematics relay faults; eCall components shall remain operational after impact [R4] | ISO 26262:2018 HARA/Safety Goal; UN R144 para 7.7 / 35.10 [R4]; D5 `SAF-IF-001` / `SAF-IF-005` | ATP+STP HIL fault-injection campaign and Annex 9 / Annex 11 impact verification [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-IF-IC` |
| `SAF-TEL-002` | `srs_crash`, `sos_trig`, `ecall_state` and `power_mode` signals shall carry CRC, rolling counter and deadline supervision *(illustrative CRC-8 / 4-bit counter)*; invalid frames shall latch a Dem event and hold the defined safe state | ISO 26262 Part 6 E2E practice; D5 `SAF-IF-002` | STP CRC/counter/deadline fault injection on CAN FD and SOME/IP | `ECU-IF-TEL`, `ECU-CH-SRS`, `ECU-EN-PWR` |
| `SAF-TEL-003` | Under low-voltage load shedding, eCall and its backup supply shall be retained last *(assumption order)* and shall sustain 5 min voice + 60 min call-back idle + 5 min voice [R4] | UN R144 para 7.6.1 / 26.7 / 35.9.1 [R4]; D5 `SAF-IF-005` | STP supply dip, shed-sequence trace and backup-power hold-up test [R4] | `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-EN-PWR` |
| `SAF-TEL-004` | Freedom from interference shall be demonstrated between QM hotspot/media traffic and the ASIL-B *(illustrative)* relay/eCall supervision path through budgeted CPU/RAM/Ethernet queues and IOMPU/partition isolation *(illustrative budget)* | ISO 26262:2018 Part 6 Annex D/E FFI; D5 `SAF-IF-004` | STP resource-starvation and DMA/IOMPU violation test | `ECU-IF-TEL`, `ECU-IF-WIFI` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `SEC-TEL-001` | External back-end channels shall use mutual TLS 1.3 with certificate pinning; TARA shall cover IMSI catching, rogue base station, back-end spoofing and data breach [R3][R5] | UN R155 Annex 5 Part A 4.3.1 / Part C M1-M5 [R3]; ISO/SAE 21434 Clause 15 [R5]; D5 `SEC-IF-001` | STP rogue-base-station and invalid-certificate penetration test | `ECU-IF-TEL`, `ECU-SY-SOC` |
| `SEC-TEL-002` | PC5 unicast long-term credentials, `KNRP`, `KNRP-sess`, `NRPIK` and `NRPEK` shall reside in HSM/secure element with non-extractable key handles; REQUIRED policy shall reject NULL integrity/confidentiality and replayed PDCP COUNT [R2] | 3GPP TS 33.536 clause 5.3.2 / 5.3.3.1 [R2]; UN R155 key-storage mitigation [R3] | STP HSM tamper, NULL-algorithm downgrade and COUNT-replay test [R2] | `ECU-IF-TEL`, `ECU-SY-PKI` |
| `SEC-TEL-003` | Backbone traffic shall be MACsec protected with VLAN separation; SOME/IP-SD offers and back-end tunnels shall be restricted to a firewall allowlist enforced with `ECU-SY-SEC` | D5 `SEC-IF-002`; UN R155 [R3] | STP rogue SOME/IP-SD injection and MACsec key-rollover test | `ECU-IF-TEL`, `ECU-SY-SEC` |
| `SEC-TEL-004` | Diagnostic writes shall require `0x29` authentication; security events shall be gPTP-stamped and forwarded for continual CSMS monitoring and forensic analysis | UN R155 para 7.2.2.4 / 7.3.7 [R3]; AUTOSAR AP DM authorization [R6] | STP unauthorised `0x2E` rejection and audit-log integrity test | `ECU-IF-TEL`, `ECU-SY-DEM`, `ECU-SY-SOC` |
| `SEC-TEL-005` | Modem/telematics A/B software images shall be authenticated by UCM with RXSWIN recording, resource check, validation and rollback to a known functional state | AUTOSAR AP UCM [R7]; UN R156 [R8] | STP signed/unsigned package, interrupted flash and rollback test | `ECU-IF-TEL`, `ECU-SY-UCM` |

### 3.5 Diagnostics requirements (UDS / DoIP / SOVD)

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `DIAG-TEL-001` | `ECU-IF-TEL` shall expose UDS ISO 14229-1 through a SoftwareCluster diagnostic server sharing DoIP ISO 13400-2 transport, and SOVD over HTTPS/TLS on the AP service tier | AUTOSAR AP SWS Diagnostics [R6]; D5 `DIAG-IF-001` | ITP+STP UDS/DoIP/SOVD conformance and addressing test | `ECU-IF-TEL`, `ECU-NW-DIAG` |
| `DIAG-TEL-002` | DTC memory shall store occurrence/ageing counters and gPTP-stamped snapshots of `power_mode`, `sim_state`, `tel_rssi` and `tls_session_state` *(illustrative snapshot set)* | D5 `DIAG-IF-002`; [R6] | ITP fault-latch, snapshot and ageing test | `ECU-IF-TEL`, `ECU-SY-DEM` |
| `DIAG-TEL-003` | Representative DTCs shall include `U0100`, `U2103`, `B1342`, `B22A1`, `U3000` and `B1291` *(illustrative OEM assignments)*, with DID `F190` VIN, `F195` software version and RXSWIN DID *(illustrative DID allocation)* | D5 `DIAG-IF-003`; UN R156 RXSWIN readability [R8] | STP DTC injection/readback and DID/RID test | `ECU-IF-TEL`, `ECU-SY-DEM` |
| `DIAG-TEL-004` | Routine Control `0x31` (eCall self-test, RF loopback, PC5 credential self-check) shall abort when eCall is active or drive state is unsafe *(assumption)*; `0x85` shall never suppress ASIL-B or UN R144 fault events | D5 `DIAG-IF-004`; [R6] session/security gating | STP routine-abort interlock and `0x85` safety-event retention test | `ECU-IF-TEL`, `ECU-IF-ECL` |

### 3.6 Configuration / variant requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `VAR-TEL-001` | `VAR-CEV-001` shall disable PC5 V2X relay context and dual-band hotspot while retaining 5G/LTE telematics, GNSS and eCall *(assumption)* | D5 `VAR-IF-001` | ATP variant-matrix BOM and service-offer audit | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `VAR-TEL-002` | `VAR-PSUV-001` shall enable NR PC5, Uu unicast, dual-band WPA3 hotspot and full fleet/telemetry service set *(assumption)* | D5 `VAR-IF-002`; [R1][R2] | ATP full-feature functional coverage run | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `VAR-TEL-003` | `VAR-CVAN-001` shall retain Uu fleet telematics and eCall with restricted PC5 profile and service-only Wi-Fi *(assumption)* | D5 `VAR-IF-003` | ATP variant service-allowlist check | `ECU-IF-TEL`, `ECU-SY-SEC` |
| `VAR-TEL-004` | Variant coding shall be written only under authenticated `0x2E` into dual-bank storage and bound to the vehicle RXSWIN record | UN R156 [R8]; [R6] | STP unauthorised-write rejection, power-cut during write and RXSWIN readback | `ECU-IF-TEL`, `ECU-SY-DEM` |

### 3.7 Interface requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `IF-TEL-001` | Vehicle service communication shall use SOME/IP + SOME/IP-SD over `ara::com` events/methods/fields with network byte order; signal-service translation and transport-fault handling shall apply where configured | D5 `IF-IF-001`; AUTOSAR AP R24-11 baseline | ITP SOME/IP-SD, byte-order and transport-fault test | `ECU-IF-TEL`, `ECU-NW-CGW` |
| `IF-TEL-002` | Safety-relevant `srs_crash`, `sos_trig`, `ecall_state`, `power_mode` shall be E2E protected on CAN FD gateway or safety-island I/O; GNSS/V2X position context (`gnss_pos`, `position_can_be_trusted`) shall carry confidence metadata | D5 `IF-IF-002`; [R4] Annex 12 Table 11 | ITP E2E golden vectors and confidence-tag test | `ECU-IF-TEL`, `ECU-CH-SRS`, `ECU-IF-ECL` |
| `IF-TEL-003` | Back-end telemetry and security events shall use TLS 1.3 with mutual X.509 authentication and gPTP timestamps; diagnostic transport shall be DoIP ISO 13400-2 or SOVD over HTTPS/TLS | [R3][R6]; D5 `SEC-IF-001` / `DIAG-IF-001` | ITP TLS handshake capture and gPTP timestamp validation | `ECU-IF-TEL`, `ECU-SY-SOC` |
| `IF-TEL-004` | The unit shall expose `v2x_link_quality`, `cam_relay` context, `pc5_rat_state` and `v2x_service_authorization` to `ECU-AD-V2X` over PC5/Uu path status without originating V2X safety messages | 3GPP TS 23.287 clauses 5.1.2 / 5.2.1 [R1]; D5 `IF-IF-004` | ITP contract check and negative origination test | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `IF-TEL-005` | PC5 unicast signalling shall carry `Key_Est_Info`, `KNRP ID` (32-bit), `KNRP-sess ID` (16-bit) and PDCP MAC/counter; integrity algorithms NIA0 / 128-NIA1 / 128-NIA2 and ciphering NEA0 / 128-NEA1 / 128-NEA2 shall be supported as specified | 3GPP TS 33.536 clauses 5.3.3.1.2.1 / 5.3.3.1.5 [R2] | ITP PC5-S/PC5-RRC/PC5-U conformance vectors [R2] | `ECU-IF-TEL`, `ECU-AD-V2X` |
| `IF-TEL-006` | Physical units and encoding shall be `dBm` for `tel_rssi`, `degC` for `modem_temp`, UTC epoch for MSD `time stamp`, decimal degrees for latitude/longitude, and big-endian multi-byte SOME/IP payloads *(assumption)* | D5 `IF-IF-005`; [R4] Annex 12 Table 11 | ITP signal-unit conformance and golden-vector test | `ECU-IF-TEL` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Requirement statement | Rationale / source | Acceptance verification | Trace to canonical IDs |
|---|---|---|---|---|
| `ENV-TEL-001` | Radio assemblies shall meet UN R10 EMC type approval and ISO 16750 / LV 124 load-dump and transient immunity | D5 `ENV-IF-001` (repository baseline) | STP EMC chamber and load-dump bench test | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `ENV-TEL-002` | eCall electronic components, connectors and mobile-network antenna shall remain operational after the prescribed impact test and be supported by the backup-power duty cycle | UN R144 para 7.7 / 35.10.1 / 35.9.1 [R4] | STP sled test plus Annex 11 MSD/HMI verification [R4] | `ECU-IF-TEL`, `ECU-IF-ECL` |
| `ENV-TEL-003` | Modem junction temperature limit 105 degC *(illustrative)* and RF PA derate above 90 degC *(illustrative)* shall be enforced by on-die sensors and eFuse coordination | D5 `ENV-IF-003` pattern *(illustrative)* | STP thermal-chamber derate and TX-power ramp test | `ECU-IF-TEL` |
| `ENV-TEL-004` | Quiescent eCall standby below 0.05 W *(assumption)*; cranking below 12 V *(illustrative)* shall shed Wi-Fi hotspot and non-safety telemetry while retaining eCall and cluster safety surfaces *(assumption order)* | D5 `ENV-IF-004`; [R4] power-supply performance | STP quiescent-current and crank-dip shed-sequence test | `ECU-IF-TEL`, `ECU-EN-PWR` |

---
