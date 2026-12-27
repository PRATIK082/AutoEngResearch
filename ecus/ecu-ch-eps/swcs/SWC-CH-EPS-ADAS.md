# SWC-CH-EPS-ADAS

**Parent ECU:** `ECU-CH-EPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-eps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-eps.md).

### 6.4 `SWC-CH-EPS-ADAS` — LKA / ADAS Torque Arbitration, E2E / SecOC & Diagnostics

**Inputs / outputs and scheduling:** `CA_MRM_SteerReq` (deg), `ADAS_TorqueReq` (Nm), `ADAS_ODD_Valid`, `ADAS_Confidence`, E2E CRC / counter and SecOC MAC / freshness metadata, UDS request from DCM. Outputs `EPS_ADAS_TorqueReq` (Nm), `EPS_ADAS_Active`, `EPS_ADAS_CancelReason`, `EPS_WarnReq`, Dem / SecOC security events. Runnable `RE_AdasArbitrate` at 10 ms *(illustrative)* on Core1, WCET <= 500 us *(illustrative)*; BSW SecOC main functions run at configured periods ([AUTOSAR CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), accessed 2026-12-26).

**Calibration ledger *(illustrative)*:** `ADAS_TORQUE_CAP_NM` = 3.0 Nm, `ADAS_RAMP_NM_PER_S` = 5.0, `HEARTBEAT_MS` = 20 ms, `TIMEOUT_MS` = 100 ms, `DRIVER_OVERRIDE_NM` = 3.5 Nm, `CONFIDENCE_MIN` = 0.70 *(illustrative)*. SOTIF triggering conditions (faded lane markings, split-mu, glare, driver hands-off misuse) are documented per ISO 21448:2022 ([iso.org](https://www.iso.org/standard/77490.html), accessed 2026-12-26).

```mermaid
flowchart LR
  PDU["Direct ADAS safety channel PDU"] --> E2E["E2E Transformer check CRC counter"]
  E2E --> SEC["SecOC MAC and freshness verification"]
  SEC --> ODD["ODD validity and SOTIF confidence gate"]
  ODD --> RAMP["Torque cap and monotonic ramp"]
  RAMP --> OVR["Driver override and hands on gate"]
  OVR --> OUT["EPS_ADAS_TorqueReq to ASSIST"]
  OVR -->|"Cancel"| CN["Cancel reason and yellow warning"]
  E2E -->|"Invalid"| CN
  SEC -->|"MAC or replay fail"| SEV["Security event and DTC"]
  SEV --> CN
  UDS["DCM UDS 0x22 0x29 0x31 0x2E"] --> DIAG["Standstill safing interlock and routine handler"]
  DIAG --> DEM["Dem and calibration hash check"]
  CN --> DEM
```

```mermaid
flowchart TD
  RX["RE_AdasArbitrate 10 ms"] --> E_OK["E2E CRC and counter valid"]
  E_OK -->|"No"| CANCEL["Cancel ADAS torque and report E2E DTC"]
  E_OK -->|"Yes"| S_OK["SecOC MAC and freshness valid"]
  S_OK -->|"No"| SEC_FAIL["Cancel ADAS torque and report security DTC"]
  S_OK -->|"Yes"| HB["Heartbeat within TIMEOUT_MS"]
  HB -->|"No"| CANCEL
  HB -->|"Yes"| ODD["ADAS_ODD_Valid and confidence above CONFIDENCE_MIN"]
  ODD -->|"No"| SOTIF["SOTIF cancellation and driver handover warning"]
  ODD -->|"Yes"| OVR["Driver torque below DRIVER_OVERRIDE_NM"]
  OVR -->|"No"| SOTIF
  OVR -->|"Yes"| CAP["Clamp to ADAS_TORQUE_CAP_NM and ramp at ADAS_RAMP_NM_PER_S"]
  CAP --> SEND["Write EPS_ADAS_TorqueReq and EPS_ADAS_Active"]
  CANCEL --> SEND
  SEC_FAIL --> SEND
  SOTIF --> SEND
