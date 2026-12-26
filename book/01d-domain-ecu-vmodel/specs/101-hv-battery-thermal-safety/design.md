<!-- Implements: REQ-HV-FUN-001, REQ-HV-FUN-002, REQ-HV-FUN-003, REQ-HV-FUN-004, REQ-HV-FUN-005, REQ-HV-FUN-006, REQ-HV-FUN-007, REQ-HV-PERF-001, REQ-HV-PERF-002, REQ-HV-PERF-003, REQ-HV-PERF-004, REQ-HV-SAF-001, REQ-HV-SAF-002, REQ-HV-SAF-003, REQ-HV-SAF-004, REQ-HV-SAF-005, REQ-HV-SAF-006, REQ-HV-SEC-001, REQ-HV-SEC-002, REQ-HV-SEC-003, REQ-HV-SEC-004, REQ-HV-DIA-001, REQ-HV-DIA-002, REQ-HV-DIA-003, REQ-HV-DIA-004, REQ-HV-DIA-005, REQ-HV-CFG-001, REQ-HV-CFG-002, REQ-HV-CFG-003, REQ-HV-IF-001, REQ-HV-IF-002, REQ-HV-IF-003, REQ-HV-IF-004, REQ-HV-IF-005, REQ-HV-ENV-001, REQ-HV-ENV-002, REQ-HV-ENV-003, REQ-HV-ENV-004, MOD-HV-001, MOD-HV-002, MOD-HV-003, MOD-HV-004, MOD-HV-005, MOD-HV-006, ARCH-HV-001, ARCH-HV-002 -->

# Design: HV Battery Thermal-Runaway Detection, Isolation and Controlled Propulsion Derate

**Feature Branch**: `research/domain-ecu-vmodel-deep-research`  
**Date**: 2026-12-26  
**Status**: Approved  
**V-Model Levels**: SWE.2 (software architecture) · SWE.3 (module design) · SWE.4 (code-level design)  
**Spec**: [specification.md](./specification.md) · **Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md) · **Trace**: [traceability-matrix.md](./traceability-matrix.md) · **Level chain**: [level-chain.md](./level-chain.md)

**Design invariants:**
1. No safety-relevant actuation passes through `HPC-CENTRAL` or `ZCU-*`; the local ASIL-D edge loop (`ECU-PT-BMS`, `ECU-PT-HV-JB`, `ECU-PT-MCU`, `ECU-SY-SAFE`) is authoritative (G1/G4).
2. Gate-driver disable precedes contactor separation, and active discharge is confirmed before Service/READY is permitted again (ISO 6469-3:2021 clause 6.3.4).
3. `ECU-SY-SAFE` provides an independent supply, clock and hard-wired shutdown channel; the decomposition `ASIL B(D) + ASIL B(D)` is *(illustrative)* per ISO 26262-9:2018 Table 1 and requires dependent failure analysis (clause 5.4.3) plus hardware metrics at parent ASIL D (clause 5.4.5) [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26.
4. Driver warning occurs at confirmation or reliably identified propagation with a ≥5-minute egress margin per UN R100 05 series paragraphs 6.15.1 and 6.15.3.4 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng), accessed 2026-12-26.
5. UDS `0x29` PKI Authentication is preferred and coexists with legacy `0x27` SecurityAccess per AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559` / `SWS_Dcm_00252`, with Dem-to-FiM inhibition `SWS_Dem_00029` [Dcm SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), accessed 2026-12-26; [Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), accessed 2026-12-26.

---

## 1. SWE.2 Block Architecture

Six AUTOSAR Classic/Adaptive SWCs and one independent supervisor partition implement the feature. CAN FD carries E2E/SecOC safety signals at the edge; Automotive Ethernet SOME/IP carries supervision, arbitration and diagnostics to `HPC-CENTRAL` and `ZCU-*`.

### Diagram 1 — Block architecture (`flowchart TD`)

```mermaid
flowchart TD
    CMU["ECU-PT-CMU Cell monitor slaves"] -->|"IsoSPI cell V and T"| BMS["ECU-PT-BMS ASIL-D master"]
    BMS --> PREC["SWC-HV-PRECURSOR MOD-HV-001"]
    PREC --> DER["SWC-HV-DERATE MOD-HV-002"]
    DER -->|"E2E torque ceiling"| VCU["ECU-PT-VCU Torque arbitration"]
    DER -->|"E2E torque ceiling"| MCU["ECU-PT-MCU Traction inverter"]
    DER -->|"Regen inhibit"| TSUP["ECU-EN-TSUP Thermal supervisor"]
    TSUP -->|"Coolant priority"| BTH["ECU-EN-BTHERM Battery loop"]
    BTH -->|"Pump max duty"| COOLP["ECU-EN-COOLP Pump and valve"]
    TSUP -->|"PTC shed"| CTH["ECU-EN-CTHERM Cabin PTC"]
    TSUP -->|"SOME IP heat request"| HPC["HPC-CENTRAL Orchestration"]
    PREC -->|"Contactor demand"| JB["ECU-PT-HV-JB Contactors and HVIL"]
    SAFE["ECU-SY-SAFE Independent supervisor"] -->|"Hardwired gate off and contactor cut"| JB
    SAFE -->|"Hardwired gate off"| MCU
    SAFE -->|"Critical rail hold"| DCDC["ECU-EN-DCDC HV to LV"]
    PREC -->|"Hardwired event"| SAFE
    JB -->|"Dual inverted feedback"| BMS
    JB -->|"Dual inverted feedback"| SAFE
    DER -->|"Regen zero"| BBW["ECU-CH-BBW Friction fill"]
    BBW -->|"E2E brake torque"| MCU
    HPC -->|"Warning command"| ZCU["ZCU-FL FR RL RR"]
    ZCU -->|"Tell tale and chime"| IC["ECU-IF-IC Driver warning"]
    TSUP -->|"Charge abort"| CCM["ECU-EN-CCM Charge port"]
    BMS --> DEM["ECU-SY-DEM Dem and FiM"]
    DEM --> DCM["ECU-SY-DCM UDS 0x29 0x27"]
    DCM --> HSM["ECU-SY-HSM PKI keys"]
    DCM --> DIAG["ECU-NW-DIAG DoIP router"]
    DEM --> EDR["ECU-SY-EDR Forensic latch"]
