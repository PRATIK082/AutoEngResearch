# Vehicle-Level Missing / Failure-Point Cross-Check — 153-Entry SDV Zonal Architecture

**Level:** SYS.1 / SYS.2 cross-domain audit (vehicle-level, not per-ECU self-certification)  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Agent:** A34  
**Baseline:** 153 canonical entries in [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [vehicle-flows-and-sequence-diagrams.md](../../01c-sdv-zonal-architecture/vehicle-flows-and-sequence-diagrams.md) and [level-chain.md](../../01c-sdv-zonal-architecture/level-chain.md)  
**Parent:** [audits/README.md](./README.md) · [book/01d-domain-ecu-vmodel/README.md](../README.md) · [01c audits/README.md](../../01c-sdv-zonal-architecture/audits/README.md)  
**Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md)  
**Evidence date:** 2026-12-26  

---

## 1. Scope

This audit cross-checks the **vehicle-level interaction fabric** of the 153-entry canonical superset (D1 powertrain, D2 chassis, D3 ADAS, D4 body, D5 cockpit/connectivity, D6 energy/thermal, D7 zonal/networking/HPC, D8 safety/cyber/OTA/diagnostics/health). Per-ECU dossiers are treated as *components of a coupled system*: the question is not whether one ECU has a fail-safe state, but whether a single fault, common-cause initiator or sequence of handoffs can still defeat a vehicle-level safety, security or availability goal.

In-scope failure-point families (14):

