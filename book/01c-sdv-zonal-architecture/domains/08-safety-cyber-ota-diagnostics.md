# D8 — Safety, Cybersecurity, OTA & Diagnostics

**Level:** DOM / SYS.1 / SYS.2 / HWE  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) · [level-chain.md](../level-chain.md) · [vehicle-flows-and-sequence-diagrams.md](../vehicle-flows-and-sequence-diagrams.md)  
**Companion:** [07-zonal-gateways-and-hpc.md](./07-zonal-gateways-and-hpc.md) · [modules/07-ota-and-software-lifecycle.md](../modules/07-ota-and-software-lifecycle.md) · [modules/08-diagnostics-and-vehicle-health.md](../modules/08-diagnostics-and-vehicle-health.md) · [modules/09-security-isolation-and-trust.md](../modules/09-security-isolation-and-trust.md)  
**Standards:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [book/03b-networks/README.md](../../03b-networks/README.md)

---

## 1. Scope and requirement trace

This page covers the **12 canonical D8 entries** that provide cross-domain lifecycle, safety supervision, cybersecurity, diagnostics and health functions for the SDV four-zone architecture. D8 is the vertical control plane spanning `HPC-CENTRAL`, all `ZCU-*`, the safety island and the edge ECUs. It realises `DOM-SDV-004` (ISO 26262, ISO/SAE 21434, UNECE R155/R156, AUTOSAR CP/AP conventions), `SYS1-SDV-002` (safe state for single-zone, single-HPC and single-backbone loss), `SYS2-SDV-003` (central orchestration of power, energy/thermal, OTA, diagnostics and VHM), `NFR-SDV-004` (A/B slots and rollback within one power cycle), `SF-SDV-001`..`SF-SDV-004`, `SEC-SDV-001`..`SEC-SDV-003`, `ALG-SDV-004`, `IF-SDV-003`, `SWE2-SDV-001`, `SWE3-SDV-001`..`SWE3-SDV-003` and `SWE4-SDV-001`. Network paths align to `NET-TOPO-008` (DoIP), `NET-TOPO-009` (UDS), `NET-TOPO-014` (external diagnostic path), `NET-TOPO-015` (OTA distribution path) and `NET-TOPO-016` (coordinated sleep/wake) in [book/03b-networks/README.md](../../03b-networks/README.md).

The central design invariant is **separation of the safety plane from the update and security plane**: a compromised or failed OTA, PKI, SOC or diagnostic function must never be able to assert an actuator output directly, and an authentication failure must never bypass an ISO 26262 safe-state inhibit (`SEC-NET-106`, `SF-SDV-002`). Conversely, a safety fault must be latched in tamper-evident storage and reported through diagnostics and VHM for field analysis.

## 2. Per-ECU canonical coverage (12 D8 IDs)

| Canonical ID | Canonical name and host | Primary inputs | Primary outputs and services | SoC / platform *(illustrative)* | Stack | Safety / security *(illustrative)* | Gate / placement |
|---|---|---|---|---|---|---|---|
| `ECU-SY-OTA` | OTA Update ECU / Campaign Orchestrator · `HPC-CENTRAL` | Backend campaign manifest, TCU download stream, VHM health, battery/parking/zone state | Signed package distribution, campaign gating, rollback decision, progress telemetry | HPC partition plus HSM | UCM, A/B, TLS 1.3, DoIP | ASIL-B / SEC | G3; HPC |
| `ECU-SY-VHM` | Vehicle Health Monitoring ECU · `HPC-CENTRAL` | Dem events from ZCUs/HPCs/edge ECUs, EDR snapshots, thermal and 12V health, mileage | Degradation indexing, predictive-maintenance indicators, cloud TLS upload, workshop health report | HPC partition | SOME/IP, DDS, cloud TLS | QM / ASIL-B | G3; HPC |
| `ECU-SY-SEC` | Security / TARA & Intrusion Detection ECU · `HPC-CENTRAL` | Switch mirror taps, firewall rejects, DoIP activation logs, SecOC/MACsec counters, UDS auth failures | IDS/IPS alerts, security incident classification, countermeasure requests, SOC event stream | S32G3 plus HSM | IDS/IPS, SecOC, MACsec | SEC | G3; HPC |
| `ECU-SY-HSM` | Hardware Security Module / Key Management ECU · `HPC-CENTRAL` + `ZCU-*` | Key provisioning requests, secure-boot measurements, signature verification requests, SecOC freshness sync | Asymmetric signature verify/sign, key derivation, secure storage, MAC generation/verify, rollback counters | HSM / secure element per host | PKCS#11-like API, Secure Boot, SHE | SEC | G3 + G4; SHARED |
| `ECU-SY-SAFE` | Safety Supervisor / Watchdog & Fail-Safe ECU · `SAFETY-ISLAND` | ZCU/HPC heartbeats, eFuse status, bus-guardian plausibility, brake/steer/HV status | Independent safe-state gate, hardware watchdog resets, minimal-risk-manoeuvre trigger, EDR latch request | AURIX TC4x lockstep | CAN FD, direct safe-state I/O | ASIL-D | G1 + G4; EDGE (SAFETY-ISLAND) |
| `ECU-SY-DCM` | Diagnostics Communication Manager vECU · `HPC-CENTRAL` + `ZCU-*` | DoIP/UDS requests from `ECU-NW-DIAG`, OBD requests, session timers | UDS session and security-level state machine, service dispatch, NRC generation, programming-session gating | AUTOSAR CP/AP partition | UDS ISO 14229, DoIP ISO 13400, ISO-TP | ASIL-B | G3 + G4; SHARED |
| `ECU-SY-DEM` | Diagnostic Event Manager vECU · `ZCU-*` / `HPC-*` | SWC fault reports, E2E/Monitored Physical Quantity errors, bus-off and timeout events | DTC/DFC storage, fault maturity/debounce, freeze-frame snapshot, healing, MIL/warning delegation | AUTOSAR CP/AP partition | Dem / DTC / DFC, UDS `0x19` | ASIL-B | G3 + G4; SHARED |
| `ECU-SY-EDR` | Vehicle Data Recorder / Event Data Recorder · `SAFETY-ISLAND` | Pre-crash and pre-fault circular buffer, safety supervisor latch, crash pulse, actuator commands | Tamper-evident crash/fault record, read-only retrieval via secured diagnostic session | AURIX plus tamper-proof flash | CAN FD, secured storage | ASIL-D / SEC | G1 + G4; EDGE (SAFETY-ISLAND) |
| `ECU-SY-SOC` | Security Operations Centre Interface vECU · `HPC-CENTRAL` | `ECU-SY-SEC` alerts, `ECU-SY-VHM` security summaries, telemetry metadata | Mutual-TLS SIEM upload, incident correlation, takedown and campaign feedback, evidence export | HPC partition | TLS 1.3, SIEM upload, IDS | SEC | G3; HPC |
| `ECU-SY-PKI` | Certificate / PKI Provisioning vECU · `HPC-CENTRAL` | Backend CSR and certificate responses, HSM key handles, VIN and type-approval identity | X.509 certificate enrolment and renewal, certificate revocation handling, key-rotation scheduling | HSM-backed HPC partition | X.509, TLS, UN R155/R156 | SEC | G3; HPC |
| `ECU-SY-BOOT` | Firmware / Bootloader Orchestrator vECU · `HPC-*` + `ZCU-*` | A/B slot headers, HSM signature check, rollback counter, UCM activation flag | Secure boot chain-of-trust, slot activation, anti-rollback verification, golden-image fallback | Secure bootloader per host | Signed A/B, rollback, HSM | ASIL-B / SEC | G3 + G4; SHARED |
| `ECU-SY-UCM` | Update & Configuration Manager · `HPC-CENTRAL` | Campaign packages, manifests, vehicle-state gates, HSM verification results | A/B slot installation coordination, activation commit, rollback command, variant-coding integrity | AUTOSAR AP partition | UCM, manifest, signed packages | ASIL-B / SEC | G3; HPC |

