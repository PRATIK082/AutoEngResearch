# ECU-ZONE-ZCU Requirements Traceability

**ECU ID:** ECU-ZONE-ZCU  
**Scope:** Traceability from the zone controller's SWC requirements (`REQ-ZC-<SWC>-NNN`) to upstream body requirements (`REQ-BODY-*`), body scenarios (`SCN-BODY-*`), the ECU's own scenarios (`SCN-ZC-<SWC>-NNN`) and verification tests.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Conventions

The trace chain for this ECU follows the handbook layer of the Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only):

```text
StR-BODY-*  ->  REQ-BODY-SYS-NNN or REQ-BODY-<FUNC>-NNN  ->  REQ-ZC-<SWC>-NNN
            ->  SCN-ZC-<SWC>-NNN  (and linked SCN-BODY-*)
            ->  Verification: Test (HIL/bench/vehicle) / Analysis / Inspection
```

**Conventions**

- `REQ-ZC-POWER-001..009`, `REQ-ZC-GATEWAY-001..009`, `REQ-ZC-IO-001..009`, `REQ-ZC-UPDATE-001..009` are defined in the four SWC pages under [swcs/](swcs/).
- `SCN-ZC-<SWC>-NNN` are the ECU-level scenarios defined in the same SWC pages; they are the executable scenarios owned by this ECU.
- `SCN-BODY-*` references are the body scenarios recorded as "Linked Scenarios" in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md). IDs of the form `SCN-BODY-SYS-NNN` belong to the planned body scenario catalogue (allocated in the playbook, `book/02-domains/body/05-scenarios/`); function scenarios such as `SCN-BODY-EXT-012`, `SCN-BODY-WIN-001`, `SCN-BODY-SEAT-001`, `SCN-BODY-WIP-001`, `SCN-BODY-DOOR-021` are defined on the respective body function pages. Where a body scenario file is still being authored, the ID is still the upstream scenario identifier this ECU requirement is verified against.
- Test IDs (`HIL-ZC-...`, `BENCH-ZC-...`, `PENTEST-ZC-...`, `ANALYSIS-ZC-...`) are planning identifiers for this ECU; they are not V-model feature IDs and do not claim tests already exist.
- Coverage language: **Covered** = an SWC requirement in this ECU implements the upstream requirement; **Partial** = the ECU covers part of it and another element (hardware, BSW, HMI, another ECU) owns the rest; **Gap** = not covered by an SWC requirement yet, with the reason stated.
- Status: all requirements and scenarios are `Draft`; ASIL values follow the SWC pages and are illustrative pending HARA per ISO 26262-3.

## 2. Traceability Summary

| SWC | Requirements | Body requirements touched | SWC scenarios | Use cases | Interfaces | Primary test means |
|---|---|---|---|---|---|---|
| [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) | REQ-ZC-POWER-001..009 (9) | 15 `REQ-BODY-SYS-*` + stakeholder needs | SCN-ZC-POWER-001..005 (5) | UC-ZC-POWER-001..004 (4) | IF-ZC-POWER-001..006 (6) | HIL, bench, power measurement, analysis |
| [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) | REQ-ZC-GATEWAY-001..009 (9) | 12 `REQ-BODY-SYS-*` | SCN-ZC-GATEWAY-001..007 (7) | UC-ZC-GATEWAY-001..004 (4) | IF-ZC-GATEWAY-001..007 (7) | HIL, fuzz/penetration, timing measurement, analysis |
| [SWC-ZC-IO](swcs/SWC-ZC-IO.md) | REQ-ZC-IO-001..009 (9) | 11 `REQ-BODY-SYS-*` + 6 function requirements | SCN-ZC-IO-001..006 (6) | UC-ZC-IO-001..004 (4) | IF-ZC-IO-001..008 (8) | HIL, motor load bench, LIN rest bus, fault injection |
| [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md) | REQ-ZC-UPDATE-001..009 (9) | 5 `REQ-BODY-SYS-*` | SCN-ZC-UPDATE-001..008 (8) | UC-ZC-UPDATE-001..004 (4) | IF-ZC-UPDATE-001..007 (7) | HIL, power-cut matrix, penetration test, inspection |
| **Total** | **36** | **`REQ-BODY-SYS-*` plus function requirements** | **26** | **16** | **28** | |

