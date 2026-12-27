# SWC-IF-IC-FAILSAFE

**Parent ECU:** `ECU-IF-IC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ic.md).

### 5.3 `SWC-IF-IC-FAILSAFE` — Early Boot, Frame Liveness and Direct Panel Fallback

**Block architecture (Diagram D7).** Traces `REQ-IF-IC-P02`, `REQ-IF-IC-F03`, `REQ-IF-IC-S03`, `REQ-IF-IC-E02`. The supervisor owns boot order so that the tell-tale surface is live before any QM welcome surface is composited *(assumption; < 1 s cold-start public benchmark [D5 web evidence §1.2])*. It monitors `frame_live`, `gmsl2_link_state` and backlight current/temperature; on liveness expiry or link-cut it bypasses QM guests and drives the direct panel fallback plus an acoustic warning request.

```mermaid
flowchart LR
  PWR["ECU-EN-PWR independent supply"] --> BO["R_BootOrder early tell-tale first"]
  QM["QM compositor heartbeat"] --> FL["R_FrameLive liveness monitor"]
  GMSL["GMSL2 link status and FEC"] --> FL
  SENS["Backlight current and die temperature"] --> BC["R_BacklightGuard cold-crank and thermal"]
  FL --> DP["R_DirectPanel fail-safe pattern"]
  BO --> DP
  BC --> DP
  DP --> PANEL["Cluster panel"]
  DP --> AUD["ECU-IF-AUD warning chime"]
  DP --> DEM["ECU-SY-DEM B1291 and B1342"]
```

**Decision flowchart with fail-safe branch (Diagram D8).** Traces `UC-IF-IC-04`, `REQ-IF-IC-S03`, `REQ-IF-IC-E02`.

```mermaid
flowchart TD
  TICK["10 ms supervisor tick"] --> LINK{"GMSL2 link and power nominal"}
  LINK -- "No" --> DP["R_DirectPanel bypass QM and assert safe pattern"]
  LINK -- "Yes" --> LIVE{"frame_live within 50 ms illustrative"}
  LIVE -- "No" --> DP
  LIVE -- "Yes" --> CRANK{"Cold crank or junction above 105 degC illustrative"}
  CRANK -- "Yes" --> SHED["Shed RSE amp Wi-Fi dim centre and hold tell-tales"]
  CRANK -- "No" --> NOM["Nominal cluster surface"]
  DP --> CHIME["Request acoustic warning and latch B1291"]
  SHED --> DEM["Report power and thermal state"]
```

**Sequence diagram (Diagram D9).** Compositor freeze, direct panel fallback and recovery (traces `UC-IF-IC-04`, `REQ-IF-IC-F03`).

```mermaid
sequenceDiagram
  participant QM as "QM compositor"
  participant FS as "SWC-IF-IC-FAILSAFE"
  participant PANEL as "Cluster panel"
  participant AUD as "ECU-IF-AUD"
  participant DEM as "ECU-SY-DEM"
  participant BOOT as "ECU-SY-BOOT"
  FS->>PANEL: Early tell-tale surface ready before QM welcome
  QM->>FS: frame_live heartbeat at 16 ms illustrative
  QM--xFS: Heartbeat absent for 50 ms illustrative
  FS->>PANEL: R_DirectPanel bypass QM and assert safe pattern
  FS->>AUD: Request acoustic warning
  FS->>DEM: Latch B1291 with power_mode snapshot
  FS->>BOOT: Quarantine QM guest and request controlled restart
  QM->>FS: Signed boot and frame_live stable
  FS->>PANEL: Clear DISPLAY_SAFE after debounce
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_PwrRail` | In | Independent supply voltage and eFuse state | V, enum | 10 ms | Hardware monitor |
| `CH_FrameLive` | In | `frame_live`, `surface_prio`, `gmsl2_link_state` | Bool, enum | 16 ms *(illustrative)* | Link CRC + frame counter |
| `CH_SensorTemp` | In | `soc_temp`, `backlight_current` | degC, A | 10 ms | Hardware sensor parity |
| `CH_DirectPanel` | Out | Direct fail-safe pattern and backlight enable | Enum + enable | Event | Dual-inverted ASIL-B(B) wire |
| `CH_ShedReq` | Out | Load-shed order to `ECU-IF-CDC` | Enum | Event | Protected channel |

**Scheduling and calibration.** 10 ms cyclic on safety island *(illustrative)*, ≤ 2 ms WCET *(illustrative)*, independent watchdog. Calibration: frame-liveness timeout 50 ms *(illustrative)*, boot-order target safety surface first *(assumption)*, cold-crank ride-through 2.8 V / 15 ms *(public ISO 16750-2 example [R17])*, junction throttle 95 degC and limit 105 degC *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Compositor hang or black screen | `frame_live` expiry | Direct fail-safe panel pattern and chime request | `B1291` | `0x19` snapshot; `0x31` display-liveness routine |
| GMSL2 link-cut or FEC overrun | Link status / FEC counter | Direct panel fallback; isolate link | `B1291`, `B1342` | `0x22` link diagnostics DID |
| Cold-crank backlight brownout | Supply and current monitor | Backlight regulated; shed non-safety loads last | `B1342`, `U2103` | `0x19` occurrence counter; `0x85` denied for safety events |
