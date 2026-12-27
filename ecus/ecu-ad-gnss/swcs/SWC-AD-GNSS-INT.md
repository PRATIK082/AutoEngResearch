# SWC-AD-GNSS-INT

**Parent ECU:** `ECU-AD-GNSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

### 6.2 `SWC-AD-GNSS-INT` — Spoofing, Jamming and Integrity Supervisor

**Role:** evaluate RF-domain and navigation-domain evidence to produce one authoritative `IntegrityVerdict` and `SpoofJamFlags` mask. This is the ASIL-D *(illustrative)* safety wrapper of `ECU-AD-GNSS` and the gate for both PVT publication and time discipline. Traces `REQ-AD-GNSS-FUN-004`, `REQ-AD-GNSS-SAF-001`, `REQ-AD-GNSS-SAF-002`, `REQ-AD-GNSS-SAF-005`, `REQ-AD-GNSS-SEC-003`, `UTP-AD-GNSS-001`, `UTP-AD-GNSS-002`.

**AUTOSAR partitioning:** Adaptive Application with lockstep-monitored runnables on `HPC-ADAS`; verdict mirrors over E2E-protected CAN FD to `SAFETY-ISLAND` independent localisation-sufficiency checker.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `GnssObservables`, `AntennaStatus`, `CorrectionState` | in | `SWC-AD-GNSS-RF` | 20 ms *(illustrative)* | C/N0 in dB-Hz *(illustrative)*, AGC, per-band residuals, baseline vector |
| `InsInnovation` | in | `SWC-AD-GNSS-POS` | 20 ms *(illustrative)* | position/velocity innovation and covariance norm |
| `LanePlausibility` | in | `ECU-AD-SF`, `ECU-AD-MAP` | 50 ms *(illustrative)* | lateral lane offset and heading delta consistency |
| `IntegrityVerdict` | out | `SWC-AD-GNSS-POS`, `SWC-AD-GNSS-TIME`, `ECU-AD-ODD` | 20 ms *(illustrative)* | enumerated `NOMINAL` / `DEGRADED` / `SPOOF_SUSPECTED` / `JAM_DETECTED` / `UNAVAILABLE`; dual-inverted safety enable |
| `SpoofJamFlags` | out | `ECU-AD-DC`, `ECU-SY-DEM` | event + 100 ms *(illustrative)* | bitmask with C/N0 step, AGC jump, clock step, baseline violation, auth fail; DID `F7A4` *(illustrative)* |

Diagram D13 — `SWC-AD-GNSS-INT` architecture:

```mermaid
flowchart LR
    O["GnssObservables C/N0 AGC residuals"] --> RG["RF-domain anomaly detector"]
    C["CorrectionState auth and age"] --> RG
    I["InsInnovation and covariance"] --> NG["Navigation-domain innovation check"]
    L["Lane and map plausibility"] --> NG
    RG --> V["Bounded verdict arbiter"]
    NG --> V
    V --> OUT["IntegrityVerdict dual-inverted gate"]
    V --> DEM["Dem and security event reporter"]
    ISL["SAFETY-ISLAND localisation checker"] <-- "E2E Profile 5 CAN FD mirror" --> OUT
```

Diagram D14 — `SWC-AD-GNSS-INT` verdict decision with explicit fail-safe branch:

```mermaid
flowchart TD
    A["RF and navigation anomaly scores"] --> B{"RF C/N0 AGC or baseline anomaly over debounce?"}
    B -->|"yes"| S["Set SPOOF_SUSPECTED or JAM_DETECTED"]
    B -->|"no"| C{"INS innovation and lane plausibility within bound?"}
    C -->|"no"| S
    C -->|"yes"| D{"Correction auth and time continuity OK?"}
    D -->|"no"| E["Set DEGRADED and inhibit time discipline"]
    D -->|"yes"| F["IntegrityVerdict NOMINAL"]
    S --> G["Fail-safe: quarantine RF measurements and deassert TimeValid"]
    E --> G
    G --> H["Publish enlarged accuracy bound and LOCALISATION_DEGRADED"]
    F --> I["Publish nominal PVT and time-valid gate"]
```

**MISRA C:2025 / CERT C oriented integrity guard (`SWE.4`, `UTP-AD-GNSS-002`):** bounded loops, explicit initialisation, no dynamic allocation, no division by zero, conservative fail-safe default and dual-inverted time-valid gate *(illustrative implementation skeleton)*:

```c
#include <stdint.h>
#include <stdbool.h>

#define GNSS_INT_DEBOUNCE_MAX 3U

typedef enum {
    GNSS_VERDICT_UNAVAILABLE = 0U,
    GNSS_VERDICT_DEGRADED = 1U,
    GNSS_VERDICT_SPOOF = 2U,
    GNSS_VERDICT_JAM = 3U,
    GNSS_VERDICT_NOMINAL = 4U
} GnssVerdictType;

typedef struct {
    uint16_t cn0_step_db;
    uint16_t agc_delta;
    uint32_t baseline_residual_mm;
    uint32_t ins_innovation_mm;
    uint8_t auth_fail_count;
    uint8_t time_step_flag;
} GnssEvidenceType;

/* SWE4-AD-GNSS-001: conservative default, bounded debounce, no float division. */
GnssVerdictType Gnss_EvaluateIntegrity(const GnssEvidenceType *ev,
                                       uint8_t debounce_counter)
{
    GnssVerdictType verdict = GNSS_VERDICT_UNAVAILABLE;

    if (ev == NULL) {
        verdict = GNSS_VERDICT_UNAVAILABLE;
    } else if (debounce_counter >= GNSS_INT_DEBOUNCE_MAX) {
        verdict = GNSS_VERDICT_JAM;
    } else if ((ev->auth_fail_count != 0U) || (ev->time_step_flag != 0U)) {
        verdict = GNSS_VERDICT_SPOOF;
    } else if ((ev->cn0_step_db > 6U) || (ev->agc_delta > 10U) ||
               (ev->baseline_residual_mm > 150U) ||
               (ev->ins_innovation_mm > 500U)) { /* thresholds illustrative */
        verdict = GNSS_VERDICT_DEGRADED;
    } else {
        verdict = GNSS_VERDICT_NOMINAL;
    }
    return verdict;
}
```

Diagram D15 — `SWC-AD-GNSS-INT` integrity verdict sequence:

```mermaid
sequenceDiagram
    participant RF as "SWC-AD-GNSS-RF"
    participant POS as "SWC-AD-GNSS-POS"
    participant INT as "SWC-AD-GNSS-INT"
    participant TIM as "SWC-AD-GNSS-TIME"
    participant ODD as "ECU-AD-ODD"
    RF->>INT: "C/N0 AGC baseline and correction state"
    POS->>INT: "INS innovation and covariance"
    INT->>INT: "Debounce three consecutive anomalies"
    alt "two independent indicators agree"
        INT->>POS: "IntegrityVerdict SPOOF_SUSPECTED"
        INT->>TIM: "Deassert TimeValid"
        POS->>ODD: "LOCALISATION_DEGRADED within 20 ms assumption"
    else "no corroborated anomaly"
        INT->>POS: "IntegrityVerdict NOMINAL"
        INT->>TIM: "TimeValid allowed"
    end
```
