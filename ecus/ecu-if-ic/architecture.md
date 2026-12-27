# ECU-IF-IC Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  CDC["ECU-IF-CDC E2E vehicle-state proxy"] --> E2E["SWC-IF-IC-E2E verification"]
  ADAS["HPC-ADAS tell-tale and mrm_state"] --> E2E
  E2E --> TEL["SWC-IF-IC-TELLTALE arbitration"]
  TEL --> LEG["SWC-IF-IC-LEGIB ISO 15008 and 16505 guard"]
  LEG --> GMSL["GMSL2 cluster panel and backlight"]
  FS["SWC-IF-IC-FAILSAFE direct panel fallback"] --> GMSL
  FS --> AUD["ECU-IF-AUD chime request"]
  DISP["ECU-IF-DISP compositor frame_live"] --> FS
  TEL --> DEM["ECU-SY-DEM diagnostics"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-IC-E2E` | CRC/counter/deadline verification, dual-channel plausibility, safe-state selection | ASIL-B(B) | 10 ms / event | `R_CrcCounter`, `R_DeadlineMon`, `R_SafeSelect` |
| `SWC-IF-IC-TELLTALE` | Priority arbitration, dual-inverted tell-tale storage, gauge presentation | ASIL-B(B) (arbitration not decomposed) | 10 ms / event | `R_PrioArb`, `R_DualStore`, `R_TellTaleRender` |
| `SWC-IF-IC-FAILSAFE` | Early boot order, frame liveness, direct panel fallback, backlight cold-crank guard | ASIL-B(B) | 10 ms supervisor | `R_BootOrder`, `R_FrameLive`, `R_DirectPanel` |
| `SWC-IF-IC-LEGIB` | ISO 15008 legibility supervision, ISO 16505 camera-monitor gate, QM VSS/VISS bridge | ASIL-B(B) guard / QM(B) decoration | 20 ms / event | `R_LegibilityCheck`, `R_MirrorGate`, `R_VissBridge` |

```mermaid
stateDiagram-v2
  [*] --> IC_RESET
  IC_RESET --> IC_EARLY_TELLTALE: Verified boot and independent supply stable
  IC_EARLY_TELLTALE --> IC_NOMINAL: E2E vehicle state and GMSL2 frame_live valid
  IC_NOMINAL --> IC_WARNING: Valid ASIL-B(B) tell-tale or mrm_state active
  IC_WARNING --> IC_NOMINAL: Warning cleared and debounced
  IC_NOMINAL --> IC_E2E_HOLD: CRC counter or deadline failure
  IC_E2E_HOLD --> IC_NOMINAL: Valid E2E stream restored
  IC_E2E_HOLD --> IC_DISPLAY_SAFE: Hold timeout or multiple channel loss
  IC_NOMINAL --> IC_DISPLAY_SAFE: Compositor hang or GMSL2 link-cut
  IC_DISPLAY_SAFE --> IC_EARLY_TELLTALE: Direct panel acknowledged and fault debounced
  IC_NOMINAL --> IC_LEGIB_FALLBACK: ISO 15008 or ISO 16505 condition lost
  IC_LEGIB_FALLBACK --> IC_NOMINAL: Compliant theme and prerequisites restored
```

---
