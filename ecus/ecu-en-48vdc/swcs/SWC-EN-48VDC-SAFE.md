# SWC-EN-48VDC-SAFE

**Parent ECU:** `ECU-EN-48VDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-48vdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-48vdc.md).

### 5.4 SWC-3: `SWC-EN-48VDC-SAFE` — Independent Protection and Minimum-Risk Partition

**Responsibility:** Independent safety monitor with authority to inhibit PWM, assert hardware comparator enable disable, request 48 V contactor/eFuse opening and guarantee `PWR-LV-CRITICAL` rail preservation. Owns dual-inverted safety storage, E2E/SecOC freshness supervision, watchdog supervision and FFI barrier against the non-safety power-net arbitration path. Implements `REQ-48V-PER-001`, `REQ-48V-SAF-001..004`, `REQ-48V-ENV-002`.

**Diagram 13 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["Independent Hardware Safety Path"]
        CMP["Comparator Overcurrent And 12 V Overvoltage"]
        ENIN["Dual Inverted Enable Pins"]
        EFH["Critical 12 V eFuse Hardware Hold"]
    end
    subgraph SWC["SWC-EN-48VDC-SAFE"]
        DUAL["Dual Inverted Safety Storage"]
        E2E["E2E And SecOC Freshness Guard"]
        WDG["WdgM And Task Supervision"]
        FTTI["FTTI Timer And Trip Arbiter"]
        ISO["Voltage Class Boundary Detector"]
    end
    CONV["SWC-EN-48VDC-CONV"] -->|"enable request and status"| DUAL
    NET["SWC-EN-48VDC-NET"] -->|"power mode and shed state"| E2E
    CMP -->|"hardware trip flag"| FTTI
    E2E -->|"timeout or replay"| FTTI
    WDG -->|"deadline miss"| FTTI
    ISO -->|"48 V above 60 V DC boundary"| FTTI
    FTTI -->|"consistency verified"| ENIN
    FTTI -->|"trip"| EFH
    FTTI -->|"mismatch or timeout"| DUAL
    DUAL -->|"invalidate PWM"| CONV
```

**Diagram 14 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Enter 250 us protection runnable illustrative"] --> B{"Comparator trip or WdgM deadline miss?"}
    B -->|"yes"| F["Fail safe: dual inverted inhibit and critical eFuse hold"]
    B -->|"no"| C{"E2E CRC counter and SecOC freshness valid?"}
    C -->|"no"| F
    C -->|"yes"| D{"enable_a equals NOT enable_b?"}
    D -->|"no"| F
    D -->|"yes"| E{"48 V bus below voltage class B boundary or class B controls active?"}
    E -->|"no"| G["Assert class B boundary report and inhibit until verified"]
    E -->|"yes"| H{"FTTI deadline still inside budget?"}
    H -->|"no"| F
    H -->|"yes"| I["Release safety enable to CONV"]
    F --> DIA["Latch DTC with freeze frame via DIA and request 48 V eFuse open"]
    G --> DIA
```

**Diagram 15 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "INIT Hardware Self Test" as INIT
    state "ARMED Dual Inverted Enable" as ARMED
    state "MONITORING Active Protection" as MON
    state "CLASS_B_BOUNDARY Above 60 V DC" as CB
    state "TRIP_SAFE PWM Inhibit" as TRIP
    state "SERVICE_LOCKOUT Awaiting Reset" as LOCK
    [*] --> INIT
    INIT --> MON : "Comparator and dual enable self test passed"
    INIT --> TRIP : "Self test failed"
    MON --> ARMED : "All gates valid and enable pair consistent"
    ARMED --> MON : "Safety enable released"
    MON --> CB : "48 V transient above 60 V DC boundary"
    CB --> MON : "Bus returned and class B controls confirmed"
    MON --> TRIP : "Comparator trip or E2E loss or WdgM miss or FTTI breach"
    ARMED --> TRIP : "Enable mismatch"
    CB --> TRIP : "Class B controls unavailable"
    TRIP --> LOCK : "DTC latched and 48 V eFuse open requested"
    LOCK --> INIT : "UDS 0x29 or 0x27 service reset and hardware verified"
```

