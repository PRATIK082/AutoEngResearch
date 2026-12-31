# Body Traceability Overview

**Domain:** Body  
**Scope:** Body-level view of the trace chain stakeholder need -> requirement -> scenario -> verification, including the canonical `Task.md` chains and the allocation of the 30 cross-cutting requirements.  
**Status:** Draft (2026-12-25).  
**Central matrix:** [`book/04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md) (relative: [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md)).

## Purpose and position in the repository

Traceability is required by the repository playbook and by the standards the handbook maps to: ASPICE-style bidirectional
traceability between needs, requirements, design, test and verification, ISO 26262-8:2018 for safety-related traceability
([ISO 26262 package](https://www.iso.org/publication/PUB200262.html)) and ISO/SAE 21434:2021 for cybersecurity-related
traceability ([ISO/SAE 21434](https://www.iso.org/standard/70918.html)).

```
StR-BODY-<AREA>-NNN  ->  REQ-BODY-SYS-NNN or REQ-BODY-<FUNC>-NNN  ->  SWC / ECU allocation (ecus/)
                     ->  SCN-BODY-<FUNC>-NNN or SCN-BODY-SYS-NNN  ->  Verification (Test / Inspection / Analysis / Demonstration)
```

**Relationship to the central matrix.** This file is a body-domain *overview and explanation*: it records the canonical
chains, the system-level allocation and the coverage summary. The authoritative roll-up across domains, software
requirements (`REQ-<ECU>-<SWC>-NNN`) and V-model feature artefacts (`specs/NNN-feature/v-model/traceability-matrix.md`) is
maintained in the central matrix at
[`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md) and in the generated
per-feature matrices (for example `specs/001-walk-away-locking/v-model/traceability-matrix.md`). If this overview and the
central matrix disagree, the owning function page and the central matrix prevail; update both in the same change.

## 1. Walk-away locking chain

**Canonical `Task.md` chain:** `StR-BODY-ACCESS-003` -> `REQ-BODY-DOOR-014` -> `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` ->
HIL test / vehicle test / key-fob range test.

