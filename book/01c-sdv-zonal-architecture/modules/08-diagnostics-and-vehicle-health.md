# MOD-08 — Diagnostics and Vehicle Health

**Level:** SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Parent:** [module-application-catalogue.md](../module-application-catalogue.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [README.md](../README.md)  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md)  
**Scope:** Four applications `APP-08-01..04` covering DoIP/UDS routing, AUTOSAR Dem fault isolation, fleet health analytics and crash/security forensics. Interface requirement trace: `IF-SDV-003`, `ALG-SDV-004`, `SEC-SDV-003` in [level-chain.md](../level-chain.md).

---

## 1. Module placement summary

| App ID | Application | Host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-08-01` | UDSonCAN / UDSonLIN / DoIP server and diagnostic routing | `ZCU-FL/FR/RL/RR` + `HPC-CENTRAL` / G2 + G3 | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-NW-CGW` |
| `APP-08-02` | DTC detection, debounce, freeze-frame and fault isolation | Edge ECU + `ZCU-*` / G1 + G2 | `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-SY-DEM`, `ECU-SY-SAFE` |
| `APP-08-03` | Vehicle health monitoring, predictive maintenance and cloud reporting | `HPC-CENTRAL` / G3 | `ECU-SY-VHM`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-PT-BMS`, `ECU-IF-TEL` |
| `APP-08-04` | Log/trace capture, black-box recording and crash forensic export | `HPC-CENTRAL` + safety island / G3 + G1 | `HPC-CENTRAL`, `ECU-SY-EDR`, `ECU-CH-SRS`, `ECU-CH-CRASH`, `ECU-SY-SOC` |

**Gating rationale:** zonal termination of CAN FD/LIN diagnostic buses and local gateway routing is G2; central DoIP routing and fleet analytics are cross-zone optimisation (G3); safety-relevant fault detection and event data recording remain on the independent safety island (G1) so that a central HPC fault cannot erase or suppress crash evidence.

---

## 2. APP-08-01 — UDSonCAN / UDSonLIN / DoIP server and diagnostic routing

**Host placement:** `ECU-NW-DIAG` and `ECU-SY-DCM` on `HPC-CENTRAL` for DoIP and gateway routing; `Dcm` instances on each `ZCU-FL/FR/RL/RR`; **governing gates G2 + G3**.  
**Canonical ID anchors:** `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-NW-CGW`, `ECU-NW-FW`.  
**Inputs / outputs / protocols / stacks:**

- Ingress: DoIP ISO 13400-2 over 1000BASE-T1 / 100BASE-T1 (UDP vehicle identification `0x0001`/announcement `0x0002`, TCP routing activation `0x0005`, diagnostic message `0x0002` with source and target logical addresses, alive check `0x0007`, routing deactivation `0x0006`; TCP port 13400 *(standard)*), TLS-protected DoIP for authenticated workshop/fleet access, UDS ISO 14229-1 services.
- Egress: UDSonCAN ISO 15765-2 ISO-TP (physical `0x7E0`/`0x7E8`, functional `0x7DF` *(typical OEM assignment, illustrative)*) from ZCU to edge ECUs; UDSonLIN ISO 17987 transport for LIN slaves; AUTOSAR CP `Dcm`/`Dem` on ZCU and edge ECUs; AUTOSAR AP diagnostic service on `HPC-CENTRAL`; SecOC authenticated frames on safety-relevant CAN FD channels and MACsec on the Ethernet backbone.
- Security boundary: `0x27` Security Access with role levels (fleet read, workshop write, engineering unlock), `ECU-NW-FW` ACL and rate limiting, audit event to MOD-09 IDS and MOD-08 `APP-08-04`.

### 2.1 Architecture diagram

```mermaid
flowchart TB
  subgraph EXT["External diagnostic tools"]
    TEST["Workshop tester and fleet tool"]
  end
  subgraph CENTRAL["HPC-CENTRAL ASIL-B SEC partition"]
    FW["ECU-NW-FW<br/>ACL and rate limit"]
    DOIP["ECU-NW-DIAG<br/>DoIP ISO 13400 router"]
    DCMH["ECU-SY-DCM<br/>UDS session and security"]
    ROUTE["DiagnosticRoutingTable<br/>logical address to zone"]
  end
  subgraph ZONES["Four ZCU diagnostic servers"]
    ZFL["ZCU-FL Dcm and Dem"]
    ZFR["ZCU-FR Dcm and Dem"]
    ZRL["ZCU-RL Dcm and Dem"]
    ZRR["ZCU-RR Dcm and Dem"]
  end
  subgraph EDGE["Edge and safety island"]
    ISO["ISO-TP CAN FD and LIN transport"]
    ESC["ECU-CH-ESC"]
    VCU["ECU-PT-VCU"]
    SAFE["ECU-SY-SAFE<br/>actuator inhibit veto"]
  end
  TEST -- "DoIP over 1000BASE-T1" --> FW
  FW --> DOIP
  DOIP --> DCMH
  DCMH --> ROUTE
  ROUTE -- "SOME/IP and MACsec" --> ZFL
  ROUTE --> ZFR
  ROUTE --> ZRL
  ROUTE --> ZRR
  ZFL --> ISO
  ZFR --> ISO
  ZRL --> ISO
  ZRR --> ISO
  ISO -- "UDSonCAN and UDSonLIN" --> ESC
  ISO --> VCU
  SAFE -- "Veto on diagnostic actuator control" --> ISO