**MISRA C:2025 / CERT C-oriented safety guard snippet (`MOD-48V-CODE-001`, SWE.4, illustrative skeleton):**

```c
/* SWE.4: MOD-48V-CODE-001 dual-inverted PWM enable guard (illustrative skeleton) */
#include <stdint.h>
#include <stdbool.h>

#define EN48_SAFE_PATTERN_A (0xA5U)
#define EN48_SAFE_PATTERN_B (0x5AU)

typedef struct {
    uint8_t  enable_a;
    uint8_t  enable_b;
    uint16_t e2e_counter;
    bool     trip_latched;
} En48_SafeState;

/* Returns true only when both inverted patterns and fresh E2E agree. */
bool En48_ReleasePwm(En48_SafeState *state, uint16_t e2e_counter, bool comparator_ok)
{
    bool release = false;

    if ((state == NULL) || (!comparator_ok) || state->trip_latched) {
        return false; /* fail-safe branch: never release on unknown state */
    }
    if (e2e_counter == state->e2e_counter) {
        return false; /* stale or replayed frame */
    }
    state->e2e_counter = e2e_counter;

    if ((state->enable_a == EN48_SAFE_PATTERN_A) &&
        (state->enable_b == EN48_SAFE_PATTERN_B)) {
        release = true;
    } else {
        state->trip_latched = true; /* mismatch latches until service reset */
        release = false;
    }
    return release;
}
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `comparator_trip`, `v12_ov_trip`, `enable_a`, `enable_b` | bool / uint8 | Independent hardware path | Analog comparator and `CONV` |
| Input | `e2e_counter`, `secoc_freshness`, `wdg_alive` | uint16 / bool / bool | CRC + counter + MAC freshness | `NET`, `DIA`, WdgM |
| Output | `pwm_inhibit`, `efuse_48v_open_req`, `critical_rail_hold` | bool / bool / bool | Dual-inverted hardware storage | `CONV`, `ECU-EN-EFUSE`, G4 hardware |
| Output | `class_b_boundary_event` | bool | Dem safety event | `DIA`, `ECU-SY-SAFE` |

| Scheduling | Period / priority | WCET *(illustrative)* | Partition / constraint |
|---|---|---|---|
| `ProtectionRunnable` | 250 us *(illustrative)*, priority P1 | <= 60 us *(illustrative)* | Lockstep core, WCET proven by `UTP-48V-SWE4-001` |
| `E2ECheckRunnable` | 10 ms *(illustrative)*, priority P1 | <= 80 us *(illustrative)* | Schedules independently of `NET` arbitration |
| `SelfTestRunnable` | 100 ms *(illustrative)*, priority P3 | <= 200 us *(illustrative)* | Comparator and dual-inverted enable exercise |

| Calibration item | Value | Status |
|---|---|---|
| `C_FTTI_48V_MS` | 20 *(illustrative)* | Pending OEM HARA |
| `C_HW_TRIP_US` | 10 *(illustrative)* | Comparator + gate-driver turn-off, bench-confirmed |
| `C_E2E_TIMEOUT_MS` | 50 *(illustrative)* | Align with `REQ-48V-SAF-002` |
| `C_CLASS_B_BOUNDARY_V` | 60 V DC ([ISO 6469-3:2021](https://standards.iteh.ai/catalog/standards/iso/2ac37725-1fc4-44fa-a35c-1eead0cacb48/iso-6469-3-1), accessed 2026-12-26) | Sourced threshold; 48 V transient margin *(assumption)* |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Dual-inverted enable mismatch | Software readback + comparator | Permanent latch-off until service reset | `U4011` Dual enable mismatch *(illustrative)*; `0x31` inhibit self-test |
| E2E / SecOC replay or freshness loss | CRC + counter + MAC freshness | PWM inhibit and critical rail hold | `U4012` Safety bus authentication fault *(illustrative)* |
| WdgM / task deadline miss | WdgM alive counter + timing hook | Hardware comparator inhibit | `U4013` Safety task timeout *(illustrative)* |
| 48 V transient above 60 V DC | Independent voltage comparator | Class-B boundary event, inhibit until verified | `U4014` Voltage class boundary *(illustrative)*; `0x19` |