```

```mermaid
sequenceDiagram
  participant HPC as ECU-AD-LKA ECU-CH-CA
  participant GW as Gateway and PduR
  participant ADAS as SWC-CH-EPS-ADAS
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant DEM as Dem and DCM
  participant DRV as Driver and cluster
  HPC->>GW: ADAS_TorqueReq with E2E and SecOC MAC
  GW->>ADAS: Secured I PDU on direct channel
  ADAS->>ADAS: E2E check then SecOC freshness and MAC verify
  ADAS->>ADAS: ODD confidence and driver override gates
  ADAS->>ASSIST: Bounded EPS_ADAS_TorqueReq
  ASSIST-->>DRV: Shared assist torque
  Note over HPC,DEM: Fault injection replay of valid MAC with stale freshness
  GW->>ADAS: Replayed Secured I PDU
  ADAS->>DEM: Report security DTC and log event
  ADAS->>ASSIST: Cancel ADAS torque with monotonic ramp out
  ASSIST-->>DRV: Driver only assist and yellow warning
  DRV->>DEM: UDS 0x19 reads security event freeze frame
```

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> E2E_VERIFY : adas_pdu_received
  E2E_VERIFY --> COMM_TIMEOUT : e2e_invalid
  E2E_VERIFY --> SEC_VERIFY : e2e_valid
  SEC_VERIFY --> LATCHED_SECURITY : mac_or_freshness_fail
  SEC_VERIFY --> ADAS_ARMED : authentication_ok
  ADAS_ARMED --> ADAS_ACTIVE : odd_valid_and_driver_supervising
  ADAS_ACTIVE --> OVERRIDE_CANCEL : driver_torque_exceeds_threshold
  ADAS_ACTIVE --> SOTIF_CANCEL : confidence_below_threshold
  ADAS_ACTIVE --> COMM_TIMEOUT : heartbeat_timeout
  OVERRIDE_CANCEL --> ADAS_ARMED : override_cleared_and_odd_valid
  SOTIF_CANCEL --> IDLE : odd_restored
  COMM_TIMEOUT --> IDLE : communication_recovered
  LATCHED_SECURITY --> IDLE : key_cycle_after_diagnostic_clear
```

**Failure modes and DTC / UDS:** E2E CRC / counter / timeout error (`U0121` *(baseline D2 code)*, `C0480` *(illustrative)*), SecOC MAC or freshness failure (`C0481` *(illustrative)*), SOTIF ODD / confidence loss (informational event, not an E/E DTC *(assumption)*), unauthorised `0x2E` / `0x31` access attempt (`0x29` negative response `0x33` SecurityAccessDenied). UDS `0x2A` reads periodic ADAS cancel reason, `0x2C` configures frozen DID buffer *(illustrative)*.

---

## 7. Integrated ECU Mode Management, DTC / UDS Catalogue and Timing View

```mermaid
stateDiagram-v2
  [*] --> POWER_ON
  POWER_ON --> LAMP_CHECK : ignition_on
  LAMP_CHECK --> SELF_TEST : lamps_energised
  SELF_TEST --> NORMAL_ASSIST : static_checks_passed
  SELF_TEST --> MECHANICAL_ONLY : static_check_failed
  NORMAL_ASSIST --> ADAS_SHARED : pdu_authenticated_and_odd_valid
  ADAS_SHARED --> NORMAL_ASSIST : adas_cancelled
  NORMAL_ASSIST --> DEGRADED : single_channel_or_thermal_derate
  DEGRADED --> NORMAL_ASSIST : fault_healed
  DEGRADED --> ASSIST_FADE : fault_confirmed
  ADAS_SHARED --> ASSIST_FADE : safety_monitor_trip
  NORMAL_ASSIST --> ASSIST_FADE : safety_monitor_trip
  ASSIST_FADE --> MECHANICAL_ONLY : fade_complete
  MECHANICAL_ONLY --> SERVICE : diagnostic_session
  SERVICE --> SELF_TEST : key_cycle
  MECHANICAL_ONLY --> [*] : ignition_off
```