## 3. SWC-ZC-POWER Trace

| SWC requirement | Upstream requirement(s) | Linked body scenario(s) | SWC scenario(s) | Verification method | Test ID | Status |
|---|---|---|---|---|---|---|
| REQ-ZC-POWER-001 | `REQ-BODY-SYS-001` | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` | SCN-ZC-POWER-001 | Test - HIL power-mode transition matrix; bench timing measurement | HIL-ZC-POWER-001 | Draft |
| REQ-ZC-POWER-002 | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-005` | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005` | SCN-ZC-POWER-002 | Test - HIL NM test; bench current measurement; vehicle soak | HIL-ZC-POWER-003, BENCH-ZC-POWER-001 | Draft |
| REQ-ZC-POWER-003 | `REQ-BODY-SYS-003`, `REQ-BODY-SYS-007` | `SCN-BODY-SYS-003` | SCN-ZC-POWER-005 | Test - HIL wake-source matrix and response-time measurement; vehicle test | HIL-ZC-POWER-004 | Draft |
| REQ-ZC-POWER-004 | `REQ-BODY-SYS-001` | `SCN-BODY-SYS-001` | SCN-ZC-POWER-001, SCN-ZC-POWER-005 | Test - bench inrush measurement; HIL request timeout test | HIL-ZC-POWER-002 | Draft |
| REQ-ZC-POWER-005 | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`; ISO 26262-9 clause 5 (`REQ-BODY-SYS-025`) | `SCN-BODY-SYS-027` | SCN-ZC-POWER-003 | Test - HIL short-circuit/overcurrent fault injection; Test - hardware trip timing; Analysis - DFA and FFI | HIL-ZC-POWER-009, ANALYSIS-ZC-POWER-001 | Draft |
| REQ-ZC-POWER-006 | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-007`, `REQ-BODY-SYS-008` | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008` | SCN-ZC-POWER-004 | Test - HIL supply voltage and cold-crank profile tests; Analysis - load-shed matrix review | HIL-ZC-POWER-006 | Draft |
| REQ-ZC-POWER-007 | `REQ-BODY-SYS-011`; `StR-BODY-PWR-002` | `SCN-BODY-SYS-011` | SCN-ZC-POWER-004 | Test - HIL thermal model injection and load stepping; Analysis - thermal budget review | HIL-ZC-POWER-007 | Draft |
| REQ-ZC-POWER-008 | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-014` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013`, `SCN-BODY-SYS-014` | SCN-ZC-POWER-003 | Test - UDS conformance and negative security tests; HIL standstill interlock test | HIL-ZC-POWER-008 | Draft |
| REQ-ZC-POWER-009 | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | `SCN-BODY-SYS-027` | SCN-ZC-POWER-003 | Test - HIL fault injection and limp-home measurement; Analysis - FMEA | HIL-ZC-POWER-009, ANALYSIS-ZC-POWER-001 | Draft |

## 4. SWC-ZC-GATEWAY Trace

