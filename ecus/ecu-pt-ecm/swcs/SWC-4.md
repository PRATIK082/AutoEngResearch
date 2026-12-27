# SWC-4

**Parent ECU:** `ECU-PT-ECM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-ecm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-ecm.md).

### 5.4 SWC-4 `EcmSafeSup_SW` — Safety Supervisor and Fuel-Cut Gate

**Role / ASIL:** ASIL-D *(illustrative)*, independent of `AirPathTorq_SW` and `InjIgnCtl_SW` to avoid common-cause loss of torque estimation. Computes an independent air-mass/torque plausibility bound, holds dual-inverted fuel-enable storage, gates the hardware window watchdog and drives the fail-safe fuel/spark cut. Domain trace: `E2E_Guard_SW` / torque supervision in [D1 domain](../domains/01-powertrain-propulsion.md) §4.

#### Block architecture

```mermaid
flowchart TD
  subgraph INPUTS4["Independent inputs"]
    SENS["Dedicated MAP and rpm acquisition"]
    CMD["E2E checked VCU torque command"]
    EST["Torque estimate from AirPathTorq_SW"]
    WD["WdgM and hardware watchdog"]
  end
  subgraph SWC4["EcmSafeSup_SW ASIL-D partition"]
    E2ECHK["E2ECheck_Run CRC counter and freshness"]
    INDEP["IndepTorq_Run conservative air mass bound"]
    CMP["Compare_Run divergence and debounce"]
    GATECTL["GateCtl_Run dual inverted fuel enable"]
    WDGCTL["WdgCtl_Run conditional watchdog service"]
    FAULT["FaultReact_Run limp or fuel cut and Dem"]
  end
  SENS --> INDEP
  CMD --> E2ECHK
  EST --> CMP
  INDEP --> CMP
  E2ECHK --> CMP
  CMP --> GATECTL
  GATECTL --> WDGCTL
  CMP --> FAULT
  GATECTL -->|"fuel_en and fuel_en_inv mismatch"| HWCUT["Hardware fuel and spark cut"]
  WDGCTL -->|"No valid service"| HWCUT
  FAULT --> DEM["Dem enhanced event and NvM log"]
  GATECTL -->|"Dual inverted valid"| INJ["InjIgnCtl_SW actuator gate"]
```

#### Sequence diagram

```mermaid
sequenceDiagram
  participant RTE as "RTE and E2E Transformer"
  participant SUP as "EcmSafeSup_SW"
  participant AIR as "AirPathTorq_SW"
  participant HW as "Power stage and window watchdog"
  participant DEM as "Dem and NvM"
  RTE->>SUP: VCU torque command with E2E CRC and counter
  SUP->>SUP: Verify CRC counter and freshness
  AIR->>SUP: Estimated indicated torque
  SUP->>SUP: Compute independent conservative torque bound
  SUP->>SUP: Compare estimates and check dual inverted storage
  SUP->>HW: Write fuel_en and fuel_en_inv and service watchdog
  Note over RTE,HW: Inject counter freeze and torque estimate divergence
  RTE->>SUP: Stale torque command
  SUP->>HW: Revoke both fuel enables and stop watchdog service
  HW-->>SUP: Hardware fuel and spark cut confirmation
  SUP->>DEM: Report enhanced DTC and security or safety log
```

#### State machine

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "MONITORING" as MONITORING
  state "LIMP_REQUEST" as LIMP_REQUEST
  state "FUEL_CUT" as FUEL_CUT
  state "WDG_RESET" as WDG_RESET
  [*] --> ARMED: Secure boot and independent supply OK
  ARMED --> MONITORING: Dual inverted storage initialised consistently
  MONITORING --> LIMP_REQUEST: Non-critical divergence or auxiliary loss
  LIMP_REQUEST --> MONITORING: Divergence cleared and reset
  MONITORING --> FUEL_CUT: E2E loss or enable mismatch or watchdog fault
  LIMP_REQUEST --> FUEL_CUT: Fault escalates
  FUEL_CUT --> WDG_RESET: Watchdog expires with service withheld
  FUEL_CUT --> ARMED: IG_OFF and fault conditions cleared
  WDG_RESET --> ARMED: Boot self test and safe state verified
```

#### Inputs / outputs