```mermaid
sequenceDiagram
  participant BAT as 12 V supply and eFuse
  participant MCU as Lockstep MCU and safety monitor
  participant TORQ as SWC-CH-EPS-TORQ
  participant ASSIST as SWC-CH-EPS-ASSIST
  participant MCTR as SWC-CH-EPS-MCTR
  participant LAMP as Cluster red and yellow telltale
  BAT->>MCU: Ignition on power rail stable
  MCU->>LAMP: Red and yellow lamp on start up bulb check
  MCU->>TORQ: Run static sensor and ADC plausibility check
  TORQ-->>MCU: Static checks passed
  MCU->>LAMP: Lamps off after static verification
  Note over BAT,MCTR: Illustrative 10 ms cycle budget 2 ms MCTR 5 ms TORQ ASSIST 10 ms ADAS
  BAT->>MCU: Cold crank dip to 6 V illustrative
  MCU->>MCTR: Supply below low voltage clamp threshold
  MCTR-->>ASSIST: Reduced EPS_AssistLimit
  ASSIST-->>LAMP: Yellow derate warning
  Note over MCU,LAMP: UN R79 5.3.2.1 no immediate steering angle change
```

| DTC *(illustrative unless noted)* | Owner SWC | Failure mode | Detection / debounce *(illustrative)* | Safe reaction | UDS services |
|---|---|---|---|---|---|
| `C0460` *(baseline D2 code)* | `TORQ` | Torque channel A/B divergence or ADC out of range | 20 ms debounce *(illustrative)* | Single-channel degraded or fail-silent + fade | `0x19`, `0x22`, `0x14` |
| `C0461` | `TORQ` | Angle channel A/B divergence | 20 ms debounce *(illustrative)* | Angle default, ADAS cancel + fade | `0x19`, `0x22` |
| `C0462` | `TORQ` | Zero-point / end-stop learn missing or invalid | Standstill check | Assist limited until learn passes | `0x31`, `0x22` |
| `C0465` | `ASSIST` | Assist torque outside calibrated envelope | 10 ms *(illustrative)* | Monotonic fade-out | `0x19`, `0x22` |
| `C0466` | `ASSIST` | Fade-out path or dual-inverted enable mismatch | Immediate | Independent hardware safing + red warning | `0x19`, `0x22` |
| `C0470` | `MCTR` | Phase current imbalance, shunt fault or desat | Immediate hardware + 5 ms SW confirmation *(illustrative)* | Safing relay open, zero PWM + red warning | `0x19`, `0x22`, `0x14` |
| `C0471` | `MCTR` | Inverter or motor over-temperature | 100 ms *(illustrative)* | Thermal derate then safing at 150 C *(illustrative)* | `0x19`, `0x22` |
| `C0472` | `MCTR` | Safing relay stuck closed / open | Immediate | Latch fault, inhibit assist on next cycle | `0x19`, `0x22` |
| `C0473` | `MCTR` | DC-link undervoltage / overvoltage | 50 ms *(illustrative)* | Assist clamp, no abrupt angle change | `0x19`, `0x22` |
| `U0121` *(baseline D2 code)* | `ADAS` / `ASSIST` | Lost or stale ADAS / VDC torque PDU | 100 ms timeout *(illustrative)* | Cancel ADAS torque, driver assist unaffected | `0x19`, `0x2A` |
| `C0480` | `ADAS` | E2E CRC / counter / alive counter failure | Immediate per PDU | Cancel ADAS torque | `0x19`, `0x22` |
| `C0481` | `ADAS` | SecOC MAC or freshness verification failure | Immediate per PDU | Cancel ADAS torque + security log | `0x19`, `0x22`, `0x29` |

