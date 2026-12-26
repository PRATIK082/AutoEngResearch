# MOD-09 — Security, Isolation and Trust

**Level:** SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Parent:** [module-application-catalogue.md](../module-application-catalogue.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [README.md](../README.md)  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md)  
**Scope:** Four applications `APP-09-01..04` covering hardware root-of-trust secure and measured boot, in-vehicle cryptographic protection and key lifecycle, hypervisor mixed-criticality isolation, and distributed intrusion detection and incident response. Security requirement trace: `SEC-SDV-001`, `SEC-SDV-002`, `SEC-SDV-003`, `HWE-SDV-003` in [level-chain.md](../level-chain.md).

---

## 1. Module placement summary

| App ID | Application | Host / gate | Canonical ID anchors |
|---|---|---|---|
| `APP-09-01` | Secure boot, measured boot and hardware root-of-trust | All hosts / G1 + G5 | `ECU-SY-HSM`, `ECU-SY-BOOT`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `ECU-CH-ESC`, `ECU-PT-VCU` |
| `APP-09-02` | SecOC, MACsec, authenticated diagnostics and key management | `ZCU-*` + `HPC-CENTRAL` / G2 + G3 | `ECU-NW-FW`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-NW-SW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` |
| `APP-09-03` | Hypervisor partition isolation, ASIL/QM freedom from interference | `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL` / G3 + G4 | `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL`, `ECU-SY-SAFE`, `ECU-AD-ADS`, `ECU-IF-ICU` |
| `APP-09-04` | Intrusion detection, security incident response and IDS/IPS policy | `HPC-CENTRAL` + `ZCU-*` / G3 + G2 | `ECU-SY-SEC`, `ECU-SY-SOC`, `ECU-NW-FW`, `ECU-NW-SW`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL` |

**Gating rationale:** immutable root-of-trust and certified supplier boot chains are non-negotiable local hardware anchors (G1 + G5); SecOC and MACsec terminate zonal buses and the TSN backbone (G2 + G3); mixed-criticality HPC isolation permits portability and failover only when spatial and temporal partitions are pre-certified (G3 + G4); distributed IDS correlates zone sensors with central policy (G2 + G3).

---

## 2. APP-09-01 — Secure boot, measured boot and hardware root-of-trust

**Host placement:** Every `ZCU-*`, `HPC-*`, safety-island ECU and edge ECU; `ECU-SY-HSM` and `ECU-SY-BOOT` provide the shared key-management and boot-chain logic; **governing gates G1 + G5**.  
**Canonical ID anchors:** `ECU-SY-HSM`, `ECU-SY-BOOT`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-CH-ESC`, `ECU-CH-BBW`, `ECU-PT-VCU`.  
**Inputs / outputs / protocols / stacks:** Immutable on-chip Boot ROM, OTP/eFuse public-key hash, HSM cryptographic accelerators (AES-128/256, SHA-256, ECDSA P-256 or RSA-3072, TRNG per NIST SP 800-90A/B/C), monotonic anti-rollback counter in HSM NVM, AUTOSAR CP/AP Crypto Stack, secure debug authentication, UDS `0x22` read of boot and debug state, Dem security event report to `APP-08-04`, measured boot digest to `APP-09-02` and `APP-09-03`.

### 2.1 Architecture diagram

```mermaid
flowchart TB
  subgraph ROT["Hardware root of trust"]
    ROM["Immutable Boot ROM<br/>hashed public key in OTP"]
    HSM["ECU-SY-HSM<br/>TRNG ECC SHA and NVM counter"]
    SENS["Voltage clock temperature<br/>glitch monitors"]
  end
  subgraph CHAIN["Verified boot chain"]
    BL["Stage 1 bootloader<br/>ECDSA P-256 signature"]
    SLOT["ECU-SY-BOOT<br/>A/B slot table and pointer"]
    OS["AUTOSAR CP or AP OS<br/>hypervisor or guest image"]
    APP["Application and vECU images<br/>signed per build manifest"]
  end
  subgraph OUT["Attestation and reaction"]
    PCR["Measured boot register<br/>extended stage digests"]
    SEC["Secure debug lock<br/>authenticated unlock only"]
    SAFE["ECU-SY-SAFE<br/>safe state on boot fail"]
    DEM["Dem and forensic event"]
  end
  ROM -- "Verify via HSM" --> BL
  ROM --> SENS
  BL --> SLOT
  SLOT --> OS
  OS --> APP
  BL -- "Extend digest" --> PCR
  OS -- "Extend digest" --> PCR
  APP -- "Extend digest" --> PCR
  SLOT -- "Counter check" --> HSM
  SEC --> HSM
  ROM -- "Signature or counter fail" --> SAFE
  SAFE --> DEM
  PCR --> DEM
