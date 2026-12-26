# MOD-07 — OTA and Software Lifecycle

**Level:** SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Parent:** [module-application-catalogue.md](../module-application-catalogue.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [README.md](../README.md)  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md)  
**Scope:** Four applications `APP-07-01..04` covering backend-to-silicon signed update, A/B boot-chain handover, virtual ECU deployment and fleet provenance. Module requirements trace to `ALG-SDV-004`, `NFR-SDV-004`, `SEC-SDV-001` in [level-chain.md](../level-chain.md).

---

## 1. Module placement summary

| App ID | Application | Host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-07-01` | Campaign orchestration, signature verification and rollback policy | `HPC-CENTRAL` / G3 | `HPC-CENTRAL`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-PKI`, `ECU-SY-HSM` |
| `APP-07-02` | ZCU/ECU flash programming, A/B slots and boot-chain handover | `ZCU-FL/FR/RL/RR` + edge / G2 + G5 | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-BOOT`, `ECU-PT-VCU`, `ECU-CH-ESC` |
| `APP-07-03` | vECU lifecycle, container/VM deployment and configuration management | `HPC-CENTRAL` / `HPC-ADAS` / `HPC-COCKPIT` / G3 + G4 | `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-BGW`, `ECU-AD-ADS`, `ECU-IF-DISP` |
| `APP-07-04` | Version inventory, provenance and post-update verification | `HPC-CENTRAL` / G3 | `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-NW-DIAG` |

**Gating rationale:** campaign policy and fleet PKI are cross-zone optimisation and cloud-coupled (G3); flash transport and A/B handover terminate regional CAN FD/LIN buses and local power switching (G2); certified supplier black-box binaries on edge safety ECUs remain untouched except through a secured gateway path (G5); vECU placement across HPCs requires shared failover and resource portability (G4).

---

## 2. APP-07-01 — Campaign orchestration, signature verification and rollback policy

**Host placement:** `HPC-CENTRAL`, AUTOSAR Adaptive `OtaCampaignService` in the ASIL-B/SEC partition; **governing gate G3**.  
**Canonical ID anchors:** `HPC-CENTRAL`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-PKI`, `ECU-SY-HSM`, `ECU-IF-TEL`.  
**Inputs / outputs / protocols / stacks:**

- Inputs: signed campaign manifest and delta packages from backend over TLS 1.3 mutual authentication via `ECU-IF-TEL`; vehicle state from `ECU-EN-PWR` (power mode), `ECU-PT-BMS` (HV SOC), `ECU-EN-IBS` (12 V voltage), `ECU-EN-TSUP` (thermal derate), `ECU-SY-VHM` (health), `ZCU-*` heartbeats over SOME/IP, gPTP time from `ECU-NW-TSYNC`.
- Outputs: per-target update orders to `ECU-SY-UCM` and ZCU flash proxies over SOME/IP on MACsec-protected 1000BASE-T1 TSN; rollback commands to `ECU-SY-BOOT`; campaign audit events to `ECU-SY-VHM` and `ECU-SY-SOC`.
- Signature chain: ECDSA P-256 / SHA-256 *(illustrative)* CMS-wrapped package signed by OEM update CA; offline signed certificate revocation list in the manifest; monotonic anti-rollback counter stored in `ECU-SY-HSM` NVM; key identifiers from `ECU-SY-PKI`.

### 2.1 Architecture diagram

```mermaid
flowchart TB
  subgraph BACKEND["Backend and cloud interface"]
    TEL["ECU-IF-TEL<br/>TLS 1.3 mutual auth"]
    PKI["ECU-SY-PKI<br/>X.509 chain and CRL"]
  end
  subgraph HPC["HPC-CENTRAL ASIL-B SEC partition"]
    ING["SignedPackageIngest<br/>manifest parser"]
    VER["SignatureAndAntiRollback<br/>ECDSA P-256 SHA-256"]
    PRE["PreconditionArbiter<br/>power battery thermal health"]
    UCM["ECU-SY-UCM<br/>Update and Configuration Manager"]
    POL["RollbackPolicy<br/>slot confirmation and boot counter"]
    AUD["CampaignAudit<br/>hashed event stream"]
  end
  subgraph TARGETS["Zone and edge targets"]
    ZCU["ZCU-FL FR RL RR<br/>flash proxy"]
    BOOT["ECU-SY-BOOT<br/>A/B slot manager"]
    HSM["ECU-SY-HSM<br/>key storage and monotonic counter"]
  end
  TEL -- "TLS 1.3 package download" --> ING
  PKI -- "Root CA and CRL" --> VER
  ING --> VER
  VER -- "HSM verify and counter check" --> HSM
  VER --> PRE
  PRE -- "SOME/IP over MACsec TSN" --> UCM
  UCM -- "SOME/IP update order" --> ZCU
  ZCU --> BOOT
  POL -- "Rollback command" --> BOOT
  UCM --> POL
  POL --> AUD
  AUD -- "SOME/IP" --> TEL
```