**Input provenance:** `ECU-SY-OTA` derives from `USER-57` and `ECU-SY-VHM` from `USER-58`; `ECU-SY-DEM` and `ECU-SY-EDR` also resolve `USER-58` sub-functions. `ECU-SY-SEC` and `ECU-SY-HSM` resolve `USER-56`, and `ECU-SY-DCM`, `ECU-SY-SOC`, `ECU-SY-PKI`, `ECU-SY-BOOT`, `ECU-SY-UCM`, `ECU-SY-SAFE` are derived additions required for UNECE R155/R156 and fail-operational supervision ([user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) section 4). Gate paths match [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) section 4; SoC class and stack per [ecu-master-catalogue.md](../ecu-master-catalogue.md).

### 2.1 Per-ECU components, security, OTA/diagnostics, failure mode and safe state

All 12 D8 canonical IDs are covered row by row; components, timings and DTC examples are *(illustrative)* / *(assumption)* pending OEM HARA/TARA and diagnostics authority sign-off.

| Canonical ID | Core components *(illustrative)* | Security / safety controls | OTA / diagnostics role | Failure mode and detection | Safe state and recovery |
|---|---|---|---|---|---|
| `ECU-SY-OTA` | HPC partition, TLS client, campaign state machine, signed manifest store | TLS 1.3 backend auth, signed manifest, no direct actuator interface | Campaign download, precondition gating, rollback decision, VHM progress report | Signature/battery/thermal gate fail, backend timeout | Active slot untouched, campaign deferred or aborted; retry after conditions restore |
| `ECU-SY-VHM` | HPC partition, health model, degradation index, cloud TLS client | Mutual TLS, data minimisation, signed telemetry | Aggregated Dem/EDR health report, workshop and cloud upload | Heartbeat loss at `HPC-CENTRAL`, NVM health record CRC fault | No safety effect; ZCU caches local health; restart VHM partition |
| `ECU-SY-SEC` | S32G3 + HSM, switch mirror/tap interface, IDS/IPS rules DB | HSM-backed rule integrity, anomaly scoring, VLAN quarantine request | IDS alert and security event record to `ECU-SY-SOC` | Sensor tap loss, self-check fault, key/counter anomaly | Fail-closed external writes; safety allowlist unaffected; restore signed ruleset |
| `ECU-SY-HSM` | HSM/secure element per HPC/ZCU/CGW, TRNG, monotonic counters, secure keystore | Hardware key isolation, secure boot measurement, anti-rollback | Signature verification for OTA/boot, SecOC freshness/MAC, key rotation | Counter regression, signature verify fail, HSM health fault | Reject package/key; block downgrade; re-provision via PKI |
| `ECU-SY-SAFE` | AURIX TC4x lockstep, independent supply/clock, hard-wired safe-state drivers, windowed watchdog | Dual-inverted storage, program-flow monitor, SecOC on safety CAN FD | Supervisor health and safe-state latch; `Dem`/EDR trigger request | Lockstep mismatch, heartbeat 3-miss / 60 ms *(illustrative)*, eFuse trip | Independent safe-state gate asserts braking/steering/HV inhibit (`<= 20 ms` *(illustrative)*); restart supervisor with EDR evidence |
| `ECU-SY-DCM` | AUTOSAR DCM per HPC/ZCU, UDS session/security-level FSM, NRC table | `0x29` Authentication preferred over `0x27`, P2/P2* timing, standstill/voltage gates | UDS service dispatch, `0x10 0x02`/`0x28`/`0x85` programming-session control | Session timeout, unauthorised `0x2E`/`0x2F`, routing activation flood | Return NRC `0x33`/`0x34`; deny privileged writes; read-only diagnostics |
| `ECU-SY-DEM` | AUTOSAR Dem per HPC/ZCU, fault detection counter, NVM DTC/DFC store, freeze frame | HSM-backed event integrity where applicable, maturity/healing counters | DTC/DFC storage, UDS `0x19` read, freeze frame, receiver-side `U0140-87` (FTB 0x87) | NVM CRC failure, event storm, debounce overflow | Preserve last-known-good DTC set; suspend non-safety DTC storage during programming; restore CRC-checked config |
| `ECU-SY-EDR` | AURIX + tamper-evident write-once flash/FRAM, circular pre-fault buffer, crash pulse I/F | Authenticated write-once evidence region, StbM timestamp | Crash/fault snapshot read-only retrieval in secured session | Storage write verify/CRC fail, latch trigger loss | Flag evidence degradation to VHM/Dem; no actuator effect; workshop storage replacement |
| `ECU-SY-SOC` | HPC partition, mutual-TLS SIEM client, event buffer | Certificate-pinned TLS 1.3, event signing, sync-status metadata | mTLS incident upload, evidence export, takedown feedback | Backend link loss, certificate expiry | Queue timestamped events locally; store-and-forward on restore; no OTA activation |
| `ECU-SY-PKI` | HSM-backed certificate store, X.509 enrolment client, revocation list | HSM-protected private keys, UN R155/R156 lifecycle, key rotation | Certificate enrolment/renewal/revocation, key-rotation scheduling | Revoked/expired certificate, CSR failure, clock invalid | Reject revoked identity; continue with last valid key if unexpired; re-enrol after timebase valid |
| `ECU-SY-BOOT` | Secure bootloader partition per HPC/ZCU, slot header parser, golden image | Signature + monotonic anti-rollback check, measured boot | A/B slot activation, boot confirmation, golden fallback on rollback | Invalid slot signature, boot confirmation timeout, counter regression | Restore known-good A slot within one power cycle *(illustrative: <= 120 s)*; latch Dem/EDR |
| `ECU-SY-UCM` | AUTOSAR AP UCM partition, manifest parser, A/B slot manager | Signed manifest, HSM verification, variant-coding integrity | Slot install/commit coordination, rollback command, activation flag | Manifest incompatibility, slot write integrity error, interrupted programming | Abort or roll back to active slot; restore `0x85 01`/`0x28 01`; report campaign failure in VHM |