```

### 2.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  PWR["Power-on reset or wake"] --> ROM["Boot ROM starts<br/>debug disabled"]
  ROM --> KEY{"OTP public key hash<br/>matches signed stage 1"}
  KEY -- No --> HALT["Halt execution<br/>no unauthenticated code"]
  HALT --> SAFE["Safety island drives safe state<br/>or A/B alternate slot"]
  KEY -- Yes --> CNT{"Image counter greater<br/>than HSM anti-rollback"}
  CNT -- No --> HALT
  CNT -- Yes --> MEAS["Extend measured boot register<br/>with stage digest"]
  MEAS --> NEXT{"Next stage present"}
  NEXT -- Yes --> KEY
  NEXT -- No --> CONF{"All stages verified<br/>within boot budget"}
  CONF -- No --> HALT
  CONF -- Yes --> RUN["Enable TSN MACsec<br/>and zone communications"]
  RUN --> LOCK["Lock debug and JTAG<br/>production state"]
  HALT --> DEM["Dem security event and<br/>signed forensic record"]
```

### 2.3 Sequence diagram

```mermaid
sequenceDiagram
  participant PWR as "Power supply and wake"
  participant ROM as "Immutable Boot ROM"
  participant HSM as "ECU-SY-HSM"
  participant BOOT as "ECU-SY-BOOT"
  participant ZCU as "ZCU-FL"
  participant SAFE as "ECU-SY-SAFE"
  participant LOG as "Forensic log APP-08-04"
  PWR->>ROM: Reset release with stable 12V rail
  ROM->>HSM: Initialise TRNG and key slots
  ROM->>HSM: Verify stage 1 ECDSA signature
  HSM-->>ROM: Verified and digest extended
  ROM->>BOOT: Query active slot and monotonic counter
  BOOT->>HSM: Read increment-only rollback counter
  HSM-->>BOOT: Counter accepted for active slot
  BOOT->>ZCU: Load verified AUTOSAR CP image
  ZCU->>HSM: Extend measured boot register
  ZCU-->>BOOT: Application ready within 300 ms budget
  BOOT->>SAFE: Boot-complete heartbeat
  Note over ROM,SAFE: Fault injection: tampered bootloader signature
  ROM->>SAFE: Signature invalid halt safe state
  SAFE->>LOG: Sealed secure boot failure record
```

### 2.4 State table — trust and debug states

| State | Condition | Execution permitted | Recovery path |
|---|---|---|---|
| `ROM_VERIFY` | Reset released | Boot ROM only | Proceed or `BOOT_HALT` |
| `BOOT_HALT` | Signature, counter or glitch failure | None; safe-state I/O only | Verified alternate slot or authorised recovery |
| `SLOT_ACTIVE` | All stages verified | Full ASIL/QM partitions | Normal operation |
| `DEGRADED_BOOT` | Alternate slot active | Reduced feature set | Service reprogramming via `APP-07-02` |
| `DEBUG_LOCKED` | Production fused state | No external debug | `0x27` authenticated debug unlock with audit |
| `DEBUG_UNAUTHORISED` | Failed unlock or physical probe | Partition reset or lockout | Incident response `APP-09-04` |

### 2.5 Trigger conditions, inhibit conditions and DTC/UDS behaviour

- **Triggers:** power-on reset, wake from sleep, watchdog reset, OTA slot switch, authenticated debug request.
- **Inhibits:** production devices must never accept unsigned images or debug credentials; alternate-slot fallback is inhibited if its monotonic counter is lower than the fused minimum *(assumption)*; safety-island boot must never wait on HPC secure-boot completion.
- **Timing budgets:** ZCU chain verification <= 300 ms *(illustrative)* and HPC chain plus hypervisor verification <= 2 s *(illustrative)* before enabling TSN/actuation; safety island boots independently on its own supply and clock.
- **DTC/UDS:** UDS `0x22` exposes secure-boot status and debug state *(OEM-defined DID, illustrative)* read-only; debug unlock requires `0x27` Security Access plus HSM challenge response and logs a signed audit record to `APP-08-04`; boot failure sets an authenticated Dem event not clearable by `0x14` without security level.

---

## 3. APP-09-02 — SecOC, MACsec, authenticated diagnostics and key management

**Host placement:** `ECU-NW-FW`, `ECU-SY-HSM` and `ECU-SY-PKI` on `HPC-CENTRAL`; SecOC instances on all `ZCU-*` and safety-relevant edge ECUs; MACsec endpoints on `ECU-NW-SW`, `HPC-*` and `ZCU-*`; **governing gates G2 + G3**.  
**Canonical ID anchors:** `ECU-NW-FW`, `ECU-NW-SW`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-NW-DIAG`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-IF-DKEY`.  
**Inputs / outputs / protocols / stacks:** AUTOSAR SecOC on CAN FD and LIN (freshness value manager `FVM`, AES-128 CMAC truncated MAC and freshness bits), IEEE 802.1AE MACsec with AES-GCM 128-bit over 1000/100BASE-T1 and 10GBASE-T1 TSN backbone, MKA/IEEE 802.1X port access, TLS 1.3 for backend and DoIP, UDS `0x27` HSM seed/key, X.509 certificates and CRLs via `ECU-SY-PKI`, key lifecycle per NIST SP 800-57.