| Direction | Name | Source / sink | Unit / encoding | Protection |
|---|---|---|---|---|
| IN | Independent MAP, rpm | Dedicated ADC/GTIM path | kPa, rpm | Range + independent supply reference |
| IN | `PT_VCU_TorqueCmd` | RTE E2E Transformer | Nm + CRC + counter | E2E Library + SecOC |
| IN | Estimated indicated torque | `AirPathTorq_SW` | Nm | Divergence threshold |
| OUT | `fuel_en`, `fuel_en_inv`, `spark_en` | `InjIgnCtl_SW` and hardware gate | Dual inverted booleans | Hardware agreement check |
| OUT | Watchdog service trigger, safe-state status | WdgM, Dcm, VCU | Boolean / enum | Service only when no active safety fault |

#### Scheduling *(illustrative)*

| Runnable / task | Trigger | Period | Priority | ASIL | Max WCET |
|---|---|---|---|---|---|
| `E2ECheck_Run` | COM receive + 5 ms task | 5 ms | Highest bounded | ASIL-D | 0.1 ms |
| `IndepTorq_Run` / `Compare_Run` | 10 ms task | 10 ms | High | ASIL-D | 0.3 ms |
| `GateCtl_Run` | Angle pre-arm + 10 ms task | Per event / 10 ms | Highest bounded | ASIL-D | 0.08 ms |
| `FaultReact_Run` | Fault interrupt | Immediate | Highest bounded | ASIL-D | 0.1 ms |

#### Calibration parameters *(all illustrative)*

| Parameter | Meaning | Typical value *(illustrative)* | Safety bound |
|---|---|---|---|
| `E2ETimeout_ms` | Stale command detection | 10 ms | Below FTTI 20 ms |
| `TorqDivergenceMax_pct` | Supervisor vs estimator tolerance | 10 percent *(illustrative)* | Exceedance starts debounce |
| `FuelCutDebounce_ms` | Divergence debounce | 20 ms *(illustrative)* | Zero for enable mismatch |
| `LimpTorqueCap_pct` | Limp-home torque ceiling | 40-60 percent *(illustrative)* | OEM HARA to confirm |

#### Failure modes and DTC / UDS / J1979

| Failure mode | Detection | Safe reaction | DTC | UDS / Dem handling |
|---|---|---|---|---|
| E2E CRC/counter failure or timeout | E2E Library status | Fuel/spark cut or limp | `U0100` *(illustrative)* | `0x19 0x02` network DTC, `0x19 0x04` snapshot |
| `fuel_en` / `fuel_en_inv` disagreement | Hardware and software read-back | Immediate hardware cut and WDG no-service | `P1Axx` enhanced *(illustrative)* | `0x19 0x06` extended data |
| Independent torque estimate divergence | `Compare_Run` with debounce | Limp cap then fuel cut | `P1Axx` enhanced *(illustrative)* | Dem event with DFC, NvM safety log |
| Watchdog service fault / CPU hang | Window watchdog expiry | Hardware reset into `ARMED` safe state | `U0100` / vendor-specific *(illustrative)* | NvM reset-reason DID via `0x22` |

---

## 6. Consolidated DTC / UDS / SAE J1979 Interface Matrix

