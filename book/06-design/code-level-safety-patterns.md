# SWE.4 Code-Level Safety Pattern Library (Automotive C/C++)

**Status:** Draft (illustrative thresholds and ASIL values labelled; confirm against project HARA and safety plan)  
**Level:** SWE.4 (code-level design and implementation constructs; ASPICE 4.1 SWE.3 construction + SWE.4 Verify Software Units convention per [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md))  
**Pattern ID prefix:** `PAT-SWE4-NNN` (additive; does not collide with feature chain IDs)  
**Normative basis:** ISO 26262:2018 Part 6, MISRA C:2025, CERT C, AUTOSAR Classic/Adaptive (RTE, Dem, E2E Library, Dcm, PHM, UCM), ISO 14229-1, ISO/SAE 21434:2021, ISO 24089:2023. Access dates: 2026-12-25/26.

---

## 1. Scope, assumptions and usage

This library collects reusable **SWE.4 code-level patterns** for safety-related automotive C and C++ units. It is intended to be cited by every level-chain document in `book/`, `ecus/` and `specs/` as the concrete implementation counterpart of its SWE.3 module contract. Each pattern states its rationale, ASIL applicability, MISRA C:2025 and CERT C rule references, AUTOSAR/ISO 26262 context, an **illustrative** C snippet, and unit-verification evidence.