```

### 2.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  REQ["Diagnostic request received"] --> ACT{"DoIP routing activation<br/>and ACL permitted"}
  ACT -- No --> DROP["Drop and log SEC event<br/>no UDS response"]
  ACT -- Yes --> SESS{"UDS 0x10 session<br/>and 0x27 level OK"}
  SESS -- No --> NRC["NRC 0x33 or 0x22<br/>lockout on repeated failure"]
  SESS -- Yes --> SAFE{"Target is safety relevant"}
  SAFE -- No --> EXEC["Route via ZCU Dcm<br/>execute read or write"]
  SAFE -- Yes --> INH{"Vehicle stationary<br/>SAFE veto clear"}
  INH -- No --> DENY["NRC 0x22 conditionsNotCorrect<br/>no actuator override"]
  INH -- Yes --> CTL["0x28 CommunicationControl<br/>0x85 ControlDTCSetting"]
  CTL --> VETO{"ECU-SY-SAFE<br/>veto asserted"}
  VETO -- Yes --> ABORT["Abort diagnostic control<br/>restore normal comms"]
  VETO -- No --> EXEC
  EXEC --> KEEP["0x3E TesterPresent keeps S3 alive"]
  KEEP --> AUDIT["Signed diagnostic audit record"]
  DROP --> AUDIT
  DENY --> AUDIT
```

### 2.3 Sequence diagram

```mermaid
sequenceDiagram
  participant T as "Workshop tester"
  participant FW as "ECU-NW-FW"
  participant D as "ECU-NW-DIAG"
  participant Z as "ZCU-FL Dcm"
  participant E as "ECU-CH-ESC"
  participant S as "ECU-SY-SAFE"
  participant L as "Forensic log APP-08-04"
  T->>FW: DoIP VehicleIdentification 0x0001
  FW-->>T: Vehicle announcement 0x0002 with VIN
  T->>D: RoutingActivation 0x0005 with TLS client cert
  D-->>T: RoutingActivationResponse positive
  T->>Z: UDS 0x10 0x03 and 0x27 requestSeed
  Z-->>T: Seed from HSM TRNG
  T->>Z: 0x27 sendKey workshop level
  Z-->>T: Security access granted
  T->>Z: 0x22 read version DID and 0x19 0x02 DTCs
  Z->>E: ISO-TP UDS request on CAN FD
  E-->>Z: DTC and freeze-frame response
  Z-->>T: DoIP diagnostic message positive
  T->>Z: 0x28 CommunicationControl on target channel
  Z->>S: Query flash or actuator inhibit
  S-->>Z: Veto clear only when parked
  Z->>E: 0x28 silence normal CAN FD traffic
  E-->>Z: Positive response
  Z->>L: Signed audit of 0x27 and 0x28
```

### 2.4 State machine

```mermaid
stateDiagram-v2
  [*] --> DOIP_IDLE
  DOIP_IDLE --> ROUTE_ACTIVE: RoutingActivation 0x0005 accepted
  ROUTE_ACTIVE --> DEFAULT_SESSION: UDS 0x10 0x01
  DEFAULT_SESSION --> EXTENDED_SESSION: UDS 0x10 0x03
  EXTENDED_SESSION --> SECURED: UDS 0x27 key accepted
  SECURED --> PROGRAMMING: UDS 0x10 0x02 with preconditions
  PROGRAMMING --> ROUTE_ACTIVE: 0x11 reset or S3 timeout
  SECURED --> ROUTE_ACTIVE: AliveCheck 0x0007 negative
  EXTENDED_SESSION --> LOCKOUT: 3 wrong keys
  LOCKOUT --> ROUTE_ACTIVE: Backoff timer expired
  ROUTE_ACTIVE --> DOIP_IDLE: RoutingDeactivation 0x0006
```

### 2.5 Trigger conditions, inhibit conditions and DTC/UDS behaviour

