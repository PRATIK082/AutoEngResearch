# SWC-IF-VR-WAKE

**Parent ECU:** `ECU-IF-VR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-vr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-vr.md).

### 5.1 `SWC-IF-VR-WAKE` — Wake-Word Spotting and Hardware Mute Interlock

**Block architecture (Diagram D1).** Traces `REQ-IF-VR-F01`, `REQ-IF-VR-SEC03`, `REQ-IF-VR-E01`. `R_MuteGuard` verifies the hardware mute line independently of QM software and drives the user-visible recording indication; `R_WakeSpot` runs the always-on keyword model only when capture is permitted. A false wake under RF irradiation or supply dip fails silent by returning to `VR_LISTEN` without emitting an intent.

```mermaid
flowchart LR
  MIC["ECU-IF-MIC A2B PCM"] --> MG["R_MuteGuard hardware mute and indicator"]
  SW["Hardware privacy switch"] --> MG
  MG --> WS["R_WakeSpot always-on keyword model"]
  WS --> ASR["SWC-IF-VR-ASR"]
  MG --> DIA["SWC-IF-VR-DIALOG privacy event"]
  WS --> DEM["ECU-SY-DEM B22A1"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-VR-05`, `REQ-IF-VR-SEC03`, `REQ-IF-VR-S03`.

```mermaid
flowchart TD
  BLK["10 ms audio block"] --> MUTE{"Hardware mute released and privacy switch open"}
  MUTE -- "No" --> OFF["Fail-safe stop capture and assert recording-off indication"]
  MUTE -- "Yes" --> MIC{"A2B PCM and CRC valid"}
  MIC -- "No" --> FAULT["Inhibit wake channel and latch B22A1 or U0100"]
  MIC -- "Yes" --> WAKE{"Wake score above 90 percent assumption"}
  WAKE -- "No" --> IDLE["Stay in VR_LISTEN"]
  WAKE -- "Yes" --> ASR["Forward audio window to local ASR"]
  OFF --> DIA["Report gPTP privacy event"]
  FAULT --> DIA
```

**Sequence diagram (Diagram D3).** Privacy switch, mute interlock and false-wake suppression (traces `UC-IF-VR-05`, `REQ-IF-VR-E01`).

```mermaid
sequenceDiagram
  participant DRV as "Driver privacy switch"
  participant MIC as "ECU-IF-MIC"
  participant WAKE as "SWC-IF-VR-WAKE"
  participant DIA as "SWC-IF-VR-DIALOG"
  participant SOC as "ECU-SY-SOC"
  MIC->>WAKE: A2B PCM block with 16-bit control CRC
  WAKE->>WAKE: R_WakeSpot score above floor
  DRV->>WAKE: Hardware privacy switch engaged
  WAKE->>MIC: Assert hardware mute independent of QM software
  WAKE->>DIA: Recording-off indication and privacy event
  DIA->>SOC: gPTP-stamped privacy state
  Note over WAKE,SOC: "No audio window forwarded after mute assertion"
```

**MISRA/CERT-oriented C snippet (SWE.3/SWE.4, `R_MuteGuard`).** Explicit fail-safe branch and bounded score:

```c
#include <stdint.h>
#include <stdbool.h>

#define VR_WAKE_SCORE_MIN_PCT 90U   /* illustrative SOTIF wake threshold */

uint8_t Vr_WakeGuard(bool hw_mute_released, bool privacy_switch_open,
                     bool a2b_pcm_valid, uint8_t wake_score_pct,
                     bool *start_asr)
{
    uint8_t rc = 1U;                /* fail-safe: no ASR window */
    if (start_asr == NULL) {
        return 1U;
    }
    *start_asr = false;
    if ((hw_mute_released == true) && (privacy_switch_open == true) &&
        (a2b_pcm_valid == true) && (wake_score_pct >= VR_WAKE_SCORE_MIN_PCT)) {
        *start_asr = true;
        rc = 0U;
    }
    return rc;
}
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_MicPcm` | In | Beam-formed 48 kHz PCM from `ECU-IF-MIC` | PCM block | 10 ms | A2B 16-bit control CRC [R16] |
| `CH_PrivacySw` | In | Hardware privacy switch and mute feedback | Bool | Event | Dual-inverted hardware interlock |
| `CH_WakeEvt` | Out | Wake event + audio window to `ASR` | Struct | Event | Internal deadline |
| `CH_MuteState` | Out | `mic_mute_state` and recording indication | Bool | Event | Protected to `DIALOG` and `DISPATCH` |

**Scheduling and calibration.** 10 ms audio block *(illustrative)*, ≤ 3 ms WCET *(illustrative)* on NPU/ISP budget. Calibration: wake score floor 90 % *(illustrative SOTIF assumption)*, false-wake cooldown 1 s *(assumption)*, A2B control CRC [R16], cold-crank 2.8 V / 15 ms *(public example [R17])* shall not force mute-state corruption.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Microphone open/short or A2B loss | `R_MuteGuard` PCM/CRC monitor | Inhibit voice channel; keep touch/physical HMI | `B22A1`, `U0100` | `0x19` snapshot; `0x31` mic-loop routine |
| Hardware mute bypass attempt | Dual-inverted feedback comparison | Force mute and report security event | `B22A1` + security event | `0x22` DID `F195`; IdsM log |
| False wake from RF or acoustic noise | Confidence/cooldown and immunity test | Return to `VR_LISTEN` without intent | `B22A1` | `0x19` occurrence counter |
