# ECU-NW-BGW Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-bgw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-bgw.md).

## 1. ECU Working Concept, Placement and Envelope

### 1.1 Working concept (SYS.1 / SYS.2)

`ECU-NW-BGW` is the **service-oriented discovery and cross-middleware arbitration vECU** of the SDV backbone. It arbitrates SOME/IP Service Discovery (`OfferService`, `SubscribeEvent`, eventgroups) and DDS participant discovery between `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-CGW` and service clients on zone uplinks, and — where variant configuration requires interoperability — performs an **allowlisted SOME/IP ↔ DDS service bridge**. Its governing rule is *standard-boundary honesty*: AUTOSAR R24-11 separately standardises SOME/IP-SD and DDS Service Discovery Protocol, but defines **no standard cross-protocol bridge service**, so the bridge is an OEM/Tier-1 integration *(assumption)* requiring conformance, latency, QoS-mapping and security-boundary verification ([web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.4, §6 G6).

Four cooperating software components realise the working concept:

| SWC ID | Name | Primary standards | Safety / security target *(illustrative)* |
|---|---|---|---|
| `SWC-NW-BGW-SD` | SOME/IP-SD Arbitration & Offer Allowlist | AUTOSAR FO R24-11 SOME/IP-SD, AP `ara::com` | ASIL-B / SEC |
| `SWC-NW-BGW-DDS` | DDS Participant Discovery & QoS Compatibility | AUTOSAR AP R24-11 DDS Protocols, DDS Security Integration TR | ASIL-B / SEC |
| `SWC-NW-BGW-MAP` | OEM SOME/IP ↔ DDS Service Mapping Bridge | OEM integration *(assumption)*, SOME/IP big-endian, DDS XTypes/CDR | ASIL-B *(assumption)* / TLS + E2E |
| `SWC-NW-BGW-HEALTH` | Endpoint Liveness, Auth & Security Event Reporting | AUTOSAR AP R24-11 IdsM, StbM, TLS 1.3 | ASIL-B / SEC |

Operating principle: on authenticated wake (`UC-BGW-001`, traced to `UC-NW-001` and `UC-NW-009`), the gateway loads its signed service allowlist from HSM-backed storage and enables discovery on authorised service VLANs. `SWC-NW-BGW-SD` validates every `OfferService`, `SubscribeEvent` and eventgroup against the allowlist and service-instance map; `SWC-NW-BGW-DDS` validates DDS participants, domain/QoS compatibility and DDS Security credentials; `SWC-NW-BGW-MAP` maps only explicitly paired SOME/IP service-events and DDS topics with byte-order/payload transformation and E2E boundary supervision; `SWC-NW-BGW-HEALTH` monitors liveness, enforces `0x29` Authentication for allowlist writes, and emits StbM-timestamped SEv/QSEv to `ECU-NW-FW` IdsM. On unlisted offer, QoS incompatibility, liveness timeout or TLS auth failure, the affected endpoint is quarantined and a safe service-absence flag is published; safety-critical vehicle control stays on local G1/G4 paths and never depends on service bridging.

```mermaid
flowchart LR
  CP["AUTOSAR CP zones and ECU-NW-CGW SOME-IP"]
  AP["HPC-CENTRAL HPC-ADAS HPC-COCKPIT ara-com"]
  BGW["ECU-NW-BGW service discovery and bridge"]
  FW["ECU-NW-FW MACsec ACL and IdsM"]
  SW["ECU-NW-SW TSN backbone"]
  SAFE["G1 G4 local safety islands"]
  CP -->|"SOME-IP SD OfferService SubscribeEvent"| SW
  AP -->|"SOME-IP or DDS participants"| SW
  SW --> FW
  FW -->|"Allowlisted service VLANs"| BGW
  BGW -->|"Validated offers subscriptions and DDS topics"| FW
  BGW -->|"Service health and absence flags"| AP
  CP -->|"Supervision only not actuator loop"| SAFE
  BGW -->|"StbM stamped SEv"| FW
```

Traces `DOM-NW-001`, `SYS1-NW-001`, `UC-NW-009`, `REQ-NW-IF-002`, `REQ-NW-SEC-004`.

### 1.2 Placement gate decision G1–G5

Placement gates follow [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) §4 and [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §1. `ECU-NW-BGW` resolves to **G3 (`HPC` virtual partition)** with G4 health-supervision support and a strict G1 boundary.

| Gate | Criterion | Application to `ECU-NW-BGW` |
|---|---|---|
| `G1` | ASIL-D, FTTI < 20 ms *(illustrative)*, fail-safe actuator loop | **Boundary only.** No actuator algorithm or direct control path traverses the service bridge. |
| `G2` | Regional I/O, LIN/CAN FD rim, local power switching | Served by `ZCU-*`; BGW sees only service-level representations. |
| `G3` | Cross-zone fusion, service discovery, middleware arbitration | **Primary.** SOME/IP-SD and DDS discovery, allowlist and OEM mapping execute in an `HPC-CENTRAL` partition. |
| `G4` | Safety redundancy / variant portability | **Supporting.** Signed allowlist with LKG, endpoint health and service-absence flags; no ASIL-D timebase authority. |
| `G5` | Legacy certified black-box algorithm | **Boundary only.** Legacy services are exposed via allowlisted SOME/IP wrappers at `ECU-NW-CGW`. |

```mermaid
flowchart TD
  START["New service or middleware domain"]
  G1{"ASIL-D actuator loop under 20 ms"}
  G2{"Regional rim I-O"}
  G3{"Service discovery or cross middleware path"}
  G4{"Redundancy and variant portability"}
  G5{"Legacy certified black box"}
  EDGE["G1 keep on local safety island"]
  ZONE["G2 allocate to ZCU"]
  BGW["G3 arbitrate at ECU-NW-BGW HPC partition"]
  SEC["G5 wrap via secured CGW allowlist"]
  START --> G1
  G1 -->|"Yes"| EDGE
  G1 -->|"No"| G2
  G2 -->|"Yes"| ZONE
  G2 -->|"No"| G3
  G3 -->|"Yes"| G4
  G4 -->|"Yes or No"| BGW
  G3 -->|"No"| G5
  G5 -->|"Yes"| SEC
```

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation | Evidence / status |
|---|---|---|
| Host | `HPC-CENTRAL` hardened virtual partition (vECU), HSM-backed configuration | Catalogue §8; [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md) §8 |
| SoC class | HPC application processor partition with `ara::com` SOME/IP + DDS bindings, TLS/HSM crypto acceleration, hypervisor isolation from QM guests; host `HPC-CENTRAL` dual SoC + safety MCU class | AUTOSAR AP R24-11 Release Overview; [web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.2 *(illustrative partition)* |
| OS / stack | AUTOSAR AP R24-11 `ara::com` (SOME/IP, SOME/IP-SD, DDS protocols), DDS Security Integration TR, `ara::crypto`, StbM, IdsM, UCM/Dcm/Dem | AUTOSAR AP R24-11, accessed 2026-12-26 |
| Bus / PHY | 100/1000BASE-T1 service VLANs over `ECU-NW-SW`, TLS 1.3 on external/cross-domain bridges *(assumption)*, MACsec link protection via `ECU-NW-FW` | IEEE 802.3bw/bp; ISO/SAE 21434 TARA |
| Electrical / power | Shares `HPC-CENTRAL` 25–45 W active envelope *(illustrative)*; vECU partition allocation <= 3–6 W *(illustrative)*; <= 30 mA whole-vehicle parked target *(illustrative)* | `REQ-NW-ENV-001`, `REQ-NW-ENV-002`; *(illustrative)* |
| Thermal / memory | Partition CPU <= 25 %, ECC DDR budget <= 256 MB *(illustrative)*; inherits `HPC-CENTRAL` cold plate and FFI budget | `HWE-SDV-003`; *(illustrative)* |

### 1.4 Variant applicability

| Variant | Applicability of `ECU-NW-BGW` |
|---|---|
| `VAR-CEV-001` (battery electric) | SOME/IP-SD arbitration plus DDS participant bridge for `HPC-ADAS` fusion services; TLS bridge enabled; signed service allowlist. |
| `VAR-PSUV-001` (premium ICE / PHEV) | Full discovery arbitration; SOME/IP-only service plane for powertrain/body with optional DDS bridging for ADAS *(assumption)*. |
| `VAR-CVAN-001` (commercial van) | SOME/IP-SD arbitration only; SOME/IP ↔ DDS bridge disabled *(assumption)*; reduced service catalogue and fleet-service VLAN. |

All variants share one signed service-allowlist schema and one service-absence safe-state convention; variants select parameter sets at boot from the active A/B slot with last-known-good fallback (`REQ-BGW-CFG-001`).

---