- **Triggers:** physical workshop connector or authenticated fleet DoIP connection; in-vehicle on-demand health read from `HPC-CENTRAL`; post-crash automatic DTC readout.
- **Inhibits:** any `0x28` CommunicationControl or `0x85` ControlDTCSetting on ASIL-D channels while speed > 3 km/h *(illustrative)*, `ECU-SY-SAFE` veto asserted, OTA campaign active, ADS engagement active, DoIP routing activation from unauthenticated source, S3_server expiry without `0x3E` TesterPresent *(ISO 14229-2 timing)*.
- **NRC mapping:** `0x11` serviceNotSupported, `0x12` subFunctionNotSupported, `0x22` conditionsNotCorrect, `0x24` requestSequenceError, `0x31` requestOutOfRange, `0x33` securityAccessDenied, `0x35` invalidKey, `0x36` exceedNumberOfAttempts, `0x37` requiredTimeDelayNotExpired, `0x78` responsePending during long Dem operations.
- **Fail-safe:** diagnostic path is strictly read-dominant on safety channels; `ECU-SY-SAFE` can veto any write/control service independently of the central gateway. A gateway routing fault degrades workshop access to the affected zone while leaving vehicle control unaffected, and sets `U0140` lost communication with BCM *(assumption for zonal mapping)* or an OEM-defined zone routing DTC.

---

## 3. APP-08-02 — DTC detection, debounce, freeze-frame and fault isolation

**Host placement:** `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-PT-VCU`, `ECU-PT-BMS` on the edge/safety island for G1 hard-real-time supervision; `ZCU-*` Dem coordination for G2 regional buses.  
**Canonical ID anchors:** `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-CH-BBW-RED`, `ECU-PT-VCU`, `ECU-PT-BMS`, `ECU-CH-EPS`, `ECU-SY-DEM`, `ECU-SY-SAFE`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`.  
**Inputs / outputs / protocols / stacks:** AUTOSAR CP `Dem` with Fault Detection Counter (FDC) and debounce, E2E Profile 11/4 protection on CAN FD and SOME/IP, SecOC freshness/MAC counters, PSI5 crash and pedal sensors, dual-channel plausibility (pedal simulator `ECU-CH-PED` vs `ECU-CH-ESC`), gPTP timestamped freeze-frame NVM, UDS `0x19` subfunctions `0x01`, `0x02`, `0x04`, `0x06`, `0x0A`, `0x19` and `0x14` ClearDiagnosticInformation.

### 3.1 Architecture diagram

```mermaid
flowchart TB
  subgraph SENS["Sensor and bus inputs"]
    PED["ECU-CH-PED dual pedal sensors"]
    WSS["Wheel speed and inertial sensors"]
    SEC["SecOC and E2E monitors"]
  end
  subgraph EDGE["Safety island and edge ECUs"]
    ESC["ECU-CH-ESC<br/>Dem and plausibility"]
    BBW["ECU-CH-BBW and BBW-RED<br/>redundancy comparison"]
    VCU["ECU-PT-VCU<br/>torque plausibility"]
    BMS["ECU-PT-BMS and CMU<br/>cell and HVIL check"]
    SAFE["ECU-SY-SAFE<br/>safe-state arbiter"]
  end
  subgraph ZONE["ZCU Dem coordinator"]
    DEM["ECU-SY-DEM<br/>debounce aging and DTC mask"]
    FF["FreezeFrameStore<br/>DID snapshot and gPTP time"]
    ISO["RootCauseIsolator<br/>topology and cascade suppression"]
  end
  subgraph OUT["Consumers"]
    HMI["HPC-COCKPIT<br/>warning telltale"]
    VHM["ECU-SY-VHM<br/>health trend"]
    TST["UDS 0x19 over DoIP"]
  end
  PED --> ESC
  WSS --> ESC
  SEC --> DEM
  ESC --> DEM
  BBW --> DEM
  VCU --> DEM
  BMS --> DEM
  DEM --> FF
  DEM --> ISO
  ISO -- "Confirmed ASIL-D DTC" --> SAFE
  SAFE --> ESC
  SAFE --> VCU
  DEM --> HMI
  DEM --> VHM
  DEM -- "0x19 DTC and snapshot" --> TST
```

### 3.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  EV["Raw fault event from sensor or E2E"] --> DEB{"Counter debounce<br/>3 events in 500 ms"}
  DEB -- No --> CLEAR["FDC decremented<br/>no DTC latched"]
  DEB -- Yes --> PL{"Plausibility against<br/>redundant channel"}
  PL -- No --> ISO["Single-channel fault<br/>isolate source ECU"]
  PL -- Yes --> TOPO{"Upstream bus or ZCU<br/>already faulty"}
  TOPO -- Yes --> SUPP["Suppress cascade U-DTC<br/>record primary cause"]
  TOPO -- No --> CONF["Confirm DTC<br/>write freeze frame"]
  ISO --> CONF
  CONF --> SEV{"ASIL-D or<br/>safety relevant"}
  SEV -- No --> NOTIFY["Telltale and VHM trend"]
  SEV -- Yes --> SAFE["ECU-SY-SAFE enters<br/>limp-home or MRM"]
  SAFE --> REC["Occurrence counter and aging<br/>40 warm-up cycles"]
  SUPP --> REC
  NOTIFY --> REC
  REC --> READ["Workshop UDS 0x19 0x06 snapshot"]
```