```

**SWC interface summary (SWE.2):**

| SWC | Host / ASIL | Provided ports | Consumed ports | BSW dependencies |
|---|---|---|---|---|
| `SWC-HV-PRECURSOR` (`MOD-HV-001`) | `ECU-PT-BMS` / ASIL-D | `Tr_Severity`, `Tr_Confirm`, `Iso_OhmPerV`, `Dem_EventReq` | `CellTemp_Max`, `CellTemp_RiseRate`, `CellV_Min`, `Iso_Raw`, `Cfg_CRC_OK`, `Hvil_State` | RTE, E2E_P01, Dem, FiM, Csm |
| `SWC-HV-DERATE` (`MOD-HV-002`) | `ECU-PT-BMS` / ASIL-D | `Torque_Ceiling`, `Derate_Step`, `Regen_Inhibit`, `Warn_Req` | `Tr_Severity`, `Tr_Confirm`, `Veh_Speed`, `Brake_Demand`, `Cfg_Table` | RTE, E2E_P01, SecOC, Dem |
| `SWC-HV-CONTACTOR-SEQ` (`MOD-HV-003`) | `ECU-PT-HV-JB` + `ECU-SY-SAFE` / `ASIL B(D)` each *(illustrative)* | `Gate_Off_Req`, `Contactor Cmd`, `Active_Discharge`, `Safe_State` | `Tr_Confirm`, `Safe_Cut_Hardwire`, `Hvil_State`, `Contactor_Fbk_A`, `Contactor_Fbk_B`, `DcLink_V` | MCAL DIO, WdgM, Dem |
| `SWC-HV-THM-ARB` (`MOD-HV-004`) | `ECU-EN-TSUP` / `ECU-EN-BTHERM` / ASIL-D battery, ASIL-B cabin | `Pump_Max_Req`, `Coolant_Priority`, `Ptc_Shed_Req`, `Charge_Limit` | `Tr_Severity`, `T_Cell_Max`, `T_Coolant`, `Pump_Stall`, `Cabin_Demand` | RTE, SOME/IP, E2E, Dem, FiM |
| `SWC-HV-BRAKE-FILL` (`MOD-HV-005`) | `ECU-CH-BBW` / ASIL-D | `Friction_Comp_Req`, `Brake_Blend_Status` | `Regen_Inhibit`, `Brake_Demand`, `Veh_Speed`, `E2E_Status` | RTE, E2E_P01, Dem |
| `SWC-HV-DIAG-AUTH` (`MOD-HV-006`) | `ECU-SY-DCM` + `ECU-SY-HSM` / ASIL-B / SEC | `Auth_Role`, `Diag_Permit`, `Lockout_Release`, `Edr_Record` | `UDS_Req`, `Cert_Chain`, `Seed_Key_Legacy`, `Standstill`, `Voltage_OK` | Dcm, Dem, FiM, KeyM, Csm, EDR |

---

## 2. SWE.3 Signal and Power Sequence

Command precedence: `ECU-SY-SAFE` hard-wired cut > `ECU-PT-HV-JB` local contactor interlock > `ECU-PT-BMS` precursor/derate > `ECU-EN-TSUP` thermal arbitration > `HPC-CENTRAL` warning coordination. No `HPC-CENTRAL` service call can relax any of the first four.

### Diagram 2 — Signal and power sequence (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant CMU as "ECU-PT-CMU"
    participant BMS as "ECU-PT-BMS"
    participant SAFE as "ECU-SY-SAFE"
    participant TSUP as "ECU-EN-TSUP"
    participant MCU as "ECU-PT-MCU"
    participant JB as "ECU-PT-HV-JB"
    participant BBW as "ECU-CH-BBW"
    participant HPC as "HPC-CENTRAL"
    participant IC as "ECU-IF-IC"
    CMU->>BMS: "Cell temperature and rise rate"
    BMS->>BMS: "Corroborate temperature voltage and isolation"
    BMS->>TSUP: "Maximum battery cooling request"
    TSUP->>TSUP: "Shed cabin PTC and command pump max"
    BMS->>MCU: "E2E torque ceiling step to zero"
    BMS->>BBW: "Regen inhibit and friction fill request"
    BMS->>SAFE: "Independent event line asserted"
    BMS->>JB: "Contactor open demand"
    SAFE->>MCU: "Hardwired gate driver disable"
    SAFE->>JB: "Hardwired emergency cut"
    Note over MCU,JB: "Gate off before contactor separation"
    JB->>JB: "Open main contactors and active discharge"
    JB-->>BMS: "Dual inverted contactor feedback and DC link voltage"
    BMS->>HPC: "Thermal event and warning demand"
    HPC->>IC: "Visual and audible warning with lamp check"
    BMS->>BMS: "Latch Dem event and EDR freeze frame"
```