### 2.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  START["Campaign received from backend"] --> SIG{"ECDSA chain valid<br/>and CRL clean"}
  SIG -- No --> REJECT["Reject package<br/>no download started"]
  REJECT --> SECEVT["Log SEC event and alert SOC"]
  SIG -- Yes --> ARB{"Monotonic counter<br/>greater than NVM"}
  ARB -- No --> SECEVT
  ARB -- Yes --> PRE{"PARK IG_OFF<br/>12V and HV SOC OK<br/>thermal nominal<br/>no ASIL-D DTC"}
  PRE -- No --> RESCHED["Defer campaign<br/>exponential backoff"]
  RESCHED --> WAIT["Retry on next quiet window"]
  WAIT --> PRE
  PRE -- Yes --> DIST["Distribute signed slots<br/>via UCM and ZCU proxy"]
  DIST --> ACT["Activation boot window<br/>no crank or IG_ON"]
  ACT --> CONF{"All targets confirmed<br/>within rollback budget"}
  CONF -- Yes --> CLOSE["Mark campaign CONFIRMED<br/>advance inventory"]
  CONF -- No --> RB["Rollback to previous<br/>verified A/B slot"]
  RB --> DEGRADE["Degraded function retained<br/>workshop notification"]
  DEGRADE --> SECEVT
```

### 2.3 Sequence diagram

```mermaid
sequenceDiagram
  participant BE as "Backend update service"
  participant TEL as "ECU-IF-TEL"
  participant OTA as "HPC-CENTRAL OtaCampaignService"
  participant HSM as "ECU-SY-HSM"
  participant PWR as "ECU-EN-PWR"
  participant UCM as "ECU-SY-UCM"
  participant ZCU as "ZCU-FL"
  participant BOOT as "ECU-SY-BOOT"
  BE->>TEL: Mutual TLS 1.3 handshake and campaign manifest
  TEL->>OTA: Signed manifest and delta package
  OTA->>HSM: Verify ECDSA signature and CRL
  HSM-->>OTA: Verified plus monotonic counter status
  OTA->>PWR: Query PARK IG_OFF and 12V voltage
  PWR-->>OTA: Quiescent state nominal
  OTA->>UCM: Create UpdateSession and distribute slots
  UCM->>ZCU: SOME/IP UpdateOrder with target hash
  ZCU->>BOOT: Stage inactive slot and verify block digest
  BOOT-->>ZCU: Staging complete pending activation
  ZCU-->>OTA: All targets staged
  OTA->>UCM: Commit activation at parked window
  UCM->>BOOT: Flip active slot pointer and arm boot counter
  BOOT-->>OTA: Boot confirmation heartbeat after restart
  OTA->>HSM: Confirm campaign and advance anti-rollback counter
```

### 2.4 State machine

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> INGEST: TLS 1.3 campaign available
  INGEST --> VERIFY: Manifest parsed
  VERIFY --> ABORTED: Signature or counter invalid
  VERIFY --> PRECHECK: Signature and CRL valid
  PRECHECK --> DEFERRED: Vehicle precondition unmet
  DEFERRED --> PRECHECK: Quiet window timer elapsed
  PRECHECK --> DISTRIBUTING: All gates green
  DISTRIBUTING --> ACTIVATING: All targets staged
  ACTIVATING --> CONFIRMING: Slot switched and rebooted
  CONFIRMING --> CLOSED: All heartbeats and smoke tests pass
  CONFIRMING --> ROLLBACK_PENDING: Boot counter exceeded or verification failed
  ROLLBACK_PENDING --> ROLLED_BACK: Previous verified slot active
  ROLLED_BACK --> ABORTED: Report to backend and workshop
  ABORTED --> IDLE: Incident closed
  CLOSED --> IDLE: Next campaign
```

### 2.5 Trigger conditions, logic gates and inhibit conditions

| Gate | Condition | Threshold or source | Action if false |
|---|---|---|---|
| Signature | Valid OEM update CA chain, CRL clean, SHA-256 digest match | ECDSA P-256 *(illustrative)* | Abort before download; log SEC event |
| Anti-rollback | Monotonic HSM counter > stored counter | Increment-only NVM fuse *(assumption)* | Reject as downgrade or replay |
| Energy | HV SOC >= 30 % or external supply >= 13.2 V, 12 V >= 12.4 V | *(illustrative)* | Defer; never risk bricking during low-voltage recovery |
| Safety posture | PARK, IG_OFF, EPB applied, HV contactors open, speed = 0 km/h | *(assumption)* | NRC 0x22 conditionsNotCorrect on UDS path |
| Health | No confirmed ASIL-D DTC, all four ZCU heartbeats OK, no thermal derate | *(illustrative)* | Defer campaign |
| Diagnostic exclusivity | No active DoIP programming or extended diagnostic session | ISO 14229-1 session rules | Defer to prevent flash bus contention |

