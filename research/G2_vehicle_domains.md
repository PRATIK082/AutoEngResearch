---
id: G2_vehicle_domains
title: "G2 — Vehicle Engineering Domains: Software Challenges"
type: report
summary: "Vehicle-domain software in the automotive industry is characterised by:"
layer: swc-application
tags: [domain/adas, domain/powertrain, domain/body-comfort, domain/infotainment]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# G2 — Vehicle Engineering Domains: Software Challenges

**Workstream:** G2 (Vehicle Domains)  
**Scope:** Problem discovery, root-cause analysis, evidence, unanswered questions across vehicle engineering/product domains (ADAS, EV, body, powertrain, chassis, etc.)  
**Date:** 2026-11-05  
**Status:** Verify (Tier 2) — findings cross-checked against multiple sources; numerical claims only where sourced.

---

## 1. Workstream Summary

Vehicle-domain software in the automotive industry is characterised by:

- **Domain-specific control problems** (ADAS perception, powertrain calibration, chassis control, EV energy management) that are tightly coupled to physics, sensors, and actuators, and cannot be solved by generic software engineering alone.
- **Explosive growth in software complexity**: features are increasingly software-defined (OTA-updatable), while hardware remains fixed at SOP; the gap between hardware capability and software ambition is widening.
- **Safety-criticality gradient**: from non-safety body/infotainment to ASIL-D braking/steering, with mixed-criticality integration on shared compute (zonal/HPC) creating new failure modes.
- **Validation scalability crisis**: real-world scenario coverage for ADAS/AV is unbounded; HIL availability and vehicle test capacity are bottlenecks; simulation fidelity is limited.
- **Cross-domain integration as discovery**: motion control, energy management, and ADAS share actuators (brakes, steering, powertrain); integration is where hidden interaction bugs surface.
- **Variant explosion**: hardware, software, region, regulation, and powertrain variants multiply combinatorially; calibration and configuration drift across variants is poorly managed.
- **Legacy-to-SDV transition**: distributed ECUs → domain controllers → zonal/centralised HPC forces re-architecture of proven (but fragmented) domain software.
- **Supplier/OEM boundary blur**: domain software ownership is split across OEM, Tier-1 (Tier-1, Tier-1, Tier-1, Tier-1), and Tier-2 (silicon/sensor vendors), with incomplete interface specifications.

---

## 2. Problem Catalogue

**Catalogue count:** 39 records (G2-001–G2-039), last updated 2026-12-14.

<a id="g2-001" name="g2-001"></a>
### G2-001 — ADAS perception software: sensor fusion, ML model lifecycle, and ODD specification