### 3.3 Sequence diagram

```mermaid
sequenceDiagram
  participant P as "ECU-CH-PED"
  participant E as "ECU-CH-ESC"
  participant B as "ECU-CH-BBW-RED"
  participant D as "ECU-SY-DEM"
  participant S as "ECU-SY-SAFE"
  participant C as "HPC-COCKPIT"
  participant T as "Diagnostic tester"
  P->>E: Dual pedal channels disagree by 12 percent
  E->>E: FDC increment debounce 3 in 500 ms
  B->>D: Redundant brake pressure plausible
  E->>D: Report C0035-style wheel speed plausibility fault
  D->>D: Check zone bus error counters and SecOC failures
  D->>D: Suppress cascading U0100 if root cause upstream
  D-->>E: Confirm DTC and store freeze frame
  D->>S: Safety-relevant confirmed fault
  S->>E: Request limp-home brake torque limit
  S->>C: Command red telltale and driver message
  T->>D: UDS 0x19 0x02 reportDTCByStatusMask
  D-->>T: DTC status byte and occurrence counter
  T->>D: UDS 0x19 0x06 snapshot by DTC number
  D-->>T: Speed voltage temperature torque and gPTP timestamp
```

### 3.4 State table — DEM DTC status lifecycle

| Status byte bit | Name | Set condition | Cleared by |
|---|---|---|---|
| Bit 0 | testFailed | FDC reaches debounce threshold | Monitoring pass |
| Bit 1 | testFailedThisOperationCycle | Bit 0 set in current cycle | Ignition cycle |
| Bit 2 | pendingDTC | Fault seen in current or prior cycle without confirmation | Confirmed or aging |
| Bit 3 | confirmedDTC | Fault confirmed across required cycle criteria | `0x14` after auth or aging |
| Bit 4 | testNotCompletedSinceLastClear | Test not run since last clear | First test execution |
| Bit 5 | testFailedSinceLastClear | Fault failed since last clear | Authorised `0x14` |
| Bit 6 | testNotCompletedThisOperationCycle | Test not run in this cycle | Test execution |
| Bit 7 | warningIndicatorRequested | Confirmed fault requires telltale | Fault healed and acknowledged |

### 3.5 Trigger conditions, inhibit conditions and DTC examples

- **Triggers:** out-of-range signal, redundant-channel disagreement, E2E CRC or rolling counter loss, SecOC MAC failure, bus-off, eFuse overcurrent, HVIL open, thermal excursion.
- **Inhibits:** DTC latch suppression during boot window up to 2 s *(illustrative)* after wake to avoid expected power-rail transients; `0x85` ControlDTCSetting OFF only in extended session with `0x27` unlock and never on ASIL-D channels; aging suspended while fault active.
- **Representative DTCs:** `U0100` lost communication with ECM/PCM, `U0140` lost communication with body control module, `U0293` lost communication with hybrid/EV powertrain control module *(SAE J2012 conventions)*, `C0035` left front wheel speed sensor circuit *(illustrative mapping)*, `P0A80` replace hybrid battery pack, `P0A7A` HV interlock circuit *(illustrative mapping)*, `U2104` zone bus E2E error burst *(OEM-defined, illustrative)*. The sequence fault-injection magnitudes — 12 percent pedal disagreement, 3 events in 500 ms, and the EDR 5 s pre-crash plus 0.5 s post-crash window — are *(illustrative)* / *(assumption)* pending OEM calibration.
- **Fallback:** sensor signal substitution from redundant channel with degraded performance and limp-home torque or brake limit; if two independent safety channels disagree unresolvably, `ECU-SY-SAFE` drives the minimum-risk manoeuvre instead of trusting either channel.

---

## 4. APP-08-03 — Vehicle health monitoring, predictive maintenance and cloud reporting

