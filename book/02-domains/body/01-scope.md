# Body Domain Scope and Boundaries

**Domain:** Body (`book/02-domains/body/`)  
**Scope:** In-scope and out-of-scope functions, domain boundaries, lifecycle coverage, ASIL expectations and working assumptions for the body domain.  
**Status:** Draft (working baseline for review, 2026-12-25).  
**Conventions:** **normative** = standard or regulation clause; **vendor** = datasheet or supplier claim; **assumption** = engineering estimate; *(illustrative)* = example value not sourced from a standard. Sources were accessed 2026-12-25.

## Purpose

This page fixes the boundary of the body domain before requirements, scenarios, interfaces and failure modes are read. It exists so that:

- every body function has one owning page and every neighbouring domain knows what it provides and consumes;
- requirements can be traced to an owner and a lifecycle phase instead of ending at an ambiguous domain edge;
- safety and security expectations are stated as explicit assumptions rather than hidden in function pages.

Related pages: [body README](README.md) - [ECUs and components](02-ecus-and-components.md) - [requirements overview](04-requirements/README.md) - [scenario index](05-scenarios/README.md) - [diagrams](diagrams/README.md).

## 1. In-scope and out-of-scope

| Area | In scope in the body domain | Out of scope / owned elsewhere |
|---|---|---|
| Exterior lighting | Low beam, high beam, DRL, position, turn indicator, brake, reverse, rear fog, hazard, welcome/goodbye, automatic light control, lamp/LED failure detection, telltales | Light-source type approval testing (UN R148/R149 test houses), ADAS high-beam assistance decision logic (request only), body harness physical design |
| Interior lighting | Dome, reading, ambient and footwell lamps, dimming, theatre and sleep modes | Infotainment ambient-light theming UI and audio/visual content |
| Doors and closures | Central locking, remote and keyless entry, child lock, soft close, power sliding door, obstacle detection, door-ajar/latch status | Door structure, hinges, crashworthiness of latches (chassis/body-in-white and type-approval engineering), mechanical key cylinder design |
| Windows and sunroof | One-touch up/down, anti-pinch, global close, ventilation mode, child lockout, thermal and stall protection | Glass, regulator mechanism and sunroof mechanical design |
| Mirrors | Power adjust, fold, heat, auto-dim, memory, reverse tilt, mirror indicator drive, camera-mirror washer interface | Mirror housing/glass design and rearward field-of-view approval |
| Seats and comfort | Position adjustment, memory, easy entry/exit, heating, ventilation, massage, lumbar, occupant detection/classification, anti-pinch | Seat frame and cushion mechanics, airbag/restraint deployment logic (restraint ECU consumes occupant classification) |
| Cabin climate | HVAC control, automatic mode, defrost/demist, rear zone, air quality, recirculation, remote preconditioning requests | Refrigerant circuit and heat-pump hardware, battery/e-drive thermal management (powertrain) |
| Wipers and washers | Intermittent/low/high wipe, rain-sensing wipe, washer pump, headlamp washer, service position, winter mode | Wiper linkage mechanics and washer nozzle/fluid design |
| Access and security | Immobilizer interface, alarm and intrusion detection, walk-away locking, phone-as-key authorisation and execution | RF/UWB/BLE transport and key-fob hardware (connectivity/access hardware), cloud key provisioning backend |
| Body power, sleep/wake and lifecycle | Body power-mode coordination, sleep/wake, partial networking, quiescent-current behaviour, UDS diagnostics, variant coding, OTA participation of body ECUs | Vehicle power-distribution policy, battery management, OTA campaign creation and backend, vehicle-level network routing |
| Body ECUs and network segments | BCM, door modules, seat modules, lighting drivers, zone-controller body function, body LIN sub-buses, body CAN FD signals | Central gateway/HPC routing, Ethernet backbone design, zone-controller hardware platform ownership |

## 2. Domain boundaries with other domains