### 2.6 Fallback, degradation and DTC/UDS behaviour

- If activation is not confirmed by all targets within the rollback budget of **<= 120 s including boot** *(assumption, aligned with `NFR-SDV-004`)*, `ECU-SY-BOOT` restores the previous verified slot on the next power cycle.
- An aborted campaign leaves the vehicle fully driveable on the previous slot; only the new feature is unavailable. No safety function may be left in a partially updated state because target dependency ordering in the manifest forbids mixing incompatible build hashes.
- Workshop diagnostics: UDS `0x22` ReadDataByIdentifier returns campaign ID, active slot and last rollback reason *(OEM-defined DID, illustrative)*; `0x31` RoutineControl supports post-update integrity self-test; `0x19` reads `U2101` software update incompatible or failed *(OEM-defined U2xxx DTC, illustrative)*. Security-relevant writes require `0x27` unlock. Failed signature attempts never produce a DTC clearable without authentication.

---

## 3. APP-07-02 — ZCU/ECU flash programming, A/B slots and boot-chain handover

**Host placement:** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR` for regional targets and gateway services; retained edge ECUs for G5 black-box images; **governing gates G2 + G5**.  
**Canonical ID anchors:** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-SY-BOOT`, `ECU-SY-HSM`, `ECU-PT-VCU`, `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-BD-DCM-FL`.  
**Inputs / outputs / protocols / stacks:** DoIP ISO 13400 diagnostic transport from `ECU-NW-DIAG`, UDS ISO 14229-1 on CAN FD via ISO 15765-2 ISO-TP (single-frame / first-frame / consecutive-frame / flow-control, block size and STmin), UDSonLIN ISO 17987 transport for LIN slaves, AUTOSAR CP `Dcm` / `Dem` / `Fls` / `Fee` / `CryptoStack`, A/B slot partition table with CRC32 and SHA-256 block digest, HSM-backed `0x27` seed/key, direct safety-channel inhibit from `ECU-SY-SAFE`.

### 3.1 Architecture diagram

```mermaid
flowchart TB
  subgraph DIAG["Diagnostic ingress"]
    DOIP["ECU-NW-DIAG<br/>DoIP ISO 13400 router"]
    ISOTP["ISO-TP gateway<br/>ISO 15765-2"]
  end
  subgraph ZCU["ZCU-FL AUTOSAR Classic CP"]
    DCM["Dcm<br/>UDS 0x10 0x27 0x28 0x31 0x34 0x36 0x37"]
    SEC["SecAccess<br/>HSM AES-CMAC seed and key"]
    FLS["Fls and Fee<br/>A/B slot and wear levelling"]
    GW["ZoneGateway<br/>CAN FD and LIN flash proxy"]
    DEM["Dem<br/>DTC and freeze frame"]
  end
  subgraph EDGE["Safety island and edge ECUs"]
    BOOT["ECU-SY-BOOT<br/>Chain of trust ROM to app"]
    VCU["ECU-PT-VCU<br/>dual-slot G5 black box"]
    ESC["ECU-CH-ESC<br/>signed supplier binary"]
    SAFE["ECU-SY-SAFE<br/>flash inhibit veto"]
  end
  DOIP -- "DoIP diagnostic message" --> ISOTP
  ISOTP --> DCM
  DCM --> SEC
  SEC -- "HSM challenge" --> BOOT
  DCM --> FLS
  DCM --> GW
  DCM --> DEM
  GW -- "CAN FD ISO-TP" --> VCU
  GW -- "CAN FD ISO-TP" --> ESC
  SAFE -- "Hardwired inhibit" --> GW
  FLS --> BOOT
```

### 3.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  S["Programming request 0x10 0x03 and 0x27"] --> AUTH{"Seed key valid<br/>and role permits flash"}
  AUTH -- No --> NRC33["NRC 0x33 securityAccessDenied<br/>lockout after 3 attempts"]
  AUTH -- Yes --> INH{"SAFE veto inactive<br/>PARK speed zero bus quiet"}
  INH -- No --> NRC22["NRC 0x22 conditionsNotCorrect<br/>abort before erase"]
  INH -- Yes --> SEL{"Target has A/B slot"}
  SEL -- Yes --> ERASE["0x31 erase inactive slot<br/>0x34 RequestDownload"]
  SEL -- No --> GOLD["0x31 verify golden recovery<br/>image prerequisite"]
  ERASE --> XFER["0x36 TransferData<br/>4 KiB blocks with digest"]
  GOLD --> XFER
  XFER --> INTEG{"Block digest and<br/>0x37 exit checksum OK"}
  INTEG -- No --> INVALID["Mark target slot INVALID<br/>retain active slot"]
  INTEG -- Yes --> VERIFY["0x31 verifyImage<br/>and signature in HSM"]
  VERIFY --> ACT["0x31 activateSlot plus 0x11 reset"]
  ACT --> CONFIRM{"BootConfirm within<br/>30 s after restart"}
  CONFIRM -- Yes --> VALID["Mark slot VALID<br/>clear transient DTC"]
  CONFIRM -- No --> FALLBACK["Boot counter trip<br/>handover to previous slot"]
  INVALID --> FALLBACK
  FALLBACK --> LIMP["Degraded function available<br/>DTC stored for workshop"]
