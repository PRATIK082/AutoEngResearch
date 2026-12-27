# ECU-PT-SSS Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-sss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-sss.md).

## 3. Mandatory Requirement Types (8 Groups, 31 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Every row traces to canonical D1 IDs in [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) and to gap ledger `G-01`, `G-06`, `G-11`, `G-14`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-FUN-001` | `SYS.2` / `SWE.1` | `ECU-PT-SSS` shall permit `AUTO_STOP` only when standstill, brake applied, gear/clutch safe, hood/door closed, supply/SOC above guard and no active ASIL-D propulsion or HV fault | Prevents stall in traffic or loss of assist systems | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `REQ-PT-FUN-007`; `ECU-PT-SSS`, `ECU-PT-ECM` | `ITP-SSS-001`, `ATP-SSS-001` | `UC-SSS-01` |
| `REQ-PT-SSS-FUN-002` | `SWE.1` | `ECU-PT-SSS` shall execute dual-channel starter activation and supervise combustion confirmation from `ECU-PT-ECM` within calibrated crank timeout *(illustrative)* | Reliable restart on driver demand is safety-relevant for braking/steering assist and egress | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-ECM`, `ECU-PT-HCU` | `UTP-SSS-001`, `ITP-SSS-002` | `UC-SSS-02`, `UC-SSS-05` |
| `REQ-PT-SSS-FUN-003` | `SYS.2` | `ECU-PT-SSS` shall coordinate fuel-cut, ignition and torque-intervention handshake with `ECU-PT-ECM` and `ECU-PT-VCU`, abating stop when pedal or stability demand appears | Single torque authority remains with `VCU`/`ECM` | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-007`; `ECU-PT-VCU` | `ITP-SSS-001`, `STP-SSS-001` | `UC-SSS-01`, `UC-SSS-03` |
| `REQ-PT-SSS-FUN-004` | `SWE.1` | Where merged into `ECU-PT-ECM` or `ECU-PT-HCU`, SSS SWCs shall execute in a dedicated ASIL-B(D) FFI partition with the same crank-guarantee interface | Variant merge must not dilute safety allocation (`REQ-PT-CFG-005`) | ASIL-D / QM *(illustrative)* / P1 | `REQ-PT-SAF-007`; `REQ-PT-CFG-005` | `STP-SSS-003`, `ITP-SSS-003` | `UC-SSS-01` |