### 3.1 Architecture diagram

```mermaid
flowchart TB
  subgraph PKI["HPC-CENTRAL key authority"]
    PKI["ECU-SY-PKI<br/>X.509 certificates and CRL"]
    HSM["ECU-SY-HSM<br/>TRNG key gen and wrapping"]
    KM["KeyLifecycle<br/>generate distribute rotate revoke"]
  end
  subgraph BACKBONE["TSN backbone protection"]
    SW["ECU-NW-SW<br/>MACsec 802.1AE endpoints"]
    FW["ECU-NW-FW<br/>VLAN ACL and IPS"]
    TSYNC["ECU-NW-TSYNC<br/>gPTP freshness timebase"]
  end
  subgraph ZONES["Zonal SecOC and diagnostics"]
    ZFL["ZCU-FL SecOC FVM"]
    ZFR["ZCU-FR SecOC FVM"]
    ZRL["ZCU-RL SecOC FVM"]
    ZRR["ZCU-RR SecOC FVM"]
    EDGE["CAN FD and LIN edge ECUs"]
  end
  subgraph DIAG["Authenticated diagnostics"]
    DOIP["ECU-NW-DIAG<br/>TLS DoIP"]
    AUTH["UDS 0x27 role unlock"]
  end
  PKI --> KM
  KM --> HSM
  HSM -- "CAK and SAK distribution" --> SW
  SW <--> FW
  TSYNC -- "gPTP freshness sync" --> ZFL
  TSYNC --> ZFR
  TSYNC --> ZRL
  TSYNC --> ZRR
  KM -- "SecOC keys" --> ZFL
  KM --> ZFR
  KM --> ZRL
  KM --> ZRR
  ZFL -- "Truncated MAC plus freshness" --> EDGE
  ZFR --> EDGE
  ZRL --> EDGE
  ZRR --> EDGE
  DOIP --> AUTH
  AUTH -- "Seed and key via HSM" --> HSM
```

### 3.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  FRAME["Authenticated frame received"] --> TYPE{"Transport class"}
  TYPE -- "CAN FD SecOC" --> MAC{"AES-CMAC valid and<br/>freshness monotonic"}
  MAC -- No --> DROPC["Drop frame and increment SecOC counter"]
  DROPC --> IDS["Alert APP-09-04<br/>actuator command never executed"]
  MAC -- Yes --> EXEC["Deliver to AUTOSAR PduR"]
  TYPE -- "Ethernet MACsec" --> TAG{"802.1AE tag valid<br/>PN not replayed"}
  TAG -- No --> DROPE["Drop frame and request MKA resync"]
  DROPE --> IDS
  TAG -- Yes --> VLAN{"VLAN ACL and<br/>802.1Qci policer OK"}
  VLAN -- No --> DROPE
  VLAN -- Yes --> EXEC
  TYPE -- "UDS write or control" --> ROLE{"0x27 role granted<br/>within attempt limit"}
  ROLE -- No --> NRC33["NRC 0x33 and lockout"]
  NRC33 --> IDS
  ROLE -- Yes --> EXEC
  IDS --> RESP{"CRITICAL incident"}
  RESP -- Yes --> CONTAIN["IPS block VLAN and rotate keys"]
  RESP -- No --> LOG["Signed security audit only"]
```

### 3.3 Sequence diagram

```mermaid
sequenceDiagram
  participant PKI as "ECU-SY-PKI"
  participant HSM as "ECU-SY-HSM"
  participant SW as "ECU-NW-SW MACsec"
  participant ZCU as "ZCU-FR SecOC"
  participant ESC as "ECU-CH-ESC"
  participant T as "Authenticated tester"
  participant IDS as "ECU-SY-SEC"
  PKI->>HSM: Issue device X.509 and MACsec CAK
  HSM->>SW: Derive SAK with MKA and key number
  SW-->>HSM: MACsec secure channel established
  Note over SW,ZCU: Scheduled key rotation or incident triggered
  HSM->>SW: Install next SAK with hitless key-number rollover
  HSM->>ZCU: Distribute wrapped SecOC key and freshness seed
  ZCU->>ESC: CAN FD command with 8 byte truncated MAC and counter
  ESC->>ESC: Verify AES-CMAC and freshness value
  ESC-->>ZCU: E2E and SecOC status feedback
  T->>ZCU: UDS 0x27 requestSeed
  ZCU->>HSM: TRNG seed and attempt counter check
  HSM-->>ZCU: Seed
  T->>ZCU: 0x27 sendKey role 2
  ZCU->>HSM: Verify AES-CMAC over seed and role
  HSM-->>ZCU: Role granted
  Note over ESC,IDS: Fault injection: replayed CAN FD frame
  ESC->>IDS: SecOC freshness failure counted
  IDS->>SW: Request port ACL tighten and key rotation