```

### 3.3 Sequence diagram

```mermaid
sequenceDiagram
  participant T as "DoIP tester"
  participant D as "ECU-NW-DIAG"
  participant Z as "ZCU-FL Dcm"
  participant H as "ECU-SY-HSM"
  participant B as "ECU-SY-BOOT"
  participant E as "ECU-PT-VCU"
  participant S as "ECU-SY-SAFE"
  T->>D: Routing activation 0x0005 with TLS auth
  D->>Z: UDS 0x10 0x03 ExtendedDiagnosticSession
  Z->>H: 0x27 requestSeed TRNG challenge
  H-->>Z: Seed and attempt counter
  Z->>H: 0x27 sendKey AES-CMAC response
  H-->>Z: Security level granted
  Z->>S: Query flash inhibit status
  S-->>Z: Inhibit clear vehicle parked
  Z->>E: 0x28 CommunicationControl silence normal traffic
  Z->>E: 0x31 RoutineControl erase inactive slot
  Z->>E: 0x34 RequestDownload address length format
  loop 4 KiB blocks until image complete
    T->>Z: 0x36 TransferData block and sequence
    Z->>E: ISO-TP consecutive frames
    E-->>Z: 0x78 ResponsePending if erase in progress
  end
  Z->>E: 0x37 RequestTransferExit with SHA-256
  E->>H: Verify image signature and anti-rollback
  Z->>E: 0x31 activateSlot and 0x11 hardwareReset
  E->>B: Boot pointer switched boot counter armed
  B-->>Z: BootConfirm after application self-test
  Z-->>T: Positive response and version DID
```

### 3.4 State table — slot and boot-chain states

| State | Active slot pointer | Boot counter | Actuator availability | Recovery action |
|---|---|---|---|---|
| `SLOT_A_VERIFIED` | A | 0 | Nominal | Normal operation |
| `SLOT_B_STAGING` | A | 0 | Nominal | Interruption invalidates B only |
| `SLOT_B_PENDING_CONFIRM` | B | 3 *(illustrative)* | Nominal with monitoring | Application must call BootConfirm within 30 s *(illustrative)* |
| `SLOT_B_CONFIRMED` | B | 0 | Nominal | A becomes rollback candidate |
| `SLOT_B_INVALID` | A | Decremented | Nominal on previous image | Erase B and retry or service |
| `GOLDEN_RECOVERY` | Golden | Locked | Limp-home if safety image incompatible | Workshop reprogramming mandatory |
| `SECURE_BOOT_FAIL` | None | Frozen | Safe state via `ECU-SY-SAFE` | Authenticated recovery only |

### 3.5 Trigger conditions, inhibit conditions and DTC/UDS behaviour

- **Triggers:** OEM campaign order from `APP-07-01`, authorised workshop DoIP session, or field-service recovery after boot failure.
- **Inhibits:** any ASIL-D actuator active, vehicle speed > 0 km/h *(assumption)*, HV contactors closed on traction inverter targets, 12 V < 12.4 V *(illustrative)*, `ECU-SY-SAFE` veto asserted, OTA campaign conflict, S3_server timeout expiry without `0x3E` TesterPresent *(ISO 14229-1 / ISO 14229-2 timing)*.
- **DTC/UDS:** `0x27` lockout after 3 wrong keys with 10 s *(illustrative)* escalating backoff; `0x31`/`0x34` return `0x22` or `0x24` requestSequenceError when preconditions are unmet; `0x36` failure returns `0x72` transferDataSuspended or `0x73` generalProgrammingFailure. Dem stores `U2101` update failed *(illustrative OEM DTC)* plus freeze frame with supply voltage, gPTP timestamp and failed block index. G5 black-box ECUs report an OEM-specific programming refusal without exposing internal memory layout.

---

## 4. APP-07-03 — vECU lifecycle, container/VM deployment and configuration management

**Host placement:** `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`; **governing gates G3 + G4** (portability and failover across HPC hardware).  
**Canonical ID anchors:** `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-SY-UCM`, `ECU-NW-BGW`, `ECU-AD-ADS`, `ECU-AD-SF`, `ECU-IF-DISP`, `ECU-IF-MFM`, `ECU-EN-TSUP`.  
**Inputs / outputs / protocols / stacks:** AUTOSAR AP `UCM` and `EM` (Execution Management), Type-1 hypervisor partition configuration, OCI-like container or guest VM image signed with the same OEM update CA, SOME/IP service discovery for manifest distribution, DDS domain participant configuration for ADS vECUs, gPTP timebase, TSN 802.1Qbv gate masks and 802.1Qci policer IDs as deployment resources.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph UCM_PLANE["HPC-CENTRAL control plane"]
    UCM["ECU-SY-UCM<br/>signed manifest and image store"]
    CFG["ConfigManager<br/>variant flags and compatibility matrix"]
    SUP["vECUSupervisor<br/>liveness and restart policy"]
  end
  subgraph HYPER["Type-1 hypervisor with IOMMU and time partitions"]
    ASILD["ASIL-D partition on HPC-ADAS<br/>ECU-AD-ADS ECU-AD-SF ECU-AD-CTRL"]
    ASILB["ASIL-B partition on HPC-CENTRAL<br/>ECU-EN-TSUP ECU-NW-BGW"]
    QM["QM partition on HPC-COCKPIT<br/>ECU-IF-DISP ECU-IF-MFM"]
    IPC["Guarded IPC<br/>SOME/IP and DDS over virtual Ethernet"]
  end
  subgraph EVIDENCE["Trust and safety evidence"]
    HSM["ECU-SY-HSM<br/>measured boot register"]
    SAFE["ECU-SY-SAFE<br/>independent supervisor"]
  end
  UCM --> CFG
  CFG -- "Signed deployment manifest" --> ASILD
  CFG --> ASILB
  CFG --> QM
  SUP -- "Heartbeat supervision" --> ASILD
  SUP --> ASILB
  SUP --> QM
  ASILD -- "DDS" --> IPC
  ASILB -- "SOME/IP" --> IPC
  IPC --> QM
  UCM -- "Measured image digest" --> HSM
  ASILD -- "Safety heartbeat" --> SAFE
```