---

## 3. SWE.3 Thermal-Runaway State Machine

State transitions are evaluated in a 2 ms cyclic task *(illustrative)* with debounce counters *(illustrative)*; any transition into `HV_ISOLATE` is latched until an authenticated service release with documented preconditions *(assumption)*.

### Diagram 3 — Thermal runaway state machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> HV_NORMAL
    HV_NORMAL --> HV_MONITOR : "Cell data valid and drive active"
    HV_MONITOR --> HV_DERATE : "Precursor severity level one"
    HV_DERATE --> HV_MONITOR : "Severity clears with hysteresis"
    HV_DERATE --> HV_PRECURSOR : "Rise rate or multi cell criterion"
    HV_PRECURSOR --> HV_ISOLATE : "Two independent channels confirm"
    HV_PRECURSOR --> HV_NORMAL : "Plausibility fault only and no confirmation"
    HV_ISOLATE --> HV_COOLDOWN : "Gates off contactors open discharge done"
    HV_COOLDOWN --> HV_LOCKOUT : "Event latched in Dem and EDR"
    HV_LOCKOUT --> HV_DIAG : "Authenticated service release and standstill"
    HV_DIAG --> HV_NORMAL : "Calibration CRC valid and self test pass"
    HV_ISOLATE --> HV_LOCKOUT : "Supervisor hardwired cut without BMS"
    HV_NORMAL --> [*]