```

### 3.4 State table — key lifecycle states

| State | HSM action | Distribution | Trigger to leave |
|---|---|---|---|
| `GENERATED` | TRNG key creation inside HSM *(NIST SP 800-90A/B/C)* | None | Wrap and sign |
| `ACTIVE` | In-use for MACsec SAK, SecOC or UDS role | MKA / wrapped SecOC distribution | Rotation timer or incident |
| `ROTATING` | Next key installed with parallel key number | Hitless rollover to all endpoints | Rollout acknowledgement |
| `RETIRED` | Old key kept verify-only briefly *(illustrative: 5 min)* | No new signatures | Destruction |
| `REVOKED` | Certificate on offline CRL in signed package | `ECU-SY-PKI` CRL push | Re-provisioning |
| `DESTROYED` | HSM slot zeroised | None | Terminal |

### 3.5 Trigger conditions, inhibit conditions and cryptographic budgets

- **Triggers:** link-up on MACsec port, scheduled rotation interval of 24 h *(illustrative)*, key compromise alert from `APP-09-04`, OTA campaign key update, freshness resync request after battery disconnect.
- **Inhibits:** MACsec negotiation must preserve TSN gPTP timestamping and 802.1Qbv gate scheduling; SecOC truncation must fit CAN FD 64-byte payload with E2E CRC and signal data *(assumption: 8 bytes reserved for MAC plus freshness)*; freshness resync requires authenticated diagnostic session and never accepts an unauthenticated counter reset; key rotation is inhibited while a flash or ADS safety session is mid-flight unless the safety supervisor confirms a safe handover.
- **Failure modes and DTC/UDS:** MAC or tag failure drops the frame before any actuator action and increments counters read by `APP-09-04`; repeated failure triggers secure resync or channel fail-silent. UDS `0x27` allows 3 failed attempts followed by 10 s *(illustrative)* escalating lockout with NRC `0x36`/`0x37`; `0x27` rejections and root certificate revocation events are logged via `APP-08-04` and may set `U2106` security authentication failure *(OEM-defined, illustrative)*.

---

## 4. APP-09-03 — Hypervisor partition isolation, ASIL/QM freedom from interference

**Host placement:** `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL` with Type-1 hypervisor or separation kernel; `ECU-SY-SAFE` as independent off-HPC safety supervisor; **governing gates G3 + G4**.  
**Canonical ID anchors:** `HPC-ADAS`, `HPC-COCKPIT`, `HPC-CENTRAL`, `ECU-SY-SAFE`, `ECU-AD-ADS`, `ECU-AD-CTRL`, `ECU-IF-ICU`, `ECU-IF-DISP`, `ECU-EN-TSUP`.  
**Inputs / outputs / protocols / stacks:** Signed static partition configuration verified by `APP-09-01`, hardware MMU/IOMMU/SMMU memory protection, cache and memory-bandwidth partitioning, CPU time partitions and budget enforcement, watchdog supervision, TSN 802.1Qbv gate and VLAN assignment per virtual NIC, guarded inter-partition IPC over virtual Ethernet (SOME/IP for control, DDS for ADS), hypervisor fault and illegal-access trap to `ECU-SY-SEC`.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph HYP["Type-1 hypervisor on HPC-ADAS and HPC-CENTRAL"]
    CFG["SignedPartitionConfig<br/>spatial and temporal budgets"]
    MMU["MMU IOMMU and cache coloring"]
    SCHED["TimePartitionScheduler<br/>budget and period"]
    IPC["GuardedIPC<br/>ACL virtual Ethernet"]
    MON["HypervisorMonitor<br/>IOMMU fault and watchdog"]
  end
  subgraph PART["ASIL and QM guest partitions"]
    ASILD["ASIL-D partition<br/>ECU-AD-ADS ECU-AD-CTRL"]
    ASILB["ASIL-B partition<br/>ECU-EN-TSUP ECU-SY-UCM"]
    QMC["QM cockpit partition<br/>ECU-IF-ICU ECU-IF-DISP"]
  end
  subgraph SAFE["Independent safety island"]
    SAFE["ECU-SY-SAFE<br/>own power clock and direct IO"]
    BBW["ECU-CH-BBW and EPS"]
  end
  CFG --> MMU
  CFG --> SCHED
  MMU --> ASILD
  MMU --> ASILB
  MMU --> QMC
  SCHED --> ASILD
  SCHED --> ASILB
  SCHED --> QMC
  ASILD -- "DDS over guarded IPC" --> IPC
  ASILB -- "SOME/IP" --> IPC
  IPC --> QMC
  MON --> SAFE
  ASILD -- "Safety heartbeat" --> SAFE
  SAFE -- "Direct ASIL-D path" --> BBW
```

