# HPC-CENTRAL Working Concept

> Canonical package generated from 01d dossier. Source of truth: [hpc-central.md](../../book/01d-domain-ecu-vmodel/ecus/hpc-central.md).

## 1. Working Concept, Placement Gates and Envelope

### 1.1 ECU working concept

`HPC-CENTRAL` is the vehicle-wide orchestration and transport host, positioned between the four zonal controllers (`ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`) and the two upper HPCs (`HPC-ADAS`, `HPC-COCKPIT`). It does **not** close time-critical actuator loops. Governing rule: **determinism before consolidation** — G1 ASIL-D loops remain on local edge ECUs or safety islands, while `HPC-CENTRAL` owns cross-zone optimisation, power/energy/thermal arbitration, vehicle-state distribution, diagnostics routing, OTA campaign control and allowlisted service brokering.

The ECU is physically a dual high-performance compute SoC plus an independent safety MCU with ECC DDR, A/B UFS/eMMC storage, dual 1000BASE-T1 PHYs, an HSM and a liquid cold plate, per the [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). Virtualised AP machines host the following catalogue vECUs: `ECU-NW-CGW`, `ECU-NW-FW`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG`, `ECU-EN-PWR`, `ECU-EN-ISO15118`, `ECU-EN-TSUP`, `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-SY-UCM`, `ECU-SY-DCM`, `ECU-SY-PKI`, `ECU-SY-BOOT`, plus shared hosts `ECU-PT-TMS`, `ECU-IF-TEL` and `ECU-SY-HSM` (also on `ZCU-*`). Its safety supervisor cooperates with `ECU-SY-SAFE` and the zone safety islands; ASIL-D mode supervision is decomposed across sufficiently independent elements per ISO 26262-9 Clause 5, while the safety goal itself is never decomposed.

```mermaid
flowchart TD
    VEH["Vehicle intent, driver request, OEM backend, workshop tester"]
    ZCU["ZCU-FL FR RL RR with safety islands and rim I/O"]
    SAF["ECU-SY-SAFE independent supervisor"]
    HPC["HPC-CENTRAL dual compute SoC plus safety MCU"]
    ADP["HPC-ADAS fusion and planning"]
    CKP["HPC-COCKPIT HMI and warning overlay"]
    HYP["SWC-HPC-HYP-PRM hypervisor and partition manager"]
    ORCH["SWC-HPC-VSTATE-ORCH vehicle state and energy orchestration"]
    UCM["SWC-HPC-UCM-BROKER UCM campaign and service broker"]
    SUP["Safety MCU supervisor and heartbeat watchdog"]
    EDGE["G1 local ASIL-D actuator loops: brake, steer, HV"]
    VEH -->|"SOME/IP, DoIP, TLS 1.3"| HPC
    ZCU -->|"ZoneHeartbeat, CAN FD S2S, 1000BASE-T1"| HPC
    HPC -->|"Arbitrated power mode, thermal demand, rim commands"| ZCU
    HPC <-->|"Vehicle state, time sync status, service offers"| ADP
    HPC <-->|"HMI state, tell-tale and warning requests"| CKP
    HPC -->|"Heartbeat and mode digest"| SAF
    SAF -->|"Safe-state assertion on loss"| EDGE
    HYP --> ORCH
    HYP --> UCM
    HYP --> SUP
    SUP -->|"Independent reset and FFI enforcement"| HYP
    HPC --> HYP