### 2.2 Variant superset mapping

The 12 D8 IDs form the **vertical control-plane superset** of [ecu-master-catalogue.md](../ecu-master-catalogue.md); per-variant content is selected from [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) *(assumption pending variant CSMS/SUMS freeze)*.

| D8 canonical ID | `VAR-CEV-001` compact EV | `VAR-PSUV-001` premium SUV | `VAR-CVAN-001` commercial van | Baseline / variant note |
|---|---|---|---|---|
| `ECU-SY-SAFE`, `ECU-SY-EDR` | Included | Included | Included | G1+G4 safety island mandatory in every variant |
| `ECU-SY-DCM`, `ECU-SY-DEM` | Included | Included | Included (fleet readout emphasis) | Distributed AUTOSAR CP/AP vECU modules, not extra boxes |
| `ECU-SY-HSM`, `ECU-SY-BOOT` | Included per HPC/ZCU host | Included per HPC/ZCU host | Included per HPC/ZCU host | Shared G3+G4 trust anchor across all hosts |
| `ECU-SY-OTA`, `ECU-SY-UCM` | Included (powertrain/body campaigns) | Included (full HPC/ZCU campaigns) | Reduced (fleet campaign scope) *(assumption)* | A/B slots and rollback within one power cycle in all variants |
| `ECU-SY-SEC`, `ECU-SY-PKI`, `ECU-SY-SOC` | Included (reduced IDS ruleset) *(assumption)* | Included (full IDS/SIEM) | Included (fleet security logging) | UNECE R155/R156 obligations apply per market |
| `ECU-SY-VHM` | Included | Included (predictive maintenance) | Included (uptime and service scheduling) | Consumes Dem/EDR snapshots from all variants |

## 3. Security, OTA and diagnostic lifecycle architecture

```mermaid
flowchart TD
  BACKEND["OEM backend and PKI authority"] --> TCU["ECU-IF-TEL secured connectivity gateway"]
  TCU --> OTA["ECU-SY-OTA campaign orchestrator"]
  OTA --> GATES{"Preconditions: signature battery parking zone health and A slot free"}
  GATES -- "No" --> DEFER["Defer campaign and report VHM status"]
  GATES -- "Yes" --> HSM["ECU-SY-HSM signature and anti-rollback verification"]
  HSM -- "Invalid" --> ABORT["Abort campaign and log security event"]
  HSM -- "Valid" --> UCM["ECU-SY-UCM install to inactive B slot"]
  UCM --> BOOT["ECU-SY-BOOT activates B slot on reboot"]
  BOOT --> VERIFY["Boot confirmation and heartbeat check"]
  VERIFY -- "Pass" --> COMMIT["Commit B as active and update A as inactive"]
  VERIFY -- "Fail" --> ROLL["Rollback to known-good A slot"]
  ROLL --> EDR["Latch evidence in ECU-SY-EDR and Dem event"]
  COMMIT --> VHM["ECU-SY-VHM health and campaign report"]
  VHM --> SOC["ECU-SY-SOC and ECU-SY-SEC telemetry"]
  DIAG["Workshop tester DoIP"] --> DCM["ECU-SY-DCM session and auth"]
  DCM --> DEM["ECU-SY-DEM DTC and freeze frame"]
  DCM --> EDGE["Edge ECU via ZCU gateway"]
  SEC["ECU-SY-SEC IDS and ECU-NW-FW"] --> HSM
  SEC --> SOC
```