**Host placement:** `HPC-CENTRAL`, QM/ASIL-B health analytics partition; **governing gate G3**.  
**Canonical ID anchors:** `ECU-SY-VHM`, `ECU-SY-VHM` telemetry peers `ECU-PT-BMS`, `ECU-PT-CMU`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-TSUP`, `ECU-CH-TPMS`, `ECU-IF-TEL`, `ECU-SY-OTA`.  
**Inputs / outputs / protocols / stacks:** SOME/IP service subscriptions for live signals, DDS health topics from `HPC-ADAS`, UDS `0x19` periodic Dem snapshots via `ECU-NW-DIAG`, TLS 1.3 mutual-authenticated fleet channel through `ECU-IF-TEL`, pseudonymised vehicle identifier (hashed VIN with rotating salt), store-and-forward encrypted queue.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph SIGNALS["Vehicle health signals"]
    BMS["ECU-PT-BMS and CMU<br/>SOH cell delta and cycles"]
    IBS["ECU-EN-IBS<br/>12V cranking and quiescent trend"]
    EFUSE["ECU-EN-EFUSE<br/>trip count and channel load"]
    DEM["ECU-SY-DEM<br/>occurrence and aging counters"]
    THERM["ECU-EN-TSUP<br/>thermal derate hours"]
    FLASH["ECU-SY-OTA<br/>flash wear and rollback count"]
  end
  subgraph HPC["HPC-CENTRAL VHM partition"]
    ING["TelemetryIngest<br/>rolling 7 day window"]
    MODEL["HealthScorer<br/>threshold and trend model"]
    POL["ServicePolicy<br/>GREEN AMBER RED"]
    QUEUE["StoreAndForward<br/>encrypted offline queue"]
  end
  subgraph OUT["Consumers"]
    TEL["ECU-IF-TEL<br/>TLS 1.3 fleet upload"]
    HMI["HPC-COCKPIT<br/>service message"]
    ADS["HPC-ADAS<br/>availability restriction"]
    OTA["ECU-SY-OTA<br/>campaign precondition"]
  end
  BMS --> ING
  IBS --> ING
  EFUSE --> ING
  DEM --> ING
  THERM --> ING
  FLASH --> ING
  ING --> MODEL
  MODEL --> POL
  POL --> QUEUE
  POL --> HMI
  POL --> ADS
  POL --> OTA
  QUEUE --> TEL
```

### 4.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  IN["Rolling window telemetry update"] --> VAL{"Data plausibility<br/>and freshness OK"}
  VAL -- No --> SKIP["Exclude stale sample<br/>increment quality counter"]
  VAL -- Yes --> SCORE["Compute subsystem health<br/>battery 12V brake thermal bus"]
  SCORE --> RED{"Safety-relevant<br/>RED threshold"}
  RED -- Yes --> RESTRICT["Restrict ADAS and energy features<br/>command service telltale"]
  RED -- No --> AMBER{"AMBER threshold"}
  AMBER -- Yes --> WARN["Predictive service advisory<br/>queue fleet record"]
  AMBER -- No --> GREEN["GREEN nominal<br/>periodic heartbeat report"]
  RESTRICT --> QUEUE
  WARN --> QUEUE
  GREEN --> QUEUE
  QUEUE --> UP{"Backend TLS 1.3<br/>reachable"}
  UP -- Yes --> SEND["Signed pseudonymised report"]
  UP -- No --> HOLD["Retain up to 50 records<br/>30 day TTL"]
  HOLD --> UP
  SKIP --> SCORE
```

### 4.3 Sequence diagram

```mermaid
sequenceDiagram
  participant BMS as "ECU-PT-BMS"
  participant IBS as "ECU-EN-IBS"
  participant DEM as "ECU-SY-DEM"
  participant VHM as "ECU-SY-VHM"
  participant ADS as "HPC-ADAS"
  participant TEL as "ECU-IF-TEL"
  participant BE as "Fleet backend"
  BMS->>VHM: SOME/IP SOH and max cell delta
  IBS->>VHM: Cranking voltage minimum over 7 days
  DEM->>VHM: Confirmed DTC frequency and aging
  VHM->>VHM: Update rolling health score with hysteresis
  Note over VHM,ADS: Threshold crossing: 12V cranking below threshold
  VHM->>ADS: ServicePolicy RED restrict optional ADAS
  VHM->>TEL: Signed pseudonymised health record
  alt Connectivity available
    TEL->>BE: TLS 1.3 mutual auth upload
    BE-->>TEL: Acknowledgement and service campaign ID
  else Offline
    TEL-->>VHM: Queue record with 30 day TTL
  end