| SWC requirement | Upstream requirement(s) | Linked body scenario(s) | SWC scenario(s) | Verification method | Test ID | Status |
|---|---|---|---|---|---|---|
| REQ-ZC-GATEWAY-001 | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-022` | `SCN-BODY-SYS-020` | SCN-ZC-GATEWAY-001 | Test - HIL routing matrix and timeout injection; Analysis - routing table review | HIL-ZC-GW-001, HIL-ZC-GW-002 | Draft |
| REQ-ZC-GATEWAY-002 | `REQ-BODY-SYS-020` | `SCN-BODY-SYS-020` | SCN-ZC-GATEWAY-001, SCN-ZC-GATEWAY-006 | Test - HIL SOME/IP conformance, subscription and authorization tests | HIL-ZC-GW-003 | Draft |
| REQ-ZC-GATEWAY-003 | `REQ-BODY-SYS-021` | `SCN-BODY-SYS-021` | SCN-ZC-GATEWAY-003 | Test - HIL E2E fault injection (CRC, counter, repetition, delay, masquerade); Analysis - E2E configuration review | HIL-ZC-GW-004 | Draft |
| REQ-ZC-GATEWAY-004 | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-014`, `REQ-BODY-SYS-015` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-015` | SCN-ZC-GATEWAY-004 | Test - HIL diagnostic routing, timing measurement and negative tests | HIL-ZC-GW-005 | Draft |
| REQ-ZC-GATEWAY-005 | IEEE 802.1AS-2020; AUTOSAR time sync; `REQ-BODY-SYS-020` (timestamps) | `SCN-BODY-SYS-020` | SCN-ZC-GATEWAY-007 | Test - bench offset measurement and grandmaster-loss injection | HIL-ZC-GW-006 | Draft |
| REQ-ZC-GATEWAY-006 | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-023` | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023` | SCN-ZC-GATEWAY-005 | Test - HIL NM, partial-networking wake and false-wake test; vehicle sleep test | HIL-ZC-GW-007 | Draft |
| REQ-ZC-GATEWAY-007 | `REQ-BODY-SYS-022` | `SCN-BODY-SYS-022` | SCN-ZC-GATEWAY-002 | Test - HIL bus-off fault injection and recovery measurement | HIL-ZC-GW-008 | Draft |
| REQ-ZC-GATEWAY-008 | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-017` | `SCN-BODY-SYS-016` | SCN-ZC-GATEWAY-006 | Test - fuzz, penetration and rate-limit tests; Analysis - firewall rule review | HIL-ZC-GW-009, PENTEST-ZC-GW-001 | Draft |
| REQ-ZC-GATEWAY-009 | `REQ-BODY-SYS-029`, `REQ-BODY-SYS-014` | `SCN-BODY-SYS-029` | SCN-ZC-GATEWAY-004, SCN-ZC-GATEWAY-006 | Test - HIL corrupt configuration and unauthorized write attempt | HIL-ZC-GW-010 | Draft |

## 5. SWC-ZC-IO Trace

