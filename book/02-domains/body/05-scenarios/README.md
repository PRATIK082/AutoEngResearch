# Body Domain Scenarios

**Domain:** Body (`book/02-domains/body/`)  
**Scope:** Scenario library index for the body domain: ID blocks, category coverage, canonical examples and a representative sleep/wake sequence.  
**Status:** Draft (working baseline for review, 2026-12-25).  
**Conventions:** Scenario IDs are unique and immutable; records use the eight fields of [templates/scenario-template.md](../../../../templates/scenario-template.md) (Scenario ID, Title, Preconditions, Trigger, Expected Behavior, Fault Injection, Recovery, Linked Requirements) and the Given/When/Then form. Sources were accessed 2026-12-25.

## Purpose

The body scenario index connects body requirements (`REQ-BODY-*`) to testable situations (`SCN-BODY-*`) and verification methods. Authoritative scenario records live on the owning function page or deep dive; this file reserves and maps the ID blocks, lists the categories each page must cover, and provides a representative cross-cutting sequence.

Related pages:

- [Body README](../README.md) - [scope](../01-scope.md) - [ECUs and components](../02-ecus-and-components.md) - [requirements overview](../04-requirements/README.md) - [requirements catalogue](../04-requirements/requirements-catalogue.md) - [body traceability](../04-requirements/traceability.md) - [diagrams](../diagrams/README.md).
- Global [scenario library](../../../05-scenarios/README.md), [scenario conventions](../../../05-scenarios/scenario-conventions.md), [central traceability matrix](../../../04-requirements/traceability-matrix.md), playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only).
- [Function template](../../../../templates/function-template.md), [scenario template](../../../../templates/scenario-template.md), [requirement template](../../../../templates/requirement-template.md).

## 1. Scenario ID blocks

Every body function page and deep dive owns its scenario block from the playbook section 3.1. Do not define IDs outside a page's block; deep dives use their extension blocks and never reuse function-page IDs.

| Owner page | Scenario block | Linked requirement block | Notes |
|---|---|---|---|
| [exterior-lighting.md](../03-functions/exterior-lighting.md) | `SCN-BODY-EXT-011` to `SCN-BODY-EXT-020` | `REQ-BODY-EXT-011` to `REQ-BODY-EXT-030` | Canonical `SCN-BODY-EXT-012` (low beam activation with automatic light control) |
| [interior-lighting.md](../03-functions/interior-lighting.md) | `SCN-BODY-INT-001` to `SCN-BODY-INT-005` | `REQ-BODY-INT-001` to `REQ-BODY-INT-010` | Dome, ambient, dimming, theatre and sleep modes |
| [door-control.md](../03-functions/door-control.md) | `SCN-BODY-DOOR-001` to `SCN-BODY-DOOR-010` | `REQ-BODY-DOOR-001` to `REQ-BODY-DOOR-010` | Central/remote/keyless locking, child lock, soft close, power sliding door, ajar |
| [window-control.md](../03-functions/window-control.md) | `SCN-BODY-WIN-001` to `SCN-BODY-WIN-005` | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` | Canonical `SCN-BODY-WIN-001` anti-pinch scenario |
| [mirror-control.md](../03-functions/mirror-control.md) | `SCN-BODY-MIR-001` to `SCN-BODY-MIR-005` | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` | Adjust, fold, heat, memory, reverse tilt, stall |
| [seat-comfort.md](../03-functions/seat-comfort.md) | `SCN-BODY-SEAT-001` to `SCN-BODY-SEAT-005` | `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-010` | Manual adjustment, memory/NVM, anti-pinch and Hall fault, heater/NTC fault, LIN/low-voltage/sleep/wake |
| [climate-control.md](../03-functions/climate-control.md) | `SCN-BODY-CLI-001` to `SCN-BODY-CLI-005` | `REQ-BODY-CLI-001` to `REQ-BODY-CLI-010` | Auto/manual HVAC, defrost, rear zone, air quality, preconditioning |
| [wiper-and-washer.md](../03-functions/wiper-and-washer.md) | `SCN-BODY-WIP-001` to `SCN-BODY-WIP-005` | `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` | Intermittent/speed, rain sensor, washer, service position, stall |
| [access-and-security.md](../03-functions/access-and-security.md) | `SCN-BODY-DOOR-021` to `SCN-BODY-DOOR-030` and `SCN-BODY-ACC-001` to `SCN-BODY-ACC-005` | `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030`, `REQ-BODY-ACC-001` to `REQ-BODY-ACC-010` | Canonical `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` (walk-away locking) |
| [exterior-lighting.md](../deep-dives/exterior-lighting.md) deep dive | `SCN-BODY-EXT-021` to `SCN-BODY-EXT-030` | `REQ-BODY-EXT-031` to `REQ-BODY-EXT-045` | Lamp/LED failure, limp-home, telltales, welcome/goodbye detail |
| [seat-and-comfort.md](../deep-dives/seat-and-comfort.md) deep dive | `SCN-BODY-SEAT-011` to `SCN-BODY-SEAT-020` | `REQ-BODY-SEAT-011` to `REQ-BODY-SEAT-025` | Position, memory, heating, ventilation, massage, easy entry, occupant detection detail |
| [door-and-access.md](../deep-dives/door-and-access.md) deep dive | `SCN-BODY-DOOR-031` to `SCN-BODY-DOOR-040` | `REQ-BODY-DOOR-031` to `REQ-BODY-DOOR-045` | Keyless, walk-away, child lock, power sliding door, obstacle detection, theft alarm detail |