### 4.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  DEP["Signed vECU manifest received"] --> RES{"Resource fit<br/>vCPU memory TSN gate"}
  RES -- No --> REJECT["Reject deployment<br/>no partition change"]
  RES -- Yes --> ISO{"ASIL and QM isolation<br/>config signed by RoT"}
  ISO -- No --> REJECT
  ISO -- Yes --> COMP{"Build hash compatible<br/>with ZCU and edge fleet"}
  COMP -- No --> HOLD["Hold deployment<br/>await aligned campaign"]
  HOLD --> COMP
  COMP -- Yes --> LIVE["EM starts vECU<br/>in target time partition"]
  LIVE --> HB{"Heartbeat within<br/>200 ms ASIL-B budget"}
  HB -- Yes --> RUN["vECU ACTIVE<br/>publish SOME/IP DDS"]
  HB -- No --> RESTART["EM restarts vECU<br/>max 2 attempts"]
  RESTART --> HB
  RESTART --> ESC["Repeated failure<br/>load previous manifest"]
  ESC --> SAFE["If safety vECU affected<br/>MRM via ECU-SY-SAFE"]
```

### 4.3 Sequence diagram

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM"
  participant CFG as "ConfigManager"
  participant HYP as "Hypervisor on HPC-ADAS"
  participant VEC as "ECU-AD-SF vECU"
  participant SUP as "vECUSupervisor"
  participant SAFE as "ECU-SY-SAFE"
  UCM->>CFG: Validate signed manifest and variant code
  CFG->>HYP: Reserve ASIL-D time partition and memory pool
  HYP-->>CFG: Partition configured and locked
  UCM->>HYP: Load signed vECU image and DDS config
  HYP->>VEC: Start container with pinned vCPU and TSN queue
  VEC-->>SUP: Heartbeat with gPTP timestamp
  SUP->>VEC: Health probe and E2E status
  Note over VEC,SAFE: Fault injection: vECU misses 3 heartbeats
  SUP->>HYP: Request bounded restart of ASIL-D vECU
  HYP->>VEC: Restart within 50 ms safety budget
  VEC-->>SUP: Heartbeat restored
  alt Restart fails twice
    SUP->>SAFE: Declare ADS degradation
    SAFE->>VEC: Initiate minimum-risk manoeuvre path
  end
  UCM->>CFG: Record effective configuration hash
```

### 4.4 State table — vECU lifecycle modes

| Mode | Entry condition | Resource allocation | Exit or fallback |
|---|---|---|---|
| `REGISTERED` | Signed manifest ingested | Reserved but not started | `HOLD` on dependency mismatch |
| `DEPLOYING` | Compatibility matrix green | Image unpacked into locked partition | `REGISTERED` on digest failure |
| `ACTIVE` | Heartbeat OK and E2E clean | Pinned vCPU, TSN gate, SOME/IP/DDS endpoints | `RESTARTING` on heartbeat miss |
| `RESTARTING` | Missed 1-2 heartbeats *(illustrative)* | Same partition, no reallocation | `ACTIVE` or `ROLLBACK_CONFIG` |
| `ROLLBACK_CONFIG` | 3 restarts failed *(illustrative)* | Previous signed manifest restored | `DEGRADED` if safety vECU |
| `DEGRADED` | Safety vECU unavailable | Minimal service set only | `MRM` via `ECU-SY-SAFE` |
| `MIGRATED` | Pre-certified standby host available | Re-instantiated with identical isolation | Return to `ACTIVE` on host recovery |