This flow realises `ALG-SDV-004`, `SEC-SDV-001`, `SEC-SDV-003` and `NFR-SDV-004`. Every HPC and ZCU maintains two independently verifiable software slots; the inactive slot is written while the active slot keeps running the vehicle, and a failed boot confirmation automatically restores the previous signed slot within one power cycle *(illustrative: <= 120 s including boot)*.

## 4. Component and BOM inventory

| Assembly | Hardware / software components | Quantity *(assumption)* | Notes |
|---|---|---|---|
| `ECU-SY-SAFE` safety supervisor | AURIX TC4x lockstep MCU, independent supply and clock, hard-wired safe-state output drivers, CAN FD transceiver, dedicated watchdog | 1 | Independent of `HPC-CENTRAL` power domain per `HWE-SDV-002` |
| `ECU-SY-EDR` recorder | AURIX MCU, tamper-evident flash or FRAM, acceleration/crash interface, authenticated log region | 1 | Co-located on safety island, write-once evidence region |
| `ECU-SY-HSM` | HSM or secure element per HPC/ZCU/CGW, true random generator, monotonic anti-rollback counters, secure key storage | 1 per security host | Shared logical vECU across `HPC-CENTRAL` and `ZCU-*` |
| `ECU-SY-OTA` / `ECU-SY-UCM` | HPC partition, A/B UFS/eMMC slots, signed manifest store, TLS client, campaign state machine | 1 | Managed by AUTOSAR AP UCM |
| `ECU-SY-SEC` / `ECU-NW-FW` | S32G3 with HSM, switch mirror/tap interface, rule and IDS signature database | 1 | IDS/IPS engine plus deny-by-default firewall |
| `ECU-SY-PKI` / `ECU-SY-SOC` | HSM-backed certificate store, mutual-TLS client, event buffer with StbM/gPTP timestamp | 1 | R155 post-production monitoring interface |
| `ECU-SY-DCM` / `ECU-SY-DEM` / `ECU-SY-BOOT` | AUTOSAR CP/AP modules per host, CRC-protected DTC/slot configuration, secure bootloader partition | Per HPC/ZCU/edge host | Distributed vECU instances, not separate boxes |

## 5. Protocol and stack matrix

| D8 entry | Transport / network | Application / middleware | Security | Safety / diagnostic |
|---|---|---|---|---|
| `ECU-SY-OTA` | TLS 1.3 over TCU/backbone, SOME/IP status | AUTOSAR AP UCM client, campaign manifest | Signed package, HSM verify, anti-rollback | `NFR-SDV-004`, `ALG-SDV-004` |
| `ECU-SY-VHM` | SOME/IP, DDS telemetry, cloud TLS | Health model, degradation index, maintenance report | TLS mutual auth, data minimisation | `SYS2-SDV-003` |
| `ECU-SY-SEC` | Switch mirror, MACsec/SecOC counters, DoIP logs | IDS/IPS rules, anomaly scoring, incident state | HSM-backed rule integrity | `SEC-SDV-002`, `SEC-NET-101`..`105` |
| `ECU-SY-HSM` | Internal bus and HSM API, SecOC freshness broadcast | PKCS#11-like keystore, secure boot measurement | Hardware key isolation, monotonic counters | `SEC-SDV-001`, `SEC-SDV-002` |
| `ECU-SY-SAFE` | CAN FD safety channel, direct hard-wired I/O | Heartbeat supervision, windowed watchdog, dual-inverted state | SecOC on CAN FD where configured | `SF-SDV-001`..`004`, `NFR-SDV-001` |
| `ECU-SY-DCM` | DoIP ISO 13400, UDSonCAN ISO 14229-3, UDSonLIN ISO 14229-7, ISO-TP | AUTOSAR DCM, session/security-level state machine | `0x29` Authentication preferred over `0x27` | `IF-SDV-003`, `SEC-SDV-003` |
| `ECU-SY-DEM` | In-vehicle event bus, UDS `0x19` read | AUTOSAR Dem, DTC/DFC, freeze frame, fault healing | Event integrity via HSM-backed storage where applicable | `SWE3-SDV-001` |
| `ECU-SY-EDR` | CAN FD, crash pulse hard-wired | Circular pre-fault buffer, authenticated snapshot | Tamper-evident write-once flash | `SF-SDV-003`, `SWE3-SDV-001` |
| `ECU-SY-SOC` | Mutual TLS 1.3 to SIEM | Event correlation, evidence export | Certificate-pinned backend session | `SEC-SDV-003`, UN R155 |
| `ECU-SY-PKI` | X.509 enrolment over TLS | Certificate lifecycle, revocation, key rotation | HSM-protected private keys, UN R155/R156 | `SEC-SDV-001`..`003` |
| `ECU-SY-BOOT` | HSM bus, A/B slot metadata | Secure bootloader, measured boot, golden fallback | Signature and anti-rollback check | `NFR-SDV-004`, `SEC-SDV-001` |
| `ECU-SY-UCM` | SOME/IP, DoIP programming session | AUTOSAR AP UCM, manifest parser, activation commit | Signed manifest, HSM verification | `ALG-SDV-004`, `NET-TOPO-015` |

