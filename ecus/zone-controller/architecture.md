# ECU-ZONE-ZCU Architecture: Partitions, Interfaces, and Timing

**ECU ID:** ECU-ZONE-ZCU  
**Scope:** Hardware/software architecture of the illustrative zonal controller: topology, hypervisor and mixed-criticality allocation, SWC interfaces, inter-partition communication, timing, freedom from interference, and startup/shutdown.  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Related:** [ECU-ZONE-ZCU README](README.md) - [working concept](working-concept.md) - [requirements trace](requirements-trace.md) - [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) - [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) - [SWC-ZC-IO](swcs/SWC-ZC-IO.md) - [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md)

## 1. Purpose and Scope

This page explains how the illustrative zonal controller `ECU-ZONE-ZCU` is put together: which hardware elements exist, which software runs in which partition, how the Classic AUTOSAR body/QM software, the Adaptive AUTOSAR software, the security services and the HSM interact, and which timing and freedom-from-interference (FFI) arguments are needed for a mixed-criticality ASIL B/D device. All numeric values (task periods, WCET budgets, latencies, memory sizes, channel counts) are **engineering assumptions (illustrative)** unless a source is cited. Platform background is in [hypervisors and mixed-criticality](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md), [Classic/Adaptive coexistence in zonal architectures](../../book/03-platform/middleware/coexistence-in-zonal.md) and [domain vs zonal](../../book/01-vehicle-ee-architecture/domain-vs-zonal.md).

## 2. Hardware and Network Topology