```

**Fail-safe logic per state:**

| State | Torque / charging | Cooling | Contactors | Warning | Dem / FiM |
|---|---|---|---|---|---|
| `HV_NORMAL` | BMS envelope normal | Demand-based | Closed when HVIL and isolation OK | Lamp check only | No inhibit |
| `HV_MONITOR` | Envelope continuously checked | Demand-based | Closed | None | Monitor only |
| `HV_DERATE` | Monotonic ceiling reduction | Battery loop priority raised | Closed unless ceiling reaches zero | Precursor advisory *(assumption)* | `DTC-HV-TR-PRECURSOR` *(illustrative)* |
| `HV_PRECURSOR` | Zero torque demand ramp | Maximum pump duty and PTC shed | Gate-off prepared | Warning pre-armed | FiM regen inhibit |
| `HV_ISOLATE` | Zero torque and regen zero | Maximum cooling sustained | Gate off then open then active discharge | Full warning and pull-over advisory | `DTC-HV-TR-CONFIRMED` *(illustrative)* |
| `HV_COOLDOWN` | Propulsion inhibited | Cooling until calibrated safe temperature *(illustrative)* | Open and locked out | Warning latched | Freeze-frame retained |
| `HV_LOCKOUT` | Charging and propulsion inhibited | Off or minimum safe monitoring *(assumption)* | Open | Warning acknowledged only via authenticated service | `ECU-SY-EDR` record |
| `HV_DIAG` | Inhibited except authenticated routine test | Service-controlled | Open unless routine authorised | Maintained | Release gated by `0x29` role |

---

## 4. SWE.3 Contactor Sequencing

Contactor sequencing implements `REQ-HV-FUN-007` and `REQ-HV-PERF-004` with gate-off first, a calibrated guard interval *(illustrative: >= 5 ms)*, main positive and negative separation, active discharge and dual-inverted feedback verification. Negative contactor is commanded open no later than positive contactor *(assumption pending HV topology)*; ISO 6469-3:2021 clause 6.3.4 de-energization limits apply after discharge.

### Diagram 4 — Contactor sequencing (`sequenceDiagram`)

```mermaid
sequenceDiagram
    participant BMS as "ECU-PT-BMS"
    participant SAFE as "ECU-SY-SAFE"
    participant JB as "ECU-PT-HV-JB"
    participant MCU as "ECU-PT-MCU"
    participant DCDC as "ECU-EN-DCDC"
    BMS->>MCU: "Gate disable request E2E"
    BMS->>SAFE: "Independent event line asserted"
    SAFE->>MCU: "Hardwired gate disable"
    SAFE->>DCDC: "Hardwired converter disable"
    MCU-->>JB: "Gate off confirmed or timeout"
    Note over JB: "Guard interval before contactor open"
    JB->>JB: "Open main negative then main positive"
    JB->>MCU: "Active discharge enable"
    MCU->>JB: "DC link voltage below safe threshold"
    JB-->>BMS: "Feedback A and feedback B both OPEN"
    JB-->>SAFE: "Feedback A and feedback B both OPEN"
    alt "Feedback channels disagree or welded contact"
        JB->>BMS: "DTC HV CONTACTOR STUCK"
        BMS->>SAFE: "Escalate secondary pyro or redundant cut if fitted"
    end
```

### Diagram 5 — Contactor state machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> CT_OPEN
    CT_OPEN --> CT_PRECHARGE : "HVIL closed and isolation OK and BMS permit"
    CT_PRECHARGE --> CT_CLOSED : "DC link reaches 5 tau criterion"
    CT_PRECHARGE --> CT_OPEN : "Precharge timeout or isolation low"
    CT_CLOSED --> CT_GATE_OFF : "Thermal event or drive off"
    CT_GATE_OFF --> CT_OPENING : "Guard interval elapsed and gates off"
    CT_OPENING --> CT_DISCHARGE : "Main contactors open confirmed"
    CT_DISCHARGE --> CT_OPEN : "DC link within ISO 6469-3 limit"
    CT_OPENING --> CT_WELDED_CHECK : "Feedback mismatch or contactor stuck"
    CT_WELDED_CHECK --> CT_LOCKOUT : "Lockout and Dem event"
    CT_LOCKOUT --> CT_OPEN : "Authenticated service release"
```

---

## 5. SWE.3 Diagnostic Routing and `0x29` / `0x27` Coexistence

AUTOSAR CP R24-11 Dcm supports both `0x29` Authentication (PKI certificate sub-functions: `deAuthenticate`, `verifyCertificateUnidirectional`, `verifyCertificateBidirectional`, `proofOfOwnership`, `authenticationConfiguration`; `SWS_Dcm_01559`) and legacy `0x27` SecurityAccess (`SWS_Dcm_00252`) concurrently. Role bits from the certificate are ANDed with the per-service role bitmap (`SWS_Dcm_01522`); unauthorised requests return NRC `0x33` or the configured generic authentication NRC (`SWS_Dcm_01560`), with `0x36` / `0x37` for legacy attempt and delay limits (`SWS_Dcm_01349`, `SWS_Dcm_01350`). Dem notifies FiM via `FiM_DemTriggerOnEventStatus` (`SWS_Dem_00029`) to inhibit propulsion, regen and cabin PTC entities.