- **Domain:** ADAS
- **Lifecycle stage:** Software design/development, validation, release
- **Problem:** ADAS perception software must fuse heterogeneous sensors (camera, radar, lidar, ultrasonic) into a consistent world model, manage ML model training/data/ODD, and validate against an effectively unbounded scenario space. ML components are data-driven and opaque; requirements on data, ODD, and monitors are not handled by classic RE.
- **Scenario:** During development and validation of a higher-automation ADAS feature, perception engineers must fuse camera, radar, lidar and ultrasonic inputs into one world model while training and updating ML models whose behaviour depends on data and ODD coverage. Validation and safety engineers then have to show the combined system remains safe as ODD boundaries, sensor degradation and model drift change over the vehicle life, using requirements written for data-driven components that classic deterministic RE methods do not handle well.
- **Who experiences:** ADAS software engineers, perception ML engineers, system validation engineers, safety engineers.
- **Root cause:** RE methods designed for deterministic software; ML is data-driven; perception is open-world; no universal automotive requirement ontology for ML.
- **Contributing factors:** Multi-sensor fusion complexity; ODD boundaries poorly specified; training data quality/curation; model drift; sensor degradation over vehicle life.
- **Technical limitations:** Sensor fusion algorithms (early/late/track-level) trade-offs; ML opaqueness; limited real-world scenario coverage; simulation fidelity gaps.
- **Human skill limitations:** ML engineering + functional safety hybrid skills scarce; scenario authoring expertise.
- **Tool limitations:** ALM tools do not trace models/datasets/ODDs; simulation platforms (CARLA, Tier-2, IPG) have fidelity limits.
- **Process limitations:** No mandatory ODD specification at intake; change control for models is immature.
- **Frequency/severity:** Pervasive for L2+ ADAS; safety-critical.
- **Time/cost impact:** ADAS validation is a dominant cost driver in modern vehicle programs (industry estimates often cite ADAS as largest software R&D share; specific figures not verified here).
- **Downstream effects:** Late defect discovery, recall risk, safety case gaps, regulatory uncertainty (UNECE R157 for ALKS, ISO 21448 SOTIF, ISO/PAS 8800 AI safety).
- **Existing solutions:** SOTIF (ISO 21448), ISO/PAS 8800, scenario-based testing frameworks, sensor fusion stacks, MLOps.
- **Why insufficient:** Standards still maturing; tooling for ML traceability absent; scenario coverage unbounded.
- **Potential improvements:** Extend ALM traceability to models, datasets and ODDs; make ODD specification and mature model change control mandatory engineering gates; use scenario generation, data curation and model monitoring to close coverage and drift gaps.
- **Automation feasibility:** Medium (scenario generation, data curation, model monitoring).
- **AI applicability:** High as tool (generation, analysis); low as authority for safety sign-off.
- **Human approval:** Mandatory for safety-relevant ADAS.
- **Evidence/sources:**
  - Wikipedia "Advanced driver-assistance system" — real-time preemptive priority scheduling; ODD defines SAE automation level. https://en.wikipedia.org/wiki/Advanced_driver-assistance_system
  - Habibullah et al. 2024, Requirements Eng 29:25–48 — ML-specific RE gaps (ODDs, scenarios, training data). https://link.springer.com/article/10.1007/s00766-023-00410-1
  - [W1-004](W1_requirements_system.md#w1-004) (requirements for ML/AI) in W1_requirements_system.md.
- **Confidence:** Medium–High.
- **Unanswered questions:** How do OEMs currently specify training-data requirements? What is the state of practice for ODD specification? What is the achievable scenario coverage?

<a id="g2-002" name="g2-002"></a>
### G2-002 — ADAS real-time scheduling and priority assignment risks

- **Domain:** ADAS
- **Lifecycle stage:** Architecture, design, validation
- **Problem:** ADAS are real-time systems reacting to multiple inputs; incorrect assignment of preemptive priorities can cause more harm than good; timing predictability on consolidated compute is unsolved (see [W1-010](W1_requirements_system.md#w1-010)).
- **Scenario:** On consolidated compute, ADAS platform and RTOS/safety-OS engineers assign preemptive priorities across multi-sensor, multi-function workloads sharing fewer cores and mixed-criticality functions. If a priority assignment or timing model is wrong, a safety-relevant reaction can be delayed or mis-ordered, and timing analysts have no model bridging system intent and implementation timing to check the result. Cache effects and the absence of timing aspects in the standard further weaken predictability.
- **Who experiences:** ADAS platform engineers, RTOS/safety-OS engineers, timing analysts.
- **Root cause:** Complexity of multi-sensor, multi-function real-time scheduling; AUTOSAR standard lacks timing aspects; cache effects.
- **Contributing factors:** Consolidation onto fewer cores; mixed-criticality; lack of timing models bridging system and implementation.
- **Technical limitations:** Timing analysis largely unsolved for AUTOSAR; probabilistic timing analysis research-stage.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Timing analysis methods exist as extensions, formal-verification research and WCET tools, but the source record states they are not integrated into standard toolchains and are not certified (Why insufficient).
- **Process limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of process limitations or confirm that none applies.
- **Frequency/severity:** The source record asks how often priority/timing errors surface in integration versus design. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Incorrect preemptive priority assignment can cause more harm than good in a real-time ADAS system, and unpredictability on consolidated compute undermines timing guarantees for the functions sharing that compute (Problem).
- **Existing solutions:** AUTOSAR timing extensions; formal verification research; WCET analysis tools.
- **Why insufficient:** Not integrated into standard toolchains; not certified.
- **Potential improvements:** Integrate timing extensions, formal verification and WCET analysis into standard, certified toolchains, and provide timing models that bridge system-level and implementation-level timing (Contributing factors).
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** Required.
- **Evidence/sources:** Wikipedia ADAS (preemptive priority scheduling; incorrect priority assignment can cause harm); TU Munich/TU Braunschweig timing papers ([W1-010](W1_requirements_system.md#w1-010)).
- **Confidence:** High.
- **Unanswered questions:** How often do priority/timing errors surface in integration vs. design?

<a id="g2-003" name="g2-003"></a>
### G2-003 — Body electronics: BCM feature creep and central body controller complexity

- **Domain:** Body Electronics / BCM
- **Lifecycle stage:** Architecture, design, integration
- **Problem:** The BCM is a generic ECU controlling power windows, mirrors, HVAC, immobiliser, central locking, lighting, etc., communicating over CAN. As comfort/convenience features multiply (keyless entry, ambient lighting, gesture, seat memory, soft-close doors), BCM software grows into a large, poorly modularised feature set with many I/O and timing constraints; central body controllers consolidate more functions, increasing single-point-of-failure risk.
- **Scenario:** Body-electronics engineers keep adding comfort and convenience features to a BCM that already controls windows, mirrors, HVAC, locking, lighting and immobiliser over CAN, across many trim variants. Late feature additions and central-body consolidation grow the software and I/O load while raising single-point-of-failure and sleep-current exposure. The result is a poorly modularised feature set whose changes are hard to govern as variants multiply.
- **Who experiences:** Body electronics engineers, BCM suppliers, OEM body-domain architects.
- **Root cause:** Feature-driven growth without architectural governance; BCM treated as "dumping ground" for body features; lack of domain-level software platform.
- **Contributing factors:** OEM-specific feature differentiation; late feature additions; variant explosion (trim levels); wiring harness cost pressure driving consolidation.
- **Technical limitations:** I/O pin count and PWM/ADC constraints; real-time lighting/comfort control; EMC; low-power sleep/wake management.
- **Human skill limitations:** Body-domain knowledge; low-level driver expertise.
- **Tool limitations:** Limited body-domain simulation; configuration via AUTOSAR is heavy for simple body features.
- **Process limitations:** Feature changes late in cycle; no body-domain architecture authority.
- **Frequency/severity:** Pervasive; moderate safety (immobiliser, lighting) but high customer-visible quality impact.
- **Time/cost impact:** BCM software is a frequent source of late integration defects and warranty claims (estimate; not quantified here).
- **Downstream effects:** Warranty, customer dissatisfaction, sleep-current (battery drain) issues, immobiliser/security defects.
- **Existing solutions:** Central body controllers, zonal ECUs, AUTOSAR BCM stacks, feature configuration tools.
- **Why insufficient:** AUTOSAR overhead for simple features; variant management weak; centralisation increases blast radius.
- **Potential improvements:** Establish a body-domain software platform and architecture authority so the BCM is not a dumping ground for late features; modularise the feature set and strengthen variant management; use centralisation or zonal consolidation only where the increased blast radius is controlled (Why insufficient).
- **Automation feasibility:** Medium (feature configuration, I/O mapping).
- **AI applicability:** Medium.
- **Human approval:** Required for safety/security features.
- **Evidence/sources:**
  - Wikipedia "Body control module" — generic ECU for body accessories; communicates over CAN; controls load drivers/relays. https://en.wikipedia.org/wiki/Body_control_module
  - TI automotive central body controller solution reference.
- **Confidence:** Medium.
- **Unanswered questions:** What fraction of warranty claims trace to body electronics software? How much BCM software is reused across OEM programs?

<a id="g2-004" name="g2-004"></a>
### G2-004 — Powertrain/engine management: calibration complexity and emissions compliance

- **Domain:** Powertrain / Engine Management
- **Lifecycle stage:** Design, calibration, validation, release
- **Problem:** Engine control software (fuel injection, ignition, idle, VVT, boost, aftertreatment) requires massive calibration datasets (maps) tuned across engine variants, fuels, climates, and emissions regulations. Calibration is largely manual, iterative, and vehicle-dependent; emissions compliance (Euro 7, EPA Tier 3, China 6) pushes control complexity; hybridisation adds coordination between ICE and electric drive.
- **Scenario:** Powertrain calibration engineers tune injection, ignition, idle, VVT, boost and aftertreatment maps across engine, transmission, region and fuel variants while hybridisation adds ICE/electric coordination to the same calibration task. A late hardware change can invalidate existing maps, forcing manual re-calibration and re-validation in test cells and vehicles before emissions compliance can be shown. Empirical iteration, not a first-principles model, still closes most gaps.
- **Who experiences:** Powertrain calibration engineers, ECU developers, emissions test engineers, OEM powertrain teams.
- **Root cause:** Physical complexity of combustion and aftertreatment; regulatory pressure; lack of first-principles models accurate enough to replace empirical calibration.
- **Contributing factors:** Variant explosion (engine × transmission × region × fuel); test cell and vehicle test capacity; late hardware changes invalidating calibrations.
- **Technical limitations:** Model-based calibration (MBC) accuracy; real-time ECU compute limits; sensor accuracy (lambda, NOx, PM); aftertreatment thermal management.
- **Human skill limitations:** Calibration expertise is scarce and tacit; long training time.
- **Tool limitations:** Calibration tools (INCA, CANape) are powerful but manual; automation of DOE-based calibration is partial.
- **Process limitations:** Calibration late in cycle; change propagation across variants manual.
- **Frequency/severity:** Pervasive; high cost.
- **Time/cost impact:** Powertrain calibration is a multi-month, multi-vehicle effort; emissions failures late in program cause major delays (industry knowledge; not quantified here).
- **Downstream effects:** Emissions non-compliance, fuel consumption, drivability complaints, recall.
- **Existing solutions:** Model-based calibration, automated DOE, virtual calibration, HIL for powertrain.
- **Why insufficient:** Models not accurate enough for full virtual calibration; vehicle-in-the-loop still required; regulatory acceptance of virtual methods limited.
- **Potential improvements:** Improve model-based calibration accuracy so more calibration can move virtual, automate design-of-experiments calibration further, and automate change propagation across variants instead of manual propagation (Process limitations); address the limits the record sets on virtual methods and regulatory acceptance (Why insufficient).
- **Automation feasibility:** Medium (DOE automation, virtual calibration).
- **AI applicability:** Medium (surrogate models, optimisation).
- **Human approval:** Required for emissions compliance.
- **Evidence/sources:**
  - Wikipedia "Engine control unit" — fuel injection, ignition, idle, VVT; extensive sensor set; ECU introduced by Tier-1 Motronic 1979. https://en.wikipedia.org/wiki/Engine_control_unit
  - [W1-010](W1_requirements_system.md#w1-010) timing analysis challenges.
- **Confidence:** Medium–High.
- **Unanswered questions:** What fraction of calibration can be moved virtual? Cost of late emissions failure?

<a id="g2-005" name="g2-005"></a>
### G2-005 — Transmission and drivetrain control software: shift quality and coordination

- **Domain:** Transmission / Drivetrain
- **Lifecycle stage:** Design, calibration, integration
- **Problem:** Transmission control software (AT, DCT, CVT, e-drive) must deliver smooth shift quality, launch, and coordination with engine/e-motor torque, across variants and driving styles. Shift-quality tuning is subjective and empirical; hybrid/e-drive transitions add new coordination failure modes.
- **Scenario:** Transmission control engineers tune shift quality, launch and engine/e-motor torque handover across AT, DCT, CVT and e-drive variants and differing driving styles. A hybrid or electric transition that feels acceptable on one variant can produce poor shift quality on another, because subjective quality lacks a complete predictive model. Human drivability judgement and test feedback therefore still close the calibration loop.
- **Who experiences:** Transmission control engineers, drivability engineers, integration teams.
- **Root cause:** Coupled torque handover between engine and transmission; lack of predictive models for subjective shift quality; variant-specific tuning.
- **Contributing factors:** DCT clutch thermal limits; e-drive torque ripple; driver expectation variance; regional driving style differences.
- **Technical limitations:** Real-time torque coordination; sensor resolution; actuator response time.
- **Human skill limitations:** Subjective shift quality still requires human judgement, because the source record states there is no predictive model that replaces that judgement (Root cause; Why insufficient).
- **Tool limitations:** Automated shift-quality metrics exist but are incomplete, so they do not fully replace human assessment of shift quality (Existing solutions; Why insufficient).
- **Process limitations:** Shift-quality tuning is subjective and empirical and must be repeated per variant (Problem; Root cause), rather than being generated predictively across variants and driving styles.
- **Frequency/severity:** Scope in the source record spans AT, DCT, CVT and e-drive variants and differing driving styles, and it asks about the prevalence of drivability complaints. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Hybrid/e-drive transitions add new coordination failure modes (Problem) and incomplete automated metrics leave drivability complaints as the visible downstream signal (Unanswered questions).
- **Existing solutions:** Model-based control, HIL for transmission, automated shift-quality metrics.
- **Why insufficient:** Subjective quality still requires human judgement; metrics incomplete.
- **Potential improvements:** Complete automated shift-quality metrics and predictive models for subjective quality so less tuning depends on human judgement, and evaluate automated tuning across variants, thermal limits and regional driving styles named as contributing factors.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (drivability prediction).
- **Human approval:** Required.
- **Evidence/sources:** Industry knowledge; OBD-II DTCs include transmission (P07xx/P08xx) — https://en.wikipedia.org/wiki/On-board_diagnostics.
- **Confidence:** Medium.
- **Unanswered questions:** How much shift-quality tuning can be automated? Prevalence of drivability complaints?

<a id="g2-006" name="g2-006"></a>
### G2-006 — Chassis and vehicle dynamics: ESC/ABS/TCS integration and sensor fusion

- **Domain:** Chassis / Vehicle Dynamics
- **Lifecycle stage:** Design, integration, validation
- **Problem:** Chassis control (ESC, ABS, TCS, AWD) fuses wheel-speed, yaw, lateral acceleration, steering angle, and brake pressure sensors to control individual wheel brakes and torque. Integration of multiple chassis functions on shared sensors/actuators creates interaction conflicts; calibration across surfaces/conditions is extensive; validation requires diverse road surfaces and weather.
- **Scenario:** Chassis engineers integrate ESC, ABS, TCS and AWD functions that fuse wheel-speed, yaw, lateral-acceleration, steering-angle and brake-pressure sensors and act on individual wheel brakes and torque. A manoeuvre on a mixed or low-friction surface can expose conflicts between stability, agility and comfort objectives sharing the same sensors and actuators. Calibration and validation must then be repeated across surfaces and weather, largely by physical testing.
- **Who experiences:** Chassis control engineers, vehicle dynamics engineers, test drivers.
- **Root cause:** Nonlinear tire dynamics; coupled control objectives (stability vs. agility vs. comfort); sensor/actuator limits.
- **Contributing factors:** Mixed surfaces, low-mu conditions, sensor faults, actuator saturation.
- **Technical limitations:** Tire model accuracy; real-time compute; sensor fault detection.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Simulation of low-friction and tyre behaviour is limited, so HIL and vehicle-dynamics simulation do not replace physical testing for chassis integration (Why insufficient).
- **Process limitations:** Validation still requires physical testing across diverse road surfaces and weather, and calibration across surfaces and conditions is extensive (Problem; Why insufficient).
- **Frequency/severity:** Scope in the source record is integrated ESC, ABS and TCS control on shared sensors and actuators. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The record states validation still requires physical testing. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Integration of several chassis functions on shared sensors and actuators creates interaction conflicts between those functions (Problem), for example when stability, agility and comfort objectives compete under sensor faults or actuator saturation.
- **Existing solutions:** Integrated chassis control, HIL for ESC, vehicle dynamics simulation (CarMaker, VI-CarRealTime).
- **Why insufficient:** Simulation of low-mu/tire behavior limited; validation still requires physical testing.
- **Potential improvements:** Improve low-friction and tyre simulation fidelity and integrated chassis HIL so more integration and calibration can be virtualised, while retaining physical validation where simulation remains limited (Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required for safety.
- **Evidence/sources:**
  - Wikipedia ADAS — ESC reduces speed and activates individual brakes to prevent understeer/oversteer; uses wheel-speed sensors shared with ABS/TCS. https://en.wikipedia.org/wiki/Advanced_driver-assistance_system
  - [W1-016](W1_requirements_system.md#w1-016) zonal/centralised architecture challenges.
- **Confidence:** Medium–High.
- **Unanswered questions:** Prevalence of chassis interaction defects in integration? How much chassis tuning can be virtualised?

<a id="g2-007" name="g2-007"></a>
### G2-007 — Braking systems and brake-by-wire: safety-critical redundancy and feel

- **Domain:** Braking / Brake-by-Wire
- **Lifecycle stage:** Architecture, design, validation
- **Problem:** Brake-by-wire (and electro-hydraulic braking) removes the mechanical/hydraulic fallback, requiring redundant sensing, actuation, and power; software must guarantee braking under all fault conditions while preserving pedal feel. ASIL-D. Validation must cover fault injection and degraded modes.
- **Scenario:** Brake engineers design a brake-by-wire system with no mechanical or hydraulic fallback, so redundant sensing, actuation and power must keep braking available under fault conditions while preserving pedal feel. Validation must inject faults and exercise degraded modes, yet covering every degraded mode is impractical. Feel tuning also remains empirical, adding subjective work to an ASIL-D safety case.
- **Who experiences:** Brake system engineers, functional safety engineers, validation engineers.
- **Root cause:** Removal of mechanical fallback increases software/hardware redundancy burden; pedal-feel is subjective; fault-tolerant control complexity.
- **Contributing factors:** Redundant power supplies, ECU failover, sensor disagreement handling, actuator fail-safe states.
- **Technical limitations:** Redundancy cost/weight; real-time fault detection latency; simulation of degraded modes.
- **Human skill limitations:** Pedal feel is subjective and feel tuning is empirical (Root cause; Why insufficient), so acceptance of brake feel depends on human judgement rather than a complete objective metric in the source record.
- **Tool limitations:** Simulation of degraded modes is limited (Technical limitations) and validation of all degraded modes by fault injection and HIL is impractical (Why insufficient).
- **Process limitations:** The validation process must cover fault injection and degraded modes for a system with no mechanical fallback, but covering all degraded modes is impractical (Problem; Why insufficient).
- **Frequency/severity:** Scope in the source record is ASIL-D brake-by-wire braking that must be guaranteed under all fault conditions. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Redundancy cost and weight are named technical limitations, and cost pressure is stated in Why insufficient. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** With the mechanical/hydraulic fallback removed, gaps in degraded-mode handling affect the guarantee of braking under fault conditions that the software must provide (Problem).
- **Existing solutions:** Redundant ECUs, diverse software, fault injection testing, HIL.
- **Why insufficient:** Cost pressure; validation of all degraded modes impractical; feel tuning empirical.
- **Potential improvements:** Reduce the degraded-mode validation burden through better simulation of degraded modes and fault injection, address redundancy cost and weight, and make pedal-feel tuning less empirical (Technical limitations; Why insufficient).
- **Automation feasibility:** Low–Medium.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium–High.
- **Unanswered questions:** Failure rates of brake-by-wire systems in field? Cost of redundancy?

<a id="g2-008" name="g2-008"></a>
### G2-008 — Steering systems and steer-by-wire: fault tolerance and driver feel

- **Domain:** Steering / Steer-by-Wire
- **Lifecycle stage:** Architecture, design, validation
- **Problem:** Steer-by-wire removes mechanical steering column, requiring redundant motors/sensors/power and software-controlled steering feel; torque feedback must be synthesized; safety case for loss of steering assistance is severe.
- **Scenario:** Steering engineers replace the mechanical column with redundant motors, sensors and power supplies and synthesise steering torque feedback in software. The safety case must cover loss of steering assistance for an ASIL-D function with no mechanical backup. Driver acceptance of the synthesised feel and the cost of the redundant design then decide whether the concept is viable.
- **Who experiences:** Steering system engineers, safety engineers.
- **Root cause:** Removal of mechanical linkage; need for continuous steering torque without mechanical backup; ASIL-D.
- **Contributing factors:** Redundant actuators, sensor fusion, power redundancy, thermal management of motors.
- **Technical limitations:** Motor torque ripple, latency, fail-operational design.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** The safety case for loss of steering assistance is severe and the validation burden is stated as a reason existing approaches are insufficient (Problem; Why insufficient).
- **Frequency/severity:** The source record asks about adoption rate and field reliability, without giving a quantified figure. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Cost is one of the reasons existing approaches are stated to be insufficient. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Removing the mechanical linkage makes loss of steering assistance a severe safety-case consequence (Problem), and acceptance of synthesised feel affects driver acceptance of the system.
- **Existing solutions:** Redundant steer-by-wire systems (Infiniti Q50 early), EPS with fallback.
- **Why insufficient:** Cost; driver acceptance of synthesized feel; validation burden.
- **Potential improvements:** Address the three stated insufficiency reasons together: cost, driver acceptance of synthesised feel, and validation burden (Why insufficient).
- **Automation feasibility:** Low.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Adoption rate of steer-by-wire? Field reliability?

<a id="g2-009" name="g2-009"></a>
### G2-009 — Suspension and active suspension: control algorithms and road preview

- **Domain:** Suspension / Active Suspension
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** Active/semi-active suspension control must balance comfort and handling in real time using damper/actuator control, often with road-preview sensors (camera/radar) and body/chassis state estimation. Tuning is empirical and subjective; interaction with ADAS (e.g., camera for road preview) couples domains.
- **Scenario:** Suspension engineers tune active or semi-active damping in real time to balance comfort and handling, sometimes using camera or radar road preview and body/chassis state estimation. A preview sensor that is not available or not accurate enough for a road feature leaves the controller without the feedforward information it was tuned around. Empirical tuning must then cover comfort and handling objectives that interact with ADAS uses of the same preview sensing.
- **Who experiences:** Suspension control engineers, vehicle dynamics engineers.
- **Root cause:** Coupled multi-objective control; subjective comfort metrics; sensor fusion across domains.
- **Contributing factors:** Road preview sensor availability; actuator bandwidth; cost.
- **Technical limitations:** Actuator bandwidth limits how far active control can respond, preview-sensor availability is a contributing constraint, and multi-domain sensor fusion couples suspension control to ADAS sensing (Problem; Root cause; Contributing factors).
- **Human skill limitations:** Comfort metrics are subjective and tuning remains empirical (Root cause; Why insufficient), so comfort/handling acceptance depends on human judgement.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Tuning remains empirical across coupled comfort and handling objectives (Root cause; Why insufficient) rather than being settled by a complete predictive model.
- **Frequency/severity:** Scope in the source record is active and semi-active suspension, often with road-preview sensors. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Cost is named as a contributing factor. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** When preview sensors are not always available, preview-based control cannot be assumed (Why insufficient), and coupling to ADAS road-preview sensing links suspension behaviour to another domain (Problem).
- **Existing solutions:** Skyhook/groundhook control, model-predictive control, preview control.
- **Why insufficient:** Tuning remains empirical; preview sensors not always available.
- **Potential improvements:** Reduce dependence on empirical tuning by making comfort/handling objectives more objectively assessable, and design preview control for the cases where preview sensors are not available (Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (comfort prediction).
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** How much suspension tuning can be automated?

<a id="g2-010" name="g2-010"></a>
### G2-010 — EV powertrain software: inverter control, e-motor, and torque management

- **Domain:** EV / Electric Powertrain
- **Lifecycle stage:** Design, integration, validation
- **Problem:** EV powertrain software controls inverter/motor torque, regenerative braking, torque vectoring, and coordination with BMS/thermal/vehicle dynamics. High-speed motor control (PWM, field-oriented control) demands deterministic real-time; functional safety (ASIL-C/D for torque) and integration with regen braking blending create complex failure modes.
- **Scenario:** EV powertrain engineers control inverter and motor torque, regenerative braking and torque vectoring while coordinating with BMS, thermal and vehicle-dynamics functions. A blending change that works for friction braking can interact with battery power limits, motor thermal limits or stability control. Validation must then cover the combined blending scenarios, not each controller in isolation.
- **Who experiences:** EV powertrain software engineers, inverter engineers, vehicle dynamics teams.
- **Root cause:** High-bandwidth motor control; safety-critical torque; coupling with regen blending and vehicle stability.
- **Contributing factors:** Motor/inverter thermal limits; battery power limits from BMS; regen blending with friction brakes; torque vectoring interaction.
- **Technical limitations:** Real-time compute; sensor resolution; model accuracy for motor thermal.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Integration complexity and validation of all blending scenarios are stated as reasons existing solutions are insufficient (Why insufficient).
- **Frequency/severity:** The source record asks about the prevalence of EV torque-related defects. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The source record asks about the cost of EV powertrain validation. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Regen blending with friction brakes, battery power limits from the BMS and torque-vectoring interaction couple torque delivery to thermal, battery and stability constraints (Contributing factors; Root cause).
- **Existing solutions:** Field-oriented control, torque blending algorithms, HIL for EV.
- **Why insufficient:** Integration complexity; validation of all blending scenarios.
- **Potential improvements:** Improve motor thermal model accuracy and real-time/sensor limits named as technical limitations, and reduce the integration and blending-scenario validation burden stated in Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium–High.
- **Unanswered questions:** Prevalence of EV torque-related defects? Cost of EV powertrain validation?

<a id="g2-011" name="g2-011"></a>
### G2-011 — BMS software: SoC/SoH estimation accuracy and cell balancing

- **Domain:** BMS
- **Lifecycle stage:** Design, validation, field monitoring
- **Problem:** BMS software must estimate SoC, SoH, SoP accurately across cell chemistries, temperatures, ageing, and usage patterns; active/passive balancing across hundreds/thousands of cells; safety protection (over/under voltage, temp, current, ground fault). Estimation errors affect range, performance, and safety (thermal runaway prevention).
- **Scenario:** BMS engineers estimate SoC, SoH and SoP across chemistries, temperatures, ageing and usage patterns while balancing cells and enforcing over/under-voltage, temperature, current and ground-fault protection. For chemistries where cell voltage poorly indicates SoC, ageing-model error and thermal gradients can bias estimates that then affect range, performance and thermal-runaway protection. Field ageing data arrives slowly, so accuracy over vehicle life is hard to prove early.
- **Who experiences:** BMS software engineers, battery engineers, safety engineers, field engineers.
- **Root cause:** Cell voltage is a poor indicator of SoC for some chemistries (e.g., LFP); ageing models inaccurate; thermal gradients; internal communication voltage-shift challenges.
- **Contributing factors:** Cell-to-cell variation; temperature gradients; fast charging; cold-weather performance; calibration across cell suppliers.
- **Technical limitations:** Coulomb counting drift; ECM (equivalent circuit model) accuracy; internal communication (optical/wireless isolation) constraints; max 255 nodes in modular architecture.
- **Human skill limitations:** Electrochemistry + embedded software hybrid skills.
- **Tool limitations:** BMS HIL/simulation; cell ageing test time (months/years).
- **Process limitations:** Long validation cycles; field data feedback slow.
- **Frequency/severity:** Pervasive; safety-critical (thermal runaway).
- **Time/cost impact:** BMS development and validation is a major EV program cost; field battery issues drive warranty/recall.
- **Downstream effects:** Range anxiety, performance derating, safety incidents, warranty, recall.
- **Existing solutions:** ECM/Kalman filtering, active balancing, thermal management integration, BMS HIL.
- **Why insufficient:** Models not accurate enough across life; field ageing data limited; safety margins conservative (reducing usable capacity).
- **Potential improvements:** Improve estimation model accuracy across life instead of relying on conservative margins that reduce usable capacity, shorten the slow field-data feedback loop (Process limitations), and improve cell-ageing test and simulation support (Tool limitations) so accuracy is demonstrated over life rather than inferred early.
- **Automation feasibility:** Medium (model identification, parameter estimation).
- **AI applicability:** Medium–High (data-driven SoH, anomaly detection).
- **Human approval:** Required for safety.
- **Evidence/sources:**
  - Wikipedia "Battery management system" — SoC/SoH/SoP computation; protection (over/under voltage, temp, current, ground fault); balancing (passive/active); internal communication voltage-shift challenges; modular max 255 nodes; BMS tightly integrated with charger/thermal/emergency shutdown. https://en.wikipedia.org/wiki/Battery_management_system
  - Pradhan & Chakraborty 2022, J. Energy Storage 51:104427 (BMS strategies review).
- **Confidence:** Medium–High.
- **Unanswered questions:** Achievable SoC/SoH accuracy over battery life? Cost of conservative safety margins on usable capacity?

<a id="g2-012" name="g2-012"></a>
### G2-012 — Charging systems and power electronics: protocol interoperability and grid interaction

- **Domain:** Charging / Power Electronics
- **Lifecycle stage:** Design, integration, validation
- **Problem:** Charging software must support multiple standards (CCS, CHAdeMO, GB/T, NACS, wireless), handle charger negotiation, payment/roaming, grid interaction (V2G/V2H), and thermal/power limits. Interoperability across charger vendors and vehicles is poor; field charging failures are common.
- **Scenario:** Charging engineers must make a vehicle negotiate, charge and pay across several regional charging standards and charger-vendor implementations, including fast-charge thermal and power limits. A combination that passes in one region or with one charger firmware can fail in the field with another. Plug-and-charge and vehicle-to-grid functions add further protocol and payment/roaming dependencies.
- **Who experiences:** Charging software engineers, OEM connectivity teams, EV owners.
- **Root cause:** Fragmented charging standards and protocols; OEM-specific implementations; lack of conformance testing infrastructure.
- **Contributing factors:** Regional standard divergence; charger firmware variability; payment/roaming fragmentation.
- **Technical limitations:** PLC communication (HomePlug Green PHY) reliability; high-voltage safety; thermal management during fast charge.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** There is a lack of conformance testing infrastructure for rapidly diverging charger/vehicle implementations (Root cause).
- **Process limitations:** Implementation and conformance are fragmented across regional standards, OEM-specific implementations and charger firmware variability (Root cause; Contributing factors).
- **Frequency/severity:** The source record states field charging failures are common. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The source record asks about the cost of interoperability testing. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Poor interoperability across charger vendors and vehicles already appears as common field charging failures (Problem), affecting owners and the charging functions named in the record.
- **Existing solutions:** ISO 15118 (Plug & Charge), OCPP for chargers, conformance testing.
- **Why insufficient:** Adoption slow; interoperability issues persist; V2G standards maturing.
- **Potential improvements:** Build conformance testing infrastructure, accelerate adoption of the named plug-and-charge and charger protocols, and close remaining interoperability gaps as vehicle-to-grid standards mature (Root cause; Why insufficient).
- **Automation feasibility:** Medium (conformance testing, protocol validation).
- **AI applicability:** Low–Medium.
- **Human approval:** Required for safety.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Field charging failure rates? Cost of interoperability testing?

<a id="g2-013" name="g2-013"></a>
### G2-013 — Thermal management: coupled multi-domain control

- **Domain:** Thermal Management
- **Lifecycle stage:** Design, integration, validation
- **Problem:** Vehicle thermal management coordinates battery, motor, inverter, cabin HVAC, and power electronics cooling/heating across conflicting demands (range vs. comfort vs. performance vs. battery life). Control is coupled and nonlinear; heat pump/Tier-2 heater coordination; cold-weather range loss.
- **Scenario:** Thermal engineers coordinate battery, motor, inverter, cabin HVAC and power-electronics heating and cooling when range, comfort, performance and battery life pull in different directions. On a cold day, prioritising cabin comfort or fast charging can increase energy use and battery stress at the same time. Heuristic, non-global optimisation then leaves achievable range and comfort on the table.
- **Who experiences:** Thermal system engineers, BMS engineers, HVAC engineers.
- **Root cause:** Multiple heat sources/sinks with conflicting priorities; lack of integrated thermal models; real-time optimisation under constraints.
- **Contributing factors:** Cold climate range loss; fast charging heat; cabin comfort expectations.
- **Technical limitations:** Coolant network complexity; pump/valve actuation; model accuracy.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Integrated thermal models are lacking and model accuracy is a stated technical limitation (Root cause; Technical limitations), leaving control largely heuristic.
- **Process limitations:** Control is still largely heuristic and optimisation is not global across the conflicting range, comfort, performance and battery-life demands (Problem; Why insufficient).
- **Frequency/severity:** Scope in the source record is coupled battery, motor, inverter, cabin and power-electronics thermal control. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Conflicting thermal demands directly produce cold-weather range loss (Problem; Contributing factors) and trade range against comfort, performance and battery life.
- **Existing solutions:** Integrated thermal management, predictive thermal control, heat pumps.
- **Why insufficient:** Still largely heuristic; optimisation not global.
- **Potential improvements:** Develop integrated thermal models and predictive, global optimisation across heat sources and sinks to replace heuristic control (Root cause; Existing solutions; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (predictive control).
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Achievable range improvement from optimised thermal management?

<a id="g2-014" name="g2-014"></a>
### G2-014 — Vehicle motion control: integrated chassis control and actuator coordination

- **Domain:** Vehicle Motion Control
- **Lifecycle stage:** Architecture, design, integration
- **Problem:** Vehicle motion control coordinates brakes, steering, powertrain, and suspension to achieve stability, agility, and comfort objectives (torque vectoring, chassis control). Multiple controllers compete for shared actuators; integration creates conflicts; safety case for combined control.
- **Scenario:** Motion-control engineers coordinate brakes, steering, powertrain and suspension to meet stability, agility and comfort objectives through torque vectoring and chassis control. Separate domain controllers compete for the same actuators, so a brake, steering or powertrain request can conflict with another at vehicle level. The combined-control safety case must then be argued across supplier and domain boundaries.
- **Who experiences:** Motion control engineers, vehicle dynamics engineers, integration teams.
- **Root cause:** Coupled control objectives; lack of unified motion control architecture; actuator saturation.
- **Contributing factors:** Domain silos (brake supplier vs. steering supplier vs. powertrain); timing mismatch.
- **Technical limitations:** Multiple controllers compete for shared actuators, actuator saturation can occur, and timing mismatch between domains limits coordinated control (Problem; Root cause; Contributing factors).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Domain silos and supplier boundaries, evolving standards and validation burden limit integrated motion-control development (Contributing factors; Why insufficient).
- **Frequency/severity:** Scope in the source record is vehicle motion control coordinating brakes, steering, powertrain and suspension. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Integration creates conflicts when controllers compete for shared actuators (Problem), so stability, agility and comfort objectives can undermine each other at vehicle level.
- **Existing solutions:** Integrated vehicle dynamics control, centralised motion control in SDV.
- **Why insufficient:** Supplier boundaries; standards evolving; validation burden.
- **Potential improvements:** Provide a unified motion-control architecture for shared-actuator coordination (Root cause) and address supplier boundaries, evolving standards and validation burden so integrated or centralised control can be assured (Existing solutions; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Effectiveness of centralised motion control in production?

<a id="g2-015" name="g2-015"></a>
### G2-015 — Cockpit and digital cockpit: multi-domain display and HMI integration

- **Domain:** Cockpit / Digital Cockpit
- **Lifecycle stage:** Design, integration, validation
- **Problem:** Digital cockpits integrate instrument cluster, IVI, HUD, and multiple displays with safety-critical tell-tales and non-safety entertainment on shared SoC/GPU. Mixed criticality on shared graphics; driver distraction; HMI consistency across brands; boot time and responsiveness.
- **Scenario:** Cockpit engineers consolidate instrument cluster, IVI, HUD and multiple displays onto shared SoC/GPU compute carrying safety-critical tell-tales alongside non-safety entertainment. A graphics or boot-time problem can then affect both driver information and infotainment responsiveness. HMI consistency and distraction requirements must be shown across brands and displays at the same time.
- **Who experiences:** Cockpit software engineers, HMI designers, safety engineers.
- **Root cause:** Consolidation of displays onto central compute; mixed-criticality graphics; HMI complexity.
- **Contributing factors:** Regulatory tell-tale requirements; driver distraction regulations; brand differentiation.
- **Technical limitations:** GPU resource contention; boot time; graphics safety (ASIL for tell-tales).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Safety certification of mixed-criticality graphics stacks and the HMI testing burden are stated as reasons existing solutions are insufficient (Why insufficient).
- **Frequency/severity:** The source record asks about the prevalence of cockpit-related defects and about boot-time requirements. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Hypervisor overhead is stated as a limiting factor (Why insufficient). No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Consolidating safety-critical tell-tales with non-safety entertainment on shared compute creates mixed-criticality graphics exposure (Root cause), with driver distraction and tell-tale integrity as the affected concerns named in the record.
- **Existing solutions:** Hypervisors, mixed-criticality graphics frameworks, digital cockpit platforms.
- **Why insufficient:** Hypervisor overhead; safety certification of graphics stacks; HMI testing burden.
- **Potential improvements:** Reduce hypervisor overhead, ease safety certification of graphics stacks and reduce HMI testing burden (Why insufficient) while preserving regulatory tell-tale behaviour.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required for safety tell-tales.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Prevalence of cockpit-related defects? Boot-time requirements?

<a id="g2-016" name="g2-016"></a>
### G2-016 — IVI: OS fragmentation, app ecosystem, and smartphone projection

- **Domain:** IVI
- **Lifecycle stage:** Design, development, integration
- **Problem:** IVI software spans multiple OSes (Linux, QNX, Android Automotive, AGL) and app ecosystems (Android Auto, CarPlay, OEM apps). Fragmentation across OEMs and tiers; app certification; OTA updates; cybersecurity (remote attack surface); driver distraction.
- **Scenario:** IVI engineers ship software across several operating systems and app ecosystems while smartphone projection reduces OEM control over part of the experience. App certification, OTA updates and security patching must continue over a long vehicle lifecycle even as consumer technology moves faster. Fragmentation across OEM-built and projected interfaces then shows up as variable app quality.
- **Who experiences:** IVI software engineers, OEM digital teams, app developers.
- **Root cause:** Competing platforms and OEM differentiation; long vehicle lifecycle vs. fast consumer tech.
- **Contributing factors:** Smartphone projection (CarPlay/Android Auto) reduces OEM control but improves UX; app store governance; security patching.
- **Technical limitations:** Real-time constraints on non-RT OS; graphics performance; storage; connectivity.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** App certification, OTA updating and security patching must be sustained over the long vehicle lifecycle against fast-moving consumer platforms (Root cause; Contributing factors), and OTA for IVI is stated to be complex (Why insufficient).
- **Frequency/severity:** The source record asks about IVI defect rates and about the cost of maintaining multiple IVI platforms. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The source record asks about the cost of maintaining multiple IVI platforms. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Smartphone projection improves user experience but reduces OEM control (Contributing factors), while the remote attack surface and driver distraction remain IVI concerns named in the Problem.
- **Existing solutions:** Android Automotive OS, AGL, QNX, hypervisors, smartphone projection.
- **Why insufficient:** Fragmentation persists; OTA for IVI is complex; app quality variable.
- **Potential improvements:** Reduce fragmentation and OTA complexity and stabilise app quality across platforms and projected apps (Why insufficient), with certification and patching processes matched to the long vehicle lifecycle.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (voice assistants, personalisation).
- **Human approval:** Required for safety-relevant HMI.
- **Evidence/sources:**
  - Wikipedia "In-car entertainment" — IVI originated with radios; now navigation, USB/BT, carputers, Wi-Fi; tech companies (Tier-2, Apple) competing; safety (distracted driving) and security (CAN bus access, remote hacking) concerns. https://en.wikipedia.org/wiki/In-car_entertainment
- **Confidence:** Medium.
- **Unanswered questions:** IVI defect rates? Cost of maintaining multiple IVI platforms?

<a id="g2-017" name="g2-017"></a>
### G2-017 — Instrument clusters and displays: safety-critical rendering and tell-tales

- **Domain:** Instrument Clusters / Displays
- **Lifecycle stage:** Design, validation
- **Problem:** Digital instrument clusters must render safety-critical tell-tales (MIL, ABS, airbag, etc.) reliably and within regulatory timing; cluster software must boot fast and never fail to display critical warnings. Validation of all tell-tale states and failure modes.
- **Scenario:** Cluster engineers must render regulatory tell-tales such as MIL, ABS and airbag warnings reliably and fast enough on consumer-grade graphics hardware, including at boot. Validation has to cover every tell-tale state and display failure mode, including dimming and visibility conditions. Safety certification then trades directly against graphics performance.
- **Who experiences:** Cluster software engineers, safety engineers, regulatory compliance teams.
- **Root cause:** Safety-critical rendering on consumer-grade graphics hardware; mixed criticality; boot-time requirements.
- **Contributing factors:** Regulatory tell-tale specifications; display failure modes; dimming/visibility.
- **Technical limitations:** Safety-critical rendering must run on consumer-grade graphics hardware under mixed criticality and boot-time requirements, with dimming and visibility constraints (Root cause; Contributing factors).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Validation must cover all tell-tale states and failure modes against regulatory tell-tale specifications (Problem; Contributing factors), and certification cost limits existing approaches (Why insufficient).
- **Frequency/severity:** The source record asks about cluster failure rates in the field. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Certification cost is stated in Why insufficient, and the source record asks about the cost of safety-certified graphics. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** The cluster must never fail to display critical warnings within regulatory timing (Problem), so rendering or boot failures affect the driver-warning function itself.
- **Existing solutions:** Safety-certified graphics stacks, redundant tell-tale hardware, hypervisors.
- **Why insufficient:** Certification cost; graphics performance vs. safety trade-off.
- **Potential improvements:** Develop safety-certified graphics without the stated performance-versus-safety trade-off, and reduce certification cost and all-state validation burden (Why insufficient).
- **Automation feasibility:** Medium (automated tell-tale verification).
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Cluster failure rates in field? Cost of safety-certified graphics?

<a id="g2-018" name="g2-018"></a>
### G2-018 — Telematics and connectivity: TCU software, OTA, and data management

- **Domain:** Telematics / Connectivity
- **Lifecycle stage:** Design, development, release, field monitoring
- **Problem:** Telematic control units (TCUs) manage cellular connectivity, GPS, OTA updates, remote diagnostics, eCall, and consumer connected services. Software must handle intermittent connectivity, OTA reliability, data privacy, and cybersecurity; field connectivity failures are common.
- **Scenario:** Telematics engineers run cellular connectivity, GPS, OTA updates, remote diagnostics, eCall and connected services over intermittent networks and fragmented carriers. An OTA campaign can fail or partially apply in the field if rollback, partitioning or bandwidth handling is not robust. Privacy and security obligations then apply to every variant and region at once.
- **Who experiences:** Telematics software engineers, connectivity teams, OEM digital teams.
- **Root cause:** Intermittent/unreliable networks; OTA complexity; data privacy regulations; security attack surface.
- **Contributing factors:** Regional cellular standards; carrier fragmentation; cost of connectivity; eCall mandate (EU).
- **Technical limitations:** OTA rollback, partial update, A/B partitioning; bandwidth; latency.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** OTA platforms still produce field failures (Why insufficient) and must handle rollback, partial update and A/B partitioning within bandwidth and latency limits (Technical limitations).
- **Process limitations:** Privacy compliance burden, regional cellular standards, carrier fragmentation and the eCall mandate shape deployment and operation (Root cause; Contributing factors; Why insufficient).
- **Frequency/severity:** The source record states field connectivity failures are common and asks about OTA failure rates. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Connectivity cost over the vehicle life is named as a contributing factor and asked about in Unanswered questions. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** OTA failures in the field and connectivity gaps (Why insufficient) interrupt the connected services, remote diagnostics and updates the TCU exists to provide (Problem).
- **Existing solutions:** OTA platforms (Airbiquity, Harman, Sibros), eCall modules, V2X.
- **Why insufficient:** OTA failures in field; connectivity gaps; privacy compliance burden.
- **Potential improvements:** Make OTA rollback and partial-update handling reliable in the field, reduce connectivity-gap exposure, and lower the privacy compliance burden named in Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (anomaly detection, predictive maintenance).
- **Human approval:** Required for safety-critical OTA.
- **Evidence/sources:**
  - Wikipedia "Telematics" — TCU, fleet management, eCall, V2X, connected services, standards (AEMP/ISO 15143-3). https://en.wikipedia.org/wiki/Telematics
  - ISO 24089 (OTA) referenced in W1.
- **Confidence:** Medium.
- **Unanswered questions:** OTA failure rates? Cost of connectivity over vehicle life?

<a id="g2-019" name="g2-019"></a>
### G2-019 — Vehicle gateway and central computing: consolidation and virtualisation

- **Domain:** Vehicle Gateway / Central Computing
- **Lifecycle stage:** Architecture, integration
- **Problem:** Consolidation of domain functions onto central compute (HPC) via hypervisors/virtualisation creates mixed-criticality integration, resource contention, thermal/power challenges, and supplier ecosystem disruption. "Thinking vs. acting" separation; single point of failure risk.
- **Scenario:** Platform architects consolidate domain functions onto central compute through hypervisors and virtualisation, separating thinking from acting while sharing resources between mixed-criticality workloads. Resource contention, thermal and power limits and real-time predictability then become platform-level concerns. Supplier roles and standards have to be renegotiated around the new architecture at the same time.
- **Who experiences:** Platform architects, OEM E/E architects, Tier-1s.
- **Root cause:** Consolidation trend; virtualisation overhead; standards evolving; supplier re-negotiation.
- **Contributing factors:** Cost pressure; software complexity; thermal limits; real-time predictability.
- **Technical limitations:** Hypervisor determinism; resource allocation; safety certification of virtualised stacks; thermal management.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Virtualised and service-oriented platform support remains platform-specific, so applications are not portable across platforms as intended (Why insufficient).
- **Process limitations:** Standards are evolving or immature and the supplier ecosystem is disrupted by consolidation, requiring supplier re-negotiation (Problem; Root cause; Why insufficient).
- **Frequency/severity:** The source record asks about failure rates of consolidated compute and about the cost of redundancy. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Cost pressure is named as a contributing factor. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Consolidation creates single-point-of-failure risk alongside resource contention and thermal/power challenges on the central compute (Problem).
- **Existing solutions:** Hypervisors (QNX, Linux/KVM, PikeOS), service-oriented architecture, zonal ECUs.
- **Why insufficient:** SOA portability limited (apps still platform-specific); virtualisation overhead; standards immature.
- **Potential improvements:** Improve hypervisor determinism and virtualised-stack safety certification, and make service-oriented applications portable across platforms as standards mature (Technical limitations; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence/sources:**
  - [W1-016](W1_requirements_system.md#w1-016) (zonal/centralised architecture) — Tier-2 2025, Accelerat 2025, Frontiers 2025, ArXiv 2412.01840, Tier-1 thinking/acting separation, Tier-2 2026 outlook.
- **Confidence:** Medium–High.
- **Unanswered questions:** Failure rates of consolidated compute? Cost of redundancy?

<a id="g2-020" name="g2-020"></a>
### G2-020 — Vehicle networking: multi-bus gateways and bandwidth constraints

- **Domain:** Vehicle Networking
- **Lifecycle stage:** Architecture, integration
- **Problem:** Modern vehicles integrate CAN, CAN FD, LIN, FlexRay, and Automotive Ethernet through gateways. Bandwidth, latency, and timing constraints across heterogeneous networks; gateway design is a bottleneck; function-based vs. ECU-based timing constraints; network management complexity.
- **Scenario:** Network architects integrate CAN, CAN FD, LIN, FlexRay and Automotive Ethernet through gateways while ADAS and infotainment raise bandwidth demand. A gateway processing limit or latency delay can then break end-to-end timing that was specified per function rather than per ECU. Network management state machines must still behave consistently across the heterogeneous buses.
- **Who experiences:** Network architects, gateway developers, integration engineers.
- **Root cause:** Legacy multi-bus architectures; distributed development by many teams; timing constraints not captured in AUTOSAR.
- **Contributing factors:** ADAS/infotainment bandwidth demands; Ethernet adoption; gateway processing limits.
- **Technical limitations:** CAN bandwidth (1 Mbps / FD 8 Mbps) vs. Ethernet (100 Mbps/1 Gbps); gateway latency; network management state machines.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Timing analysis for heterogeneous networks and gateways remains unsolved (Why insufficient), even though network simulation is among the existing solutions.
- **Process limitations:** Networks are developed by many distributed teams on legacy multi-bus architectures, and timing constraints are not captured in the system-level framework (Root cause).
- **Frequency/severity:** The source record asks about the prevalence of network timing violations in production. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The cost of Ethernet migration is stated in Why insufficient. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Gateway bottlenecks affect bandwidth, latency and timing across the heterogeneous networks the gateway connects (Problem; Technical limitations).
- **Existing solutions:** Automotive Ethernet, TSN, AUTOSAR communication stacks, network simulation.
- **Why insufficient:** Timing analysis unsolved; gateway bottlenecks; cost of Ethernet migration.
- **Potential improvements:** Solve timing analysis across heterogeneous buses and gateways, relieve gateway bottlenecks, and lower the Ethernet migration barrier stated in Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** Required.
- **Evidence/sources:**
  - [W1-018](W1_requirements_system.md#w1-018) (network architecture and timing); AUTOSAR FO Timing Analysis TR (R24-11).
- **Confidence:** Medium.
- **Unanswered questions:** Prevalence of network timing violations in production?

<a id="g2-021" name="g2-021"></a>
### G2-021 — Zonal architecture: software migration and re-architecture

- **Domain:** Zonal Architecture
- **Lifecycle stage:** Architecture, migration, integration
- **Problem:** Migration from domain-based to zonal architecture requires re-partitioning software across zonal ECUs and central compute, redefining interfaces, and re-validating. Legacy software not designed for zonal deployment; migration cost and risk high.
- **Scenario:** OEM E/E architects migrate domain-based software onto zonal ECUs and central compute, re-partitioning functions, redefining interfaces and re-validating safety cases. Legacy components tightly coupled to domain ECUs do not port cleanly, so variant, supplier-IP and certification-reuse constraints resurface during migration. High migration cost and risk follow from rework that was not designed into the legacy software.
- **Who experiences:** OEM E/E architects, software platform teams, Tier-1s.
- **Root cause:** Legacy software tightly coupled to domain ECUs; lack of portable software components; SOA maturity.
- **Contributing factors:** Variant management; supplier IP; safety certification reuse.
- **Technical limitations:** Legacy software is tightly coupled to domain ECUs, portable software components are lacking, and service-oriented portability is limited (Root cause; Why insufficient).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Migration must re-partition and re-validate software under variant-management, supplier-IP and safety-certification-reuse constraints while standards evolve (Problem; Contributing factors; Why insufficient).
- **Frequency/severity:** The source record asks about the success rate of zonal transitions. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Migration cost and risk are described as high, and the source record asks about migration cost per program. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Re-partitioning software and redefining interfaces forces re-validation of legacy functions whose interfaces and safety arguments were tied to domain ECUs (Problem).
- **Existing solutions:** Virtualisation, SOA, AUTOSAR Adaptive, zonal ECUs.
- **Why insufficient:** SOA portability limited; migration cost; standards evolving.
- **Potential improvements:** Provide portable software components and improve service-oriented portability, and reduce migration cost and standards uncertainty for zonal programs (Root cause; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Migration cost per program? Success rate of zonal transitions?

<a id="g2-022" name="g2-022"></a>
### G2-022 — HPC: compute resource allocation, scheduling, and thermal

- **Domain:** HPC / High-Performance Computing
- **Lifecycle stage:** Architecture, design, validation
- **Problem:** Central HPC must host ADAS, IVI, cockpit, and connectivity workloads with mixed criticality on shared SoC/GPU/NPU. Resource allocation, scheduling, and thermal management are unsolved; real-time guarantees on non-RT accelerators; software portability across SoC generations.
- **Scenario:** Platform architects place ADAS, IVI, cockpit and connectivity workloads onto a shared SoC with GPU and NPU accelerators under mixed criticality. Resource allocation, scheduling and thermal limits then decide whether real-time guarantees survive on non-real-time accelerators. Software also has to remain portable when the SoC generation or vendor changes.
- **Who experiences:** Platform architects, ADAS platform teams, SoC vendors.
- **Root cause:** Mixed-criticality on shared compute; lack of automotive-grade virtualisation; SoC vendor lock-in; thermal limits.
- **Contributing factors:** AI/ML workload growth; NPU heterogeneity; software portability.
- **Technical limitations:** Real-time guarantees on non-real-time GPU/NPU accelerators, shared resource allocation and scheduling, thermal limits and NPU heterogeneity are stated technical constraints (Problem; Root cause; Contributing factors).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Automotive-grade virtualisation is lacking for central HPC use (Root cause), limiting how mixed-criticality workloads can be isolated and scheduled on shared accelerators.
- **Process limitations:** SoC vendor lock-in and portability across SoC generations tie the platform process to specific hardware generations and vendors (Root cause; Contributing factors).
- **Frequency/severity:** The source record asks about real-time performance of shared GPU/NPU resources. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The source record asks about the cost of SoC migration. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Hosting ADAS, IVI, cockpit and connectivity workloads on shared compute makes resource contention and thermal limits platform-wide concerns rather than per-function ones (Problem).
- **Existing solutions:** Hypervisors, ROS 2, AUTOSAR Adaptive, containerisation.
- **Why insufficient:** Real-time guarantees on GPU/NPU; portability across SoC; thermal.
- **Potential improvements:** Provide automotive-grade virtualisation with real-time guarantees on GPU/NPU accelerators, improve software portability across SoC generations, and address thermal and resource-allocation limits (Root cause; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Real-time performance of shared GPU/NPU? Cost of SoC migration?

<a id="g2-023" name="g2-023"></a>
### G2-023 — Vehicle diagnostics: DTC standardisation and proprietary extensions

- **Domain:** Vehicle Diagnostics
- **Lifecycle stage:** Design, validation, service
- **Problem:** OBD-II/EOBD standardise connector and basic PIDs, but manufacturers add proprietary DTCs and PIDs; diagnostic coverage for non-emissions systems (chassis, body, ADAS) is inconsistent; aftermarket tools cannot access all systems; security (UDS security access) gates diagnostics.
- **Scenario:** Diagnostic engineers must support standardised OBD-II connector and basic parameters while each OEM adds proprietary codes and parameters beyond emissions systems. Service technicians and aftermarket tools then face inconsistent coverage for chassis, body and ADAS diagnostics. Security access for UDS adds a further gate before diagnostic data can be used at all.
- **Who experiences:** Diagnostic engineers, service technicians, aftermarket tool vendors, fleet operators.
- **Root cause:** Regulatory scope limited to emissions; OEMs add proprietary diagnostics; security requirements.
- **Contributing factors:** UDS security access (seed/key); diagnostic session management; ECU variant differences.
- **Technical limitations:** OBD-II PID coverage; UDS service availability; diagnostic database (ODX) management.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Aftermarket tools cannot access all systems (Problem), UDS service availability varies, and diagnostic database management and consistency are limiting factors (Technical limitations; Why insufficient).
- **Process limitations:** Diagnostic access is gated by UDS security access and session management, and proprietary extensions sit outside the emissions-limited regulatory scope (Root cause; Contributing factors).
- **Frequency/severity:** The source record asks about diagnostic coverage gaps in production. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The source record asks about the cost of diagnostic database maintenance. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Inconsistent non-emissions diagnostic coverage and restricted aftermarket access leave service and fleet diagnostics incomplete beyond the standardised emissions scope (Problem).
- **Existing solutions:** UDS (ISO 14229), ODX (ISO 22901), diagnostic tools (CANoe, CANdelaStudio).
- **Why insufficient:** Proprietary extensions; ODX consistency; security access friction.
- **Potential improvements:** Standardise diagnostic coverage beyond emissions systems, improve diagnostic database consistency, and reduce security-access friction while retaining security controls (Why insufficient).
- **Automation feasibility:** Medium (ODX validation, diagnostic coverage checks).
- **AI applicability:** Medium.
- **Human approval:** Required for security access.
- **Evidence/sources:**
  - Wikipedia "On-board diagnostics" — OBD-II standardised connector/PIDs but manufacturers add proprietary DTCs; UDS security; ODX. https://en.wikipedia.org/wiki/On-board_diagnostics
- **Confidence:** Medium.
- **Unanswered questions:** Diagnostic coverage gaps in production? Cost of diagnostic database maintenance?

<a id="g2-024" name="g2-024"></a>
### G2-024 — Vehicle security: attack surface expansion and cybersecurity engineering

- **Domain:** Vehicle Security
- **Lifecycle stage:** Architecture, design, validation, field monitoring
- **Problem:** Connected vehicles expose large attack surface (TCU, IVI, OBD, V2X, OTA). Cybersecurity must be engineered across the lifecycle (ISO/SAE 21434, UNECE R155); threat analysis, secure coding, penetration testing, and incident response are immature; legacy ECUs lack security.
- **Scenario:** Cybersecurity engineers must protect TCU, IVI, OBD, V2X and OTA interfaces across the vehicle lifecycle while legacy ECUs were never designed for security. Threat analysis, secure coding, penetration testing and incident response are still immature in the source record. Third-party software and supply-chain components widen the surface that must be defended.
- **Who experiences:** Cybersecurity engineers, OEM security teams, suppliers.
- **Root cause:** Connectivity growth outpacing security engineering; legacy architecture not designed for security; skills gap.
- **Contributing factors:** Supply-chain security; third-party software; OTA attack surface; resource constraints on MCUs.
- **Technical limitations:** Crypto on constrained MCUs; secure boot; key management; intrusion detection.
- **Human skill limitations:** A skills gap is stated as both a root cause and a reason existing solutions are insufficient (Root cause; Why insufficient).
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Cybersecurity practices across the lifecycle are immature (Problem), and compliance burden plus legacy retrofit limit existing approaches (Why insufficient).
- **Frequency/severity:** The source record asks about field cyber incident rates. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Compliance burden is stated in Why insufficient, and the source record asks about the cost of cybersecurity compliance per program. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Connectivity growth expands the attack surface across TCU, IVI, OBD, V2X and OTA interfaces, including legacy ECUs that lack security (Problem).
- **Existing solutions:** ISO/SAE 21434, UNECE R155, secure boot, HSMs, IDS/IPS.
- **Why insufficient:** Compliance burden; legacy ECU retrofit; skills gap; evolving threats.
- **Potential improvements:** Mature lifecycle threat analysis, secure coding, penetration testing and incident response, and close the skills gap and legacy-retrofit problem named in Why insufficient.
- **Automation feasibility:** Medium (threat modelling, SAST/DAST).
- **AI applicability:** Medium (anomaly detection).
- **Human approval:** Required.
- **Evidence/sources:**
  - Wikipedia "In-car entertainment" — IVI can access CAN bus; remote car hacking concerns. https://en.wikipedia.org/wiki/In-car_entertainment
  - [W1-014](W1_requirements_system.md#w1-014) compliance overhead.
- **Confidence:** Medium–High.
- **Unanswered questions:** Field cyber incident rates? Cost of cybersecurity compliance per program?

<a id="g2-025" name="g2-025"></a>
### G2-025 — Vehicle energy management: EV range optimisation and energy prediction

- **Domain:** Vehicle Energy Management
- **Lifecycle stage:** Design, validation, field monitoring
- **Problem:** EV energy management optimises range across driving conditions, climate, terrain, and user behavior; prediction accuracy affects user trust and planning; integration with navigation, thermal, and BMS; energy consumption modelling.
- **Scenario:** Energy-management engineers optimise EV range across climate, terrain, driving style, HVAC use and battery ageing, integrating navigation, thermal and BMS inputs. A consumption prediction that is wrong for the actual conditions then misleads range planning and trip decisions. Model accuracy and data availability decide how much trust users can place in the prediction.
- **Who experiences:** Energy management engineers, BMS teams, navigation teams.
- **Root cause:** Variability of real-world conditions; model accuracy; user behavior.
- **Contributing factors:** Climate, terrain, driving style, HVAC usage, battery ageing.
- **Technical limitations:** Energy consumption models; real-time optimisation; data availability.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Energy-consumption models are limited by model accuracy and data availability (Root cause; Technical limitations), producing the prediction errors stated in Why insufficient.
- **Process limitations:** Energy optimisation depends on integration with navigation, thermal and BMS functions (Problem), and integration complexity is stated as a reason existing solutions are insufficient.
- **Frequency/severity:** The source record asks about achievable prediction accuracy and user-trust impact. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Prediction errors directly affect user trust and planning, the two consequences the source record attaches to prediction accuracy (Problem; Why insufficient).
- **Existing solutions:** Predictive energy management, eco-routing, regen optimisation.
- **Why insufficient:** Prediction errors; user trust; integration complexity.
- **Potential improvements:** Improve energy-consumption model accuracy and data availability, and reduce integration complexity across navigation, thermal and BMS inputs so predictions are more trustworthy (Root cause; Technical limitations; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium–High (prediction, personalisation).
- **Human approval:** Required for safety.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Achievable prediction accuracy? User trust impact?

<a id="g2-026" name="g2-026"></a>
### G2-026 — Vehicle access and comfort systems: keyless entry and comfort features

- **Domain:** Vehicle Access / Comfort
- **Lifecycle stage:** Design, validation
- **Problem:** Keyless entry, passive entry, seat/steering memory, ambient lighting, and comfort features involve RF, UWB, BLE, and actuator control; relay attacks on keyless entry are a known security issue; comfort feature integration with body/seat ECUs.
- **Scenario:** Body and access engineers integrate keyless and passive entry, seat and steering memory and ambient lighting across RF, UWB and BLE links and body/seat actuator ECUs. A relay attack against legacy keyless entry exploits the RF weakness described in the record without breaking into the vehicle. Secure ranging then has to be added across variants without making everyday comfort features unusable.
- **Who experiences:** Body/access engineers, security engineers.
- **Root cause:** RF security weaknesses (relay attacks); feature proliferation; integration with body domain.
- **Contributing factors:** Cost of secure RF (UWB); legacy keyless systems; variant complexity.
- **Technical limitations:** Legacy RF keyless systems have relay-attack weakness, and access/comfort functions must integrate RF, UWB and BLE communication with body and seat actuator control (Problem; Root cause).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Feature proliferation and variant complexity, plus migration of legacy keyless systems, complicate secure access deployment (Root cause; Contributing factors; Why insufficient).
- **Frequency/severity:** The source record asks about keyless theft rates. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** The cost of secure RF and UWB adoption is named in Contributing factors and Why insufficient. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Relay attacks are a known security issue for keyless entry (Problem), exposing access and comfort systems that rely on legacy RF proximity assumptions (Root cause).
- **Existing solutions:** UWB (ultra-wideband) for secure ranging, challenge-response, motion sensing.
- **Why insufficient:** Legacy systems vulnerable; UWB adoption cost; migration.
- **Potential improvements:** Migrate legacy keyless systems toward secure ranging, challenge-response and motion sensing (Existing solutions) while reducing UWB adoption cost and variant complexity (Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** Required for security.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Keyless theft rates? Cost of UWB migration?

<a id="g2-027" name="g2-027"></a>
### G2-027 — Safety-critical embedded systems: mixed criticality and freedom from interference

- **Domain:** Safety-Critical Embedded Systems
- **Lifecycle stage:** Architecture, design, validation
- **Problem:** Safety-critical embedded software (ASIL-B/C/D) must demonstrate freedom from interference when integrated with non-safety software on shared compute; mixed-criticality scheduling; safety OS and hypervisor certification; tool qualification.
- **Scenario:** Safety engineers integrate ASIL-rated functions with non-safety software on shared compute and must demonstrate freedom from interference. Shared memory, cache and bus contention create interference channels that the safety case has to exclude. Safety OS or hypervisor certification and tool qualification then govern whether the partitioning argument is accepted.
- **Who experiences:** Safety engineers, OS/platform engineers.
- **Root cause:** Consolidation trend; certification cost; complex interference analysis.
- **Contributing factors:** Shared memory, cache, bus contention; timing interference.
- **Technical limitations:** Shared memory, cache and bus contention and timing interference on shared compute are the technical interference channels named in the record (Contributing factors; Problem).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Interference analysis is immature and tool qualification remains a stated insufficiency (Problem; Why insufficient), despite partitioning and WCET analysis among existing solutions.
- **Process limitations:** Demonstrating freedom from interference and certifying safety OS or hypervisor stacks on consolidated compute is complex and costly (Root cause; Why insufficient).
- **Frequency/severity:** No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Certification cost is named in Root cause and Why insufficient, and the source record asks about the cost of safety certification for virtualised stacks. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Contention for shared memory, cache and bus resources can create timing interference between safety and non-safety software (Contributing factors), undermining the freedom-from-interference claim the safety case must prove (Problem).
- **Existing solutions:** Safety OS (QNX, PikeOS, AUTOSAR OS), hypervisors, partitioning, WCET analysis.
- **Why insufficient:** Certification cost; interference analysis immaturity; tool qualification.
- **Potential improvements:** Mature interference analysis and tool qualification, and reduce certification cost for safety OS and virtualised stacks (Root cause; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium–High.
- **Unanswered questions:** Cost of safety certification for virtualised stacks?

<a id="g2-028" name="g2-028"></a>
### G2-028 — Aerospace-inspired automotive technologies: certification and reuse gap

- **Domain:** Aerospace-inspired Automotive
- **Lifecycle stage:** Architecture, certification
- **Problem:** Aerospace practices (DO-178C, ARINC 653, IMA) inspire automotive centralised computing, but certification regimes differ (ISO 26262 vs DO-178C); reuse of aerospace components in automotive is limited by cost, certification, and operating environment; aerospace-grade determinism vs. automotive cost.
- **Scenario:** System architects consider reusing aerospace practices such as IMA-style partitioning and DO-178C processes in automotive centralised computing. The certification regimes, development pace, toolchains and operating environments differ enough that an aerospace component cannot simply be carried over. Automotive cost and weight constraints further limit how much aerospace-grade determinism can be afforded.
- **Who experiences:** System architects, safety engineers, certification teams.
- **Root cause:** Different certification ecosystems; cost/weight constraints; operating environment differences.
- **Contributing factors:** Automotive cost pressure; aerospace development pace; toolchains.
- **Technical limitations:** Aerospace-grade determinism must be achieved under automotive cost and weight constraints and different operating environments (Problem; Root cause).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Differing aerospace and automotive toolchains are named contributing factors in the reuse gap (Contributing factors).
- **Process limitations:** Certification ecosystems and development pace differ between aerospace and automotive (Root cause; Contributing factors), and the certification gap is stated in Why insufficient.
- **Frequency/severity:** The source record asks about actual reuse of aerospace components in automotive and about cost/benefit. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Reuse is described as limited by cost, and cost/weight constraints are stated in the source record. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Differences in certification, cost/weight constraints and operating environment limit reuse of aerospace components in automotive centralised computing (Problem).
- **Existing solutions:** IMA-inspired architectures, ARINC 653-like partitioning, DO-178C-inspired processes.
- **Why insufficient:** Cost; certification gap; maturity.
- **Potential improvements:** Close the certification-regime gap and address cost, maturity and operating-environment differences so aerospace-inspired partitioning and processes can be reused in automotive systems (Why insufficient).
- **Automation feasibility:** Low.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Actual reuse of aerospace components in automotive? Cost/benefit?

<a id="g2-029" name="g2-029"></a>
### G2-029 — Commercial vehicles and off-highway: harsh environment and diverse variants

- **Domain:** Commercial Vehicles / Off-Highway
- **Lifecycle stage:** Design, validation, field
- **Problem:** Commercial/off-highway vehicles (trucks, buses, construction, agriculture) operate in harsh environments, long lifecycles (10-20 years), diverse duty cycles, and many variants (PTO, body builder interfaces). Software must support body-builder integration, telematics for fleet, and durability; aftermarket modifications are common.
- **Scenario:** Commercial-vehicle engineers support trucks, buses, construction and agriculture machines through harsh environments and long lifecycles with many duty cycles and body variants. Body builders integrate equipment through variable interfaces while aftermarket modifications are common. Software, telematics and durability support must therefore keep working long after the original delivery configuration.
- **Who experiences:** CV software engineers, body builders, fleet operators.
- **Root cause:** Long lifecycle; harsh environment; body-builder interface variability; aftermarket modifications.
- **Contributing factors:** Regulatory (Euro VI, EPA HD), telematics mandates, connectivity.
- **Technical limitations:** Durability of electronics; vibration/temperature; power supply quality.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Body-builder interface variability, common aftermarket modifications and long-term maintenance keep integration and support processes open over the vehicle life (Root cause; Why insufficient).
- **Frequency/severity:** The source record describes aftermarket modifications as common and asks about maintenance cost over the lifecycle. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Long-term maintenance burden is stated in Why insufficient, and maintenance cost over the lifecycle is asked about in Unanswered questions. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Aftermarket modifications and body-builder interface variability affect fleet telematics, durability support and long-term maintenance of delivered vehicles (Problem; Why insufficient).
- **Existing solutions:** J1939 (CAN for HD), OBD for HD, telematics standards (AEMP).
- **Why insufficient:** Body-builder interface complexity; aftermarket support; long-term maintenance.
- **Potential improvements:** Simplify body-builder interfaces and support aftermarket modification and long-term maintenance over the full lifecycle (Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (predictive maintenance).
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** CV software maintenance cost over 20-year lifecycle?

<a id="g2-030" name="g2-030"></a>
### G2-030 — Two-wheeler and three-wheeler electronics: cost constraints and feature scaling

- **Domain:** Two/Three-Wheeler Electronics
- **Lifecycle stage:** Design, cost engineering
- **Problem:** Two/three-wheelers (motorcycles, scooters, e-rickshaws) have severe cost constraints, limited compute, and growing feature demand (ABS, connectivity, EV conversion). Software must deliver safety (ABS mandatory in many markets) and connectivity at low cost; EV two-wheelers need BMS and charging at minimal cost.
- **Scenario:** Two- and three-wheeler engineers must add mandated ABS, connectivity and, for electric variants, BMS and charging under severe cost constraints and limited compute. Emerging-market price sensitivity makes safety and connectivity features hard to scale down from car solutions. A low-cost implementation that misses the mandate or the feature expectation fails commercially even if it works technically.
- **Who experiences:** Two-wheeler OEMs, Tier-1s, suppliers.
- **Root cause:** Cost pressure; limited compute; feature demand growth; EV transition.
- **Contributing factors:** Emerging market price sensitivity; regulatory (ABS mandates); charging infrastructure.
- **Technical limitations:** Low-cost MCUs; limited memory; cost of sensors.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of tool limitations or confirm that none applies.
- **Process limitations:** Cost engineering drives the process: safety, connectivity and EV functions must be delivered at low cost under ABS mandates and price sensitivity (Lifecycle stage; Problem; Contributing factors).
- **Frequency/severity:** The source record asks about the cost of ABS compliance for low-end models and about EV BMS field issues. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Severe cost constraints and cost pressure are stated throughout the source record. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** The stated outcome is a feature gap versus cars for safety, connectivity and EV range/cost (Why insufficient) in price-sensitive two- and three-wheeler markets (Contributing factors).
- **Existing solutions:** Low-cost ABS, basic BMS, simple connectivity.
- **Why insufficient:** Feature gap vs. cars; cost of safety features; EV range/cost.
- **Potential improvements:** Deliver low-cost ABS, BMS and connectivity that close the feature gap within severe cost and compute limits (Existing solutions; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** Required for safety.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Cost of ABS compliance for low-end two-wheelers? EV two-wheeler BMS field issues?

<a id="g2-031" name="g2-031"></a>
### G2-031 — ADAS scenario validation and real-world coverage gap

- **Domain:** ADAS / Validation
- **Lifecycle stage:** Testing and validation
- **Problem:** ADAS validation requires scenario coverage across ODD, weather, lighting, and road conditions; real-world testing is expensive and slow; simulation fidelity is limited; edge cases are rare but critical; regulatory approval (UNECE R157 for ALKS) demands evidence.
- **Scenario:** Validation engineers must evidence ADAS behaviour across ODD, weather, lighting and road conditions, including rare but critical edge cases. Real-world testing is expensive and slow with limited test capacity, while simulation fidelity is limited. Regulatory approval then depends on evidence that neither physical testing nor simulation alone can fully supply.
- **Who experiences:** Validation engineers, safety engineers, regulators.
- **Root cause:** Unbounded scenario space; limited test capacity; simulation fidelity gaps.
- **Contributing factors:** Weather variability; rare edge cases; sensor degradation; HIL availability.
- **Technical limitations:** Simulation fidelity (sensor models, tire/road, weather); scenario database management; coverage metrics.
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Simulation fidelity for sensors, tyre/road and weather is limited, scenario database management is constrained, and coverage metrics are immature (Technical limitations; Why insufficient).
- **Process limitations:** Validation depends on scarce, slow real-world testing and test capacity (Root cause), and simulation is not accepted as sole evidence for approval (Why insufficient).
- **Frequency/severity:** Edge cases are described in the source record as rare but critical. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Real-world testing is described as expensive and slow, and cost is stated in Why insufficient. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Regulatory approval demands scenario evidence (Problem), so coverage and simulation-acceptance gaps directly affect whether the safety case can be approved (Why insufficient).
- **Existing solutions:** Scenario-based testing, HIL, SIL, virtual validation, safety case frameworks.
- **Why insufficient:** Coverage metrics immature; simulation not accepted as sole evidence; cost.
- **Potential improvements:** Mature coverage metrics, improve simulation fidelity and regulatory acceptance of virtual evidence, and use scenario generation and coverage analysis named under Automation feasibility.
- **Automation feasibility:** Medium (scenario generation, coverage analysis).
- **AI applicability:** Medium (scenario generation, anomaly detection).
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Achievable scenario coverage? Regulatory acceptance of virtual validation?

<a id="g2-032" name="g2-032"></a>
### G2-032 — Cross-domain integration: motion, energy, and ADAS actuator conflicts

- **Domain:** Cross-domain (Vehicle-level)
- **Lifecycle stage:** Integration, validation
- **Problem:** Motion control, energy management, and ADAS share actuators (brakes, steering, powertrain); integration reveals conflicts (e.g., ADAS emergency braking vs. energy-regen blending vs. ESC). Integration is where hidden interaction bugs surface; testing all combinations is impractical.
- **Scenario:** Integration engineers bring motion control, energy management and ADAS together on shared actuators such as brakes, steering and powertrain. An ADAS emergency-braking request can then conflict with energy-regen blending or ESC at vehicle level. Hidden interaction bugs surface only at integration, where testing every combination is impractical.
- **Who experiences:** Integration engineers, vehicle dynamics engineers, ADAS teams.
- **Root cause:** Domain silos; shared actuators; incomplete interface specs; combinatorial explosion of scenarios.
- **Contributing factors:** Supplier boundaries; timing mismatch; lack of integrated simulation.
- **Technical limitations:** Shared actuators, timing mismatch and incomplete interface specifications create technical integration conflicts between domains (Problem; Root cause; Contributing factors).
- **Human skill limitations:** This dimension is not separately evidenced in the source record. TODO(author): add a scoped statement of human skill limitations or confirm that none applies.
- **Tool limitations:** Integrated simulation is lacking (Contributing factors) and simulation fidelity plus test capacity limit existing integrated simulation and HIL (Why insufficient).
- **Process limitations:** Domain silos, supplier boundaries and incomplete interface specifications fragment the integration process (Root cause; Contributing factors).
- **Frequency/severity:** The source record asks about the prevalence of cross-domain interaction defects. No quantified figure is evidenced in the source record. TODO(author): quantify frequency/severity with a scoped source.
- **Time/cost impact:** Testing all combinations is described as impractical and test capacity is stated as limiting (Problem; Why insufficient); the source record asks about integration-testing cost. No quantified figure is evidenced in the source record. TODO(author): quantify time/cost impact with a scoped source.
- **Downstream effects:** Actuator conflicts such as emergency braking versus regen blending versus ESC, and hidden interaction bugs surfacing at integration, are the downstream integration outcomes named in the Problem.
- **Existing solutions:** Integrated vehicle simulation, HIL, vehicle-level testing.
- **Why insufficient:** Simulation fidelity; test capacity; combinatorial explosion.
- **Potential improvements:** Complete interface specifications, provide integrated simulation and vehicle-level testing that manage combinatorial actuator conflicts, and address simulation fidelity and test-capacity limits (Root cause; Why insufficient).
- **Automation feasibility:** Medium.
- **AI applicability:** Medium.
- **Human approval:** Required.
- **Evidence/sources:** TODO(author): no source or sibling-record citation is given in the source record; add a scoped source before relying on the statements above.
- **Confidence:** Medium.
- **Unanswered questions:** Prevalence of cross-domain interaction defects? Cost of integration testing?

<a id="g2-033" name="g2-033"></a>
### G2-033 — Autonomous driving distinct from ADAS: fallback ownership (L3 human vs L4 system minimal-risk condition) and remote-assistance governance

- **Domain:** Autonomous driving (ADS) distinct from ADAS driver support
- **Lifecycle stage:** Architecture, safety concept, homologation, operation and remote supervision
- **Problem description:** ADAS at SAE Levels 1–2 leaves the dynamic driving task (DDT) and supervision with the human driver, whereas an automated driving system (ADS) at Level 3–4 performs the entire DDT within its operational design domain (ODD). The decisive engineering difference is fallback ownership: at Level 3 a DDT fallback-ready user is expected to resume driving or reach a minimal risk condition (MRC) on a request to intervene or an evident vehicle failure, and automated MRC achievement cannot be guaranteed in all cases within the ODD; at Level 4 the ADS itself must perform DDT fallback and achieve an MRC, and the in-vehicle user need not respond. Conflating the two in requirements, safety cases or marketing-derived specifications therefore misallocates who must be receptive, monitored and logged. Remote assistance adds a second allocation problem: advice from a remote human while the ADS retains the DDT is not the same responsibility allocation as remote driving, where the remote human performs the DDT.
- **Actual engineering scenario:** Two features face the same ODD exit. A Level 3 traffic feature issues a transition demand early enough for a minimal-risk manoeuvre if the driver does not resume; the safety case needs driver-availability recognition evidence, a DSSAD occurrence record, and a defined warning strategy if a remote supervision centre is used. A Level 4 sub-trip feature reaching its ODD limit alerts a passenger to resume for trip completion, but that alert is not a fallback request to intervene: if the passenger does not resume, the ADS must still achieve an MRC. Treating the Level 4 alert as Level 3 fallback ownership would leave the second case without a guaranteed fallback performer.
- **Who experiences:** ADS system and safety engineers, HMI and driver-availability engineers, homologation engineers, remote-operations designers, DSSAD/data-recording engineers, regulators and technical services.
- **Root cause:** SAE level is defined by who performs the DDT and who performs DDT fallback, not by feature name or sensor set; capability to perform the DDT does not entail capability to perform fallback. Governance artefacts (taxonomy, type-approval regulation, voluntary guidance) also differ in legal force and scope, so a Level 3-scoped regulation cannot be read as a general Level 4 governance framework.
- **Contributing factors:** Some Level 3 features can automate fallback in limited circumstances (for example where an obstacle-free shoulder is present) without becoming Level 4; a Level 4 passenger alert to resume for trip completion is not a request to intervene; remote support, remote assistance, remote operation and remote driving roles overlap in everyday language; DSSAD provisions record specified occurrences but do not by themselves allocate operational responsibility.
- **Technical limitations:** Driver-availability detection can deem a driver unavailable or miss availability criteria; transition-demand timing must leave enough time for the minimal-risk manoeuvre before a planned event; MRCs vary from stopping in lane to leaving active traffic; remote links add latency and coverage limits; DSSAD storage is finite and overwrites by first-in-first-out once limits are reached (UNECE R157 Rev.1 §8.4.2).
- **Human skill limitations:** Fallback-ready users must be receptive without continuously supervising a Level 3 feature; remote agents need situational awareness without direct line of sight; safety engineers must keep the fallback allocation consistent across HARA, technical concept, validation and homologation documentation.
- **Tool limitations:** Scenario, simulation and HIL tools can exercise transitions and failures but do not settle legal responsibility allocation; no cited primary source provides a standard remote-assistance evidence format covering staffing, latency, authority to advise versus drive, and DSSAD correlation (gap stated as unquantified practice, not a statistic).
- **Process limitations:** Remote supervision/monitoring by a centre, if applicable, is a documentation-package item in UNECE R157 Annex 4 rather than a complete remote-operations approval; voluntary guidance is not a compliance requirement; informal remote-management terminology work is exploratory guidance, not a regulation.
- **Frequency/severity:** Structural for every Level 3–4 feature programme; severity high where fallback ownership is misallocated, because the assumed performer may be absent, asleep, remote-only or legally not the driver. Frequency of field misallocation is unquantified in the cited sources.
- **Time/cost impact:** Unquantified in the cited primary sources. Homologation assessment, availability-recognition justification and DSSAD evidence add programme effort, but no cost figure is quoted here because none was published in the cited sources with a defined scope.
- **Downstream effects:** Safety-case gaps, homologation findings, transition-demand complaints, liability ambiguity between driver, passenger, remote agent and ADS operator, and incomplete reconstruction of who was performing the DDT at an occurrence.
- **Existing solutions:** SAE J3016_202104 taxonomy and definitions for DDT fallback, MRC, Levels 3–5 and remote fallback-ready user; UNECE Regulation No. 157 Rev.1 for ALKS, including transition demand, driver availability recognition, minimal-risk manoeuvre and DSSAD (Level 3-type ALKS scope: roads without pedestrians/cyclists and with physical separation); NHTSA voluntary ADS guidance safety elements including “Fall Back (Minimal Risk Condition)” and data recording; UNECE WP.1 informal remote-management terminology distinguishing remote monitoring/assistance (ADS still performs dynamic control) from remote driving (remote human performs dynamic control).
- **Why insufficient:** R157 is, by its own text, a first regulatory step for an ADS and is scoped to ALKS, not a general Level 4 approval; voluntary guidance has no compliance requirement; taxonomy definitions do not certify that a given implementation detects availability, times a transition, or staffs remote assistance safely. Internal cross-links: [G2-001](G2_vehicle_domains.md#g2-001), [G2-002](G2_vehicle_domains.md#g2-002), [G2-031](G2_vehicle_domains.md#g2-031); [G5-013](G5_domain_deep_dive.md#g5-013)..[G5-016](G5_domain_deep_dive.md#g5-016); [W3-018](W3_testing_validation.md#w3-018)..[W3-020](W3_testing_validation.md#w3-020); [W4-017](W4_toolchain_standards.md#w4-017).
- **Potential improvement areas:** A feature-level fallback-allocation matrix (DDT performer, fallback performer, MRC performer, remote role) traced to DSSAD occurrences; explicit guidance in safety cases distinguishing remote assistance (advice, ADS retains DDT) from remote driving (human performs DDT); availability-recognition justification linked to transition-time budgets.
- **Automation feasibility:** Medium for DSSAD occurrence logging, availability monitoring and transition-timing checks; low for fallback responsibility judgement.
- **AI applicability:** Low–Medium for scenario generation and anomaly detection as tools; low as authority for fallback allocation or homologation sign-off.
- **Human approval requirements:** Mandatory for safety concept, fallback allocation, remote-operations concept and type-approval documentation.
- **Evidence/sources:**
  - SAE J3016_202104, *Taxonomy and Definitions for Terms Related to Driving Automation Systems for On-Road Motor Vehicles* (SAE Recommended Practice; primary taxonomy). §§3.12, 3.16, 5.4–5.5: Level 3 request to intervene to a fallback-ready user; Levels 4–5 ADS must perform DDT fallback and achieve an MRC. https://doi.org/10.4271/J3016_202104 (accessed 2026-12-14)
  - UNECE, UN Regulation No. 157 Rev.1 (official regulation; document page published 27 March 2025). ALKS scope and ≤130 km/h definition (§2.1), transition demand and minimal-risk manoeuvre (§5.4), driver availability recognition (§6.1.3), DSSAD occurrences and data elements (§8), remote supervision/monitoring centre in documentation package (Annex 4). https://unece.org/sites/default/files/2025-06/R157r1e.pdf and https://unece.org/transport/documents/2025/03/standards/addendum-156-un-regulation-no-157-rev1-01-series-amendments (accessed 2026-12-14)
  - NHTSA, Automated Driving Systems guidance pages (official agency guidance; voluntary). Guidance focuses on SAE Levels 3–5 ADS, lists 12 safety elements including Fall Back (Minimal Risk Condition) and Data Recording, and states there is no compliance requirement. ADS (Levels 3–5) is distinguished from Level 2 ADAS, whose driver must remain fully engaged. https://www.nhtsa.gov/vehicle-manufacturers/automated-driving-systems and https://www.nhtsa.gov/laws-regulations/standing-general-order-crash-reporting (accessed 2026-12-14)
  - UNECE WP.1 informal documents on remote management (official informal guidance/exploration, not a regulation): remote monitoring/assistance is advice/monitoring while the ADS performs dynamic control; remote driving is dynamic control by a remote human who becomes the driver. https://unece.org/sites/default/files/2025-03/Informal%20document-WP1-90-11rev-e.pdf and https://unece.org/sites/default/files/2025-09/WP.1-91-09e.pdf (accessed 2026-12-14)
- **Confidence:** Medium–High for taxonomy and R157/NHTSA allocations (primary sources); Medium for remote-assistance operational practice (guidance/informal sources, unquantified).
- **Unanswered questions:** How do developers evidence remote-assistance staffing, latency and authority limits in a safety case? Which DSSAD occurrences correlate remote advice with ADS decisions in practice? TODO(author): verify J3016 figures/clause images in a licensed copy before quoting figure numbers beyond §§3.12/3.16/5.4/5.5 text verified above.

<a id="g2-034" name="g2-034"></a>
### G2-034 — Transmission and drivetrain control deepening: shift-quality calibration explosion and feedforward-led control where direct clutch sensing is limited (extends G2-005)

- **Domain:** Transmission / drivetrain control (automatic, dual-clutch and hybrid dedicated drives)
- **Lifecycle stage:** Design, calibration, adaptation, validation
- **Problem description:** Shift-quality parameters are determined as part of transmission-control calibration, and a production shift controller typically combines feedforward control (output determined before the shift), feedback control (output determined during the shift from sensed feedback) and learning/adaptation (parameters modified after a shift ends and before the next similar shift). For hydraulic clutch-to-clutch shifts the operating conditions vary widely, so a dedicated controller involves significant calibration effort; where direct in-shift clutch torque/fill measurement is not available as a production feedback signal, control leans on validated models, offline feedforward calibration and post-shift learning rather than pure during-shift feedback. Hybridisation adds engine/motor torque coordination to the same shift event, multiplying calibration cases rather than removing them.
- **Actual engineering scenario:** A new hybrid variant reuses a transmission family but changes motor torque contribution, clutch hardware tolerances and thermal behaviour. The calibration team must re-tune fill-phase and torque-phase parameters across speed, torque, temperature and ratio-change cases, validate a physics-based oncoming-clutch model on a bench, and check that learning correction for clutch under-fill/over-fill converges in a small number of similar shifts without masking a hardware drift condition.
- **Who experiences:** Transmission control and calibration engineers, drivability engineers, hybrid powertrain integration teams, bench/HIL validation engineers.
- **Root cause:** Coupled engine/motor torque handover and hydraulic clutch dynamics; wear, temperature, pressure and tolerance variation shift the fill/torque phases; subjective shift quality has no complete physical metric.
- **Contributing factors:** Variant explosion (ratio set × prime mover × region × thermal case); driver-style and road-load variation; “similar gearshift” cases that still differ in vehicle speed or engine/motor torque; late hardware changes invalidating calibrations.
- **Technical limitations:** Feedforward output is necessarily pre-shift and model-dependent; during-shift feedback is limited by available sensing and hydraulic delay; learning acts only after a shift, so the first shifts after a change remain exposed; electro-hydraulic dynamics constrain phase timing.
- **Human skill limitations:** Tacit drivability judgement and calibration DOE expertise are scarce; automated-calibration researchers and production calibration teams use different acceptance criteria.
- **Tool limitations:** Bench-validated transmission models and HIL reduce vehicle testing but require per-hardware validation; iterative-learning automated calibration is demonstrated in research for hybrid systems and still needs production workflow, safety limits and release evidence integration.
- **Process limitations:** Calibration remains late and vehicle-dependent in many programmes; adaptation limits, fault handling and recalibration triggers are programme-specific and weakly standardised.
- **Frequency/severity:** Pervasive across automatic/hybrid transmission programmes; severity medium–high for drivability, warranty and customer acceptance, lower than ASIL-D motion-control loss but highly visible. Field complaint prevalence is unquantified in the cited sources.
- **Time/cost impact:** Unquantified in the peer-reviewed/SAE sources cited. A Tier-1 vendor press claim is quoted only with its published scope in Evidence/sources and is not used as a calibration-cost figure.
- **Downstream effects:** Shift shock or flare, tie-up, clutch thermal stress, fuel/energy penalty, drivability complaints and repeat recalibration after hardware or software changes.
- **Existing solutions:** Model-based feedforward control with offline fill/torque-phase calibration; feedback during the inertia/torque phases where sensed signals allow; learning control correcting clutch under-/over-fill after shifts; iterative-learning automated calibration for hybrid gearshift controllers (research); bench and HIL validation with production-transmission models.
- **Why insufficient:** The SAE 2019 study validates its learning result in simulation using an experimentally validated hydraulic/powertrain model, showing correction of initial fill error in two to three gearshifts within that study scope; that is not fleet evidence that production calibration effort disappears. Subjective quality and variant coverage still require human sign-off. Extends [G2-005](G2_vehicle_domains.md#g2-005).
- **Potential improvement areas:** Parametric learning of feedforward look-up tables as functions of trial-varying conditions; automated calibration search with hard drivability/safety constraints; clutch-fill observers and drift-versus-adaptation diagnostics so learning does not hide hardware faults.
- **Automation feasibility:** Medium–High for constrained calibration search and bounded learning-parameter updates; low for unsupervised release of drivability calibrations.
- **AI applicability:** Medium for surrogate drivability prediction and calibration search assistance, with validation; low as release authority.
- **Human approval requirements:** Required for production calibration release, adaptation limits and any change affecting torque security.
- **Evidence/sources:**
  - Mishra, Cardwell & Srinivasan 2019, SAE Technical Paper 2019-01-1129, *Modeling, Control, and Adaptation for Shift Quality Control of Automatic Transmissions* (SAE paper; primary research). Abstract defines feedforward/feedback/learning components, states wide clutch operating conditions require significant calibration effort, and reports a bench-validated oncoming-clutch model with learning correction in two to three gearshifts in simulation scope. https://doi.org/10.4271/2019-01-1129 (accessed 2026-12-14)
  - Mishra, Cardwell & Srinivasan 2021, *Control Engineering Practice* 111:104786, *Automated calibration of gearshift controllers using iterative learning control for hybrid systems* (peer-reviewed journal article; bibliographic record verified). Extension of the same research line to automated calibration for hybrid systems. https://doi.org/10.1016/j.conengprac.2021.104786 (accessed 2026-12-14)
  - Tier-1 vendor press release for an 8-speed hybrid automatic transmission update presented at IAA 2025 (labelled Tier-1 vendor claim, not independent evidence). Vendor claims, in plug-in-hybrid configuration versus its predecessor: electric output 160 kW to 200 kW and torque 500 Nm to 600 Nm, input-shaft losses reduced by around 28%, and up to 10% more range with the same battery capacity; vendor also states its software structure was changed so manufacturers can dock onto transmission-control software with little effort. Figures are quoted only as published, with that configuration/comparison scope. https://press.zf.com/press/en/releases/release_92226.html (accessed 2026-12-14)
- **Confidence:** Medium. Research-line evidence is primary and consistent; production calibration-effort quantification and vendor performance claims are not independently verified.
- **Unanswered questions:** What share of shift-quality calibration is automated in current production workflows, with what acceptance metrics? When does learning adaptation indicate hardware drift requiring service rather than further calibration? TODO(author): obtain the full *Control Engineering Practice* 2021 abstract/text and confirm hybrid-system test scope before quoting effect sizes from that paper.

<a id="g2-035" name="g2-035"></a>
### G2-035 — Suspension and active suspension deepening: road-preview envelope collapse (extends G2-009, which lacked Evidence)

- **Domain:** Suspension / semi-active and active chassis control with road preview
- **Lifecycle stage:** Design, calibration, validation, field degradation handling
- **Problem description:** Road preview only helps inside an envelope set by sensor sight range and occlusion, vehicle speed, end-to-end latency, actuator bandwidth/travel and road-profile wavelength. Outside that envelope the preview is absent, stale, inaccurate or unactionable, and control collapses back to reactive damping or non-preview body control. The envelope problem is therefore not “add a camera”: preview profile generation must transform body-fixed measurements into a road profile as the vehicle moves, filter/shape it, extract actionable obstacles, and time actuator commands despite processing and bus latency — all before the wheel reaches the feature.
- **Actual engineering scenario:** A forward camera plus navigation map predicts a speed bump and softens damping before impact, then stiffens after the bump to suppress pitch. In rain, at night, too close behind a preceding vehicle, or with a navigation/GPS error, the same production description states optical performance is diminished or preview reliance is minimised and control reverts temporarily to electronically controlled suspension without preview. A calibration engineer must therefore validate the preview-on and preview-off behaviours as one system, not treat preview loss as a rare fault.
- **Who experiences:** Suspension/chassis control engineers, vehicle-dynamics engineers, perception/navigation integrators, calibration and validation engineers.
- **Root cause:** Preview usefulness is a function of distance × speed × latency × actuator authority; low-bandwidth active actuators cannot compensate short-wavelength features at high speed even with accurate preview, while semi-active dampers can only dissipate energy and mostly react unless preview changes the damper setting in advance.
- **Contributing factors:** Bonnet/vehicle occlusion of the near field; weather and lighting degradation of optical sensing; saturation of actuator travel/velocity; mixed road profiles that defeat class-based look-up preview strategies; high computational effort of optimal preview/MPC formulations.
- **Technical limitations:** In the Göhrle thesis work the accumulated road-height profile is most accurate only up to about 4 m in front of the front axle because the bonnet shadow begins there (thesis scope: production-oriented versus accurate GPS-based profile generation compared); large latency or high speed forces use of older, less accurate profile values sampled further ahead, shrinking usable preview. Semi-active preview control must also respect damper adjustment-rate limits emphasised in the 2024 SAE study.
- **Human skill limitations:** Comfort/handling tuning remains subjective and multi-objective (vertical, pitch, roll); engineers must judge when preview feedforward should be gated off.
- **Tool limitations:** Simulation from road-signal generation to suspension control, observers from vehicle motion, and thesis/vehicle implementations validate methods, but production preview-quality metrics, fleet degradation rates and cross-OEM envelope definitions are not published in the cited sources.
- **Process limitations:** Preview depends on camera, navigation/map, localisation and chassis ECUs owned by different teams; sensor degradation, map error and actuator limits need one degradation concept and one validation matrix.
- **Frequency/severity:** Pervasive as a design constraint wherever preview ECS/active suspension is offered; severity medium for comfort and body-control quality, higher if preview commands conflict with stability/body-motion functions. Frequency of preview-loss events in the field is unquantified in the cited sources.
- **Time/cost impact:** Unquantified as a programme cost in the cited sources. Published performance figures are quoted only with scope in Evidence/sources (simulation study; single-model OEM page claims).
- **Downstream effects:** Late or wrong damping commands, pitch/bounce after bumps, preview-on/off tuning discontinuities, extra validation across weather, speed, preceding-vehicle and map-error cases, and coupling to ADAS body-motion functions that reuse the same damping path.
- **Existing solutions:** Preview model-predictive control and feedforward-plus-feedback/skyhook concepts for low-bandwidth active suspension (Göhrle et al. 2014; thesis recommends a modular feedforward-plus-skyhook concept for series implementation in its scope); discretization-based MPC using road-preview data for semi-active suspension (SAE 2024); production Preview ECS combining forward camera, navigation map and other sensors with fallback to non-preview ECS (OEM product-page claim).
- **Why insufficient:** Preview gains shrink or vanish when actuator authority, preview distance or profile accuracy shrink; the SAE 2024 abstract itself frames prior preview algorithms as either computationally heavy for real-time optimality or look-up-table based and weak on mixed profiles that are hard to classify. Extends [G2-009](G2_vehicle_domains.md#g2-009), which stated the preview-coupling problem without Evidence/sources.
- **Potential improvement areas:** An explicit preview-envelope/quality metric that gates feedforward authority and blends to reactive control; latency-compensated profile shifting with uncertainty carried into MPC constraints; validation cases defined by envelope boundaries (speed × range × latency × wavelength) rather than by road feature alone.
- **Automation feasibility:** Medium for profile estimation, obstacle extraction and envelope monitoring; medium for MPC tuning search; low for final comfort/handling sign-off.
- **AI applicability:** Medium for road-profile/perception estimation as a tool; low as authority for chassis-control release.
- **Human approval requirements:** Required for suspension tuning release and for any preview degradation strategy affecting stability-related body control.
- **Evidence/sources:**
  - Göhrle, Schindler, Wagner & Sawodny 2014, *IEEE Transactions on Control Systems Technology* 22(3):1135–1142, *Design and Vehicle Implementation of Preview Active Suspension Controllers* (peer-reviewed; primary research). Model-predictive preview approaches for low-bandwidth actuators in series with springs/passive dampers, with vehicle implementation using recorded road-height data. https://doi.org/10.1109/TCST.2013.2272342 (accessed 2026-12-14)
  - Göhrle, Sawodny, Schindler et al. 2014, *IEEE/ASME Transactions on Mechatronics*, *Road Profile Estimation and Preview Control for Low-Bandwidth Active Suspension Systems* (peer-reviewed; primary research). Preview road-height generation from vehicle sensors, coordinate transforms, redundant-measurement accumulation, filtering, feedforward disturbance compensation plus non-preview feedback, and preview MPC; simulation and vehicle measurements. https://doi.org/10.1109/TMECH.2014.2375336 (accessed 2026-12-14)
  - Thamarai Kannan & Ferris 2024, SAE Technical Paper 2024-01-5087, *Discretization-Based Semi-Active Suspension Control Using Road Preview Data* (SAE paper; simulation study). Abstract reports the proposed MPC strategy achieves on average 69% of the maximum ride comfort possible in its benchmark scope (semi-active dampers able to alter damping every 0.01 s; numerical-methods benchmark), with a fraction of the computational effort. Quoted only with that simulation/benchmark scope. https://doi.org/10.4271/2024-01-5087 (accessed 2026-12-14)
  - OEM Preview ECS product/newsroom page (labelled vendor/OEM claim, not independent evidence; verified page is OEM-published). Page states for that model application: forward-camera road detection at 10–130 km/h, navigation-data support when optical sensing is diminished (night/rain/too close to a preceding vehicle), minimised reliance on inaccurate GPS with temporary revert to non-preview ECS, ECU processing at 100 calculations per second and damping adjustments at 0.001-second intervals. Figures quoted only as published for that model/page. https://newsroom.genesis.com/unlocking-advanced-suspension-with-genesis-preview-ecs/ (accessed 2026-12-14)
- **Confidence:** Medium. Envelope mechanism is well supported by peer-reviewed work and thesis analysis; production fleet envelope/degradation rates remain unquantified and OEM figures are model-scoped vendor claims.
- **Unanswered questions:** What preview-quality metric do production systems use to gate feedforward authority? How often is preview unavailable in fleet operation, by weather/speed/occlusion? TODO(author): verify whether a Tier-2 (non-OEM) Preview-ECS supplier page exists; the verified 2024 page above is OEM-published and is therefore labelled OEM/vendor claim here.

<a id="g2-036" name="g2-036"></a>
### G2-036 — Commercial vehicles split: (A) road commercial-vehicle/body-builder interfaces and (B) off-highway/agriculture ISOBUS interoperability (extends G2-029)

- **Domain:** Commercial vehicles — (A) road CV/body-builder; (B) off-highway and agriculture
- **Lifecycle stage:** Integration, configuration, conformance testing, field interoperability
- **Problem description:** Half A (road CV/body-builder): body applications (tail-lifts, cranes, refrigerators, refuse and fire equipment, power take-off) must integrate with the truck in-vehicle network through a body-builder gateway/interface, but standardisation attempts have not removed proprietary interfaces: CiA reported in 2024 that the standardised DIN 4630 in-vehicle gateway unit had not been implemented yet, that truck OEMs provide proprietary interfaces often implementing a J1939 application layer with proprietary parameter groups and a subset of standardised trailer-link parameters, and that the earlier CiA 413 truck-gateway profile was implemented by only one OEM and was not a commercial success. Electrified bodies add a second gap: high-voltage electric power take-off (ePTO) guidance exists, but connector definition was explicitly left open. Half B (off-highway/agriculture): ISO 11783 ISOBUS products from different manufacturers must interoperate on shared functionalities (universal terminal, auxiliary control, task control, tractor ECU and successors), but a standard spanning many parts and functionalities can be implemented differently despite conformance claims, and a combination can use only the least common denominator of supported functionalities.
- **Actual engineering scenario:** Half A: a body builder connects a crane/tail-lift control unit to successive truck chassis variants and must remap proprietary parameter groups and PTO request/status behaviour per OEM gateway, now also deciding how a high-voltage ePTO connection, communication mode and operating mode should be specified when the connector itself is not yet defined by the recommended practice. Half B: a farmer/contractor pairs a tractor terminal with an implement whose universal-terminal or auxiliary-control functionality subset differs; the nominally “ISOBUS” combination lacks the expected joystick/task-control behaviour because only common functionalities are available.
- **Who experiences:** Half A: CV OEM E/E architects, body builders, Tier-1 gateway/body-application suppliers, fleet operators. Half B: tractor/implement OEM software teams, terminal and ECU suppliers, AEF-accredited test laboratories, dealers, farmers/contractors.
- **Root cause:** Half A: installed-base and commercial incentives favour OEM-specific gateway interfaces over a shared profile, and safety/security requirements for the gateway/PTO path were still desired additions in the 2024 CiA account. Half B: ISO 11783 complexity and optional/partly-implemented functionalities create interpretation variance; component-level standard compliance does not guarantee a working cross-brand system.
- **Contributing factors:** Half A: low-volume body variants, many body-application types, mixed J1939/CANopen preferences, trailer-link subsets, legacy mechanical PTO expectations. Half B: rapid functionality evolution (for example new universal-terminal generations), legacy tested products in databases, sales wording that blurs which functionalities a product actually supports.
- **Technical limitations:** Half A: proprietary J1939 parameter-group mapping and subset implementations; ePTO scope in SAE J3253_202508 covers >60 VDC up to 1500 VDC concept/functional guidance but leaves connector features/design open, excludes high-cycle/daily-separation uses, and puts bidirectional power flow out of scope. Half B: only functionalities supported by all connected components can be used jointly; conformance must be checked per functionality, not per “ISOBUS” label.
- **Human skill limitations:** Half A: body-builder integration knowledge is per-OEM and per-body-type. Half B: dealers and users need database/functionality literacy to predict combinations; manufacturers need conformance-test preparation expertise.
- **Tool limitations:** Half A: spreadsheet-style configuration of the one implemented CiA 413 gateway (per CiA 2024) does not generalise; no cited source shows a universal body-builder conformance tool in widespread use. Half B: AEF conformance testing and database reduce ambiguity, but test coverage evolves with functionality generations and legacy products complicate interpretation.
- **Process limitations:** Half A: DIN 4630 international standardisation was being pursued through ISO submission in the CiA 2024 account. Half B: certification listing is required for the AEF ISOBUS database, so unlisted products cannot be assumed compatible.
- **Frequency/severity:** Structural in both halves. Severity: Half A medium–high (integration cost, PTO/body safety interlocks, high-voltage ePTO); Half B medium–high (downtime and loss of confidence when promised cross-brand combinations fail). Field failure/combination rates are unquantified in the cited sources.
- **Time/cost impact:** Unquantified in the cited sources. No monetary figure is quoted; the CiA 2024 account is used only for the qualitative commercial-success/failure statements attributed there.
- **Downstream effects:** Half A: per-OEM remapping, delayed body builds, PTO interlock revalidation, fragmented telematics/fleet interfaces. Half B: non-working tractor–implement combinations, support burden on dealers, reduced trust in open-system promises.
- **Existing solutions:** Half A: DIN 4630 body-builder network/gateway specifications with J1939 and CANopen mappings in annexes (CiA 2024), DIN 14704 J1939-based fire-fighting gateway specification, ISO 11992 trailer-link subsets, SAE J3253_202508 ePTO recommended practice for concept, space claim, service features, limited functional requirements, body-builder communication modes and suggested operating modes. Half B: ISO 11783 series; AEF ISOBUS Conformance Test against ISO 11783 plus AEF functionality guidelines; AEF certified label and ISOBUS database showing supported functionalities; accredited test laboratories.
- **Why insufficient:** Half A: one-OEM implementation of CiA 413 and non-implementation of the DIN 4630 gateway unit (as reported in 2024) leave proprietary interfaces dominant; ePTO connector and bidirectional/high-cycle cases remain future definition. Half B: conformance/certification improves transparency but cannot create a functionality that a component does not support. Cross-link: [G2-029](G2_vehicle_domains.md#g2-029). Note: this record intentionally keeps the road-CV and off-highway/agriculture halves labelled rather than merging their standards regimes.
- **Potential improvement areas:** Half A: adopted common body-application/gateway profiles with PTO functional-safety and security requirements, completed ePTO connector definition. Half B: functionality-level compatibility prediction before purchase/commissioning and faster conformance coverage for new functionality generations.
- **Automation feasibility:** Medium for parameter-mapping generation, database compatibility checks and conformance-test automation; low for resolving per-OEM proprietary semantics without OEM specification.
- **AI applicability:** Low–Medium for documentation mapping and compatibility-question answering over controlled databases; low as integration authority.
- **Human approval requirements:** Required for body-application safety interlocks (including PTO/ePTO), gateway configuration release and ISOBUS conformance/certification decisions.
- **Evidence/sources:**
  - CAN in Automation (CiA), *CAN Newsletter* 1/2024, “The long journey to standardized body application units on commercial vehicles” (association publication; primary for the standardisation history stated). Reports DIN 4630 gateway unit not implemented yet, proprietary OEM interfaces often using J1939 with proprietary parameter groups and ISO 11992 subsets, CiA 413 implemented by only one OEM, DIN 4630 J1939/CANopen annex mappings and DIN 14704 fire-fighting gateway. https://can-cia.org/fileadmin/cia/documents/publications/cnlm/march_2024/cnlm_24-1_p15_the_long_journey_to_standardized_body_application_units_on_commercial_vehicles_holger_zeltwanger_cia.pdf (accessed 2026-12-14)
  - CiA, J1939 profile family knowledge page (association page). Lists body-builder network as ISO 25200 (formerly DIN 4630) among J1939-based profiles and ISOBUS (ISO 11783) under agriculture/forestry. https://www.can-cia.org/can-knowledge/j1939-profile-family (accessed 2026-12-14)
  - SAE J3253_202508, *Electric Power Take-Off Interface for Commercial Vehicles* (SAE Recommended Practice; primary standard abstract). Scope: conductive HVDC power transfer between OEM CV chassis and electrically powered body accessories, >60 VDC up to 1500 VDC typical ranges; connector features/design left open for future definition; high-cycle connections and bidirectional requirements out of scope. https://doi.org/10.4271/J3253_202508 (accessed 2026-12-14)
  - Agricultural Industry Electronics Foundation (AEF), Conformance Test page and AEF keynote/history paper (association primary sources). Conformance test checks ISO 11783 plus AEF guidelines per functionality, certification is required for database listing; keynote explains differing interpretations, functionality subsets and least-common-denominator combinations after early cross-brand incompatibility problems. https://www.aef-online.org/products/conformance-test.html and https://www.aef-online.org/fileadmin/user_upload/Content/pdfs/AEF_Keynote_EN.pdf (accessed 2026-12-14)
- **Confidence:** Medium–High for interface fragmentation and standard scopes (CiA/AEF/SAE primary association/standards sources); Medium for current adoption status, which is time-sensitive.
- **Unanswered questions:** What is the current implementation status of the DIN 4630/ISO 25200 gateway beyond the CiA 2024 account? Which ePTO connector/communication definitions followed J3253_202508? TODO(author): verify the current ISO 25200 catalogue status and edition mapping against DIN 4630 before treating the CiA profile listing as the present standard state; quantify cross-brand ISOBUS combination failure rates from field data if available.

<a id="g2-037" name="g2-037"></a>
### G2-037 — Two/three-wheeler electronics: ABS cost threshold at low displacement/power and EV battery/charger safety at minimal cost

- **Domain:** Two/three-wheeler (L-category-road vehicles) and adjacent consumer micromobility battery safety (scope caveat below)
- **Lifecycle stage:** Cost engineering, braking-system design, BMS/charger design, homologation/market regulation
- **Problem description:** At entry-level two-wheeler cost points, mandating full ABS instead of a combined braking system (CBS) crosses a cost/volume threshold: ABS needs wheel-speed sensing, modulation and control that CBS (linking front/rear brake actuation) does not. Regulation is the trigger, not the technology alone: UNECE Regulation No. 78 specifies how motorcycle ABS is tested if fitted, but does not itself require ABS fitment, so national rules decide the threshold (for example India’s final 2016 rule allowed ABS or CBS for small ≤125 cc / ≤11 kW L2 models with ABS for other L2 models, while a June 2025 Indian draft proposed ABS for all L2 models from 1 January 2026). For electric two-wheelers the parallel threshold is a credible BMS plus matched charger at minimal cost, including replacement batteries and conversion kits that may be bought separately from the vehicle.
- **Actual engineering scenario:** An entry-level programme must decide whether tooling, homologation and supplier capacity can move every ≤125 cc variant from CBS to ABS on a regulator’s proposed date, while an electric variant must ensure its low-cost battery, charger and BMS still prevent over-charge/over-temperature single-point failures when users substitute batteries or chargers. Public debate on the Indian draft centred exactly on scaling ABS supply/homologation within the proposed lead time and on price pass-through in the entry segment (industry-reported, see Evidence/sources).
- **Who experiences:** Two-wheeler OEM engineering and sourcing teams (generic), brake-system Tier-1 suppliers, BMS/charger suppliers, homologation agencies, riders and owners using replacement parts/conversion kits.
- **Root cause:** Safety-function cost does not scale down with vehicle price: sensors, hydraulic modulation, validated software and (for EV) cell monitoring, protection and charger matching have floor costs, while entry-segment margins and volumes make percentage price increases commercially decisive.
- **Contributing factors:** Split regulatory thresholds by displacement/power; supplier production capacity and homologation throughput; rider braking behaviour on entry models (industry-reported argument, not adopted as finding here); battery/charger separability, conversion kits and foreseeable misuse/modification.
- **Technical limitations:** Low-cost ABS still needs reliable wheel-speed information and fail-safe braking if ABS electrics fail (UNECE R78 ABS tests include electrical-failure stops where ABS is fitted); low-cost BMS designs may rely on passive cell safety devices that act only after significant overcharge, increasing thermal-runaway likelihood/severity — a finding pattern reported in OPSS-commissioned PLEV research for tested e-bike/e-scooter batteries, transferred here only as hazard evidence with the scope caveat in Why insufficient.
- **Human skill limitations:** Low-cost brake and BMS validation still needs functional-safety and battery-safety competence that is scarce in entry-segment supply chains; end users may install conversion kits without professional knowledge (OPSS scope discussion).
- **Tool limitations:** Brake test facilities and battery abuse/thermal test capacity are capital-gated; no cited source publishes a low-cost ABS/BMS validation cost curve, so that impact remains unquantified here.
- **Process limitations:** Draft rules and proposed rules move on political timetable (see India draft and CPSC NPRM labels below); programmes must avoid treating proposals as final law while still planning tooling lead times.
- **Frequency/severity:** Structural in price-sensitive two-wheeler markets; severity high for loss-of-control braking scenarios and for indoor-charging battery fires. Incident counts are quoted only with published scope in Evidence/sources.
- **Time/cost impact:** The Indian gazette texts themselves publish no cost figure. An industry research estimate reported in June–July 2025 put the draft all-L2 ABS price increase for the affected <125 cc segment at about 3–5% (estimate scope: that segment/models under 125 cc; labelled estimate, not a gazette finding, and not independently verified here). Other impacts are stated as unquantified.
- **Downstream effects:** Delayed or repriced entry models, CBS-versus-ABS variant proliferation during transition, supplier capacity strain, and — for EV variants — fire risk concentrated in charging/storage, replacement-battery and conversion-kit cases rather than in normal riding discharge.
- **Existing solutions:** UNECE R78 braking/ABS test methodology for L1–L5 if ABS is fitted, including failure tell-tale and restricted ABS-disable conditions; India final G.S.R. 310(E) (2016) ABS-or-CBS path for small L2 models and ABS for other L2 models (dates in that notification); GB statutory guidelines for lithium-ion e-bike batteries under general product-safety law (consumer-product scope); proposed (not final) CPSC micromobility rule modifications to voluntary electrical-system/battery standards.
- **Why insufficient:** R78 does not mandate fitment; a draft proposal is not a final mandate; and the battery-safety evidence must not be silently transferred across regimes — OPSS-commissioned PLEV research states that L1e-A powered cycles and L1e–L7e type-approved vehicles are outside both OPSS purview and the report scope, except where regulatory implications are considered, and the CPSC proposal covers consumer products within its jurisdiction (excluding motor vehicles under the US highway-safety regulator). Those sources are therefore used here for BMS/charger hazard mechanisms and safeguard ideas, explicitly NOT as L-category type-approval requirements — this scope caveat is a load-bearing limitation of this record.
- **Potential improvement areas:** Low-cost integrated ABS units validated as one brake system (not sensor-plus-modulator add-ons); redundant active protection in the charging path and single-point-failure BMS tests (an OPSS research suggestion for PLEV standards, transferred with caveat); tamper-resistant enclosures, post-discharge charge inhibition and reverse-polarity protection (measures proposed in the CPSC NPRM, labelled proposed).
- **Automation feasibility:** Medium for brake/BMS calibration and test automation; low for compressing homologation or thermal-abuse evidence.
- **AI applicability:** Low for safety release; medium for test-data triage and anomaly detection as support tools.
- **Human approval requirements:** Mandatory for braking-system approval, battery/charger safety release and any reliance on draft/proposed rules in product planning.
- **Evidence/sources:**
  - UNECE, UN Regulation No. 78 Rev.3 (official regulation) and UNECE motorcycle-ABS publication for ASEAN countries, May 2025 (official UNECE guidance). Regulation covers L1–L5 braking and ABS tests if fitted; UNECE publication explicitly states neither R78 nor UN GTR No. 3 requires ABS — national law must require fitment. https://unece.org/sites/default/files/2022-11/R078r3e.pdf and https://unece.org/sites/default/files/2025-05/Final%20Motorcycle%20Anti-lock%20Braking%20System%20%28ABS%29%20for%20ASEAN%20Countries.pdf (accessed 2026-12-14)
  - India, Central Motor Vehicles (Third Amendment) Rules, G.S.R. 310(E), 16 March 2016, Gazette of India (primary final notification as reproduced from the Gazette text). Small L2 (≤125 cc, ≤11 kW criteria in the rule text) new/existing models: ABS or CBS to IS 14664:2010 on the notification’s dates; other L2: ABS. Ministry page/gazette reproduction: https://morth.nic.in/hi/node/1675 and https://indiacode.ecourtsindia.com/rules/b7058f23/ (accessed 2026-12-14)
  - India, draft Central Motor Vehicles (Amendment) Rules 2025, G.S.R. 415(E) dated 23 June 2025, Gazette of India 26 June 2025 — **DRAFT proposal, not treated as final law here**. Proposed proviso: all L2 models manufactured on/after 1 January 2026 fitted with ABS to IS 14664:2010. Draft text reproduction: https://gazettetracker.com/g/CG-DL-E-27062025-264190 (accessed 2026-12-14). The 3–5% <125 cc price-increase estimate is an industry research estimate reported June 2025, labelled as estimate with that segment scope: https://www.icra.in/Rating/DownloadResearchSpecialCommentReport?id=6417 (accessed 2026-12-14)
  - UK Office for Product Safety and Standards (OPSS), PLEV battery safety research final report, January 2025 (official commissioned research; consumer PLEV scope). Reports London incident growth from two events in 2017 to at least 178 incidents in London in 2023 as published there, BMS single-point-failure reliance on passive devices in many tested batteries, and explicitly scopes out type-approved L1e/L1e-A–L7e vehicles except for regulatory implications. https://www.gov.uk/government/publications/personal-light-electric-vehicle-plev-battery-safety-research and https://assets.publishing.service.gov.uk/media/67a1e68dad556423b636c9c0/plev-battery-safety-report-amended.pdf (accessed 2026-12-14)
  - US Consumer Product Safety Commission (CPSC), Federal Register NPRM, 24 June 2026, lithium-ion batteries in micromobility products — **notice of proposed rulemaking, not a final standard**. Preamble scope: eBikes/eScooters and other personal e-mobility products within CPSC jurisdiction (motor-vehicle exclusion stated), BMS/chargers/replacement packs/conversion kits; preamble cites 227 incidents 2019–2023 potentially preventable by the proposed rule within that proposed scope. https://www.federalregister.gov/documents/2026/06/24/2026-12749/safety-standard-for-lithium-ion-batteries-used-in-micromobility-products-and-electrical-systems-of (accessed 2026-12-14)
- **Confidence:** Medium–High for regulation texts and scope caveats (primary/official); Medium for cost threshold (gazette unquantified; percentage is a labelled industry estimate).
- **Unanswered questions:** What is the verified per-model ABS-versus-CBS cost delta at entry volumes from supplier data? Did the 2025 Indian draft and the 2026 CPSC NPRM change status after the sources above? TODO(author): re-check final-gazette/final-rule status of G.S.R. 415(E) draft and CPSC NPRM, and the current edition of IS 14664, before republication; do not upgrade either proposal to final law without a primary final text.

<a id="g2-038" name="g2-038"></a>
### G2-038 — Aerospace-inspired reuse gap: DO-178C design-assurance evidence is not ISO 26262 ASIL evidence (extends G2-028)

- **Domain:** Cross-industry platform reuse (avionics IMA/OS evidence into automotive zonal/HPC platforms)
- **Lifecycle stage:** Architecture, safety certification, supplier qualification, reuse/change management
- **Problem description:** Aerospace software assurance (RTCA DO-178C) assigns a Design Assurance Level (DAL) from the severity of the failure condition — DAL A catastrophic through DAL E no effect in FAA guidance — and requires the Annex A life-cycle objectives/data for that level. Automotive functional safety (ISO 26262) assigns an Automotive Safety Integrity Level (ASIL) from automotive hazard analysis (severity, exposure, controllability) and requires ASIL-appropriate methods, independence and safety-case evidence in a vehicle/system context. DAL evidence therefore does not, by itself, constitute ASIL evidence: objectives, assumptions, installation context, tool/method claims and assessor acceptance differ. The same transfer limit applies to IMA-style partitioning arguments (for example ARINC 653 APEX guests and robust space/time partitioning): separation must be re-proven for the automotive SoC, guest set, multicore interference channels and freedom-from-interference claim actually being certified.
- **Actual engineering scenario:** A programme reuses an avionics-oriented RTOS/hypervisor evidence package for a consolidated automotive platform. The vendor package may contain a DO-178C DAL A data set; the automotive safety case still needs ISO 26262 work products for the vehicle item, ASIL decomposition, dependent-failure analysis and confirmation measures, plus re-validation on the automotive target/configuration. The reuse saves artefacts, not the automotive safety argument.
- **Who experiences:** Platform architects, functional-safety managers/engineers, OS/hypervisor suppliers (Tier-2 software), OEM safety assessors, certification/assessment bodies.
- **Root cause:** Different assurance regimes evolved for different system contexts (airborne type certification with FAA/EASA acceptable means of compliance versus road-vehicle item safety cases), different failure-condition taxonomies, and different assumptions about operators, environment, maintenance and change.
- **Contributing factors:** Vendor pre-certification is scoped to a product version, architecture, configuration and claim set; multi-standard packages are sold as separate evidence sets (see Evidence/sources); multicore interference and guest-OS composition can invalidate a partitioning claim carried over from another installation; long automotive lifecycles and OTA change stress configuration assumptions.
- **Technical limitations:** Partitioning must demonstrate spatial/temporal isolation, health monitoring, resource guarantees and fault containment on the actual multicore SoC; WCET/interference analysis, cache/bus contention and configuration data become part of the transferred claim. A DAL objective satisfied in an avionics life cycle does not automatically satisfy an equivalently-numbered ASIL method or independence requirement.
- **Human skill limitations:** Engineers fluent in DO-178C objective evidence are not automatically fluent in ISO 26262 safety-case argumentation, and vice versa; assessor acceptance is precedent-sensitive.
- **Tool limitations:** Tool-qualification regimes also differ (aerospace tool qualification supplements versus ISO 26262 tool-confidence/qualification), so tool evidence needs mapping, not copying.
- **Process limitations:** Certification liaison with an aviation authority does not substitute for automotive safety assessment; change after reuse (guest update, SoC step, config change) can reopen both regimes’ arguments.
- **Frequency/severity:** Structural wherever avionics platforms, OS kernels or partitioning concepts are proposed for automotive consolidation; severity high if equivalence is assumed (false assurance) and medium if the cost is only rework. Quantified reuse-saving or rejection rates are unquantified in the cited sources.
- **Time/cost impact:** Unquantified in primary sources cited. Vendor pages claiming reduced retest/recertification effort are treated as vendor claims in Evidence/sources, not as measured programme savings.
- **Downstream effects:** Safety-case findings, delayed platform qualification, duplicated verification, late discovery that guest applications still need full item-level evidence, and configuration drift between the certified avionics baseline and the automotive installation.
- **Existing solutions:** Multi-standard certification kits/packages from OS vendors (separate DO-178C, IEC 61508 and ISO 26262 evidence packages as marketed); separation-kernel/Type-1 hypervisor partitioning with ARINC 653 APEX guest support in avionics products; DO-178C supplements for model-based development, object-oriented technology, formal methods and tool qualification (recognised in FAA AC 20-115D).
- **Why insufficient:** Separate vendor packages are themselves evidence that the regimes demand different artefacts. IMA partitioning transfers as an architecture pattern, not as a portable certificate: the automotive claim must re-establish freedom from interference for its own item, ASIL allocation and SoC. Extends [G2-028](G2_vehicle_domains.md#g2-028).
- **Potential improvement areas:** Objective-to-objective mapping matrices (DO-178C Annex A ↔ ISO 26262 work products) with explicit non-equivalence gaps; dual-lifecycle traceability from the start; reuse cases scoped by exact version/architecture/configuration with assessor agreement recorded before programme commitment.
- **Automation feasibility:** Medium for evidence inventory, mapping drafts and trace generation; low for equivalence judgement.
- **AI applicability:** Low–Medium for document mapping assistance; low as certification authority.
- **Human approval requirements:** Mandatory — functional-safety assessor/authority acceptance for any transferred evidence claim.
- **Evidence/sources:**
  - RTCA, DO-178 page (standards-body primary page): DO-178C published 2011, core document for design/product assurance of airborne software, referenced by FAA Advisory Circular AC 20-115D. https://www.rtca.org/do-178/ (accessed 2026-12-14)
  - FAA Advisory Circular AC 20-115D (official acceptable-means-of-compliance guidance, not mandatory regulation): recognises DO-178C/ED-12C and supplements, requires satisfying objectives for the assigned software level and submitting life-cycle data; DAL-by-failure-condition mapping is stated in FAA software workshop material under AC 20-115D context (Level A catastrophic, B hazardous/severe-major, C major, D minor, E no effect). https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_20-115D.pdf (accessed 2026-12-14)
  - Tier-2 OS vendor product page for a separation-kernel RTOS/hypervisor (labelled Tier-2 vendor claim). Page lists PikeOS 5.1.3 as pre-certified to DO-178C DAL A and ISO 26262-6 ASIL D (among other standards) by an independent certification body, and describes ARINC 653 APEX guest support — i.e. parallel claims per regime, not a single transferable certificate. Product name and URL kept: https://www.sysgo.com/pikeos (accessed 2026-12-14)
  - Tier-2 OS vendor product page for a safety-certifiable RTOS platform (labelled Tier-2 vendor claim). Page describes separate certification-evidence packages for DO-178C/ED-12C Level A, IEC 61508 SIL 3 and ISO 26262 ASIL D — supporting the non-equivalence point as marketed. Product name and URL kept: https://www.windriver.com/resource/vxworks-cert-edition-product-overview (accessed 2026-12-14)
- **Confidence:** Medium–High for regime non-equivalence (RTCA/FAA primary structure plus vendor packaging behaviour); Medium for reuse economics (vendor claims only, unquantified independently).
- **Unanswered questions:** Which DO-178C objectives do automotive assessors in practice accept toward which ISO 26262 work products, under what conditions? What measured cost/effort delta does dual-evidence reuse produce versus greenfield? TODO(author): verify current certificate scope (version, architecture, configuration, claim set) for any named OS product before stating pre-certification as fact beyond “vendor page lists…”, and check the partitioning-transfer claim against the multicore/IMA guidance used for the target installation.

<a id="g2-039" name="g2-039"></a>
### G2-039 — Vehicle access and comfort digital key: PKES relay theft, UWB secure ranging, BLE session security, secure element and phone-as-key lifecycle (extends G2-026, G5-006)

- **Domain:** Vehicle access / comfort and security (PKES and phone-as-key)
- **Lifecycle stage:** Design, provisioning/sharing/revocation, validation, field security monitoring
- **Problem description:** Legacy passive keyless entry/start systems authenticate that a valid key is communicating, but historically did not prove the key is physically proximal; a relay attack forwards LF/UHF (and, in newer research, BLE link-layer) messages between car and fob so the vehicle believes the legitimate key is at the car. Modern defences stack differently: ultra-wideband (UWB) secure ranging measures time-of-flight so distance cannot be made to appear shorter than physics allows (an attacker can only delay), a BLE session authenticates the device/key and derives ranging material, and a secure element protects stored keys and security-critical processing against hardware/software attack. Phone-as-key then moves the problem from fob possession to lifecycle governance: pairing, sharing to friend/family/fleet/rental users, time limits, revocation and backend/server interfaces.
- **Actual engineering scenario:** Attackers relay a fob signal from inside a house to a car on the driveway and drive away without breaking glass. A redesigned system must instead: complete BLE mutual authentication, derive session/ranging keys in the secure element, pass UWB secure ranging from multiple vehicle anchors, and only then authorise passive entry/start — while a shared phone key for a second user can be time-limited and revoked by the owner without re-pairing the vehicle, and NFC fallback still works at low phone battery without silently disabling distance proof.
- **Who experiences:** Body/access and comfort engineers, vehicle-security engineers, mobile-device platform teams, backend key-management/service teams, fleet/rental operators, owners sharing keys, insurers/assessors.
- **Root cause:** Legacy proximity assumption (“communicating = near”) is physically false under amplification/relaying; convenience goals (passive entry with phone in pocket/bag, sharing, low-battery access) continually pressure fallback paths that can weaken distance verification.
- **Contributing factors:** Large legacy PKES fleet; heterogeneity of phones, anchors and UWB implementations; BLE timing tolerances exploitable for relay latency hiding (reported in the 2025 SoK’s account of 2022 research); new web/API attack surface around digital-key services; key-sharing usability demands.
- **Technical limitations:** UWB multipath, body/bag attenuation and anchor placement affect ranging reliability; secure ranging must resist pulse/delay manipulation and still meet passive-entry latency expectations; BLE-only proximity (signal strength) is not distance proof; secure-element capacity and OS/app fragmentation complicate provisioning.
- **Human skill limitations:** Vehicle access, RF/ranging, mobile-platform and PKI/backend skills must be combined in one lifecycle team; owners/dealers must understand sharing/revocation controls.
- **Tool limitations:** Relay/ranging test rigs, shielded environments and interop plugfests exist in research/consortium settings, but the 2025 SoK concludes most academic defence proposals are not implemented in real systems, in part due to dedicated hardware/maintenance cost — tooling and deployment evidence remain uneven.
- **Process limitations:** Motion-sleep fobs and driver advice (store keys away from doors, disable fob) mitigate relay risk without fixing the protocol; phone-key sharing needs owner visibility/control requirements (identify recipient, permitted operations, time limits, revocation) that insurer-research guidance emphasises.
- **Frequency/severity:** Structural for PKES-equipped vehicles; severity high (theft of vehicle). The cited SoK describes vehicle robberies targeting remote-entry systems as booming again in qualitative terms; no theft-rate statistic is quoted here because the sources used do not publish a single scoped rate for this record.
- **Time/cost impact:** Unquantified in the cited sources for this record. UWB anchors, secure elements and backend lifecycle services add bill-of-material and validation cost qualitatively; no figure is invented or quoted without scope.
- **Downstream effects:** Vehicle theft, insurance/group-rating consequences, recall/retrofit pressure on legacy fobs, account/API compromise paths replacing fob possession, and loss of trust in passive-entry convenience if fallback modes are abused.
- **Existing solutions:** CCC Digital Key Release 3/3.1 ecosystem: BLE authentication, UWB secure ranging for location-aware passive access, secure-element storage and processing, NFC backward compatibility and battery-low operation, owner/friend device roles and server-mediated sharing; CCC whitepaper states ranging keys have a limited 12-hour lifetime when in use (published CCC scope); motion-sensor/sleeping fobs and UWB/BLE migration noted in insurer-research material; distance-bounding research (TOA/DTOA, UWB pulse-reordering and context/ML approaches) in the SoK literature.
- **Why insufficient:** Distance bounding is necessary but not sufficient: BLE relay within normal timing variation, remaining physical-layer attacks on UWB (noted as under discussion in the 2025 SoK), fallback weakening, and phone/web lifecycle attacks keep the surface open. Most published defences lack real-system implementation/cost studies per the SoK. Extends [G2-026](G2_vehicle_domains.md#g2-026) and [G5-006](G5_domain_deep_dive.md#g5-006).
- **Potential improvement areas:** Mandatory secure-ranging verification for passive entry/start with no silent proximity fallback; ranging-key lifetime and anchor-multilateration requirements in validation; owner-visible sharing audit, operation scoping, expiry and revocation as testable lifecycle requirements; fleet retrofit/mitigation paths for legacy PKES.
- **Automation feasibility:** Medium for ranging/relay penetration testing, provisioning checks and revocation audits; low for threat judgement on novel physical-layer attacks.
- **AI applicability:** Low–Medium for anomaly/context detection as a secondary signal (SoK discusses ML/context approaches); low as sole proximity authority.
- **Human approval requirements:** Mandatory for security concept, key-sharing policy, backend service changes and any fallback-mode weakening.
- **Evidence/sources:**
  - Tier-2 insurer-research organisation, Security Technology page (labelled Tier-2/insurer research; ©2025 page). States extensive research into digital-key (phone unlock/operate/share) technology with requirements for safe deployment, PKES vulnerability focus, countermeasures on most new models with older models still exposed, and new-vehicle security assessment feeding insurance group rating. https://www.thatcham.org/pf/security-technology/ (accessed 2026-12-14)
  - Car Connectivity Consortium (CCC), Digital Key whitepaper and Release 3.0 announcement (standards-consortium primary sources). Release 3 adds hands-free location-aware access via UWB + BLE (NFC retained); devices create/store keys in a secure element; UWB time-of-flight secure ranging counters relay amplification; ranging keys derived from the authentication handshake with limited lifetime (12 hours in whitepaper scope). https://carconnectivity.org/wp-content/uploads/2022/12/CCC_Digital_Key_Whitepaper_Approved_v2-1.pdf and https://carconnectivity.org/car-connectivity-consortium-publishes-digital-key-release-3-0-businesswire/ (accessed 2026-12-14)
  - Bianchi, Brighente, Conti & Pavan 2025, *SoK: Stealing Cars Since Remote Keyless Entry Introduction and How to Defend From It*, 3rd USENIX Symposium on Vehicle Security and Privacy (peer-reviewed systematisation). Systematises >35 attacks since 2005 and 13 RKE defences as published there; relay/PKES root cause is key verification without proximity verification; BLE relay and UWB-attack discussion updated to 2025; concludes most literature defences are not implemented in real systems. https://www.usenix.org/system/files/vehiclesec25-bianchi.pdf and https://www.usenix.org/conference/vehiclesec25/presentation/bianchi (accessed 2026-12-14)
- **Confidence:** Medium–High for relay mechanism and CCC defence stack (consortium primary + peer-reviewed SoK); Medium for deployment prevalence and cost (unquantified in cited sources).
- **Unanswered questions:** What proportion of the current fleet enforces UWB distance proof for every passive entry/start, with no fallback weakening? What are measured UWB ranging failure rates in real phone/anchor combinations? TODO(author): confirm the current CCC Digital Key release/certification version beyond Release 3/3.1 public material before stating present-tense certification coverage.

---

## 3. Cross-Cutting Observations

1. **ADAS/AV validation is the dominant cost driver** in modern vehicle programs; scenario coverage is unbounded and simulation fidelity is limited.
2. **EV/BMS software is safety-critical and long-lived**: estimation accuracy affects range and safety; field ageing data is slow to accumulate.
3. **Mixed criticality on shared compute** (cockpit, HPC, zonal) creates new failure modes and certification challenges across all domains.
4. **Cross-domain integration is where defects surface**: motion, energy, and ADAS share actuators; integration testing is combinatorially expensive.
5. **Variant explosion** affects every domain (powertrain calibrations, regional features, trim levels); configuration management is weak.
6. **Supplier/OEM boundaries** split domain software ownership; interface specifications are incomplete and drift.
7. **Legacy-to-SDV transition** forces re-architecture of proven domain software; migration cost and risk are high.
8. **Field feedback loops are slow**: BMS ageing, ADAS edge cases, and connectivity issues take months/years to surface.

---

## 4. Evidence and Source Index (selected)

- Wikipedia "Advanced driver-assistance system" — ADAS real-time scheduling, ODD, sensor fusion. https://en.wikipedia.org/wiki/Advanced_driver-assistance_system
- Wikipedia "Battery management system" — BMS functions, protection, balancing, internal communication. https://en.wikipedia.org/wiki/Battery_management_system
- Wikipedia "Body control module" — BCM functions, CAN communication. https://en.wikipedia.org/wiki/Body_control_module
- Wikipedia "Engine control unit" — ECU functions, sensors, history. https://en.wikipedia.org/wiki/Engine_control_unit
- Wikipedia "In-car entertainment" — IVI, safety, security. https://en.wikipedia.org/wiki/In-car_entertainment
- Wikipedia "Telematics" — TCU, connectivity, standards. https://en.wikipedia.org/wiki/Telematics
- Wikipedia "On-board diagnostics" — OBD-II, diagnostics, security. https://en.wikipedia.org/wiki/On-board_diagnostics
- Habibullah et al. 2024, Requirements Eng 29:25–48 — ML-specific RE gaps.
- Pradhan & Chakraborty 2022, J. Energy Storage 51:104427 — BMS strategies.
- W1_requirements_system.md — requirements/architecture/timing/zonal/compliance problems.
- W2_autosar_middleware.md — AUTOSAR Classic/Adaptive, middleware (referenced).
- W3_testing_validation.md — testing/validation (referenced).
- ISO 26262, ISO/SAE 21434, ISO 21448 (SOTIF), ISO/PAS 8800, UNECE R155/R156/R157, ISO 14229 (UDS), ISO 15118, ISO 24089.
- AUTOSAR FO Timing Analysis TR (R24-11).

---

## 5. Unanswered Research Questions (consolidated)

1. What is the actual cost share of ADAS validation in modern vehicle programs?
2. How much powertrain calibration can be moved to virtual (model-based) methods?
3. What is the achievable SoC/SoH estimation accuracy over battery life?
4. What is the field failure rate of brake-by-wire and steer-by-wire systems?
5. How much scenario coverage is achievable for ADAS, and what are the regulatory acceptance criteria?
6. What is the cost and success rate of zonal architecture migration?
7. What is the real-time performance of shared GPU/NPU for mixed-criticality workloads?
8. What fraction of IVI/cockpit defects are safety-relevant vs. quality?
9. What is the OTA failure rate in the field?
10. What is the cost of cybersecurity compliance per vehicle program?
11. How much cross-domain integration testing is needed, and what is its cost?
12. What is the long-term maintenance cost of CV/off-highway software over 20-year lifecycles?

---

## 6. Limitations of This Workstream

- Numerical figures are not invented; where industry estimates are referenced, they are flagged as unverified.
- No direct access to OEM proprietary data; findings rely on published studies, Wikipedia, vendor blogs, and open papers.
- Tool-specific claims reflect vendor positioning; treat as indicative.
- Some sources are vendor marketing; contradictory evidence not fully resolved.
- Tier 2 (Verify) depth; Tier 3 (Auditor) would require full pagination of all sources and additional independent verification.
- Web search tool was unavailable during this research pass; sources gathered via direct fetch of known authoritative pages; breadth may be uneven across domains.
- Coverage of two/three-wheeler and off-highway domains is thinner; deeper research recommended.

---

*End of G2 report.*

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

