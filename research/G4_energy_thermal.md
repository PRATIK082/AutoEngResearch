---
id: G4_energy_thermal
title: "G4 — Energy Management, Charging and Thermal Management Software (EV)"
type: report
summary: "Energy, charging and thermal software is the nervous system of the electrified vehicle. It spans:"
layer: hardware
tags: [domain/energy-thermal, domain/powertrain, safety/iso26262]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-15"
---
# G4 — Energy Management, Charging and Thermal Management Software (EV)

**Workstream:** G4 (EV / Energy / Charging / Thermal)  
**Scope:** Problem discovery, root-cause analysis, evidence, unanswered questions for energy management, charging systems and thermal management software in automotive (ICE hybrid, BEV, PHEV).  
**Date:** 2026-11-05  
**Status:** Verify (Tier 2) — findings cross-checked against standards and published sources; numerical claims only where sourced.

---

## 1. Workstream Summary

Energy, charging and thermal software is the nervous system of the electrified vehicle. It spans:

- **BMS (Battery Management System) software**: SoC/SoH/SoP estimation, cell balancing, protection, contactor control, thermal interface, diagnostics.
- **Charging software**: on-board charger (OBC) control, DC fast-charge curve management, communication protocols (ISO 15118, DIN 70121, GB/T, CHAdeMO), payment/authorization (Plug & Charge), EVSE coordination (OCPP).
- **Thermal management software**: battery/motor/power-electronics/cabin thermal control, heat pumps, coolant loops, preconditioning, derating.
- **Vehicle energy management (VEM)**: power distribution, load shedding, regenerative braking blending, range estimation, auxiliary load management, V2G/V2H.
- **High-voltage (HV) safety software**: isolation monitoring, contactor welding detection, precharge, emergency shutdown, crash response.

Key cross-cutting tensions:

- **Safety vs. range vs. longevity**: fast charging and high power stress cells; thermal derating protects cells but frustrates drivers; conservative limits waste energy.
- **Software complexity vs. compute constraints**: BMS runs on small MCUs with strict real-time and ASIL-D constraints; models are simplified.
- **Protocol fragmentation**: ISO 15118 editions, OCPP versions, regional connectors (CCS/CHAdeMO/GB/T/NACS) create interoperability failures.
- **Calibration burden**: thermal and energy models require extensive vehicle-level calibration; variant explosion multiplies effort.
- **Safety certification**: BMS/charging are ASIL-C/D; software changes require re-validation; OTA is rare for HV components.
- **Cybersecurity**: charging interfaces are attack surfaces (Plug & Charge PKI, OCPP, grid).

This workstream complements W1 (system engineering), W2 (AUTOSAR/middleware), W3 (testing/validation), W4 (toolchain/standards), W5 (skills/AI). Energy/thermal problems are under-represented in those workstreams; G4 closes the gap.

---

## 2. Problem Catalogue

<a id="g4-001" name="g4-001"></a>
### G4-001 — SoC estimation uncertainty and drift

- **Domain:** BMS software
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** State-of-Charge (SoC) estimation accumulates error from coulomb counting (current-sensor offset, integration drift), open-circuit-voltage (OCV) model uncertainty, temperature dependence and aging. Error bands of several percent are common; usable capacity and range prediction suffer.
- **Scenario:** A BMS calibration engineer tunes coulomb counting and open-circuit-voltage tables for a vehicle program while temperature and aging shift the underlying curves. The driver then sees range and usable-capacity estimates move away from the displayed value, and range-confirmation work must absorb the remaining error band.
- **Who experiences:** BMS engineers, calibration engineers, drivers (range anxiety), OEM range-certification teams.
- **Root cause:** No direct measurement of SoC; inference from noisy sensors and simplified electrochemical models; cell-to-cell variation; temperature/aging effects on OCV curves.
- **Contributing factors:** Sensor accuracy limits; model simplification for MCU compute; lack of in-field recalibration; variant-specific OCV tables.
- **Technical limitations:** Electrochemical models too heavy for ASIL-D MCU; Kalman/filter tuning is manual and fragile; temperature compensation incomplete.
- **Human skill limitations:** Requires electrochemistry + embedded + calibration expertise (scarce).
- **Tool limitations:** No standard SoC-estimation benchmark; HIL plant models simplify battery dynamics.
- **Process limitations:** SoC accuracy rarely has a contractual acceptance metric across supplier/OEM.
- **Frequency/severity:** Pervasive; affects every EV; range certification depends on it.
- **Time/cost impact:** Extensive calibration campaigns; rework when range targets missed.
- **Downstream effects:** Range anxiety, warranty (capacity), charging-curve derating, V2G scheduling errors.
- **Existing solutions:** Extended Kalman filters, OCV lookup tables, periodic full-charge recalibration, cloud SoC correction.
- **Why insufficient:** Accuracy plateaus; aging drifts tables; cloud correction needs connectivity and IP handling.
- **Potential improvements:** Add in-field recalibration that tracks sensor offset and temperature- or aging-driven open-circuit-voltage drift without depending on continuous connectivity, and validate the estimator against a standard benchmark so residual error is bounded across chemistries and sensor costs. This addresses the plateau and table drift identified under Why insufficient.
- **Automation feasibility:** Medium (model tuning, data-driven recalibration).
- **AI applicability:** Medium (data-driven SoC models) — certification barrier for ASIL-D.
- **Human approval:** Required for safety-relevant limits.
- **Evidence/sources:** Wikipedia BMS (SoC/OCV/coulomb counting); Pradhan & Chakraborty 2022 (Journal of Energy Storage) on BMS state estimation; Andrea 2010 (BMS for large Li-ion packs).
- **Confidence:** High.
- **Unanswered questions:** Achievable SoC accuracy bound by chemistry and sensor cost? In-field drift rate per climate? Cost of cloud recalibration vs. onboard?

<a id="g4-002" name="g4-002"></a>
### G4-002 — SoH estimation and battery aging model inaccuracy