```

### 4.4 State table — health severity and action

| Severity | Entry criterion *(illustrative)* | Driver notification | Vehicle action | Fleet action |
|---|---|---|---|---|
| `GREEN` | All subsystem scores nominal | None | Full feature availability | Periodic heartbeat |
| `AMBER` | 12 V cranking trend degrading or SOH below fleet percentile with hysteresis | Non-urgent service advisory | No safety restriction | Schedule predictive service |
| `RED_SAFETY` | Brake, steering or HV isolation score critical | Urgent stop-and-service telltale | Restrict ADS and torque features via `HPC-CENTRAL` | Immediate service case |
| `RED_COMMS` | VHM or telemetry partition unhealthy | Diagnostic message | No control impact; VHM unavailable | Deferred until recovery |
| `OFFLINE_QUEUE` | Backend unreachable | None | None | Store-and-forward bounded queue |

### 4.5 Trigger conditions, inhibit conditions and failure behaviour

- **Triggers:** ignition cycle completion, 24 h *(illustrative)* periodic aggregation, confirmed DTC state change, 10 000 km *(illustrative)* maintenance interval, workshop health readout.
- **Inhibits:** upload of raw VIN or location without pseudonymisation and user consent gate; cloud-derived health verdict may never command an ASIL-D actuator directly — it only advises `HPC-CENTRAL` service policy which is gated locally by `ECU-SY-SAFE`; reporting suppressed during security incident quarantine unless approved by MOD-09 `ECU-SY-SOC`.
- **DTC/UDS:** VHM itself is QM/ASIL-B and stores no ASIL-D DTC; it reads Dem via `0x19` through `APP-08-01`. Loss of telemetry source sets an internal quality flag exposed as an OEM-defined service record *(illustrative)*, never a driver-facing false warning.

---

## 5. APP-08-04 — Log/trace capture, black-box recording and crash forensic export

**Host placement:** `HPC-CENTRAL` secured logging partition for network and security trace ring buffer; `ECU-SY-EDR`, `ECU-CH-SRS` and `ECU-CH-CRASH` on the safety island for crash black-box capture; **governing gates G3 + G1**.  
**Canonical ID anchors:** `HPC-CENTRAL`, `ECU-SY-EDR`, `ECU-CH-SRS`, `ECU-CH-CRASH`, `ECU-NW-SW`, `ECU-SY-SOC`, `ECU-NW-DIAG`, `ECU-SY-HSM`.  
**Inputs / outputs / protocols / stacks:** TSN switch port mirroring and 802.1Qci policer telemetry on `ECU-NW-SW`, CAN FD and LIN bus trace via `ZCU-*`, safety supervisor events over direct ASIL-D channel, PSI5 accelerometer and restraint signals from `ECU-CH-CRASH`, AES-256-GCM encrypted NVM ring buffer with HSM keys, hash-chained append-only records, authenticated UDS `0x35` RequestUpload / `0x36` TransferData over DoIP for forensic export, optional TLS 1.3 SOC incident upload with privacy filtering.

### 5.1 Architecture diagram

```mermaid
flowchart TB
  subgraph SRC["Evidence sources"]
    SAFE["ECU-SY-SAFE and ECU-SY-EDR<br/>pre-crash crash snapshot"]
    SRS["ECU-CH-SRS and CRASH<br/>restraint and PSI5"]
    SW["ECU-NW-SW<br/>TSN mirror and policer hits"]
    IDS["ECU-SY-SEC and ECU-SY-SOC<br/>security events"]
    OTA["ECU-SY-OTA<br/>campaign and rollback events"]
  end
  subgraph LOG["HPC-CENTRAL secured logging"]
    CAP["BoundedAsyncCapture<br/>non-blocking queue"]
    CLASS["SeverityClassifier<br/>SAFETY SEC DIAG QM"]
    CHAIN["HashChainAndEncrypt<br/>AES-256-GCM HSM keys"]
    RING["NVM RingBuffer<br/>64 MiB write-once for locked"]
    EXP["AuthenticatedExport<br/>UDS 0x35 0x36 plus signature"]
  end
  subgraph EXT["Offline and fleet consumers"]
    TST["Forensic workshop tool"]
    SOC["SOC incident pipeline"]
  end
  SAFE --> CAP
  SRS --> CAP
  SW --> CAP
  IDS --> CAP
  OTA --> CAP
  CAP --> CLASS
  CLASS --> CHAIN
  CHAIN --> RING
  RING --> EXP
  EXP -- "DoIP with 0x27 unlock" --> TST
  EXP -- "TLS 1.3 privacy filtered" --> SOC
```

### 5.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  EVT["Event or trace frame arrives"] --> SEV{"Severity class"}
  SEV -- QM --> RATE{"Ring capacity<br/>available"}
  RATE -- No --> DROPQ["Drop oldest QM trace<br/>preserve SAFETY and SEC"]
  RATE -- Yes --> WRITE
  SEV -- DIAG --> WRITE
  SEV -- SEC --> LOCK["Mark record write-once<br/>append hash chain"]
  SEV -- SAFETY --> LOCK
  LOCK --> WRITE["Async encrypted NVM write"]
  WRITE --> NVMOK{"Write within<br/>10 ms budget"}
  NVMOK -- No --> OVER["Overflow alert to Dem<br/>never block control loop"]
  NVMOK -- Yes --> IDX["Index by gPTP timestamp<br/>and incident ID"]
  IDX --> EXPREQ{"Authenticated export request"}
  EXPREQ -- Unauthorised --> REJECT["NRC 0x33 and SEC audit"]
  EXPREQ -- Authorised --> SIGN["Sign chain digest in HSM<br/>export UDS 0x35 0x36"]
```

### 5.3 Sequence diagram