## 6. OTA campaign state machine and operating conditions

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> PRECHECK: Signed campaign manifest received from TCU
  PRECHECK --> DOWNLOAD: Signature battery parking zone health and slot gates pass
  PRECHECK --> DEFERRED: Gate failed or vehicle not in safe campaign window
  DEFERRED --> PRECHECK: Conditions restored and campaign still valid
  DOWNLOAD --> VERIFY: Inactive slot image fully staged
  VERIFY --> INSTALL: HSM signature and anti-rollback pass
  VERIFY --> FAILED_SAFE: Signature or rollback counter invalid
  INSTALL --> ACTIVATE_PENDING: UCM commit record written with rollback counter
  ACTIVATE_PENDING --> BOOT_CONFIRM: Controlled reboot into new slot
  BOOT_CONFIRM --> CONFIRMED: Heartbeats Dem and boot confirmation pass
  BOOT_CONFIRM --> ROLLBACK: Boot confirmation timeout or safety fault
  ROLLBACK --> RECOVERED: Known-good slot active and evidence latched
  CONFIRMED --> IDLE: Active slot flipped and old slot freed
  RECOVERED --> IDLE: Campaign marked failed in VHM
  FAILED_SAFE --> IDLE: Security event uploaded and campaign rejected
```

| State | Entry gate | Authoritative actor | Exit condition |
|---|---|---|---|
| `IDLE` | No active campaign | `ECU-SY-OTA` | Valid signed manifest |
| `PRECHECK` | Signature verified; battery state of charge above campaign floor *(illustrative: 30 percent)*; standstill; parking brake applied; all ZCU healthy; inactive slot present | `ECU-SY-UCM`, `ECU-SY-VHM` | All gates pass or campaign deferred |
| `DOWNLOAD` | Encrypted transport active; package chunks CRC-checked; A/B active slot untouched | `ECU-SY-OTA`, `ECU-IF-TEL` | Full image staged |
| `VERIFY` | HSM validates signature chain, manifest compatibility and anti-rollback monotonic counter | `ECU-SY-HSM` | Verified or `FAILED_SAFE` |
| `INSTALL` | Programming session `0x10 0x02`, `0x28` CommunicationControl, `0x85 02` DTC suspension on affected ECUs | `ECU-SY-UCM`, `ECU-SY-DCM` | Slot written and integrity checked |
| `ACTIVATE_PENDING` | Commit flag and rollback counter stored; `0x85 01` / `0x28 01` restored | `ECU-SY-BOOT`, `ECU-SY-UCM` | Controlled reboot |
| `BOOT_CONFIRM` | Secure boot chain verified; new image heartbeats and safety supervisor checks pass within window *(illustrative: <= 120 s including boot)* | `ECU-SY-BOOT`, `ECU-SY-SAFE` | Confirmation or rollback |
| `ROLLBACK` | Boot failure, heartbeat loss or `ECU-SY-SAFE` fault during confirmation | `ECU-SY-BOOT` | Known-good slot active; Dem/EDR evidence latched |

Campaign timing and power conditions follow UNECE R156 and ISO 24089: the update cannot run while a safety-relevant fault is active, cannot remove the ability to perform a safe stop, and must preserve the vehicle's ability to recover without a workshop tool.

## 7. Security incident, SecOC and key rotation sequence

```mermaid
sequenceDiagram
  participant SW as ECU-NW-SW and ECU-NW-FW
  participant SEC as ECU-SY-SEC IDS
  participant HSM as ECU-SY-HSM
  participant PKI as ECU-SY-PKI
  participant OTA as ECU-SY-OTA and UCM
  participant SOC as ECU-SY-SOC
  participant SAFE as ECU-SY-SAFE
  SW->>SEC: Spoofed CAN FD SecOC MAC and DoIP flood detected
  SEC->>SW: Token-bucket drop and VLAN quarantine request
  SEC->>SOC: Timestamped security event with sync status
  SOC->>SOC: Correlate with backend threat feed
  SOC->>PKI: Initiate key rotation and certificate renewal
  PKI->>HSM: Provision new key handle with monotonic counter
  HSM->>SW: Updated SecOC freshness and MACsec keyset
  HSM->>OTA: Reject any package signed by revoked key
  SEC->>SAFE: Request diagnostic write lock only no actuator assertion
  SAFE->>SAFE: Keep ISO 26262 safe-state inhibit independent
  SAFE->>SOC: Confirm safety plane unaffected
```

SecOC protects authenticity and freshness of designated CAN FD PDU groups against spoofing and replay, while E2E CRC/counter/DataID detects random faults; the two are complementary, not substitutes. `ECU-SY-PKI` schedules X.509 and symmetric-key rotation through the HSM monotonic counter so revoked keys cannot be reinstated by downgrade (`SEC-SDV-001`, `SEC-SDV-002`). No firewall drop, IDS alert or authentication failure may directly assert an actuator output: the security plane can only request a diagnostic lock or a safety-supervisor decision (`SEC-NET-106`).

## 8. Diagnostic routing and session flow

```mermaid
sequenceDiagram
  participant TST as Workshop tester
  participant DIAG as ECU-NW-DIAG
  participant CGW as ECU-NW-CGW
  participant DCM as ECU-SY-DCM
  participant ZCU as ZCU-FL
  participant DEM as ECU-SY-DEM
  participant TARGET as Edge ECU
  TST->>DIAG: DoIP Vehicle Announcement and Routing Activation 0x0005
  DIAG->>DCM: Logical-address allowlist and TLS check
  DCM-->>TST: Routing Activation Response positive
  TST->>DIAG: UDS 0x10 0x03 Extended Diagnostic Session
  DIAG->>CGW: Map target logical address and route
  CGW->>ZCU: ISO-TP UDSonCAN or UDSonLIN path
  ZCU->>TARGET: Wake sleeping target and forward UDS request
  TARGET-->>DCM: Positive response within P2 and P2 star budgets
  TST->>DIAG: UDS 0x2E or 0x2F privileged write or control
  DCM->>DCM: Require 0x29 Authentication plus standstill and voltage gates
  DCM-->>TST: NRC 0x33 or 0x34 if authorization denied
  TST->>DIAG: UDS 0x19 read DTC and freeze frame
  DIAG->>DEM: Collect target DTC snapshot via ZCU
  DEM-->>TST: DTC and environmental data