```

**Diagram trace:** `DOM-SDV-001`, `DOM-SDV-003`, `SYS1-SDV-001`, `SYS2-SDV-003`, `SF-SDV-001`, `HWE-SDV-003`, `REQ-NW-FR-004`.

### 1.2 Placement gate decisions G1–G5

| Gate | Criterion (D7 baseline) | `HPC-CENTRAL` decision | Rationale and trace |
|---|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Exclude** direct actuation; transport supervision only | Brake, steering, airbag, HV contactor and propulsion inhibition stay on local edge ECUs with independent power and clock; `REQ-NW-SF-001`, `SF-SDV-001` |
| `G2` | Regional I/O, LIN/CAN FD rim buses, high channel count, local power switching | **Exclude** physical I/O | `ZCU-FL/FR/RL/RR` own rim buses and eFuse rails; `HPC-CENTRAL` consumes aggregated zone state via `ECU-ZC-REF` S2S translation |
| `G3` | Cross-zone fusion, optimisation, OTA campaign, PKI, cloud, diagnostics orchestration | **Place** primary execution here | Power-mode/energy/thermal arbitration, VHM aggregation, `ara::ucm`/`ara::vucm` campaign, DoIP/UDS routing, service broker; `ALG-SDV-003`, `NFR-SDV-004` |
| `G4` | Safety redundancy or OEM variant portability required | **Shared** primary plus independent supervisor | ASIL B(D) + ASIL B(D) or ASIL D(D) + QM(D) decomposition *(illustrative; subject to DFA)* across `HPC-CENTRAL` safety MCU and `ECU-SY-SAFE`; ISO 26262-9:2018 Clause 5 |
| `G5` | Legacy certified black-box algorithm | **Integrate through secured gateway**, do not port | Retain dedicated ECU and bridge through `ECU-NW-CGW` / `ECU-NW-FW` allowlist |

### 1.3 Host, SoC class, software stack and power/thermal envelope

| Attribute | Engineering baseline | Marking / basis |
|---|---|---|
| Compute host | Dual high-performance compute SoC in independent power/clock domains, plus lockstep-capable safety MCU *(assumption)* | [canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `HPC-CENTRAL` row |
| Memory and storage | ECC-protected LPDDR5-class DRAM 16–32 GiB *(illustrative)*; A/B UFS/eMMC 128–256 GiB *(illustrative)*; HSM-backed key store | Partition memory budgeting per hypervisor; *(illustrative)* capacities |
| Networking | 2 x 1000BASE-T1 to redundant TSN planes A/B *(assumption)*; CAN FD via `ZCU-*` gateway; DoIP on OBD path via `ECU-NW-DIAG` | D7 baseline §8 and `NET-TOPO-012`, `NET-TOPO-014` |
| Virtualisation and OS | Type-1 hypervisor with fixed CPU/memory/IO partitioning; AP guest restricted to POSIX PSE51; safety RTOS on safety MCU *(assumption)* | AUTOSAR AP R24-11 [Platform Design](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf) — accessed 2026-12-26 |
| AP functional clusters | `ara::com` (SOME/IP, SD, DDS binding, S2S, IEEE 1722), `ara::exec`, `ara::sm`, `ara::iam`, `ara::log`, `ara::diag`, `ara::ucm`, `ara::vucm`, `ara::phm` | AUTOSAR AP R24-11 [Release Overview](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_TR_ReleaseOverview.pdf) — accessed 2026-12-26 |
| Classic island | AUTOSAR CP on safety MCU for CP PDU routing, `Dcm`/`Dem`, watchdog and safe-state driver *(assumption)* | D7 baseline §8 |
| Security stack | HSM secure boot, MACsec + MKA on Ethernet (IEEE 802.1AE / 802.1X-2020), SecOC on legacy CAN FD, TLS 1.3 to backend, X.509 PKI | AUTOSAR AP R24-11 [MACsec guideline](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_MACsec.pdf) — accessed 2026-12-26 |
| Power envelope | Nominal 12 V supply; active 55–90 W dual-SoC peak *(illustrative)*; sleep-with-stay-alive < 5 W *(illustrative)*; cold-crank ride-through per LV 124 *(assumption)* | *(illustrative)* / *(assumption)*; LV 124 referenced in protocol §2 |
| Thermal envelope | Liquid cold plate; junction limit 105 C *(assumption)*; throttle at 95 C case *(illustrative)*; sustained derate of QM VMs before safety MCU impact | *(assumption)* / *(illustrative)*; no vendor datasheet cited |

### 1.4 Variant applicability

| Variant | Applicability of `HPC-CENTRAL` | Configuration delta |
|---|---|---|
| `VAR-CEV-001` (battery electric) | Full function set | `ECU-EN-ISO15118`, `ECU-EN-TSUP`, `ECU-EN-PWR`, active thermal pumping demand; high-voltage interlock supervision via `ECU-SY-SAFE` *(assumption)* |
| `VAR-PSUV-001` (premium SUV) | Full function set plus comfort feature orchestration | Extended zone state, audio/HMI feature arbitration with `HPC-COCKPIT`, optional dual cold-plate loop *(assumption)* |
| `VAR-CVAN-001` (commercial van) | Reduced feature set, same safety envelope | ISO 15118 and rear-seat features disabled; extended duty-cycle thermal calibration and fleet VHM upload profile *(assumption)* |

---