| Service protocol | Service / subfunction | `ECU-PT-ECM` use | Standard anchor (accessed 2026-12-26) |
|---|---|---|---|
| UDS | `0x10` DiagnosticSessionControl | Default / extended / programming session; unlock diagnostic functions | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x11` ECUReset | Controlled reset after safe-state verification | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x14` ClearDiagnosticInformation | Clear non-permanent DTCs; OBD permanent DTC cleared only after monitor pass | [ISO 14229-1](https://www.iso.org/standard/72439.html), [UN R154 Annex C5 §3.6](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) |
| UDS | `0x19 0x01/0x02/0x04/0x06/0x14/0x15` | DTC count, status mask, snapshot, extended data, fault detection counter, permanent status | [ISO 14229-1](https://www.iso.org/standard/72439.html), [Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) |
| UDS | `0x22` / `0x2E` Read/WriteDataByIdentifier | VIN/calibration ID, air-mass and torque DIDs; signed calibration writes with speed interlock | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x27` / `0x29` SecurityAccess / Authentication | Seed-key and certificate-based unlock for calibration and routines | [CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| UDS | `0x31` RoutineControl | Injector/coil bench test, misfire self-test, OTA dependency check, only with engine stopped and HV de-energised where hybrid | [ISO 14229-1](https://www.iso.org/standard/72439.html) |
| SAE J1979 / ISO 15031-5 | `$01` PID `$00` / `$01` and live PIDs | Supported PID bitmap, DTC count and MIL status, live lambda/air mass/rpm | [SAE J1979_202505](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes), [ISO 15031-5](https://www.iso.org/standard/66368.html) |
| SAE J1979 / ISO 15031-5 | `$03`, `$04`, `$07`, `$0A` | Confirmed DTCs, clear, pending DTCs, permanent DTCs | [ISO 15031-5](https://www.iso.org/standard/66368.html) |
| OBD DTC catalogue | `P0300`, `P0101`, `P0325`, `P0420`, `U0100` *(illustrative selections)* | Mapped via SAE J2012-DA to Dem OBD group `0x33` | [Dem SWS R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [SAE J1979_202505](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes) |

---

## Reality Cross-Check

**Production reality**

- Modern combustion and hybrid powertrains commonly consolidate engine and transmission control into a single powertrain controller (`ECU-PT-PCM` in the catalogue) or integrate fuel injection into the engine ECU; a standalone `ECU-PT-ECM` plus standalone `ECU-PT-FIC` is a valid but not universal split. `REQ-ECM-CFG-002` prevents duplicate torque authority in merged variants.
- Real engine ECUs are `EDGE-LOCAL` and crank-synchronous: angle-based interrupts and direct injector/coil drivers are not migratable to a zone controller or central HPC without losing deterministic ignition timing. This confirms `G1`/`G5`.
- AUTOSAR CP R24-11 is real and current in the release line; DCM explicitly handles both UDS and SAE J1979 with protocol prioritisation so legislated emission requests win over enhanced diagnostics, Dem added `FunctionalGroupIdentifier 0x33` (OBD), and E2E Library profiles are documented for use up to ASIL D while placing responsibility for profile adequacy on the system designer ([CP R24-11 Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf), [E2E Library SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26).
- UN R154 Annex C5 §3.3.3.2.1 specifies concrete misfire monitoring cadence (200 revolutions / 5 percent catalyst protection; 1,000 revolutions / 1 percent emission threshold) and §3.5.2 rejects strategies averaging more than 10 driving cycles for MI activation; UN R83 adds IUPR statistical reporting ([UN R154](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf), [UN R83](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf), accessed 2026-12-26).

**Contradictions and scope limits**

- `ECU-PT-ECM` does not exist in `VAR-CEV-001` (pure BEV). Claiming OBD readiness or combustion PIDs on that variant would be false; `REQ-ECM-CFG-001`/`004` require compile-time exclusion.
- UN R154/83 OBD and IUPR apply to combustion and hybrid variants only; they are not valid acceptance criteria for pure BEV. Conversely, UN R180 battery durability is owned by `ECU-PT-BMS`, not `ECM`.
- Treating `ObdEmDiag_SW` as ASIL-D contradicts typical partitioning: OBD monitors are QM/legislated and must not share scheduling or memory partitions with ASIL-D fuel/spark control (`REQ-ECM-SAF-005`).
- ISO 14229-1:2020 has been withdrawn and replaced by ISO 14229-1:2026 ([ISO catalogue](https://www.iso.org/standard/72439.html), accessed 2026-12-26); service semantics used here are stable, but conformance test plans must target the revision mandated by the programme.
- AUTOSAR CP R24-11 Dcm does not support UDS `0x84` SecuredDataTransmission and has no multi-channel Dcm instance per ECU; authentication beyond `0x27`/`0x29` must be designed inside this constraint ([DCM SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), accessed 2026-12-26).

**Illustrative assumptions requiring evidence**

- ASIL-D assignment, 20 ms FTTI, 10 ms E2E timeout, 20 ms debounce, 10 percent torque divergence, 40 percent limp cap, 2-10 ms CAN FD and 20-100 ms LIN cycles, 8-15 W power, -40 to +105 deg C ambient, 2 MB Flash / 256 KB RAM and all calibration numeric ranges are *(illustrative)* or *(assumption)*, not OEM-confirmed.
- `EcmSafeSup_SW` assumes an independent sensor/reference path and supply that survive a single-point failure of `AirPathTorq_SW`; this requires hardware FMEA and fault-injection proof at `STP-ECM-002`.
- SecOC key provisioning, HSM key hierarchy and OTA anti-rollback counters assume D8 infrastructure and are not specified here.
- Specific DTC numbers (`P0101`, `P0300`, `P0420`, `U0100`, `P1Axx`) are illustrative representatives mapped to SAE J2012-DA; the final OEM DTC matrix and FTB assignment are open.

**Calibration and verification gaps (open ledger)**

1. OEM HARA/FTA to confirm `SG-ECM-001` ASIL, FTTI split across `ECM`, `VCU`/`HCU` and injector driver hardware trip.
2. Air-charge volumetric efficiency, torque model and friction-torque calibration across altitude, fuel quality, ageing and EGR dilution.
3. Injector peak/hold, rail-pressure compensation, spark/knock maps and catalyst-thermal protection curves per engine family.
4. Misfire masking windows for rough roads, shifts, cold start and stop-start restarts inside the UN R154 monitoring region; cylinder-specific vs. aggregate DTC policy.
5. Catalyst and O2 monitor ageing thresholds, IUPR numerator/denominator triggers and permanent-DTC clearing policy under UN R83.
6. Limp-home torque caps, cylinder deactivation strategy and driver-warning timing for each fault class.
7. E2E profile selection and SecOC freshness window with network-wide bit-error and gateway latency analysis (AUTOSAR E2E Library explicitly assigns profile adequacy proof to the user).
8. UDS DID/RID allocation, security-level policy (`0x27`/`0x29`), speed/temperature interlocks and XCP calibration authentication.
9. Cold-crank hold-up capacitance, quiescent-current allocation under zone eFuse budget, and under-hood thermal soak margin.
10. Zonal auxiliary heartbeat and passive-safe timing for `ECU-PT-TC`, `ECU-PT-EGR`, `ECU-PT-SCR`, `ECU-PT-AEX` and `ECU-PT-FUEL`.

---

## References

1. ISO 26262-6:2018 — Road vehicles, Functional safety, Part 6: Product development at the software level (SSR, architectural design principles, unit and integration verification), [iso.org/standard/68388.html](https://www.iso.org/standard/68388.html) — accessed 2026-12-26.
2. AUTOSAR CP R24-11 — Classic Platform Release Overview (DCM/Authentication 0x29, Dem OBD group 0x33, E2E Profile 76, J1939 safety handler), [AUTOSAR_CP_TR_ReleaseOverview.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_ReleaseOverview.pdf) — accessed 2026-12-26.
3. AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem, UDS and SAE J1979 path, OBD functional group), [AUTOSAR_CP_SWS_DiagnosticEventManager.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) — accessed 2026-12-26.
4. AUTOSAR CP R24-11 — Specification of Diagnostic Communication Manager (protocol prioritisation, service limits), [AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) — accessed 2026-12-26.
5. AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library (ASIL-D capability, profiles, E2E Transformer), [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) — accessed 2026-12-26.
6. AUTOSAR Foundation R24-11 — Requirements on Diagnostics (parallel OBD and UDS processing, ISO 14229-2), [AUTOSAR_FO_RS_Diagnostics.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Diagnostics.pdf) — accessed 2026-12-26.
7. SAE J1979_202505 — E/E Diagnostic Test Modes (SAE J1979 / ISO 15031-5 set, J1979-DA and J2012-DA), [sae.org/standards/j1979_202505-e-e-diagnostic-test-modes](https://www.sae.org/standards/j1979_202505-e-e-diagnostic-test-modes) — accessed 2026-12-26.
8. ISO 15031-5:2015 — Emissions-related diagnostic services (Service $01 PID $00/$01, $03, $04, $07, $0A), [iso.org/standard/66368.html](https://www.iso.org/standard/66368.html) — accessed 2026-12-26.
9. ISO 14229-1:2020 — Unified diagnostic services, Application layer (withdrawn, superseded by ISO 14229-1:2026; UDS service catalogue), [iso.org/standard/72439.html](https://www.iso.org/standard/72439.html) — accessed 2026-12-26.
10. UNECE UN Regulation No. 154, Revision 3 Amendment 1 — WLTP and Annex C5 OBD (misfire windows, MI modes, DTC storage), [R154r3am1E_0.pdf](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) — accessed 2026-12-26.
11. UNECE UN Regulation No. 154, Revision 2 Amendment 2 — OBD definitions and Annex C5 monitoring requirements, [R154r2am2e.pdf](https://unece.org/sites/default/files/2025-05/R154r2am2e.pdf) — accessed 2026-12-26.
12. UNECE UN Regulation No. 83 — Criteria emissions, OBD and in-use performance requirements (IUPR), [R083r5am17e.pdf](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) — accessed 2026-12-26.
13. ISO/SAE 21434:2021 — Road vehicles, Cybersecurity engineering, [iso.org/standard/70918.html](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
