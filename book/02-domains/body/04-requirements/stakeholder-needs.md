# Body Stakeholder Needs

**Domain:** Body  
**Scope:** Stakeholder needs (`StR-BODY-<AREA>-NNN`) that drive body-domain requirements.  
**Owners:** Body domain working group; reviewed with systems engineering, safety, cybersecurity and homologation roles.  
**Status:** Draft (working baseline for review, 2026-12-25).

## Purpose

This file is the top of the body-domain requirements chain. Every body requirement in
[`requirements-catalogue.md`](requirements-catalogue.md) and in the nine body function pages must trace upward to one
or more stakeholder needs recorded here, and downward to at least one scenario and one verification method. The
retention of this chain supports ASPICE traceability and the V-model evidence expected by ISO 26262-8 and
ISO/IEC/IEEE 15288:2023 ([ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html)).

## How to read a need

| Field | Meaning |
|---|---|
| ID | Immutable identifier `StR-BODY-<AREA>-NNN`. `<AREA>` is one of `ACCESS`, `EXT`, `DOOR`, `WIN`, `SEAT`, `CLI`, `WIP`, `MIR`, `PWR`. |
| Title | Short noun phrase. |
| Need | What the stakeholder needs the vehicle/body system to achieve, stated in stakeholder language (not a design). |
| Source | Stakeholder role and, where applicable, the regulation or canonical source that makes the need mandatory. |
| Rationale | Why the need matters (safety, regulatory, comfort, quality, cost of ownership). |
| Priority | High (must-have / regulated / safety-relevant), Medium (expected core feature), Low (differentiator / convenience). |

**Priority key:** High = required for sale, type approval or safety; Medium = expected by the target customer; Low =
comfort or brand differentiator.

## Need summary

| Area | Needs | Primary function pages |
|---|---|---|
| Access and security (`ACCESS`) | 5 | [access-and-security.md](../03-functions/access-and-security.md), [door-control.md](../03-functions/door-control.md) |
| Exterior lighting (`EXT`) | 5 | [exterior-lighting.md](../03-functions/exterior-lighting.md) |
| Door control (`DOOR`) | 5 | [door-control.md](../03-functions/door-control.md), [access-and-security.md](../03-functions/access-and-security.md) |
| Windows and sunroof (`WIN`) | 5 | [window-control.md](../03-functions/window-control.md) |
| Seats and comfort (`SEAT`) | 5 | [seat-comfort.md](../03-functions/seat-comfort.md) |
| Climate control (`CLI`) | 5 | [climate-control.md](../03-functions/climate-control.md) |
| Wipers and washers (`WIP`) | 5 | [wiper-and-washer.md](../03-functions/wiper-and-washer.md) |
| Mirrors (`MIR`) | 5 | [mirror-control.md](../03-functions/mirror-control.md) |
| Body power, sleep/wake and lifecycle (`PWR`) | 5 | Cross-cutting; see [requirements-catalogue.md](requirements-catalogue.md) and [traceability.md](traceability.md) |
| **Total** | **45** | |

