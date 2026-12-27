# ECU-IF-AUD Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  MFM["ECU-IF-MFM focus tokens"] --> MIX["SWC-IF-AUD-MIX"]
  VR["ECU-IF-VR voice output"] --> MIX
  ISO["ECU-EN-ISO15118 via HPC-CENTRAL"] --> MIX
  IC["ECU-IF-IC and ECU-IF-HUD chime requests"] --> DUCK["SWC-IF-AUD-DUCK"]
  MIX --> DUCK
  DUCK --> A2B["SWC-IF-AUD-A2BTX A2B single-main"]
  A2B --> AMP["ECU-IF-AMP ZCU-RR class D"]
  A2B --> MIC["ECU-IF-MIC ZCU-FL return PCM"]
  A2B --> RSE["ECU-IF-RSE rear zone"]
  DUCK --> DIAG["SWC-IF-AUD-DIAG"]
  DIAG --> DEM["ECU-SY-DEM and ECU-SY-SOC"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-AUD-MIX` | Source decoding, sample-rate conversion, zone mixing, gain staging | QM(B) | 2 ms / 48 kHz frame *(illustrative)* | `R_SrcDecode`, `R_ZoneMix`, `R_GainStage` |
| `SWC-IF-AUD-DUCK` | Focus-token arbitration, ISO 15005 chime priority, ducking envelope and fail-safe chime cadence | QM(B) / ASIL-A(A) chime gate *(illustrative)* | 1 ms / event *(illustrative)* | `R_FocusArb`, `R_ChimeInject`, `R_DuckEnv` |
| `SWC-IF-AUD-A2BTX` | A2B 48 kHz TDMA scheduling, 16-bit control CRC, break/loss supervision, MOST legacy bridge | QM(B) with ASIL-A containment | 48 kHz frame | `R_TdmaSched`, `R_CrcCheck`, `R_BreakDetect` |
| `SWC-IF-AUD-DIAG` | UDS/DoIP/SOVD, DTC snapshot, `0x31` speaker sweep interlock, VSS/VISS focus publication | QM with safety-event retention | 20 ms / event | `R_DiagDispatch`, `R_SweepGuard`, `R_VissPublish` |

```mermaid
stateDiagram-v2
  [*] --> AUD_OFF
  AUD_OFF --> AUD_SYNC: KL30 wake and A2B 48 kHz sync established
  AUD_SYNC --> AUD_MEDIA: Focus token granted and no warning active
  AUD_MEDIA --> AUD_DUCKED: Priority chime or voice prompt arrives
  AUD_DUCKED --> AUD_MEDIA: Chime complete and debounce elapsed
  AUD_SYNC --> AUD_CHIME_ONLY: Boot or cold crank with media muted
  AUD_MEDIA --> AUD_CHAIN_DEGRADED: A2B CRC or daisy-chain break
  AUD_DUCKED --> AUD_CHAIN_DEGRADED: Downstream subordinate lost
  AUD_CHAIN_DEGRADED --> AUD_CHIME_ONLY: Isolate branch and keep upstream chime group
  AUD_CHIME_ONLY --> AUD_SYNC: Chain recovered and nodes rediscovered
  AUD_MEDIA --> AUD_OFF: KL30 sleep
```

---