### 4.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  CFG["Signed partition config loaded"] --> VER{"Config digest equals<br/>measured boot value"}
  VER -- No --> HALT["Refuse partition start<br/>safe state via ECU-SY-SAFE"]
  VER -- Yes --> START["Start ASIL-D then ASIL-B then QM"]
  START --> RUN{"Runtime monitor detects<br/>IOMMU fault or budget overrun"}
  RUN -- No --> NOM["Nominal isolation<br/>freeze config immutable"]
  RUN -- Yes --> CLASS{"Offending partition"}
  CLASS -- QM --> RESET["Reset QM guest only<br/>ASIL-D unaffected"]
  RESET --> LOG["Dem and forensic record"]
  CLASS -- ASIL --> SAFE["Hold fail-operational path<br/>via ECU-SY-SAFE"]
  SAFE --> MRM["Minimum-risk manoeuvre<br/>no full HPC reset while driving"]
  MRM --> LOG
  HALT --> LOG
```

### 4.3 Sequence diagram

```mermaid
sequenceDiagram
  participant ROM as "Secure boot APP-09-01"
  participant HYP as "Hypervisor"
  participant D as "ASIL-D ADS partition"
  participant Q as "QM cockpit partition"
  participant MON as "HypervisorMonitor"
  participant SAFE as "ECU-SY-SAFE"
  participant LOG as "Forensic log APP-08-04"
  ROM->>HYP: Verify signed static partition manifest
  HYP->>D: Map isolated memory IO and TSN queue
  HYP->>Q: Map QM memory with no ASIL-D overlap
  D-->>SAFE: Periodic safety heartbeat
  Q->>Q: Guest process requests DMA to ASIL-D region
  MON->>MON: IOMMU fault and CPU budget check
  MON->>Q: Deny access and reset QM guest only
  MON->>LOG: Signed partition violation event
  D-->>SAFE: Heartbeat uninterrupted ADS continues
  Note over D,SAFE: Fault injection: ASIL-D partition watchdog miss
  MON->>SAFE: ASIL-D health degraded
  SAFE->>D: Command MRM with brake and steering path
  D-->>SAFE: MRM completed safe stop
```

### 4.4 State table — partition isolation modes

| Mode | ASIL-D guest | ASIL-B guest | QM guest | Fail-safe authority |
|---|---|---|---|---|
| `NOMINAL` | Running with pinned CPU and TSN gate | Running | Running | `ECU-SY-SAFE` heartbeat monitoring |
| `QM_CONTAINED` | Running unaffected | Running | Reset or paused | No vehicle degradation |
| `ASIL_DEGRADED` | Restricted service set | Running | Paused | `ECU-SY-SAFE` holds fail-operational path |
| `MRM_ACTIVE` | Fail-operational control only | Non-safety only | Stopped | `ECU-SY-SAFE` plus `ECU-CH-BBW` |
| `ISOLATION_FAULT` | Halted | Halted | Halted | Independent safety island safe stop |
| `RECOVERY_BOOT` | Verified reload from `ECU-SY-BOOT` | Verified reload | Verified reload | Only when vehicle stationary |

### 4.5 Trigger conditions, inhibit conditions and freedom-from-interference budgets

- **Triggers:** measured boot completion, signed deployment from `APP-07-03`, IOMMU or illegal memory access trap, CPU/TSN budget overrun, guest watchdog expiry, thermal throttle.
- **Inhibits:** dynamic re-partitioning is prohibited while the vehicle is in motion or ADS is engaged; a QM partition can never request elevation to ASIL-D or direct access to brake/steering IO; full-HPC reset is inhibited during driving to avoid a denial-of-safety window.
- **Budgets *(illustrative)*:** ASIL-D time partition period 20 ms with 10 ms CPU budget; safety heartbeat 20 ms with 3 misses before degradation; QM CPU share capped so it cannot delay ASIL-D scheduling; TSN 802.1Qbv gate protects safety streams from QM burst traffic; IOMMU fault contributes to a signed Dem event and MOD-09 IDS alert.
- **DTC/UDS:** illegal partition access is recorded as a security-auditable Dem event *(OEM-defined `U2107` partition isolation violation, illustrative)* and forensic record with guest ID, virtual address range and gPTP timestamp; clearing requires authenticated diagnostic unlock.

---

## 5. APP-09-04 — Intrusion detection, security incident response and IDS/IPS policy

**Host placement:** `ECU-SY-SEC` and `ECU-SY-SOC` on `HPC-CENTRAL` for correlation and policy; zone IDS probes on `ZCU-FL/FR/RL/RR`; enforcement at `ECU-NW-FW`, `ECU-NW-SW` and ZCU bus gateways; **governing gates G3 + G2**.  
**Canonical ID anchors:** `ECU-SY-SEC`, `ECU-SY-SOC`, `ECU-NW-FW`, `ECU-NW-SW`, `HPC-CENTRAL`, `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `ECU-IF-TEL`.  
**Inputs / outputs / protocols / stacks:** SecOC MAC and freshness failure counters, MACsec tag and packet-number replay counters, CAN FD bus-off and cycle-time deviation, SOME/IP-SD service-offer anomalies, DoIP routing activation rate, 802.1Qci policer drops, host process allow-list and file integrity measurements from `APP-09-01`, TLS 1.3 pseudonymised SOC telemetry via `ECU-IF-TEL`, IPS actions through firewall ACL, TSN policer and ZCU gateway channel isolation.