| Step | ID / reference | Where it is defined | Notes |
|---|---|---|---|
| Stakeholder need | [`StR-BODY-ACCESS-003`](stakeholder-needs.md#access-and-security-str-body-access) | [stakeholder-needs.md](stakeholder-needs.md) | "Prevent accidental lock-in and theft; lock vehicle when key fobs leave interior zone and doors are closed." Priority High. |
| Requirement | [`REQ-BODY-DOOR-014`](requirements-catalogue.md#req-body-door-014---walk-away-locking) | [access-and-security.md](../03-functions/access-and-security.md) (authoritative); reproduced in [requirements-catalogue.md](requirements-catalogue.md) | The BCM shall lock all doors within 2 seconds (illustrative) after all key fobs leave the interior detection zone and all doors are closed. ASIL QM. |
| Scenario (normal) | `SCN-BODY-DOOR-021` | [access-and-security.md](../03-functions/access-and-security.md); body scenario index [`../05-scenarios/README.md`](../05-scenarios/README.md) | Nominal walk-away: occupant exits, all doors closed, key fobs leave the interior zone, vehicle locks and confirms. |
| Scenario (boundary / fault) | `SCN-BODY-DOOR-022` | [access-and-security.md](../03-functions/access-and-security.md); body scenario index [`../05-scenarios/README.md`](../05-scenarios/README.md) | Boundary or fault handling: key fob remaining inside, door ajar, sensor timeout or lock-actuator failure. |
| Verification | HIL test, vehicle test, key-fob range test | Verification plan of the access-and-security function page / ECU pages (`ecus/bcm/`, `ecus/door-module/`); V-model feature (e.g. `specs/001-walk-away-locking/v-model/`) | HIL proves logic, timing and fault reaction; vehicle test proves integration; key-fob range test proves detection-zone boundaries. |
| Design / SWC allocation | BCM access/locking SWC and door-module actuators | [`ecus/bcm/`](../../../../ecus/bcm/), [`ecus/door-module/`](../../../../ecus/door-module/), [`../03-functions/access-and-security.md`](../03-functions/access-and-security.md) | SWC requirement IDs (`REQ-BCM-*-NNN`) and their verification live in the ECU layer. |

**Why the chain holds:** the need requires an automatic lock with anti-lock-in protection; `REQ-BODY-DOOR-014` turns that
need into a measurable behaviour (all key fobs out of the interior zone AND all doors closed); the two scenarios cover
the nominal path and the cases where locking must not or cannot complete; the three test means cover logic, vehicle
integration and RF detection-zone boundaries. Security requirements `REQ-BODY-SYS-017` and `REQ-BODY-SYS-019` attach to
the same feature because walk-away locking relies on authenticated key-fob messages.

## 2. Automatic low beam chain

**Canonical `Task.md` chain:** `StR-BODY-EXT-*` -> `REQ-BODY-EXT-011` -> `SCN-BODY-EXT-012` -> HIL test / vehicle test /
light-sensor bench test.

| Step | ID / reference | Where it is defined | Notes |
|---|---|---|---|
| Stakeholder need (primary) | [`StR-BODY-EXT-001`](stakeholder-needs.md#exterior-lighting-str-body-ext) | [stakeholder-needs.md](stakeholder-needs.md) | Automatically switch on low beam when ambient light falls below the darkness threshold so the driver can see and be seen. |
| Related needs | `StR-BODY-EXT-002`, `StR-BODY-EXT-003`, `StR-BODY-EXT-004`, `StR-BODY-EXT-005` | [stakeholder-needs.md](stakeholder-needs.md) | Type approval, status/failure tell-tale, glare management and lamp-failure diagnostics attach to other lighting requirements in the `REQ-BODY-EXT-*` block; they are not all satisfied by `REQ-BODY-EXT-011` alone. |
| Requirement | [`REQ-BODY-EXT-011`](requirements-catalogue.md#req-body-ext-011---automatic-low-beam-activation) | [exterior-lighting.md](../03-functions/exterior-lighting.md) (authoritative); reproduced in [requirements-catalogue.md](requirements-catalogue.md) | In AUTO, low beam on within 300 ms (illustrative; within the 2 s UN R48 Annex 13 maximum) when the light sensor reports darkness; off according to UN R48 Annex 13 above 7000 lux. ASIL QM. |
| Scenario | `SCN-BODY-EXT-012` | [exterior-lighting.md](../03-functions/exterior-lighting.md); body scenario index [`../05-scenarios/README.md`](../05-scenarios/README.md) | Low beam activation with automatic light control. Fault Injection: light sensor invalid value. Recovery: default to manual switch state and set DTC. |
| Verification | HIL test, vehicle test, light-sensor bench test | Verification plan of [exterior-lighting.md](../03-functions/exterior-lighting.md); ECU pages [`ecus/bcm/`](../../../../ecus/bcm/) and [`ecus/lighting-driver/`](../../../../ecus/lighting-driver/) | HIL covers the state machine and tell-tale; vehicle test covers real ambient conditions and UN R48 timing; light-sensor bench test covers threshold, hysteresis and invalid-value handling. |
| Design / SWC allocation | BCM lighting SWC (for example `SWC-BCM-LIGHT` named in the playbook) and lighting driver | [`ecus/bcm/`](../../../../ecus/bcm/), [`ecus/lighting-driver/`](../../../../ecus/lighting-driver/) | SWC requirement IDs and interface signals live in the ECU layer. |

**Regulatory anchor:** UN Regulation No. 48 Annex 13 requires dipped-beam headlamps to be switched ON within no more than
2 s when ambient illuminance is below 1000 lux, and OFF after more than 5 s but no more than 300 s when ambient illuminance
exceeds 7000 lux; between 1000 lux and 7000 lux the behaviour is at the manufacturer's discretion
([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)). The illustrative 300 ms response target is stricter than
the legal maximum and comes from the `Task.md` scenario; it is not a regulatory value.

## 3. System-level requirements: REQ-BODY-SYS-* -> SWC / function page -> verification

All 30 cross-cutting requirements are defined in [requirements-catalogue.md](requirements-catalogue.md). Their design
allocation lands on cross-cutting body SWCs or on every body ECU; the table names the owning function page and the
candidate ECU/SWC role (see the ECU pages for the final SWC names and `REQ-<ECU>-<SWC>-NNN` records).

| Requirement | Theme | Owning function page / candidate SWC allocation | Linked scenario(s) | Verification |
|---|---|---|---|---|
| `REQ-BODY-SYS-001` | Power mode coordination | Cross-cutting: BCM power-management SWC and all body ECUs ([ecus/bcm/](../../../../ecus/bcm/), [ecus/zone-controller/](../../../../ecus/zone-controller/)) | `SCN-BODY-SYS-001`, `SCN-BODY-SYS-002` | Test - HIL, bench, vehicle |
| `REQ-BODY-SYS-002` | Sleep entry | Cross-cutting: BCM power-management SWC, all body ECUs | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005` | Test - bench, HIL, vehicle |
| `REQ-BODY-SYS-003` | Wake response | Cross-cutting: BCM power management, door modules, lighting | `SCN-BODY-SYS-003` | Test - HIL, vehicle |
| `REQ-BODY-SYS-004` | Partial networking | Cross-cutting: BCM and zone controllers (CAN partial networking) | `SCN-BODY-SYS-004` | Test - HIL |
| `REQ-BODY-SYS-005` | Quiescent current | Cross-cutting: all body ECUs, BCM power budget | `SCN-BODY-SYS-005` | Test - bench, vehicle; Analysis - power budget |
| `REQ-BODY-SYS-006` | Supply voltage range | Cross-cutting: hardware/platform of all body ECUs | `SCN-BODY-SYS-006` | Test - ISO 16750-2 DC supply, bench |
| `REQ-BODY-SYS-007` | Reset at voltage drop | Cross-cutting: all body ECUs; [door-control.md](../03-functions/door-control.md), [window-control.md](../03-functions/window-control.md) | `SCN-BODY-SYS-007` | Test - ISO 16750-2, HIL fault injection |
| `REQ-BODY-SYS-008` | Cold crank | Cross-cutting: all body ECUs | `SCN-BODY-SYS-008` | Test - ISO 16750-2 starting profile, HIL |
| `REQ-BODY-SYS-009` | Load dump / overvoltage / reverse polarity | Cross-cutting: hardware of all body ECUs | `SCN-BODY-SYS-009` | Test - ISO 16750-2; Analysis - protection circuit |
| `REQ-BODY-SYS-010` | EMC immunity and emissions | Cross-cutting: hardware/platform of all body ECUs; [exterior-lighting.md](../03-functions/exterior-lighting.md) | `SCN-BODY-SYS-010` | Test - EMC chamber, vehicle UN R10 |
| `REQ-BODY-SYS-011` | Operating temperature | Cross-cutting: hardware/platform of all body ECUs | `SCN-BODY-SYS-011` | Test - ISO 16750-4 climatic chamber |
| `REQ-BODY-SYS-012` | UDS services | Cross-cutting: diagnostic communication SWC on every body ECU ([ecus/bcm/](../../../../ecus/bcm/)) | `SCN-BODY-SYS-012` | Test - UDS conformance; Inspection - diagnostic spec |
| `REQ-BODY-SYS-013` | DTC storage and healing | Cross-cutting: diagnostic event manager on every body ECU | `SCN-BODY-SYS-013` | Test - fault-injection diagnostics |
| `REQ-BODY-SYS-014` | Diagnostic access control | Cross-cutting security: access-and-security page, diagnostic SWC on every body ECU | `SCN-BODY-SYS-014` | Test - diagnostic security, penetration test |
| `REQ-BODY-SYS-015` | Diagnostic timing | Cross-cutting: diagnostic communication SWC on every body ECU | `SCN-BODY-SYS-015` | Test - timing measurement, HIL |
| `REQ-BODY-SYS-016` | Cybersecurity risk management | Cross-cutting security: [access-and-security.md](../03-functions/access-and-security.md); all externally connected body ECUs | `SCN-BODY-SYS-016` | Analysis - TARA; Test - penetration; Inspection - CSMS audit |
| `REQ-BODY-SYS-017` | External command authentication | [access-and-security.md](../03-functions/access-and-security.md), [door-control.md](../03-functions/door-control.md); BCM/RF receiver SWC | `SCN-BODY-SYS-017` | Test - replay/jamming/relay/fuzzing; Analysis - protocol |
| `REQ-BODY-SYS-018` | Secure boot, debug protection, key storage | Cross-cutting security: all body ECUs (BCM, door, seat, lighting, zone controllers) | `SCN-BODY-SYS-018` | Test - tamper/debug/key extraction; Inspection - provisioning |
| `REQ-BODY-SYS-019` | Key lifecycle and revocation | [access-and-security.md](../03-functions/access-and-security.md); BCM access SWC | `SCN-BODY-SYS-019` | Test - pairing/revocation; penetration; Analysis - procedure |
| `REQ-BODY-SYS-020` | Signal timeout / invalid value | Cross-cutting interface: communication SWC on all body ECUs; all function pages | `SCN-BODY-SYS-020` | Test - HIL fault injection |
| `REQ-BODY-SYS-021` | E2E protection | Cross-cutting safety: E2E library and communication SWC on ECUs carrying safety signals ([window-control.md](../03-functions/window-control.md), [seat-comfort.md](../03-functions/seat-comfort.md), [door-control.md](../03-functions/door-control.md)) | `SCN-BODY-SYS-021` | Test - HIL E2E fault injection; Analysis - E2E configuration |
| `REQ-BODY-SYS-022` | Bus-off recovery | Cross-cutting interface: CAN State Manager / communication SWC on all CAN body ECUs | `SCN-BODY-SYS-022` | Test - HIL bus-off, vehicle network fault |
| `REQ-BODY-SYS-023` | Network management sleep | Cross-cutting: CAN NM / communication SWC on all CAN body ECUs | `SCN-BODY-SYS-023` | Test - HIL NM, vehicle sleep test |
| `REQ-BODY-SYS-024` | HARA and ASIL allocation | Cross-cutting safety management: body domain, all function pages | `SCN-BODY-SYS-024` | Inspection - HARA/ASIL matrix; Analysis - safety case |
| `REQ-BODY-SYS-025` | ASIL decomposition rules | Cross-cutting safety management: body domain, all function pages | `SCN-BODY-SYS-025` | Inspection - safety architecture; Analysis - DFA |
| `REQ-BODY-SYS-026` | Freedom from interference | Cross-cutting safety: mixed-criticality body ECUs ([ecus/bcm/](../../../../ecus/bcm/), [ecus/zone-controller/](../../../../ecus/zone-controller/)) | `SCN-BODY-SYS-026` | Analysis - FFI/DFA; Test - fault injection |
| `REQ-BODY-SYS-027` | Safe state on actuator fault | [window-control.md](../03-functions/window-control.md), [seat-comfort.md](../03-functions/seat-comfort.md), [door-control.md](../03-functions/door-control.md), [mirror-control.md](../03-functions/mirror-control.md), [wiper-and-washer.md](../03-functions/wiper-and-washer.md), [access-and-security.md](../03-functions/access-and-security.md) | `SCN-BODY-SYS-027` | Test - HIL actuator/sensor fault; vehicle fault test |
| `REQ-BODY-SYS-028` | Telltales and driver notification | [exterior-lighting.md](../03-functions/exterior-lighting.md), [door-control.md](../03-functions/door-control.md), [interior-lighting.md](../03-functions/interior-lighting.md); BCM/lighting and cluster interface | `SCN-BODY-SYS-028` | Test - HIL telltale matrix; Inspection - visual; Analysis - priority table |
| `REQ-BODY-SYS-029` | Variant coding integrity | Cross-cutting configuration: diagnostic/config SWC on every body ECU | `SCN-BODY-SYS-029` | Test - coding read/write/corruption; Inspection - coding spec |
| `REQ-BODY-SYS-030` | OTA update coordination | Cross-cutting update: OTA manager/gateway ([ecus/vehicle-control-unit/](../../../../ecus/vehicle-control-unit/)) and update agent on every body ECU | `SCN-BODY-SYS-030` | Test - HIL OTA (power loss, bad package, rollback), vehicle OTA |

## 4. Stakeholder needs to requirements overview

This is the body-level roll-up. Individual function requirements and their scenarios are defined on the linked function
pages; the detailed need-to-requirement rows are maintained in the central matrix.

| Need area | Needs | Cross-cutting requirements (`REQ-BODY-SYS-*`) | Function-specific block / page |
|---|---|---|---|
| Access and security | `StR-BODY-ACCESS-001..005` | `014`, `016`, `017`, `018`, `019`, `024`, `026`, `027` | [access-and-security.md](../03-functions/access-and-security.md): `REQ-BODY-DOOR-011..030`, `REQ-BODY-ACC-001..010` |
| Exterior lighting | `StR-BODY-EXT-001..005` | `006`, `009`, `010`, `011`, `020`, `028` | [exterior-lighting.md](../03-functions/exterior-lighting.md): `REQ-BODY-EXT-011..030`; deep dive `REQ-BODY-EXT-031..045` |
| Door control | `StR-BODY-DOOR-001..005` | `007`, `020`, `027`, `028` | [door-control.md](../03-functions/door-control.md): `REQ-BODY-DOOR-001..010`; access page `REQ-BODY-DOOR-011..030` |
| Windows and sunroof | `StR-BODY-WIN-001..005` | `007`, `020`, `021`, `026`, `027` | [window-control.md](../03-functions/window-control.md): `REQ-BODY-WIN-001..010` |
| Seats and comfort | `StR-BODY-SEAT-001..005` | `007`, `020`, `021`, `027` | [seat-comfort.md](../03-functions/seat-comfort.md): `REQ-BODY-SEAT-001..010`; deep dive `REQ-BODY-SEAT-011..025` |
| Climate control | `StR-BODY-CLI-001..005` | `006`, `007`, `020`, `023`, `027` | [climate-control.md](../03-functions/climate-control.md): `REQ-BODY-CLI-001..010` |
| Wipers and washers | `StR-BODY-WIP-001..005` | `007`, `020`, `027` | [wiper-and-washer.md](../03-functions/wiper-and-washer.md): `REQ-BODY-WIP-001..010` |
| Mirrors | `StR-BODY-MIR-001..005` | `007`, `020`, `027` | [mirror-control.md](../03-functions/mirror-control.md): `REQ-BODY-MIR-001..010` |
| Body power and lifecycle | `StR-BODY-PWR-001..005` | `001` to `015`, `022`, `023`, `029`, `030` | Cross-cutting; all function pages contribute power-mode and sleep/wake scenarios |

## 5. Function-specific blocks: trace ownership

| Block | Requirement IDs | Scenario IDs | Trace owner |
|---|---|---|---|
| Interior lighting | `REQ-BODY-INT-001..010` | `SCN-BODY-INT-001..005` | [interior-lighting.md](../03-functions/interior-lighting.md) |
| Door control | `REQ-BODY-DOOR-001..010` | `SCN-BODY-DOOR-001..010` | [door-control.md](../03-functions/door-control.md) |
| Window control | `REQ-BODY-WIN-001..010` | `SCN-BODY-WIN-001..005` | [window-control.md](../03-functions/window-control.md) |
| Mirror control | `REQ-BODY-MIR-001..010` | `SCN-BODY-MIR-001..005` | [mirror-control.md](../03-functions/mirror-control.md) |
| Seat and comfort | `REQ-BODY-SEAT-001..010` | `SCN-BODY-SEAT-001..005` | [seat-comfort.md](../03-functions/seat-comfort.md) |
| Climate control | `REQ-BODY-CLI-001..010` | `SCN-BODY-CLI-001..005` | [climate-control.md](../03-functions/climate-control.md) |
| Wipers and washers | `REQ-BODY-WIP-001..010` | `SCN-BODY-WIP-001..005` | [wiper-and-washer.md](../03-functions/wiper-and-washer.md) |
| Access and security | `REQ-BODY-DOOR-011..030`, `REQ-BODY-ACC-001..010` | `SCN-BODY-DOOR-021..030`, `SCN-BODY-ACC-001..005` | [access-and-security.md](../03-functions/access-and-security.md) |
| Exterior lighting | `REQ-BODY-EXT-011..030` | `SCN-BODY-EXT-011..020` | [exterior-lighting.md](../03-functions/exterior-lighting.md) |
| Exterior lighting deep dive | `REQ-BODY-EXT-031..045` | `SCN-BODY-EXT-021..030` | [../deep-dives/](../deep-dives/) |
| Seat and comfort deep dive | `REQ-BODY-SEAT-011..025` | `SCN-BODY-SEAT-011..020` | [../deep-dives/](../deep-dives/) |
| Door and access deep dive | `REQ-BODY-DOOR-031..045` | `SCN-BODY-DOOR-031..040` | [../deep-dives/](../deep-dives/) |
| Body system | `REQ-BODY-SYS-001..030` | `SCN-BODY-SYS-001..030` | [requirements-catalogue.md](requirements-catalogue.md) |

**ECU layer.** Each ECU page ([`ecus/bcm/`](../../../../ecus/bcm/), [`ecus/door-module/`](../../../../ecus/door-module/),
[`ecus/lighting-driver/`](../../../../ecus/lighting-driver/), [`ecus/seat-module/`](../../../../ecus/seat-module/),
[`ecus/zone-controller/`](../../../../ecus/zone-controller/), [`ecus/vehicle-control-unit/`](../../../../ecus/vehicle-control-unit/))
traces its SWC requirements (`REQ-<ECU>-<SWC>-NNN`) and uses cases (`UC-<ECU>-<SWC>-NNN`) to at least one `REQ-BODY-*`
requirement and one `SCN-BODY-*` scenario, with a per-ECU `requirements-trace.md` file. The central matrix joins those
rows with the body rows in this overview.

## 6. Verification coverage of REQ-BODY-SYS-*

Each system-level requirement is covered by at least one verification method; this table proves that no `REQ-BODY-SYS-*`
is left without planned verification.

| Verification method and means | Requirements covered |
|---|---|
| Test - HIL | `SYS-001`, `SYS-002`, `SYS-003`, `SYS-004`, `SYS-007`, `SYS-008`, `SYS-015`, `SYS-020`, `SYS-021`, `SYS-022`, `SYS-023`, `SYS-027`, `SYS-028`, `SYS-030` |
| Test - bench | `SYS-001`, `SYS-002`, `SYS-005`, `SYS-006` |
| Test - vehicle | `SYS-001`, `SYS-002`, `SYS-003`, `SYS-005`, `SYS-010`, `SYS-017`, `SYS-022`, `SYS-023`, `SYS-027`, `SYS-028`, `SYS-030` |
| Test - ISO 16750-2 electrical loads | `SYS-006`, `SYS-007`, `SYS-008`, `SYS-009` |
| Test - ISO 16750-4 climatic chamber | `SYS-011` |
| Test - EMC chamber / UN R10 | `SYS-010` |
| Test - UDS diagnostics and timing | `SYS-012`, `SYS-013`, `SYS-014`, `SYS-015` |
| Test - security / penetration | `SYS-014`, `SYS-016`, `SYS-017`, `SYS-018`, `SYS-019` |
| Test - fault injection (network, E2E, actuator, OTA) | `SYS-007`, `SYS-020`, `SYS-021`, `SYS-022`, `SYS-026`, `SYS-027`, `SYS-029`, `SYS-030` |
| Analysis | `SYS-009`, `SYS-016`, `SYS-017`, `SYS-019`, `SYS-021`, `SYS-024`, `SYS-025`, `SYS-026`, `SYS-028` |
| Inspection | `SYS-012`, `SYS-016`, `SYS-018`, `SYS-024`, `SYS-025`, `SYS-028`, `SYS-029` |
| Demonstration | Not used as the primary method for `REQ-BODY-SYS-*`; used where a function page selects a vehicle walk-around or service-tool demonstration |

Sanity check: the union of the rows above contains `SYS-001` to `SYS-030`. Any new `REQ-BODY-SYS-*` must be added to at
least one row here and to the central matrix.

## 7. Open traceability items and gap tracking

| Item | Status | Owner / action |
|---|---|---|
| Function pages and deep dives are authored in parallel with this catalogue | Open | After they land, confirm every function requirement cites a need from [stakeholder-needs.md](stakeholder-needs.md) and a scenario from the body scenario index [`../05-scenarios/README.md`](../05-scenarios/README.md). |
| Canonical records `REQ-BODY-DOOR-014` and `REQ-BODY-EXT-011` must match their owning function pages exactly | Open | If the owning page refines ASIL, timing or verification, copy the refinement back into [requirements-catalogue.md](requirements-catalogue.md) in the same change. |
| SWC allocation names in Section 3 are candidate roles | Open | Replace with the final `SWC-*` IDs and `REQ-<ECU>-<SWC>-NNN` links from the ECU pages on [`ecus/`](../../../../ecus/). |
| Central matrix roll-up | Open | Mirror every body row in [`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md). |
| HARA confirmation of ASIL assignments | Open | Confirm QM/ASIL baseline values (`SYS-021`, `SYS-026`, `SYS-027`) and the anti-pinch ASIL when the body HARA is reviewed. |
| V-model feature specs (e.g. `specs/001-walk-away-locking/v-model/`) | Tracked separately | Paired REQ/ATP/SCN artifacts and generated matrix must reference the same body IDs. |

## References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| R1 | ISO 26262 package (parts 1-12, incl. Part 8 supporting processes) | <https://www.iso.org/publication/PUB200262.html> |
| R2 | ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses | <https://www.iso.org/standard/68391.html> |
| R3 | ISO/SAE 21434:2021, Cybersecurity engineering | <https://www.iso.org/standard/70918.html> |
| R4 | ISO/IEC/IEEE 15288:2023, System life cycle processes | <https://www.iso.org/standard/81702.html> |
| R5 | UN Regulation No. 48, installation of lighting and light-signalling devices | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| R6 | ISO 16750-2:2023, Electrical loads | <https://www.iso.org/standard/76119.html> |
| R7 | ISO 16750-4:2023, Climatic loads | <https://www.iso.org/standard/77580.html> |
| R8 | ISO 14229-1:2026, Unified diagnostic services (UDS) - Application layer | <https://www.iso.org/standard/87962.html> |
| R9 | UN Regulation No. 155, cyber security and cyber security management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> |
| R10 | UN Regulation No. 156, software update and software update management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> |