| Neighbour | Body provides to neighbour | Neighbour provides to body | Typical carrier | Boundary rules |
|---|---|---|---|---|
| **Chassis** | Brake-lamp and EPB status requests, hazard request, telltale status, body load status | Vehicle speed, wheel speeds, steering angle, brake-pedal/switch state, reverse signal, stability/ESC state, EPB request | CAN FD backbone through zone controller; hardwire where safety requires | Chassis owns braking, steering and stability; body lights lamps, reports telltales and applies closure interlocks. Brake lamp function belongs to exterior lighting even though pedal/brake state comes from chassis/ESP. |
| **Powertrain** | Cabin climate load request, 12 V load-shed status, body wake/hold requests, remote preconditioning request | Power mode/terminal state, vehicle speed, gear and reverse state, HV battery state of charge, charging status, HV/thermal availability, crash/power-down notifications | CAN FD backbone; hardwire ignition/terminal signals | Powertrain owns propulsion, HV battery and battery/e-drive thermal management. Body owns cabin HVAC and 12 V body loads. Power-mode state machine is coordinated between BCM/zone controller and powertrain VCU. |
| **ADAS** | Lamp/wiper/closure/mirror actuator execution, status feedback, telltale requests | Object/obstacle data for parking and door-opening assistance requests, high-beam assistance request, automated parking request, crash/collision anticipation signals where available | CAN FD, Automotive Ethernet via zone controller | ADAS owns perception, planning and driving automation decisions. Body owns actuator control, occupant-protection interlocks and legal lighting/hazard behaviour. ADAS requests never bypass body safe-state and anti-pinch rules. |
| **Infotainment** | Body function status (locks, doors, climate state, light state, warnings), user-request interface | User requests from screen/voice, climate UI display, audio/visual alerts, phone integration | Ethernet/SOME/IP or CAN FD via gateway | Infotainment renders HMI and collects user intent; body validates requests and owns function logic and real-time actuator control. Safety telltales are driven by the body/cluster path, not by an app process. |
| **Connectivity** | Vehicle status for remote services, lock/unlock execution result, alarm and intrusion events | Authorised remote lock/unlock and climate requests, phone-as-key credentials/session, OTA package download path, eCall state, time/position where needed | Cellular/Wi-Fi/BLE/UWB at the TCU; internal Ethernet/CAN FD to gateway and body | Connectivity owns external communication and cloud/OTA transport. Body authenticates and authorises access commands, owns immobilizer/alarm execution and reports results. Walk-away locking stays a body function even when triggered via a phone-as-key session. |
| **E/E architecture, zone controller and HPC** | Body load and sensor inventory, body signal lists, wake sources, safe-state requirements | Gateway routing, power-distribution budget, CAN FD/LIN termination, Ethernet backbone, vehicle-state service | CAN FD, LIN, 100BASE-T1/1000BASE-T1 Automotive Ethernet | The zone controller is a shared boundary component. Body requirements apply to the body functions it hosts (gatewaying, power switching, sleep/wake); platform requirements apply to its compute, OS and lifecycle. |
| **Platform: middleware, diagnostics, OTA, OS/hypervisor** | Body ECU diagnostics, DTC definitions, update constraints, sleep/wake budgets | UDS/Dem/Dcm patterns, network management, OTA campaign and UCM/V-UCM services, OS and AUTOSAR platform | Internal software and diagnostic transport | Platform pages define mechanisms; body pages define function-specific diagnostic services, DTC strategy and update gating conditions. |

Details of the related architecture are in [domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md), [gateways and networks](../../01-vehicle-ee-architecture/gateways-and-networks.md), [power modes](../../01-vehicle-ee-architecture/power-modes.md) and [central HPC](../../01-vehicle-ee-architecture/central-hpc.md).

## 3. Lifecycle scope