```

Diagnostic access control is specified in `IF-SDV-003` and `SEC-SDV-003`: DoIP base transport has no built-in authentication, so `ECU-NW-DIAG` and `ECU-SY-DCM` enforce routing-activation allowlists, session/security-level gates, `0x29` Authentication preferred over `0x27` SecurityAccess, and NRC `0x33`/`0x34`/`0x35`/`0x36`/`0x37` handling. Standstill (< 5 km/h *(illustrative)*) and voltage gates block write and actuator routines while driving. Receiver-side loss of expected upstream frames is logged locally as generic `U0140-87` (FTB 0x87) rather than attributed to the absent ECU; `ECU-SY-DEM` manages maturity, freeze frames and healing, while `ECU-SY-DCM` owns session timing.

## 9. Safety supervisor and EDR event flow

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FL
  participant HPC as HPC-CENTRAL
  participant ADAS as HPC-ADAS
  participant SAFE as ECU-SY-SAFE
  participant ACT as Safety island brake and steer ECU
  participant EDR as ECU-SY-EDR
  participant VHM as ECU-SY-VHM
  ZCU->>SAFE: ZoneHeartbeat and eFuse status every 20 ms illustrative
  HPC->>SAFE: Orchestration heartbeat and mode state
  ADAS->>SAFE: ADS supervision status and MRM request flag
  SAFE->>SAFE: Compare dual-inverted state and windowed watchdog
  SAFE--xZCU: Three missed heartbeats within 60 ms illustrative
  SAFE->>ACT: Assert independent safe-state gate if local path unavailable
  SAFE->>EDR: Latch pre-fault buffer and actuator snapshot
  EDR->>VHM: Tamper-evident event record with StbM timestamp
  VHM->>VHM: Degradation index update and workshop report
```

`ECU-SY-SAFE` implements `SF-SDV-003` and `SF-SDV-004`: on heartbeat timeout, eFuse trip or bus-guardian plausibility fault it commands safe state through hard-wired outputs with independent supply and clock (`HWE-SDV-002`), latches evidence in `ECU-SY-EDR`, and never relies exclusively on `HPC-CENTRAL` or the Ethernet backbone. Dual-inverted safety storage, lockstep cores or program-flow monitoring detect random hardware faults inside the supervisor itself *(illustrative implementation choice)*.

## 10. Power and thermal budgets

| D8 entry | Active power *(illustrative)* | Peak power *(illustrative)* | Retained sleep *(illustrative)* | Thermal path *(assumption)* | Notes |
|---|---:|---:|---:|---|---|
| `ECU-SY-SAFE` | 1.5–3 W | 5 W | <= 1 mA | Conduction on safety island board | Always powered when HV or motion possible |
| `ECU-SY-EDR` | 0.5–1.5 W | 3 W | <= 0.5 mA | Shared safety island conduction | Circular buffer retention |
| `ECU-SY-HSM` | 0.3–1 W per host | 2 W per host | <= 0.2 mA | On-host silicon | Integrated in HPC/ZCU/CGW packages |
| `ECU-SY-OTA` / `ECU-SY-UCM` | 3–6 W partition share | 10 W | <= 2 mA | Host cold plate | Download and hashing peaks |
| `ECU-SY-SEC` / `ECU-SY-PKI` / `ECU-SY-SOC` | 3–7 W combined | 12 W | <= 2 mA | Host cold plate | IDS and TLS peaks |
| `ECU-SY-DCM` / `ECU-SY-DEM` | 1–2 W combined | 3 W | Shared | Shared | Distributed AUTOSAR vECU modules |
| `ECU-SY-BOOT` | Shared with host | Shared | Shared | Shared | Runs only at boot and rollback |

During OTA campaign `DOWNLOAD` and `INSTALL`, additional host power *(illustrative: 5–15 W across active HPC and ZCU targets)* and unlocked storage capacity *(assumption: at least 2x active image size per A/B host)* must be reserved. Thermal throttling must not interrupt a programming session below the campaign power floor; campaign suspension on over-temperature is a calibration item *(assumption)*.

## 11. Safety mechanisms