1. Cross-ECU handoffs (D1–D8 request, grant, arbitration and supervision paths).
2. Power-mode transitions and low-voltage recovery (12 V sag, crank dip, sleep/wake wake-source attribution).
3. Zone failover (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` loss, eFuse trip, bus-off, peer reassignment).
4. Shared HPC ASIL/QM coexistence, freedom from interference (FFI) and dependent failure analysis (DFA).
5. gPTP grandmaster loss, GNSS 1PPS plausibility fault and dual-domain hot standby.
6. TSN schedule overrun, 802.1Qbv/Qci misconfiguration and FRER elimination gaps.
7. E2E and SecOC freshness expiry, counter wrap and HSM freshness-value desynchronisation.
8. OTA A/B rollback, boot-confirmation timeout and UN R156 01-series RXSWIN preconditions.
9. Post-crash HV isolation and contactor opening under degraded 12 V.
10. Minimal-risk manoeuvre (MRM) fallback when compute, timebase or arbitration paths degrade.
11. DoIP / UDS / SOVD diagnostics routing, authentication and `0x85`/`0x28` restoration.
12. Cybersecurity zone breaches (boundary bypass, lateral movement, key/certificate compromise).
13. Thermal runaway propagation and warning-path survivability.
14. Supply and grounding single points of failure (common return, shared rail, single controller).

Out of scope: per-ECU SWC-level V-model gates, UI catalogue generation, variant-matrix rework and any edit to files outside this report. This report **owns exclusively** `book/01d-domain-ecu-vmodel/audits/vehicle-level-failure-point-audit.md`; no other repository file is modified, and no commit, push or merge is performed.

---

## 2. Method

**Evidence layer.** Canonical identifiers are taken verbatim from [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) and requirement anchors from [level-chain.md](../../01c-sdv-zonal-architecture/level-chain.md) (`SF-SDV-001..004`, `SYS1-SDV-001/002/004/005`, `SYS2-SDV-001..003`, `NFR-SDV-001..004`, `IF-SDV-001..004`, `ALG-SDV-001..004`, `SEC-SDV-001..003`, `HWE-SDV-001..004`). Interaction baselines are [vehicle-flows-and-sequence-diagrams.md](../../01c-sdv-zonal-architecture/vehicle-flows-and-sequence-diagrams.md) (flows (a)–(h)) and domain pages [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) and [08-safety-cyber-ota-diagnostics.md](../domains/08-safety-cyber-ota-diagnostics.md). Network topology evidence is in [book/03b-networks/README.md](../../03b-networks/README.md).

**Analysis procedure.**

1. Enumerate every vehicle-level handoff across D1–D8 and classify it as *safety*, *security*, *availability* or *regulatory*.
2. For each handoff, inject a single fault (loss, delay, corruption, replay, stale freshness, wrong mode, common-cause supply/clock/ground) and check the declared safe state against `SF-SDV-001..004` and `SYS1-SDV-002`.
3. Apply ISO 26262-9:2018 Clause 5.4.9 / Table 1 decomposition and Clause 6/7 coexistence and DFA rules: any two elements claimed independent must be checked for shared supply, clock, ground, HSM, switch plane, timebase or scheduler.
4. Apply ISO 21448:2022 SOTIF triggering conditions where functional insufficiencies (sensor/timebase degradation, ODD overreach) can create hazard without a component fault, and ISO/SAE 21434 / UN R155 [2025/5] for boundary and key-management failure.
5. Rate qualitative severity (S), likelihood (E) and detectability (D) as High / Medium / Low *(assumption — not an OEM HARA/TARA quantification)*; assign P0/P1/P2 remediation priority from the vehicle-level consequence, not from the ASIL of a single box.
6. Record residual gaps as concrete failure-mode IDs `VLP-001..VLP-028`, cross-referenced by canonical owner IDs.

```mermaid
flowchart TD
  IN["Single fault or common cause injected"] --> BR{"Coupled element boundary"}
  BR -->|"Power or ground"| PW["Shared LV rail, eFuse or return path"]
  BR -->|"Time or schedule"| TM["gPTP, Qbv or freshness counter"]
  BR -->|"Compute or partition"| CP["Shared HPC, hypervisor or HSM"]
  BR -->|"Boundary or service"| NW["ZCU, switch or DoIP / SOVD edge"]
  PW --> DF["Dependent failure initiator per ISO 26262-9 Clause 7"]
  TM --> DF
  CP --> DF
  NW --> DF
  DF --> CHK{"Safety goal violated?"}
  CHK -->|"Yes"| P0["P0: independence or safe-state gap"]
  CHK -->|"Mitigated"| RES["Documented safe state and evidence gate"]
  RES --> ACC["Acceptance checklist sign-off"]
```

**Guardrail on numeric thresholds.** Any timing, current, temperature, resistance or counter window quoted below is *(illustrative)* or *(assumption)* pending OEM HARA/TARA, FMEDA/DFA, timing analysis and type-approval test evidence; primary regulatory thresholds (for example 5 min egress warning and 100 ohm/Volt isolation) are cited with their source.

---

## 3. Failure-Mode Register

Severity / likelihood / detection ratings are qualitative *(assumption)*. `Owner IDs` are canonical catalogue identifiers. `Anchor` cites the governing primary standard, regulation or repository requirement.

| ID | Failure mode and cross-ECU trigger | Severity | Likelihood | Detection | Owner canonical IDs | Mitigation / safe state | Standard anchor |
|---|---|---|---|---|---|---|---|
| `VLP-001` | **Cross-ECU torque arbitration split-brain:** `HPC-CENTRAL` and `HPC-ADAS` issue divergent accel/decel requests while `ECU-PT-VCU` sees stale `ALG-SDV-003` priority table after a zone reset | High | Medium | Medium | `ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-CH-BBW`, `HPC-CENTRAL`, `HPC-ADAS` | Local `ECU-PT-VCU` arbiter ignores stale E2E requests, substitutes zero torque; `ECU-SY-SAFE` asserts drive inhibit and requests deceleration via `ECU-CH-BBW` | ISO 26262-9:2018 Cl. 5.4.9 / Table 1; `ALG-SDV-003`, `SYS1-SDV-002` |
| `VLP-002` | **Cross-domain braking / propulsion handoff drop:** `ECU-CH-BBW` command from `ECU-AD-CTRL` crosses zone gateway after `ZCU-FR` loss and is delayed beyond FTTI *(illustrative: 20 ms)* | High | Medium | Low | `ECU-AD-CTRL`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ZCU-FR`, `ECU-SY-SAFE` | Direct ASIL-D safety channel on safety island bypasses ZCU; `ECU-CH-BBW-RED` takes over with independent supply/clock | ISO 26262-9:2018 Cl. 7 DFA; `SF-SDV-001`, `SF-SDV-002`, `NFR-SDV-001`, `HWE-SDV-002` |
| `VLP-003` | **Low-voltage recovery race:** 12 V sag during crank or after load shed resets `ZCU-RL` while `ECU-BD-DCM-RL` and `ECU-BD-SCM-R` retain latched comfort state; door latch/status handoff to `ECU-BD-PEPS` disagrees | Medium | High | Medium | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ZCU-RL`, `ECU-BD-DCM-RL`, `ECU-BD-PEPS` | Deterministic brown-out reset and state re-sync before drive-enabled; ajar veto holds lock inhibit until latch states validated | ISO 26262-9:2018 Cl. 7; `NFR-SDV-003`, [vehicle-flows-and-sequence-diagrams.md](../../01c-sdv-zonal-architecture/vehicle-flows-and-sequence-diagrams.md) flow (a) |
| `VLP-004` | **Power-mode resurrection fault:** after `PARK`, a false CAN FD selective wake attributed to `ZCU-FL` energises eFuse rails partially while `HPC-CENTRAL` stays asleep; partial ACTIVE state | Medium | Medium | Low | `ZCU-FL`, `ZCU-RR`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `HPC-CENTRAL`, `ECU-NW-CGW` | Wake-source plausibility and all-four-ZCU heartbeat quorum before leaving `BOOT_VEHICLE`; unattributed wake ignored and EDR-latched | `NFR-SDV-003`, `SYS1-SDV-001`, flow (a) |
| `VLP-005` | **Zone failover comfort reassignment collision:** peer `ZCU-RR` reassigns `ECU-BD-DCM-RL` loads during `ZCU-RL` loss while `ECU-EN-EFUSE` still holds the original zone rail energised | Medium | Medium | Medium | `ZCU-RL`, `ZCU-RR`, `ECU-EN-EFUSE`, `ECU-BD-DCM-RL`, `ECU-SY-SAFE` | Interlocked rail transfer with eFuse confirmation before peer control; corner comfort off if interlock fails; ASIL-D loops never reassigned to peer ZCU | `ALG-SDV-002`, `HWE-SDV-001`, `HWE-SDV-002`, flow (c) |
| `VLP-006` | **Zone heartbeat debounce masking:** E2E-valid but frozen heartbeat frames pass `ALG-SDV-002` counter checks for > 60 ms *(illustrative)* due to CAN FD bus-guardian stall | High | Low | Low | `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-NW-CGW` | Add alive-counter age and local power/clock supervisory check independent of forwarded PDU; fail zone on stale age | ISO 26262-9:2018 Cl. 7 (CCF); `ALG-SDV-002`, `SF-SDV-003` |
| `VLP-007` | **Shared HPC ASIL/QM coexistence breach:** QM cockpit/OTA workload on `HPC-COCKPIT` or `HPC-CENTRAL` exhausts shared memory bandwidth or DMA, starving an ASIL-B/D monitor partition | High | Medium | Low | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-AD-SF`, `ECU-AD-CTRL` | Hypervisor spatial/temporal partitioning, budgeted DMA/IOMMU, watchdog on independent clock; FFI evidence for each co-resident pair | ISO 26262-9:2018 Cl. 6 (coexistence) & Cl. 7 (DFA); `HWE-SDV-003`, `SF-SDV-002` |
| `VLP-008` | **ASIL decomposition independence overclaim:** `ECU-CH-BBW` + `ECU-CH-BBW-RED` or `ECU-AD-CA` + `ECU-CH-CA` claim redundant channels while sharing 12 V feed, ground bolt or reference clock | High | Low | Low | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-CA`, `ECU-AD-CA`, `ECU-EN-EFUSE` | DFA of supply, ground, clock, reset and temperature; independent rail/return for backup channel; physical separation evidence | ISO 26262-9:2018 Cl. 5.4.3, Cl. 5.4.9 / Table 1, Cl. 7; `HWE-SDV-002` |
| `VLP-009` | **gPTP grandmaster loss / GNSS 1PPS spoof:** `ECU-NW-TSYNC` loses 1PPS or wins flawed BMCA election; `ECU-AD-SF` aligns sensor frames to drifting StbM time base | High | Medium | Medium | `ECU-NW-TSYNC`, `HPC-ADAS`, `ECU-NW-SW`, `ECU-AD-SF`, `ECU-AD-CAM-F` | Holdover *(illustrative: <= 30 s)*, dual-domain hot standby with interworking and skew rejection per IEEE 802.1AS-2025, sync-status flag; fusion rejects invalid-time frames, ADS enters MRM | IEEE 802.1AS-2025, IEEE 802.1DG-2025; ISO 21448:2022; `IF-SDV-004`, `NFR-SDV-002`, `REQ-NW-PERF-001` |
| `VLP-010` | **TSN schedule overrun / Qbv guard-band violation:** burst from `HPC-COCKPIT` or OTA staging overruns scheduled window on `ECU-NW-SW`; safety heartbeat and sensor frames miss deadline | High | Medium | Low | `ECU-NW-SW`, `ECU-NW-BGW`, `HPC-COCKPIT`, `ECU-SY-OTA`, `HPC-ADAS`, `ECU-SY-SAFE` | 802.1Qci per-stream policing and max-interframe budget, 802.1Qbv schedule simulation, FRER plane B on `ECU-NW-SW`; safety plane retains non-Ethernet fallback | IEEE 802.1DG-2025 (automotive TSN profile), IEEE 802.1Q-2022; `NFR-SDV-002`, `NFR-SDV-001` |
| `VLP-011` | **FRER duplicate / elimination gap:** ring A and ring B deliver different sequence generations after asymmetric switch reset; `ECU-NW-SW` elimination window drops valid frames or forwards duplicates | Medium | Medium | Medium | `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-AD-SF`, `ZCU-FL`, `ZCU-RR` | Bounded elimination history, sequence-gap alarm, E2E counter at application layer above FRER, ring-plane health Dem event | IEEE 802.1CB, IEEE 802.1DG-2025; `NFR-SDV-002`, flow (c) |
| `VLP-012` | **E2E freshness expiry / counter desync:** after ZCU restart or bus-off recovery, `ECU-CH-EPS` and `ECU-CH-BBW` reject valid commands until E2E/SecOC freshness resync; stale command accepted if counter wrap mishandled | High | Medium | Medium | `ECU-CH-EPS`, `ECU-CH-BBW`, `ECU-CH-ESC`, `ECU-SY-HSM`, `ZCU-FL`, `ZCU-FR` | Monotonic freshness window with resynchronisation handshake, reject-on-expiry to last safe state, dual counter/freshness validation independent of application E2E | AUTOSAR R26-11 SecOC (AEAD + nonce management) and E2E Profile 4/5; `IF-SDV-002`, `REQ-CH-SEC-005` |
| `VLP-013` | **HSM key/counter single authority:** `ECU-SY-HSM` reset or fault stalls freshness-value distribution and `0x29` Authentication across HPCs and ZCUs | High | Low | Medium | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-SY-PKI`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Local hardened keystore per safety-island ECU, bounded offline freshness tolerance, key rotation staged per zone with rollback | ISO/SAE 21434:2021, UN R155 [2025/5] Annex 5; `SEC-SDV-001`, `SEC-SDV-002` |
| `VLP-014` | **OTA A/B rollback to inconsistent fleet:** `ECU-SY-OTA` / `ECU-SY-UCM` confirm boot on HPC before all four ZCUs confirm their inactive slot; mixed versions break SOME/IP service contracts | High | Medium | Medium | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Atomic campaign phase barrier, per-host boot confirmation *(illustrative: <= 120 s)* with whole-campaign rollback, version-compatibility matrix gate | AUTOSAR R26-11 AP UCM / V-UCM; UN R156 01 series; `ALG-SDV-004`, `NFR-SDV-004` |
| `VLP-015` | **RXSWIN precondition miss:** update to braking or ADS software executed without dedicated RXSWIN per affected UN Regulation No. X type approval; registered 01-series vehicle must not be updated | High | Medium | High | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-CH-ESC`, `ECU-AD-ADS` | SUMS process assigns dedicated RXSWIN for every approval, readable via UDS DID, checked before campaign activation (`7.1.1.3`, `7.1.4`) | UN R156 01 series (in force 2026-06-04) `7.1.1.3`, `7.1.4`; ISO 24089:2023; `SEC-SDV-001` |
| `VLP-016` | **Post-crash HV isolation defeat:** `ECU-CH-SRS` / `ECU-CH-CRASH` crash signal cannot reach `ECU-PT-HV-JB` because 12 V feed or `ECU-EN-EFUSE` tripped in same impact; contactors remain closed | High | Low | Medium | `ECU-CH-SRS`, `ECU-CH-CRASH`, `ECU-PT-HV-JB`, `ECU-PT-BMS`, `ECU-EN-EFUSE`, `ECU-PT-CMU` | Hard-wired crash-to-contactor path with independent capacitor-backed supply, pyro-fuse backup, insulation monitoring >= 100 ohm/Volt *(regulation)*, HVIL and weld detection | UN R100 05 series / Annex 5B; ISO 6469-3:2021; `HWE-SDV-004`, `SF-SDV-004` |
| `VLP-017` | **MRM fallback dependency loop:** `HPC-ADAS` requests MRM through `HPC-CENTRAL` torque arbitration while `HPC-CENTRAL` is degraded; `ECU-AD-CTRL` has no direct safety-island path | High | Medium | Medium | `HPC-ADAS`, `HPC-CENTRAL`, `ECU-AD-CTRL`, `ECU-AD-ADS`, `ECU-SY-SAFE`, `ECU-CH-BBW`, `ECU-CH-EPS` | Direct ASIL-D MRM path from `HPC-ADAS` safety island / `ECU-SY-SAFE` to `ECU-CH-BBW`, `ECU-CH-EPS` and `ECU-PT-VCU` inhibit; ODD restriction before safe stop | ISO 21448:2022; ISO 26262-9:2018 Cl. 7; `SYS1-SDV-005`, `SF-SDV-001`, `SF-SDV-003` |
| `VLP-018` | **MRM sensor insufficiency (SOTIF):** timebase-valid but degraded front perception (`ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`) leads `ECU-AD-PLN` to select unsafe lane manoeuvre during MRM | High | Medium | Low | `ECU-AD-CAM-F`, `ECU-AD-FR`, `ECU-AD-LID`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-DC` | Independent `ECU-AD-CA` / `ECU-CH-CA` plausibility check, per-source degradation flags, fallback to minimal longitudinal deceleration in lane | ISO 21448:2022 Cl. 5–7 (SOTIF triggering conditions); `SYS2-SDV-002`, flow (b) |
| `VLP-019` | **DoIP / SOVD boundary bypass:** unauthenticated DoIP routing activation or SOVD API on `ECU-NW-DIAG` reaches `ECU-SY-DCM` and writes variant coding or disables `0x85` communication on comfort ECUs | High | Medium | Low | `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-DCM`, `ECU-SY-SEC`, `HPC-CENTRAL`, `ECU-IF-CDC` | DoIP TLS + logical-address allowlist + `0x29` Authentication / `0x27` SecurityAccess, OAuth 2.0 for SOVD, standstill and voltage gates, `0x85` never masks safety events | ISO 13400-2:2025, ISO 14229-1:2026 (`0x27` + `0x29`), ISO 17978-1/3:2026, UN R155 [2025/5]; `IF-SDV-003`, `SEC-SDV-003` |
| `VLP-020` | **Diagnostic shutdown trap:** `0x28` CommunicationControl suppresses SOME/IP or CAN PDUs for programming and session abort leaves communication disabled on `ZCU-FL` | Medium | Medium | Medium | `ECU-SY-DCM`, `ZCU-FL`, `HPC-CENTRAL`, `ECU-NW-CGW`, `ECU-SY-SAFE` | Bounded session timer with automatic `0x85 01` / `0x28 01` restoration on timeout or power cycle; safety heartbeat immune to diagnostic suppression | ISO 14229-1:2026; `IF-SDV-003`, `SF-SDV-003`, flow (e) |
| `VLP-021` | **Cybersecurity zone breach / lateral movement:** compromised telematics or cockpit partition on `HPC-COCKPIT` pivots through `ECU-NW-BGW` into zone CAN FD carrying comfort and lighting commands | High | Medium | Medium | `ECU-IF-TEL`, `HPC-COCKPIT`, `ECU-NW-FW`, `ECU-NW-BGW`, `ECU-SY-SEC`, `ZCU-FL`, `ZCU-FR` | Deny-by-default VLAN/service allowlist, MACsec on backbone, SecOC on CAN FD, IdsM/SEv correlation, VLAN quarantine on incident; firewall never asserts actuators | ISO/SAE 21434:2021, UN R155 [2025/5] Annex 5; `SEC-SDV-002`, `SEC-NET-106`, flow (f) |
| `VLP-022` | **SecOC freshness flood / DoS:** spoofed freshness jumps or diagnostics routing-activation flood at `ECU-NW-FW` raise CPU load and heartbeat jitter on `ECU-SY-SAFE` | Medium | Medium | Medium | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-SAFE`, `ECU-NW-DIAG` | Hardware rate limiting and token bucket *(illustrative)* on external boundary, separate safety-plane queue, FFI load-isolation test | ISO/SAE 21434:2021, AUTOSAR R26-11 SecOC; `REQ-SY-PERF-004`, `SEC-SDV-002` |
| `VLP-023` | **Thermal runaway warning path loss:** `ECU-PT-CMU` cell events traverse daisy-chain to `ECU-PT-BMS`, then HMI/cockpit via `HPC-CENTRAL`; a CMU chain break or HPC loss suppresses the egress warning | High | Low | Medium | `ECU-PT-CMU`, `ECU-PT-BMS`, `ECU-PT-HV-JB`, `HPC-CENTRAL`, `ECU-IF-IC`, `ECU-CH-SRS` | Hard-wired independent thermal-event line from BMS/harness to audible/visual warning and cluster, local HV isolation, 5 min egress warning *(regulation)* | UN R100 05 series `6.15.1`, GB 38031-2025; ISO 6469-3:2021; `HWE-SDV-004` |
| `VLP-024` | **Thermal loop arbitration starvation:** `ECU-PT-TMS` on `HPC-CENTRAL` loses SOME/IP to `ECU-EN-BTHERM` and `ECU-EN-COOLP` while inverter derate is required by `ECU-PT-MCU` | High | Medium | Medium | `ECU-PT-TMS`, `ECU-PT-MCU`, `ECU-PT-BMS`, `ECU-EN-BTHERM`, `ECU-EN-COOLP`, `HPC-CENTRAL` | Local closed-loop pump and valve fail-safe duty on `ECU-EN-COOLP`, BMS/VCU derate independent of HPC, OTA deferral | ISO 26262-9:2018 Cl. 7; `SYS2-SDV-003`, flow (h) |
| `VLP-025` | **Ground-return common-cause:** single chassis ground bolt for safety-island `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB` develops high resistance under corrosion or crash deformation | High | Low | Low | `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-PT-HV-JB`, `ECU-EN-IBS` | Dual ground straps, return-path current and voltage-drop monitoring, DFA of return sharing, independent reference for backup channel | ISO 26262-9:2018 Cl. 7 (DFI: shared ground); `HWE-SDV-002`, `HWE-SDV-004` |
| `VLP-026` | **Single 12 V / DC-DC supply collapse:** `ECU-EN-DCDC` failure drains 12 V battery; `ECU-EN-IBS` undervoltage triggers sequential shed that removes `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` before safety island is confirmed stable | High | Medium | Medium | `ECU-EN-DCDC`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-SY-SAFE` | Prioritised load-shed order with safety-island rail last, redundant 12 V feed or dedicated reserve, low-voltage recovery state machine with confirmed brown-out reset | ISO 26262-9:2018 Cl. 7; `NFR-SDV-003`, `HWE-SDV-002` |
| `VLP-027` | **Supervisor common point:** `ECU-SY-SAFE` is the sole heartbeat debouncer and safe-state gate for all four zones; its fault blinds zone-loss detection | High | Low | Low | `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-CH-ESC`, `ECU-PT-VCU` | Local zone/actuator self-supervision with independent windowed watchdog, safety-island cross-monitor, fail-safe output on supervisor loss | ISO 26262-9:2018 Cl. 7; `SF-SDV-003`, `SF-SDV-004`, `HWE-SDV-002` |
| `VLP-028` | **Calibration / evidence drift across variants:** `VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` ship mismatched FTTI, debounce, Qbv and RXSWIN catalogues while sharing `HPC-CENTRAL` orchestration | Medium | High | High | `ECU-SY-OTA`, `ECU-SY-UCM`, `HPC-CENTRAL`, `ECU-NW-SW`, `ECU-NW-TSYNC` | Variant-bound parameter manifest verified at boot and before OTA activation; regression evidence per variant in HIL and SUMS register | UN R156 01 series; ASPICE 4.1; `ALG-SDV-001`, `SYS1-SDV-001`, flow §13 |

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_VEHICLE: "Authenticated wake and LV stable"
  BOOT_VEHICLE --> ACTIVE: "Four ZCU heartbeats and timebase valid"
  ACTIVE --> DEGRADED_ZONE: "Zone loss or eFuse trip"
  ACTIVE --> DEGRADED_TIME: "Grandmaster loss or Qbv overrun"
  DEGRADED_ZONE --> SAFE_STOP: "Brake or steer path unavailable"
  DEGRADED_TIME --> MRM: "Fusion timebase invalid"
  ACTIVE --> MRM: "HPC-ADAS fault or SOTIF trigger"
  MRM --> SAFE_STOP: "Minimal risk manoeuvre complete"
  SAFE_STOP --> PARK: "Hazard cleared and driver acknowledge"
  DEGRADED_ZONE --> ACTIVE: "Fault-free resync and interlock release"
  DEGRADED_TIME --> ACTIVE: "Holdover expired and valid timebase restored"
  PARK --> OFF: "Quiescent timer or 12V low"
```
*Diagram note:* `MRM` and `DEGRADED_TIME` make explicit the intermediate states missing from the coarser overview state machine in [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §5; transitions are *(illustrative)* pending OEM HARA/SOTIF calibration.

---

## 4. Cross-Domain Handoff Matrix

Each row is a vehicle-level handoff whose loss, corruption or stale freshness has consequences beyond the producing domain. `Criticality` = S (safety), C (cybersecurity), A (availability), R (regulatory).

| From domain -> To domain | Producer -> Consumer canonical IDs | Handoff / signal / service | Dominant failure mode (register ID) | Safe state | Criticality |
|---|---|---|---|---|---|
| D3 -> D2 | `ECU-AD-CTRL`, `ECU-AD-CA` -> `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-CH-ESC` | E2E/SecOC motion request on direct ASIL-D channel + DDS/SOME/IP supervision | `VLP-002`, `VLP-012`, `VLP-017`, `VLP-018` | Driver braking preserved, MRM deceleration, zero-torque substitution | S, C |
| D7/D8 -> D2 | `ECU-SY-SAFE` -> `ECU-CH-BBW-RED`, `ECU-CH-EPS`, `ECU-SY-EDR` | Heartbeat debounce, safe-state gate, EDR latch | `VLP-006`, `VLP-027` | Fail-safe outputs asserted on supervisor loss, evidence latched | S |
| D1 -> D2 | `ECU-PT-MCU`, `ECU-PT-BMS` -> `ECU-CH-ESC`, `ECU-PT-VCU` | Regen/brake blending limit, HV derate, torque plausibility | `VLP-001`, `VLP-024` | Regen inhibited, friction braking takes over | S |
| D7 -> D1 | `HPC-CENTRAL` -> `ECU-PT-VCU`, `ECU-PT-TMS` | `PT.EnergyPolicy`, `PT.DriveModeState`, `PT.TmsSetpoints` | `VLP-001`, `VLP-024`, `VLP-028` | Last authoritative local policy held, safe cooling demand | S, A |
| D2 -> D1 | `ECU-CH-SRS`, `ECU-CH-CRASH` -> `ECU-PT-HV-JB`, `ECU-PT-BMS` | Hard-wired crash/inhibit signal + CAN FD E2E crash PDU | `VLP-016` | Contactors open, HV isolated, pyro-fuse backup | S, R |
| D1 -> D6 | `ECU-PT-BMS`, `ECU-PT-CMU` -> `ECU-EN-BTHERM`, `ECU-PT-TMS` | Cell temperature, isolation fault, thermal-event warning | `VLP-023`, `VLP-024` | HV derate, egress warning within 5 min *(regulation)*, fail-safe cooling | S, R |
| D6 -> D7/D8 | `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-DCDC` -> `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-EN-PWR`, `ECU-SY-SAFE` | Supply rail state, eFuse trip, wake attribution, LV recovery | `VLP-003`, `VLP-004`, `VLP-005`, `VLP-026`, `VLP-025` | Quorum-gated boot, safety rail last shed, interlocked zone transfer | S, A |
| D7 -> D4 | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` -> `ECU-BD-DCM-FL`, `ECU-BD-DCM-FR`, `ECU-BD-DCM-RL`, `ECU-BD-DCM-RR`, `ECU-BD-SCM-D`, `ECU-BD-SCM-P`, `ECU-BD-SCM-R`, `ECU-BD-LCM` | LIN/CAN FD body I/O, eFuse rail, peer reassignment | `VLP-003`, `VLP-005`, `VLP-021` | Corner loads off, latch veto on drive enable | A, C |
| D7 -> D3 | `ECU-NW-TSYNC`, `ECU-NW-SW` -> `HPC-ADAS`, `ECU-AD-SF`, `ECU-AD-CAM-F` | gPTP Sync/Follow_Up/Announce, StbM, Qbv/Qci/FRER | `VLP-009`, `VLP-010`, `VLP-011` | Invalid-time fusion frames rejected, MRM on timebase loss | S, A |
| D8 -> D7 | `ECU-SY-HSM`, `ECU-SY-SEC` -> `ECU-NW-SW`, `ECU-NW-BGW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Freshness sync, MACsec/SecOC keys, VLAN quarantine rules | `VLP-012`, `VLP-013`, `VLP-021`, `VLP-022` | Fail-closed boundary, zone quarantine, local safe defaults | C, S |
| D8 -> D5/D7 | `ECU-SY-OTA`, `ECU-SY-UCM` -> `HPC-CENTRAL`, `HPC-COCKPIT`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` | Signed manifest, A/B activation, boot confirmation, RXSWIN DID | `VLP-014`, `VLP-015`, `VLP-028` | Defer campaign, rollback to known-good slots | A, R, C |
| D5 -> D8 | `ECU-IF-TEL`, `HPC-COCKPIT` -> `ECU-SY-OTA`, `ECU-NW-FW`, `ECU-SY-SOC` | Campaign transport, backend TLS, IdsM/SEv telemetry | `VLP-021`, `VLP-022` | Unsigned/untrusted campaign rejected, incident log to VHM/SOC | C |
| D7/D8 -> D1..D8 | `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM` -> all ECUs | DoIP/UDS/SOVD routing, `0x27`/`0x29` auth, `0x85`/`0x28`, DTC | `VLP-019`, `VLP-020` | NRC `0x33`/`0x34`, fail-closed writes, timed session restoration | C, A |
| D6 -> D5/D8 | `ECU-EN-BTHERM`, `ECU-PT-BMS` -> `ECU-IF-IC`, `ECU-IF-ICU`, `ECU-SY-VHM` | Thermal event warning, DTC/DID, egress HMI | `VLP-023` | Independent warning output, HV isolation | S, R |

---

## 5. Single-Point-of-Failure Table

"Existing mitigation" records what the architecture already declares; "Residual gap" states what remains to be proven or closed at vehicle level. Criticality and rating are qualitative *(assumption)*.

| SPOF element (canonical ID) | Failure effect if lost | Existing mitigation | Residual gap | Priority |
|---|---|---|---|---|
| `ECU-EN-IBS` + 12 V battery feed | LV brown-out, sequential load shed, wake/reset race | `NFR-SDV-003` wake-source attribution, quiescent budget | No verified independent reserve feed for safety-island rail and crash/HV path | P0 |
| `ECU-EN-EFUSE` central distribution controller | All or multiple zone rails stuck on/off, peer reassignment conflict | Per-zone eFuse status in `ALG-SDV-002` debounce | Single controller for rail enabling across zones; interlock proof missing | P0 |
| `ECU-EN-DCDC` | 12 V depletion during drive and parked drain | `ECU-EN-IBS` supervision and load shed | No dual-source or capacitor holdover proof for safe-stop duration | P0 |
| Chassis ground star point / return strap | Defeats supposedly independent redundant brake/steer/HV channels | `HWE-SDV-002` requires independent supply and clock | Ground return not explicitly covered in DFA evidence | P0 |
| `ECU-SY-SAFE` | Single heartbeat debouncer and safe-state gate lost | `SF-SDV-003`, `SF-SDV-004`, dual-inverted storage/lockstep | No vehicle-level cross-monitor by actuator ECUs on supervisor silence | P0 |
| `ECU-NW-TSYNC` primary grandmaster + GNSS 1PPS | Timebase drift, sensor misalignment, ADS MRM | Holdover and dual-domain hot standby *(ADS-grade variant only)* | Baseline volume variant relies on BMCA re-election; no mandated primary/secondary GM separation | P0 |
| `ECU-NW-SW` single TSN switch plane / Qbv authority | Schedule overrun or plane loss starves safety and fusion traffic | 802.1CB FRER dual plane in redundant ring | Shared scheduler and policing configuration; no independent safety-plane transport proof | P0 |
| `ECU-SY-HSM` | Freshness sync, key rotation and `0x29` auth stall | HSM-backed per-ECU keystores | Central counter authority / rotation orchestration single point across zones | P1 |
| `HPC-CENTRAL` | Power-mode, energy, thermal, OTA and diagnostics orchestration lost | Last authoritative mode held, local loops on `ECU-PT-VCU` and `ECU-EN-COOLP` | MRM path must not route through `HPC-CENTRAL` (`VLP-017`) | P1 |
| `HPC-ADAS` / `ECU-AD-CTRL` | ADS planning and redundant evaluation lost | `ECU-SY-SAFE` and safety island assert safe stop | Need explicit fail-operational evidence for L3 ADS ODD and driver takeover | P1 |
| `ECU-SY-OTA` / `ECU-SY-UCM` campaign authority | Fleet-wide inconsistent A/B activation or update deadlock | Signed manifest, atomic rollback, UCM/V-UCM split | Cross-host phase barrier and RXSWIN-per-approval preconditions require proof | P1 |
| `ECU-NW-DIAG` / `ECU-SY-DCM` | Diagnostic boundary compromised or session trap | `0x29`/`0x27`, allowlist, session timers | Boundary is single external service entry; must fail closed without affecting safety plane | P1 |
| `ECU-PT-CMU` cell-monitor daisy-chain | Loss of cell temperature/voltage above break, warning suppressed | Daisy-chain fault detection at `ECU-PT-BMS` | Thermal-event egress warning cannot depend on unbroken chain or HPC | P0 |
| `ECU-PT-HV-JB` contactor / HVIL path | HV not isolated after crash or isolation fault | Dual contactors, HVIL, insulation monitoring >= 100 ohm/Volt | Crash-sense-to-open path must be independent of 12 V eFuse state | P0 |
| `ECU-CH-SRS` / `ECU-CH-CRASH` | Crash event not detected or not distributed | Safety-island placement, PSI5/crash bus | Independent mechanical crash detector and hard-wired HV inhibit required | P1 |
| `ECU-EN-COOLP` coolant pump / valve actuator | Thermal loop stall, battery over-temperature derate | Fail-safe pump duty and local loop supervision | Single pump on volume variants; redundancy needed for high-power fast-charge duty | P2 |
| `ECU-AD-CAM-F` / `ECU-AD-FR` forward perception | Loss of primary object and lane sensing | `ECU-AD-LID`, `ECU-AD-CAM-R`, `ECU-AD-USS` diverse sensing | SOTIF ODD restriction and sensor-degradation handling require scenario evidence | P1 |

---

## 6. Prioritized P0 / P1 / P2 Remediation List

### P0 — close before architecture sign-off (vehicle safety / regulatory / independence)

| # | Register IDs | Action | Owner canonical IDs | Verification evidence |
|---|---|---|---|---|
| P0-1 | `VLP-008`, `VLP-025`, `VLP-026`, `VLP-027` | Extend DFA beyond supply and clock to **ground return, eFuse rail and supervisor silence**; prove dual independent 12 V/ground paths for `ECU-CH-BBW-RED`, `ECU-CH-EPS` and `ECU-PT-HV-JB` | `ECU-SY-SAFE`, `ECU-EN-EFUSE`, `ECU-EN-DCDC`, `ECU-EN-IBS`, `ECU-CH-BBW-RED` | ISO 26262-9:2018 Cl. 7 DFA report + FMEDA + HIL ground-open and LV-sag injection; `HWE-SDV-002` closure |
| P0-2 | `VLP-009`, `VLP-010`, `VLP-011` | Make dual-domain gPTP hot standby and 802.1Qci/Qbv schedule-policing budgets mandatory for ADS-grade variants; prove bounded latency under worst-case cockpit/OTA burst and GM/BMCA failure | `ECU-NW-TSYNC`, `ECU-NW-SW`, `HPC-ADAS`, `ECU-NW-BGW` | IEEE 802.1DG-2025 / 802.1AS-2025 conformance, schedule simulation, grandmaster-loss and overrun HIL |
| P0-3 | `VLP-012`, `VLP-013`, `VLP-022` | Define vehicle-level freshness-value resynchronisation after LV recovery, counter wrap and key rotation; isolate safety-plane queues from SecOC/IDS floods | `ECU-SY-HSM`, `ECU-SY-SEC`, `ECU-CH-BBW`, `ECU-CH-EPS`, `ECU-NW-FW` | AUTOSAR R26-11 SecOC AEAD/nonce test, replay and desync fault injection, FFI load-isolation measurement |
| P0-4 | `VLP-015`, `VLP-014` | Enforce UN R156 01-series RXSWIN-per-approval preconditions (`7.1.1.3`, `7.1.4`) and whole-campaign A/B phase barrier before activation | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-DCM` | RXSWIN-to-approval register, DID readback, interrupted-flash and cross-host mixed-slot rollback test |
| P0-5 | `VLP-016`, `VLP-023` | Prove **survivable hard-wired crash-to-HV-isolation** and **independent thermal-runaway egress warning** with capacitor-backed or pyrotechnic supply independent of eFuse/HPC | `ECU-CH-SRS`, `ECU-CH-CRASH`, `ECU-PT-HV-JB`, `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-IF-IC` | UN R100 05 series / ISO 6469-3:2021 isolation >= 100 ohm/Volt and 5 min warning egress test, CMU-chain-open fault injection |
| P0-6 | `VLP-002`, `VLP-017`, `VLP-007` | Remove any MRM or ASIL-D actuation dependency on `HPC-CENTRAL` or QM HPC partitions; evidence coexistence FFI/DFA for shared HPC memory, DMA and scheduler | `HPC-ADAS`, `HPC-CENTRAL`, `ECU-AD-CTRL`, `ECU-SY-SAFE`, `ECU-CH-BBW` | ISO 26262-9:2018 Cl. 6/7 coexistence + FFI report, HIL `HPC-CENTRAL` loss during MRM |
| P0-7 | `VLP-019`, `VLP-021` | Fail-closed DoIP/SOVD boundary, TLS and `0x29` Authentication, zero-trust zone segmentation and MACsec/SecOC end to end | `ECU-NW-DIAG`, `ECU-NW-FW`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-IF-TEL` | ISO 13400-2:2025 / ISO 14229-1:2026 / ISO 17978-3:2026 conformance + UN R155 [2025/5] Annex 5 penetration test |

### P1 — close before series calibration freeze

| # | Register IDs | Action | Owner canonical IDs | Verification evidence |
|---|---|---|---|---|
| P1-1 | `VLP-001`, `VLP-006`, `VLP-028` | Add alive-age and wrong-image detection to zone heartbeat debounce; freeze variant-bound arbitration, timing and RXSWIN manifests | `ECU-SY-SAFE`, `ECU-PT-VCU`, `HPC-CENTRAL`, `ECU-NW-CGW` | Frozen-heartbeat injection, arbitration table simulation, variant boot manifest check |
| P1-2 | `VLP-003`, `VLP-004`, `VLP-005` | Deterministic LV recovery and interlocked peer zone recovery; drive-enabled gated on all-zone state resync | `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-BD-PEPS` | Power-mode bench, wake-attribution and eFuse-interlock HIL |
| P1-3 | `VLP-018`, `VLP-024` | SOTIF triggering-condition catalogue for degraded perception and thermal derate arbitration independent of HPC | `ECU-AD-SF`, `ECU-AD-CA`, `ECU-AD-PLN`, `ECU-PT-TMS`, `ECU-EN-COOLP` | ISO 21448:2022 scenario evidence, sensor-degradation and coolant-loop stall HIL |
| P1-4 | `VLP-020`, `VLP-027` | Bounded diagnostic session restoration (`0x85 01` / `0x28 01`) and actuator-side supervision on supervisor silence | `ECU-SY-DCM`, `ECU-SY-SAFE`, `ECU-CH-ESC`, `ECU-PT-VCU` | Session-abort test, watchdog-loss fault injection |
| P1-5 | `VLP-013`, `VLP-015` | Zone-staged key rotation and per-approval RXSWIN DID audit across all 153 entries | `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-OTA`, `ECU-SY-DCM` | Key-rotation convergence test, SUMS audit register |

### P2 — production hardening and fleet monitoring

| # | Register IDs | Action | Owner canonical IDs | Verification evidence |
|---|---|---|---|---|
| P2-1 | `VLP-011`, `VLP-022` | Tune FRER elimination history and token-bucket rates from measured variant traffic matrices | `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-SY-SEC` | Traffic-load bench and flooded-boundary soak test |
| P2-2 | `VLP-024` | Evaluate redundant coolant pump / valve path for high-power fast-charge variants | `ECU-EN-COOLP`, `ECU-PT-TMS`, `ECU-EN-BTHERM` | Thermal derate and pump-fault FMEA |
| P2-3 | `VLP-028` | Continuous vehicle-health telemetry on dependent-failure indicators (ground drift, eFuse trips, sync holdover, freshness resync) | `ECU-SY-VHM`, `ECU-SY-EDR`, `ECU-SY-SOC` | Fleet analytics rule set and field-return closure loop |

---

## 7. Acceptance Checklist

| # | Gate | Pass criterion | Evidence / anchor |
|---|---|---|---|
| A-1 | Canonical ID coverage | Every owner ID in §3–§6 resolves to [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); 153-entry superset untouched | `SYS1-SDV-001` |
| A-2 | Failure-mode register completeness | All 14 required failure-point families have >=1 register row with severity, likelihood, detection, canonical owners, mitigation and primary standard anchor | §3 `VLP-001..028` |
| A-3 | Cross-domain handoff coverage | All D1–D8 pairs in §4 have declared safe state and criticality; no ASIL-D actuation depends solely on Ethernet, ZCU or HPC | `SF-SDV-001`, `SF-SDV-002`, `NFR-SDV-001` |
| A-4 | DFA and coexistence | Clause 7 DFA covers shared LV rail, ground return, eFuse, clock, HSM, HPC scheduler/DMA and `ECU-SY-SAFE`; Clause 6 coexistence evidence per mixed-ASIL HPC | ISO 26262-9:2018 Cl. 5.4.9 / Table 1, Cl. 6, Cl. 7 |
| A-5 | Timebase and TSN | GM loss, GNSS spoof, holdover expiry and Qbv/Qci overrun each proven not to violate fusion or safety FTTI | IEEE 802.1AS-2025, IEEE 802.1DG-2025, `NFR-SDV-002` |
| A-6 | Freshness and crypto | E2E/SecOC expiry, counter wrap and HSM/key-rotation resync proven after LV recovery without false accept or unsafe reject | AUTOSAR R26-11 SecOC, `IF-SDV-002`, `SEC-SDV-002` |
| A-7 | OTA / RXSWIN | Signed A/B rollback and per-approval RXSWIN precondition `7.1.1.3` / `7.1.4` evidenced across every campaign target | UN R156 01 series, `ALG-SDV-004`, `SEC-SDV-001` |
| A-8 | Crash and thermal survivability | Crash-to-HV isolation and 5 min thermal-runaway egress warning survive 12 V loss, eFuse trip and CMU daisy-chain break | UN R100 05 series, ISO 6469-3:2021, `HWE-SDV-004` |
| A-9 | MRM and SOTIF | ADS MRM reachable without `HPC-CENTRAL`; SOTIF triggering conditions and degradation flags closed | ISO 21448:2022, `SYS1-SDV-005`, `SYS2-SDV-002` |
| A-10 | Diagnostics and cyber zone breach | DoIP/UDS/SOVD boundary fail-closed, `0x27`/`0x29` enforced, session restoration bounded, zone quarantine proven | ISO 13400-2:2025, ISO 14229-1:2026, ISO 17978-3:2026, UN R155 [2025/5] |
| A-11 | Guardrails | Zero forbidden exact-token proprietary organisation/vendor names; no local-only links; only quoted ASCII labels in Mermaid; all relative links resolve | [AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md) §4 |
| A-12 | Validation gates | `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs` both PASS | §Reality Cross-Check |

---

## Reality Cross-Check

- This report is a **vehicle-level engineering cross-check of the documented 153-entry canonical superset**, not a claim about a specific production vehicle or an OEM-certified HARA/TARA, FMEDA/DFA, timing budget or type-approval dossier.
- All severity / likelihood / detection ratings, quantitative windows (20 ms FTTI, 60 ms heartbeat debounce, 30 s holdover, 120 s rollback, token-bucket shape) and platform allocations are *(illustrative)* / *(assumption)* pending OEM confirmation. Regulatory figures (5 min warning egress; 100 ohm/Volt isolation; UN R156 01-series `7.1.1.3` and `7.1.4`; in-force 2026-06-04) are cited from the primary texts retrieved on 2026-12-26.
- The existing architecture already declares strong invariants (`SF-SDV-001..004`, `HWE-SDV-002`, `NFR-SDV-001..004`, `SEC-SDV-001..003`) and eight vehicle flows in [vehicle-flows-and-sequence-diagrams.md](../../01c-sdv-zonal-architecture/vehicle-flows-and-sequence-diagrams.md). The new contribution of this audit is the **compound-failure lens**: dependent failure initiators on ground return, eFuse and supervisor; variant scope of dual-domain gPTP; freshness resynchronisation after LV recovery; cross-host OTA phase barrier and RXSWIN-per-approval gating; survivability of crash/HV and thermal-runaway warning paths independent of 12 V and HPC; and removal of any MRM dependency on `HPC-CENTRAL`.
- IEEE 802.1DG-2025 is the published automotive TSN profile; P802.1DGei (automotive time synchronisation) remains an amendment in development, so this report anchors gPTP to IEEE 802.1AS-2025 and the 802.1DG-2025 profile rather than claiming an unapproved profile requirement.
- AUTOSAR R26-11 (published 2026-12-01) adds optional SecOC authenticated encryption with associated data and nonce-management interfaces, CANsec for CAN XL, and SOVD 1.1 / `0x2F` alignment; vehicle-level freshness-expiry and diagnostic-routing gaps in §3 are calibrated against that released baseline.
- No forbidden exact-token proprietary organisation/vendor name is used; all citations are to neutral public standards, regulations and repository documents.

## References

1. ISO 26262-9:2018 — Road vehicles, functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Cl. 5.4.9 / Table 1 decomposition, Cl. 6 coexistence, Cl. 7 dependent failure analysis) — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
2. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF) — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
3. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
4. UN Regulation No. 155 [2025/5] (Supplement 3, in force 2025-01-10), Annex 5 threat/mitigation catalogue — <https://eur-lex.europa.eu/eli/reg/2025/5/oj> ; <https://unece.org/sites/default/files/2025-04/R155am3e.pdf> — accessed 2026-12-26.
5. UN Regulation No. 156, 01 series of amendments (ECE/TRANS/WP.29/2025/142, binding 2026-06-04), `7.1.1.3` dedicated RXSWIN per approval and `7.1.4` update precondition — <https://unece.org/sites/default/files/2025-09/GRVA-23-26e.pdf> ; <https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf> — accessed 2026-12-26.
6. ISO 24089:2023 — Road vehicles, software update engineering — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
7. IEEE 802.1DG-2025 — TSN Profile for Automotive In-Vehicle Ethernet Communications — <https://standards.ieee.org/ieee/802.1DG/7480/> ; <https://ieeexplore.ieee.org/document/11026844> — accessed 2026-12-26.
8. IEEE 802.1AS-2025 — Timing and Synchronization for Time-Sensitive Applications (hot standby and timebase failover) — <https://standards.ieee.org/ieee/802.1AS/11968> ; <https://ieeexplore.ieee.org/document/11302966> — accessed 2026-12-26.
9. AUTOSAR Release R26-11 (published 2026-12-01), Foundation Release Overview (SecOC AEAD/nonce management, CANsec), AP V-UCM / UCM and Diagnostics (SOVD 1.1 / `0x2F`) — <https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available> ; <https://autosar.org/fileadmin/standards/R26-11/FO/AUTOSAR_FO_TR_ReleaseOverview.pdf> ; <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
10. ISO 13400-2:2025 (DoIP, optional TLS/firewall), ISO 14229-1:2026 (UDS `0x27` SecurityAccess and `0x29` Authentication), ISO 17978-1:2026 / ISO 17978-3:2026 (SOVD API) — <https://www.iso.org/standard/87962.html> ; <https://www.iso.org/standard/85133.html> ; <https://www.iso.org/standard/86587.html> — accessed 2026-12-26.
11. UN Regulation No. 100, 05 series [2026/1695] (`6.15.1` 5 min thermal-propagation warning; 100 ohm/Volt isolation), ISO 6469-3:2021 (electrical safety), GB 38031-2025 (thermal propagation no fire/explosion and alarm within 5 min) — <https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng/pdf> ; <https://www.iso.org/standard/81746.html> — accessed 2026-12-26.
12. Repository baseline (2026-12-26): [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md), [vehicle-flows-and-sequence-diagrams.md](../../01c-sdv-zonal-architecture/vehicle-flows-and-sequence-diagrams.md), [level-chain.md](../../01c-sdv-zonal-architecture/level-chain.md), [07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md), [08-safety-cyber-ota-diagnostics.md](../domains/08-safety-cyber-ota-diagnostics.md), [book/03b-networks/README.md](../../03b-networks/README.md).