| SWC requirement | Upstream requirement(s) | Linked body scenario(s) | SWC scenario(s) | Verification method | Test ID | Status |
|---|---|---|---|---|---|---|
| REQ-ZC-IO-001 | `REQ-BODY-SYS-020` | `SCN-BODY-SYS-020` | SCN-ZC-IO-001 | Test - HIL switch bounce injection and timing measurement | HIL-ZC-IO-001 | Draft |
| REQ-ZC-IO-002 | `REQ-BODY-SYS-020` | `SCN-BODY-SYS-020` | SCN-ZC-IO-002 | Test - HIL open, short and out-of-range sensor injection | HIL-ZC-IO-002 | Draft |
| REQ-ZC-IO-003 | `REQ-BODY-WIN-001`, `REQ-BODY-WIP-003`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-027` | `SCN-BODY-WIN-001`, `SCN-BODY-SYS-027` | SCN-ZC-IO-003 | Test - HIL motor load/stall bench and current-sense fault injection; Analysis - FMEA and FFI | HIL-ZC-IO-003, ANALYSIS-ZC-IO-001 | Draft |
| REQ-ZC-IO-004 | `REQ-BODY-SYS-020`; ISO 17987-1:2025 | `SCN-BODY-SYS-020` | SCN-ZC-IO-002, SCN-ZC-IO-004 | Test - HIL LIN rest-bus simulation, schedule and timeout injection | HIL-ZC-IO-004 | Draft |
| REQ-ZC-IO-005 | `REQ-BODY-SYS-013`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | `SCN-BODY-SYS-013`, `SCN-BODY-SYS-027` | SCN-ZC-IO-005 | Test - HIL per-channel fault-injection matrix; Analysis - diagnostic coverage review | HIL-ZC-IO-005 | Draft |
| REQ-ZC-IO-006 | `REQ-BODY-EXT-011`, `REQ-BODY-SEAT-001`, `REQ-BODY-WIP-004`, `REQ-BODY-DOOR-014` | `SCN-BODY-EXT-012`, `SCN-BODY-SEAT-001`, `SCN-BODY-WIP-001`, `SCN-BODY-DOOR-021` | SCN-ZC-IO-002, SCN-ZC-IO-006 | Test - HIL allocation equivalence test (local vs forwarded) | HIL-ZC-IO-006 | Draft |
| REQ-ZC-IO-007 | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-003`, `REQ-BODY-SYS-007` | `SCN-BODY-SYS-003`, `SCN-BODY-SYS-007` | SCN-ZC-IO-006 | Test - HIL sleep/wake and reset actuator-monitoring test | HIL-ZC-IO-007 | Draft |
| REQ-ZC-IO-008 | `REQ-BODY-SYS-014` | `SCN-BODY-SYS-014` | SCN-ZC-IO-005 | Test - negative security tests, HIL standstill interlock test, log inspection | HIL-ZC-IO-008 | Draft |
| REQ-ZC-IO-009 | `REQ-BODY-SYS-002`, `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-023` | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-023` | SCN-ZC-IO-004, SCN-ZC-IO-006 | Test - HIL LIN sleep current and wake timing; diagnostic configuration test | HIL-ZC-IO-009 | Draft |

## 6. SWC-ZC-UPDATE Trace

| SWC requirement | Upstream requirement(s) | Linked body scenario(s) | SWC scenario(s) | Verification method | Test ID | Status |
|---|---|---|---|---|---|---|
| REQ-ZC-UPDATE-001 | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-001, SCN-ZC-UPDATE-005 | Test - HIL precondition matrix and rejection tests | HIL-ZC-UPD-001 | Draft |
| REQ-ZC-UPDATE-002 | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-001, SCN-ZC-UPDATE-002 | Test - HIL interruption, resume and bank-integrity tests | HIL-ZC-UPD-002 | Draft |
| REQ-ZC-UPDATE-003 | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` | `SCN-BODY-SYS-030`, `SCN-BODY-SYS-018` | SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-007 | Test - tampered package, wrong key, downgrade and replay tests; Analysis - key provisioning review | HIL-ZC-UPD-003, PENTEST-ZC-UPD-001 | Draft |
| REQ-ZC-UPDATE-004 | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-002, SCN-ZC-UPDATE-004, SCN-ZC-UPDATE-006 | Test - power-cut tests during erase, write, swap and trial boot; HIL rollback test | HIL-ZC-UPD-004 | Draft |
| REQ-ZC-UPDATE-005 | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-001 | Test - HIL status report and UDS DID readback; Inspection - SUMS record format | HIL-ZC-UPD-005 | Draft |
| REQ-ZC-UPDATE-006 | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030`, `SCN-BODY-SYS-001` | SCN-ZC-UPDATE-005, SCN-ZC-UPDATE-002 | Test - HIL power-mode change, low-battery abort and sleep-veto tests | HIL-ZC-UPD-006 | Draft |
| REQ-ZC-UPDATE-007 | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018` | `SCN-BODY-SYS-016` | SCN-ZC-UPDATE-007, SCN-ZC-UPDATE-003 | Test - replay, spoofing and man-in-the-middle tests; Analysis - threat model | PENTEST-ZC-UPD-002 | Draft |
| REQ-ZC-UPDATE-008 | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-008 | Test - HIL multi-target campaign with injected single-target failure | HIL-ZC-UPD-007 | Draft |
| REQ-ZC-UPDATE-009 | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-004 | Test - log retention across rollback and power cut; Inspection - log fields | HIL-ZC-UPD-008 | Draft |

## 7. Coverage of `REQ-BODY-SYS-001..030` by the Zone Controller

This table answers the reverse question: for each cross-cutting body requirement, which zone controller SWC requirement contributes, and is the contribution complete or partial (another element owns the rest). Requirement texts are in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).