| Safety goal / fault | Mechanism | Owner | ASIL / FTTI *(illustrative)* | Trace |
|---|---|---|---|---|
| Maintain safe stopping and steering under ZCU or HPC loss | Independent safety supervisor, hard-wired safe-state gate, local deterministic actuation | `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | ASIL-D / <= 20 ms | `SF-SDV-001`, `SF-SDV-002`, `NFR-SDV-001` |
| Detect supervisor internal random fault | Lockstep cores, program-flow monitoring, dual-inverted safety state, windowed watchdog | `ECU-SY-SAFE` | ASIL-D / <= 20 ms | `SF-SDV-004`, `SWE3-SDV-001` |
| Latch fault evidence for field analysis | Tamper-evident circular buffer triggered by safe-state gate, StbM timestamp | `ECU-SY-EDR` | ASIL-D | `SF-SDV-003`, `SWE3-SDV-003` |
| Undetected corrupted signal during diagnosis or update | E2E CRC/counter/DataID checked before any DCM action; safe default substitution | `ECU-SY-DCM`, `ECU-NW-CGW` | ASIL-B(D) / 100 ms | `IF-SDV-001`, `IF-SDV-002` |
| Loss of safe state due to update | A/B slots, signed bootloader chain, golden fallback, rollback within one power cycle | `ECU-SY-BOOT`, `ECU-SY-UCM` | ASIL-B / <= 120 s | `NFR-SDV-004`, `SEC-SDV-001` |
| Freedom from interference with QM security controls | Security controls may only lock diagnostics or isolate zones, never assert actuators | `ECU-SY-SEC`, `ECU-SY-SAFE` | ASIL-B(D) | `SEC-NET-106`, `HWE-SDV-003` |

## 12. Cybersecurity mechanisms and TARA summary

| Asset | Threat scenario *(TARA assumption)* | Treatment control | Owner | Trace |
|---|---|---|---|---|
| Software image and bootloader | Tampered firmware, downgrade or rollback attack | Signed A/B package, HSM verify, monotonic anti-rollback counter, secure boot | `ECU-SY-HSM`, `ECU-SY-BOOT`, `ECU-SY-UCM` | `SEC-SDV-001`, `NFR-SDV-004` |
| Backend update and certificate channel | Backend impersonation, MITM, revoked certificate reuse | TLS 1.3 mutual auth, X.509 lifecycle, revocation check, key rotation | `ECU-SY-PKI`, `ECU-SY-SOC` | `SEC-SDV-001`, UNECE R155/R156 |
| In-vehicle CAN FD and backbone | Spoofing, replay, flood and lateral movement | SecOC with freshness, MACsec/IPsec, deny-by-default firewall, 802.1Qci policing, IDS | `ECU-SY-SEC`, `ECU-NW-FW`, `ECU-SY-HSM` | `SEC-SDV-002`, `SEC-NET-101`..`105` |
| Diagnostic interface | Unauthorised write/actuator routine, privilege escalation | DoIP activation allowlist, `0x29` Authentication, standstill/voltage gates, NRC handling | `ECU-SY-DCM`, `ECU-NW-DIAG` | `SEC-SDV-003`, `IF-NET-005` |
| Health and forensic records | Log tampering or repudiation | HSM-backed integrity, tamper-evident EDR, StbM/gPTP timestamp and sync status, SIEM upload | `ECU-SY-EDR`, `ECU-SY-VHM`, `ECU-SY-SOC` | `SEC-NET-105`, UN R155 |
| Keys and configuration | Key extraction, routing-rule corruption | HSM isolated keystore, CRC-protected configuration with last-known-good fallback | `ECU-SY-HSM`, `ECU-NW-FW` | `SEC-NET-104` |

## 13. Diagnostics and DTC / DFC ownership

| D8 entry | Diagnostic responsibility | Typical event class *(illustrative)* |
|---|---|---|
| `ECU-SY-DCM` | Session, security level, service dispatch, NRC, P2/P2* supervision | `0x10`/`0x27`/`0x29` session and auth failures |
| `ECU-SY-DEM` | DTC/DFC storage, debounce/maturity, freeze frame, healing, UDS `0x19` | E2E loss, timeout, sensor plausibility, bus-off |
| `ECU-SY-EDR` | Write-once crash and pre-fault snapshot | Safety supervisor latch, collision pulse, safe-state assertion |
| `ECU-SY-OTA` / `ECU-SY-UCM` / `ECU-SY-BOOT` | Campaign status, slot verification, rollback reason | Signature failure, blocked activation, boot rollback |
| `ECU-SY-SEC` / `ECU-SY-PKI` / `ECU-SY-SOC` | Security event counter, key and certificate lifecycle | IDS alert, authentication flood, revoked certificate |
| `ECU-SY-SAFE` | Supervisor health and safe-state latching | Heartbeat watchdog trip, eFuse trip, degraded safety path |
| `ECU-SY-VHM` | Cross-ECU degradation index and workshop/cloud health report | Aggregated fault trends and maintenance indicators |

## 14. Failure modes and safe state

| Failure | Detection | Immediate reaction | Safe state | Recovery |
|---|---|---|---|---|
| OTA signature or anti-rollback failure | `ECU-SY-HSM` verification fail | Reject package, abort campaign, log security event to SOC | Active slot unchanged, vehicle continues normally | Backend re-signs with valid key and counter |
| Boot confirmation failure after A/B switch | `ECU-SY-BOOT` / `ECU-SY-SAFE` timeout | Roll back to known-good slot, latch Dem/EDR evidence | Known-good image active, safe state if boot fault persists | Campaign marked failed in VHM |
| `ECU-SY-SAFE` internal fault | Lockstep mismatch, program-flow or watchdog fault | Safety island asserts its own safe-state outputs | Braking/steering/HV safe path held by local ECUs | Replace or restart supervisor with EDR evidence |
| `ECU-SY-EDR` storage fault | Write verify and CRC failure | Flag evidence degradation to VHM and Dem | No actuator effect | Storage replacement in workshop |
| `ECU-SY-SEC` or `ECU-SY-PKI` compromise | HSM counter anomaly, certificate revocation, IDS self-check | Fail-closed external write access, revoke keys, isolate trust zone | Safety allowlist and safe-state inhibit unaffected | Key rotation and re-provisioning |
| `ECU-SY-DCM` or `ECU-SY-DEM` fault | Session timeout, storage CRC failure | Deny privileged diagnostic writes, preserve DTC last-known-good | Read-only diagnostics; no actuator assertion | Restore CRC-checked configuration |
| `ECU-SY-VHM` loss | Heartbeat from `HPC-CENTRAL` | Health telemetry cached locally at ZCUs | No safety effect; workshop diagnostics retained | Restart VHM partition |
| Backend/SOC link loss | Mutual TLS failure or timeout | Queue security events locally with timestamp and sync status | Vehicle operates normally; no OTA activation | Store-and-forward on link restore |

## 15. Use-case coverage

| Vehicle flow | D8 participation | Requirement trace |
|---|---|---|
| (a) Boot and wake-up / power modes | `ECU-SY-BOOT` secure boot chain, `ECU-SY-SAFE` watchdog, EDR retention | `SEC-SDV-001`, `SWE2-SDV-001` |
| (b) ADAS sensor-to-actuator and MRM | `ECU-SY-SAFE` supervision and EDR latch of MRM, `ECU-SY-DEM` DFC | `SYS2-SDV-002`, `SF-SDV-001`..`003` |
| (c) Zone failure and failover | Heartbeat supervision, Dem/EDR evidence, VHM degradation index | `SYS1-SDV-002`, `ALG-SDV-002` |
| (d) OTA campaign with A/B switching and rollback | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-HSM`, `ECU-SY-VHM` | `ALG-SDV-004`, `NFR-SDV-004`, `SEC-SDV-001` |
| (e) Diagnostic routing DoIP/UDS | `ECU-SY-DCM`, `ECU-SY-DEM`, `0x29` auth, `0x19` DTC read | `IF-SDV-003`, `SEC-SDV-003`, `NET-TOPO-014` |
| (f) Security incident / SecOC / key rotation | `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC`, `ECU-SY-EDR` | `SEC-SDV-002`, `SEC-SDV-003` |
| (g) Torque and energy arbitration | `ECU-SY-SAFE` supervises arbiter plausibility and inhibits unsafe torque | `ALG-SDV-003`, `SF-SDV-002` |
| (h) Thermal management arbitration | VHM thermal degradation indexing, Dem over-temperature events, OTA power gating | `SYS2-SDV-003`, `ALG-SDV-004` |

