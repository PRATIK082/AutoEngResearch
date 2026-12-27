# SWC-EN-EFUSE-CH

**Parent ECU:** `ECU-EN-EFUSE`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

### 6.1 `SWC-EN-EFUSE-CH` — Channel State, I2t Accumulator and Switch Drive

**Responsibility:** owns per-channel state machine, digital I2t energy accumulation, SPI command/CRC generation, readback plausibility and stuck-on detection. AUTOSAR CP ASIL-B OS-Application *(illustrative)*. **Interface contract:** `Ch_Cmd` (channel ID, ON/OFF, latch policy), `Ch_Status` (state, `i_out`, `v_out`, `temp`, `I2t_energy`, `trip_flag`), SPI device driver `Spi_Transmit`/`Spi_Readback` with CRC + sequence counter; reports Dem events via `Dem_SetEventStatus`.

```mermaid
flowchart TD
    CMD["RTE Ch_Cmd"] --> FSM["Channel state machine"]
    READ["SPI readback i_out v_out temp"] --> PLAUS["Range and stuck-on plausibility"]
    READ --> ACC["Integer I2t energy accumulator"]
    ACC --> CMP{"energy > curve_limit"}
    PLAUS --> SAFE{"feedback mismatches command"}
    CMP -->|"yes"| TRIP["Latch off and Dem trip event"]
    SAFE -->|"yes"| TRIP
    CMP -->|"no"| OUT["Ch_Status and SPI drive"]
    SAFE -->|"no"| OUT
    TRIP --> OUT
```

```mermaid
flowchart TD
    EN{"Channel enabled and CRC OK"} -->|"no"| LATCH["Latch-off safe state"]
    EN -->|"yes"| CUR{"Current within hard limit"}
    CUR -->|"no"| LATCH
    CUR -->|"yes"| SUM["Accumulate scaled I2t with saturation"]
    SUM --> TH{"Accumulated energy >= shutoff threshold"}
    TH -->|"yes"| LATCH
    TH -->|"no"| FB{"Readback matches commanded state"}
    FB -->|"no"| LATCH
    FB -->|"yes"| KEEP["Maintain ON with bounded accumulator decay"]
```

```mermaid
sequenceDiagram
    participant RTE as "AUTOSAR RTE"
    participant CH as "SWC-EN-EFUSE-CH"
    participant SPI as "SPI Device Driver"
    participant DEM as "Dem"
    RTE->>CH: "Ch_Cmd ON with curve_id"
    CH->>SPI: "Write ON with CRC and seq counter"
    SPI-->>CH: "Readback i_out v_out temp fault"
    CH->>CH: "Accumulate I2t and check stuck-on"
    alt "fault detected"
        CH->>SPI: "Write latch-off"
        CH->>DEM: "Dem_SetEventStatus FAILED with freeze frame"
        CH-->>RTE: "Ch_Status TRIP_LATCH"
    else "normal"
        CH-->>RTE: "Ch_Status ON"
    end
```

**MISRA C:2025 / CERT C-oriented unit snippet (SWE.4, illustrative integer I2t accumulator, no dynamic memory, bounded loops, saturation):**

```c
#include "En_EfuseTypes.h"
#include "Dem.h"

/* Saturated 24-bit energy accumulator: scaled A^2 * task_tick. */
void Efuse_AccumulateI2t(Efuse_ChStateType *State, uint16 I_mA,
                         uint32 ShutoffThreshold)
{
    uint32 current_sq;
    uint32 next_energy;

    if ((State == NULL_PTR) || (I_mA > EFUSE_I_MAX_MA)) {
        return;
    }
    current_sq = ((uint32)I_mA * (uint32)I_mA) >> EFUSE_I2T_SHIFT;
    next_energy = State->Energy + current_sq;
    if (next_energy < State->Energy) {
        State->Energy = EFUSE_ENERGY_MAX; /* saturation, no wraparound */
    } else if (next_energy > ShutoffThreshold) {
        State->Energy = ShutoffThreshold;
        State->TripFlag = TRUE;
        (void)Dem_SetEventStatus(EFUSE_DEM_I2T_TRIP, DEM_EVENT_STATUS_FAILED);
    } else {
        State->Energy = next_energy;
    }
}
```