### 4.5 Trigger conditions, inhibit conditions and failure behaviour

- **Triggers:** aligned campaign activation, variant option change at authorised service, host failover after ZCU or HPC degradation, crash-loop recovery.
- **Inhibits:** ADS active driving without fail-operational handover, uncertified target host, mismatched safety-case configuration, active OTA flash on dependent ZCU, security incident containment in progress.
- **Degradation:** a QM vECU such as `ECU-IF-MFM` may be stopped and restarted without affecting vehicle control; an ASIL-D vECU such as `ECU-AD-SF` cannot be silently restarted while ADS is engaged — `ECU-SY-SAFE` must hold the vehicle on its fail-operational path first. The 50 ms ASIL-D restart budget and 4 KiB flash transfer block size shown in the diagrams are *(illustrative)* / *(assumption)* pending measured hypervisor and flash timing. Dem records `U2102` vECU deployment incompatible *(illustrative OEM DTC)*; UDS `0x22` exposes effective manifest hash and active vECU list *(illustrative DID)*.

---

## 5. APP-07-04 — Version inventory, provenance and post-update verification

**Host placement:** `HPC-CENTRAL`, ASIL-B/QM health partition; **governing gate G3**.  
**Canonical ID anchors:** `ECU-SY-VHM`, `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-HSM`, `ECU-IF-TEL`.  
**Inputs / outputs / protocols / stacks:** UDS `0x22` ReadDataByIdentifier over DoIP-routed CAN FD/LIN (VIN `F190`, software part number and signed build hash *(OEM-defined DIDs, illustrative)*), `0x19` ReadDTCInformation, `0x31` RoutineControl self-test, HSM measured-boot digests via SOME/IP, signed SBOM-style provenance manifest *(SPDX or CycloneDX-inspired, illustrative)*, fleet report over TLS 1.3 through `ECU-IF-TEL`.

### 5.1 Architecture diagram

```mermaid
flowchart TB
  subgraph INV["HPC-CENTRAL inventory service"]
    COL["InventoryCollector<br/>UDS 0x22 and SOME/IP poll"]
    PROV["ProvenanceVerifier<br/>SBOM hashes and boot measurements"]
    SMOKE["PostUpdateVerifier<br/>heartbeats DTC E2E smoke"]
    REP["FleetReporter<br/>signed attestation"]
  end
  subgraph SOURCES["Vehicle evidence sources"]
    ZCU["ZCU-FL FR RL RR<br/>Dem Dcm and flash slots"]
    EDGE["ECU-PT-VCU ECU-CH-ESC<br/>ECU-CH-BBW"]
    HSM["ECU-SY-HSM<br/>measured boot register"]
    DIAG["ECU-NW-DIAG<br/>DoIP router"]
  end
  subgraph CONSUMERS["Consumers"]
    OTA["ECU-SY-OTA<br/>rollback decision"]
    VHM["ECU-SY-VHM<br/>health record"]
    SOC["ECU-SY-SOC<br/>incidence correlation"]
    TEL["ECU-IF-TEL<br/>backend"]
  end
  DIAG -- "DoIP to UDS 0x22 0x19" --> COL
  ZCU -- "SOME/IP version and Dem" --> COL
  EDGE -- "ISO-TP UDS via ZCU" --> COL
  HSM -- "Measured boot digest" --> PROV
  COL --> PROV
  PROV --> SMOKE
  SMOKE -- "Mismatch or new U-DTC" --> OTA
  SMOKE --> VHM
  SMOKE --> SOC
  SMOKE -- "TLS 1.3 signed report" --> REP
  REP --> TEL
```

### 5.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  BOOT["Post-flash restart complete"] --> SCAN["Poll all canonical IDs<br/>version slot and HSM digest"]
  SCAN --> MATCH{"Every hash equals<br/>campaign expected set"}
  MATCH -- No --> MISMATCH["Flag provenance mismatch<br/>freeze campaign"]
  MISMATCH --> RB["Request rollback via APP-07-01"]
  MATCH -- Yes --> DTC{"New confirmed U-DTC<br/>or E2E error burst"}
  DTC -- Yes --> RB
  DTC -- No --> SMOKE["Functional smoke test<br/>brake pedal lights and heartbeat"]
  SMOKE --> PASS{"Smoke pass within<br/>120 s verification window"}
  PASS -- No --> RB
  PASS -- Yes --> CONF["Sign inventory attestation<br/>report fleet and close window"]
  RB --> DEGRADE["Vehicle on previous slot<br/>workshop service code stored"]
  DEGRADE --> REPORT["Report rollback reason<br/>pseudonymised to backend"]