```mermaid
sequenceDiagram
  participant CR as "ECU-CH-CRASH"
  participant SRS as "ECU-CH-SRS"
  participant EDR as "ECU-SY-EDR"
  participant LOG as "HPC-CENTRAL ForensicLogger"
  participant HSM as "ECU-SY-HSM"
  participant T as "Authorised forensic tool"
  participant SOC as "ECU-SY-SOC"
  CR->>EDR: Pre-crash 5 s and post-crash 0.5 s snapshot
  SRS->>EDR: Restraint firing and belt status timestamp
  EDR->>LOG: Locked crash record with gPTP timestamp
  LOG->>HSM: Encrypt AES-256-GCM and extend hash chain
  HSM-->>LOG: Sealed record identifier
  LOG->>SOC: Privacy-filtered incident summary over TLS 1.3
  T->>LOG: DoIP routing activation and UDS 0x27 level 3
  LOG->>HSM: Verify debug and forensic role key
  HSM-->>LOG: Export authorised
  T->>LOG: UDS 0x35 RequestUpload incident ID
  LOG->>HSM: Sign chain digest and export manifest
  LOG-->>T: UDS 0x36 encrypted record chunks plus signature
```

### 5.4 State table — logging modes

| Mode | Capture rate *(illustrative)* | Retention | Overwrite policy |
|---|---|---|---|
| `NOMINAL` | Safety events only plus 1 Hz diagnostic summary | 30 days ring 64 MiB | Oldest QM records overwritten |
| `DIAGNOSTIC_TRACE` | CAN FD and TSN mirror up to 10 Mbit/s | Session bounded 15 min | Stops automatically on S3 timeout |
| `CRASH_LOCKED` | EDR 5 s pre-crash and 0.5 s post-crash | Lifetime of vehicle record | Write-once; no overwrite |
| `INCIDENT_LOCKED` | Full security and bus capture around MOD-09 event | 30 days minimum pending SOC release | Write-once; signed chain |
| `EXPORTED` | Capture continues | Evidence copy detached with hash | Chain-of-custody signature retained |

### 5.5 Trigger conditions, inhibit conditions and DTC/UDS behaviour

- **Triggers:** crash or pyrotechnic deployment signal, `ECU-SY-SAFE` safe-state transition, MOD-09 CRITICAL intrusion alert, `APP-07-02` failed flash or rollback, authorised workshop forensic session.
- **Inhibits:** export of raw bus traces containing cabin personal data without privacy filtering and role authorisation; logging must never execute synchronously on an ASIL-D control path — bounded non-blocking queue with drop-oldest policy for QM only; no remote clearing of locked crash or incident records.
- **DTC/UDS:** UDS `0x35`/`0x36` require Security Access level 3 *(illustrative role)*; rejected attempts emit NRC `0x33` and a signed SEC audit record. Log integrity or NVM wear failure sets `U2105` event data recorder storage fault *(OEM-defined, illustrative)* with freeze frame while preserving already sealed records.

---

## 6. Cross-cutting scenario mapping

| Scenario | Concrete application path in MOD-08 |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | `APP-08-01` DoIP server comes up after gateway boot; `APP-08-02` suppresses expected power-rail faults for 2 s *(illustrative)* and suppresses `U0100`/`U0140` cascade until ZCU heartbeats settle; `APP-08-04` seals low-voltage recovery events |
| Fail-silent / limp-home / minimum-risk manoeuvre | `APP-08-02` confirms ASIL-D DTC and requests `ECU-SY-SAFE` limp-home or MRM; `APP-08-04` locks crash or safe-state snapshot |
| Zone failover and central HPC degradation | `APP-08-01` routing table marks unreachable zone and returns NRC `0x22` rather than stale responses; `APP-08-02` root-cause isolator suppresses cascading U-DTCs from the failed zone |
| OTA campaign, A/B slot switch and rollback | `APP-08-01` provides UDS transport for `APP-07-02`; `APP-08-02` freezes diagnostics under `0x85`/`0x28` only when parked; `APP-08-04` logs rollback reason and version evidence |
| Cyber incident, secure diagnostic unlock and key rotation | `APP-08-01` `0x27` lockout and `ECU-NW-FW` ACL; `APP-08-04` write-once forensic chain with HSM signature for incident audit |
| Thermal derate and energy/torque arbitration | `APP-08-03` tracks `ECU-EN-TSUP` derate hours and 12 V cranking trend and publishes GREEN/AMBER/RED service policy to `HPC-ADAS` and `ECU-SY-OTA` |

## 7. Cross-module interface handoffs

