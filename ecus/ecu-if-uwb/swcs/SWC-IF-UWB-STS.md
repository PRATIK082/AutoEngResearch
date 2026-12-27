# SWC-IF-UWB-STS

**Parent ECU:** `ECU-IF-UWB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-uwb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-uwb.md).

### 5.1 `SWC-IF-UWB-STS` — HRP STS / CIR Integrity and Ghost-Peak Detection

**Block architecture (Diagram D6).** Traces `REQ-IF-UWB-F01`, `REQ-IF-UWB-F02`, `REQ-IF-UWB-SEC01`.

```mermaid
flowchart LR
  ANC["Anchor HRP I and Q samples"] --> STSC["R_StsCorrelate STS match"]
  KEY["URSK from SESS"] --> STSC
  STSC --> CIR["R_CirPlausibility first path"]
  CIR --> GHOST["R_GhostPeakDetect early peak screen"]
  GHOST -- "plausible" --> TOF["ToF and AoA estimate to GEO"]
  GHOST -- "early peak or STS mismatch" --> DENY["Reject frame and latch B2422"]
  DENY --> SOC["ECU-SY-SOC gPTP event"]
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-UWB-F02`, `REQ-IF-UWB-SEC01`, `REQ-IF-UWB-S02`.

```mermaid
flowchart TD
  FRM["Anchor CIR burst received"] --> STS{"STS correlation above threshold illustrative"}
  STS -- "No" --> DENY["Reject and latch B2422"]
  STS -- "Yes" --> EARLY{"Early leading peak ratio abnormal assumption"}
  EARLY -- "Yes" --> DENY
  EARLY -- "No" --> PWR{"CIR energy and AoA consistent with anchor profile"}
  PWR -- "No" --> DENY
  PWR -- "Yes" --> PASS["Forward ToF and CIR metrics to GEO"]
  DENY --> SOC["gPTP stamped security event to ECU-SY-SOC"]
```

**Sequence diagram (Diagram D8).** Distance-reduction ghost-peak rejection (traces `UC-IF-UWB-02`).

```mermaid
sequenceDiagram
  participant PHONE as Handset secure element
  participant ANC as Distributed UWB anchors
  participant SESS as SWC-IF-UWB-SESS
  participant STS as SWC-IF-UWB-STS
  participant REP as SWC-IF-UWB-REP
  SESS->>PHONE: HRP STS ranging slot with active URSK
  PHONE-->>ANC: STS response plus injected early peak
  ANC->>STS: CIR samples and STS correlation
  STS->>STS: Early-peak and STS mismatch screen fails
  STS--xREP: Deny distance metric and assert fail-deny
  REP->>REP: Latch B2422 and send gPTP event
```

**State machine (Diagram D9).** Traces `REQ-IF-UWB-F01`, `REQ-IF-UWB-F02`.

```mermaid
stateDiagram-v2
  state "CIR Idle" as CIR_IDLE
  state "Correlating STS" as CORRELATING
  state "CIR Plausible" as CIR_PASS
  state "Ghost Peak Reject" as GHOST_REJECT
  [*] --> CIR_IDLE
  CIR_IDLE --> CORRELATING: Ranging slot and URSK active
  CORRELATING --> CIR_PASS: STS and first-path checks pass
  CORRELATING --> GHOST_REJECT: Early peak or STS mismatch
  CIR_PASS --> CIR_IDLE: Metrics forwarded to GEO
  GHOST_REJECT --> CIR_IDLE: B2422 logged and fresh burst
```

**Inputs / outputs.** `CH_AnchorCir` (HRP I/Q and CIR), `CH_Ursk` (from `SESS`, <= 12 h lifetime [R2]), `CH_ToFMetrics` (out to `GEO`), `CH_SecEvent` (out to `REP`). DTCs `B2422`, `B2421`, `U3000` *(illustrative)*; `0x31` CIR self-test requires `0x29`/`0x27` and aborts in drive state *(assumption)*.

MISRA C:2025 / CERT C-oriented guard fragment for `R_GhostPeakDetect` (defensive C snippet, traces `SWE4-IF-UWB-009`):

```c
/* Bounded CIR first-path screen; no dynamic allocation, single exit. */
#include <stdint.h>
#include <stdbool.h>

#define UWB_CIR_MAX_BINS 64U

bool Uwb_CirFirstPathOk(const uint16_t *cir_energy,
                        uint16_t count,
                        uint16_t sts_peak_bin,
                        uint16_t max_early_delta)
{
    bool ok = false;
    uint16_t idx;
    uint32_t early_sum = 0U;
    uint32_t main_sum = 0U;

    if ((cir_energy != NULL) && (count > 0U) && (count <= UWB_CIR_MAX_BINS) &&
        (sts_peak_bin < count))
    {
        for (idx = 0U; idx < count; ++idx)
        {
            if (idx < sts_peak_bin)
            {
                /* Early energy before the STS-correlated peak is bounded. */
                if ((sts_peak_bin - idx) > max_early_delta)
                {
                    early_sum += (uint32_t)cir_energy[idx];
                }
            }
            else
            {
                main_sum += (uint32_t)cir_energy[idx];
            }
        }
        /* Fail-deny by default; ratio threshold is an assumption pending calibration. */
        ok = (main_sum > 0U) && (early_sum <= (main_sum / 8U));
    }
    return ok;
}
```