## 2. Scenario categories and example IDs

Every function page must cover the categories relevant to its function: normal operation, boundary conditions, sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics, and misuse/abuse where a security or tamper surface exists. Examples below are IDs **inside the allocated blocks**; titles, Given/When/Then text, fault injection and recovery are authoritative on the linked owner page.

| Category | What it exercises in the body domain | Example scenario IDs (allocated blocks) | Owner pages | Typical verification |
|---|---|---|---|---|
| **Normal operation** | Nominal lamp, lock, window, mirror, seat, climate, wiper and access flows | `SCN-BODY-EXT-012` (low beam with automatic light control), `SCN-BODY-DOOR-021` (walk-away locking), `SCN-BODY-WIN-001` (anti-pinch scenario), `SCN-BODY-SEAT-001`, `SCN-BODY-INT-001`, `SCN-BODY-MIR-001`, `SCN-BODY-CLI-001`, `SCN-BODY-WIP-001`, `SCN-BODY-DOOR-001`, `SCN-BODY-ACC-001` | [exterior lighting](../03-functions/exterior-lighting.md), [access and security](../03-functions/access-and-security.md), [window control](../03-functions/window-control.md), [seat comfort](../03-functions/seat-comfort.md), [interior lighting](../03-functions/interior-lighting.md), [mirror control](../03-functions/mirror-control.md), [climate control](../03-functions/climate-control.md), [wiper and washer](../03-functions/wiper-and-washer.md), [door control](../03-functions/door-control.md) | HIL, bench, vehicle |
| **Boundary condition** | Darkness threshold and hysteresis, 100 N anti-pinch edge, travel soft stops, rapid repeated requests, key-fob leaving the detection zone | `SCN-BODY-EXT-011`, `SCN-BODY-DOOR-022`, `SCN-BODY-WIN-002`, `SCN-BODY-SEAT-002`, `SCN-BODY-EXT-021`, `SCN-BODY-SEAT-011`, `SCN-BODY-DOOR-031` | [exterior lighting](../03-functions/exterior-lighting.md), [access and security](../03-functions/access-and-security.md), [window control](../03-functions/window-control.md), [seat comfort](../03-functions/seat-comfort.md), [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [door and access deep dive](../deep-dives/door-and-access.md) | HIL, bench, fault injection, vehicle |
| **Sensor failure** | Rain/light sensor invalid value or stuck, Hall sensor stuck/no-pulse, NTC open circuit, latch switch stuck | `SCN-BODY-EXT-012` (fault injection: light sensor invalid value), `SCN-BODY-SEAT-003`, `SCN-BODY-SEAT-004`, `SCN-BODY-EXT-022`, `SCN-BODY-DOOR-032` | [exterior lighting](../03-functions/exterior-lighting.md), [seat comfort](../03-functions/seat-comfort.md), [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [door and access deep dive](../deep-dives/door-and-access.md) | HIL, bench fault injection |
| **Actuator failure** | Lamp/LED open or short, motor stall, lock actuator fault, mirror motor stall, HVAC actuator fault | `SCN-BODY-EXT-023`, `SCN-BODY-DOOR-033`, `SCN-BODY-WIN-003`, `SCN-BODY-SEAT-012`, `SCN-BODY-MIR-003`, `SCN-BODY-CLI-003`, `SCN-BODY-WIP-003` | [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [door and access deep dive](../deep-dives/door-and-access.md), [window control](../03-functions/window-control.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [mirror control](../03-functions/mirror-control.md), [climate control](../03-functions/climate-control.md), [wiper and washer](../03-functions/wiper-and-washer.md) | HIL, bench, analysis |
| **Network loss** | CAN FD bus-off, LIN frame timeout, lost gateway frame, partial networking wake loss | `SCN-BODY-SEAT-005` (LIN timeout), `SCN-BODY-DOOR-034`, `SCN-BODY-EXT-024`, `SCN-BODY-CLI-004`, `SCN-BODY-WIP-004`, `SCN-BODY-MIR-004` | [seat comfort](../03-functions/seat-comfort.md), [door and access deep dive](../deep-dives/door-and-access.md), [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [climate control](../03-functions/climate-control.md), [wiper and washer](../03-functions/wiper-and-washer.md), [mirror control](../03-functions/mirror-control.md) | HIL, bench fault injection |
| **Low voltage** | Cold crank and brown-out, undervoltage shutdown, overvoltage, load dump | `SCN-BODY-SEAT-005` (low-voltage shutdown), `SCN-BODY-SEAT-013`, `SCN-BODY-DOOR-035`, `SCN-BODY-EXT-025`, `SCN-BODY-WIN-004`, `SCN-BODY-WIP-005` | [seat comfort](../03-functions/seat-comfort.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [door and access deep dive](../deep-dives/door-and-access.md), [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [window control](../03-functions/window-control.md), [wiper and washer](../03-functions/wiper-and-washer.md) | HIL, programmable supply, vehicle |
| **Sleep / wake** | Wake source validation, LIN/CAN wake, partial networking, sleep entry, quiescent current and wake latency | `SCN-BODY-SEAT-005` (sleep/wake), `SCN-BODY-DOOR-036`, `SCN-BODY-INT-004`, `SCN-BODY-EXT-026`, `SCN-BODY-SEAT-014`, `SCN-BODY-MIR-005` | [seat comfort](../03-functions/seat-comfort.md), [door and access deep dive](../deep-dives/door-and-access.md), [interior lighting](../03-functions/interior-lighting.md), [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [mirror control](../03-functions/mirror-control.md) | HIL, bench current measurement, vehicle |
| **Diagnostics** | DTC set/heal, debounce, freeze frame, UDS 0x19/0x22/0x2F/0x31 behaviour, diagnostic access control | `SCN-BODY-EXT-027`, `SCN-BODY-DOOR-037`, `SCN-BODY-SEAT-015`, `SCN-BODY-INT-005`, `SCN-BODY-SEAT-002` (NVM corruption and DTC) | [exterior lighting deep dive](../deep-dives/exterior-lighting.md), [door and access deep dive](../deep-dives/door-and-access.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md), [interior lighting](../03-functions/interior-lighting.md), [seat comfort](../03-functions/seat-comfort.md) | HIL, diagnostic tester, bench |
| **Misuse / abuse** | Relay/replay/jamming, forced lock, tamper attempts, unauthorized keyless or phone-as-key use | `SCN-BODY-ACC-002`, `SCN-BODY-ACC-004`, `SCN-BODY-DOOR-038`, `SCN-BODY-DOOR-023`, `SCN-BODY-SEAT-016` | [access and security](../03-functions/access-and-security.md), [door and access deep dive](../deep-dives/door-and-access.md), [seat and comfort deep dive](../deep-dives/seat-and-comfort.md) | Penetration test, HIL, vehicle |

## 3. Canonical scenario examples from `Task.md`

These records are mandatory examples and must stay consistent across the owning function pages, this index, the [body traceability overview](../04-requirements/traceability.md) and the [central traceability matrix](../../../04-requirements/traceability-matrix.md).

| Scenario ID | Index summary | Fault injection / recovery | Linked requirements | Owner page |
|---|---|---|---|---|
| `SCN-BODY-EXT-012` | Low beam activation with automatic light control | Fault injection: light sensor invalid value. Recovery: default to manual switch state and set DTC. | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012` | [exterior-lighting.md](../03-functions/exterior-lighting.md) |
| `SCN-BODY-DOOR-021` | Walk-away locking, normal outcome (all key fobs leave the interior zone and all doors are closed) | See owner page for the recorded fault-injection and recovery fields | `REQ-BODY-DOOR-014` | [access-and-security.md](../03-functions/access-and-security.md) |
| `SCN-BODY-DOOR-022` | Walk-away locking, boundary/fault outcome (for example key fob remains inside, door ajar, timeout or lock-actuator fault) | See owner page | `REQ-BODY-DOOR-014` | [access-and-security.md](../03-functions/access-and-security.md) |
| `SCN-BODY-WIN-001` | Anti-pinch window scenario | See owner page | `REQ-BODY-WIN-001` | [window-control.md](../03-functions/window-control.md) |
| `SCN-BODY-SEAT-005` | LIN timeout, low-voltage shutdown, sleep/wake and occupant-classification fault | LIN open/short, supply dip to 6 V (illustrative), sleep/wake cycle; outputs de-energized, DTC stored | `REQ-BODY-SEAT-004`, `REQ-BODY-SEAT-008`, `REQ-BODY-SEAT-009`, `REQ-BODY-SEAT-010` | [seat-comfort.md](../03-functions/seat-comfort.md) |

## 4. Scenario coverage rules

- **Per function page:** at least three Given/When/Then scenarios, covering normal, boundary and fault behaviour, and across the page all relevant categories from section 2 (normal, boundary, sensor failure, actuator failure, network loss, low voltage, sleep/wake, diagnostics; misuse/abuse where a security surface exists).
- **Bidirectional links:** every scenario links at least one `REQ-BODY-*`; every requirement links at least one scenario. The requirement table's `Scenarios` / `Linked Scenarios` column and the scenario's `Linked Requirements` field must agree.
- **Record fields:** use all eight fields from [templates/scenario-template.md](../../../../templates/scenario-template.md); use `None` and `Not applicable` only when fault injection or recovery genuinely does not apply.
- **Testability:** name preconditions, trigger, observable expected behaviour, timing/tolerances, fault injection, recovery/DTC, and a verification method (HIL, bench, vehicle, fault injection, analysis, inspection, demonstration). Quantitative values need a public source or an `(illustrative)` marker; examples are the 2 s walk-away lock delay (`REQ-BODY-DOOR-014`) and the 300 ms low-beam target (`REQ-BODY-EXT-011`).
- **Safety and security:** scenarios that exercise ASIL-relevant functions state the safe state and degradation; misuse/abuse scenarios trace to security requirements (`REQ-BODY-SYS-017`, `REQ-BODY-SYS-019`) and to the TARA under ISO/SAE 21434.
- **No ID drift:** never move a scenario to another block; never renumber; use the next free ID in the block; mark deprecated records instead of deleting and reusing the ID. Update the owning page, this index, [traceability.md](../04-requirements/traceability.md) and the central matrix in the same change.

## 5. Representative sleep/wake sequence

This illustrative sequence shows a body wake from parked sleep and a coordinated sleep entry. It supports the system-level power and network requirements (`REQ-BODY-SYS-001` to `REQ-BODY-SYS-005`, `REQ-BODY-SYS-020` to `REQ-BODY-SYS-023`) and the body-domain sleep/wake category above. Timing values are illustrative engineering assumptions; see [power-modes.md](../../../01-vehicle-ee-architecture/power-modes.md) for the vehicle-level model.

```mermaid
sequenceDiagram
    participant DRV as Driver
    participant SW as Door switch
    participant DM as Door module
    participant ZC as Zone controller
    participant BCM as BCM
    participant LD as Lighting driver

    Note over DM,ZC: Parked sleep, CAN FD and LIN sub-buses asleep
    DRV->>SW: Opens door or presses unlock
    SW->>DM: Wake event via hardwire or LIN
    DM->>ZC: Wake request on CAN FD
    ZC->>BCM: Wake notification and KL15 state
    BCM->>BCM: EcuM startup and state restore
    BCM->>LD: LIN wake-up and interior lamp request
    LD-->>BCM: Lamp status and load diagnostics
    BCM-->>ZC: Network management keep awake
    Note over BCM: Debounce wake inputs and restore stored configuration
    Note over ZC,BCM: No valid activity after timeout, coordinated sleep request
    ZC->>DM: Network management sleep request
    BCM->>LD: LIN go-to-sleep
    DM-->>ZC: Sleep acknowledgement
    BCM-->>ZC: Sleep acknowledgement
    Note over DM,LD: Body nodes asleep, quiescent current verified
```

## 6. Status and open items

- Function-page and deep-dive scenario records are authored by their owning function agents in this wave; this index reserves the blocks and documents the category coverage expected from each owner.
- Cross-cutting scenario references attached to `REQ-BODY-SYS-001` to `REQ-BODY-SYS-030` are recorded with those requirements in [requirements-catalogue.md](../04-requirements/requirements-catalogue.md); they are maintained separately from the function-page and deep-dive blocks listed in section 1 and are not redefined on function pages.
- Examples such as `SCN-BODY-SEAT-005` cite the illustrative DTCs and thresholds used on their owner page; confirm those values against the owner page before reuse.
- Scenario timing budgets (wake latency, LIN timeout, lamp response, anti-pinch reversal) are partly illustrative and need OEM or supplier confirmation.

## Reality cross-check

| Claim | Source | Notes |
|---|---|---|
| Test-case specifications should state preconditions, inputs, expected behaviour with tolerances, and pass/fail criteria | [ISO 26262-8:2018](https://www.iso.org/standard/68390.html) | Scenario record fields map to these test-case elements; accessed 2026-12-25 |
| Verification should include positive and negative tests, including fault injection | [VDA QMC Automotive SPICE PAM v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf); [UL Solutions - Automotive SPICE SWE.6 guide](https://www.ul.com/sis/resources/process-swe-6) | ASPICE practice; accessed 2026-12-25 |
| Cybersecurity engineering requires threat-oriented analysis and misuse/abuse consideration fed into requirements and verification | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Normative; accessed 2026-12-25 |
| Vehicle cybersecurity threats include relay, replay, denial-of-service and malicious diagnostic/message attacks | [UN Regulation No. 155, Annex 5 (consolidated text)](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005); [UN Regulation No. 155 OJ](https://eur-lex.europa.eu/eli/reg/2021/387/oj) | Normative; accessed 2026-12-25 |
| Power-window anti-pinch must detect obstruction and reverse before 100 N closing force | [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN Regulation No. 21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) | Normative; scope and test rods differ by market; accessed 2026-12-25 |
| Automatic dipped-beam control switches on within 2 s below 1000 lux and off after more than 5 s and no more than 300 s above 7000 lux | [UN Regulation No. 48 (09 series, consolidated 2026)](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) | Normative; the 300 ms target in `REQ-BODY-EXT-011` is stricter and illustrative; accessed 2026-12-25 |

## References

1. AutoEngResearch - Spec Kit + V-Model playbook (`../../../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - section 3 (ID rules), section 4 (requirement format), section 5 (scenario format), section 6 (Mermaid rules).
2. [Scenario template](../../../../templates/scenario-template.md); [function template](../../../../templates/function-template.md); [requirement template](../../../../templates/requirement-template.md).
3. [Global scenario library](../../../05-scenarios/README.md) and [scenario conventions](../../../05-scenarios/scenario-conventions.md).
4. [Central traceability matrix](../../../04-requirements/traceability-matrix.md); [body traceability overview](../04-requirements/traceability.md); [requirements catalogue](../04-requirements/requirements-catalogue.md).
5. [ISO 26262-8:2018](https://www.iso.org/standard/68390.html) (accessed 2026-12-25).
6. [VDA QMC - Automotive SPICE Process Assessment Model v4.0](https://vda-qmc.de/wp-content/uploads/2023/12/Automotive-SPICE-PAM-v40.pdf); [UL Solutions - Automotive SPICE SWE.6 Guide](https://www.ul.com/sis/resources/process-swe-6) (accessed 2026-12-25).
7. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [UN Regulation No. 155 consolidated text with Annex 5](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005) (accessed 2026-12-25).
8. [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN Regulation No. 21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf); [UN Regulation No. 48 (09 series, consolidated 2026)](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng) (accessed 2026-12-25).
9. [ADR-002 - Separate requirements, scenarios, and design artifacts](../../../../adr/ADR-002-separate-requirements-scenarios-and-design-artifacts.md).