```

### 5.3 Sequence diagram

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant INV as "HPC-CENTRAL InventoryCollector"
  participant DIAG as "ECU-NW-DIAG"
  participant ZCU as "ZCU-RR Dcm and Dem"
  participant HSM as "ECU-SY-HSM"
  participant TEL as "ECU-IF-TEL"
  OTA->>INV: Start post-update verification window
  INV->>DIAG: UDS 0x22 F190 VIN and version DIDs
  DIAG->>ZCU: Route UDS over DoIP and CAN FD
  ZCU-->>DIAG: Slot ID and software hash
  DIAG-->>INV: Inventory snapshot for all targets
  INV->>HSM: Read measured boot digests
  HSM-->>INV: Signed measurement list
  INV->>ZCU: UDS 0x19 0x02 confirmed DTC mask
  ZCU-->>INV: DTC and freeze frame set
  INV->>ZCU: UDS 0x31 routine self-test
  ZCU-->>INV: Positive response
  INV-->>OTA: Verification verdict and provenance bundle
  alt All checks pass
    INV->>TEL: Signed attestation over TLS 1.3
  else Mismatch or new DTC
    INV->>OTA: Rollback request with evidence
  end
```

### 5.4 State table — verification outcomes

| Verification state | Evidence condition | Fleet report | Next action |
|---|---|---|---|
| `PENDING` | Awaiting target restarts | None | Poll at 1 s *(illustrative)* intervals |
| `MATCHING` | Hashes equal expected set | None | Continue DTC and smoke checks |
| `CONFIRMED` | Hashes, DTC and smoke clean | Signed success attestation | Close rollback window |
| `PROVENANCE_MISMATCH` | Boot digest or image hash differs | Signed anomaly alert | Trigger `APP-07-01` rollback and SOC alert |
| `FUNCTIONAL_FAILURE` | New U-DTC or E2E burst | Signed rollback report | Revert slot; restrict feature |
| `REPORT_DEFERRED` | Backend offline | Queued store-and-forward | Upload on next connectivity |

### 5.5 Trigger conditions, inhibit conditions and DTC/UDS behaviour

- **Triggers:** campaign activation completion, boot after power-cycle, workshop read of version inventory, periodic 24 h *(illustrative)* fleet reconciliation.
- **Inhibits:** during active flash transfer, during driving (write services only; read-only inventory remains allowed), during security incident quarantine (outbound reporting held pending SOC approval).
- **DTC/UDS:** inventory uses read-only `0x22` and `0x19` services that never trigger `0x10` programming session; a provenance mismatch sets a security-auditable Dem event *(illustrative `U2103` software provenance mismatch)* that cannot be cleared by `0x14` without `0x27` Security Access. Freeze frame captures expected hash, observed hash, target ECU address and gPTP timestamp.

---

## 6. Cross-cutting scenario mapping

| Scenario | Concrete application path in MOD-07 |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | `APP-07-02` `ECU-SY-BOOT` verifies chain of trust on wake; `APP-07-01` precondition gate blocks campaign when 12 V < 12.4 V *(illustrative)*; `APP-07-04` polls inventory after boot |
| Zone failover and central HPC degradation | `APP-07-01` heartbeat gate defers campaign when any `ZCU-*` is missing; `APP-07-03` migration to standby host is inhibited unless isolation is pre-certified |
| OTA campaign, A/B slot switch and rollback | `APP-07-01` signature and precondition gates → `APP-07-02` UDS `0x34/0x36/0x37` staging and boot pointer flip → `APP-07-04` hash and DTC verification → rollback via `ECU-SY-BOOT` if confirm fails |
| Cyber incident, secure diagnostic unlock and key rotation | `APP-07-01` CRL and monotonic HSM counter defeat replay; `APP-07-02` `0x27` HSM seed/key and lockout; key rotation in `ECU-SY-HSM` requires an aligned signed campaign |
| Fail-silent / limp-home / minimum-risk manoeuvre | `APP-07-01` and `APP-07-02` inhibit activation while `ECU-SY-SAFE` veto is asserted or any ASIL-D DTC is confirmed; on boot-confirm timeout `ECU-SY-BOOT` reverts to the previous verified slot and `ECU-SY-SAFE` holds the safe state, so a failed update can never leave an actuator in a partially flashed limp state; `APP-07-03` denies vECU restart while ADS minimum-risk manoeuvre is in progress |
| Log and forensics | `APP-07-04` signed provenance bundle feeds `ECU-SY-VHM` and `ECU-SY-SOC`; manifest checksums correlate with MOD-08 forensic export |
| Thermal derate and energy/torque arbitration | `APP-07-01` reads `ECU-EN-TSUP` derate state and `ECU-PT-BMS` SOC before activation; campaign is deferred while thermal or torque arbitration is active |

## 7. Cross-module interface handoffs