- **Domain:** BMS software
- **Lifecycle stage:** Design, validation, field monitoring
- **Problem:** State-of-Health (SoH) estimation (remaining capacity, power capability) is slow to converge, sensitive to usage profile, and cannot reliably predict degradation; warranty and resale value depend on it.
- **Scenario:** A battery validation engineer tracks capacity and power fade for vehicles with different usage profiles, temperatures and charge rates. Warranty and resale assessments then rely on a slow-converging health estimate whose prediction of future degradation remains uncertain.
- **Who experiences:** BMS and battery-validation engineers, warranty and resale assessors, and owners relying on the capacity estimate.
- **Root cause:** Aging is path-dependent (temperature, C-rate, DoD, calendar); models are empirical and not transferable across chemistries/vehicles; sparse field labels.
- **Contributing factors:** Long test durations; limited accelerated-aging data; no standard SoH definition/test.
- **Technical limitations:** No consensus SoH metric; incremental capacity analysis requires high-resolution data; MCU storage limits.
- **Human skill limitations:** Interpreting aging is path-dependent across temperature, charge rate and depth of discharge, and incremental-capacity analysis needs high-resolution data, so the work requires combined battery-test and data-analysis expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** There is no standard health definition or test in this record, accelerated-aging data are limited, and high-resolution data needed for incremental-capacity analysis presses against controller storage limits, so benchmarking and validation tooling remain constrained.
- **Process limitations:** Warranty thresholds set conservatively; disputes over capacity loss.
- **Frequency/severity:** Pervasive over vehicle lifetime; warranty cost driver.
- **Time/cost impact:** Conservative warranty reserves; recall risk if degradation faster than model.
- **Downstream effects:** Warranty and resale decisions rest on an unreliable health estimate, producing conservative warranty reserves, capacity-loss disputes and recall risk if degradation runs faster than the model.
- **Existing solutions:** Incremental capacity/differential voltage analysis, electrochemical impedance spectroscopy (EIS), cloud fleet analytics.
- **Why insufficient:** Requires controlled conditions; EIS hardware costly; fleet analytics needs data sharing (IP/privacy).
- **Potential improvements:** Agree a standard health metric and test, build transferable aging models from sparse field labels across chemistries and usage profiles, and make fleet analytics usable without unresolved data-sharing barriers. These steps address the non-transferable empirical models in Root cause and the controlled-conditions, hardware-cost and sharing limits under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium–High (fleet data-driven) but data/confidentiality barriers ([W5-016](W5_skills_ai.md#w5-016)).
- **Human approval:** Required.
- **Evidence/sources:** Pradhan & Chakraborty 2022; Wikipedia BMS (SoH); NREL battery research (general).
- **Confidence:** Medium–High.
- **Unanswered questions:** Standard SoH test protocol? Achievable prediction horizon? Cost of warranty mis-estimation?

<a id="g4-003" name="g4-003"></a>
### G4-003 — Cell balancing limitations

- **Domain:** BMS software/hardware
- **Lifecycle stage:** Design, calibration
- **Problem:** Passive balancing dissipates energy and is slow; active balancing is costly/complex; voltage-based balancing does not equalize SoC for flat OCV chemistries (LFP); balancing time extends charging and wastes energy.
- **Scenario:** A BMS engineer schedules cell balancing for a large lithium iron phosphate pack during a charging window. Passive balancing runs slowly and dissipates energy, while voltage-based control gives a weak indication of state-of-charge equality on the flat voltage curve.
- **Who experiences:** BMS design and calibration engineers, charging-software engineers, and drivers whose charging sessions are extended by balancing.
- **Root cause:** Balancing hardware limits (current, nodes); voltage is poor SoC proxy for LFP; control software must schedule balancing around charging/thermal constraints.
- **Contributing factors:** Modular BMS node limits (max 255 nodes); voltage shift between cells complicates communication; cost pressure.
- **Technical limitations:** Passive balancers limited to ~hundreds of mA; active balancers add cost/complexity/EMI.
- **Human skill limitations:** Scheduling balancing around charging and thermal constraints requires joint understanding of flat-curve cell behavior, balancing-hardware limits and charge scheduling; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Long-duration balancing validation constrains test setups, and modular communication across many cells complicates balancing measurements; no record-specific balancing benchmark is stated - TODO(author): verify balancing test tooling and benchmarks.
- **Process limitations:** Balancing validation requires long-duration tests.
- **Frequency/severity:** Affects all multi-cell packs; worse for LFP and large packs.
- **Time/cost impact:** Longer charge times; energy loss; hardware cost.
- **Downstream effects:** Charging sessions are extended and energy is dissipated by passive balancing, and usable capacity remains limited where voltage-based balancing does not equalize state of charge.
- **Existing solutions:** Active balancing, cell-level monitoring, charging-window balancing.
- **Why insufficient:** Cost/complexity; active balancing not mainstream; control software complexity.
- **Potential improvements:** Lower the cost and control-software complexity of active balancing so equalization can complete inside normal charging windows for flat-curve chemistries, and quantify its effect on cycle life. This addresses the cost, complexity and mainstream-adoption barriers under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** For safety limits.
- **Evidence/sources:** Wikipedia BMS (balancing, topologies, modular limits); Andrea 2010.
- **Confidence:** High.
- **Unanswered questions:** Active balancing ROI at scale? Impact of balancing on cycle life quantified?

<a id="g4-004" name="g4-004"></a>
### G4-004 — Thermal runaway detection latency and false positives/negatives

- **Domain:** BMS software / safety
- **Lifecycle stage:** Design, validation, safety case
- **Problem:** Detecting incipient thermal runaway from cell voltage/temperature/current signals is late and ambiguous; false positives cause unnecessary shutdowns; false negatives risk fire; detection thresholds are heuristic.
- **Scenario:** A BMS safety engineer validates thermal-runaway detection thresholds using cell voltage, temperature and current signals. A precursor event can develop between sparse sensors faster than the detection logic separates a genuine fault from a false alarm.
- **Who experiences:** BMS and functional-safety engineers, validation engineers, safety assessors, and vehicle occupants exposed to fire risk.
- **Root cause:** Thermal runaway precursors (gas venting, internal short) are not directly sensed; temperature sensors are sparse and lag; propagation is fast (seconds).
- **Contributing factors:** Sensor placement; cost limits on sensing (gas sensors, pressure); model uncertainty.
- **Technical limitations:** No reliable early-warning sensor at cell level; electrochemical models don't predict runaway; ASIL-D timing constraints.
- **Human skill limitations:** Setting heuristic thresholds under sparse, lagging sensing and model uncertainty requires functional-safety expertise for balancing false shutdowns against missed detection; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Cell-level early-warning sensing is not reliable in this record, gas and pressure sensing are constrained by cost, and temperature sensors are sparse and lagging, so detection tooling cannot observe the precursors named in Root cause.
- **Process limitations:** Safety-case validation must evidence detection behavior for an ASIL-D function while propagation can occur in seconds; approval cycle time is not separately evidenced in this record - TODO(author): quantify safety-case validation effort.
- **Frequency/severity:** Severity is high, with ASIL-D and fire risk to occupants, and propagation after initiation is measured in seconds in Root cause; event frequency and false-alarm rate are not quantified in this record - TODO(author): quantify precursor-event and false-positive rates.
- **Time/cost impact:** TODO(author): quantify safety-case validation effort and the operational cost of false-positive shutdowns; no quantified time or cost figure is asserted in this record.
- **Downstream effects:** False positives cause unnecessary shutdowns and false negatives risk fire, as stated in Problem, with the ASIL-D passenger-safety consequence recorded under Safety impact.
- **Safety impact:** ASIL-D; fire risk; passenger safety.
- **Existing solutions:** Voltage/temperature thresholds, current anomaly detection, gas sensors (emerging), thermal imaging (research).
- **Why insufficient:** Heuristic thresholds; late detection; propagation containment depends on hardware.
- **Potential improvements:** Develop cell-level sensing for the gas-venting and internal-short precursors named in Root cause and validate detection thresholds by false-positive and false-negative rates within ASIL-D timing constraints. This targets the heuristic thresholds and late detection identified under Why insufficient.
- **Automation feasibility:** Low–Medium.
- **AI applicability:** Medium (anomaly detection) but safety certification barrier.
- **Human approval:** Mandatory.
- **Evidence/sources:** Wikipedia BMS (protection, over-temperature); Liu et al. 2017 (thermal issues review); UNECE R100 (EV safety) (general).
- **Confidence:** Medium–High.
- **Unanswered questions:** Achievable detection lead time? Cost of cell-level sensing? AI anomaly detection acceptance by regulators?

<a id="g4-005" name="g4-005"></a>
### G4-005 — Battery thermal model fidelity and sensor placement

- **Domain:** Thermal management software
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** Battery thermal models (lumped or 3D) are simplified; temperature sensors are few and lag; spatial gradients cause hot spots; control software acts on averaged temperature, causing over/under-cooling.
- **Scenario:** A thermal engineer calibrates a battery thermal model for another pack variant while a vehicle is fast charging or discharging. Few lagging temperature sensors report an average value, so a local hot spot can lead the controller to over-cool or under-cool part of the pack.
- **Who experiences:** Thermal-management and BMS engineers, calibration and validation engineers, and drivers affected by charging speed and degradation.
- **Root cause:** Trade-off between model fidelity and MCU compute; sensor cost; coolant flow non-uniformity; aging changes thermal properties.
- **Contributing factors:** Variant explosion (pack geometries); calibration effort; HIL thermal plant models simplify physics.
- **Technical limitations:** Real-time thermal estimation on MCU; limited sensor count; coolant flow measurement rare.
- **Human skill limitations:** Trading model fidelity against controller compute and sensor cost across pack variants requires thermal-modeling and calibration expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Offline computational-fluid-dynamics calibration is not real-time, digital twins are unvalidated, hardware-in-the-loop thermal plant models simplify the physics, and coolant-flow measurement is rare, limiting model validation tooling.
- **Process limitations:** Thermal validation requires climate chambers and long tests.
- **Frequency/severity:** Affects charging speed, degradation, safety.
- **Time/cost impact:** TODO(author): quantify climate-chamber validation time and per-variant calibration effort; this record states that validation requires climate chambers and long tests, with variant explosion multiplying calibration work and no figure asserted.
- **Downstream effects:** Acting on averaged temperature causes over- or under-cooling of hot spots, affecting charging speed, degradation and safety margins as recorded under Frequency/severity.
- **Existing solutions:** Kalman thermal observers, distributed sensors, CFD-based offline calibration, digital twins.
- **Why insufficient:** Observers need accurate models; CFD not real-time; twins unvalidated ([W3-001](W3_testing_validation.md#w3-001), [W3-012](W3_testing_validation.md#w3-012)).
- **Potential improvements:** Validate thermal observers and digital twins against measurements that include non-uniform coolant flow and aging-related property changes, and settle sensor count and placement from the cost-benefit question in Unanswered questions. This addresses observers that need accurate models and twins that remain unvalidated under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (thermal observers).
- **Human approval:** For safety limits.
- **Evidence/sources:** Chen et al. 2016 (cooling methods comparison); Liu et al. 2017; Wikipedia BMS (coolant flow).
- **Confidence:** Medium–High.
- **Unanswered questions:** Optimal sensor count/placement cost-benefit? Thermal observer accuracy bound?

<a id="g4-006" name="g4-006"></a>
### G4-006 — Fast-charging thermal derating and preconditioning control

- **Domain:** Charging + thermal software
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** DC fast charging requires battery preconditioning (heating/cooling) and thermal derating; control software must balance charge speed vs. cell temperature vs. degradation; poor preconditioning wastes time or damages cells.
- **Scenario:** A driver arrives at a direct-current fast charger in extreme ambient conditions with a battery that is not yet in the right temperature window. The charging and thermal software must precondition the battery and then derate charge power to protect cells without wasting time.
- **Who experiences:** Charging and thermal-management engineers, calibration and validation engineers, and drivers using direct-current fast charging.
- **Root cause:** Thermal inertia; limited cooling power; charger-vehicle communication (ISO 15118) charge limits; user expectations; climate extremes.
- **Contributing factors:** Charger capability variation; ambient temperature; battery state; software calibration per variant.
- **Technical limitations:** No standardized preconditioning interface; charger current ramp control depends on protocol timing.
- **Human skill limitations:** Balancing charge speed, cell temperature and degradation across charger types, climates and battery states requires per-variant calibration expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** There is no standardized preconditioning interface, and charger current ramping depends on protocol timing, so preconditioning control and its test tooling are constrained by charger heterogeneity.
- **Process limitations:** Fast-charge validation requires many charger types/climates.
- **Frequency/severity:** High impact on user experience and battery life.
- **Time/cost impact:** TODO(author): quantify added charging time from late preconditioning and validation effort across charger types and climates; this record states poor preconditioning wastes time, with no quantified figure asserted.
- **Downstream effects:** Poor preconditioning wastes charging time or damages cells, with high impact on user experience and battery life under Frequency/severity.
- **Existing solutions:** Preconditioning via navigation (route-based), thermal derating curves, charger-side current control.
- **Why insufficient:** Preconditioning often starts too late; route data unreliable; charger heterogeneity.
- **Potential improvements:** Trigger route-based preconditioning earlier and more reliably, standardize the preconditioning interface named as missing under Technical limitations, and adapt derating to the capability of the charger actually encountered. This addresses late starts, unreliable route data and charger heterogeneity under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (predictive preconditioning).
- **Human approval:** For safety limits.
- **Evidence/sources:** ISO 15118 (charge control); IEC 61851 (conductive charging); general EV literature.
- **Confidence:** Medium.
- **Unanswered questions:** Optimal preconditioning trigger lead time? Energy cost of preconditioning vs. charge time saved?

<a id="g4-007" name="g4-007"></a>
### G4-007 — Cold-weather range loss and heating energy management

- **Domain:** Thermal + energy management
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** Cold weather reduces battery power/capacity and increases heating demand (cabin + battery); software must allocate limited energy among propulsion, cabin comfort, battery heating; range loss can be 20–40%.
- **Scenario:** A driver starts a journey in cold weather and requests cabin heat, defrost and battery heating at the same time. Propulsion, cabin comfort and battery heating compete for limited stored energy, and displayed range falls sharply.
- **Who experiences:** Energy- and thermal-management engineers, calibration and validation engineers, and drivers operating in cold climates.
- **Root cause:** Li-ion internal resistance rises at low T; HVAC is largest auxiliary load; heat pump efficiency drops; battery heating competes with propulsion.
- **Contributing factors:** Insulation; heat pump availability; user comfort settings; defrost requirements.
- **Technical limitations:** Accurate cold-weather range prediction requires thermal + electrochemical coupling; driver models uncertain.
- **Human skill limitations:** Allocating energy among propulsion, cabin comfort, defrost and battery heating requires coupled thermal and electrochemical prediction with uncertain driver models; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Accurate cold-weather prediction needs coupled thermal-electrochemical models and driver models that this record describes as uncertain, and cold-climate validation depends on chambers and winter testing, limiting prediction and validation tooling.
- **Process limitations:** Cold-climate validation expensive (chambers, winter testing).
- **Frequency/severity:** Seasonal but severe; regional market differences.
- **Time/cost impact:** TODO(author): quantify cold-climate validation program cost and charging-time effect of battery heating; chamber and winter testing are described as expensive under Process limitations, and the 20-40% range loss in Problem is a range figure, not a cost figure.
- **Downstream effects:** Cold operation reduces available power and capacity while heating demand rises, so usable range falls and comfort-versus-range trade-offs are forced on the driver.
- **Existing solutions:** Heat pumps, battery heating, eco modes, preconditioning while plugged in, range buffers.
- **Why insufficient:** Heat pumps lose efficiency at very low T; user comfort overrides; prediction uncertainty.
- **Potential improvements:** Improve the energy-allocation algorithm posed in Unanswered questions, improve low-temperature heat-pump and plugged-in preconditioning behavior, and reduce prediction uncertainty so comfort overrides are needed less often. This addresses low-temperature heat-pump efficiency loss, user overrides and prediction uncertainty under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (predictive thermal management).
- **Human approval:** For safety (defrost).
- **Evidence/sources:** General EV literature; Wikipedia BMS (thermal); Chen et al. 2016.
- **Confidence:** Medium.
- **Unanswered questions:** Quantified range loss by climate/vehicle? Optimal energy allocation algorithm?

<a id="g4-008" name="g4-008"></a>
### G4-008 — Heat pump software control complexity and efficiency

- **Domain:** Thermal management
- **Lifecycle stage:** Design, calibration
- **Problem:** Heat pumps (vapor compression) require complex control (compressor speed, expansion valve, refrigerant pressures, mode switching heating/cooling/dehumidification); software must handle transients, frost, and faults; efficiency gains depend on control quality.
- **Scenario:** A thermal engineer calibrates compressor speed, expansion-valve control and heating, cooling and dehumidification mode switching for a heat-pump system. A transient with frost formation or a refrigerant leak then exposes fault-handling behavior as well as steady-state efficiency.
- **Who experiences:** Thermal-management engineers, calibration and validation engineers, and vehicle occupants relying on cabin and battery conditioning.
- **Root cause:** Nonlinear thermodynamics; coupling with battery/cabin loops; sensor inaccuracies; fault modes (refrigerant leak, icing).
- **Contributing factors:** Multi-loop interaction; real-time constraints; calibration burden.
- **Technical limitations:** Model-based control heavy; PID tuning manual; fault diagnosis immature.
- **Human skill limitations:** PID tuning is manual for nonlinear thermodynamics coupled across battery and cabin loops, requiring thermal-control expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Model-based control is heavy for the controller and fault diagnosis is immature, while model predictive control remains research-stage and too heavy in production, limiting control-design and diagnostic tooling.
- **Process limitations:** Thermal validation across climates.
- **Frequency/severity:** Growing as heat pumps become standard.
- **Time/cost impact:** TODO(author): quantify calibration effort across climates and operating modes; this record states a calibration burden and climate validation, with no quantified figure asserted.
- **Downstream effects:** Because efficiency gains depend on control quality, poor transient, frost or fault handling erodes the heat-pump benefit across heating, cooling and dehumidification modes.
- **Existing solutions:** Rule-based control, model predictive control (research), fault detection.
- **Why insufficient:** MPC too heavy for MCU; rule-based suboptimal.
- **Potential improvements:** Make model-predictive or otherwise model-based control feasible on automotive controllers, as posed in Unanswered questions, and mature fault detection for leaks and icing. This addresses rule-based suboptimality and controller-compute limits under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (control optimization, fault detection).
- **Human approval:** For safety.
- **Evidence/sources:** General automotive thermal literature; heat pump control studies.
- **Confidence:** Medium.
- **Unanswered questions:** MPC feasibility on automotive MCUs? Fault detection accuracy?

<a id="g4-009" name="g4-009"></a>
### G4-009 — Cabin HVAC energy consumption vs. comfort trade-off

- **Domain:** Thermal / energy management
- **Lifecycle stage:** Design, calibration, UX
- **Problem:** Cabin heating/cooling is a major energy consumer; software must trade comfort (temperature, humidity, defrost) against range; user overrides and comfort complaints are common.
- **Scenario:** A driver in cold or hot weather overrides eco climate settings to reach a comfortable cabin temperature. The heating or cooling load then consumes a noticeable share of stored energy while the system tries to hold a one-size-fits-all setpoint.
- **Who experiences:** Cabin thermal and energy-management engineers, calibration, validation and user-experience engineers, and drivers and other occupants.
- **Root cause:** Human comfort is subjective and variable; HVAC loads are large; no personalized thermal models; regulatory defrost requirements.
- **Contributing factors:** Glass area, insulation, solar load; driver preferences.
- **Technical limitations:** Comfort models (PMV) not personalized; predictive control needs occupancy/solar data.
- **Human skill limitations:** Comfort is subjective and validation is subjective and late, so judging heating, cooling, humidity and defrost trade-offs requires comfort-evaluation expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Comfort models are not personalized, and predictive control needs occupancy and solar-load data that this record identifies as missing inputs, limiting personalization and prediction tooling.
- **Process limitations:** Comfort validation subjective and late.
- **Frequency/severity:** Affects all vehicles; customer satisfaction driver.
- **Time/cost impact:** TODO(author): quantify the energy and range cost of cabin conditioning and the subjective validation effort; this record describes cabin conditioning as a major energy consumer, with no quantified figure asserted.
- **Downstream effects:** Cabin heating and cooling reduce range, and user overrides and comfort complaints follow when comfort is traded against range, as stated in Problem.
- **Existing solutions:** Eco modes, seat heating (localized), preconditioning, solar sensors, auto climate.
- **Why insufficient:** User overrides; one-size-fits-all setpoints.
- **Potential improvements:** Personalize thermal comfort using the occupancy and solar data identified under Technical limitations and shift more conditioning to localized heating where the record already lists it as an existing solution. This addresses user overrides and one-size-fits-all setpoints under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (personalized comfort, predictive control).
- **Human approval:** For safety (defrost).
- **Evidence/sources:** General automotive HVAC literature.
- **Confidence:** Medium.
- **Unanswered questions:** Energy savings from localized heating quantified? Personalization acceptance?

<a id="g4-010" name="g4-010"></a>
### G4-010 — Regenerative braking blending with friction brake

- **Domain:** Vehicle motion control / energy management
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** Blending regenerative and friction braking must be seamless, stable and safe across speeds, temperatures, SoC limits and road conditions; blending transitions cause jerk, noise, or reduced energy recovery.
- **Scenario:** A driver brakes at high state of charge, in a cold battery or at low speed, where regenerative braking availability changes abruptly. The blending controller must hand over to friction braking smoothly while preserving pedal feel and stability.
- **Who experiences:** Vehicle-motion and braking engineers, calibration and validation engineers, and drivers experiencing blending transitions.
- **Root cause:** Regen availability varies (high SoC, cold battery, low speed); friction brake response nonlinear; ABS/ESC interaction; blending control must be real-time and fail-safe.
- **Contributing factors:** Brake-by-wire integration; pedal feel consistency; thermal limits of motor/inverter.
- **Technical limitations:** Motor torque limits; brake actuator dynamics; low-speed regen cutoff.
- **Human skill limitations:** Tuning seamless blending across speed, temperature, state-of-charge and road conditions, including interaction with anti-lock and stability functions, requires brake-blending expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** This record does not separately evidence test-tool limits beyond motor-torque, actuator-dynamics and low-speed cut-off limits under Technical limitations - TODO(author): verify rig and hardware-in-the-loop tooling for blending edge cases.
- **Process limitations:** Blending validation must cover the speed, temperature, state-of-charge and road-condition combinations in Problem for an ASIL-D braking function; cycle time is not separately evidenced in this record - TODO(author): quantify validation process effort.
- **Frequency/severity:** Severity is high because braking is recorded as ASIL-D under Safety impact; how often transitions produce jerk is not quantified in this record - TODO(author): quantify transition occurrence across the named conditions.
- **Time/cost impact:** TODO(author): quantify per-variant tuning and validation effort and the energy-recovery loss from blending; Unanswered questions pose both measures with no figure asserted.
- **Downstream effects:** Transitions can cause jerk, noise or reduced energy recovery, with the ASIL-D braking consequence recorded under Safety impact.
- **Safety impact:** ASIL-D braking.
- **Existing solutions:** Brake blending controllers, iBooster, one-pedal driving, regen torque shaping.
- **Why insufficient:** Edge cases (ice, high SoC) cause transitions; tuning per variant.
- **Potential improvements:** Robustify blending control for the ice and high-state-of-charge edge cases named under Why insufficient and reduce per-variant tuning while preserving the real-time, fail-safe behavior required in Root cause.
- **Automation feasibility:** Low–Medium (safety-critical).
- **AI applicability:** Low (safety-critical).
- **Human approval:** Mandatory.
- **Evidence/sources:** General chassis/braking literature; [W1-010](W1_requirements_system.md#w1-010) timing; [W1-016](W1_requirements_system.md#w1-016) VMC.
- **Confidence:** Medium–High.
- **Unanswered questions:** Energy recovery % lost to blending inefficiencies? Calibration effort per variant?

<a id="g4-011" name="g4-011"></a>
### G4-011 — Vehicle energy management optimization across conflicting objectives

- **Domain:** Vehicle energy management (VEM)
- **Lifecycle stage:** Architecture, design, calibration
- **Problem:** VEM must optimize across propulsion efficiency, thermal comfort, battery longevity, charging, and auxiliary loads with conflicting objectives and constraints; no single objective function; tuning is heuristic and late.
- **Scenario:** A vehicle energy-management engineer allocates power among propulsion, cabin thermal comfort, battery longevity, charging and auxiliary loads. The preferred allocation changes with the driving scenario, so late heuristic tuning must settle conflicting objectives without a single agreed objective function.
- **Who experiences:** Vehicle-energy-management and architecture engineers, powertrain, thermal and chassis control engineers, calibration and validation engineers, and drivers affected by range, efficiency and comfort.
- **Root cause:** Multi-objective optimization is unsolved in real-time embedded; objectives change by scenario; no standard VEM architecture; supplier/OEM boundary unclear.
- **Contributing factors:** Distributed control (powertrain, thermal, chassis ECUs); limited communication; variant explosion.
- **Technical limitations:** Real-time optimization on MCU; model fidelity; lack of predictive (route/traffic) integration.
- **Human skill limitations:** Heuristic multi-objective tuning across distributed controllers, with objectives that change by scenario and an unclear supplier boundary, requires vehicle-level systems-optimization expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Real-time optimization on controllers, model-fidelity limits and lack of predictive route and traffic integration limit energy-management design and validation tooling.
- **Process limitations:** VEM validation requires vehicle-level testing.
- **Frequency/severity:** Affects range, efficiency, comfort, longevity.
- **Time/cost impact:** TODO(author): quantify vehicle-level testing and tuning effort and any predictive-management range gain; Unanswered questions pose the range gain with no figure asserted.
- **Downstream effects:** Suboptimal allocation affects range, efficiency, comfort and longevity, as recorded under Frequency/severity, because rule-based management cannot settle the conflicting objectives in Problem.
- **Existing solutions:** Rule-based VEM, predictive energy management (research), cloud route optimization.
- **Why insufficient:** Rules suboptimal; predictive needs data/connectivity; cloud latency.
- **Potential improvements:** Define a standard vehicle-energy-management architecture and interface, as posed in Root cause and Unanswered questions, and integrate predictive route and traffic information within connectivity and latency limits. This addresses suboptimal rules and cloud-latency limits under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium–High (predictive VEM) but certification/data barriers.
- **Human approval:** For safety limits.
- **Evidence/sources:** [W1-016](W1_requirements_system.md#w1-016) (zonal/centralised, thermal/power); domain map (VEM).
- **Confidence:** Medium.
- **Unanswered questions:** Quantified range gain from predictive VEM? Standard VEM interface?

<a id="g4-012" name="g4-012"></a>
### G4-012 — DC fast charging curve control and charger-vehicle communication timing

- **Domain:** Charging software
- **Lifecycle stage:** Design, integration, validation
- **Problem:** DC fast charging requires continuous negotiation of current/voltage limits between vehicle (BMS) and charger via ISO 15118/DIN 70121; timing, timeouts and limit updates cause charge-rate drops, session errors or unsafe conditions.
- **Scenario:** A driver connects to a direct-current fast charger and the vehicle and charger begin negotiating current and voltage limits. A timing mismatch or timeout during thermal-derating updates drops the charge rate or ends the session.
- **Who experiences:** Charging-software engineers, integration and validation engineers, and drivers using direct-current fast charging.
- **Root cause:** Protocol state machines complex; charger and vehicle timing mismatch; HV contactor and precharge sequencing; thermal derating updates; communication latency over PLC.
- **Contributing factors:** Charger heterogeneity; PLC noise; firmware version differences; no standardized timing requirements.
- **Technical limitations:** PLC bandwidth/latency; real-time control loops; charger-side current slew limits.
- **Human skill limitations:** Complex protocol state machines, contactor and precharge sequencing and charger-versus-vehicle timing differences require charging-protocol timing expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Conformance tests do not cover timing and edge cases, and power-line communication bandwidth and latency constrain both control exchanges and test observability, limiting interoperability test tooling.
- **Process limitations:** Interoperability testing across many charger models.
- **Frequency/severity:** High impact on charging experience; interoperability failures common.
- **Time/cost impact:** TODO(author): quantify interoperability testing across charger models and the time cost of rate drops, retries and failed sessions; no quantified figure is asserted in this record.
- **Downstream effects:** Charge-rate drops, session errors and potentially unsafe conditions follow from timing and timeout failures, with high impact on the charging experience under Frequency/severity.
- **Existing solutions:** ISO 15118 conformance tests, charger-side adapters, retry logic.
- **Why insufficient:** Conformance tests don't cover timing/edge cases; field failures persist.
- **Potential improvements:** Standardize timing requirements, which Contributing factors record as missing, and extend conformance testing to timing and edge cases so field failures are caught before release. This addresses the test-coverage gap under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** For safety limits.
- **Evidence/sources:** ISO 15118-2/4/20; IEC 61851; DIN 70121; OCPP.
- **Confidence:** Medium–High.
- **Unanswered questions:** Field charge-failure rate by charger model? Timing budget requirements?

<a id="g4-013" name="g4-013"></a>
### G4-013 — ISO 15118 Plug & Charge PKI and certificate management complexity

- **Domain:** Charging software / cybersecurity
- **Lifecycle stage:** Design, provisioning, field operation
- **Problem:** Plug & Charge requires V2G-PKI (certificate chains, provisioning, renewal, revocation) across OEM, EVSE, CPO and mobility operator; PKI setup is complex, error-prone, and has had unresolved issues; certificate expiry breaks charging.
- **Scenario:** A driver connects for Plug and Charge and the vehicle presents a certificate chain that must be provisioned, renewed or revoked across several parties. An expired or incorrectly provisioned certificate breaks the charging session.
- **Who experiences:** Charging-software and security engineers, vehicle and charge-point integration engineers, charging-service operators, and drivers expecting Plug and Charge to start a session.
- **Root cause:** Distributed trust; multi-party PKI; no universal root; certificate lifecycle management; OEM/EVSE provisioning tooling immature.
- **Contributing factors:** PKI fragmentation (Hubject, CharIN, Gireve); regional differences; long vehicle lifetimes.
- **Technical limitations:** Certificate storage on vehicle; secure element capacity; renewal over-the-air; offline operation.
- **Human skill limitations:** Multi-party certificate lifecycle management across distributed trust requires PKI expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Provisioning tooling for vehicle and charge-point certificates is described as immature, certificate storage and secure-element capacity are limited, and renewal must work over the air and offline.
- **Process limitations:** PKI governance and liability unclear.
- **Frequency/severity:** Growing as Plug & Charge adoption expands.
- **Time/cost impact:** TODO(author): quantify provisioning, renewal and revocation operating effort and the charging time lost to certificate expiry; no quantified figure is asserted in this record.
- **Downstream effects:** Certificate expiry breaks charging, multi-vendor interoperability gaps remain, and security concerns persist, as recorded in Problem and Why insufficient.
- **Existing solutions:** Hubject V2G-PKI, CharIN, OEM-managed certificates, Plug & Charge testing systems.
- **Why insufficient:** Multi-vendor interoperability gaps; certificate expiry incidents; security concerns (SAE 2020).
- **Potential improvements:** Standardize PKI governance, as posed in Unanswered questions, and automate provisioning, renewal and revocation within secure-element storage, over-the-air renewal and offline-operation limits. This addresses interoperability gaps and expiry incidents under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** For security.
- **Evidence/sources:** Wikipedia ISO 15118 (Plug & Charge, PKI, unsolved issues 2019/2020); SAE 2020 (security concerns); ChargePoint/DigiCert whitepaper.
- **Confidence:** High.
- **Unanswered questions:** Certificate failure rate in field? Standardized PKI governance?

<a id="g4-014" name="g4-014"></a>
### G4-014 — OCPP version fragmentation and interoperability

- **Domain:** Charging software (EVSE/CPO)
- **Lifecycle stage:** Integration, field operation
- **Problem:** OCPP versions (1.5/1.6/2.0/2.0.1/2.1) are not backward compatible in key areas (2.0 broke compatibility); features (smart charging, V2G, device management) differ; field fleets mix versions; conformance certification doesn't guarantee interoperability.
- **Scenario:** An operator runs a public charging fleet in which charge points implement different protocol versions and feature sets. A vehicle session then depends on version pairing, smart-charging or security-profile support, and upgrade state across the installed base.
- **Who experiences:** Charge-point and charging-service software engineers, fleet integration engineers, operators maintaining mixed-version fleets, and drivers using public charging.
- **Root cause:** Protocol evolution without migration path; vendor implementation variance; certification scope limits.
- **Contributing factors:** Regulatory mandates (NEVI requires OCPP); cost of upgrading legacy chargers; multi-vendor ecosystems.
- **Technical limitations:** Feature gaps; message differences; security profiles.
- **Human skill limitations:** Reconciling version, feature and security-profile differences across vendors requires charging-protocol expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Certification does not cover timing and edge cases, and message and feature differences between versions limit conformance and interoperability test tooling.
- **Process limitations:** Upgrade campaigns for installed base.
- **Frequency/severity:** Pervasive in public charging; interoperability failures.
- **Time/cost impact:** TODO(author): quantify the cost of upgrading legacy charge points and mixed-version fleets; Contributing factors name upgrade cost and Unanswered questions pose fleet-upgrade cost, with no figure asserted.
- **Downstream effects:** Interoperability failures occur in public charging, and smart-charging, vehicle-to-grid and device-management features differ by version, as stated in Problem and Frequency/severity.
- **Existing solutions:** OCA certification, OCPP 2.1 (V2G), IEC 63584 (OCPP 2.0.1).
- **Why insufficient:** Installed base on 1.6; certification doesn't cover timing/edge cases.
- **Potential improvements:** Provide the migration path whose absence Root cause identifies, starting from the installed base recorded under Why insufficient, and extend certification to timing and edge cases. This addresses version-pair failures that certification currently does not guarantee against.
- **Automation feasibility:** Medium (conformance test automation).
- **AI applicability:** Low.
- **Human approval:** For safety/security.
- **Evidence/sources:** Wikipedia OCPP (versions, certification, adoption); OCA.
- **Confidence:** High.
- **Unanswered questions:** Interoperability failure rate by version pair? Cost of fleet upgrade?

<a id="g4-015" name="g4-015"></a>
### G4-015 — Charging protocol heterogeneity (CCS/CHAdeMO/GB-T/NACS)

- **Domain:** Charging software
- **Lifecycle stage:** Design, integration, validation
- **Problem:** Multiple charging connectors/protocols (CCS1/2, CHAdeMO, GB/T, NACS) with different communication stacks (ISO 15118, DIN 70121, CHAdeMO CAN, GB/T) require variant-specific software and hardware; NACS transition adds migration complexity.
- **Scenario:** A platform engineer integrates charging software for a vehicle sold across regions with different connectors and communication stacks. Each regional variant needs its own protocol, pin-mapping and thermal-interface handling, and a connector transition adds migration work.
- **Who experiences:** Charging platform and architecture engineers, integration and validation engineers, and drivers charging across regional connector systems.
- **Root cause:** Regional standardization fragmentation; market-driven connector evolution; no global standard.
- **Contributing factors:** OEM strategy; regulatory mandates; supply chain.
- **Technical limitations:** Protocol stack portability; connector pin mappings; thermal/cooling interfaces.
- **Human skill limitations:** Porting several protocol stacks and connector interfaces across regional variants requires multi-protocol charging expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Abstraction layers leak between protocols and certification must be repeated per protocol, limiting portable charging-software and test tooling.
- **Process limitations:** Variant explosion in charging software.
- **Frequency/severity:** Pervasive; affects global platforms.
- **Time/cost impact:** TODO(author): quantify multi-protocol support cost per vehicle platform and migration effort; Unanswered questions pose the per-platform cost and transition timeline, with no figure asserted.
- **Downstream effects:** Variant explosion in charging software follows, with abstraction leaks, adapter losses and per-protocol certification recorded under Why insufficient.
- **Existing solutions:** Multi-protocol chargers, adapters, software abstraction layers.
- **Why insufficient:** Abstraction leaks; adapter losses/thermal; certification per protocol.
- **Potential improvements:** Reduce abstraction leakage and per-protocol certification burden for the protocol stacks named in Technical limitations, and plan the connector-transition migration named in Problem as a platform change rather than per-variant rework.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** For safety.
- **Evidence/sources:** ISO 15118, IEC 61851, CHAdeMO, GB/T standards; industry reports.
- **Confidence:** High.
- **Unanswered questions:** Cost of multi-protocol support per vehicle? NACS migration timeline?

<a id="g4-016" name="g4-016"></a>
### G4-016 — Charging session reliability (timeouts, retries, drops)

- **Domain:** Charging software
- **Lifecycle stage:** Field operation
- **Problem:** Charging sessions fail or drop due to communication timeouts, authentication errors, HV contactor faults, thermal derating, grid instability; user-facing failure rates are significant and poorly measured.
- **Scenario:** A driver starts several charging sessions in which communication timeouts, authentication errors or thermal derating interrupt the session. Afterward, the available diagnostics do not make the responsible cause clear across vehicle, charger, grid and cloud systems.
- **Who experiences:** Drivers attempting to charge, vehicle charging-software engineers, charge-point operations and diagnostic engineers, and vehicle support engineers triaging failed sessions.
- **Root cause:** Complex multi-party interaction (vehicle-charger-grid-cloud); edge cases in protocol state machines; environmental factors (PLC noise, temperature).
- **Contributing factors:** Charger firmware bugs; vehicle software bugs; network connectivity.
- **Technical limitations:** Limited diagnostics; no standardized session-quality metrics.
- **Human skill limitations:** Diagnosing reactive, cross-party session failures whose root cause is often unclear requires vehicle-to-charger diagnostic expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Diagnostics are limited and there are no standardized session-quality metrics, so session logging and remote diagnostics described as existing solutions still leave root cause unclear.
- **Process limitations:** Field data not shared across OEM/CPO.
- **Frequency/severity:** High user impact; brand/reputation.
- **Time/cost impact:** TODO(author): quantify failed-session time cost and support effort by cause; this record states user-facing failure rates are significant but poorly measured, and no public failure-rate data are cited under Confidence.
- **Downstream effects:** Failed and dropped sessions directly affect users, with brand and reputation impact recorded under Frequency/severity and blame shifting recorded under Why insufficient.
- **Existing solutions:** Retry logic, session logging, remote diagnostics, OCPP status notifications.
- **Why insufficient:** Reactive; root cause often unclear; blame shifting.
- **Potential improvements:** Adopt the standardized session-quality metrics missing under Technical limitations and the standardized failure taxonomy posed in Unanswered questions, and share field data across vehicle and charge-point operators as Process limitations require. This addresses reactive handling and unclear root cause under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (failure prediction).
- **Human approval:** For safety.
- **Evidence/sources:** Industry reports (charging reliability); OCPP; ISO 15118.
- **Confidence:** Medium (no public failure-rate data).
- **Unanswered questions:** Standardized session failure taxonomy? Field failure rate by cause?

<a id="g4-017" name="g4-017"></a>
### G4-017 — V2G bidirectional charging complexity and grid safety

- **Domain:** Charging + energy management
- **Lifecycle stage:** Design, integration, validation, grid certification
- **Problem:** Vehicle-to-Grid (V2G) requires bidirectional power flow, grid synchronization, anti-islanding protection, and complex control; software must handle grid codes, utility requirements, and safety; certification is fragmented.
- **Scenario:** An engineer integrates a bidirectional vehicle connection that must export power in step with the grid and stop safely when grid conditions require it. Utility-specific grid codes, anti-islanding protection and battery-cycling effects all constrain the charging session.
- **Who experiences:** Vehicle-to-grid and energy-management engineers, grid-integration and certification engineers, utility and grid operators, and vehicle owners consenting to bidirectional operation.
- **Root cause:** Grid interaction complexity; safety-critical anti-islanding; utility-specific requirements; battery degradation from cycling; communication (ISO 15118-20) maturity.
- **Contributing factors:** Regulatory fragmentation; battery warranty implications; user consent/optimization.
- **Technical limitations:** Anti-islanding detection latency; grid-code variety; battery cycling impact on SoH.
- **Human skill limitations:** Combining safety-critical anti-islanding, varied grid codes and bidirectional power control requires joint vehicle and grid-integration expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** This record does not separately evidence tooling beyond communication maturity under Root cause and anti-islanding detection latency under Technical limitations - TODO(author): verify grid-simulation and certification tooling limits.
- **Process limitations:** Certification is fragmented across utility-specific requirements in Problem and Root cause; approval cycle time is not separately evidenced in this record - TODO(author): quantify grid-certification process effort.
- **Frequency/severity:** Severity is high for grid safety, recorded as ASIL-relevant under Safety impact, while real-world deployment is described as limited under Why insufficient; occurrence frequency is not quantified - TODO(author): quantify deployed sessions and grid-code events.
- **Time/cost impact:** TODO(author): quantify battery-degradation cost from cycling and grid-code compliance cost; Unanswered questions pose both costs with no figure asserted.
- **Downstream effects:** Cycling for grid services affects battery health and warranty position, and slow anti-islanding detection creates the grid-safety consequence recorded under Safety impact.
- **Safety impact:** Grid safety, ASIL-relevant.
- **Existing solutions:** ISO 15118-20, OCPP 2.1 V2G, utility pilots.
- **Why insufficient:** Limited real-world deployment; certification burden; degradation uncertainty.
- **Potential improvements:** Mature the bidirectional communication implementation named under Root cause, reduce fragmented certification burden across utility requirements, and quantify cycling degradation so warranty terms can be set from evidence. This addresses limited deployment, certification burden and degradation uncertainty under Why insufficient.
- **Automation feasibility:** Low–Medium.
- **AI applicability:** Medium (optimization) but safety barriers.
- **Human approval:** Mandatory.
- **Evidence/sources:** Wikipedia ISO 15118 (V2G); OCPP 2.1; IEC 61850/62786.
- **Confidence:** Medium.
- **Unanswered questions:** Battery degradation cost of V2G? Grid-code compliance cost?

<a id="g4-018" name="g4-018"></a>
### G4-018 — High-voltage safety monitoring (isolation, contactor welding, precharge)

- **Domain:** HV safety software
- **Lifecycle stage:** Design, validation, safety case
- **Problem:** HV safety software must monitor isolation resistance, detect contactor welding, manage precharge, and execute emergency shutdown; sensor accuracy and timing are critical; false triggers disable vehicle; missed faults risk shock/fire.
- **Scenario:** An HV safety engineer validates isolation monitoring, contactor-welding detection and precharge sequencing for emergency shutdown. A false trigger can disable the vehicle, while a missed isolation or welding fault leaves shock or fire risk undetected.
- **Who experiences:** High-voltage safety and BMS engineers, functional-safety and validation engineers, safety assessors, and occupants exposed to shock or fire risk.
- **Root cause:** Isolation monitoring is indirect and slow; contactor welding detection requires current/voltage logic; precharge inrush management; crash/impact detection integration.
- **Contributing factors:** Component tolerance; EMI; ASIL-D timing; integration with airbag/crash systems.
- **Technical limitations:** Isolation monitors have response time limits; welding detection algorithms heuristic.
- **Human skill limitations:** Indirect, slow isolation monitoring and heuristic contactor-welding detection under ASIL-D timing require high-voltage safety expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Isolation monitors have response-time limits and welding-detection algorithms are heuristic, so sensing and fault-detection tooling cannot yet remove the latency recorded under Why insufficient.
- **Process limitations:** Safety-case validation must integrate isolation, welding, precharge and crash-response behavior under ASIL-D timing; cycle time is not separately evidenced in this record - TODO(author): quantify safety-case validation effort.
- **Frequency/severity:** Severity is high, recorded as ASIL-D with lethal shock risk under Safety impact; fault and false-trigger frequencies are not quantified in this record - TODO(author): quantify isolation, welding and false-trigger occurrence.
- **Time/cost impact:** TODO(author): quantify safety-case validation effort and the cost of false triggers that disable the vehicle; no quantified figure is asserted in this record.
- **Downstream effects:** False triggers disable the vehicle and missed faults risk shock or fire, as stated in Problem, matching the lethal-risk consequence under Safety impact.
- **Safety impact:** ASIL-D; lethal shock risk.
- **Existing solutions:** Isolation monitoring devices (IMD), contactor feedback, precharge resistors, HV interlock loops.
- **Why insufficient:** Detection latency; false positives; integration complexity.
- **Potential improvements:** Meet the isolation-monitor response-time requirements posed in Unanswered questions, replace heuristic welding detection with validated detection accuracy, and simplify crash-system integration. This addresses detection latency, false positives and integration complexity under Why insufficient.
- **Automation feasibility:** Low (safety-critical).
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** UNECE R100; ISO 6469; ISO 26262; IEC 61851; Wikipedia BMS (precharge, contactors, ground fault).
- **Confidence:** High.
- **Unanswered questions:** IMD response-time requirements? Contactor welding detection accuracy?

<a id="g4-019" name="g4-019"></a>
### G4-019 — 12V/48V auxiliary power net and load shedding

- **Domain:** Vehicle energy management
- **Lifecycle stage:** Design, integration
- **Problem:** Auxiliary power nets (12V/48V) must support growing electrical loads; load shedding and power prioritization software must prevent brownouts during cranking/charging; 48V mild-hybrid adds complexity.
- **Scenario:** An electrical-architecture engineer reviews auxiliary loads as a 12V or 48V net faces cranking, charging and regenerative transients. Load-shedding software must decide which loads to defer so safety loads remain powered and voltage does not brown out.
- **Who experiences:** Vehicle electrical-architecture and energy-management engineers, load-owning function engineers, integration engineers, and drivers affected by brownout or shed loads.
- **Root cause:** Load growth outpaces generation; DC/DC converter limits; transient events (cranking, regen); software prioritization immature.
- **Contributing factors:** Feature additions; cost pressure; wiring.
- **Technical limitations:** DC/DC bandwidth; load prioritization policy; diagnostic coverage.
- **Human skill limitations:** Load-shedding policy tuning is manual and prioritization software is described as immature, requiring power-net prioritization expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Load analysis arrives late and diagnostic coverage is limited, constraining analysis and validation tooling for the transient events named in Problem.
- **Process limitations:** Load analysis late in development.
- **Frequency/severity:** Affects all vehicles; growing with feature content.
- **Time/cost impact:** TODO(author): quantify late load-analysis rework and transient-failure cost; Unanswered questions pose load-shedding validation and transient failure rate, with no figure asserted.
- **Downstream effects:** Transient failures and brownouts during cranking or charging follow when generation and direct-current conversion cannot support growing loads, as stated in Problem and Root cause.
- **Existing solutions:** Smart power distribution, load shedding, 48V systems, DC/DC converters.
- **Why insufficient:** Policy tuning manual; transient failures.
- **Potential improvements:** Move load analysis earlier than the late stage recorded under Process limitations and validate load-shedding policy against cranking, charging and regenerative transients. This addresses manual policy tuning and transient failures under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low–Medium.
- **Human approval:** For safety loads.
- **Evidence/sources:** General automotive electrical architecture literature; 48V standards (LV148).
- **Confidence:** Medium.
- **Unanswered questions:** Load-shedding policy validation? Transient failure rate?

<a id="g4-020" name="g4-020"></a>
### G4-020 — Range estimation (GOM) uncertainty and driver trust

- **Domain:** Energy management / UX
- **Lifecycle stage:** Design, calibration, validation
- **Problem:** Range estimation ("Guess-O-Meter") is uncertain due to driving style, climate, terrain, HVAC; over/under-estimation erodes trust; conservative buffers waste usable range.
- **Scenario:** A driver plans a journey from the displayed range estimate in unfamiliar traffic, terrain and climate. The estimate moves as driving style and heating or cooling demand change, and a conservative buffer means part of the usable range is never offered.
- **Who experiences:** Energy-management and user-experience engineers, calibration and validation engineers, and drivers relying on the range display.
- **Root cause:** Prediction requires driver/traffic/thermal models; models are simplified; no personalization; conservative safety margins.
- **Contributing factors:** Sparse real-time data; map/traffic integration; climate variability.
- **Technical limitations:** Real-time energy prediction on MCU; model fidelity; personalization data.
- **Human skill limitations:** Predicting range from simplified driver, traffic and thermal models without personalization requires energy-prediction modeling expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Sparse real-time, map and traffic data limit prediction tooling, and real-time energy prediction must run within controller compute and model-fidelity limits.
- **Process limitations:** Range certification (WLTP) vs. real-world gap.
- **Frequency/severity:** Universal EV issue; customer satisfaction.
- **Time/cost impact:** TODO(author): quantify range-certification-versus-real-world validation effort and the value of usable range withheld by conservative buffers; this record names the certification gap under Process limitations, with no figure asserted.
- **Downstream effects:** Over- and under-estimation erode driver trust, while conservative buffers waste usable range, as stated in Problem.
- **Existing solutions:** Adaptive algorithms, cloud route-based prediction, eco modes, buffers.
- **Why insufficient:** Uncertainty remains; buffers conservative.
- **Potential improvements:** Personalize prediction from driver and route behavior and narrow conservative buffers only as far as measured prediction error allows, addressing the achievable-error and personalization-benefit questions in Unanswered questions. This targets remaining uncertainty under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium–High (personalized prediction).
- **Human approval:** For safety margins.
- **Evidence/sources:** General EV literature; [W1-011](W1_requirements_system.md#w1-011) variants.
- **Confidence:** Medium.
- **Unanswered questions:** Achievable prediction error? Personalization benefit?

<a id="g4-021" name="g4-021"></a>
### G4-021 — Battery cell voltage measurement accuracy and scaling (modular BMS)

- **Domain:** BMS hardware/software
- **Lifecycle stage:** Design, validation
- **Problem:** Cell voltage measurement in high-voltage packs requires isolated sensing across hundreds of volts; accuracy and scaling errors propagate to SoC/balancing/protection; modular BMS communication across voltage domains is complex.
- **Scenario:** A BMS engineer calibrates cell-voltage measurement channels across isolated domains in a large high-voltage pack. A scaling or drift error on individual channels then propagates into state-of-charge estimation, balancing and protection decisions.
- **Who experiences:** BMS hardware and software engineers, sensing and calibration engineers, and validation engineers working on large packs.
- **Root cause:** Voltage shift between cells; isolated communication limits; sensor tolerance; temperature drift.
- **Contributing factors:** Cost pressure on sensing; BMS topology (centralized vs modular vs distributed).
- **Technical limitations:** Isolated serial/wireless comms; max node counts; seeking time limits.
- **Human skill limitations:** Calibrating hundreds of channels across voltage domains, topologies and temperature drift requires precision sensing and calibration expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Wireless BMS remains research-stage with reliability limits, distributed sensing still carries calibration burden, and isolated communication imposes node-count and seeking-time limits on measurement tooling.
- **Process limitations:** Calibration of hundreds of channels.
- **Frequency/severity:** Affects all packs; worse for large packs.
- **Time/cost impact:** TODO(author): quantify per-channel calibration effort for hundreds of channels, rising for large packs under Frequency/severity; no quantified figure is asserted in this record.
- **Downstream effects:** Measurement accuracy and scaling errors propagate to state-of-charge estimation, balancing and protection, as stated in Problem.
- **Existing solutions:** Distributed BMS, wireless BMS (research), calibration.
- **Why insufficient:** Cost; wireless reliability; calibration burden.
- **Potential improvements:** Automate channel calibration, matching the calibration-automation role under Automation feasibility, and resolve wireless-BMS reliability and sensing-cost barriers named under Why insufficient before wider adoption.
- **Automation feasibility:** Medium (calibration automation).
- **AI applicability:** Low.
- **Human approval:** For safety.
- **Evidence/sources:** Wikipedia BMS (internal communication, voltage shift, node limits).
- **Confidence:** Medium–High.
- **Unanswered questions:** Wireless BMS readiness? Measurement error impact on SoC?

<a id="g4-022" name="g4-022"></a>
### G4-022 — Thermal management of power electronics and e-motor

- **Domain:** Thermal management
- **Lifecycle stage:** Design, calibration
- **Problem:** Inverter and motor thermal limits constrain power output; cooling software must derate torque to protect components; derating is abrupt and frustrates drivers; thermal models for power electronics are simplified.
- **Scenario:** A driver towing, climbing a mountain or using a performance vehicle repeatedly demands high inverter and motor power. Coolant and component temperatures rise until torque derating protects the power electronics, possibly abruptly.
- **Who experiences:** Power-electronics thermal engineers, motor and inverter control engineers, calibration and validation engineers, and drivers of performance and commercial vehicles.
- **Root cause:** Thermal inertia; sensor placement; cooling capacity; mission profiles (towing, track, mountain).
- **Contributing factors:** Cost of cooling; packaging; ambient.
- **Technical limitations:** Junction temperature estimation; coolant flow; derating curves.
- **Human skill limitations:** Estimating junction temperature and derating torque under extreme duty cycles requires power-electronics thermal expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Junction-temperature estimation and derating-curve tooling are limited by sensor placement and simplified thermal models in Root cause and Problem, and validation depends on extreme duty-cycle tests.
- **Process limitations:** Validation requires extreme duty cycles.
- **Frequency/severity:** Affects performance EVs and commercial vehicles.
- **Time/cost impact:** TODO(author): quantify extreme-duty-cycle validation effort and the duration or value of torque derating; this record states validation requires extreme duty cycles, with no quantified figure asserted.
- **Downstream effects:** Power output is constrained and abrupt derating frustrates drivers, as stated in Problem, particularly in the performance and commercial uses under Frequency/severity.
- **Existing solutions:** Thermal observers, derating maps, active cooling.
- **Why insufficient:** Derating abrupt; models conservative.
- **Potential improvements:** Improve junction-temperature estimation accuracy, posed in Unanswered questions, and use predictive derating, listed under AI applicability, to make protection action earlier and smoother than the abrupt maps recorded under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (predictive derating).
- **Human approval:** For safety.
- **Evidence/sources:** General power electronics thermal literature.
- **Confidence:** Medium.
- **Unanswered questions:** Junction temperature estimation accuracy? Predictive derating benefit?

<a id="g4-023" name="g4-023"></a>
### G4-023 — Charging software OTA and version management (EVSE + vehicle)

- **Domain:** Charging software / OTA
- **Lifecycle stage:** Release, field operation
- **Problem:** Charging software (vehicle + EVSE) must be updated safely; version mismatches cause interoperability failures; OTA for HV/charging ECUs is rare due to safety; field version fragmentation grows.
- **Scenario:** A release engineer updates vehicle and charge-point charging software while versions already deployed in the field differ. A version mismatch then causes an interoperability failure, and rollback must return the high-voltage charging function to a safe state.
- **Who experiences:** OTA and release engineers, vehicle and charge-point charging engineers, safety and regulatory assessors, and drivers affected by mismatched versions.
- **Root cause:** Safety certification of updates; UNECE R156 compliance; supplier/OEM ownership; EVSE installed base.
- **Contributing factors:** Rollback complexity; testing burden; regulatory approvals.
- **Technical limitations:** Safe-state activation; background install; version compatibility matrices.
- **Human skill limitations:** Safe activation, rollback, background installation and compatibility matrices across vehicle and charge-point ownership require software-update safety expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Version-compatibility matrices, safe-state activation and background installation are recorded technical limits, so update tooling must prove which vehicle and charge-point versions can operate together before release.
- **Process limitations:** Release approval cycles; supplier coordination.
- **Frequency/severity:** Growing with software-defined charging features.
- **Time/cost impact:** TODO(author): quantify release-approval and test effort and mismatch-failure cost; Unanswered questions pose OTA success rate and version-mismatch failure rate, with no figure asserted.
- **Downstream effects:** Version mismatches cause interoperability failures and field version fragmentation grows, as stated in Problem.
- **Existing solutions:** UNECE R156/ISO 24089 frameworks, OTA platforms, version management.
- **Why insufficient:** HV ECU updates rare; EVSE updates uncoordinated.
- **Potential improvements:** Coordinate vehicle and charge-point version management and safe rollback under the update frameworks already listed in Existing solutions, addressing rare high-voltage ECU updates and uncoordinated charge-point updates under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** [W2-010](W2_autosar_middleware.md#w2-010), [W4-016](W4_toolchain_standards.md#w4-016); UNECE R156; ISO 24089.
- **Confidence:** Medium–High.
- **Unanswered questions:** OTA success rate for charging ECUs? Version-mismatch failure rate?

<a id="g4-024" name="g4-024"></a>
### G4-024 — Functional safety (ASIL) of charging and BMS software

- **Domain:** Charging/BMS safety
- **Lifecycle stage:** Safety case, validation
- **Problem:** BMS and charging software are ASIL-C/D; safety case requires extensive evidence; software changes require re-assessment; ISO 26262 Part 8 tool qualification; safety monitors must be independent.
- **Scenario:** A functional-safety engineer assembles evidence for a change to BMS or charging software on shared hardware. The change triggers reassessment, tool-qualification evidence and independence checks before the updated software can be released.
- **Who experiences:** Functional-safety engineers and assessors, BMS and charging software engineers, supplier and OEM safety teams in their respective roles, and validation engineers.
- **Root cause:** High ASIL; complex software; limited freedom-from-interference evidence; tooling burden.
- **Contributing factors:** Supplier/OEM safety responsibility split; certification cost.
- **Technical limitations:** FFI on shared hardware; diagnostic coverage; fault injection.
- **Human skill limitations:** Freedom-from-interference evidence, diagnostic coverage, fault injection and tool qualification for ASIL-C and ASIL-D software require specialist functional-safety expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Tool qualification burden is recorded in Problem and Root cause, while shared-hardware freedom-from-interference evidence and fault-injection tooling remain technical limits.
- **Process limitations:** Safety assessment cycles; documentation burden.
- **Frequency/severity:** Pervasive; cost/schedule driver.
- **Time/cost impact:** TODO(author): quantify safety-case maintenance cost; this record identifies functional safety as a pervasive cost and schedule driver under Frequency/severity and poses maintenance cost in Unanswered questions, with no figure asserted.
- **Downstream effects:** Safety reassessment slows software-change velocity for BMS and charging functions, as recorded under Why insufficient, because every change requires renewed evidence.
- **Existing solutions:** ISO 26262 processes, safety monitors, diverse software.
- **Why insufficient:** Cost; slow change velocity; tool qualification.
- **Potential improvements:** Automate evidence collection, which Automation feasibility already identifies, and strengthen freedom-from-interference evidence named as limited in Root cause, so tool qualification and reassessment reuse validated artifacts rather than manual rebuilds.
- **Automation feasibility:** Low–Medium (evidence collection).
- **AI applicability:** Low (assistive only).
- **Human approval:** Mandatory.
- **Evidence/sources:** [W2-004](W2_autosar_middleware.md#w2-004), [W2-018](W2_autosar_middleware.md#w2-018), [W4-011](W4_toolchain_standards.md#w4-011), [W4-012](W4_toolchain_standards.md#w4-012); ISO 26262.
- **Confidence:** High.
- **Unanswered questions:** Safety-case maintenance cost for BMS? FFI evidence sufficiency?

<a id="g4-025" name="g4-025"></a>
### G4-025 — Cybersecurity of charging interfaces

- **Domain:** Charging / cybersecurity
- **Lifecycle stage:** Design, validation, field operation
- **Problem:** Charging interfaces (Plug & Charge, OCPP, EVSE) are attack surfaces: certificate spoofing, session hijacking, grid manipulation, firmware tampering; ISO/SAE 21434 and UNECE R155 require security engineering across supply chain.
- **Scenario:** A security engineer tests a connected charging interface while an older charge point in the installed base still needs patching. Certificate spoofing, session hijacking, grid manipulation and firmware tampering are the attack paths the design must withstand.
- **Who experiences:** Cybersecurity engineers, vehicle and charge-point software engineers, security validation and incident-response engineers, and grid and vehicle users exposed to a successful attack.
- **Root cause:** Connected charging; multi-party trust; legacy EVSE security; OTA attack surface.
- **Contributing factors:** Supply-chain security maturity; vulnerability disclosure; patching of installed base.
- **Technical limitations:** TLS/PKI complexity; secure boot; intrusion detection.
- **Human skill limitations:** Supply-chain security maturity gaps and TLS, PKI, secure-boot and intrusion-detection complexity require charging cybersecurity expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Security-testing coverage and incident response are still process limits, and intrusion detection sits alongside TLS and PKI complexity under Technical limitations, constraining security test and monitoring tooling.
- **Process limitations:** Security testing coverage; incident response.
- **Frequency/severity:** Emerging but high impact (grid/vehicle safety).
- **Time/cost impact:** TODO(author): quantify security-testing and installed-base patching effort and incident cost; this record describes threat impact as emerging and high, with no quantified figure asserted.
- **Downstream effects:** A successful attack can affect grid and vehicle safety, recorded as high impact under Frequency/severity, through the spoofing, hijacking, manipulation and tampering paths in Problem.
- **Existing solutions:** ISO/SAE 21434, UNECE R155/R156, TLS, secure boot, HSM.
- **Why insufficient:** Installed base; supply-chain gaps; evolving threats.
- **Potential improvements:** Close supply-chain maturity and vulnerability-disclosure gaps named in Contributing factors, extend security-testing coverage named in Process limitations, and make installed-base patching routine enough for evolving threats. This addresses the installed-base and supply-chain limits under Why insufficient.
- **Automation feasibility:** Medium (security testing).
- **AI applicability:** Medium (anomaly detection).
- **Human approval:** Mandatory.
- **Evidence/sources:** [W4-014](W4_toolchain_standards.md#w4-014), [W4-015](W4_toolchain_standards.md#w4-015); ISO/SAE 21434; UNECE R155/R156; Wikipedia ISO 15118 (security concerns).
- **Confidence:** Medium–High.
- **Unanswered questions:** Charging-specific threat model maturity? EVSE patching rate?

<a id="g4-026" name="g4-026"></a>
### G4-026 — Fleet energy management and predictive analytics (cloud)

- **Domain:** Energy management / cloud
- **Lifecycle stage:** Field operation, analytics
- **Problem:** Fleet operators need predictive energy/charging optimization (route, charging schedule, battery health); cloud analytics require data sharing, IP protection, connectivity; value is unproven at scale.
- **Scenario:** A fleet operator uses cloud analytics to plan routes, charging schedules and battery-health interventions across many vehicles. Data silos, connectivity gaps and protection concerns restrict the shared data those predictions need.
- **Who experiences:** Fleet energy managers and operators, cloud analytics and data engineers, vehicle energy-management engineers, and fleet drivers whose routes and schedules follow the predictions.
- **Root cause:** Data silos; privacy/IP barriers; connectivity gaps; lack of standardized data models; OEM data ownership.
- **Contributing factors:** [W5-016](W5_skills_ai.md#w5-016) (data confidentiality); [W5-018](W5_skills_ai.md#w5-018) (datasets scarce).
- **Technical limitations:** Data quality; model transferability; latency.
- **Human skill limitations:** Transferring predictive models across fleets without standardized data models requires fleet-data and governance expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Data quality, model transferability and latency limit analytics tooling, and standardized data models are absent in Root cause.
- **Process limitations:** Data governance agreements.
- **Frequency/severity:** Growing with fleet electrification.
- **Time/cost impact:** TODO(author): quantify measurable fleet energy savings and data-sharing implementation cost; Unanswered questions pose the savings and Problem states that value is unproven at scale, with no figure asserted.
- **Downstream effects:** Predictive value stays fragmented and unproven at scale, as recorded in Problem and Why insufficient, where silos and ownership barriers block the data sharing analytics need.
- **Existing solutions:** OEM cloud platforms, fleet management systems, V2G pilots.
- **Why insufficient:** Fragmented; IP barriers; unproven ROI.
- **Potential improvements:** Adopt standardized data models named as lacking in Root cause and the data-sharing frameworks posed in Unanswered questions, under the governance agreements recorded in Process limitations. This addresses fragmentation, sharing barriers and unproven return on investment under Why insufficient.
- **Automation feasibility:** Medium–High.
- **AI applicability:** High (prediction) but data barriers.
- **Human approval:** For safety/privacy.
- **Evidence/sources:** [W5-016](W5_skills_ai.md#w5-016), [W5-018](W5_skills_ai.md#w5-018); industry fleet reports.
- **Confidence:** Medium.
- **Unanswered questions:** Measurable fleet energy savings? Data-sharing frameworks?

<a id="g4-027" name="g4-027"></a>
### G4-027 — Battery preconditioning and thermal scheduling for fast charge

- **Domain:** Thermal + charging
- **Lifecycle stage:** Design, calibration
- **Problem:** Battery preconditioning (heating/cooling before fast charge) must be triggered early enough; navigation-based triggers are late/unreliable; thermal scheduling across cabin/battery/motor competes for cooling capacity.
- **Scenario:** A driver navigates to a fast charger while the vehicle decides when to heat or cool the battery and how to share cooling among cabin, battery and motor loops. A late navigation-based trigger leaves the battery outside the best fast-charge window.
- **Who experiences:** Thermal and charging engineers, calibration and validation engineers, navigation-linked preconditioning software engineers, and drivers fast charging.
- **Root cause:** Thermal inertia; limited cooling; trigger logic heuristic; multi-loop resource contention.
- **Contributing factors:** Route data quality; ambient; user behavior.
- **Technical limitations:** Cooling capacity limits; real-time scheduling; sensor lag.
- **Human skill limitations:** Heuristic trigger logic and multi-loop cooling arbitration require thermal-scheduling expertise across cabin, battery and motor loops; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Route-data quality, sensor lag and cooling-capacity limits constrain trigger and real-time scheduling tooling, and validation must span climates and chargers.
- **Process limitations:** Validation across climates/chargers.
- **Frequency/severity:** High impact on fast-charge experience.
- **Time/cost impact:** TODO(author): quantify validation effort across climates and chargers and the charging-time benefit of an optimal trigger lead time; Unanswered questions pose optimal lead time, with no figure asserted.
- **Downstream effects:** Fast-charge experience suffers when preconditioning starts too late, recorded as high impact under Frequency/severity and Why insufficient.
- **Existing solutions:** Navigation-based preconditioning, thermal derating, cooling prioritization.
- **Why insufficient:** Triggers too late; resource contention unresolved.
- **Potential improvements:** Use predictive triggering, listed under AI applicability, and define the cooling-resource arbitration policy posed in Unanswered questions, so cabin, battery and motor loops stop competing unresolved at the charger.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (predictive triggering).
- **Human approval:** For safety.
- **Evidence/sources:** General EV fast-charge literature; ISO 15118.
- **Confidence:** Medium.
- **Unanswered questions:** Optimal trigger lead time? Cooling resource arbitration policy?

<a id="g4-028" name="g4-028"></a>
### G4-028 — Energy recuperation and one-pedal driving calibration

- **Domain:** Energy management / drivability
- **Lifecycle stage:** Calibration, validation
- **Problem:** Regenerative braking level calibration (including one-pedal driving) affects energy recovery, drivability, comfort and safety; tuning is subjective and per-variant; high regen can cause motion sickness or instability.
- **Scenario:** A calibration engineer tunes regenerative-braking strength, including one-pedal driving, for a new variant and market. The driver then judges the result through energy recovery, comfort, pedal feel and brake-light behavior.
- **Who experiences:** Energy-management and drivability calibration engineers, validation engineers, and drivers experiencing regenerative braking and one-pedal modes.
- **Root cause:** Driver preference variability; vehicle dynamics; safety constraints; no standard drivability metrics.
- **Contributing factors:** Market differences; regulatory (brake lights); component limits.
- **Technical limitations:** Regen torque limits; brake light activation logic; low-speed behavior.
- **Human skill limitations:** Subjective drivability evaluation across driver-preference variability and market differences requires calibration judgment that this record does not reduce to a metric; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** There are no standard drivability metrics in Root cause, and subjective evaluation multiplied per variant limits objective tuning and regression tooling.
- **Process limitations:** Subjective evaluation; variant multiplication.
- **Frequency/severity:** Affects all EVs; brand differentiation.
- **Time/cost impact:** TODO(author): quantify subjective evaluation effort per variant and market; Unanswered questions pose energy-recovery gain by market, with no figure asserted.
- **Downstream effects:** Excessive regeneration can cause motion sickness or instability, and calibration quality affects recovery, drivability, comfort and safety, as stated in Problem.
- **Existing solutions:** Adjustable regen levels, one-pedal modes, brake light logic.
- **Why insufficient:** Subjective; tuning burden; safety edge cases.
- **Potential improvements:** Create the standard drivability metrics Root cause records as missing and test driver-adaptive regeneration, listed under AI applicability, against safety edge cases. This addresses subjective tuning, variant burden and safety edge cases under Why insufficient.
- **Automation feasibility:** Low–Medium.
- **AI applicability:** Medium (driver-adaptive regen).
- **Human approval:** For safety.
- **Evidence/sources:** General EV drivability literature.
- **Confidence:** Medium.
- **Unanswered questions:** Optimal regen levels by market? Energy recovery gain quantified?

<a id="g4-029" name="g4-029"></a>
### G4-029 — High-voltage battery diagnostics and DTC complexity

- **Domain:** Diagnostics
- **Lifecycle stage:** Design, validation, service
- **Problem:** HV battery diagnostics (DTCs for cells, sensors, contactors, isolation) are complex; fault trees span BMS + charger + thermal; service technicians lack HV expertise; misdiagnosis leads to unnecessary pack replacement.
- **Scenario:** A service technician investigates a high-voltage battery fault using diagnostic trouble codes spanning the battery, charger and thermal systems. Limited data access and scarce high-voltage expertise make misdiagnosis likely, up to unnecessary pack replacement.
- **Who experiences:** Service technicians, high-voltage battery diagnostics engineers, BMS and thermal-system engineers, and vehicle owners facing repair decisions.
- **Root cause:** Complex systems; limited service tooling; safety procedures; data not accessible.
- **Contributing factors:** Supplier/OEM diagnostic boundary; UDS/DoIP access; IP protection.
- **Technical limitations:** DTC granularity; diagnostic coverage; remote diagnostics.
- **Human skill limitations:** Service technicians lack high-voltage expertise and that expertise is described as scarce under Why insufficient, so complex fault trees spanning several systems exceed current service skill coverage.
- **Tool limitations:** Service tooling is limited, diagnostic data are not accessible and trouble-code granularity plus diagnostic coverage constrain fault isolation, as recorded in Root cause and Technical limitations.
- **Process limitations:** Service network training; parts availability.
- **Frequency/severity:** High cost (pack replacement expensive).
- **Time/cost impact:** TODO(author): quantify misdiagnosis rate and unnecessary pack-replacement cost; this record describes pack replacement as expensive and high cost under Frequency/severity and poses both measures in Unanswered questions, with no figure asserted.
- **Downstream effects:** Misdiagnosis leads to unnecessary high-voltage battery pack replacement, as stated in Problem.
- **Existing solutions:** UDS (ISO 14229), DoIP, remote diagnostics, service procedures.
- **Why insufficient:** HV expertise scarce; misdiagnosis common; cost.
- **Potential improvements:** Improve service-tool data access named in Root cause, expand service-network high-voltage training named in Process limitations, and validate the AI-assisted diagnostics identified under Automation feasibility. This addresses scarce expertise, common misdiagnosis and cost under Why insufficient.
- **Automation feasibility:** Medium (AI diagnostics).
- **AI applicability:** Medium.
- **Human approval:** For safety.
- **Evidence/sources:** [W1-007](W1_requirements_system.md#w1-007) interfaces; ISO 14229; UNECE R100.
- **Confidence:** Medium.
- **Unanswered questions:** Misdiagnosis rate? Cost of unnecessary pack replacement?

<a id="g4-030" name="g4-030"></a>
### G4-030 — Thermal runaway propagation containment and software response

- **Domain:** Thermal safety
- **Lifecycle stage:** Design, validation, safety case
- **Problem:** Once thermal runaway initiates, software must trigger containment (cooling, isolation, venting, emergency shutdown) within seconds; propagation speed exceeds control response; hardware/software coordination critical.
- **Scenario:** A thermal-safety engineer validates the response after runaway initiation in a pack test or simulation. Cooling, isolation, venting and emergency shutdown must act within seconds while propagation moves faster than the control response.
- **Who experiences:** Thermal-safety and BMS engineers, functional-safety and validation engineers, and vehicle occupants exposed to fire risk.
- **Root cause:** Fast thermal propagation; limited sensing; actuator response time; containment hardware limits.
- **Contributing factors:** Pack design; cooling capacity; sensor coverage.
- **Technical limitations:** Detection-to-action latency; software determinism; fail-safe design.
- **Human skill limitations:** Coordinating detection, actuation and fail-safe shutdown within seconds for an ASIL-D fire-risk function requires thermal-safety expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Detection-to-action latency, limited sensing and actuator response time limit containment actuation and test tooling, as recorded in Root cause and Technical limitations.
- **Process limitations:** Safety-case validation must evidence software determinism and fail-safe behavior for containment within seconds; cycle time is not separately evidenced in this record - TODO(author): quantify containment validation effort.
- **Frequency/severity:** Severity is ASIL-D with fire risk under Safety impact and propagation can outrun control response in seconds under Problem; containment success frequency is not quantified - TODO(author): quantify initiation rate and containment success rate posed in Unanswered questions.
- **Time/cost impact:** TODO(author): quantify containment validation and hardware-software integration cost; Unanswered questions pose the detection-to-action latency budget, with no quantified figure asserted.
- **Downstream effects:** If propagation exceeds the software response, fire risk materializes despite cooling, isolation, venting and shutdown actions, as recorded in Problem and Safety impact.
- **Safety impact:** ASIL-D; fire risk.
- **Existing solutions:** BMS shutdown, HV isolation, thermal barriers, venting, fire suppression.
- **Why insufficient:** Propagation often faster than response; hardware limits.
- **Potential improvements:** Reduce detection-to-action latency against the budget posed in Unanswered questions and improve the sensor coverage and cooling capacity named in Contributing factors, within the containment-hardware limits recorded under Why insufficient.
- **Automation feasibility:** Low.
- **AI applicability:** Low.
- **Human approval:** Mandatory.
- **Evidence/sources:** Wikipedia BMS (protection, over-temperature); UNECE R100; ISO 6469; Liu et al. 2017.
- **Confidence:** Medium–High.
- **Unanswered questions:** Achievable containment success rate? Detection-to-action latency budget?

<a id="g4-031" name="g4-031"></a>
### G4-031 — Energy/thermal HIL and vECU validation gaps

- **Domain:** Testing/validation
- **Lifecycle stage:** Validation
- **Problem:** HIL/vECU validation of energy and thermal control is limited by plant model fidelity (battery electro-thermal, charger, HVAC); thermal transients are slow (minutes-hours) making HIL tests long; scenario coverage for charging/thermal edge cases is poor.
- **Scenario:** A validation engineer runs an energy and thermal hardware-in-the-loop test whose temperature transients evolve over minutes to hours. Simplified battery, charger and heating, ventilation and air-conditioning plant models drift from the real system and leave charging edge cases uncovered.
- **Who experiences:** Energy and thermal validation engineers, hardware-in-the-loop and vECU test engineers, BMS and charging software engineers, and safety assessors relying on validation confidence.
- **Root cause:** Plant model simplification; long thermal time constants; test time/cost; charger hardware-in-the-loop complexity.
- **Contributing factors:** [W3-010](W3_testing_validation.md#w3-010)/012 (HIL cost/fidelity); [W4-019](W4_toolchain_standards.md#w4-019) (vECU fidelity).
- **Technical limitations:** Battery thermal model accuracy; HVAC model; charger emulation.
- **Human skill limitations:** Building electro-thermal, charger and cabin plant models that stay faithful over long thermal transients requires modeling expertise across those systems; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Plant-model fidelity for battery electro-thermal behavior, cabin conditioning and charger emulation limits hardware-in-the-loop and vECU test tooling, and bench availability further constrains runs.
- **Process limitations:** Test duration; bench availability.
- **Frequency/severity:** Affects validation confidence.
- **Time/cost impact:** TODO(author): quantify test-duration and cost reduction achievable for thermal hardware-in-the-loop runs; this record states thermal transients make tests long and poses duration reduction in Unanswered questions, with no figure asserted.
- **Downstream effects:** Validation confidence is reduced and charging and thermal edge-case coverage remains poor, affecting releases that rely on this evidence, as stated in Problem and Frequency/severity.
- **Existing solutions:** HIL battery emulators, thermal chambers, vECU, scenario libraries.
- **Why insufficient:** Model fidelity gaps; long tests; cost.
- **Potential improvements:** Improve plant-model fidelity for the battery, charger and cabin models named under Technical limitations, expand scenario libraries for charging and thermal edge cases, and shorten long thermal tests as posed in Unanswered questions. This addresses fidelity gaps, long tests and cost under Why insufficient.
- **Automation feasibility:** Medium.
- **AI applicability:** Medium (test optimization).
- **Human approval:** For safety.
- **Evidence/sources:** [W3-001](W3_testing_validation.md#w3-001), [W3-010](W3_testing_validation.md#w3-010), [W3-012](W3_testing_validation.md#w3-012), [W4-019](W4_toolchain_standards.md#w4-019); ASAM XIL.
- **Confidence:** Medium.
- **Unanswered questions:** Thermal HIL test duration reduction? vECU acceptance for BMS?

<a id="g4-032" name="g4-032"></a>
### G4-032 — Charging interoperability testing coverage

- **Domain:** Testing/validation
- **Lifecycle stage:** Validation
- **Problem:** Interoperability testing across vehicle-charger combinations is combinatorially large; conformance tests (ISO 15118-4/5) don't cover timing/edge cases; field failures persist; no shared test data.
- **Scenario:** A validation engineer tests one vehicle against many charger models, because timing and protocol edge cases are not covered by conformance tests. A combination failure then appears in the field even though laboratory testing passed.
- **Who experiences:** Charging interoperability and validation engineers, vehicle and charger software engineers, test engineers running conformance events, and drivers experiencing field failures.
- **Root cause:** Protocol complexity; charger heterogeneity; test cost; no shared interoperability database.
- **Contributing factors:** [W3-036](W3_testing_validation.md#w3-036) (test tool interoperability); [W4-001](W4_toolchain_standards.md#w4-001) (toolchain fragmentation).
- **Technical limitations:** Test automation; charger emulation; field data collection.
- **Human skill limitations:** Combinatorial vehicle-charger coverage across heterogeneous protocols and charger implementations requires interoperability-test expertise; workforce availability is not separately evidenced in this record - TODO(author): verify current skill coverage.
- **Tool limitations:** Test automation, charger emulation and field-data collection are technical limits, and the absence of a shared interoperability database in Root cause prevents reuse of failure evidence across programs.
- **Process limitations:** Cost of testing all combinations.
- **Frequency/severity:** High user impact.
- **Time/cost impact:** TODO(author): quantify comprehensive testing cost across all combinations and field failure rate; Unanswered questions pose both measures, and Process limitations record the cost of testing all combinations, with no figure asserted.
- **Downstream effects:** Field failures persist despite conformance testing, with high user impact recorded under Frequency/severity.
- **Existing solutions:** CharIN interoperability events, conformance tests, OEM/charger lab testing.
- **Why insufficient:** Coverage gaps; no shared failure database.
- **Potential improvements:** Build the shared interoperability database Root cause records as missing, extend testing to timing and edge cases named in Problem, and automate charger emulation and coverage within recorded Automation feasibility. This addresses coverage gaps and the missing shared failure database under Why insufficient.
- **Automation feasibility:** Medium–High.
- **AI applicability:** Medium (failure prediction).
- **Human approval:** For safety.
- **Evidence/sources:** ISO 15118-4/5; CharIN; [W3-036](W3_testing_validation.md#w3-036); [W4-001](W4_toolchain_standards.md#w4-001).
- **Confidence:** Medium.
- **Unanswered questions:** Interoperability failure rate? Cost of comprehensive testing?

---

## 3. Cross-Cutting Observations

1. **Safety vs. performance tension is central**: fast charging, range and longevity pull in different directions; software must arbitrate with limited data and compute.
2. **Thermal is the hidden constraint**: most energy/charging limits are thermally driven; thermal model fidelity and sensing are the bottleneck.
3. **Protocol fragmentation multiplies cost**: ISO 15118 editions, OCPP versions, connector standards create variant explosion in charging software.
4. **PKI/security is immature**: Plug & Charge and OCPP security add complexity and failure modes not yet resolved.
5. **HV safety is ASIL-D and slow to change**: BMS/charging software changes require heavy re-validation; OTA is rare.
6. **Calibration burden is large and manual**: SoC/SoH/thermal models require extensive vehicle-level calibration; variant explosion multiplies effort.
7. **Field data is siloed**: charging failures, battery degradation and thermal events are not shared across OEM/CPO, limiting improvement.
8. **Testing is expensive and incomplete**: thermal time constants and charger heterogeneity make comprehensive validation costly.

---

## 4. Evidence and Source Index (selected)

- Wikipedia: Battery management system (SoC/SoH/balancing/thermal/protection/precharge/contactors/topologies).
- Wikipedia: ISO 15118 (Plug & Charge, PKI, standard parts, security concerns).
- Wikipedia: Open Charge Point Protocol (versions, certification, adoption).
- Pradhan & Chakraborty 2022, Journal of Energy Storage (BMS state estimation).
- Andrea 2010, Battery management systems for large lithium-ion battery packs (Artech House).
- Chen et al. 2016, Applied Thermal Engineering (cooling methods comparison).
- Liu et al. 2017, Energy Conversion and Management (thermal issues review).
- SAE 2020, ISO EV Plug and Charge standard faces security concerns.
- ChargePoint/DigiCert/Eonti 2019, Practical Considerations for ISO 15118 PKI.
- Standards: ISO 15118 (V2G), IEC 61851 (conductive charging), IEC 62196 (connectors), ISO 6469 (EV safety), UNECE R100 (EV safety), ISO 26262, ISO/SAE 21434, UNECE R155/R156, ISO 24089, OCPP/IEC 63584, ISO 14229 (UDS).
- W1–W5 workstream reports (cross-references for timing, AUTOSAR, testing, toolchain, skills/AI).

---

## 5. Unanswered Research Questions (consolidated)

1. What is the achievable SoC/SoH accuracy bound by chemistry, sensor cost and compute?
2. What is the field charging-session failure rate by cause (vehicle/charger/grid)?
3. What is the cost-benefit of active vs. passive cell balancing at scale?
4. Can predictive (route-based) preconditioning measurably reduce fast-charge time?
5. What is the battery degradation cost of V2G cycling?
6. What detection lead time is achievable for thermal runaway, and at what false-positive rate?
7. What is the optimal sensor count/placement for battery thermal management?
8. How much range gain is achievable from predictive vehicle energy management?
9. What is the interoperability failure rate across vehicle-charger combinations?
10. What is the OTA success rate for charging/BMS ECUs, and what blocks wider adoption?
11. What is the cost of unnecessary HV battery pack replacement due to misdiagnosis?
12. What is the cooling resource arbitration policy that maximizes charge speed without degradation?
13. What is the PKI certificate failure rate in Plug & Charge deployments?
14. What is the cost of multi-protocol charging support per vehicle platform?
15. Can vECU evidence be accepted for BMS/charging software validation?

---

## 6. Limitations of This Workstream

- Numerical figures (range loss %, failure rates) are from general/industry sources and are not automotive-specific verified data; many are estimates.
- No direct access to OEM proprietary BMS/charging software or field data; findings rely on standards, published studies, vendor documentation and Wikipedia.
- Tool/vehicle-specific claims reflect vendor positioning; treat as indicative.
- Web search returned no results in this environment; evidence gathered via direct fetch of authoritative sources (Wikipedia, standards references). Some sources are general; automotive-specific quantification is sparse.
- Tier 2 (Verify) depth; Tier 3 (Auditor) would require full pagination of sources, primary interviews and OEM data.
- Problem records are qualitative where quantification is unavailable; no numerical values invented.

---

*End of G4 report.*

---
See also: [CROSS_REFERENCE_INDEX.md](./CROSS_REFERENCE_INDEX.md) | [KNOWLEDGE_INDEX.md](./KNOWLEDGE_INDEX.md)