**Warning mapping to UN R79:** red warning for failures impairing the main steering equipment (5.4.2.1.1), yellow for electrically detected defects not requiring the red signal (5.4.2.1.2), with symbol J 04 / ISO 2575:2000 where a symbol is used (5.4.2.1.3), and start-up illumination plus static self-test before extinguishing (5.4.2.1.4) ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). For variants using full-power steering with electrical energy storage, the energy management system and figure-of-eight endurance provisions of UN R79 5.3.3.3–5.3.3.6 and the Supplement 8 proposal on electrical storage state assessment apply ([UNECE ECE-TRANS-WP.29-2025-62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26).

---

## Reality Cross-Check

- **UN R79 failure behaviour is explicit and constrains the safe state.** Paragraph 5.3.2.1 requires no immediate change in steering angle when the engine stops or a part of the power-assisted transmission fails, and paragraph 5.3.1.3 permits a change in average steering ratio only if UN R79 6.2.6 steering effort is not exceeded; paragraph 5.4.1.1 requires a clear driver warning for non-mechanical faults ([EUR-Lex 2025/3](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26). This validates the monotonic assist fade-out and rules out abrupt torque cut as a safe state. Full-power-steering variants face stricter energy-storage endurance (24 / 25 figure-of-eight manoeuvres at 10 km/h, 40 m loops) and an energy-management warning regime under 5.3.3 and proposed Supplement 8 ([UNECE R079r5e](https://unece.org/sites/default/files/2024-04/R079r5e.pdf), [WP.29 2025-62e](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf), accessed 2026-12-26).
- **ASIL D is a published HARA outcome for EPS, not merely a catalogue label.** A column-drive EPS analysis rates unintended steering assist as ASIL D and derives a fault-tolerant interval from hazard testing ([IEEE SysCon 2013](https://doi.org/10.1109/syscon.2013.6549952), accessed 2026-12-26); the public generic steer-by-wire assessment assigns ASIL D to unintended self-steering, insufficient yaw, loss of lateral control and intermittent driver response, with 81 functional safety requirements and 145 candidate DTCs ([NHTSA DOT HS 812 576](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf), accessed 2026-12-26). The four-SWC partition and DTC set in this dossier are a derived superset, not a production certification claim.
- **ISO 21448 SOTIF is mandatory for the ADAS channel, not covered by ISO 26262.** ISO 21448:2022 addresses hazards from functional insufficiencies without E/E faults — including perception limitations, triggering conditions, reasonably foreseeable misuse and mode confusion — and explicitly excludes faults handled by ISO 26262 and cybersecurity threats ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26). Hence `REQ-EPS-FUN-002` and `SWC-CH-EPS-ADAS` include ODD/confidence cancellation and driver-override gates in addition to E2E / SecOC.
- **AUTOSAR CP R24-11 mechanisms map directly to the architecture.** The E2E Transformer is invoked by the RTE and invokes the E2E Library, which supports protection mechanisms adequate up to ASIL D; the specification warns that a receiving SWC ignoring E2E transformer return codes may consume corrupted data ([AUTOSAR CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR CP SWS E2E Transformer](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), accessed 2026-12-26). SecOC integrates at PduR, uses MAC and optional freshness values, and relies on CSM and key/counter management ([AUTOSAR CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR FO PRS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26). E2E and SecOC are complementary: E2E detects random communication faults, SecOC detects forgery and replay.
- **Placement and catalogue reality.** The 153-ID catalogue treats `ECU-CH-EPS` as a dedicated `SAFETY-ISLAND` / `EDGE` item on an AURIX TC4x-class MCU ([master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), accessed 2026-12-26). Production vehicles commonly integrate EPS assist electronics with the column assembly while keeping the mechanical column fallback; hosting ASIL-D EPS on a shared ZCU would require certified hardware isolation and independent supply, which is why gate G2 fails for the primary path. The optional comfort-only co-hosting in G2 is a future architecture option, not a production claim.
- **Open calibration and evidence gaps.** FTTI (20 ms), assist fade ramp (200 ms), sensor divergence tolerances (0.8 Nm / 6 deg), debounce (20 ms), current and thermal limits (80 A / 105 C / 150 C), bus bitrates, E2E profile IDs, SecOC freshness resynchronisation, ADAS torque cap (3.0 Nm) and driver override threshold (3.5 Nm) are *(illustrative)* / *(assumption)* pending OEM HARA, FMEDA/DFA, sensor characterisation, vehicle network simulation, HIL timing measurement, thermal bench and regional type approval. The DTC numbers other than the baseline `C0460` / `U0121` are illustrative pending OEM J2012 allocation, and the SWE.4 defensive patterns are design guidance, not production-certified code.

---

## References

1. ISO 26262-3:2018 — Road vehicles, functional safety, Part 3: Concept phase (item definition, HARA, safety goals) — [iso.org](https://www.iso.org/standard/68385.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-3-2018.pdf) — accessed 2026-12-26.
2. ISO 26262-4:2018 — Product development at the system level (TSR, technical safety concept, system architectural design) — [iso.org](https://www.iso.org/standard/68386.html), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-4-2018.pdf) — accessed 2026-12-26.
3. ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5 Table 1 decomposition, Clause 7 dependent failures) — [iso.org](https://www.iso.org/standard/68391.html) — accessed 2026-12-26.
4. IEEE SysCon 2013 — ISO26262 application to electric steering development with a focus on Hazard Analysis (unintended steering assist ASIL-D, fault-tolerant interval) — [doi.org](https://doi.org/10.1109/syscon.2013.6549952) — accessed 2026-12-26.
5. NHTSA / Volpe DOT HS 812 576 (2018) — Functional Safety Assessment of a Generic Steer-by-Wire Steering System With Active Steering and Four-Wheel Steering Features (ASIL D safety goals, 81 FSRs, 145 candidate DTCs) — [nhtsa.gov PDF](https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf) — accessed 2026-12-26.
6. UN Regulation No. 79 — Uniform provisions concerning the approval of vehicles with regard to steering equipment [2025/3], paragraphs 5.3.1–5.4.3 and Annex 6 — [EUR-Lex](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), [EUR-Lex PDF](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng/pdf), [UNECE R079r5e](https://unece.org/sites/default/files/2024-04/R079r5e.pdf), [R079r5am6e](https://unece.org/sites/default/files/2025-03/R079r5am6e.pdf) — accessed 2026-12-26.
7. UNECE WP.29 ECE-TRANS/WP.29/2025/62 — Proposal for Supplement 8 to the 04 series of UN R79 (electrical storage energy management and warning signals) — [unece.org PDF](https://unece.org/sites/default/files/2025-04/ECE-TRANS-WP.29-2025-62e.pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Road vehicles, Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html), [preview PDF](https://cdn.standards.iteh.ai/samples/77490/d9843a45e11947e0aa79aaf2f00b65a8/ISO-21448-2022.pdf), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+21448-2022.pdf) — accessed 2026-12-26.
9. AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library and Specification of Module E2E Transformer — [E2ELibrary PDF](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [E2ETransformer PDF](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf), [FO RS E2E](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_E2E.pdf) — accessed 2026-12-26.
10. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication, FO PRS SecOC, SWS RTE and TR Methodology — [CP SWS SecOC](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [FO PRS SecOC](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), [SWS RTE](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), [TR Methodology](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) — accessed 2026-12-26.
11. UNECE R156 — Uniform provisions concerning the approval of vehicles with regard to software updates (SUMS) — [unece.org PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
13. Repository baselines — [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [D2 V-Model derivation](../domains/02-chassis-braking-dynamics.md), [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) — accessed 2026-12-26.
