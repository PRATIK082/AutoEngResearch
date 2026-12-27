# SWC-PT-FCU-SAFE

**Parent ECU:** `ECU-PT-FCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

### 6.4 `SWC-PT-FCU-SAFE` — ASIL-D Hydrogen Containment Supervisor and UN R134 Safe-State Arbiter

**ASIL:** ASIL-D *(illustrative pending OEM HARA)* · **Partition:** AUTOSAR CP R24-11 ASIL-D safety partition on `ECU-PT-FCU` with MPU-guarded FFI from ASIL-B stack control and QM diagnostics · **Function:** arbitrate hydrogen isolation, valve commands, vent interlock, stack contactor open request, crash latch and restart inhibit.

#### Block architecture

```mermaid
flowchart LR
    HWLEAK["Direct H2 HW comparator interrupt"] --> SAFE["ASIL D containment arbiter"]
    H2EV["FcuEvidenceInvalid and HydrogenState"] --> SAFE
    CRASH["Authenticated crash PDU"] --> SAFE
    VALVE["Shutoff valve feedback readback"] --> SAFE
    SUP["SBC supply and WdgM status"] --> SAFE
    SAFE --> DUAL["Dual inverted valve command storage"]
    DUAL --> READ["Independent readback and plausibility check"]
    READ --> DRV["Spring closed shutoff and vent drivers"]
    SAFE --> CONT["Fcu ContactorOpenReq to ECU PT HV JB"]
    SAFE --> VENT["Vent interlock isolation feedback gate"]
    VENT --> DRV
    SAFE --> LATCH["CRC NvM post crash and leak latch"]
    SAFE --> WARN["Warning state to VCU and HPC COCKPIT display"]
    READ -->|"mismatch"| FAIL["Passive safe spring close and no vent"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["SafeSupervisor_Run 10 ms and interrupt"] --> CRASH["Crash flag latched"]
    CRASH -->|"yes"| ISOLATE["Close shutoff valves open stack contactor inhibit vent"]
    CRASH -->|"no"| SUPPLY["Safety supply and WdgM OK"]
    SUPPLY -->|"no"| ISOLATE
    SUPPLY -->|"yes"| LEAK["H2 leak comparator or concentration above threshold"]
    LEAK -->|"yes"| ISOLATE
    LEAK -->|"no"| PRESS["Tank overpressure line underpressure or sensor invalid"]
    PRESS -->|"yes"| ISOLATE
    PRESS -->|"no"| FEED["Valve feedback matches dual inverted command"]
    FEED -->|"no"| ISOLATE
    FEED -->|"yes"| ACTIVE["Containment active permit stack operation"]
    ISOLATE --> VENTCHK["Isolation feedback closed and vent outlet valid"]
    VENTCHK -->|"yes"| VENTON["Enable safe direction vent and latch event"]
    VENTCHK -->|"no"| VENTOFF["Inhibit vent keep valves spring closed"]
    ISOLATE --> LATCH["Write CRC post crash or leak latch to NvM"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant HW as "Independent HW leak comparator"
    participant H2 as "SWC PT FCU H2SENS"
    participant CR as "ECU CH CRASH"
    participant SAFE as "SWC PT FCU SAFE"
    participant HVJB as "ECU PT HV JB"
    participant VAL as "H2 shutoff and vent valves"
    participant VCU as "ECU PT VCU"
    participant DIA as "SWC PT FCU DIA"
    CR->>H2: "Crash PDU E2E and SecOC"
    H2->>SAFE: "Verified HydrogenState or EvidenceInvalid"
    HW->>SAFE: "Direct hardware leak interrupt"
    alt Leak crash pressure or feedback fault
        SAFE->>VAL: "Dual inverted shutoff close and conditional vent enable"
        VAL-->>SAFE: "Valve feedback readback"
        SAFE->>HVJB: "Fcu ContactorOpenReq E2E and inverted enable"
        SAFE->>VCU: "FC_UNAVAILABLE and safe state"
        SAFE->>DIA: "Latched FcuH2LeakShutdown or FcuPostCrashIntegrityLatch"
    else All containment channels nominal
        SAFE-->>H2: "ContainmentActiveAck"
    end
```

#### State / timing view (ASIL-D containment state machine)

```mermaid
stateDiagram-v2
    [*] --> CONTAINMENT_INIT
    CONTAINMENT_INIT --> CONTAINMENT_ACTIVE : boot_ok_and_valves_closed
    CONTAINMENT_INIT --> LEAK_ISOLATE : hw_interrupt_or_boot_fault
    CONTAINMENT_ACTIVE --> LEAK_ISOLATE : h2_leak_or_pressure_fault
    CONTAINMENT_ACTIVE --> CRASH_ISOLATE : crash_pdu_received
    CONTAINMENT_ACTIVE --> LEAK_ISOLATE : supply_or_valve_feedback_fault
    LEAK_ISOLATE --> VENTING : isolation_feedback_ok_and_vent_outlet_valid
    LEAK_ISOLATE --> LATCHED : vent_inhibited
    VENTING --> LATCHED : event_journal_committed
    CRASH_ISOLATE --> LATCHED : post_crash_evidence_committed
    LATCHED --> CONTAINMENT_INIT : authenticated_clear_and_leak_free
    LATCHED --> [*]
```

| Aspect | Specification |
|---|---|
| Inputs | `HW_LeakInterrupt`, `FcuHydrogenState`, `FcuEvidenceInvalid`, `Fcu_CrashFlag`, `ValveFeedback_ch1..chN`, `SBC_Status`, `WdgM_Status`, `AuthenticatedClearReq` |
| Outputs | Dual-inverted shut-off and vent commands, `Fcu_ContactorOpenReq`, `SafeContainmentState`, `FC_UNAVAILABLE`, CRC NvM isolation and post-crash latch |
| Scheduling | 10 ms periodic plus asynchronous hardware interrupt; FTTI below 50 ms *(illustrative pending OEM HARA)*; WCET 1.5 ms *(assumption)* |
| Calibration | H2 shutdown ppm threshold, tank over/under-pressure bounds, vent-outlet validity rule, crash-latch clear policy *(all assumption pending UN R134 calibration)* |
| Failure modes | H2 sensor stuck-low, valve stuck-open, vent outlet blocked, NvM latch corruption, supply dip, spoofed crash-clear request |
| DTC / UDS | `P1A60`, `P1A63`, `P1A66` post-crash fuel isolation *(illustrative)*; local Dem `FcuH2LeakShutdown`, `FcuPostCrashIntegrityLatch`; RID `0x0320` leak self-test with `0x29` / `0x27` |
