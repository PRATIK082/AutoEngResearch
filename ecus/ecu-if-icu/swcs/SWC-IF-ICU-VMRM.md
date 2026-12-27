# SWC-IF-ICU-VMRM

**Parent ECU:** `ECU-IF-ICU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-icu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-icu.md).

### 5.1 `SWC-IF-ICU-VMRM` — Hypervisor / VM Resource Manager

**Block architecture (Diagram D6).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-P03`, `REQ-IF-ICU-E03`. The supervisor runs in the safety island and holds the authoritative partition configuration; a lightweight QM agent reports guest load. IOMPU violations, budget overrun or frame-liveness expiry escalate to quarantine and controlled guest restart, while the safety island keeps the direct panel fallback armed.

```mermaid
flowchart LR
  CFG["Signed hypervisor partition manifest"] --> PG["R_PartGuard MMU IOMPU setup"]
  MON["On-die thermal and current sensors"] --> BA["R_BudgetArb CPU GPU memory and Ethernet"]
  AGENT["QM guest load agent"] --> BA
  BA --> FL["R_FrameLive compositor heartbeat"]
  FL --> DEC{"Budget or liveness breach"}
  DEC -- "No" --> OK["Guest nominal and safety island armed"]
  DEC -- "Yes transient" --> SHED["Load shed RSE amp Wi-Fi display dim"]
  DEC -- "Yes persistent or IOMPU fault" --> QR["R_GuestRestart quarantine and reset"]
  QR --> SAFE["Safety island direct fail-safe pattern"]
  BA --> DEM["Dem event and gPTP snapshot"]
  QR --> DEM
```

**Decision flowchart (Diagram D7).** Traces `REQ-IF-ICU-S03`, `REQ-IF-ICU-E02`.

```mermaid
flowchart TD
  TICK["10 ms supervisor tick"] --> IOMPU{"IOMPU violation"}
  IOMPU -- "Yes" --> LOCK["Quarantine guest and lock safety surface"]
  IOMPU -- "No" --> TEMP{"Junction above 105 degC illustrative"}
  TEMP -- "Yes" --> THROT["GPU CPU throttle and DTC B1342"]
  TEMP -- "No" --> BUDGET{"Budget overrun for 3 cycles assumption"}
  BUDGET -- "Yes" --> SHED["Shed RSE then amp then Wi-Fi then dim"]
  BUDGET -- "No" --> LIVE{"frame_live within 50 ms illustrative"}
  LIVE -- "Yes" --> NOM["Nominal"]
  LIVE -- "No" --> ESC["Escalate to WBRG DISPLAY_SAFE"]
  THROT --> DEM["Report Dem and keep tell-tales intact"]
  SHED --> DEM
  ESC --> DEM
```

**Sequence diagram (Diagram D8).** Guest hang, quarantine and recovery (traces `UC-IF-ICU-03`, `REQ-IF-ICU-S03`).

```mermaid
sequenceDiagram
  participant GUEST as QM HMI guest
  participant VMRM as SWC-IF-ICU-VMRM
  participant WBRG as SWC-IF-ICU-WBRG
  participant DISP as ECU-IF-DISP
  participant DEM as ECU-SY-DEM
  GUEST->>VMRM: Report 16 ms frame heartbeat
  VMRM->>DISP: Poll frame_live and surface_prio
  DISP--xVMRM: Heartbeat missing for 50 ms illustrative
  VMRM->>WBRG: Assert compositor_liveness_fault
  WBRG->>DISP: Claim direct fail-safe panel pattern
  WBRG->>VMRM: Acknowledge safety surface held
  VMRM->>GUEST: Quarantine IOMPU and stop GPU budget
  VMRM->>GUEST: Controlled restart after 500 ms assumption
  VMRM->>DEM: Store B1291 with power_mode snapshot
  GUEST->>VMRM: Heartbeat restored and signed boot ok
  VMRM->>WBRG: Clear liveness fault after debounce
```

**State machine (Diagram D9).** Traces `REQ-IF-ICU-S01`, `REQ-IF-ICU-E03`.

```mermaid
stateDiagram-v2
  [*] --> VM_INIT
  VM_INIT --> GUARD: Manifest signature verified
  GUARD --> BUDGET_BREACH: Budget overrun detected
  BUDGET_BREACH --> LOAD_SHED: Shed order active
  LOAD_SHED --> GUARD: Load within budget and temperature nominal
  GUARD --> GUEST_QUARANTINE: IOMPU violation or liveness timeout
  GUEST_QUARANTINE --> GUEST_RESTART: Safety surface acknowledged by WBRG
  GUEST_RESTART --> GUARD: Guest signed boot and heartbeat stable
  GUEST_QUARANTINE --> LOAD_SHED: Thermal or supply shedding active
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_PartManifest` | In | Signed partition and budget manifest | AP manifest | Event | Signature + HSM |
| `CH_GuestLoad` | In | CPU, GPU, memory and frame heartbeat | Percent and ms | 100 ms *(illustrative)* | QM + monotonic counter |
| `CH_SensorTemp` | In | `soc_temp`, `current_draw` | degC, A | 10 ms *(illustrative)* | Hardware sensor parity |
| `CH_VMGuardCmd` | Out | Quarantine, budget cap, restart request | Enumerated | Event | Dual-inverted enable |
| `CH_LivenessFault` | Out | `compositor_liveness_fault` to `WBRG` | Boolean | Event | ASIL-B(B) direct wire |

**Scheduling and calibration.** Supervisor 10 ms cyclic on safety island *(illustrative)*, ≤ 2 ms WCET *(illustrative)*, isolated core and independent watchdog; QM agent 100 ms *(illustrative)*. Calibration: GPU/CPU budget caps per variant *(illustrative)*, frame-liveness timeout 50 ms *(illustrative)*, transient overrun debounce 3 cycles *(assumption)*, guest restart delay 500 ms *(assumption)*, throttle start 95 degC and junction limit 105 degC *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| QM guest hang or black screen | `frame_live` timeout | Quarantine guest; `WBRG` direct fail-safe pattern | `B1291`, `B1342` | `0x19` snapshot; `0x31` display-liveness routine |
| IOMPU / MMU violation | Hypervisor trap | Lock safety surface; suppress QM DMA | `B1342`, `U3000` | `0x22` DID `F195`; security event log |
| Thermal or supply overrun | On-die sensor / eFuse | Throttle then shed RSE → amp → Wi-Fi → dim | `B1342`, `U2103` | `0x19` occurrence counter; `0x85` denied for safety events |
| Watchdog starvation | Independent safety watchdog | Reset QM guest; retain cluster tell-tales | `U3000` | `0x10` extended session for forensic read |
