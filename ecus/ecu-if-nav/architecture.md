# ECU-IF-NAV Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

## 4. SWC Architecture Overview and Operating Modes

```mermaid
flowchart LR
  TEL["ECU-IF-TEL GNSS and cellular"] --> DR["SWC-IF-NAV-DEADRECK"]
  CDC["ECU-IF-CDC E2E vehicle state"] --> DR
  MAP["SWC-IF-NAV-MAP signed tiles and staleness"] --> ROUTE["SWC-IF-NAV-ROUTE planner and cues"]
  DR --> ROUTE
  ROUTE --> VISS["SWC-IF-NAV-VISS gateway client"]
  VISS --> HUB["HPC-CENTRAL allowlisted broker"]
  HUB --> ICU["ECU-IF-ICU HMI shell"]
  HUB --> ISL["ECU-IF-IC safety island cue consumer"]
  HUB --> ISO["ECU-EN-ISO15118 read-only charging status"]
  VISS --> DEM["ECU-SY-DEM diagnostics"]
```

| SWC | Primary responsibility | ASIL *(illustrative)* | Cycle *(illustrative)* | Runnables |
|---|---|---|---|---|
| `SWC-IF-NAV-MAP` | Tile integrity (CRC/hash), signed compile-date version, staleness age ledger, charging POI filtering | QM(B) | 100 ms / event | `R_TileVerify`, `R_StalenessAge`, `R_PoiFilter` |
| `SWC-IF-NAV-ROUTE` | Route planning, map matching, ISO 15005/15008 cue timing and confidence gating | QM(B) | 100 ms / event | `R_MapMatch`, `R_RoutePlan`, `R_TurnCue` |
| `SWC-IF-NAV-DEADRECK` | Wheel/yaw integration, drift bound, GNSS plausibility and safe fallback pose | QM(B) / ASIL-B(B) supervisor *(illustrative)* | 20 ms | `R_WheelYawFusion`, `R_DriftBound`, `R_PoseGuard` |
| `SWC-IF-NAV-VISS` | VSS/VISS authorisation client, ISO 15118 status consumer, UDS/DoIP/SOVD agent | QM with ASIL-B containment | 50 ms / event | `R_VissPublish`, `R_Iso15118Read`, `R_DiagDispatch` |

```mermaid
stateDiagram-v2
  [*] --> NAV_OFF
  NAV_OFF --> NAV_BOOT: KL30 wake and signed map manifest verified
  NAV_BOOT --> NAV_ACTIVE: GNSS fix and vehicle-state E2E valid
  NAV_ACTIVE --> NAV_DEADRECK: GNSS denied or fix implausible
  NAV_DEADRECK --> NAV_ACTIVE: GNSS valid and drift within bound
  NAV_ACTIVE --> NAV_STALE_DEGRADED: map_age_days above limit or tile CRC fail
  NAV_STALE_DEGRADED --> NAV_ACTIVE: Signed map bundle verified by UCM
  NAV_DEADRECK --> NAV_SAFE_HOLD: Drift bound exceeded or sensor E2E fail
  NAV_STALE_DEGRADED --> NAV_SAFE_HOLD: Confidence below minimum
  NAV_SAFE_HOLD --> NAV_BOOT: Fault cleared and route revalidated
  NAV_ACTIVE --> NAV_OFF: KL30 sleep with route cached
```

---