### 3.2 Performance / timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-PERF-001` | `SYS.2` | Crank-inhibit reaction on gear/speed/brake guard violation shall complete within 20 ms *(illustrative)* on the local hard-wired enable path, independent of CAN FD load | Unintended crank while moving must be bounded by FTTI | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-001`; `ECU-PT-SSS` | `STP-SSS-001`, `ITP-SSS-002` | `UC-SSS-03` |
| `REQ-PT-SSS-PERF-002` | `SYS.2` | Safety-related SSS runnables shall execute at 10 ms *(illustrative)* with WCET below 40 percent of period *(illustrative)* | Bounded execution under cranking EMI and supply dip | ASIL-D *(illustrative)* / P1 | `REQ-PT-PERF-006`; `ECU-PT-SSS` | `UTP-SSS-002`, `ITP-SSS-003` | `UC-SSS-02` |
| `REQ-PT-SSS-PERF-003` | `SWE.3` | Starter crank timeout shall be calibrated *(illustrative 1.5–3 s)* with a starter thermal cool-down counter preventing repeated cranks beyond calibrated attempts | Protects starter and battery while guaranteeing bounded recovery | ASIL-B *(illustrative)* / P1 | `REQ-PT-FUN-006`; `ECU-PT-SSS` | `UTP-SSS-002` | `UC-SSS-05` |
| `REQ-PT-SSS-PERF-004` | `SYS.2` | `SSS_CrankState` and `SSS_StopRequest` CAN FD PDUs shall cycle at 10 ms *(illustrative)* with 20 ms timeout *(illustrative)* before `ECM`/`VCU` assume no-start safe state | Bounded staleness of restart state across ECUs | ASIL-D *(illustrative)* / P0 | `REQ-PT-PERF-002`; `ECU-PT-ECM`, `ECU-PT-VCU` | `STP-SSS-001`, `ITP-SSS-001` | `UC-SSS-02` |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-SAF-001` | `SYS.1` | Safety Goal `SG-PT-SSS-001`: unintended starter engagement in gear or above standstill shall be prevented; single-fault tolerance on dual-channel crank enable *(illustrative pending OEM HARA)* | ISO 26262-3 goal-derived ASIL (G-01); hazard includes unexpected engine torque and vehicle lurch | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-001`; `ECU-PT-SSS`, `ECU-PT-VCU` | `ATP-SSS-002`, `STP-SSS-002` | `UC-SSS-03` |
| `REQ-PT-SSS-SAF-002` | `SYS.1` | Safety Goal `SG-PT-SSS-002`: valid driver restart demand shall not be lost indefinitely due to a single SSS fault; defined fallback is `LIMP_HOME` with engine running or crank abort warning *(illustrative)* | Loss of restart on demand can leave brake/vacuum and steering assist depleted | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-008`; `ECU-PT-SSS`, `ECU-PT-ECM` | `ATP-SSS-002`, `STP-SSS-002` | `UC-SSS-05` |
| `REQ-PT-SSS-SAF-003` | `SWE.1` | SSR `SSR-PT-SSS-01`: dual-channel speed, gear, brake and supply inputs shall pass E2E CRC/counter/timeout and inverse-slope plausibility before enabling crank | Detects stuck-at and corrupted guard inputs | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-003`, `REQ-PT-SAF-005`; `ECU-PT-SSS` | `UTP-SSS-001`, `ITP-SSS-001` | `UC-SSS-03` |
| `REQ-PT-SSS-SAF-004` | `SWE.3` | Starter enable shall use dual-inverted storage with independent relay read-back and WdgM alive/logical supervision in ASIL-D runnables | Detects welded relay and stuck enable word | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-006`; `ECU-PT-SSS` | `UTP-SSS-003`, `ITP-SSS-002` | `UC-SSS-02`, `UC-SSS-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / SecOC)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-SEC-001` | `SYS.2` | SSS shall perform HSM-backed authenticated secure boot and reject unsigned crank-guard calibration or OTA images | UN R155 CSMS and UN R156 SUMS | SEC P0 | `REQ-PT-SEC-001`; `ECU-PT-SSS` | `STP-SSS-004`, `ITP-SSS-003` | `UC-SSS-06` |
| `REQ-PT-SSS-SEC-002` | `SWE.2` | `SSS_CrankState`, `SSS_StopRequest`, `VehicleSpeed` and `GearState` CAN FD frames shall carry SecOC MAC and freshness value; replayed frames shall be fail-silent rejected | Prevents spoofed standstill/gear state causing unintended crank or start denial | SEC P0 | `REQ-PT-SEC-002`; `ECU-PT-SSS`, `ECU-PT-VCU` | `STP-SSS-004`, `ITP-SSS-003` | `UC-SSS-03` |
| `REQ-PT-SSS-SEC-003` | `SWE.2` | Calibration writes (`0x2E`) and crank-actuator test routines (`0x31`) shall require `0x29` Authentication (preferred) or `0x27` SecurityAccess, with security-event logging | ISO 14229-1:2026 retains both services as distinct mechanisms | SEC P0 | `REQ-PT-SEC-003`; `ECU-PT-SSS` | `ITP-SSS-004`, `UTP-SSS-003` | `UC-SSS-06` |
| `REQ-PT-SSS-SEC-004` | `SYS.2` | Calibration and OTA activation shall be inhibited in `CRANKING`, `READY` or `HV_PRECHARGE` *(assumption)*; failed signature or A/B activation shall roll back to last known-good slot | UN R156 safe state and anti-rollback | SEC P0 | `REQ-PT-SEC-005`; `ECU-PT-SSS` | `STP-SSS-004` | `UC-SSS-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoCAN / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-DIA-001` | `SWE.1` | SSS shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over UDSonCAN with DoIP routing via `ECU-NW-CGW` | Workshop access to crank history and guards | QM / P1 | `REQ-PT-DIA-001`; `ECU-PT-SSS` | `ITP-SSS-004` | `UC-SSS-06` |
| `REQ-PT-SSS-DIA-002` | `SWE.1` | Expose DID `0xF190` VIN, `0xF18C` boot SW ID, `0xF4S1` stop/start inhibit reasons bitfield and `0xF4S2` starter thermal counter *(illustrative DID allocation)* | Serviceability of intermittent no-start complaints | QM / P1 | `REQ-PT-DIA-002`; `ECU-PT-SSS` | `ITP-SSS-004` | `UC-SSS-05`, `UC-SSS-06` |
| `REQ-PT-SSS-DIA-003` | `SWE.1` | RID `0x0306` starter relay functional test shall execute only with engine off, gear neutral and `0x29` Authentication or `0x27` SecurityAccess passed *(illustrative RID)* | Prevents unintended crank during workshop test | ASIL-D *(illustrative)* / P0 | `REQ-PT-DIA-003`; `ECU-PT-SSS` | `ITP-SSS-004`, `STP-SSS-002` | `UC-SSS-06` |
| `REQ-PT-SSS-DIA-004` | `SYS.2` | DTCs `P0617` starter relay circuit high, `P0618` starter relay circuit low, `P251B` engine stop/start inhibit and `U0100` lost comm with `ECM` shall store freeze frame with supply voltage, gear, speed, crank attempts and E2E counter | Field root-cause analysis of no-start and unintended-crank events | ASIL-D/QM *(illustrative)* / P1 | `REQ-PT-DIA-005`; `REQ-PT-DIA-006`; `ECU-PT-SSS` | `ITP-SSS-004` | `UC-SSS-02`, `UC-SSS-05` |

### 3.6 Configuration / variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-CFG-001` | `DOM` / `SYS.1` | `VAR-CVAN-001` shall select 12 V conventional starter and `VAR-PSUV-001` shall select 48 V BSG crank; `VAR-CEV-001` shall disable all SSS SWCs | Variant topology follows [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-001`..`003`; `REQ-PT-CFG-005` | `ATP-SSS-001`, `STP-SSS-003` | `UC-SSS-01`, `UC-SSS-02` |
| `REQ-PT-SSS-CFG-002` | `SYS.2` | Signed configuration shall bind starter topology, crank voltage guard, crank timeout and starter thermal coefficients at secure boot; 48 V BSG power stage shall be described as low-voltage MOS, never SiC (`G-06`) | Prevents wrong crank profile and hardware-claim drift | ASIL-D *(illustrative)* / P0 | `G-06`; `REQ-PT-CFG-006` | `STP-SSS-003`, `ITP-SSS-003` | `UC-SSS-02`, `UC-SSS-06` |
| `REQ-PT-SSS-CFG-003` | `SWE.2` | When SSS is merged into `ECM` or `HCU`, variant configuration shall select the partition ID and crank-guarantee interface; dual standalone plus merged activation shall be inhibited | Enforces `REQ-PT-CFG-005` no duplicated crank authority | ASIL-D *(illustrative)* / P0 | `REQ-PT-CFG-005`; `ECU-PT-ECM`, `ECU-PT-HCU` | `STP-SSS-003`, `ITP-SSS-003` | `UC-SSS-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-IF-001` | `SWE.2` | `SSS_CrankState` on PT-CAN FD shall carry crank-request, crank-active, combustion-confirmed and abort-reason bits, little-endian, E2E Profile 11 (short) or Profile 4 (extended) with SecOC MAC | Deterministic crank state shared with `ECM`/`VCU`/`HCU` | ASIL-D *(illustrative)* / P0 | `REQ-PT-IF-001`; `ECU-PT-ECM`, `ECU-PT-VCU` | `ITP-SSS-001`, `UTP-SSS-001` | `UC-SSS-02` |
| `REQ-PT-SSS-IF-002` | `SWE.2` | Starter relay or 48 V BSG crank-enable command shall use dual-channel hard-wired lines with independent relay contact read-back plus CAN FD diagnostic mirror | Safety actuator path independent of bus arbitration | ASIL-D *(illustrative)* / P0 | `REQ-PT-FUN-006`; `ECU-PT-ECM` | `STP-SSS-002`, `ITP-SSS-002` | `UC-SSS-03` |
| `REQ-PT-SSS-IF-003` | `SWE.2` | `VehicleSpeed_kph`, `GearState`, `BrakePedal_Pct`, `SupplyVoltage_V` and `ECM_CombustionOk` inputs shall be E2E checked with CRC and live counter before guard evaluation | Protects guard inputs against corruption | ASIL-D *(illustrative)* / P0 | `REQ-PT-SAF-005`; `ECU-CH-ESC`, `ECU-PT-ECM` | `ITP-SSS-001` | `UC-SSS-03` |
| `REQ-PT-SSS-IF-004` | `SYS.2` | **G-11 prohibition:** no SOME/IP service shall carry `SSS_CrankState`, crank-enable, stop-request or torque-intervention signals; HPC SOME/IP may carry advisory `DriveModeState` only | Ethernet is supervisory only; safety crank loop stays CP/CAN FD and hard-wired | ASIL-D / SEC / P0 | `G-11`; `REQ-PT-IF-006` | `STP-SSS-004`, `ITP-SSS-003` | `UC-SSS-03` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PT-SSS-ENV-001` | `HWE` | SSS electronics shall satisfy UN R10 EMC immunity/emissions and ISO 16750-1:2023 / ISO 16750-2:2023 electrical loads including crank dip, load dump and reverse polarity *(standard scope; levels by OEM)* | Starter solenoid and ignition switching generate severe transients | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-002`, `REQ-PT-ENV-003` | `STP-SSS-002`, `ATP-SSS-003` | `UC-SSS-04` |
| `REQ-PT-SSS-ENV-002` | `HWE` | SSS shall remain operational during `PWR-LV-CRITICAL` cold-crank dip with hold-up capacitance down to 6 V *(illustrative)* and shall inhibit auto-stop below 12 V crank guard *(illustrative)* | Prevents relay chatter and no-start during low supply | ASIL-D *(illustrative)* / P0 | `REQ-PT-ENV-005`; `ECU-EN-EFUSE`, `ECU-EN-PWR` | `STP-SSS-002`, `ITP-SSS-002` | `UC-SSS-04`, `UC-PT-11` |
| `REQ-PT-SSS-ENV-003` | `HWE` | Under-hood SSS module shall meet 105 deg C ambient class *(illustrative)* and LV 124 electrical/environmental classes with starter-thermal derate | Cranking heat soak and cyclic duty | ASIL-D *(illustrative)* / P1 | `REQ-PT-ENV-001`, `REQ-PT-ENV-003` | `STP-SSS-002` | `UC-SSS-05` |
| `REQ-PT-SSS-ENV-004` | `HWE` | Standby current shall align with µA-class SBC standby *(assumption, G-14)* and contribute to the <= 25 mA aggregate D1 quiescent target *(illustrative)* | Fleet parked-energy budget | QM / P2 | `REQ-PT-ENV-004`; `G-14` | `ATP-SSS-003`, `STP-SSS-002` | `UC-PT-11` |

---