### Diagram 6 — Diagnostic routing (`flowchart TD`)

```mermaid
flowchart TD
    TST["Workshop tester DoIP or DoCAN"] --> ROUTER["ECU-NW-DIAG Routing activation"]
    ROUTER --> DCM["ECU-SY-DCM Session and SID dispatch"]
    DCM --> READ{"Read-only service 0x19 0x22 0x3E"}
    READ -->|"yes"| DEM["ECU-SY-DEM DTC and freeze frame"]
    DCM --> PRIV{"Privileged 0x2E 0x2F 0x31 0x10 0x02"}
    PRIV -->|"no"| RESP["Positive response and P2 timing"]
    PRIV -->|"yes"| AUTH{"0x29 PKI authentication role"}
    AUTH -->|"valid role"| HSM["ECU-SY-HSM Certificate and key check"]
    AUTH -->|"legacy tool"| SEC27{"0x27 SecurityAccess seed and key"}
    SEC27 -->|"valid key"| GATE["Standstill and voltage gates"]
    HSM --> GATE
    GATE -->|"pass"| ACT["Permit write or routine or release"]
    GATE -->|"fail"| NRC["NRC 0x33 0x34 0x35 0x36 0x37 or generic NRC"]
    ACT --> FIM["Dem and FiM inhibition update"]
    FIM --> EDR["ECU-SY-EDR Tamper evident event record"]
    LOCK["ECU-PT-BMS Lockout latch"] --> EDR
    LOCK -->|"Cannot be cleared by diagnostic without role"| DCM
```