### 5.1 Architecture diagram

```mermaid
flowchart TB
  subgraph PROBES["Distributed IDS probes"]
    ZP["ZCU-FL FR RL RR<br/>CAN FD cycle DLC SecOC counters"]
    NP["ECU-NW-SW and FW<br/>MACsec TSN VLAN DoIP rate"]
    HP["HPC host IDS<br/>allow-list and boot measurements"]
  end
  subgraph CORR["HPC-CENTRAL correlation engine"]
    NORM["Normaliser<br/>gPTP timestamp and asset ID"]
    RULE["RuleEngine<br/>signature and threshold"]
    ANOM["AnomalyScorer<br/>multi-sensor corroboration"]
    POL["ResponsePolicy<br/>INFO WARN CRITICAL"]
  end
  subgraph ACT["Enforcement and reporting"]
    FW["ECU-NW-FW and Qci<br/>ACL drop and rate limit"]
    ZG["ZCU gateway<br/>CAN FD channel isolate"]
    KM["ECU-SY-PKI and HSM<br/>key rotation trigger"]
    SOC["ECU-SY-SOC<br/>TLS 1.3 incident upload"]
    LOG["Forensic log APP-08-04"]
  end
  ZP --> NORM
  NP --> NORM
  HP --> NORM
  NORM --> RULE
  NORM --> ANOM
  RULE --> POL
  ANOM --> POL
  POL --> FW
  POL --> ZG
  POL --> KM
  POL --> SOC
  POL --> LOG
```

### 5.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  EVT["Sensor anomaly event"] --> SEV{"Severity score"}
  SEV -- INFO --> LOG["Signed log only"]
  SEV -- WARN --> LIMIT["IPS rate limit or ACL drop"]
  LIMIT --> LOG
  SEV -- CRITICAL --> CORR{"Two independent<br/>sensors corroborate"}
  CORR -- No --> HOLD["Escalate monitoring<br/>no vehicle safety action"]
  HOLD --> LOG
  CORR -- Yes --> KIND{"Safety relevant<br/>or pure IT"}
  KIND -- Pure IT --> ISOL["Isolate VLAN or CAN FD segment<br/>revoke DoIP activation"]
  ISOL --> ROT["Trigger key rotation via APP-09-02"]
  KIND -- Safety relevant --> SAFE["Notify ECU-SY-SAFE<br/>verify with safety supervisor"]
  SAFE --> VETO{"Safety supervisor<br/>corroborates fault"}
  VETO -- No --> ISOL
  VETO -- Yes --> MRM["Controlled MRM<br/>avoid denial-of-safety"]
  MRM --> ROT
  ROT --> SOC["Signed incident report to SOC"]
  SOC --> REC["Recovery via verified slot APP-07-02"]
```

### 5.3 Sequence diagram

```mermaid
sequenceDiagram
  participant ZCU as "ZCU-FR IDS probe"
  participant SW as "ECU-NW-SW and FW"
  participant SEC as "ECU-SY-SEC"
  participant SAFE as "ECU-SY-SAFE"
  participant PKI as "ECU-SY-PKI and HSM"
  participant LOG as "Forensic log APP-08-04"
  participant SOC as "ECU-SY-SOC"
  ZCU->>SEC: SecOC MAC failure 3 in 1 s and cycle drift
  SW->>SEC: Unexpected VLAN tag and DoIP activation burst
  SEC->>SEC: Correlate by gPTP time and asset ID
  SEC->>SW: IPS ACL drop untrusted DoIP source
  SEC->>ZCU: Isolate affected CAN FD channel
  SEC->>SAFE: Request safety corroboration before MRM
  SAFE-->>SEC: Safety channels nominal no MRM required
  SEC->>PKI: Trigger MACsec SAK and SecOC key rotation
  PKI-->>SEC: Rotation complete in appointed window
  SEC->>LOG: Signed incident bundle
  SEC->>SOC: Pseudonymised TLS 1.3 incident alert
  SOC-->>SEC: Recovery guidance and incident closure