| Interface | Partner application / canonical anchor | Handoff contract and failure behaviour |
|---|---|---|
| Diagnostics routing and verification | [APP-08-01](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-02](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-04](../modules/08-diagnostics-and-vehicle-health.md); `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR` | `APP-07-02` uses `APP-08-01` DoIP/UDS routing and inherits its ACL and `ECU-SY-SAFE` veto; `APP-07-04` reads `0x22`/`0x19` evidence and hands provenance mismatch and rollback reason to `ECU-SY-DEM` and the write-once forensic chain. Diagnostic exclusivity prevents flash contention with workshop sessions. |
| Security isolation and authenticated diagnostics | [APP-09-01](../modules/09-security-isolation-and-trust.md), [APP-09-02](../modules/09-security-isolation-and-trust.md), [APP-09-03](../modules/09-security-isolation-and-trust.md), [APP-09-04](../modules/09-security-isolation-and-trust.md); `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-SOC` | `APP-09-01` supplies the measured-boot chain and monotonic anti-rollback counter consumed by `APP-07-01` and `APP-07-04`; `APP-09-02` wraps and rotates update keys and gates [APP-09-04](./09-security-isolation-and-trust.md) IDS containment; `APP-09-03` signs the hypervisor partition configuration deployed by `APP-07-03`. Legacy UDS `0x27` Security Access is used for backward-compatible flash unlock, while ISO 14229-1:2020 `0x29` Authentication is preferred for role-based high-security campaigns *(assumption pending OEM diagnostic policy)*. |
| Energy, thermal and low-voltage arbitration | [APP-02-01](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-03](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-04](../modules/02-power-modes-and-energy-orchestration.md); `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-PT-BMS`, `ECU-EN-TSUP` | `APP-07-01` precondition arbiter consumes `PARK`, HV SOC, 12 V and thermal-derate state and defers activation on low-voltage recovery or thermal derate; `ECU-EN-PWR` and `ECU-EN-EFUSE` shed non-critical loads rather than powering down HPC/zone targets mid-transfer. |
| Zone failover and central HPC degradation | R1 / R5 of [zonal-allocation-matrix.md](../zonal-allocation-matrix.md); `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE` | Campaign distribution is deferred if any ZCU heartbeat is missing; `APP-07-03` vECU migration to a standby HPC is permitted only when the target partition isolation is pre-certified and ADS fail-operational handover is confirmed. |

---

## Reality Cross-Check

- **Standards-backed:** UN R156 software update management system obligations for update integrity, authenticity, version identification, recording and recovery; UNECE R155 cybersecurity management and secure diagnostic access; ISO/SAE 21434 TARA-driven security controls; ISO 14229 UDS service set and ISO 13400 DoIP transport; ISO 15765-2 ISO-TP segmentation; AUTOSAR AP UCM/EM and AUTOSAR CP Dcm/Dem/Fls/CryptoStack concepts; IEEE 802.1AE MACsec and NIST SP 800-193 firmware resiliency principles.
- **Illustrative or architectural derivation:** 153-entry host split, ECDSA P-256 / SHA-256 algorithm choice, 30 % HV SOC, 12.4 V / 13.2 V thresholds, 4 KiB transfer blocks, 30 s BootConfirm, 120 s rollback budget, 10 s `0x27` lockout, 200 ms vECU heartbeat, U2101/U2102/U2103 DTC numbers and all OEM-defined DIDs are *(illustrative)* / *(assumption)* engineering placeholders pending OEM HARA, TARA, battery supplier limits and flash-memory timing measurements.
- **Open calibration items:** exact per-ECU flash erase/write times and worst-case campaign duration; HSM monotonic counter provisioning and field key-rotation choreography; rollback budget under -30 C cold-crank; compatible build-hash matrix per vehicle variant; legal retention period for update provenance per market.

## References

- UNECE Regulation No. 156 (Software Update Management System) and Regulation No. 155 (Cybersecurity Management System), UNECE WP.29.
- ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering; ISO 26262:2018 Road vehicles — Functional safety.
- ISO 14229-1 / ISO 14229-2 Unified Diagnostic Services; ISO 13400-2 DoIP; ISO 15765-2 ISO-TP; ISO 17987 LIN transport.
- AUTOSAR Adaptive Platform UCM and Execution Management specifications; AUTOSAR Classic Platform Dcm, Dem, Fls and Crypto Stack specifications (autosar.org).
- NIST SP 800-193 Platform Firmware Resiliency Guidelines; NIST SP 800-57 Recommendation for Key Management; NIST SP 800-90A/B/C Random Number Generation; FIPS 180-4 Secure Hash Standard; FIPS 186-5 Digital Signature Standard.
- IEEE 802.1AE MACsec; IEEE 802.1AS gPTP; IEEE 802.1Qbv / 802.1Qci / 802.1CB TSN; IETF RFC 8446 TLS 1.3.
- Public chipset and platform documentation: Infineon AURIX TC3x/TC4x HSM, NXP S32G/S32Z security engine, Renesas R-Car HSM, Texas Instruments Jacinto, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride (accessed 2026-12-26).