The ZCU combines three hardware domains on one board: (a) a real-time safety compute domain (lockstep safety MCU with a hardware safety island, or a safety MCU companion to an application SoC), (b) an application compute domain (multi-core SoC when the ZCU-H variant is used), and (c) the power and I/O stages (smart eFuse / high-side switch array, motor drivers, LIN and CAN FD transceivers, automotive Ethernet PHY/switch, HSM, PMIC/SBC). Public device-class examples are given in the [ECU README](README.md#2-variants-and-hardware-baseline).

```mermaid
flowchart LR
    subgraph ZONE["Vehicle zone: loads, sensors and sub-buses"]
        LAMP["Lighting loads"]
        MOTOR["Wiper, seat, window motors and pumps"]
        SW["Hardwired switches: door, latch, seat, hazard"]
        SENS["Analog sensors: NTC, potentiometer, voltage sense"]
        LINN["LIN slaves: rain/light sensor, HVAC panel, mirror"]
    end
    subgraph ZCU["ECU-ZONE-ZCU"]
        PMIC["PMIC and SBC with external watchdog"]
        HSM["HSM / SHE root of trust"]
        MCU["Safety MCU and safety island: Classic AUTOSAR P1 and P2"]
        SOC["Application SoC: Type 1 hypervisor, Adaptive P3, security P4"]
        EF["Smart eFuse and high-side switch array"]
        TRX["Transceivers: CAN FD, LIN, automotive Ethernet"]
    end
    SW --> MCU
    SENS --> MCU
    LINN <--> TRX
    TRX <--> MCU
    MCU <-->|"IPC: shared memory or SPI"| SOC
    HSM <--> MCU
    HSM <--> SOC
    PMIC --> MCU
    PMIC --> SOC
    MCU --> EF
    EF --> LAMP
    EF --> MOTOR
    EF -.->|"current, voltage, temperature feedback"| MCU
    TRX <-->|"CAN FD body bus"| BODY["Other body ECUs"]
    TRX <-->|"Ethernet backbone"| HPC["Central HPC and OTA master"]
```

**Topology notes**

- The **ZCU-L / ZCU-P** variants implement only the safety MCU path: Classic AUTOSAR partitions P1 and P2 run on the MCU, the Adaptive partition P3 is absent, and SOME/IP proxy functions move to the central HPC.
- The **ZCU-H** variant adds the application SoC: a Type 1 hypervisor hosts the Adaptive partition (P3) and the security partition (P4), while P1 and P2 run on the safety island or safety MCU. A dual-domain split (Classic on safety MCU, Adaptive on SoC, connected by SPI or an internal Ethernet link) is the alternative to a single-SoC hypervisor and is treated as equivalent for the interface and FFI arguments on this page.
- The **eFuse array** has its own hardware current-limit/thermal-shutdown path that does not depend on any software partition; this is deliberate (ASIL decomposition, see section 6 and [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md)).
- **CAN FD** physical layer follows ISO 11898-2:2016 ([ISO 11898-2](https://www.iso.org/standard/67244.html), accessed 2026-12-25); **LIN** follows ISO 17987 / LIN 2.x ([ISO 17987-1:2025](https://www.iso.org/standard/85125.html), accessed 2026-12-25); **Ethernet** uses automotive PHYs (100BASE-T1 / 1000BASE-T1, illustrative) as described in [gateways and networks](../../book/01-vehicle-ee-architecture/gateways-and-networks.md).

## 3. Hypervisor and Mixed-Criticality Allocation

The allocation below is the reference design for the ZCU-H variant with a hypervisor. It shows the requested partition split: **Classic AUTOSAR body/QM partition (P1)**, **safety partition (P2)**, **Adaptive partition (P3)**, **security partition (P4)** and the **HSM/SHE**. The same logical split applies to the dual-domain variant with a physical boundary instead of the hypervisor.

```mermaid
flowchart TD
    subgraph ZCU["ECU-ZONE-ZCU compute complex, illustrative ZCU-H"]
        HYP["Type 1 hypervisor: static memory map, core pinning, time windows"]
        HSM["HSM / SHE: secure boot root, keys, crypto, counters"]
        subgraph P1["P1 Classic AUTOSAR body QM"]
            IOQ["SWC-ZC-IO QM: body IO, LIN master, debounce"]
            GWQ["SWC-ZC-GATEWAY QM: CAN FD routing, network management"]
            PWQ["SWC-ZC-POWER QM: power modes, load shedding, battery"]
        end
        subgraph P2["P2 Safety partition ASIL B to D"]
            PWS["SWC-ZC-POWER safety element: eFuse monitor and shutdown"]
            IOS["SWC-ZC-IO safety element: motor drive monitor"]
            WDG["WdgM, lockstep, clock and voltage monitor"]
        end
        subgraph P3["P3 Adaptive AUTOSAR"]
            GWA["SWC-ZC-GATEWAY Adaptive: SOME/IP proxy, time sync"]
            UPD["SWC-ZC-UPDATE: UCM, A/B banks, rollback"]
        end
        subgraph P4["P4 Security partition"]
            SEC["IDPS, firewall policy, authentication broker"]
            LOG["Security event and audit log"]
        end
    end
    HYP --> IOQ
    HYP --> GWQ
    HYP --> PWQ
    HYP --> PWS
    HYP --> GWA
    HYP --> SEC
    PWS --- WDG
    IOS --- WDG
    PWQ <-->|"bounded shared memory, E2E"| PWS
    IOQ <-->|"bounded shared memory, E2E"| IOS
    GWQ <-->|"shared memory channel"| GWA
    GWA <-->|"security events and verdicts"| SEC
    HSM <-->|"signature verify, keys"| UPD
    HSM <-->|"attestation, crypto"| SEC
    GWA <-->|"audit records"| LOG
```

| Partition | Runtime | Hosted SWCs / components | Criticality (illustrative) | Isolation mechanisms | Notes |
|---|---|---|---|---|---|
| **P1 Classic AUTOSAR body/QM** | Classic AUTOSAR OS (QM) on the safety MCU or in a hypervisor VM | [SWC-ZC-IO](swcs/SWC-ZC-IO.md) (QM I/O, LIN master), [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) (CAN FD/LIN routing, network management), [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) (power-mode manager, load shedding, battery monitoring) | QM, must be shown not to interfere with P2 | AUTOSAR OS memory protection (MPU) or hypervisor stage-2 MMU; static memory; time-budgeted scheduling | Boots before P3; must accept network commands within 100 ms of wake (`REQ-BODY-SYS-003`) |
| **P2 Safety partition** | Classic AUTOSAR OS or safety kernel on lockstep safety core(s) / safety island | Software safety elements of [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) and [SWC-ZC-IO](swcs/SWC-ZC-IO.md), WdgM, lockstep/clock/voltage monitoring | ASIL B to ASIL D (ASIL B(D) decomposed element illustrative) | Dedicated core(s) and MPU regions; no dynamic memory; static schedule; E2E on inputs; hardware eFuse current limit as the independent second decomposition element | Owns the safe state; not restartable by P1/P3; watchdog and BIST |
| **P3 Adaptive AUTOSAR** | Adaptive AUTOSAR on a POSIX OS (Linux or QNX-class; illustrative) in a VM | [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md) (SOME/IP proxy, service discovery, time sync), [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md) (UCM, A/B management, rollback) | QM | Hypervisor stage-2 MMU, SMMU for DMA-capable devices (Ethernet), CPU quota, bounded shared-memory channels | Restartable; a failure must not disturb P1/P2 safety functions |
| **P4 Security services** | Hardened RTOS or Linux service VM | IDPS, security event monitor, authentication broker (0x29 policy), firewall policy owner, audit log | QM (security asset) | Separate VM/MPU region; restricted IPC; HSM-only key use | Policy and monitoring; enforcement points remain in the gateway and BSW |
| **HSM / SHE** | HSM firmware | Secure boot root of trust, key storage, crypto acceleration, secure counters / anti-rollback | Security asset | Isolated hardware, mailbox interface | Used by boot, UPDATE, security partition and SecOC |

**Why this split**

- Body I/O, LIN scheduling, CAN FD routing and network management are hard-real-time but QM: they belong in P1 with Classic AUTOSAR, which is the established platform for CAN/LIN body software ([AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/), accessed 2026-12-25).
- The only functions that need ASIL-rated execution are the zone feeder protection and safety drive monitoring; they are kept small, statically scheduled and isolated in P2. The hardware eFuse current limit is independent of all software, which supports the ASIL B(D)+B(D) decomposition claimed in [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md) (decomposition per ISO 26262-9:2018 clause 5, as cited by `REQ-BODY-SYS-025`; [ISO 26262 package](https://www.iso.org/publication/PUB200262.html), accessed 2026-12-25).
- SOME/IP service proxying and UCM update management follow the Adaptive AUTOSAR platform ([AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform), accessed 2026-12-25; [AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-25) and are QM: they run in P3 and can be restarted.
- Security services are separated so that a compromise in the QM body software does not directly expose keys or policy (ISO/SAE 21434:2021, [ISO/SAE 21434](https://www.iso.org/standard/70918.html), accessed 2026-12-25).

## 4. SWC-to-Partition Allocation and Interfaces

| Logical SWC | Primary partition | Safety element | Key interfaces | Detailed in |
|---|---|---|---|---|
| SWC-ZC-POWER | P1 (power mode, load shedding, battery) | P2 (eFuse monitoring, overcurrent/thermal shutdown, safe state) | `IF-ZC-POWER-001`..`IF-ZC-POWER-006` | [SWC-ZC-POWER](swcs/SWC-ZC-POWER.md#2-ports-and-interfaces) |
| SWC-ZC-GATEWAY | P1 (CAN FD/LIN routing, NM) and P3 (SOME/IP proxy, time sync) | none (E2E protection only) | `IF-ZC-GATEWAY-001`..`IF-ZC-GATEWAY-007` | [SWC-ZC-GATEWAY](swcs/SWC-ZC-GATEWAY.md#2-ports-and-interfaces) |
| SWC-ZC-IO | P1 (I/O abstraction, LIN master) | P2 (safety drive monitoring for anti-pinch/wiper path) | `IF-ZC-IO-001`..`IF-ZC-IO-008` | [SWC-ZC-IO](swcs/SWC-ZC-IO.md#2-ports-and-interfaces) |
| SWC-ZC-UPDATE | P3 (UCM, campaigns, rollback) | none (update preconditions and power hold enforced with P1/P2) | `IF-ZC-UPDATE-001`..`IF-ZC-UPDATE-007` | [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md#2-ports-and-interfaces) |

**Cross-SWC interfaces used on this page**

| Interface ID | Producer -> consumer | Transport (illustrative) | Rate / deadline | Protection |
|---|---|---|---|---|
| IF-ZC-POWER-004 `ZonePowerMode`, `LoadShedLevel` | SWC-ZC-POWER -> SWC-ZC-IO, SWC-ZC-GATEWAY, SWC-ZC-UPDATE | RTE sender-receiver in P1; bounded shared memory to P3 | On change plus 100 ms cyclic; consumers time out after 500 ms | Plausibility range check; default to SLEEP_PREP/off |
| IF-ZC-POWER-005 `LoadEnableReq` | SWC-ZC-IO -> SWC-ZC-POWER | RTE sender-receiver | Event plus 100 ms cyclic; request timeout 300 ms | Per-channel validity and priority class |
| IF-ZC-POWER-002 `EfuseChannelCtrl`, `EfuseChannelStatus` | SWC-ZC-POWER -> eFuse driver / ADC | SPI + ADC/PWM (IoHwAb) | Control 20 ms; monitoring 10 ms | Range check, plausibility, hardware trip independent |
| IF-ZC-GATEWAY-004 `RoutedSignal` | SWC-ZC-GATEWAY -> SWC-ZC-IO and local consumers | RTE sender-receiver | 10-20 ms | E2E where safety-related |
| IF-ZC-GATEWAY-001 `CanFdFrame` | CanIf/CanTp -> SWC-ZC-GATEWAY | AUTOSAR COM stack | Event / 10 ms main function | E2E check in gateway for protected signals |
| IF-ZC-GATEWAY-002 `SomeIpMessage` | ara::com / SOME/IP stack -> SWC-ZC-GATEWAY | Ethernet (Adaptive) | Event | Service authorization and firewall verdict |
| IF-ZC-GATEWAY-003 `DoipPdu` | DoIP stack -> SWC-ZC-GATEWAY | Ethernet (TCP/UDP) | Event | Address/session allowlist, firewall |
| IF-ZC-IO-004 `LinMasterFrame` | SWC-ZC-IO -> LinIf/Lin driver | LIN | 10-50 ms schedule (illustrative) | Frame timeout, checksum, range |
| IF-ZC-IO-006 `IoFaultStatus` | SWC-ZC-IO -> Dem, SWC-ZC-POWER | RTE | Event plus 100 ms cyclic | Debounce and snapshot |
| IF-ZC-UPDATE-003 `UpdateStatus` | SWC-ZC-UPDATE -> central OTA master/HPC | Ethernet (SOME/IP or service) | Event plus 1 s progress | Authenticated channel, monotonic campaign ID |
| IF-ZC-UPDATE-006 `PowerModeHoldReq` | SWC-ZC-UPDATE -> SWC-ZC-POWER | RTE / shared memory | Event; renewed every 1 s while active | Expiry releases the hold |

Complete port definitions, data types and `IF-ZC-*` records are in the four SWC pages. The gateway routing diagram is in [SWC-ZC-GATEWAY section 3](swcs/SWC-ZC-GATEWAY.md#3-internal-behaviour-and-state-machine); the OTA update sequence diagram is in [SWC-ZC-UPDATE section 4](swcs/SWC-ZC-UPDATE.md#4-sequence-diagram).

## 5. Inter-Partition Communication and Data Paths

- **Within a partition:** Classic SWCs communicate through the AUTOSAR RTE (sender-receiver and client-server ports); Adaptive SWCs use `ara::com` services and processes.
- **Between P1 and P2 (safety):** a static shared-memory channel (or internal IPC in the dual-domain variant) with single-writer regions. Safety-relevant values carry an E2E header (DataID, counter, CRC per [AUTOSAR FO PRS E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf), accessed 2026-12-25) and are re-checked in P2. P2 never reads P1 memory directly; it receives copies through the bounded channel and validates them.
- **Between P1 and P3 (gateway):** CAN FD/LIN signals and SOME/IP events are exchanged through a bounded shared-memory queue with explicit message framing; the Adaptive side serialises/deserialises SOME/IP payloads ([AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf), accessed 2026-12-25).
- **Security services:** P4 receives security events and policy queries from P1/P3 and returns verdicts; bulk data stays in the requesting partition. Keys never leave the HSM.
- **No shared writable memory across partitions**, no dynamic memory allocation in P2, and no cross-partition blocking calls on the safety path.

```mermaid
flowchart LR
    CAN["CAN FD frame from body bus"] --> GWQ["P1 SWC-ZC-GATEWAY routing and E2E check"]
    GWQ -->|"bounded shared memory queue"| GWA["P3 SWC-ZC-GATEWAY SOME/IP proxy"]
    GWA -->|"SOME/IP event"| HPC["Central HPC service"]
    SW["Hardwired switch input"] --> IOQ["P1 SWC-ZC-IO debounce"]
    IOQ -->|"validated signal via RTE"| GWQ
    IOQ -->|"LoadEnableReq"| PWQ["P1 SWC-ZC-POWER power mode and load shed"]
    PWQ <-->|"E2E protected channel"| PWS["P2 SWC-ZC-POWER safety protection"]
    PWS -->|"enable and inhibit"| EF["eFuse hardware"]
    EF -.->|"current, voltage, temperature"| PWS
    UPD["P3 SWC-ZC-UPDATE UCM"] -->|"verified package via HSM"| BL["Bootloader and A/B flash"]
```

## 6. Timing, Scheduling, and Freedom from Interference

### 6.1 Timing budget (illustrative)

| Path / task | Period or trigger | End-to-end budget (illustrative) | Source / note |
|---|---|---|---|
| Hardwired input sampling and debounce (P1) | 10 ms task, 20 ms debounce | State change published within 50 ms | `REQ-ZC-IO-001`; engineering assumption |
| PWM/current feedback and drive monitoring (P2) | 10 ms task (faster hardware comparator for eFuse) | Fault reaction within 100 ms; hardware trip below 1 ms | `REQ-ZC-IO-003`, `REQ-ZC-POWER-005`; illustrative |
| CAN FD signal routing, CAN-to-CAN (P1) | 5 ms fast routing task | Forwarded within 20 ms | `REQ-ZC-GATEWAY-001`; engineering assumption |
| CAN FD to SOME/IP event (P1 -> P3 -> HPC) | 20 ms mapping task | Within 100 ms end to end | `REQ-ZC-GATEWAY-002`; engineering assumption |
| LIN master frame cycle | 10-50 ms schedule | Frame timeout after 3 missed frames | `REQ-ZC-IO-004`; illustrative |
| Diagnostic routing DoIP -> CAN FD/LIN | Event | Routing overhead at most 10 ms per direction, P2 timing preserved | `REQ-ZC-GATEWAY-004`; engineering assumption |
| Zone power-mode transition | Event | At most 200 ms | `REQ-BODY-SYS-001` (illustrative in the catalogue) |
| Wake to network-ready (P1) | Wake event | At most 100 ms | `REQ-BODY-SYS-003` (illustrative in the catalogue) |
| Sleep entry (P1) | 5 s NM no-communication | At most 1 s after condition | `REQ-BODY-SYS-002` (illustrative in the catalogue) |
| Time synchronization (gPTP) | Sync interval per network config | Not safety-rated; timestamp status reported | `REQ-ZC-GATEWAY-005`; [IEEE 802.1AS-2020](https://standards.ieee.org/ieee/802.1AS/7134/) |
| Update download/verify/activate (P3) | Event | Not real-time; bounded by power hold and battery preconditions | `REQ-ZC-UPDATE-001` |

The hypervisor uses a static schedule (illustrative): P2 receives a guaranteed time window on its dedicated core or a fixed slice in every 1 ms minor cycle; P1 runs on another core with higher priority than P3; P3 and P4 share remaining cores under CPU quotas. Exact windows are set by the timing analysis, not by this handbook.

### 6.2 Freedom from interference (ISO 26262-6 Annex D channels)

The FFI argument must cover each interference channel separately; a memory-protection test says nothing about CPU starvation, and a response-time bound says nothing about stale data ([ISO 26262 Academy - FFI](https://iso26262.academy/features/concepts/freedom-from-interference), accessed 2026-12-25; [hypervisors and mixed-criticality, section 4](../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md)).

| Interference channel | Threat from QM partitions (P1/P3/P4) to P2 | Mechanism in the ZCU (illustrative) | Evidence to produce |
|---|---|---|---|
| **Memory (spatial)** | Wild pointer, buffer overflow, rogue DMA from Ethernet or HSM-adjacent drivers overwriting P2 memory | Hypervisor stage-2 MMU for P3/P4; MPU regions for Classic OS-Applications; SMMU/IOMMU for DMA-capable Ethernet and crypto masters; P2 memory and peripherals mapped only in P2 | Memory-map review, MPU/MMU/SMMU configuration audit, fault-injection tests showing traps, DMA containment test |
| **Timing and execution (temporal)** | A QM VM or task hogging a core, interrupt storm from Ethernet/CAN, blocking a shared resource, cache/memory-bandwidth contention delaying the 10 ms P2 monitor | Dedicated safety core(s) or static time window; interrupt affinity and rate limiting; priority ceiling; no spinlocks shared with P2; WdgM deadline supervision in P2 and external window watchdog in PMIC | Worst-case response-time analysis at highest QM load, timing fault injection, deadline-monitor test, load test on shared memory/caches |
| **Exchange of information (communication)** | Corrupted, stale, replayed or missing values in shared-memory channels; P1 passing invalid mode or load requests | Single-writer bounded queues; sequence counter and length checks; E2E (DataID, counter, CRC) on safety values; plausibility range checks; timeouts with safe defaults in P2 | Interface control document, channel access review, E2E fault-injection tests, fuzz/penetration tests of shared channels |

**Dependent failures and shared resources.** The hypervisor (where used), safety MCU/SoC, PMIC/SBC, clock sources, HSM, shared memory controller and the eFuse SPI bus are shared across partitions or safety elements. They are potential common causes and belong in the dependent failure analysis (DFA, ISO 26262-9) and in the hypervisor/safety-MCU assumptions of use. Mitigations (illustrative): external window watchdog in the PMIC independent of the hypervisor; P2 hardware comparator path in the eFuse array independent of SPI; HSM failure never blocks P2 safe state (P2 can inhibit eFuses through a dedicated GPIO path without HSM); clock/voltage monitors with reset to safe state; boot-time and periodic BIST. Security partition failure must degrade to "update and protected diagnostics disabled", not to loss of safety functions.

**Configuration rules (illustrative).** No dynamic memory allocation in P2; no direct hardware access from P3 to safety peripherals (eFuse control, motor drivers, watchdog); static configuration tables with CRC; only the P2 safety element may write the eFuse inhibit pin; P1/P3 requests reach P2 only through E2E-protected channels. These rules are the basis of the FFI evidence and are verified by configuration review and fault injection.

## 7. Startup and Shutdown Sequences

### 7.1 Startup (boot) sequence

```mermaid
sequenceDiagram
    participant PMIC as PMIC and SBC
    participant HSM as HSM
    participant BL as Bootloader
    participant HYP as Hypervisor or safety MCU boot
    participant SAFE as P2 safety partition
    participant QM as P1 Classic body QM
    participant AP as P3 Adaptive partition
    participant SEC as P4 security partition
    PMIC->>HSM: rails good and reset released
    HSM->>HSM: verify bootloader, hypervisor and partition signatures
    HSM-->>BL: boot authorized
    BL->>HYP: start hypervisor or safety MCU software
    HYP->>SAFE: start safety partition first
    SAFE->>SAFE: BIST, clock and voltage check, eFuse safe state
    SAFE->>QM: enable Classic QM partition
    QM->>QM: restore NvM configuration and start CAN FD and LIN
    QM-->>SAFE: network ready heartbeat
    HYP->>SEC: start security services
    HYP->>AP: start Adaptive partition when enabled
    AP->>AP: start SOME/IP, time sync and UCM services
```

| Boot stage | Responsibility | Illustrative budget |
|---|---|---|
| Reset release to HSM boot authorization | HSM verifies bootloader + hypervisor / safety software | 30 ms |
| P2 safety partition start and self-test | BIST, clock/voltage monitor, eFuse safe state, WdgM start | 40 ms |
| P1 Classic body QM start | NvM restore, COM/CanIf/LinIf start, network ready | 60 ms (total wake to network-ready at most 100 ms per `REQ-BODY-SYS-003`) |
| P4 security services | IDPS and policy services ready | 300 ms |
| P3 Adaptive partition | OS, SOME/IP, time sync, UCM | 1.5-2 s |

The exact split is an engineering assumption; the binding requirement is that the Classic partition answers network commands within 100 ms (illustrative, `REQ-BODY-SYS-003`) and that secure boot verification precedes any application execution (`REQ-BODY-SYS-018`). The Adaptive partition and service discovery start later and must not gate body wake functions.

### 7.2 Shutdown sequence

1. **Power-mode request OFF** received by SWC-ZC-POWER (or local loss of KL15 with no retained-power request).
2. **Update veto check:** SWC-ZC-UPDATE confirms that no activation is in progress; if a power hold is active, shutdown is deferred until the hold is released or expires (see [SWC-ZC-UPDATE](swcs/SWC-ZC-UPDATE.md)).
3. **Load shedding:** SWC-ZC-IO stops PWM drives and parks motors (wiper park position, seat stop); eFuse groups are switched off in reverse priority order, comfort loads first, safety lighting after the fade/park sequence (illustrative 200 ms total).
4. **Network:** SWC-ZC-GATEWAY stops routing, sends network-management sleep requests and waits for NM timers.
5. **NvM and logs:** SWC-ZC-POWER stores channel states and DTC snapshots; SWC-ZC-UPDATE commits update logs; partitions acknowledge.
6. **Partition shutdown:** P3 Adaptive stops, then P1, then P2 enters its safe state (eFuses inhibited, watchdog put to sleep); EcuM requests PMIC power-off.

Failure of any shutdown step is handled by timeout in P2/P1: eFuse hardware default is off, and the PMIC removes rails after the global shutdown timeout (illustrative 2 s).

## 8. Safety and Security Mechanisms

| Mechanism | Purpose | Owner | Related requirement |
|---|---|---|---|
| Hardware eFuse current limit and thermal shutdown | Independent protection of zone feeders; second ASIL decomposition element | eFuse hardware | `REQ-ZC-POWER-005` |
| P2 software current/voltage/temperature monitor | Detects and latches faults, reports DTC, drives safe state | P2 safety element | `REQ-ZC-POWER-005`, `REQ-ZC-POWER-009` |
| Lockstep cores, clock/voltage monitors, BIST | Detect hardware faults in the safety compute domain | Safety MCU + P2 | `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` |
| WdgM + external window watchdog in PMIC | Detect timing/execution faults; reset to safe state | P2 + PMIC | `REQ-BODY-SYS-026` |
| Hypervisor stage-2 MMU and SMMU; MPU OS-Applications | Spatial isolation between partitions and DMA masters | Hypervisor / AUTOSAR OS | `REQ-BODY-SYS-026` |
| Static time schedule and interrupt affinity | Temporal isolation of P2 from QM load | Hypervisor / OS | `REQ-BODY-SYS-026` |
| E2E protection on safety signals (CAN FD, LIN, SOME/IP, shared memory) | Detect corruption, repetition, loss, delay, masquerade across boundaries | SWC-ZC-GATEWAY, SWC-ZC-IO, SWC-ZC-POWER | `REQ-BODY-SYS-021`, `REQ-ZC-GATEWAY-003` |
| Secure boot chain and anti-rollback | Only authenticated software executes; no downgrade | HSM + bootloader | `REQ-BODY-SYS-018` |
| Key storage and crypto inside HSM/SHE | Protect keys, SecOC and update signature verification | HSM | `REQ-BODY-SYS-018`, `REQ-ZC-UPDATE-003` |
| Secure diagnostics (0x27/0x29), gateway firewall, rate limits | Limit external attack surface and diagnostic misuse | SWC-ZC-GATEWAY, Dcm, P4 | `REQ-BODY-SYS-014`, `REQ-BODY-SYS-016`, `REQ-ZC-GATEWAY-008` |
| A/B banks with swap marker and trial boot | Power-fail-safe update and rollback | Bootloader + SWC-ZC-UPDATE | `REQ-BODY-SYS-030`, `REQ-ZC-UPDATE-004` |
| Security event and audit logging | Detection and forensics evidence | P4, SWC-ZC-UPDATE | `REQ-ZC-UPDATE-009`, `REQ-BODY-SYS-016` |

Security regulation context: the cybersecurity lifecycle follows ISO/SAE 21434:2021 and the UNECE R155 cybersecurity management system ([ISO/SAE 21434](https://www.iso.org/standard/70918.html); [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), accessed 2026-12-25); software updates follow UNECE R156 and ISO 24089:2023 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

## 9. Open Questions and References

### Open questions

- Single-SoC hypervisor versus dual-domain safety MCU + application SoC: cost, power, thermal and safety-case impact are not compared with measured data here.
- Hypervisor selection and certification evidence (safety manual assumptions of use, SMMU coverage of every DMA-capable master).
- Exact time-partition schedule and WCET budgets require the real task set, compiler and hardware; all values on this page are illustrative.
- Whether P4 security services run in a separate VM or as hardened processes inside the Adaptive partition on the lean variant.
- How gPTP time is distributed to the Classic partition (EthTSyn/StbM) and what timestamp accuracy is required for diagnostics and security logs.
- Whether the ZCU hosts co-located body function logic (virtualized BCM) or forwards all body strategy to the central HPC; this changes P1 load and the safety scope of the I/O mapping.

### References

1. [AUTOSAR Classic Platform](https://www.autosar.org/standards/classic-platform/) - accessed 2026-12-25.
2. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25.
3. [AUTOSAR CP R25-11 - Specification of ECU State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_ECUStateManager.pdf) - accessed 2026-12-25.
4. [AUTOSAR CP R25-11 - Specification of Watchdog Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_WatchdogManager.pdf) - accessed 2026-12-25.
5. [AUTOSAR CP R25-11 - Specification of CAN State Manager](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANStateManager.pdf) - accessed 2026-12-25.
6. [AUTOSAR CP R25-11 - Specification of CAN Network Management](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_CANNetworkManagement.pdf) - accessed 2026-12-25.
7. [AUTOSAR CP R25-11 - Specification of LIN Driver](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_LINDriver.pdf) - accessed 2026-12-25.
8. [AUTOSAR FO PRS SOME/IP Protocol R25-11](https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_PRS_SOMEIPProtocol.pdf) - accessed 2026-12-25.
9. [AUTOSAR FO PRS E2E Protocol R22-11](https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf) - accessed 2026-12-25.
10. [AUTOSAR FO PRS Time Synchronization Protocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_TimeSyncProtocol.pdf) - accessed 2026-12-25.
11. [AUTOSAR AP R25-11 - Specification of Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
12. [AUTOSAR AP R25-11 - Specification of State Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) - accessed 2026-12-25.
13. [ISO 26262 package (all parts)](https://www.iso.org/publication/PUB200262.html); [ISO 26262-1:2018](https://www.iso.org/standard/68383.html); [ISO 26262-6:2018](https://www.iso.org/standard/68388.html) - accessed 2026-12-25.
14. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
15. [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security); [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
16. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
17. [IEEE 802.1AS-2020 - Timing and Synchronization](https://standards.ieee.org/ieee/802.1AS/7134/) - accessed 2026-12-25.
18. [ISO 11898-2:2016 - CAN physical layer](https://www.iso.org/standard/67244.html); [ISO 17987-1:2025 - LIN Part 1](https://www.iso.org/standard/85125.html) - accessed 2026-12-25.
19. [ISO 26262 Academy - Freedom from Interference](https://iso26262.academy/features/concepts/freedom-from-interference) - accessed 2026-12-25.
20. [ISO 26262 Academy - Hypervisors and mixed-criticality](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality) - accessed 2026-12-25.
21. [QNX Hypervisor for Safety](https://qnx.software/en/software/products-and-solutions/qnx-hypervisor-and-hypervisor-for-safety) - accessed 2026-12-25.
22. [OpenSynergy COQOS](https://opensynergy.com/coqos-virtual-platform) - accessed 2026-12-25.
23. [Green Hills INTEGRITY Virtualization](https://www.ghs.com/products/rtos/integrity_virtualization.html) - accessed 2026-12-25.