| Body requirement | Title | ZCU SWC requirement(s) | Coverage by this ECU | Note |
|---|---|---|---|---|
| `REQ-BODY-SYS-001` | Body power mode coordination | REQ-ZC-POWER-001, REQ-ZC-POWER-004, REQ-ZC-UPDATE-006 | Covered (zone side) | Zone applies the vehicle request; arbitration itself is upstream (VCU/BCM/HPC) |
| `REQ-BODY-SYS-002` | Deterministic sleep entry | REQ-ZC-POWER-002, REQ-ZC-GATEWAY-006, REQ-ZC-IO-007, REQ-ZC-IO-009 | Covered | |
| `REQ-BODY-SYS-003` | Wake response and function restoration | REQ-ZC-POWER-003, REQ-ZC-IO-007 | Covered | ECU boot budget in [architecture](architecture.md) |
| `REQ-BODY-SYS-004` | Selective wake and partial networking | REQ-ZC-GATEWAY-006, REQ-ZC-IO-009 | Covered | CAN FD partial networking and LIN sleep |
| `REQ-BODY-SYS-005` | Quiescent current budget | REQ-ZC-POWER-002, REQ-ZC-IO-009 | Partial | Hardware and eFuse keep-alive allocation open (see [working concept](working-concept.md)) |
| `REQ-BODY-SYS-006` | Operating supply voltage range | REQ-ZC-POWER-006 | Partial | Hardware/platform requirement; SWC monitors and sheds |
| `REQ-BODY-SYS-007` | Reset behaviour at voltage drop | REQ-ZC-POWER-006, REQ-ZC-IO-007 | Partial | EcuM/hardware reset path also required |
| `REQ-BODY-SYS-008` | Starting profile and cold crank | REQ-ZC-POWER-006 | Covered | Shed comfort loads, keep safety loads |
| `REQ-BODY-SYS-009` | Overvoltage, load dump, reverse polarity | - | Gap (hardware) | Protection circuits; covered in [working concept](working-concept.md#2-power-distribution-architecture), no SWC requirement |
| `REQ-BODY-SYS-010` | EMC immunity and emissions | - | Gap (hardware) | EMC design and UN R10 testing; not a software requirement |
| `REQ-BODY-SYS-011` | Operating temperature range | REQ-ZC-POWER-007 | Partial | Thermal monitoring/derating in SWC; hardware qualification owns the range |
| `REQ-BODY-SYS-012` | UDS service support | REQ-ZC-POWER-008, REQ-ZC-GATEWAY-004, REQ-ZC-IO-008 | Partial | Dcm/Dem in BSW provide the UDS server; SWCs provide data, routines and access checks |
| `REQ-BODY-SYS-013` | DTC storage, snapshot and healing | REQ-ZC-POWER-008, REQ-ZC-IO-005, REQ-ZC-GATEWAY-007 | Covered | Dem BSW owns event memory |
| `REQ-BODY-SYS-014` | Diagnostic access control and actuator override | REQ-ZC-POWER-008, REQ-ZC-GATEWAY-004, REQ-ZC-GATEWAY-008, REQ-ZC-GATEWAY-009, REQ-ZC-IO-008 | Covered | 0x27/0x29, standstill and timeout checks |
| `REQ-BODY-SYS-015` | Diagnostic timing and session behaviour | REQ-ZC-GATEWAY-004 | Covered | P2/P2* supervision during routing |
| `REQ-BODY-SYS-016` | Cybersecurity risk management for body ECUs | REQ-ZC-GATEWAY-008, REQ-ZC-UPDATE-003, REQ-ZC-UPDATE-007, REQ-ZC-UPDATE-009 | Partial | Technical controls here; TARA and CSMS process at ECU/organisation level |
| `REQ-BODY-SYS-017` | Authentication of external body commands | REQ-ZC-GATEWAY-008 | Partial | Gateway filters external traffic; primary authentication is in the BCM/RF receiver or central access function |
| `REQ-BODY-SYS-018` | Secure boot, debug protection and key storage | REQ-ZC-UPDATE-003, REQ-ZC-UPDATE-007 | Partial | Realised by HSM, bootloader and debug lock (platform); referenced in [architecture](architecture.md#8-safety-and-security-mechanisms) |
| `REQ-BODY-SYS-019` | Key lifecycle and revocation | REQ-ZC-UPDATE-003 (signer authorization) | Partial / out of SWC scope | Key provisioning, rotation and revocation are process/HSM lifecycle topics owned by the OEM; BCM access SWC is primary |
| `REQ-BODY-SYS-020` | Signal timeout and invalid-value handling | REQ-ZC-GATEWAY-001, REQ-ZC-IO-001, REQ-ZC-IO-002, REQ-ZC-IO-004 | Covered | |
| `REQ-BODY-SYS-021` | End-to-end protection of safety-related body signals | REQ-ZC-GATEWAY-003, REQ-ZC-IO-003, REQ-ZC-POWER-005 (E2E on shared channel) | Covered | E2E configuration per signal in the route table |
| `REQ-BODY-SYS-022` | Bus-off and network degradation recovery | REQ-ZC-GATEWAY-007, REQ-ZC-GATEWAY-001 | Covered | CanSM recovery |
| `REQ-BODY-SYS-023` | Network management and coordinated sleep | REQ-ZC-GATEWAY-006, REQ-ZC-POWER-001, REQ-ZC-POWER-002, REQ-ZC-IO-009 | Covered | |
| `REQ-BODY-SYS-024` | HARA and ASIL allocation for body functions | - | Gap (process) | Performed in the safety plan/HARA; no SWC requirement (process requirement) |
| `REQ-BODY-SYS-025` | ASIL decomposition rules | REQ-ZC-POWER-005 (decomposition element) | Covered | DFA and independence evidence required (`ANALYSIS-ZC-POWER-001`) |
| `REQ-BODY-SYS-026` | Freedom from interference in mixed-criticality body ECUs | REQ-ZC-POWER-005, REQ-ZC-POWER-009; partition design in [architecture](architecture.md#6-timing-scheduling-and-freedom-from-interference) | Covered | Architecture-level FFI argument; evidence to be produced |
| `REQ-BODY-SYS-027` | Safe state on detected body actuator fault | REQ-ZC-POWER-005, REQ-ZC-POWER-009, REQ-ZC-IO-003, REQ-ZC-IO-005 | Covered | |
| `REQ-BODY-SYS-028` | Telltale and driver notification management | REQ-ZC-POWER-009, REQ-ZC-IO-005 (lamp-out telltale request) | Partial | Cluster/HMI renders the telltale; ZCU raises the request |
| `REQ-BODY-SYS-029` | Variant coding and configuration integrity | REQ-ZC-GATEWAY-009, REQ-ZC-IO-006 (variant config), REQ-ZC-POWER-005 (config CRC) | Covered | |
| `REQ-BODY-SYS-030` | OTA software update coordination | REQ-ZC-UPDATE-001..009 | Covered | Zone coordinator plus central OTA master |

## 8. Function-Level Requirement Links

| Body function requirement | Topic | ZCU SWC requirement(s) | Linked body scenario(s) | Note |
|---|---|---|---|---|
| `REQ-BODY-EXT-011` | Automatic low-beam activation | REQ-ZC-IO-002, REQ-ZC-IO-004, REQ-ZC-IO-006 | `SCN-BODY-EXT-012` | Lighting execution/forwarding and rain-light sensor acquisition; decision rules may run locally or in the HPC |
| `REQ-BODY-WIN-001` | Anti-pinch occupant protection | REQ-ZC-IO-003 | `SCN-BODY-WIN-001` | Safety drive monitor in P2; primary window logic may be in door module/BCM |
| `REQ-BODY-SEAT-001` | Manual multi-axis seat position adjustment | REQ-ZC-IO-004, REQ-ZC-IO-006 | `SCN-BODY-SEAT-001` | Seat switch panel LIN acquisition, motion stop on release/timeout, local or forwarded execution |
| `REQ-BODY-WIP-001` | Clear windscreen in rain and snow (wiper control) | REQ-ZC-IO-003, REQ-ZC-IO-006 | `SCN-BODY-WIP-001` | Wiper drive execution and stall monitoring |
| `REQ-BODY-WIP-003` | Wiper park position and snow-load protection | REQ-ZC-IO-003 | `SCN-BODY-WIP-001` | Stall detection and park-position monitoring on the safety path |
| `REQ-BODY-WIP-004` | Front and rear washer pump control | REQ-ZC-IO-006 | `SCN-BODY-WIP-005` | Washer pump channel execution via I/O and eFuse request |
| `REQ-BODY-WIP-010` | Secured diagnostic actuator control | REQ-ZC-IO-008 | `SCN-BODY-WIP-005` | Same 0x2F/0x31 security, standstill and time-limit rules |
| `REQ-BODY-DOOR-014` | Walk-away locking | REQ-ZC-IO-006 | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | ZCU provides latch/switch acquisition and lock request mapping where co-located; primary logic is BCM/door module |
| `REQ-BODY-CLI-001` | Climate control (cabin thermal comfort) | REQ-ZC-IO-004, REQ-ZC-IO-006 | `SCN-BODY-CLI-001` | HVAC panel LIN acquisition and blower/actuator execution; control strategy usually in a climate ECU/HPC |
| `REQ-BODY-MIR-001` | Mirror adjustment and visibility | REQ-ZC-IO-004, REQ-ZC-IO-006 | `SCN-BODY-MIR-001` | Mirror switch acquisition and motor request mapping where local |

## 9. Coverage Analysis, Open Gaps, and Maintenance

**Coverage observations**

- Every SWC requirement in this ECU has at least one upstream `REQ-BODY-*` requirement (or a cited standard where the upstream is a platform/interface requirement), at least one SWC scenario and at least one verification method. No SWC requirement is orphaned.
- The ZCU contributes to 27 of the 30 `REQ-BODY-SYS-*` requirements. The three gaps are `REQ-BODY-SYS-009` (overvoltage/load dump/reverse polarity) and `REQ-BODY-SYS-010` (EMC), which are hardware requirements covered in the [working concept](working-concept.md) and the hardware design, not by an SWC requirement, and `REQ-BODY-SYS-024` (HARA/ASIL allocation), which is a process requirement.
- Partial contributions are recorded for `REQ-BODY-SYS-005`, `-006`, `-007`, `-011`, `-012`, `-016`, `-017`, `-018`, `-019`, `-028`; the remaining owner (hardware, BSW, HSM/bootloader, HMI, OEM process) must be named in the ECU safety/security plan.
- `REQ-BODY-SYS-024` (HARA/ASIL allocation) is a process requirement and intentionally not mapped to an SWC requirement.
- The `SCN-BODY-SYS-NNN` scenario catalogue is allocated in the playbook and referenced by the body requirements catalogue; until the scenario catalogue file lands, the executable verification scenarios for this ECU are the `SCN-ZC-*` scenarios on the SWC pages.

**Open gaps to close**

1. Hardware-only body requirements (`REQ-BODY-SYS-009`, `-010`) and the hardware part of `-006`, `-007`, `-011`: add hardware requirements in the ECU technical specification and link them here.
2. Platform/BSW requirements (`REQ-BODY-SYS-012`, `-015`, `-018`, `-019`, `-024`): reference the BSW/HSM/bootloader requirement IDs once the ECU platform specification exists.
3. Quiescent-current allocation for the zone controller (eFuse keep-alive leakage, Ethernet wake) must be agreed with the OEM and measured (`BENCH-ZC-POWER-001`).
4. Downstream verification IDs (`HIL-ZC-*`, `PENTEST-ZC-*`, `ANALYSIS-ZC-*`) are planning identifiers; link them to the project test management system and to V-model test cases (`STP`/`ITP`/`UTP`) when feature specs for the zone controller are created.
5. ASIL values are illustrative baselines; replace them with the HARA outcome and record the ASIL decomposition evidence for `REQ-ZC-POWER-005`.

**Maintenance rules**

- Any change to a `REQ-ZC-*` requirement must update this file, the owning SWC page and the central traceability view ([traceability matrix](../../book/04-requirements/traceability-matrix.md)) in the same change.
- New `REQ-BODY-*` or `SCN-BODY-*` IDs must not be defined here; they belong to the body domain pages. This file only references them.
- IDs are immutable: deprecate with a note instead of renumbering.

## 10. References

1. Spec Kit + V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)
2. [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md); [body stakeholder needs](../../book/02-domains/body/04-requirements/stakeholder-needs.md); [body traceability overview](../../book/02-domains/body/04-requirements/traceability.md); [central traceability matrix](../../book/04-requirements/traceability-matrix.md)
3. [ECU-ZONE-ZCU README](README.md); [architecture](architecture.md); [working concept](working-concept.md)
4. [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md); [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md); [SWC-ZC-IO](swcs/SWC-ZC-IO.md); [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md)
5. [ECU and SWC catalogue](../../ecus/README.md)
6. [ISO 26262 package](https://www.iso.org/publication/PUB200262.html); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