- **Illustrative status:** all numeric thresholds, counters, task periods, WCET/RAM budgets, DTC/event names and 0xAA/0x55 encodings in the snippets are *(illustrative)* engineering examples, not OEM allocations or certified calibration values. Project HARA, FTTI analysis, timing measurements and the safety plan decide actual values.
- **ASIL labels:** patterns describe mechanisms; ASIL applicability is guidance for typical allocations, not an ASIL assignment. A feature name does not determine ASIL ([Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md), section 4.1).
- **Rule discipline:** MISRA C:2025 is an incremental update to MISRA C:2012 with atomic "one rule, one issue" splits ([MISRA C](https://misra.org.uk/misra-c/), accessed 2026-12-26). Rule numbers below refer to the stable rule families inherited from MISRA C:2012/2025; the project must check exact numbering and record deviations against the licensed MISRA C:2025 document. For C++ units apply the equivalent MISRA C++:2023 guidance and the same static-allocation, bounded-execution and defensive-check discipline.
- **Verification claim:** a pattern is not a safety case. Unit tests, static analysis, MCDC/branch coverage, WCET measurement, fault injection and freedom-from-interference (FFI) arguments remain project work products under ISO 26262-6:2018 and ASPICE 4.1.
- **Reading order:** start with [Pattern summary](#2-pattern-summary-and-asil-applicability), then use the [Pattern-to-Chain Mapping](#pattern-to-chain-mapping) to find the patterns required by a given feature chain.

---

## 2. Pattern summary and ASIL applicability

| Pattern ID | Pattern name | Primary mechanism | ASIL applicability *(guidance)* | MISRA C:2025 / CERT C references | Typical AUTOSAR context |
|---|---|---|---|---|---|
| `PAT-SWE4-001` | Static allocation and const lookup tables | Prevention: deterministic memory, flash-resident constants | QM-A recommended; B-D mandatory practice | Rule 21.3, Rule 18.8, Rule 8.7, Rule 8.9 / MEM31-C, MEM35-C, ARR32-C | RTE runnable; `.rodata`/CONST flash, `.bss` state |
| `PAT-SWE4-002` | Bounded loops and explicit initialization | Prevention: termination and defined state | QM-A recommended; B-D mandatory practice | Rule 9.1, Rule 14.2, Rule 14.3, Rule 18.1 / EXP33-C, ARR30-C, INT30-C | Every cyclic and event-triggered runnable |
| `PAT-SWE4-003` | Debounce and plausibility with saturating counters | Detection and mitigation: noise/rate-of-change filtering | A-D (typical B-D for actuation requests) | Rule 10.3, Rule 10.4, Rule 12.1, Rule 13.5 / INT30-C, INT32-C, EXP33-C | Sender-receiver ports; Dem debounce mirrored in runnable |
| `PAT-SWE4-004` | Dual-inverted safety-critical boolean storage (0xAA/0x55) | Prevention and detection: complementary bit storage before actuation | B-D (ASIL D typical for H-bridge/GPIO enables) | Rule 10.3, Rule 10.4, Rule 12.1, Rule 8.9 / INT31-C, ARR30-C | GPIO/H-bridge driver, WdgIf, safe-state latch |
| `PAT-SWE4-005` | E2E_P01 CRC/counter check before actuation with Dem report | Detection: CRC, alive counter, timeout, repetition | B-D (profile and E2E state machine per safety concept) | Rule 9.1, Rule 17.8, Rule 8.7, Rule 10.3 / EXP33-C, INT30-C, ARR30-C | `E2E_P01Check`, RTE/E2E protection wrapper, Dem |
| `PAT-SWE4-006` | Redundant sensor cross-check with tolerance and safe-state transition | Detection and mitigation: diverse redundancy, plausibility | B-D (ASIL D may require independent monitoring path) | Rule 10.1, Rule 10.3, Rule 10.4, Rule 12.1 / INT30-C, INT32-C | RTE sensor ports; Dem; degraded/safe state |
| `PAT-SWE4-007` | WCET/RAM budgeting and runnable task-period guard | Prevention and detection: timing and resource supervision | QM-A recommended; C-D timing protection mandatory practice | Rule 21.3, Rule 10.3, Rule 10.4, Rule 12.1 / INT30-C, MEM31-C, ARR30-C | AUTOSAR OS task, Gpt timer, WdgIf, map-file budget |
| `PAT-SWE4-008` | Safe-state hardware inhibit, watchdog servicing and Dem healing | Mitigation and detection: independent shutdown, supervision | B-D (watchdog supervision typical C-D) | Rule 15.5, Rule 16.1, Rule 16.3, Rule 13.5 / EXP33-C, INT30-C | Hardware inhibit pin, WdgIf, Dem, AP PHM analogue |
| `PAT-SWE4-009` | UDS SecurityAccess (0x27) vs Authentication (0x29) gate | Prevention: access control before privileged diagnostics | QM (security); FFI barrier to safety-related writes | Rule 18.1, Rule 21.3, Rule 10.3, Rule 8.7 / ARR30-C, INT31-C, MEM31-C | Dcm/Csm/HSM, diagnostic callouts, NvM |
| `PAT-SWE4-010` | OTA signature/hash verification before activation | Prevention: authenticity, integrity, anti-rollback | QM (security/safety interface; safety validation still required) | Rule 21.3, Rule 18.1, Rule 18.8, Rule 9.1 / ARR30-C, EXP33-C, INT30-C | UCM/Update Manager, Csm, Dem, A/B slot activation |

---

## 3. Code-level safety patterns

### PAT-SWE4-001: Static allocation and const lookup tables

**Rationale.** Heap allocation introduces unbounded latency, fragmentation and out-of-memory failure modes that cannot be bounded by static WCET and RAM analysis. File-scope `static` objects have fixed addresses and deterministic lifespan; `static const` tables are placed in `.rodata`/CONST flash, are immune to accidental runtime overwrite, and can be included in a flash checksum or program-integrity check. Static allocation also simplifies ISO 26262-6:2018 unit memory budgeting and MISRA/CERT static analysis.

**ASIL applicability.** QM-A: strong recommended practice. ASIL B-D: treat as mandatory project rule unless a documented OS/platform safety argument justifies a bounded static memory pool initialized before the runtime starts; never call `malloc`/`calloc`/`realloc`/`free` in a safety-related runnable.

**Rule references.** MISRA C:2025 Rule 21.3 (stdlib dynamic allocation functions shall not be used), Rule 18.8 (no variable-length arrays), Rule 8.7 (internal linkage when referenced in one translation unit), Rule 8.9 (block scope when used in one function), Rule 10.3/10.4 (essential type assignment); CERT C MEM31-C (free dynamically allocated memory when no longer needed - avoided by not allocating), MEM35-C (allocate sufficient memory), ARR32-C (VLA size in valid range - avoided by fixed-size arrays).

**AUTOSAR / ISO 26262 mapping.** RTE runnables own static module state; configuration tables are generated from ARXML into `const` structures. Massive or safety-critical constant tables may be placed in a protected flash section with an appended CRC checked at startup (ISO 26262-6:2018 software safety mechanisms for memory integrity).

**Illustrative C snippet (illustrative values and identifiers; not a certified implementation):**

```c
/* PAT-SWE4-001 - illustrative only: static allocation and const flash table */
#include <stdint.h>
#include <stdbool.h>

#define CFG_TABLE_ROWS_U8       (3U)
#define CFG_DEBOUNCE_MAX_U8     (5U)

typedef struct
{
    uint8_t  u8_DebounceLimit;
    uint16_t u16_MinThreshold;
    uint16_t u16_MaxThreshold;
} Cfg_RowType;

/* .rodata / CONST flash: read-only, fixed size */
static const Cfg_RowType ast_CfgTable[CFG_TABLE_ROWS_U8] =
{
    { 5U, 100U, 900U },   /* illustrative row 0 */
    { 3U,  50U, 800U },   /* illustrative row 1 */
    { 8U, 150U, 950U }    /* illustrative row 2 */
};

/* .bss: fixed-size run-time state, no heap */
static uint8_t u8_DebounceCnt = 0U;
static bool    b_OutputEnable = false;

static bool Cfg_GetRow(uint8_t u8_Index, Cfg_RowType * const pst_Row)
{
    bool b_Result = false;
    if ((u8_Index < CFG_TABLE_ROWS_U8) && (pst_Row != NULL))
    {
        *pst_Row = ast_CfgTable[u8_Index];
        b_Result = true;
    }
    return b_Result;   /* single point of exit */
}
```

**Verification evidence.** Static analysis confirms zero dynamic allocation and no VLAs; map-file check confirms `.rodata`/`.bss`/stack totals within budget; unit test drives `u8_Index` out of range and NULL pointer and asserts `false` without memory access.

---

### PAT-SWE4-002: Bounded loops and explicit initialization

**Rationale.** Unbounded loops can overrun the task period and starve safety supervision; uninitialized automatic variables read indeterminate values (undefined behaviour) that can defeat a guard. Compile-time loop bounds derived from a `static const` array size make iteration count provable, and explicit initialization of every local and struct guarantees a defined state on every path, including early returns.

**ASIL applicability.** QM-A: recommended practice. ASIL B-D: mandatory for every unit; every loop bound must be statically provable and covered by WCET analysis, with no modification of the loop counter inside the body and a single point of exit from functions (MISRA C:2025 Rule 15.5 for ASIL C/D project rules).

**Rule references.** MISRA C:2025 Rule 9.1 (automatic storage objects explicitly initialized before use), Rule 14.2 (well-formed for loop with essential expressions), Rule 14.4 (essentially Boolean controlling expressions), Rule 18.1 (no pointer outside object), Rule 15.5 (single point of exit); CERT C EXP33-C (do not read uninitialized memory), ARR30-C (no out-of-bounds subscripts), INT30-C (no unsigned wrap).

**AUTOSAR / ISO 26262 mapping.** Cyclic runnable loops are bounded by generated configuration counts (for example number of configured channels or Dem events). ISO 26262-6:2018 requires demonstrable termination, bounded execution time and defined initial state for software units.

**Illustrative C snippet (illustrative channel count and limits):**

```c
/* PAT-SWE4-002 - illustrative only: bounded loop, explicit initialization */
#include <stdint.h>
#include <stdbool.h>

#define CHANNEL_COUNT_U8        (4U)
#define ACCUM_SAT_U16           (65535U)

static uint16_t au16_ChannelAcc[CHANNEL_COUNT_U8] = {0U, 0U, 0U, 0U};

static bool Loop_BoundedAccumulate(const uint16_t * const pau16_Sample,
                                   uint8_t u8_Count,
                                   uint16_t * const pu16_Total)
{
    uint8_t  u8_Idx = 0U;
    uint32_t u32_Sum = 0U;            /* explicit init, widened accumulator */
    bool     b_Result = false;

    if ((pau16_Sample != NULL) && (pu16_Total != NULL) &&
        (u8_Count <= CHANNEL_COUNT_U8))
    {
        for (u8_Idx = 0U; u8_Idx < u8_Count; u8_Idx++)
        {
            u32_Sum += (uint32_t)pau16_Sample[u8_Idx];
            if (u32_Sum > (uint32_t)ACCUM_SAT_U16)
            {
                u32_Sum = (uint32_t)ACCUM_SAT_U16;   /* saturate, never wrap */
            }
        }
        *pu16_Total = (uint16_t)u32_Sum;
        au16_ChannelAcc[0U] = *pu16_Total;
        b_Result = true;
    }
    return b_Result;
}
```

**Verification evidence.** Compiler/static-analysis check for uninitialized reads and loop bound proofs; WCET measurement of worst-case `u8_Count == CHANNEL_COUNT_U8`; unit tests for `u8_Count` 0, 1, `CHANNEL_COUNT_U8` and `CHANNEL_COUNT_U8 + 1U`, plus saturation at `ACCUM_SAT_U16`.

---

### PAT-SWE4-003: Debounce and plausibility with saturating counters

**Rationale.** A single noisy sample must not toggle an actuator, yet a persistent fault must be detected within the FTTI. A saturating up/down counter bounded to `[0, N]` provides hysteresis without unsigned wrap; a plausibility check on signal range and maximum rate of change detects stuck, shorted or implausibly jumping sensors before their value reaches the control law. Saturation avoids CERT INT30-C unsigned wraparound on long fault dwell.

**ASIL applicability.** ASIL A-D. Typical for switch/wake debounce, sensor validation and anti-pinch plausibility. Debounce count and confirmation delay must stay below the allocated FTTI; Dem debounce counters (if used) are configured in Dem, not duplicated ad hoc in the runnable.

**Rule references.** MISRA C:2025 Rule 10.3/10.4 (essential unsigned types), Rule 12.1 (explicit parentheses), Rule 13.5 (no persistent side effects in `&&`/`||` right operands), Rule 14.4 (essentially Boolean controlling expressions); CERT C INT30-C (no unsigned wrap), INT32-C (no signed overflow - use unsigned arithmetic), EXP33-C (initialized counters).

**AUTOSAR / ISO 26262 mapping.** `Rte_Read_*` supplies raw and validated sensor values; on plausibility failure call `Dem_SetEventStatus(EVENT_..., DEM_EVENT_STATUS_FAILED)` and force the disallowed branch; ISO 26262-6:2018 plausibility/range checks and fault detection mechanisms.

**Illustrative C snippet (all thresholds illustrative):**

```c
/* PAT-SWE4-003 - illustrative only: saturating debounce + plausibility */
#include <stdint.h>
#include <stdbool.h>

#define DEB_SAT_U8              (5U)      /* illustrative confirmation count */
#define SENSOR_MIN_U16          (100U)    /* illustrative plausible range */
#define SENSOR_MAX_U16          (900U)
#define SENSOR_MAX_DELTA_U16    (120U)    /* illustrative max step per cycle */

static uint8_t  u8_DebounceCnt = 0U;
static uint16_t u16_LastSensor = SENSOR_MIN_U16;

static void Sat_Dec(uint8_t * const pu8_Counter)
{
    if (*pu8_Counter > 0U)
    {
        (*pu8_Counter)--;
    }
}

static void Sat_Inc(uint8_t * const pu8_Counter, uint8_t u8_Limit)
{
    if (*pu8_Counter < u8_Limit)
    {
        (*pu8_Counter)++;
    }
}

static bool Alg_CheckPlausibility(uint16_t u16_Sample, uint16_t * const pu16_Delta)
{
    bool     b_Plausible = false;
    uint16_t u16_Delta = 0U;

    if ((u16_Sample >= SENSOR_MIN_U16) && (u16_Sample <= SENSOR_MAX_U16))
    {
        if (u16_Sample >= u16_LastSensor)
        {
            u16_Delta = (uint16_t)(u16_Sample - u16_LastSensor);
        }
        else
        {
            u16_Delta = (uint16_t)(u16_LastSensor - u16_Sample);
        }
        b_Plausible = (u16_Delta <= SENSOR_MAX_DELTA_U16);
    }
    u16_LastSensor = u16_Sample;
    *pu16_Delta = u16_Delta;   /* for diagnostics, not control */
    return b_Plausible;
}

static bool Alg_DebouncedRequest(bool b_RawRequest, uint16_t u16_Sample)
{
    uint16_t u16_Delta = 0U;
    bool     b_Accepted = false;

    if (Alg_CheckPlausibility(u16_Sample, &u16_Delta) == true)
    {
        if (b_RawRequest == true)
        {
            Sat_Inc(&u8_DebounceCnt, DEB_SAT_U8);
        }
        else
        {
            Sat_Dec(&u8_DebounceCnt);
        }
        b_Accepted = (u8_DebounceCnt >= DEB_SAT_U8);
    }
    else
    {
        u8_DebounceCnt = 0U;
        (void)Dem_SetEventStatus(EVENT_SENSOR_PLAUS_U16, DEM_EVENT_STATUS_FAILED);
    }
    return b_Accepted;
}
```

**Verification evidence.** Unit test saturating counter at 0 and `DEB_SAT_U8` over 1000 cycles (no wrap); fault injection of stuck-at, out-of-range and step-spike samples must assert `false` and report `DEM_EVENT_STATUS_FAILED` within FTTI.

---

### PAT-SWE4-004: Dual-inverted safety-critical boolean storage (0xAA/0x55) before GPIO/H-bridge enable

**Rationale.** A single RAM bit flip, stuck-at fault or corrupt pointer write can turn a one-byte `bool` from `false` to `true` and energize an H-bridge or GPIO. Storing the safety-critical enable as two complementary bytes (`0xAA` asserted / `0x55` deasserted) and requiring both to match complementarity immediately before the output write makes a single-bit corruption detectable with very low diagnostic coverage cost. The pattern complements, and does not replace, hardware output read-back, independent monitoring and ECC/MPU where the MCU provides them.

**ASIL applicability.** ASIL B-D (typical ASIL D for EPB clamp, window motor reverse/H-bridge enable, eFuse energization). For ASIL D, pair with an independent hardware inhibit path (PAT-SWE4-008) and output read-back; do not credit this pattern alone as diverse redundancy.

**Rule references.** MISRA C:2025 Rule 10.3/10.4 (explicit `uint8_t` essentials, no implicit narrowing), Rule 12.1 (parenthesized comparisons), Rule 8.9/8.10 (file-scope hidden state), Rule 13.5 (no side effects in decision operands); CERT C INT31-C (integer conversions), EXP33-C (explicit initialization of both bytes).

**AUTOSAR / ISO 26262 mapping.** Complex Device Driver or MCAL GPIO/H-bridge interface; Dem event on inconsistent pair; ISO 26262-6:2018 complementary/inverted data storage and independent safety mechanism practice (implementation encoding is *(illustrative)*, not prescribed by the standard).

**Illustrative C snippet (0xAA/0x55 encoding is illustrative; event name illustrative):**

```c
/* PAT-SWE4-004 - illustrative only: dual-inverted enable before output */
#include <stdint.h>
#include <stdbool.h>

#define ENABLE_ASSERTED_U8      (0xAAU)   /* illustrative complement pair */
#define ENABLE_DEASSERTED_U8    (0x55U)

/* Both bytes initialized to the SAFE (deasserted) complementary pair */
static uint8_t u8_DriveEnable     = ENABLE_DEASSERTED_U8;
static uint8_t u8_DriveEnableInv = ENABLE_ASSERTED_U8;

static void Drive_SetEnableRequest(bool b_Request)
{
    if (b_Request == true)
    {
        u8_DriveEnable     = ENABLE_ASSERTED_U8;
        u8_DriveEnableInv = ENABLE_DEASSERTED_U8;
    }
    else
    {
        u8_DriveEnable     = ENABLE_DEASSERTED_U8;
        u8_DriveEnableInv = ENABLE_ASSERTED_U8;
    }
}

static bool Drive_IsComplementValid(void)
{
    /* Asserted only when the pair is exactly 0xAA / 0x55 */
    return ((u8_DriveEnable == ENABLE_ASSERTED_U8) &&
            (u8_DriveEnableInv == ENABLE_DEASSERTED_U8));
}

static void Drive_ApplyOutput(bool b_SpeedOk, bool b_DiagOk)
{
    bool b_Allow = false;

    if (Drive_IsComplementValid() == true)
    {
        if ((b_SpeedOk == true) && (b_DiagOk == true))
        {
            b_Allow = true;
        }
    }
    else
    {
        /* Corrupt pair: force safe complementary state and report */
        u8_DriveEnable     = ENABLE_DEASSERTED_U8;
        u8_DriveEnableInv = ENABLE_ASSERTED_U8;
        (void)Dem_SetEventStatus(EVENT_DUAL_INVERT_FAULT_U16,
                                 DEM_EVENT_STATUS_FAILED);
    }

    if (b_Allow == true)
    {
        Hw_WriteGpioEnable(HW_ENABLE_ASSERTED);
        /* Read-back check belongs to the independent monitor (PAT-SWE4-008) */
    }
    else
    {
        Hw_WriteGpioEnable(HW_ENABLE_DEASSERTED);
    }
}
```

**Verification evidence.** Fault injection into `u8_DriveEnable` and `u8_DriveEnableInv` (single-bit flips, both-zero, both-0xFF) must always deassert the output and set the Dem event; unit test verifies read-back of the safe pair after recovery.

---

### PAT-SWE4-005: E2E_P01 CRC/counter check before actuation with Dem report on mismatch

**Rationale.** A safety-related signal crossing a bus or an RTE/partition boundary can be corrupted, repeated, delayed or lost. AUTOSAR E2E Profile 01 protects small data elements with a CRC, an alive counter and a Data ID; checking status **before** using the payload prevents an unverified command from reaching the actuator. Reporting failures to Dem makes the loss diagnosable, while a consecutive-OK healing criterion prevents a single good frame from clearing a persistent fault.

**ASIL applicability.** ASIL B-D (profile selection, `MaxDeltaCounter` and the use of `E2E_SM` are ASIL-dependent configuration decisions). QM links may use E2E for diagnostics/confidence only, but must never cite an unprotected signal in a safety argument.

**Rule references.** MISRA C:2025 Rule 9.1 (call `E2E_P01CheckInit` before first check), Rule 17.8 (const-qualified config pointer), Rule 8.7/8.10 (static check-state), Rule 10.3/10.4 (fixed-width PDU bytes), Rule 15.5 (single exit); CERT C EXP33-C (initialized state), ARR30-C (bounds on PDU length), INT30-C (no counter wrap in local heal counter). AUTOSAR interfaces: `E2E_P01Check`, `E2E_P01CheckStatusType` (`E2E_P01STATUS_OK`, `E2E_P01STATUS_OKSOMELOST`, `E2E_P01STATUS_INITIAL`, `E2E_P01STATUS_NONEWDATA`, `E2E_P01STATUS_REPEATED`, `E2E_P01STATUS_SYNC`), `Dem_SetEventStatus` ([AUTOSAR CP SWS E2E Library R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26).

**AUTOSAR / ISO 26262 mapping.** Prefer the generated E2E Protection Wrapper (`E2EPW_Read*`) where configured; direct library calls are shown for clarity. ISO 26262-6:2018 Annex D/E practice for communication integrity and error detection; Dem events and UDS status byte per AUTOSAR CP SWS DEM R23-11.

**Illustrative C snippet (API names from AUTOSAR; thresholds and event name illustrative):**

```c
/* PAT-SWE4-005 - illustrative only: E2E_P01 check before actuation */
#include <stdint.h>
#include <stdbool.h>
#include "E2E_P01.h"
#include "Dem.h"

#define E2E_PDU_LEN_U8          (8U)      /* illustrative PDU length */
#define E2E_HEAL_FRAMES_U8      (3U)      /* illustrative consecutive OK frames */

static const E2E_P01ConfigType st_E2eCfg =
{
    0U,        /* CRCOffset (illustrative bit offset) */
    8U,        /* DataID (illustrative) */
    8U,        /* DataIDMode (illustrative config value) */
    E2E_PDU_LEN_U8,
    0U,        /* CounterOffset (illustrative) */
    0U         /* DeltaCounterMax (illustrative, configured per safety concept) */
};

static E2E_P01CheckStateType st_E2eCheck;
static uint8_t               u8_OkStreak = 0U;
static bool                  b_E2eHealthy = false;

void E2E_Rx_Init(void)
{
    (void)E2E_P01CheckInit(&st_E2eCfg, &st_E2eCheck);
    u8_OkStreak = 0U;
    b_E2eHealthy = false;
}

static bool E2E_IsCommandSafe(const uint8_t * const pau8_Pdu,
                              uint8_t * const pu8_Command)
{
    E2E_P01CheckStatusType e_Status = E2E_P01STATUS_INITIAL;
    bool                   b_Usable = false;

    if (pau8_Pdu != NULL)
    {
        e_Status = E2E_P01Check(&st_E2eCfg, pau8_Pdu, &st_E2eCheck);
        if (e_Status == E2E_P01STATUS_OK)
        {
            if (u8_OkStreak < E2E_HEAL_FRAMES_U8)
            {
                u8_OkStreak++;
            }
            if (u8_OkStreak >= E2E_HEAL_FRAMES_U8)
            {
                b_E2eHealthy = true;
                (void)Dem_SetEventStatus(EVENT_E2E_P01_U16,
                                         DEM_EVENT_STATUS_PASSED);
            }
        }
        else
        {
            u8_OkStreak = 0U;
            b_E2eHealthy = false;
            (void)Dem_SetEventStatus(EVENT_E2E_P01_U16,
                                     DEM_EVENT_STATUS_FAILED);
        }
        if (b_E2eHealthy == true)
        {
            *pu8_Command = pau8_Pdu[1U];   /* only after CRC/counter OK */
            b_Usable = true;
        }
    }
    return b_Usable;
}
```

**Verification evidence.** Fault injection per ISO 26262-6: CRC bit flip, counter jump/repeat, lost frame, delayed frame and Data ID mismatch must each force `false`, hold safe output and set `DEM_EVENT_STATUS_FAILED`; `E2E_HEAL_FRAMES_U8` consecutive OK frames required before recovery. Confirm exact `E2E_P01ConfigType` field names against the configured AUTOSAR release.

---

### PAT-SWE4-006: Redundant sensor cross-check with tolerance and safe-state transition

**Rationale.** A single sensor channel can fail silently (stuck plausible value, drift, offset shift) without violating its raw range. Cross-checking two diverse measurements (for example Hall position versus motor-current model, or dual pressure channels) against an explicit tolerance detects such faults. Compute the absolute difference with unsigned max-minus-min so no signed subtraction overflow occurs, debounce the mismatch to respect noise while meeting FTTI, and transition to a defined safe/degraded state on confirmed disagreement.

**ASIL applicability.** ASIL B-D. ASIL D concepts may require physically independent channels, separate ADCs/supplies and an independent monitoring SWC to avoid common-cause failure; tolerance and debounce are *(illustrative)* calibration values derived from sensor accuracy, temperature and ageing.

**Rule references.** MISRA C:2025 Rule 10.1/10.3/10.4 (unsigned essential types, no implicit signed/unsigned mixing), Rule 12.1 (parentheses), Rule 13.5 (no persistent side effects in conditions), Rule 15.5 (single exit); CERT C INT30-C (no unsigned wrap), INT32-C (no signed overflow).

**AUTOSAR / ISO 26262 mapping.** Two `Rte_Read_*` ports from diverse sensor paths; Dem event on persistent divergence; ISO 26262-6:2018 plausibility and diverse redundancy safety mechanisms, with independent safe-state transition.

**Illustrative C snippet (all limits illustrative):**

```c
/* PAT-SWE4-006 - illustrative only: redundant sensor cross-check */
#include <stdint.h>
#include <stdbool.h>

#define RED_TOLERANCE_U16       (30U)     /* illustrative allowed difference */
#define RED_MISMATCH_LIMIT_U8   (2U)      /* illustrative consecutive cycles */

static uint8_t u8_MismatchCnt = 0U;
static bool    b_SafeState = true;

static uint16_t Diff_AbsU16(uint16_t u16_A, uint16_t u16_B)
{
    uint16_t u16_Diff = 0U;
    if (u16_A >= u16_B)
    {
        u16_Diff = (uint16_t)(u16_A - u16_B);
    }
    else
    {
        u16_Diff = (uint16_t)(u16_B - u16_A);
    }
    return u16_Diff;
}

static bool Red_Evaluate(uint16_t u16_Primary, uint16_t u16_Secondary)
{
    uint16_t u16_Diff = Diff_AbsU16(u16_Primary, u16_Secondary);

    if (u16_Diff <= RED_TOLERANCE_U16)
    {
        if (u8_MismatchCnt > 0U)
        {
            u8_MismatchCnt--;
        }
        if (u8_MismatchCnt == 0U)
        {
            b_SafeState = false;      /* agreement: leave safe state */
            (void)Dem_SetEventStatus(EVENT_SENSOR_REDUNDANCY_U16,
                                     DEM_EVENT_STATUS_PASSED);
        }
    }
    else
    {
        if (u8_MismatchCnt < RED_MISMATCH_LIMIT_U8)
        {
            u8_MismatchCnt++;
        }
        if (u8_MismatchCnt >= RED_MISMATCH_LIMIT_U8)
        {
            b_SafeState = true;       /* confirmed divergence: safe state */
            (void)Dem_SetEventStatus(EVENT_SENSOR_REDUNDANCY_U16,
                                     DEM_EVENT_STATUS_FAILED);
        }
    }
    return b_SafeState;               /* true = inhibit actuation */
}
```

**Verification evidence.** Unit tests at exact tolerance boundary (`RED_TOLERANCE_U16` and `+1U`), sustained divergence confirming safe state within FTTI, and single-cycle glitch not tripping safe state; HIL offset/fault injection on each channel independently.

---

### PAT-SWE4-007: WCET/RAM budgeting and runnable task-period guard

**Rationale.** Safety functions depend on both correct values and correct timing. Static RAM/stack budgeting prevents overflow; a runnable-level timer check detects CPU overload, task-period jitter or a stalled scheduler before the violation silently stretches FTTI. Unsigned modular subtraction of timestamps handles hardware counter wrap provided the elapsed interval is bounded to less than half the counter range.

**ASIL applicability.** QM-A: recommended for resource planning. ASIL C-D: timing protection (AUTOSAR OS execution-time/deadline monitoring or equivalent) plus WCET evidence and worst-case stack/RAM analysis are expected; a local runnable guard is an additional detection layer, not a substitute for OS-level timing protection.

**Rule references.** MISRA C:2025 Rule 21.3 (no heap), Rule 10.3/10.4 (fixed-width unsigned timestamps), Rule 12.1 (parentheses), Rule 14.4 (essentially Boolean controlling expressions), Rule 8.7 (static timestamp state); CERT C INT30-C (unsigned modular difference and bounded comparison), MEM31-C, ARR30-C.

**AUTOSAR / ISO 26262 mapping.** AUTOSAR OS task timing protection, `Gpt_GetTimeElapsed` or STM counter (illustrative API), WdgIf; AP counterpart is Platform Health Management Alive/Deadline/Logical supervision ([AUTOSAR AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), accessed 2026-12-25). ISO 26262-6:2018 timing and resource verification.

**Illustrative C snippet (all timing budgets illustrative):**

```c
/* PAT-SWE4-007 - illustrative only: runnable period and WCET guard */
#include <stdint.h>
#include <stdbool.h>

#define TASK_PERIOD_MIN_US      (9000U)   /* illustrative 10 ms task +/-10% */
#define TASK_PERIOD_MAX_US      (11000U)
#define RUNNABLE_WCET_BUDGET_US (150U)    /* illustrative WCET budget */

static uint32_t u32_LastStartUs = 0U;
static bool     b_TimingHealthy = true;

static bool Timing_CheckPeriod(uint32_t u32_NowUs, uint32_t * const pu32_DeltaUs)
{
    uint32_t u32_Delta = u32_NowUs - u32_LastStartUs; /* unsigned wrap OK */
    bool     b_Ok = false;

    if ((u32_Delta >= TASK_PERIOD_MIN_US) &&
        (u32_Delta <= TASK_PERIOD_MAX_US))
    {
        b_Ok = true;
    }
    else
    {
        b_TimingHealthy = false;
        (void)Dem_SetEventStatus(EVENT_TASK_PERIOD_U16,
                                 DEM_EVENT_STATUS_FAILED);
    }
    u32_LastStartUs = u32_NowUs;
    *pu32_DeltaUs = u32_Delta;
    return b_Ok;
}

static void Timing_CheckWcet(uint32_t u32_ElapsedUs)
{
    if (u32_ElapsedUs <= (uint32_t)RUNNABLE_WCET_BUDGET_US)
    {
        b_TimingHealthy = true;
        (void)Dem_SetEventStatus(EVENT_TASK_PERIOD_U16,
                                 DEM_EVENT_STATUS_PASSED);
    }
    else
    {
        b_TimingHealthy = false;
        (void)Dem_SetEventStatus(EVENT_TASK_WCET_U16,
                                 DEM_EVENT_STATUS_FAILED);
    }
}

void Runnable_WithTimingGuard(void)
{
    uint32_t u32_StartUs = Gpt_GetTimeElapsed(GPT_TIMER_1_U8);
    uint32_t u32_DeltaUs = 0U;
    uint32_t u32_ElapsedUs = 0U;

    (void)Timing_CheckPeriod(u32_StartUs, &u32_DeltaUs);
    /* ... bounded, static-only safety work ... */
    u32_ElapsedUs = Gpt_GetTimeElapsed(GPT_TIMER_1_U8) - u32_StartUs;
    Timing_CheckWcet(u32_ElapsedUs);
}
```

**Verification evidence.** Worst-case execution-time measurement on target compiler/hardware plus map-file RAM/stack budget check; unit test with injected period 8999/11001 us and WCET 151 us; counter-wrap test across `UINT32_MAX`.

---

### PAT-SWE4-008: Safe-state hardware inhibit, watchdog servicing and Dem event healing

**Rationale.** Software-only command inhibition is insufficient when the CPU, RAM or software path itself is faulty. A hardware inhibit latch (or PMIC/eFuse disable, independent shutdown pin) forces the actuator into safe state independently of the nominal command path. Watchdog servicing is gated on the full set of safety preconditions: **do not service the watchdog in a fault or safe-state branch**, otherwise a permanently stuck process can stay alive. Dem event healing requires a defined number of consecutive healthy cycles so intermittent faults are not erased.

**ASIL applicability.** ASIL B-D for a dedicated hardware inhibit/safe-state path; ASIL C-D for watchdog supervision and logical/alive monitoring. The inhibit path must be independent of the monitored function to support the FFI and independence arguments (ISO 26262-6:2018).

**Rule references.** MISRA C:2025 Rule 15.5 (single exit), Rule 16.1/16.3 (well-formed switch and unconditional break terminating each non-empty clause, where a switch is used), Rule 13.5 (no persistent side effects in `&&`/`||` operands), Rule 10.3 (unsigned healing counter); CERT C EXP33-C (initialized counters), INT30-C (saturating heal counter). AUTOSAR WdgIf/WdgM, Dem event status, and AP PHM hardware watchdog handling.

**AUTOSAR / ISO 26262 mapping.** `WdgIf_SetTriggerCondition` or `Wdg_SetTriggerCondition` called only on the healthy path; `Dem_SetEventStatus(PASSED)` after configured healing; safe state is latching until explicit recovery conditions (for example standstill, valid sensors, cleared diagnostic). Do not use UDS `0x85` ControlDTCSetting to hide safety DTCs.

**Illustrative C snippet (all counters and event IDs illustrative):**

```c
/* PAT-SWE4-008 - illustrative only: fail-safe inhibit + conditional watchdog */
#include <stdint.h>
#include <stdbool.h>

#define HEAL_CYCLES_U8          (10U)     /* illustrative consecutive OK cycles */
#define DEM_EVENT_STATUS_FAILED (0x01U)   /* symbolic values shown for clarity */
#define DEM_EVENT_STATUS_PASSED (0x02U)

static uint8_t u8_HealthyStreak = 0U;
static bool    b_LatchedSafe = true;      /* start in safe state */

static void Safe_EnterLatch(void)
{
    b_LatchedSafe = true;
    u8_HealthyStreak = 0U;
    Hw_SetInhibitLatch(HW_INHIBIT_ASSERTED);   /* hardware-safe output */
    Hw_WriteGpioEnable(HW_ENABLE_DEASSERTED);
    (void)Dem_SetEventStatus(EVENT_SAFE_STATE_U16, DEM_EVENT_STATUS_FAILED);
    /* Deliberately no watchdog service on this path */
}

static void Safe_Evaluate(bool b_E2eOk, bool b_DualInvertedOk,
                          bool b_TimingOk, bool b_AuthOk)
{
    bool b_AllPreconditions = false;

    if ((b_E2eOk == true) && (b_DualInvertedOk == true) &&
        (b_TimingOk == true) && (b_AuthOk == true))
    {
        b_AllPreconditions = true;
    }

    if (b_AllPreconditions == true)
    {
        if (u8_HealthyStreak < HEAL_CYCLES_U8)
        {
            u8_HealthyStreak++;
        }
        if (u8_HealthyStreak >= HEAL_CYCLES_U8)
        {
            b_LatchedSafe = false;
            Hw_SetInhibitLatch(HW_INHIBIT_RELEASED);
            (void)Dem_SetEventStatus(EVENT_SAFE_STATE_U16,
                                     DEM_EVENT_STATUS_PASSED);
            (void)WdgIf_SetTriggerCondition(0U);   /* healthy path only */
        }
    }
    else
    {
        Safe_EnterLatch();
    }
}
```

**Verification evidence.** Fault injection of each precondition (E2E, dual-inverted storage, timing, authentication) verifies hardware inhibit assertion, absence of watchdog trigger during fault, latching behaviour, and healing only after `HEAL_CYCLES_U8` healthy cycles; bench measurement of safe-state entry time against FTTI.

---

### PAT-SWE4-009: UDS SecurityAccess (0x27) vs Authentication (0x29) authentication gate

**Rationale.** Externally reachable diagnostic services can write coding, run actuator routines and flash firmware. SecurityAccess (`0x27`) is a legacy unidirectional seed/key unlock with odd `requestSeed`/even `sendKey` subfunctions, NRCs `0x35`/`0x36`/`0x37`, an attempt counter with lockout, and mandatory re-lock on session change, S3 timeout or reset. ISO 14229-1:2020 added Authentication (`0x29`) with certificate/mutual authentication and NRC `0x34 authenticationRequired`; prefer `0x29` for new security concepts and high-privilege operations, with TLS on DoIP and gateway firewalling. Never store plaintext keys in `.rodata` and never implement cryptography inside an application SWC: use Dcm/Csm/HSM callouts. Security is QM under ISO/SAE 21434, but it must not be able to bypass safety inhibits (FFI).

**ASIL applicability.** QM (security control, ISO/SAE 21434 TARA and UNECE R155 CSMS context). For safety-related diagnostic overrides (for example `0x2F` IOControl, `0x31` RoutineControl), combine this gate with the ASIL-rated standstill/interlock and timeout guards; authentication is not a safety mechanism by itself.

**Rule references.** MISRA C:2025 Rule 18.1/18.8 (fixed buffers, no out-of-bounds access), Rule 21.3 (no dynamic allocation for seed/certificate buffers), Rule 10.3/10.4 (fixed-width status and counter types), Rule 8.7 (internal linkage for file-scope hidden state); CERT C ARR30-C (array bounds), INT31-C (integer conversion), MEM31-C.

**AUTOSAR / ISO 26262 mapping.** AUTOSAR CP SWS DCM R23-11 security/authentication state per diagnostic connection and `GetSeed`/`CompareKey` callouts; CSM/HSM for cryptographic primitives; Dem/security-event log for repeated failures. ISO 14229-1:2020 and ISO/SAE 21434:2021.

**Illustrative C snippet (illustrative gate; crypto delegated to Dcm/Csm/HSM):**

```c
/* PAT-SWE4-009 - illustrative only: diagnostic privilege gate */
#include <stdint.h>
#include <stdbool.h>

#define AUTH_LEVEL_NONE_U8      (0U)
#define AUTH_LEVEL_0X27_L1_U8   (1U)
#define AUTH_LEVEL_0X29_CERT_U8 (2U)
#define AUTH_FAIL_LOCK_U8       (3U)      /* illustrative attempt limit */

#define NRC_AUTHENTICATION_REQUIRED_U8 (0x34U)
#define NRC_SECURITY_ACCESS_DENIED_U8  (0x33U)

static uint8_t u8_ActiveAuthLevel = AUTH_LEVEL_NONE_U8;
static uint8_t u8_FailedAttempts = 0U;

static void Auth_OnSessionChangeOrS3Timeout(void)
{
    u8_ActiveAuthLevel = AUTH_LEVEL_NONE_U8;   /* mandatory re-lock */
    u8_FailedAttempts = 0U;
}

static void Auth_OnKeyOrCertFailure(void)
{
    if (u8_FailedAttempts < AUTH_FAIL_LOCK_U8)
    {
        u8_FailedAttempts++;
    }
    if (u8_FailedAttempts >= AUTH_FAIL_LOCK_U8)
    {
        u8_ActiveAuthLevel = AUTH_LEVEL_NONE_U8;
        (void)Dem_SetEventStatus(EVENT_DIAG_AUTH_FAIL_U16,
                                 DEM_EVENT_STATUS_FAILED);
    }
}

static uint8_t Auth_CheckPrivilege(bool b_WantsHighPrivilege)
{
    uint8_t u8_Nrc = 0U;                       /* 0U = allowed */
    bool    b_Ok = false;

    if (b_WantsHighPrivilege == true)
    {
        /* Prefer 0x29 certificate authentication where supported */
        b_Ok = (u8_ActiveAuthLevel >= AUTH_LEVEL_0X29_CERT_U8);
        if (b_Ok == false)
        {
            u8_Nrc = NRC_AUTHENTICATION_REQUIRED_U8;
        }
    }
    else
    {
        /* Legacy 0x27 seed/key gate for lower-privilege services */
        b_Ok = (u8_ActiveAuthLevel >= AUTH_LEVEL_0X27_L1_U8);
        if (b_Ok == false)
        {
            u8_Nrc = NRC_SECURITY_ACCESS_DENIED_U8;
        }
    }
    return u8_Nrc;
}
```

**Verification evidence.** Conformance tests for `0x27` odd/even subfunctions, NRC `0x35`/`0x36`/`0x37`, lockout and re-lock; `0x29` positive/negative paths and NRC `0x34`; fuzzing of seed/key and certificate buffers; penetration test for safety-inhibit bypass.

---

### PAT-SWE4-010: OTA signature/hash verification before activation

**Rationale.** An over-the-air update is externally supplied data and a prime attack surface. Authenticity (asymmetric signature over the signed manifest/image) and integrity (hash/MAC over every image block, including the full fixed-length digest comparison with no early exit on mismatch) must be verified in a known-good boot or update agent **before** changing the active partition, boot pointer or rollback counter. On any failure, keep the previously active image and report a Dem/UCM rollback event. ISO 24089:2023 governs software update engineering; UNECE R156 SUMS is a manufacturer-level approval, not an ECU certificate.

**ASIL applicability.** QM (cybersecurity and update integrity under ISO/SAE 21434 and ISO 24089). For an ASIL-rated ECU, a verified image still requires safety validation/confirmation before activation; cryptographic success is not functional-safety approval. FFI: an unverified candidate must never be able to write the active slot or safety configuration.

**Rule references.** MISRA C:2025 Rule 21.3 (no dynamic allocation for image/digest buffers), Rule 18.1/18.8 (bounded, fixed-size buffers), Rule 9.1 (explicit initialization), Rule 10.3/10.4 (fixed-width version and digest types), Rule 15.5 (single exit); CERT C ARR30-C (no out-of-bounds buffer access), EXP33-C (initialized digest), INT30-C (no version/counter wrap).

**AUTOSAR / ISO 26262 mapping.** AUTOSAR AP UCM (update and rollback via State Management and A/B partitions) or Classic OEM update manager; CSM/HSM for signature and hash; Dem event for failed verification; secure boot anchors the chain of trust.

**Illustrative C snippet (API names illustrative; full-length digest compare avoids an early timing leak):**

```c
/* PAT-SWE4-010 - illustrative only: verify before activation */
#include <stdint.h>
#include <stdbool.h>

#define OTA_DIGEST_LEN_U8       (32U)     /* illustrative SHA-256 digest */

static uint8_t au8_CalcDigest[OTA_DIGEST_LEN_U8] = {0U};
static uint8_t au8_SignedDigest[OTA_DIGEST_LEN_U8] = {0U};

static bool Ota_DigestEqualFullLength(const uint8_t * const pau8_A,
                                      const uint8_t * const pau8_B)
{
    uint8_t u8_Idx = 0U;
    uint8_t u8_Diff = 0U;                  /* accumulate, no early exit */

    if ((pau8_A != NULL) && (pau8_B != NULL))
    {
        for (u8_Idx = 0U; u8_Idx < OTA_DIGEST_LEN_U8; u8_Idx++)
        {
            u8_Diff |= (uint8_t)(pau8_A[u8_Idx] ^ pau8_B[u8_Idx]);
        }
    }
    else
    {
        u8_Diff = 1U;
    }
    return (u8_Diff == 0U);
}

static bool Ota_VerifyBeforeActivate(uint32_t u32_CandidateVersion,
                                     uint32_t u32_ActiveVersion,
                                     const uint8_t * const pau8_Image,
                                     uint32_t u32_ImageLen)
{
    bool b_SigOk = false;
    bool b_HashOk = false;
    bool b_Activate = false;

    /* Crypto primitives provided by Csm/HSM; buffers are static, bounded */
    b_SigOk = Csm_VerifySignatureOta(pau8_Image, u32_ImageLen,
                                     au8_SignedDigest, OTA_DIGEST_LEN_U8);
    b_HashOk = Csm_ComputeHashOta(pau8_Image, u32_ImageLen,
                                  au8_CalcDigest, OTA_DIGEST_LEN_U8);

    if ((b_SigOk == true) && (b_HashOk == true) &&
        (Ota_DigestEqualFullLength(au8_CalcDigest, au8_SignedDigest) == true) &&
        (u32_CandidateVersion > u32_ActiveVersion))
    {
        b_Activate = true;
        (void)Ota_SetDualInvertedActiveSlot(OTA_SLOT_CANDIDATE_U8);
    }
    else
    {
        (void)Dem_SetEventStatus(EVENT_OTA_VERIFY_FAIL_U16,
                                 DEM_EVENT_STATUS_FAILED);
        /* Keep previously active slot; no activation, rollback to known good */
    }
    return b_Activate;
}
```

**Verification evidence.** Test corrupted signature, single-bit image corruption, digest mismatch, version rollback and power loss during staging; confirm active slot is unchanged on all negative cases and that digest compare cost is constant for fixed digest length.

---

## Safe-State Guard Architecture

The flowchart below shows the common SWE.4 guard chain reused by the patterns above. Every safety-related actuation passes ordered gates in code; any failed gate drives a latching hardware inhibit, reports to Dem, and suppresses watchdog service until healthy healing completes. Traceability: `PAT-SWE4-003`, `PAT-SWE4-004`, `PAT-SWE4-005`, `PAT-SWE4-006`, `PAT-SWE4-007`, `PAT-SWE4-008`, `PAT-SWE4-009`.

```mermaid
flowchart TD
    IN["RTE or bus input<br/>raw signal or E2E PDU"] --> E2E{"E2E_P01Check<br/>CRC and counter OK"}
    E2E -->|"no"| SAFE["Latching safe state<br/>inhibit actuator"]
    E2E -->|"yes"| PLAUS{"Debounce and<br/>plausibility pass"}
    PLAUS -->|"no"| SAFE
    PLAUS -->|"yes"| RED{"Redundant sensor<br/>cross-check pass"}
    RED -->|"no"| SAFE
    RED -->|"yes"| DUAL{"Dual-inverted enable<br/>0xAA and 0x55 valid"}
    DUAL -->|"no"| SAFE
    DUAL -->|"yes"| TIMING{"WCET and task period<br/>within budget"}
    TIMING -->|"no"| SAFE
    TIMING -->|"yes"| AUTH{"Safety precondition and<br/>diagnostic auth gate OK"}
    AUTH -->|"no"| SAFE
    AUTH -->|"yes"| DRV["GPIO or H-bridge enable<br/>with output readback"]
    SAFE --> INH["Independent hardware<br/>inhibit latch"]
    SAFE --> DEM["Dem_SetEventStatus<br/>FAILED"]
    INH --> WDG["Watchdog service<br/>healthy path only"]
    DEM --> HEAL["Consecutive OK healing<br/>Dem_SetEventStatus PASSED"]
    HEAL --> WDG
    DRV --> WDG
```

---

## Pattern-to-Chain Mapping

All linked level-chain documents were present at the time of writing; if a target is later moved, treat the entry as a planned link and update the path. SWE.4 anchors are real IDs in those documents.

| Pattern | Feature / ECU chain | Canonical IDs and SWE.4 anchor | Mapping note |
|---|---|---|---|
| `PAT-SWE4-001` | [EPB chain](../05-scenarios/chains/EPB_electric-parking-brake.md) | `SWE4-EPB-001`, `SF-EPB-005`, `REQ-CHASSIS-BRK-004` | Static tables, no heap in ASIL D clamp runnable |
| `PAT-SWE4-001` | [Spec 001 walk-away locking](../../specs/001-walk-away-locking/level-chain.md) | `SWE4-WAL-001`, `REQ-BODY-DOOR-014` | Static allocation in BCM/DDM locking path |
| `PAT-SWE4-001` | [ZC ECU chain](../../ecus/zone-controller/level-chain.md) | `SWE4-ZC-001`, `SWE4-ZC-201`, `REQ-ZC-GATEWAY-001` | Static route table with bounded loop |
| `PAT-SWE4-002` | [Spec 002 auto light control](../../specs/002-auto-light-control/level-chain.md) | `SWE4-ALC-001`, `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012` | Bounded sensor/debounce loop with explicit init |
| `PAT-SWE4-002` | [BCM ECU chain](../../ecus/bcm/level-chain.md) | `SWE4-BCM-001`, `REQ-BCM-LIGHT-001` | Deterministic channel iteration |
| `PAT-SWE4-003` | [Spec 003 anti-pinch window](../../specs/003-anti-pinch-window/level-chain.md) | `SWE4-APW-001`, `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007` | Debounce and plausibility before reversal command |
| `PAT-SWE4-003` | [Lighting driver ECU chain](../../ecus/lighting-driver/level-chain.md) | `SWE4-LDR-001`, `REQ-BODY-EXT-011` | Sensor fail/debounce persistence |
| `PAT-SWE4-004` | [EPB chain](../05-scenarios/chains/EPB_electric-parking-brake.md) | `SWE4-EPB-001`, `SF-EPB-005` | `0xAA`/`0x55` clamp enable before GPIO |
| `PAT-SWE4-004` | [Spec 003 anti-pinch window](../../specs/003-anti-pinch-window/level-chain.md) | `SWE4-APW-001`, `REQ-BODY-WIN-002` | Dual-inverted enable before H-bridge reverse |
| `PAT-SWE4-004` | [Door module ECU chain](../../ecus/door-module/level-chain.md) | `SWE4-DDM-001`, `SWE4-DDM-004`, `REQ-DDM-WIN-002` | Dual-inverted motor-enable and DIAG override storage |
| `PAT-SWE4-005` | [ZC ECU chain](../../ecus/zone-controller/level-chain.md) | `SWE4-ZC-101`, `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` | E2E CRC/counter and Dem before eFuse energization |
| `PAT-SWE4-005` | [Diagnostics platform chain](../03-platform/diagnostics/level-chain.md) | `SWE4-DIAG-001`, `REQ-BCM-DIAG-005`, `REQ-DDM-DIAG-007` | E2E/timeout check before `Dem_SetEventStatus` |
| `PAT-SWE4-006` | [Spec 003 anti-pinch window](../../specs/003-anti-pinch-window/level-chain.md) | `SWE4-APW-001`, `REQ-BODY-WIN-007` | Hall versus current plausibility, safe stop |
| `PAT-SWE4-006` | [VCU ECU chain](../../ecus/vehicle-control-unit/level-chain.md) | `SWE4-VCU-001`, `SWE4-VCU-002` | Redundant pedal/torque cross-check and limp state |
| `PAT-SWE4-007` | [Spec 002 auto light control](../../specs/002-auto-light-control/level-chain.md) | `SWE4-ALC-002`, `REQ-NF-001` | WCET and RAM budget in cyclic runnable |
| `PAT-SWE4-007` | [EPB chain](../05-scenarios/chains/EPB_electric-parking-brake.md) | `SWE4-EPB-001` | 10 ms task period and 150 us WCET *(illustrative)* |
| `PAT-SWE4-008` | [EPB chain](../05-scenarios/chains/EPB_electric-parking-brake.md) | `SWE4-EPB-001`, `SF-EPB-005` | Hardware clamp inhibit and watchdog gating |
| `PAT-SWE4-008` | [Diagnostics platform chain](../03-platform/diagnostics/level-chain.md) | `SWE4-DIAG-001`, `REQ-BODY-SYS-027` | Dem healing and safe-state interlocks |
| `PAT-SWE4-009` | [Diagnostics platform chain](../03-platform/diagnostics/level-chain.md) | `SWE4-DIAG-001`, `SEC-DIAG-001`, `SEC-DIAG-002` | `0x27` seed/key versus `0x29` authentication gate |
| `PAT-SWE4-009` | [BCM ECU chain](../../ecus/bcm/level-chain.md) | `SWE4-BCM-001`, `REQ-BCM-DIAG-004` | Diagnostic unlock before coding/IOControl |
| `PAT-SWE4-010` | [OTA platform chain](../03-platform/ota/level-chain.md) | `SWE4-OTA-001`, `SWE4-OTA-002`, `SWE4-OTA-003` | Signature/hash check and dual-inverted slot state before activation |
| `PAT-SWE4-010` | [ZC ECU chain](../../ecus/zone-controller/level-chain.md) | `SWE4-ZC-002`, `SWE4-ZC-401`, `REQ-ZC-UPDATE-002` | CRC and monotonic counter before bank swap |
| `PAT-SWE4-001` + `PAT-SWE4-004` | [Spec 001 walk-away locking](../../specs/001-walk-away-locking/level-chain.md) | `SWE4-WAL-002`, `REQ-001`, `REQ-BODY-DOOR-014` | Static guard and dual-inverted lock-enable storage |
| `PAT-SWE4-005` + `PAT-SWE4-008` | [Spec 002 auto light control](../../specs/002-auto-light-control/level-chain.md) | `SWE4-ALC-001`, `REQ-IF-001` | E2E protection and fail-safe lamp de-energize |

---

## Reality Cross-Check

| Claim | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| MISRA C:2025 was published in March 2025 as an incremental update to MISRA C:2012 supporting C11/C18, with atomic "one rule, one issue" splits and no tool-less use option | [MISRA C](https://misra.org.uk/misra-c/) (accessed 2026-12-26) | Standard / Verified |
| SEI CERT C rules referenced here exist with the stated titles: MEM31-C, MEM35-C, ARR30-C, ARR32-C, EXP33-C, INT30-C, INT31-C, INT32-C | [SEI CERT C Coding Standard](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/), [MEM rules](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/memory-management-mem/), [ARR rules](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/arrays-arr/), [INT rules](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/integers-int/) (accessed 2026-12-26) | Standard / Verified |
| AUTOSAR E2E Profile 01 provides `E2E_P01Protect`/`E2E_P01Check`, `E2E_P01ConfigType` with `CRCOffset` and `CounterOffset`, and `E2E_P01CheckStatusType` values `OK`, `OKSOMELOST`, `INITIAL`, `NONEWDATA`, `REPEATED`, `SYNC` | [AUTOSAR CP SWS E2E Library R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) | Standard / Verified |
| RTE mediates SWC communication; Dcm manages diagnostics including security/authentication state and `GetSeed`/`CompareKey` callouts; Dem stores DTC events and UDS status; AP PHM handles Alive/Deadline/Logical supervision and watchdog; AP UCM handles update and rollback | [AUTOSAR CP SWS RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), [CP SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf), [AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf), [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) (accessed 2026-12-25) | Standard / Verified |
| ISO 26262:2018 Part 6 covers software-level product development (unit design/verification, safety mechanisms, FFI); ASIL comes from HARA, not from a function name or coding pattern | [ISO 26262-6:2018](https://www.iso.org/standard/68388.html), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-25); [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) section 4.1 | Standard / Verified |
| UDS SecurityAccess `0x27` is weak by itself; ISO 14229-1:2020 introduced Authentication `0x29` with NRC `0x34 authenticationRequired`; R155/R156 are manufacturer-level CSMS/SUMS approvals, not ECU certifications | [ISO 14229-1:2020](https://www.iso.org/standard/72439.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023](https://www.iso.org/standard/77796.html), [VCA R155/R156 guidance](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) (accessed 2026-12-25) | Standard / Verified |
| `0xAA`/`0x55` dual-inverted storage, debounce counters, tolerances, WCET/RAM budgets, healing counts, Dem event IDs and all numeric snippet values | This library and the linked feature chains | (illustrative) engineering examples; calibrate per project HARA, timing analysis and Dem configuration |
| GitHub renders Mermaid `flowchart` in Markdown; quote labels containing punctuation and verify with the deployed Mermaid version | [GitHub Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams), [Mermaid Flowchart Syntax](https://mermaid.js.org/syntax/flowchart.html) (accessed 2026-12-25) | Reference / Verified; diagram validated with `node scripts/validate-mermaid.mjs` |

---

## References

1. [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and Spec Kit V-Model Playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) - accessed 2026-12-26, repo baseline (Standard).
2. [Reality Check Report](../../docs/reality-check/REALITY_CHECK_REPORT.md) and [Source Register](../../docs/reality-check/SOURCES.md) - accessed 2026-12-26, verified source register (Verified).
3. [MISRA C](https://misra.org.uk/misra-c/) (MISRA C:2025 published March 2025) - accessed 2026-12-26, Standard.
4. [SEI CERT C Coding Standard](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/) with [MEM](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/memory-management-mem/), [ARR](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/arrays-arr/) and [INT](https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/rules/integers-int/) rule catalogues - accessed 2026-12-26, Standard.
5. [ISO 26262-6:2018 Product development at the software level](https://www.iso.org/standard/68388.html) and [ISO 26262-3:2018 Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25, Standard.
6. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), [CP SWS RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf), [CP SWS E2E Library R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) - accessed 2026-12-25/26, Standard.
7. [AUTOSAR CP SWS DCM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) and [CP SWS DEM R23-11](https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) - accessed 2026-12-25, Standard.
8. [AUTOSAR AP SWS PHM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_PlatformHealthManagement.pdf) and [AP SWS UCM R24-11](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25, Standard.
9. [ISO 14229-1:2020 UDS](https://www.iso.org/standard/72439.html), [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [ISO 24089:2023 Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25, Standard.
10. [VCA - Cyber Security and Software Updating (UNECE R155/R156)](https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/) - accessed 2026-12-25, Reference (regulator guidance).
11. [GitHub Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) and [Mermaid Flowchart Syntax](https://mermaid.js.org/syntax/flowchart.html) - accessed 2026-12-25, Reference.

---
*See also: [Decomposition standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | [SWC design method](swc-design-method.md) | [Level-chain template](../../templates/level-chain-template.md)*