| Lifecycle phase | Body-domain activities | Standards and practices | Body outputs and evidence |
|---|---|---|---|
| **Concept and item definition** | Define body item boundaries, operating modes, actors, preliminary hazards for lighting, closures, windows, seats, climate and access | ISO 26262-3 HARA and item definition ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html)); ISO/SAE 21434 item definition/TARA ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)); ISO 21448 for sensor-dependent features ([ISO 21448:2022](https://www.iso.org/standard/77490.html)) | Scope page, stakeholder needs, safety goals and security goals *(pending OEM HARA/TARA)* |
| **Requirements and architecture** | Derive `REQ-BODY-SYS-*`, function requirements and scenarios; allocate functions to BCM, door/seat modules, lighting drivers and zone controller | ASPICE-style traceability, ISO/IEC/IEEE 29148:2018 ([ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html)), vehicle E/E architecture pages | Stakeholder needs, requirements catalogue, function pages, traceability matrix, diagrams |
| **Design and implementation** | Software components, state machines, AUTOSAR Classic configuration, safety and security mechanisms, low-power design | ISO 26262-6 software development ([ISO 26262-6:2018](https://www.iso.org/standard/68388.html)); AUTOSAR Classic/Adaptive; secure boot and key storage | ECU pages, SWC designs, interface definitions, working concepts |
| **Verification and validation** | SIL/MIL, bench, HIL, vehicle tests, fault injection, EMC and climatic tests, penetration tests | ISO/IEC/IEEE 15288 verification methods ([ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html)); ISO 16750-2/-4 ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [ISO 16750-4:2023](https://www.iso.org/standard/77580.html)); UN R10 EMC ([UN R10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng)) | Test reports, scenario results, coverage and traceability evidence |
| **Production and configuration** | End-of-line test, variant coding, calibration, key and certificate provisioning, diagnostic configuration | Variant coding requirements `REQ-BODY-SYS-029`; ISO/SAE 21434 production controls; UN R155/R156 | Coding specifications, EOL test specification, provisioning records |
| **Operation, OTA and service** | Sleep/wake behaviour, remote services execution, UDS diagnostics, service routines, secure OTA updates and rollback | ISO 14229-1/2/7 ([ISO 14229-1:2026](https://www.iso.org/standard/87962.html)); UN R156 and ISO 24089:2023 ([ISO 24089:2023](https://www.iso.org/standard/77796.html)); UN R155 ([R155](https://eur-lex.europa.eu/eli/reg/2021/387/oj)) | DTC and diagnostic specifications, update gating requirements, OTA test evidence, service documentation |
| **End of life and decommissioning** | Key/certificate revocation, personal data removal from phone-as-key/access logs, ECU removal and recycling information | ISO/SAE 21434 post-production and decommissioning expectations ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html)); privacy and data-protection rules | Revocation procedure, decommissioning checklist, data-retention notes *(assumption/practice)* |

## 4. ASIL expectations by function

The ASIL values below are **working assumptions** used to structure the handbook; ISO 26262 assigns ASIL from a HARA based on severity, exposure and controllability ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html)) **(normative)**. No public HARA data exists for a production body domain, so every value must be confirmed by the OEM safety case.

| Function | Draft classification baseline | Typical hazard driver | Notes |
|---|---|---|---|
| Exterior lighting | QM | Failure of mandatory lighting or telltales is a regulatory/type-approval and visibility issue; safe-state and telltale requirements still apply | UN R48, R148, R149, R121 compliance is mandatory even when ASIL is QM ([UN R48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng)) |
| Interior lighting | QM | Distraction or glare if stuck on | No safety goal expected unless HARA derives one |
| Door control | QM; ASIL A/B candidate for powered sliding door/soft-close if HARA assigns *(illustrative)* | Trapping or injury from powered closure; unintended opening while driving; lock-in | UN R11/FMVSS No. 206 cover latch retention; UN R116 covers theft protection ([UN R11](https://eur-lex.europa.eu/eli/reg/2019/1354)) |
| Window and sunroof control | QM for manual/comfort functions; **ASIL A/B candidate for anti-pinch** *(illustrative)* | Crushing or trapping of occupant (especially child) during power closing | UN R21 para 5.8 and FMVSS No. 118 require reversal before 100 N ([FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN R21](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf)) |
| Mirror control | QM | Loss of rearward visibility if mirror mispositioned | Rearward visibility is still a legal requirement |
| Seat comfort | QM for comfort loads; ASIL A/B candidate for anti-pinch and unintended motion *(illustrative)* | Crushing/trapping during powered seat motion; unexpected seat movement while driving | Heater over-temperature is handled with QM thermal protection plus hardware cut-off *(assumption)* |
| Climate control | QM | Loss of defrost/demist visibility; over-temperature; unexpected blower | Defrost/demist performance is regulated; no safety goal assumed by default |
| Wipers and washers | QM; ASIL A candidate for loss of visibility function if HARA assigns *(illustrative)* | Obscured windscreen while driving | Limp-home behaviour and DTC reporting still required |
| Access and security | QM for safety; **security-relevant** under ISO/SAE 21434, UN R155 and UN R116 | Unauthorised entry/use, relay or replay attack, immobilizer bypass, alarm suppression | Safety classification is QM unless HARA derives a goal (for example crash unlock failure) |
| Body power, sleep/wake and cross-cutting signals | QM; E2E and safe-state baselines inherit the protected signal ASIL up to D (`REQ-BODY-SYS-021`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027`) | Loss of body function, undefined actuator state on reset, interference between mixed-criticality functions | ASIL decomposition only per ISO 26262-9:2018 clause 5 ([ISO 26262-9:2018](https://www.iso.org/standard/68391.html)) |

## 5. Assumptions

The following engineering assumptions are used throughout the body pages. Each is labelled as an assumption and should be replaced by OEM-specific evidence when available.

1. **Supply and climate baseline:** body ECUs use a 12 V architecture tested to ISO 16750-2 code C (9 V to 16 V) and ISO 16750-4 temperature codes such as C (-40 to +65 degC) or E (-40 to +75 degC), depending on mounting location ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 16750-4:2023](https://www.iso.org/standard/77580.html)) **(assumption on code selection)**.
2. **Network topology:** BCM, door modules, seat modules and lighting drivers attach to a CAN FD backbone with the zone controller, while LIN sub-buses carry lighting drivers, rain/light sensor, HVAC panel and switch panels; variants may use CAN only or different splits **(assumption)**.
3. **Climate ownership:** cabin climate control logic sits in the BCM, a dedicated climate ECU or the zone controller; the HVAC panel is a LIN or CAN HMI node that sends requests **(assumption)**.
4. **Phone-as-key transport:** phone-as-key uses BLE/UWB through the connectivity TCU; the body access function authenticates and authorises the request at the gateway/BCM boundary **(assumption)**.
5. **OTA path:** the OTA platform and connectivity TCU own campaign and download; the zone controller/gateway distributes packages; body ECUs are update targets that apply safe-state and voltage gating before programming **(assumption)**.
6. **Zone controller role:** the zone controller is treated as a shared E/E architecture component that can host body gateway, power-switching and some body software; its share of body functions varies by OEM **(assumption)**.
7. **Timing values:** values such as the 2 s walk-away lock delay, 300 ms low-beam response, 100 ms anti-pinch reaction and 1 s heater cut-off are *(illustrative)* engineering targets, stricter than or derived from regulation where noted; each function page must confirm its own timing.
8. **ASIL and security classification:** all ASIL entries are draft assumptions pending HARA, and all security relevance is pending TARA per ISO/SAE 21434 **(assumption)**.
9. **Public evidence gaps:** no public production HARA, TARA, quiescent-current budget or domain-level network database was identified; supplier datasheets and standards are used as public evidence and marked vendor or normative.

## 6. Reality check

Short cross-check of the boundary assumptions against public sources (all accessed 2026-12-25):

| Claim | Reality / source | Notes |
|---|---|---|
| Body functions are distributed across many small ECUs and loads and are a strong candidate for zonal consolidation | [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute); [Bosch - The next step in E/E architectures](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf) | Industry analyses; accessed 2026-12-25 |
| 12 V body ECUs must operate across 9 V to 16 V and survive cold crank, load dump, overvoltage and reverse polarity | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) | Normative electrical-load test standard; code selection is OEM-specific; accessed 2026-12-25 |
| Ambient temperature requirements follow defined climate codes including -40 to +65 degC (code C) and -40 to +75 degC (code E) | [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) | Normative climatic-load standard; mounting location drives code choice; accessed 2026-12-25 |
| Anti-pinch protection must stop and reverse power windows/sunroofs before 100 N closing force | [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [UN R21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) | Normative; scope and test rods differ between US and UN requirements; accessed 2026-12-25 |
| ASIL (QM to D) is assigned by a HARA, not by the domain or component class | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html) | Normative process; no public body HARA data was found; accessed 2026-12-25 |
| UNECE R155 and R156 require cybersecurity and software-update management systems and entered into force on 22 January 2021 | [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397); [UN R155 OJ](https://eur-lex.europa.eu/eli/reg/2021/387/oj); [UN R156 OJ](https://eur-lex.europa.eu/eli/reg/2021/388/oj) | Normative; accessed 2026-12-25 |
| ISO/SAE 21434 defines cybersecurity engineering for road-vehicle E/E systems over the lifecycle | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) | Normative; accessed 2026-12-25 |

## References

1. [AutoEngResearch - Body domain README](README.md), [ECUs and components](02-ecus-and-components.md), [diagrams](diagrams/README.md)
2. [ISO 26262-1:2018](https://www.iso.org/standard/68383.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-25)
3. [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 21448:2022](https://www.iso.org/standard/77490.html) (accessed 2026-12-25)
4. [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html); [ISO/IEC/IEEE 15288:2023](https://www.iso.org/standard/81702.html) (accessed 2026-12-25)
5. [ISO 16750-2:2023](https://www.iso.org/standard/76119.html); [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) (accessed 2026-12-25)
6. [ISO 14229-1:2026](https://www.iso.org/standard/87962.html); [ISO 24089:2023](https://www.iso.org/standard/77796.html) (accessed 2026-12-25)
7. [UN Regulation No. 10](https://eur-lex.europa.eu/eli/reg/2026/2583/oj/eng); [UN Regulation No. 11](https://eur-lex.europa.eu/eli/reg/2019/1354); [UN Regulation No. 21 Rev.2 Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf); [UN Regulation No. 48](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng); [UN Regulation No. 116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf) (accessed 2026-12-25)
8. [UN Regulation No. 155](https://eur-lex.europa.eu/eli/reg/2021/387/oj); [UN Regulation No. 156](https://eur-lex.europa.eu/eli/reg/2021/388/oj); [UNECE press release](https://unece.org/media/transport/Vehicle-Regulations/press/352397) (accessed 2026-12-25)
9. [FMVSS No. 118](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.118); [FMVSS No. 206](https://www.ecfr.gov/current/title-49/section-571.206) (accessed 2026-12-25)
10. [Bosch - The next step in E/E architectures](https://www.bosch-mobility.com/media/global/mobility-topics/connected-mobility/iot-device-on-wheels/e-e-architecture/whitepaper/230831-bosch-xc-whitepaper-ee-architektur-en.pdf); [McKinsey - Getting ready for next-generation E/E architecture with zonal compute](https://www.mckinsey.com/industries/semiconductors/our-insights/getting-ready-for-next-generation-ee-architecture-with-zonal-compute) (accessed 2026-12-25)
