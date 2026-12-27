# SWC-HCKP-COMP-MEDIA

**Parent ECU:** `HPC-COCKPIT`  
> Canonical package generated from 01d dossier. Source of truth: [hpc-cockpit.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-cockpit.md).

### 6.3 `SWC-HCKP-COMP-MEDIA` — QM Graphics Compositor, A2B/GMSL2 Media & HMI-State Broker

**Allocation & partition:** AUTOSAR AP QM guest (hardened POSIX) isolated from ASIL-B safety VM by hypervisor and IOMMU · **ASIL / SEC** *(illustrative)*: QM / SEC · **Primary requirements:** `REQ-HCKP-FR-002`, `REQ-HCKP-IF-002`, `REQ-HCKP-IF-004`, `REQ-HCKP-SEC-002` · **Domain SWC ancestors:** `SWC-HPC-UCM-BROKER`, `ECU-IF-ICU`, `ECU-IF-MFM`

Composites QM IVI, navigation, media, voice, gesture and rear-seat surfaces, manages A2B audio and GMSL2 multimedia bridges, publishes canonical HMI state to `HPC-CENTRAL` over SOME/IP-SD, and stages per-partition A/B updates under `ara::vucm`. It cannot draw over or suppress the ASIL-B safety overlay.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Upstream ports"]
    SOME["SOME/IP HMI and vehicle-state events"]
    MEDIA["Navigation audio voice and RSE sources"]
    LINK["A2B and GMSL2 link status"]
    IAM["ara::iam roles and service allowlist"]
    PKG["Signed per-partition OTA package"]
  end
  subgraph SWC["SWC-HCKP-COMP-MEDIA QM AP guest"]
    E2E["E2E verify"]
    IAML["ara::iam and ACL check"]
    COMP["QM graphics compositor"]
    AUD["A2B audio mixer"]
    BRK["SOME/IP HMI-state broker"]
    UCMC["ara::ucm partition staging"]
    DEMR["Dem reporter"]
  end
  subgraph OUT["Downstream ports"]
    GMSL["QM display frames and video surfaces"]
    A2B["A2B audio streams"]
    HMI["HMI state to HPC-CENTRAL"]
    UCMO["UCM progress and RXSWIN status"]
    SEC["IDS security events"]
    DEM["Dem events"]
  end
  SOME --> E2E
  E2E --> BRK
  IAM --> IAML
  IAML --> BRK
  MEDIA --> COMP
  MEDIA --> AUD
  LINK --> DEMR
  DEMR --> DEM
  COMP --> GMSL
  AUD --> A2B
  BRK --> HMI
  PKG --> UCMC
  IAML --> UCMC
  UCMC --> UCMO
  IAML -->|Denied| SEC
```

*Diagram basis:* `REQ-HCKP-FR-002`, `REQ-HCKP-IF-002`, `REQ-HCKP-SEC-002`.

#### 6.3.2 Decision flowchart with explicit fail-safe branch (SWE.3)

```mermaid
flowchart TD
  N0["Receive HMI command, media stream or per-partition OTA event"] --> N1{SOME/IP E2E and ara::iam role OK}
  N1 -->|No| SAFE["Fail-safe: Mute QM audio, blank QM surfaces and retain ASIL-B safety overlay"]
  N1 -->|Yes| N2{A2B/GMSL2 link quality and GPU budget OK}
  N2 -->|No| SAFE
  N2 -->|Yes| N3{Signed OTA package and safety-VM veto clear}
  N3 -->|No| HOLD["Hold last safe state; inhibit QM display takeover, unauthorised services and unsafe activation"]
  N3 -->|Yes| ACT["Execute QM compositor frame, A2B stream or staged A/B partition"]
  SAFE --> DEM["Report Dem DFC `U10C6-68` *(illustrative)* and assert safe-default substitution"]
  HOLD --> DEM
  ACT --> PUB["Publish confirmed status with StbM timestamp"]
```

*Fail-safe rule:* Any E2E/IAM failure, link loss or safety-VM veto mutes QM audio and blanks QM surfaces while the ASIL-B safety VM continues to present tell-tales (`REQ-HCKP-SF-001`).

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
  participant CGW as "HPC-CENTRAL"
  participant QVM as "SWC-HCKP-COMP-MEDIA"
  participant SVM as "SWC-HCKP-WARN-OVERLAY"
  participant GMSL as "GMSL2 and A2B bridges"
  participant OTA as "ECU-SY-OTA"
  participant DEM as "Dem"
  CGW->QVM: SOME/IP HMI state and media command with E2E
  QVM->>QVM: ara::iam and service allowlist check
  QVM->GMSL: QM display frame and A2B audio stream
  QVM->CGW: Publish HMI state to HPC-CENTRAL
  alt QM compositor hang or link loss
  SVM->GMSL: Assert ASIL-B safety overlay on direct path
  QVM->DEM: Report compositor or display DFC
  else QM healthy
  OTA->QVM: Stage signed per-partition A/B image
  QVM->CGW: Report UCM progress and RXSWIN
  end
```

*Sequence basis:* `UC-HCKP-003`, `UC-HCKP-007`, `REQ-HCKP-DIAG-003`.

#### 6.3.4 Operating-state machine (SWE.3)

```mermaid
stateDiagram-v2
  INIT --> STANDBY: QM guest launched after safety VM
  STANDBY --> ACTIVE: GMSL2 and A2B links and SOME/IP offers active
  ACTIVE --> DEGRADED: GPU thermal derate or single link loss
  DEGRADED --> ACTIVE: Quality restored and links healthy
  ACTIVE --> QUARANTINED: Compositor hang or IAM violation
  QUARANTINED --> STANDBY: Bounded restart and signature check
  ACTIVE --> UPDATE: Signed per-partition A/B staging
  UPDATE --> ACTIVE: Verify pass or golden-slot rollback
```

| Aspect | Specification |
|---|---|
| Inputs | SOME/IP HMI and vehicle-state events; navigation/audio/voice/RSE sources; A2B/GMSL2 link status; `ara::iam` roles and service allowlist; signed per-partition OTA package |
| Outputs | QM display frames and A2B audio streams; HMI state to `HPC-CENTRAL`; UCM progress and RXSWIN status; IDS security events; Dem events |
| Scheduling / WCET | 100-1000 ms QM render cycle *(illustrative)*; PSE51-conformant POSIX guest with fixed core and GPU budget; no timing impact on ASIL-B overlay |
| Calibration *(illustrative)* | `RenderFrameBudgetMs`, `A2bMuteDebounceMs`, `GpuQualityDerateLevels`, `ServiceAllowlistVersion` *(all illustrative)* |
| Failure modes | Compositor hang, GMSL2 display link loss, A2B link loss, unauthorised SOME/IP offer, GPU starvation, A/B Verify failure |
| Safe state | Blank QM surfaces and mute QM audio; retain ASIL-B safety overlay and roll back failed partition |
| DTC / UDS *(illustrative OEM-specific mapping)* | `U10C6-68` (compositor or service fault), `U10C4-13` (display link loss), `U10C7-68` (A2B link); `0x22` DID `0xF1C4` display/A2B health, `0x31` RID compositor self-test *(illustrative)* |