```

### 5.4 State table — incident response levels

| Level | Detection criterion *(illustrative)* | Response | Vehicle impact |
|---|---|---|---|
| `INFO` | Single CRC or policer drop | Log and trend | None |
| `WARN` | Cycle-time deviation > 20 % for 5 frames or 3 SecOC MAC failures in 1 s | Rate limit; raise probe sampling | None |
| `CRITICAL_IT` | DoIP routing activation > 5/min or forged SOME/IP-SD offer with corroboration | ACL block, VLAN isolation, revoke DoIP, rotate keys | Optional features may degrade |
| `CRITICAL_SAFETY` | Corroborated brake or steering command injection | Safety supervisor validates then controlled MRM | Minimum-risk manoeuvre |
| `CONTAINED` | Attacking path blocked, keys rotated | Verified image check via `APP-07-01` | Restricted mode until cleared |
| `RECOVERED` | Incident closed with signed evidence | Restore nominal policy | Full availability |

### 5.5 Trigger conditions, inhibit conditions and DTC/UDS behaviour

- **Triggers:** threshold breach on any probe, HSM measured-boot mismatch, unauthorised debug unlock, certificate revocation, backend SOC takedown directive.
- **Inhibits:** IDS must not unilaterally command a safe stop from a single uncorroborated IT sensor — a denial-of-safety attack could otherwise be mounted by spoofing IDS telemetry; any MRM requires corroboration with `ECU-SY-SAFE` and its own independent safety diagnostics; IPS rules may never block deterministic safety channels needed for braking or steering.
- **DTC/UDS:** security events are written to Dem and `APP-08-04` with a signed chain of custody *(illustrative `U2108` intrusion detected)*; read access requires authenticated diagnostic unlock and workshop tools receive only incident category and timestamp, not exploit detail. False-positive suppression uses hysteresis and a 10 min *(illustrative)* cooldown per rule to avoid flapping.

---

## 6. Cross-cutting scenario mapping

| Scenario | Concrete application path in MOD-09 |
|---|---|
| Cold start, wake/sleep and low-voltage recovery | `APP-09-01` verifies ROM-to-app chain before enabling TSN/actuation; SecOC freshness resync in `APP-09-02` after battery disconnect requires authenticated session; `APP-09-04` suppresses expected wake-time SOME/IP-SD bursts |
| Zone failover and central HPC degradation | `APP-09-02` MACsec SAK rollover excludes failed ZCU and re-keys remaining links; `APP-09-03` isolation policy stays enforced in local ZCU and safety island when `HPC-CENTRAL` degrades; `APP-09-04` distinguishes heartbeat loss from spoofing to avoid false quarantine |
| OTA campaign, A/B slot switch and rollback | `APP-09-01` signature and anti-rollback counter gate boot; `APP-09-02` distributes wrapped keys with campaign; `APP-09-03` signs and measures the new partition config; rollback restores previous measured state |
| Cyber incident, secure diagnostic unlock and key rotation | `APP-09-02` `0x27` HSM challenge-response and role lockout; `APP-09-04` correlate, contain, rotate, recover; `APP-08-04` sealed forensic bundle |
| Fail-silent / limp-home / minimum-risk manoeuvre | `APP-09-01` halts execution on signature or anti-rollback failure and `ECU-SY-SAFE` asserts safe-state I/O; `APP-09-02` drops any SecOC/MACsec frame with invalid MAC or replayed freshness before actuator delivery; `APP-09-03` holds the fail-operational path or triggers MRM on ASIL-D partition violation; `APP-09-04` requires `ECU-SY-SAFE` corroboration before any security-driven MRM to prevent denial-of-safety |
| Log and forensics | `APP-09-01` boot measurements, `APP-09-02` authentication failures and `APP-09-04` incident bundles flow into `APP-08-04` hash-chained encrypted NVM and SOC upload |
| Thermal derate and energy/torque arbitration | `APP-09-03` guarantees QM thermal or infotainment partitions cannot starve ASIL-D CPU or TSN gates; `APP-09-04` forbids IPS actions against safety power/actuator paths during energy arbitration |

## 7. Cross-module interface handoffs

| Interface | Partner application / canonical anchor | Handoff contract and failure behaviour |
|---|---|---|
| OTA campaign, A/B slot switch and rollback | [APP-07-01](../modules/07-ota-and-software-lifecycle.md), [APP-07-02](../modules/07-ota-and-software-lifecycle.md), [APP-07-03](../modules/07-ota-and-software-lifecycle.md), [APP-07-04](../modules/07-ota-and-software-lifecycle.md); `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-PKI` | `APP-09-01` verifies every A/B stage with the HSM monotonic counter before `ECU-SY-BOOT` hands over; `APP-09-02` distributes wrapped SecOC/MACsec keys with the signed campaign and revokes CRL-listed certificates; `APP-09-03` verifies the signed hypervisor partition manifest deployed by `APP-07-03`; `APP-09-04` correlates provenance mismatch with intrusion alerts and triggers [APP-09-02](./09-security-isolation-and-trust.md) key rotation after rollback. |
| Diagnostics routing, DTC and forensic chain | [APP-08-01](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-02](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-04](../modules/08-diagnostics-and-vehicle-health.md); `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR` | `APP-09-02` HSM challenge-response backs the `0x27` diagnostic role unlock (with ISO 14229-1:2020 `0x29` Authentication preferred for new high-security roles *(assumption pending OEM diagnostic policy)*); security events `U2106`/`U2107`/`U2108` *(illustrative)* are routed through `ECU-SY-DEM` and sealed by `APP-08-04` with gPTP timestamps, never clearable without authenticated unlock; `APP-08-01` DoIP ingress is rate-limited by `ECU-NW-FW`. |
| Energy, thermal and low-voltage arbitration | [APP-02-01](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-03](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-04](../modules/02-power-modes-and-energy-orchestration.md); `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS`, `ECU-EN-TSUP` | `APP-09-02` performs authenticated SecOC freshness resync after low-voltage recovery or battery disconnect rather than accepting an unauthenticated counter reset; `APP-09-03` reserves ASIL-D CPU and TSN gates for torque, regen and thermal-derate supervision; `APP-09-04` IPS rules never block deterministic power or actuator paths during energy arbitration. |
| Zone failover and central HPC degradation | R1 / R5 / R8 of [zonal-allocation-matrix.md](../zonal-allocation-matrix.md); `ZCU-*`, `HPC-CENTRAL`, `ECU-SY-SAFE` | `APP-09-02` excludes a failed ZCU from MACsec SAK rollover while re-keying surviving links; `APP-09-03` isolation policy remains enforced locally on ZCU and safety island when `HPC-CENTRAL` degrades; `APP-09-04` distinguishes heartbeat loss from spoofing to avoid false quarantine of a degraded zone. |

---

## Reality Cross-Check

- **Standards-backed:** ISO/SAE 21434 TARA, secure development and incident-response lifecycle; UNECE R155 CSMS requirements for secure boot, authenticated diagnostics, logging and intrusion detection; UNECE R156 update integrity and anti-rollback; ISO 26262:2018 freedom from interference and safety-island separation; AUTOSAR SecOC, Crypto Stack, E2E and AP UCM/EM partition concepts; IEEE 802.1AE MACsec, 802.1X/MKA, 802.1AS gPTP and 802.1Qbv/Qci TSN; NIST SP 800-57 key lifecycle, SP 800-90A/B/C randomness and SP 800-193 firmware resiliency; IETF RFC 8446 TLS 1.3; ISO 14229-1 UDS `0x27` Security Access.
- **Illustrative or architectural derivation:** ECDSA P-256 / AES-128 CMAC / AES-GCM 128 selection, 8-byte SecOC reservation, 300 ms and 2 s boot budgets, 24 h MACsec rotation, 3 attempts and 10 s lockout, 20 ms ASIL-D partition period, 3 heartbeat misses, 20 % cycle-time deviation, 3 MAC failures in 1 s, 5 DoIP activations per minute, 10 min rule cooldown and U2106/U2107/U2108 DTC numbers are *(illustrative)* / *(assumption)* pending OEM TARA, HARA, hardware crypto throughput and network timing analysis.
- **Open calibration items:** HSM key-slot count and secure NVM endurance per ECU; MACsec MKA convergence time on a redundant TSN ring; SecOC freshness resync choreography across 153 canonical IDs; formal freedom-from-interference evidence for each HPC guest pairing; legal and privacy boundaries for SOC telemetry and cross-border incident reporting.

## References

- ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering; ISO 26262:2018 Road vehicles — Functional safety; UNECE R155 and R156.
- AUTOSAR Classic Platform SecOC, E2E Protection, Crypto Stack, Dcm/Dem specifications; AUTOSAR Adaptive Platform Cryptography, Identity and Access Management, UCM and Execution Management specifications (autosar.org).
- ISO 14229-1 UDS Security Access; ISO 13400-2 DoIP; ISO 11898 CAN FD; ISO 17987 LIN; ISO 15765-2 ISO-TP.
- IEEE 802.1AE MACsec; IEEE 802.1X-2020 Port-Based Network Access Control; IEEE 802.1AS gPTP; IEEE 802.1Qbv / 802.1Qci / 802.1CB TSN.
- NIST SP 800-57 Recommendation for Key Management; NIST SP 800-90A/B/C Random Number Generation; NIST SP 800-193 Platform Firmware Resiliency Guidelines; NIST SP 800-82 Guide to Industrial Control Systems Security; FIPS 140-3; FIPS 180-4; FIPS 186-5; IETF RFC 8446 TLS 1.3; IETF RFC 5280 X.509 PKI.
- Public chipset and platform documentation: Infineon AURIX TC3x/TC4x HSM, NXP S32G/S32Z security engine and S32J, Renesas R-Car HSM, Texas Instruments Jacinto security subsystem, NVIDIA DRIVE Orin/Thor, Qualcomm Snapdragon Ride (accessed 2026-12-26).