| Interface | Partner application / canonical anchor | Handoff contract and failure behaviour |
|---|---|---|
| OTA campaign, A/B slot switch and rollback confirmation | [APP-07-01](../modules/07-ota-and-software-lifecycle.md), [APP-07-02](../modules/07-ota-and-software-lifecycle.md), [APP-07-04](../modules/07-ota-and-software-lifecycle.md); `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `APP-08-01` provides the exclusive DoIP/UDS transport for `APP-07-02` flash staging and enforces `ECU-SY-SAFE` inhibit; `APP-08-02` suppresses non-safety DTC latch under `0x85`/`0x28` only in parked state; `APP-07-04` reads `0x22` version DIDs, `0x19` confirmed DTCs and `0x31` self-tests as the rollback verdict input; `APP-08-04` seals rollback evidence against `U2101` *(illustrative)*. |
| Security isolation, authentication and forensic evidence | [APP-09-01](../modules/09-security-isolation-and-trust.md), [APP-09-02](../modules/09-security-isolation-and-trust.md), [APP-09-03](../modules/09-security-isolation-and-trust.md), [APP-09-04](../modules/09-security-isolation-and-trust.md); `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-SOC`, `ECU-SY-HSM` | `ECU-NW-FW` ACL and rate limiting guard DoIP ingress before `APP-08-01`; HSM challenge-response backs `0x27` Security Access, with ISO 14229-1:2020 `0x29` Authentication preferred for new roles *(assumption pending OEM diagnostic policy)*; `ECU-SY-SEC` IDS alerts and `APP-09-03` partition violations are written into the write-once hash-chained ring of `APP-08-04` and surfaced to `ECU-SY-SOC`. Diagnostic writes can never bypass `ECU-SY-SAFE` veto or hypervisor isolation. |
| Energy, thermal and low-voltage arbitration | [APP-02-01](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-03](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-04](../modules/02-power-modes-and-energy-orchestration.md); `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-TSUP` | `APP-08-02` isolates root cause between an `ECU-EN-EFUSE` channel trip, a low `ECU-EN-IBS` voltage and an `ECU-EN-TSUP` thermal derate so cascade U-DTCs are suppressed; `APP-08-03` reports 12 V cranking and derate-hour trends to `ECU-SY-OTA` and `HPC-CENTRAL`, whose service policy remains local-safety-gated by `ECU-SY-SAFE`. |
| Zone failover and central HPC degradation | R1 / R5 of [zonal-allocation-matrix.md](../zonal-allocation-matrix.md); `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL` | On zone heartbeat loss `APP-08-01` marks the zone unreachable and returns NRC `0x22` instead of stale responses; `APP-08-02` suppresses cascading communication DTCs until mirrored state resync; `APP-08-04` retains sealed pre-fault evidence on `ECU-SY-EDR` independently of `HPC-CENTRAL`. |

---

## Reality Cross-Check

- **Standards-backed:** ISO 14229-1/-2 UDS sessions, `0x19` DTC status byte semantics and NRC catalogue; ISO 13400-2 DoIP vehicle identification, routing activation and diagnostic messaging; ISO 15765-2 ISO-TP and ISO 17987-7 LIN diagnostic transport; AUTOSAR Classic `Dcm`/`Dem` FDC debounce, freeze-frame and aging concepts; SAE J2012 common DTC prefixes; UNECE R155 diagnostic access control and event logging expectations; ISO 26262 safety-mechanism and freedom-from-interference rationale.
- **Illustrative or architectural derivation:** 3 events in 500 ms debounce, 40 aging warm-up cycles, 2 s boot suppression, 3 km/h inhibit, 64 MiB ring buffer, 30 day retention, 10 Mbit/s trace rate, 10 ms async write budget, 7 day rolling window, 50 queued reports, 12 V / SOH thresholds, U2104/U2105 DTC numbers, DID assignments and role level 3 are *(illustrative)* / *(assumption)* pending OEM Dem configuration, NVM endurance budget and market privacy law review.
- **Open calibration items:** exact freeze-frame DID set per ECU supplier; hot/cold NVM write latency and wear-leveling endurance under continuous trace capture; legal retention and cross-border transfer rules for crash and security logs; DoIP TLS certificate lifecycle for aftermarket testers; correlation of DoIP logical addresses to the 153-entry canonical ID table per vehicle variant.

## References

- ISO 14229-1:2020 and ISO 14229-2 Unified Diagnostic Services; ISO 13400-2:2019 DoIP; ISO 15765-2 ISO-TP; ISO 17987-7 LIN diagnostic transport; SAE J2012 DTC conventions.
- AUTOSAR Classic Platform `Dcm`, `Dem`, `Fee`, `Ea` and `CryptoStack` specifications; AUTOSAR Adaptive Platform Diagnostics specification (autosar.org).
- ISO 26262:2018 Road vehicles — Functional safety; ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering; UNECE R155 and R156.
- NIST SP 800-92 Guide to Computer Security Log Management; NIST FIPS 140-3 Security Requirements for Cryptographic Modules; NIST SP 800-57 Recommendation for Key Management; IETF RFC 8446 TLS 1.3.
- IEEE 802.1AS gPTP; IEEE 802.1Qbv and IEEE 802.1Qci TSN; ISO 11898 CAN FD; ISO 17987 LIN.
- Public chipset and platform documentation: Infineon AURIX TC3x/TC4x HSM and safety island, NXP S32G/S32Z, Renesas R-Car, Texas Instruments Jacinto, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride (accessed 2026-12-26).