**Diagnostic security rules:**
- `0x29` is preferred for PKI-based, time-limited, vehicle-bound roles; `0x27` is retained only for backward-compatible service tools and is subject to attempt counters and delay timers *(assumption)*.
- DoIP base transport provides no authentication or encryption; TLS on port 3496 is an explicit *(assumption)* to be confirmed at vehicle type level, consistent with ISO 13400-2:2025 [ISO](https://www.iso.org/standard/87961.html), accessed 2026-12-26.
- ISO 15118-20 charging abort authentication is a separate external TLS 1.3 mutual-X.509 channel with EVCC as TLS client `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf), accessed 2026-12-26; it never authorises in-vehicle UDS privileged services.

---

## 6. SWE.3 Fallback and Degraded Modes

### Diagram 7 — Fallback decision flowchart (`flowchart TD`)

```mermaid
flowchart TD
    EV["Thermal event or supervision fault"] --> E2E{"E2E and SecOC valid on safety CAN FD"}
    E2E -->|"no"| SAFE_DEF["Substitute safe default zero torque and hold last valid isolation"]
    E2E -->|"yes"| SUP{"ECU-SY-SAFE heartbeat and independent supply OK"}
    SUP -->|"no"| LOCAL["ECU-PT-HV-JB local hardware cut on HVIL and isolation loss"]
    SUP -->|"yes"| ZONE{"ZCU heartbeat 3 misses in 60 ms"}
    ZONE -->|"lost"| ZLOCAL["Zone safety island keeps local contactor and tell tale path"]
    ZONE -->|"ok"| HPCCHK{"HPC SOME IP supervision available"}
    HPCCHK -->|"no"| EDGE["Local ASIL-D edge loop completes derate and isolation"]
    HPCCHK -->|"yes"| COORD["Coordinate warning cooling and friction fill"]
    SAFE_DEF --> ISO["Gate off contactor open active discharge"]
    LOCAL --> ISO
    ZLOCAL --> ISO
    EDGE --> ISO
    COORD --> ISO
    ISO --> WARN{"Warning output available"}
    WARN -->|"no"| AUD["Fallback chime via ZCU local pin and EDR degraded warning flag"]
    WARN -->|"yes"| VIS["Cluster tell tale and audible chime per UN R100 5.2.3"]
    ISO --> DEM["Dem event and FiM inhibition"]
```

Zone debounce *(illustrative: 3 misses / 60 ms)*, local fallback supply hold time *(illustrative)* and degraded chime hardware pin mapping *(assumption)* require OEM HARA and electrical design calibration.

---

## 7. Working Concept — Seven-Step Flow

### Diagram 8 — Working concept seven-step flow (`flowchart TD`)

```mermaid
flowchart TD
    S1["Step 1 Acquire per cell temperature voltage and isolation"]
    S2["Step 2 Validate CRC debounce and sensor plausibility"]
    S3["Step 3 Compute precursor severity and corroborate two channels"]
    S4["Step 4 Request maximum battery cooling and shed cabin PTC"]
    S5["Step 5 Step torque to zero and coordinate friction fill"]
    S6["Step 6 Disable gates then open contactors and discharge DC link"]
    S7["Step 7 Warn driver latch Dem FiM and EDR evidence"]
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> S3
```

**Narrative:** `ECU-PT-CMU` streams per-cell temperature and voltage to `ECU-PT-BMS` over the cell-monitor daisy-chain while `ECU-PT-HV-JB` reports isolation resistance and HVIL state `REQ-HV-IF-002`, `REQ-HV-IF-003`. `SWC-HV-PRECURSOR` validates CRC and plausibility, computes graded severity and corroborates at least two independent channels before latching confirmation `REQ-HV-FUN-001`..`003`. `SWC-HV-THM-ARB` escalates the battery cooling loop to maximum flow, sheds `ECU-EN-CTHERM` PTC and updates the charge ceiling `REQ-HV-FUN-006`. `SWC-HV-DERATE` steps propulsion torque monotonically to zero and commands regen inhibition while `SWC-HV-BRAKE-FILL` in `ECU-CH-BBW` covers deceleration with friction torque `REQ-HV-FUN-004`, `REQ-HV-FUN-005`, `REQ-HV-SAF-004`. `SWC-HV-CONTACTOR-SEQ` then enforces gate-off before contactor separation and active discharge via `ECU-PT-HV-JB` and `ECU-SY-SAFE` `REQ-HV-FUN-007`, `REQ-HV-SAF-003`. `HPC-CENTRAL` and `ZCU-*` present the visual and audible warning with ≥5-minute egress margin `REQ-HV-PERF-003`, `REQ-HV-SAF-005`. Dem, FiM and EDR capture freeze-frame and inhibition state; lockout release requires `0x29` role authentication `REQ-HV-DIA-002`..`005`, `REQ-HV-SEC-002`. If any zone, HPC or communication path is lost, the local ASIL-D loop completes steps 3, 5 and 6 autonomously `REQ-HV-SAF-006`.

---

## 8. SWE.3 Module Design Contracts

| Module | SWC / Host | Runnable and cycle *(illustrative)* | Persistent state | Error codes / Dem output |
|---|---|---|---|---|
| `MOD-HV-001` | `SWC-HV-PRECURSOR` / `ECU-PT-BMS` | `HvPrecursor_Evaluate` @ 2 ms | `severity`, `rise_rate_filter`, `confirm_cnt`, `iso_ohm_per_v`, `latch_flag` | `HV_E_CELL_CRC`, `HV_E_PLAUS`, `HV_E_ISO_LOW`, `DTC-HV-TR-PRECURSOR`, `DTC-HV-TR-CONFIRMED` *(symbolic)* |
| `MOD-HV-002` | `SWC-HV-DERATE` / `ECU-PT-BMS` | `HvDerate_Step` @ 2 ms | `torque_ceiling`, `regen_inhibit`, `derate_step_idx`, `e2e_status` | `HV_E_E2E`, `HV_E_STALE_LIMIT`, `DTC-HV-E2E-LOSS` *(symbolic)* |
| `MOD-HV-003` | `SWC-HV-CONTACTOR-SEQ` / `ECU-PT-HV-JB` + `ECU-SY-SAFE` | `HvContactor_Sequence` @ 2 ms + hardwire ISR | `ct_state`, `guard_cnt`, `fbk_a`, `fbk_b`, `dc_link_v`, `dual_inverted_enable` | `HV_E_WELDED`, `HV_E_HVIL`, `HV_E_DISCH_TIMEOUT`, `DTC-HV-CONTACTOR-STUCK` *(symbolic)* |
| `MOD-HV-004` | `SWC-HV-THM-ARB` / `ECU-EN-TSUP` + `ECU-EN-BTHERM` | `HvThermal_Arbitrate` @ 10 ms | `coolant_priority`, `pump_duty`, `ptc_shed`, `cfg_crc_ok` | `HV_E_PUMP_STALL`, `HV_E_CFG_CRC`, `DTC-HV-COOLP-STALL` *(symbolic)* |
| `MOD-HV-005` | `SWC-HV-BRAKE-FILL` / `ECU-CH-BBW` | `HvBrakeFill_Run` @ 2 ms | `friction_comp`, `blend_ok`, `e2e_status` | `HV_E_BRAKE_BLEND`, `HV_E_E2E` |
| `MOD-HV-006` | `SWC-HV-DIAG-AUTH` / `ECU-SY-DCM` + `ECU-SY-HSM` | `HvDiagAuth_Dispatch` event-driven | `auth_role`, `sec_level`, `attempt_cnt`, `lockout_state` | `NRC 0x33`, `0x35`, `0x36`, `0x37`, generic authentication NRC, `EDR` entry |

---

## 9. SWE.4 Code-Level Guard Snippet (MISRA C / CERT C Oriented)

The following C99-style guard is a specification of the intended safety gate in `MOD-HV-003` (`SWC-HV-CONTACTOR-SEQ`). It uses static allocation, bounded loops, explicit initialisation, dual-inverted 0xAAU / 0x55U enables *(illustrative)*, E2E and plausibility checks ahead of any output write, and Dem reporting on fault. No heap allocation, recursion or unbounded loop is used. `Implements: REQ-HV-FUN-007, REQ-HV-SAF-003, REQ-HV-IF-003, MOD-HV-003`.

```c
/* Implements: REQ-HV-FUN-007, REQ-HV-SAF-003, REQ-HV-IF-003, MOD-HV-003 */
#include <stdint.h>
#include "HvContactorTypes.h"
#include "E2E_P01.h"
#include "Dem.h"

#define HV_ENABLE_A       (0xAAU)   /* illustrative dual-inverted encoding */
#define HV_ENABLE_B       (0x55U)   /* illustrative dual-inverted encoding */
#define HV_GUARD_TICKS    (10U)     /* illustrative >= 5 ms at 2 ms cycle */

typedef struct {
    uint8_t  gate_off_a;
    uint8_t  gate_off_b;
    uint16_t guard_ticks;
    uint8_t  fbk_a_open;
    uint8_t  fbk_b_open;
    uint8_t  safe_latched;
} HvSafeGateType;

static HvSafeGateType hv_safe_gate = {
    HV_ENABLE_B, HV_ENABLE_A, 0U, 0U, 0U, 1U
};

static uint8_t Hv_IsDualInvertedValid(uint8_t a, uint8_t b)
{
    return ((a == HV_ENABLE_A) && (b == HV_ENABLE_B)) ? 1U : 0U;
}

/* Returns 1U only when gate-off is proven before contactor separation. */
uint8_t Hv_ContactorOpenGuard(const HvInputType * const in,
                              HvOutputType * const out)
{
    uint8_t permit = 0U;
    uint8_t e2e_ok;
    uint8_t hvil_ok;
    uint8_t cmu_ok;

    if ((in == NULL) || (out == NULL)) {
        (void)Dem_SetEventStatus(HV_E_E2E, DEM_EVENT_STATUS_FAILED);
        return 0U;
    }

    e2e_ok = (uint8_t)(E2E_P01Check(&in->e2e_cfg, &in->e2e_state) == E2E_P01_STATUS_OK);
    hvil_ok = (uint8_t)((in->hvil_state == HV_HVIL_CLOSED) ? 1U : 0U);
    cmu_ok = (uint8_t)((in->cell_temp_max <= in->cfg_temp_limit) ? 1U : 0U);

    if ((e2e_ok == 0U) || (hvil_ok == 0U) || (cmu_ok == 0U) ||
        (Hv_IsDualInvertedValid(in->supervisor_a, in->supervisor_b) == 0U)) {
        hv_safe_gate.safe_latched = 1U;
        hv_safe_gate.gate_off_a = HV_ENABLE_A;
        hv_safe_gate.gate_off_b = HV_ENABLE_B;
        out->gate_disable = 1U;
        out->contactor_open = 1U;
        (void)Dem_SetEventStatus(HV_E_SAFE_GATE, DEM_EVENT_STATUS_FAILED);
        return 1U; /* safe state asserted, not a contactor-open permit */
    }

    if (hv_safe_gate.guard_ticks < HV_GUARD_TICKS) {
        hv_safe_gate.guard_ticks++;
    }

    hv_safe_gate.fbk_a_open = in->contactor_fbk_a;
    hv_safe_gate.fbk_b_open = in->contactor_fbk_b;

    if ((in->tr_confirm == 1U) && (hv_safe_gate.guard_ticks >= HV_GUARD_TICKS) &&
        (hv_safe_gate.fbk_a_open == 1U) && (hv_safe_gate.fbk_b_open == 1U)) {
        hv_safe_gate.safe_latched = 1U;
        permit = 1U;
    }

    out->gate_disable = 1U;
    out->contactor_open = 1U;
    out->active_discharge_enable = permit;
    return permit;
}
```

**Coding rules:** MISRA C:2012 / CERT C oriented — single exit per decision path where practical, explicit `NULL` checks (CERT EXP34-C), no dynamic memory (CERT MEM31-C), bounded increments without overflow (CERT INT30-C), dual-inverted safety enables *(illustrative)*, and `Dem_SetEventStatus()` before any output transition. Static analysis, MC/DC unit test and bit-flip / stuck-at fault injection are mandatory (`UTP-HV-003-A`..`C`).

---

## 10. Reality Cross-Check

| Design claim | Primary evidence (accessed 2026-12-26) | Verdict / limitation |
|---|---|---|
| ASIL-D isolation decomposed to `ASIL B(D) + ASIL B(D)` across BMS and supervisor | ISO 26262-9:2018 clause 5.4.9 Table 1 / Figure 2 [preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) | Permitted schema *(illustrative choice)*; independence requires DFA per 5.4.3 and hardware metrics remain ASIL D per 5.4.5 |
| Gate-off before contactor open and de-energized threshold | ISO 6469-3:2021 clause 6.3.4 [clause text](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021) | Normative energy/voltage/touch-current limits; sequencing guard interval is *(illustrative)* |
| Warning at confirmation with 5-minute egress margin | UN R100 05 series 6.15.1, 6.15.3.4 [EUR-Lex 2026/1695](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) | Normative 5-minute criterion; warning trigger parameters are documented OEM calibration per 6.15.1.1 |
| `0x29` preferred with `0x27` coexistence and Dem/FiM inhibition | AUTOSAR CP R24-11 Dcm `SWS_Dcm_01559`, `SWS_Dcm_00252`; Dem `SWS_Dem_00029` [SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf); [Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) | Confirmed; `0x29` ACR challenge-response is out of AUTOSAR Dcm scope without custom callout |
| Charging abort over TLS 1.3 EVCC channel | ISO 15118-20 `[V2G20-1264]`, `[V2G20-2362]` [full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) | Confirmed for `-20`; TLS 1.2 is backward compatibility for `-2` only |
| Battery-loop cooling priority over cabin | [D6 web evidence §2.6](../../../../book/01d-domain-ecu-vmodel/web-evidence/06-energy-charging-thermal.md); 1.5–3.5 L/min flow study [source](https://www.sciencedirect.com/science/article/pii/S0017931024009955) | Topologically supported; priority order and derate points are *(assumption)* / *(illustrative)* |

---

## 11. References

1. ISO 26262-9:2018 Part 9, clause 5.4.9 Table 1 / Figure 2 — https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf — accessed 2026-12-26.
2. ISO 6469-3:2021 clauses 6.3.2, 6.3.4 — https://www.iso.org/standard/81746.html — accessed 2026-12-26; https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-2021 — accessed 2026-12-26.
3. UN Regulation No. 100, 05 series (EUR-Lex 2026/1695), 5.2.3, 6.15.1, 6.15.3.4 — https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng — accessed 2026-12-26.
4. AUTOSAR CP R24-11 Dcm — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
5. AUTOSAR CP R24-11 Dem — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf — accessed 2026-12-26; FiM — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_FunctionInhibitionManager.pdf — accessed 2026-12-26.
6. ISO 15118-20:2022 full text — https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf — accessed 2026-12-26; CharIN TLS guide — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf — accessed 2026-12-26.
7. ISO 14229-1:2020 UDS — https://www.iso.org/standard/72439.html — accessed 2026-12-26; ISO 13400-2:2025 DoIP — https://www.iso.org/standard/87961.html — accessed 2026-12-26.
8. ISO 16750-2:2023 preview — https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf — accessed 2026-12-26; UN R10 07 series — https://eur-lex.europa.eu/eli/reg/2026/2583/oj — accessed 2026-12-26.
9. Battery coolant-loop flow study — https://www.sciencedirect.com/science/article/pii/S0017931024009955 — accessed 2026-12-26; HV precharge 5τ design note — https://www.ti.com/lit/an/sdaa145a/sdaa145a.pdf — accessed 2026-12-26.