Regulatory drivers named in this file are real type-approval or safety frameworks: UN Regulation No. 48 for lighting
installation, UN Regulations Nos. 148 and 149 for light-signalling and road-illumination devices, UN Regulation No. 116
for anti-theft protection, UN Regulation No. 11 for door latches, UN Regulation No. 121 for controls and tell-tales,
UN Regulation No. 10 for EMC, UN Regulations Nos. 155 and 156 for cybersecurity and software updates, ISO 26262 for
functional safety, ISO/SAE 21434 for cybersecurity engineering, and US FMVSS Nos. 118 and 206 for power windows and
door locks. Full URLs and access dates are listed under [References](#references).

## Access and security (`StR-BODY-ACCESS`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-ACCESS-001 | Keyless entry and start convenience | Lock, unlock and authorize propulsion without removing the key fob from pocket or bag (passive entry and passive start). | End customer / vehicle owner (OEM voice of customer) | Core convenience expectation; reduces fumbling in rain, dark or with cargo. | High |
| StR-BODY-ACCESS-002 | Unauthorized-use protection | Prevent the vehicle from being unlocked, started or driven away by an unauthorized person; immobilize and alarm as fitted. | Vehicle owner; theft insurer; homologation authority (UN R116, UN R155) | Theft protection and insurance/type-approval requirement; UN R116 Parts I-IV cover devices against unauthorized use, alarm systems and immobilizers. | High |
| StR-BODY-ACCESS-003 | Walk-away locking and anti-lock-in | Prevent accidental lock-in and theft; lock vehicle when key fobs leave interior zone and doors are closed. | End customer / vehicle owner; canonical need from `Task.md` | Removes the risk that a driver forgets to lock the vehicle or locks keys inside; direct source of `REQ-BODY-DOOR-014`. | High |
| StR-BODY-ACCESS-004 | Locking feedback and vehicle finder | Give clear audible and visual confirmation of lock/unlock and alarm state, and allow the driver to locate the vehicle in a parking area. | End customer / vehicle owner | Driver confidence that the vehicle is locked; UN R48 recognises an answer-back signal to help the user find the vehicle under park conditions. | Medium |
| StR-BODY-ACCESS-005 | Resilience against relay, replay and jamming attacks | Resist relay, replay, jamming and fuzzing attacks on keyless entry, key fobs and digital keys, and degrade without stranding or endangering the user. | Cybersecurity officer; vehicle owner (ISO/SAE 21434, UN R155, UN R116 Annex 11) | Keyless systems are an externally reachable attack surface; ISO/SAE 21434 requires cybersecurity risk management across the lifecycle. | High |

## Exterior lighting (`StR-BODY-EXT`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-EXT-001 | Automatic visibility in low ambient light | Automatically switch on low beam when ambient light falls below the darkness threshold (dusk, tunnel, heavy rain) so the driver can see and be seen. | Driver / vehicle owner; homologation authority (UN R48 Annex 13) | UN R48 Annex 13 defines automatic dipped-beam switching conditions and response times; reduces driver workload and crashes at night. | High |
| StR-BODY-EXT-002 | Type-approved lighting installation and functions | Provide low beam, high beam, daytime running lamps, position lamps, turn indicators, stop lamps, reversing lamps and rear fog lamps that meet installation and device type-approval requirements. | Homologation authority; vehicle owner (UN R48, UN R148, UN R149) | Lighting is a mandatory type-approval item; UN R48 governs installation while UN R148 and UN R149 govern light-signalling and road-illumination devices. | High |
| StR-BODY-EXT-003 | Lighting status and failure indication | Tell the driver when mandatory lighting functions are active or have failed (tell-tale, indicator, lamp-out warning). | Driver; homologation authority (UN R48, UN R121) | Driver must know whether lights are on and whether a lamp has failed; UN R121 identifies tell-tales and UN R48 requires a failure tell-tale for specified lamps. | High |
| StR-BODY-EXT-004 | Glare-free beam management | Switch between low beam and high beam and manage front fog lamps and DRL so that other road users are not dazzled. | Driver; other road users | UN R48 requires main-beam headlamps to be switched off when dipped-beam conditions apply; glare is a safety hazard. | High |
| StR-BODY-EXT-005 | Lamp failure detection and serviceability | Detect failed bulbs/LED segments, degrade gracefully and notify the driver; allow a technician to diagnose the fault via DTC. | Service organisation; vehicle owner | Maintains visibility and type-approval compliance; enables right-first-time repair. | Medium |

## Door control (`StR-BODY-DOOR`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-DOOR-001 | Occupant containment and safe exit | Keep doors securely latched during normal driving and in a crash, allow occupants to exit, and support child locking of rear doors. | Vehicle occupant; homologation authority (UN R11, FMVSS No. 206) | UN R11 and FMVSS No. 206 specify door latch and retention performance to reduce ejection risk; UN R11 also defines a door closure warning system. | High |
| StR-BODY-DOOR-002 | Door ajar and latch status awareness | Detect and indicate to the driver when any door, bonnet or boot is open or not fully latched. | Driver; homologation authority (UN R11, UN R116) | An unlatched door is a safety and theft risk; UN R11/FMVSS 206 require a visual door closure warning when a latch is not fully latched. | High |
| StR-BODY-DOOR-003 | Central locking convenience | Lock and unlock all doors, boot and fuel/charge flap from the interior switch, key fob, mechanical key and authorized digital key. | Vehicle owner / driver | Basic expected function; must work through multiple authorized channels. | High |
| StR-BODY-DOOR-004 | Powered door obstruction protection | Stop and reverse a powered sliding door on obstruction and prevent power opening while the vehicle is moving. | Occupant; pedestrian; vehicle owner | Prevents injury and damage; powered closures must not trap a person or hit an obstacle. | Medium |
| StR-BODY-DOOR-005 | Mechanical and electrical fail-safe access | Allow mechanical key or manual release and diagnostic service access when power or electronics fail, without trapping occupants. | Vehicle owner; service technician; rescue services | A dead battery or ECU fault must not lock occupants in or block service access. | Medium |

## Windows and sunroof (`StR-BODY-WIN`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-WIN-001 | Anti-pinch occupant protection | Stop and reverse closing windows and sunroof before the closing force can injure an occupant (force limit 100 N in UN R21 and FMVSS No. 118). | Occupant (especially children); homologation authority (UN R21, FMVSS No. 118) | UN R21 paragraph 5.8 and FMVSS No. 118 clause S5 require automatic reversal before 100 N or rod contact; entrapment can be fatal. | High |
| StR-BODY-WIN-002 | One-touch and global comfort operation | Provide one-touch auto-up/auto-down and global open/close from the driver position and remote key. | Vehicle owner / driver | Core convenience feature; one-touch closing must retain anti-pinch protection. | Medium |
| StR-BODY-WIN-003 | Rear window child lockout | Allow the driver to disable rear window switches to protect children in the rear seat. | Parent / driver | Prevents unintended rear window operation by children. | Medium |
| StR-BODY-WIN-004 | Stall and thermal protection | Detect motor stall and over-temperature, inhibit repeated operation and protect the mechanism from damage. | Vehicle owner; service organisation | Increases durability and avoids smoke or fire risk from a stalled motor. | Medium |
| StR-BODY-WIN-005 | Safe behaviour across power modes | Complete or safely stop window motion on power-mode change, retain known position and prevent unintended movement after wake or reset. | Driver; vehicle owner | Prevents surprise motion and loss of position. | Medium |

## Seats and comfort (`StR-BODY-SEAT`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-SEAT-001 | Comfortable posture adjustment | Adjust seat position, height, backrest, cushion, lumbar support and headrest electrically to suit the occupant. | Driver; passengers | Core comfort and ergonomics expectation for long journeys. | High |
| StR-BODY-SEAT-002 | Memory and easy entry/exit | Store and recall seat and mirror positions for multiple drivers and move the seat for easy entry/exit without trapping occupants. | Driver / vehicle owner | Multi-driver families expect one-touch recall; movement must not injure occupants. | Medium |
| StR-BODY-SEAT-003 | Safe seat motion under obstruction | Limit seat adjustment force and inhibit or stop motion on obstruction, during unsafe vehicle states or when an occupant or child seat is at risk. | Occupant; safety engineer | Motorized seat mechanisms can trap limbs or cargo; fault reaction must move to a safe state. | High |
| StR-BODY-SEAT-004 | Seat heating, ventilation and massage | Provide controllable heating, ventilation and massage with over-temperature protection and low parasitic drain when parked. | Driver; passengers | Comfort expectation; over-temperature can burn occupants or damage the seat. | Medium |
| StR-BODY-SEAT-005 | Occupant detection and belt-reminder support | Provide occupant presence/classification information to the restraint system for belt reminders and airbag enable/disable decisions. | Safety system; homologation authority | Occupant classification affects airbag deployment strategy and belt-reminder compliance. | High |

## Climate control (`StR-BODY-CLI`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-CLI-001 | Cabin thermal comfort | Maintain the set cabin temperature, air distribution and fan level automatically or manually for all seating zones. | Driver; passengers | Core comfort expectation and driver alertness. | High |
| StR-BODY-CLI-002 | Windscreen and window defrost/demist | Provide rapid windscreen and side-window defrost/demist capability that restores visibility in cold or humid conditions. | Driver; homologation authority | Visibility is a regulatory and safety requirement; UN R48 and regional defrost/demist rules require effective demisting performance. | High |
| StR-BODY-CLI-003 | Air quality and freshness | Select fresh or recirculated air, filter particulates and prevent window fogging and odour build-up. | Occupant; driver | Air quality affects comfort and alertness; recirculation must still prevent fogging. | Medium |
| StR-BODY-CLI-004 | Energy-efficient climate operation | Limit climate power draw and coordinate with stop-start, battery state and electric range without compromising visibility. | OEM energy management; vehicle owner | Reduces fuel/energy consumption and CO2; protects 12 V battery during idle. | Medium |
| StR-BODY-CLI-005 | Remote preconditioning and fault reporting | Allow cabin preconditioning before the trip, and report actuator/sensor faults and status without unexpected actuation on wake-up. | Vehicle owner; service organisation | Comfort and EV ownership expectation; diagnostics enable service. | Low |

## Wipers and washers (`StR-BODY-WIP`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-WIP-001 | Clear windscreen in rain and snow | Clear the windscreen with adjustable intermittent, low and high wiper speeds and automatic rain-sensing operation. | Driver; vehicle owner | Visibility in adverse weather is a primary safety need. | High |
| StR-BODY-WIP-002 | Effective washer fluid delivery | Spray washer fluid ahead of the wiper sweep and warn the driver when fluid is low; avoid freezing in cold climates. | Driver; vehicle owner | Washer function is required to clean the windscreen; frozen fluid or an empty reservoir degrades visibility. | Medium |
| StR-BODY-WIP-003 | Park position and snow-load protection | Park wipers in the designated position and protect the motor and linkage under stall or snow-load conditions. | Driver; service organisation | Park position is a type-approval and visibility concern; stall protection avoids motor burnout. | Medium |
| StR-BODY-WIP-004 | Automatic rain and lighting coordination | Automatically activate wipers when rain is detected and coordinate wiper speed with lighting or automatic light control. | Driver | Reduces distraction; supports automatic visibility functions. | Medium |
| StR-BODY-WIP-005 | Service position and limp-home degradation | Provide a wiper service position for blade replacement, detect motor/sensor failure and provide limp-home visibility with a DTC. | Service technician; driver | Serviceability and degraded operation in a safety-relevant visibility function. | Medium |

## Mirrors (`StR-BODY-MIR`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-MIR-001 | Rearward visibility | Provide electrically adjustable exterior and interior mirrors with an adequate field of view and defrost/demist function. | Driver; homologation authority | Rearward visibility is a legal and safety requirement; mirrors must be adjustable from the driving position. | High |
| StR-BODY-MIR-002 | Power fold and auto-fold | Fold exterior mirrors when parked/locked and unfold on unlock to protect them in narrow spaces. | Vehicle owner | Prevents mirror damage in tight parking and car washes. | Medium |
| StR-BODY-MIR-003 | Heated mirror glass | Heat mirror glass at low temperature or when wet to preserve visibility. | Driver | Improves rearward visibility in frost and rain. | Medium |
| StR-BODY-MIR-004 | Memory and reverse kerb view | Recall mirror positions with the seat memory and tilt the passenger mirror downward in reverse to show the kerb. | Driver | Parking convenience and wheel/tyre protection. | Low |
| StR-BODY-MIR-005 | Fail-safe mirror position and stall protection | On actuator/sensor failure, leave the mirror in a safe visible position, stop drive on stall and report a DTC. | Driver; service organisation | Prevents mirror glass from being left misaligned or the actuator burning out. | Medium |

## Body power, sleep/wake and lifecycle (`StR-BODY-PWR`)

| ID | Title | Need | Source (stakeholder role) | Rationale | Priority |
|---|---|---|---|---|---|
| StR-BODY-PWR-001 | Minimal quiescent current and fast wake | Minimize battery drain while parked, enter sleep deterministically, and wake body functions quickly on valid wake events. | Vehicle owner; OEM quality (12 V battery drain) | Quiescent current drain is a leading cause of no-start complaints; ISO 16750 and OEM power budgets bound the sleep current. | High |
| StR-BODY-PWR-002 | Robust operation across supply and climate extremes | Operate correctly over the specified low/high supply-voltage range, cold crank, load dump and ambient temperature extremes, and survive reverse polarity without damage. | Vehicle owner; OEM quality; validation engineer (ISO 16750-2, ISO 16750-4, UN R10) | ISO 16750-2 defines electrical loads and ISO 16750-4 defines climatic loads; field failures often occur at voltage and temperature extremes. | High |
| StR-BODY-PWR-003 | Coordinated power modes | Coordinate OFF, ACC, RUN, CRANK, SLEEP and WAKE states across body ECUs and networks without lost or spurious commands. | Vehicle architect; systems engineer | Conflicting power-mode state causes actuator glitches, flat batteries and loss of function. | High |
| StR-BODY-PWR-004 | Diagnosability, service and configuration | Provide UDS diagnostics, DTCs, variant coding and actuator tests to service technicians with security controls on writes and routines. | Service organisation; dealership; type-approval authority (ISO 14229-1) | ISO 14229-1 UDS is the industry diagnostic interface; service efficiency and right-to-repair depend on it. | High |
| StR-BODY-PWR-005 | Secure software update and lifecycle traceability | Support secure OTA and workshop software updates with rollback and readable software versions for the life of the vehicle. | OEM software lifecycle owner; vehicle owner (UN R156, ISO 24089) | UN R156 requires a software update management system; ISO 24089 defines software update engineering requirements. | Medium |

## Need-to-requirement trace summary

| Need area | Cross-cutting requirements | Function-specific requirements |
|---|---|---|
| `StR-BODY-ACCESS-*` | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016` to `REQ-BODY-SYS-019`, `REQ-BODY-SYS-024`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` (canonical `REQ-BODY-DOOR-014` from `StR-BODY-ACCESS-003`), `REQ-BODY-ACC-001` to `REQ-BODY-ACC-010` |
| `StR-BODY-EXT-*` | `REQ-BODY-SYS-009`, `REQ-BODY-SYS-010`, `REQ-BODY-SYS-028` | `REQ-BODY-EXT-011` to `REQ-BODY-EXT-030` (canonical `REQ-BODY-EXT-011` from `StR-BODY-EXT-001`), deep dive `REQ-BODY-EXT-031` to `REQ-BODY-EXT-045` |
| `StR-BODY-DOOR-*` | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027`, `REQ-BODY-SYS-028` | `REQ-BODY-DOOR-001` to `REQ-BODY-DOOR-010`, `REQ-BODY-DOOR-011` to `REQ-BODY-DOOR-030` |
| `StR-BODY-WIN-*` | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | `REQ-BODY-WIN-001` to `REQ-BODY-WIN-010` |
| `StR-BODY-SEAT-*` | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | `REQ-BODY-SEAT-001` to `REQ-BODY-SEAT-010`, deep dive `REQ-BODY-SEAT-011` to `REQ-BODY-SEAT-025` |
| `StR-BODY-CLI-*` | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-020`, `REQ-BODY-SYS-023` | `REQ-BODY-CLI-001` to `REQ-BODY-CLI-010` |
| `StR-BODY-WIP-*` | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` |
| `StR-BODY-MIR-*` | `REQ-BODY-SYS-020`, `REQ-BODY-SYS-027` | `REQ-BODY-MIR-001` to `REQ-BODY-MIR-010` |
| `StR-BODY-PWR-*` | `REQ-BODY-SYS-001` to `REQ-BODY-SYS-013`, `REQ-BODY-SYS-022`, `REQ-BODY-SYS-023`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030` | All function pages (power-mode and sleep/wake scenarios) |

The authoritative mapping is in the central traceability matrix at
[`../../../04-requirements/traceability-matrix.md`](../../../04-requirements/traceability-matrix.md); the body-level view is
in [`traceability.md`](traceability.md).

## References

All URLs accessed 2026-12-25.

| Ref | Source | URL |
|---|---|---|
| R1 | UN Regulation No. 48, installation of lighting and light-signalling devices (09 series, consolidated 2026) | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> |
| R2 | UN Regulation No. 148, light-signalling devices | <https://unece.org/transport/documents/2021/05/standards/un-regulation-no-148-light-signalling-devices-lsd> |
| R3 | UN Regulation No. 149, road illumination devices | <https://unece.org/transport/documents/2021/05/standards/un-regulation-no-149-road-illumination-devices-rid> |
| R4 | UN Regulation No. 116, protection of motor vehicles against unauthorized use (Revision 1 PDF) | <https://unece.org/sites/default/files/2023-09/R116r1e.pdf> |
| R5 | UN Regulation No. 11, door latches and door retention components | <https://eur-lex.europa.eu/eli/reg/2019/1354> |
| R6 | UN Regulation No. 121, identification of controls, tell-tales and indicators | <https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140> |
| R7 | UN Regulation No. 10, electromagnetic compatibility (consolidated 2026) | <https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng> |
| R8 | UN Regulation No. 21, interior fittings, Rev.2 Amend.4 (2025) | <https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf> |
| R9 | UN Regulation No. 155, cyber security and cyber security management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> |
| R10 | UN Regulation No. 156, software update and software update management system | <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> |
| R11 | 49 CFR 571.118, FMVSS No. 118, power-operated window, partition and roof panel systems | <https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118> |
| R12 | 49 CFR 571.206, FMVSS No. 206, door locks and door retention components | <https://www.ecfr.gov/current/title-49/section-571.206> |
| R13 | ISO 26262-3:2018, Road vehicles - Functional safety - Part 3: Concept phase | <https://www.iso.org/standard/68385.html> |
| R14 | ISO/SAE 21434:2021, Road vehicles - Cybersecurity engineering | <https://www.iso.org/standard/70918.html> |
| R15 | ISO 16750-2:2023, Road vehicles - Environmental conditions and testing for electrical and electronic equipment - Part 2: Electrical loads | <https://www.iso.org/standard/76119.html> |
| R16 | ISO 16750-4:2023, Road vehicles - Environmental conditions and testing for electrical and electronic equipment - Part 4: Climatic loads | <https://www.iso.org/standard/77580.html> |
| R17 | ISO 14229-1:2026, Road vehicles - Unified diagnostic services (UDS) - Part 1: Application layer | <https://www.iso.org/standard/87962.html> |
| R18 | ISO 24089:2023, Road vehicles - Software update engineering | <https://www.iso.org/standard/77796.html> |
| R19 | ISO/IEC/IEEE 15288:2023, Systems and software engineering - System life cycle processes | <https://www.iso.org/standard/81702.html> |