## 16. Open calibration items

- Confirm HSM family, certificate chain, key-rotation interval and SecOC freshness-value synchronisation scheme with the OEM CSMS and TARA team *(all intervals illustrative)*.
- Calibrate OTA preconditions: battery state-of-charge floor, ambient temperature window, parking and standstill gates, campaign timeout and boot-confirmation window *(illustrative values above)*.
- Confirm A/B storage partitioning, minimum free-space margin and rollback timing on each HPC and ZCU variant *(assumption)*.
- Agree DTC/DFC numbering, freeze-frame content, EDR trigger thresholds and retrieval authorisation policy with the OEM diagnostics authority; no new OEM-specific DTC is defined here.
- Calibrate heartbeat period, debounce counter and safe-state FTTI against the selected safety-island silicon and OEM HARA (`NFR-SDV-001`).
- Define SIEM event schema, timestamp sync-status semantics and evidence-retention duration for UNECE R155 post-production monitoring.

## Reality Cross-Check

- The 12 D8 entries are a **derived architecture-level superset** covering ISO 26262, ISO/SAE 21434, UNECE R155/R156 and ISO 24089 lifecycle obligations; no single ECU or firewall rule is claimed to be R155/R156 certified, since type approval applies to the vehicle type and manufacturer CSMS/SUMS.
- DoIP has no built-in authentication or encryption in its base transport; TLS and firewall capabilities are optional under ISO 13400-2:2025, so explicit enablement is assumed here and marked *(assumption)*.
- AUTOSAR DCM, Dem and UCM are platform-independent software modules instantiated across CP/AP hosts, not always discrete physical boxes; the 12 canonical IDs identify architectural functions and their hosting partitions.
- UNECE R156 **01 series of amendments** (in force 2026-06-04) introduces dedicated RXSWIN requirements (`7.1.1.3` per Regulation X type approval and `7.1.4` for registered vehicles with 2028/2030 transition); the RXSWIN DID gate, V-UCM / host UCM split and distributed `IdsM`/`IdsR` IDS pipeline here are reference implementations pending OEM SUMS/CSMS confirmation.
- UDS `0x27` SecurityAccess (seed/key) and ISO 14229-1:2020+ `0x29` Authentication (role-based, APCE/ACR) coexist: `0x29` is preferred for new high-security roles while `0x27` remains for backward-compatible fielded diagnostics *(assumption pending OEM diagnostic policy)*.
- All ASIL, FTTI, power, current, timing and storage figures are *(illustrative)* or *(assumption)* pending OEM HARA/TARA, timing analysis and thermal validation.

## References

1. ISO 26262:2018 (Road vehicles — Functional safety), Parts 3–6 — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
2. ISO/SAE 21434:2021 (Road vehicles — Cybersecurity engineering) — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
3. UNECE R155 (Cyber security and CSMS) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26.
4. UNECE R156 (Software update and SUMS) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
5. ISO 24089:2023 (Road vehicles — Software update engineering) — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
6. ISO 14229-1:2026 / 14229-2:2021 / 14229-3:2022 (UDS), ISO 13400-2:2025 / 13400-3:2016 (DoIP), ISO 15765-2:2024 (ISO-TP) — <https://www.iso.org/standard/76744.html>, <https://www.iso.org/standard/74846.html> — accessed 2026-12-26.
7. AUTOSAR Classic Platform DCM/Dem/SecOC and Adaptive Platform UCM R25-11 — <https://www.autosar.org/standards/> — accessed 2026-12-26.
8. IEEE 802.1AS-2025 (gPTP) and IEEE 802.1AE (MACsec) — <https://standards.ieee.org/ieee/802.1AS/> — accessed 2026-12-26.
9. Public silicon documentation: Infineon AURIX TC4x, NXP S32G3 and S32K3, hardware security module and secure element families — <https://www.infineon.com/>, <https://www.nxp.com/> — accessed 2026-12-26.
10. ITU-T X.1381 (03/2023) Security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
11. Repository baseline: [level-chain.md](../level-chain.md), [book/03b-networks/README.md](../../03b-networks/README.md), [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) — repository documents, 2026-12-26.

