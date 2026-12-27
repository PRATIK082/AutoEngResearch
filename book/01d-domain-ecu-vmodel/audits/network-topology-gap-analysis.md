# Network Topology Gap Analysis — `NET-TOPO-001..017` versus 2026 SDV Production Reality

**Level:** SYS.2 / network-layer cross-check audit  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Agent:** A31  
**Baseline:** [topology-catalogue.md](../../03b-networks/topology-catalogue.md) (`NET-TOPO-001..017`), [network layer README](../../03b-networks/README.md), [variant topology index](../../03b-networks/variant-topologies/README.md), [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md), [D7 domain derivation](../domains/07-zonal-gateways-and-hpc.md)  
**Addenda:** [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md) (`NET-TOPO-018..031`)  
**Parent:** [audits/README.md](./README.md) · [01d domain V-model README](../README.md) · [ADR-006](../../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md)  
**Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md](../../../docs/AGENT_BRIEF_ECU_VCYCLE_COMPLETION.md)  
**Evidence date:** 2026-12-26 · **Status:** audit report; no existing baseline file modified  

---

## 1. Scope, Baseline and Method

This audit cross-checks the existing reusable network topology IDs (`NET-TOPO-001` to `NET-TOPO-016`, 16 defined rows in [topology-catalogue.md](../../03b-networks/topology-catalogue.md) sections 2-4; the task brief enumerates `NET-TOPO-001..017` as 17 IDs, so the missing `NET-TOPO-017` allocation is itself recorded as `GAP-26` below) against 2026 production and upcoming SDV network design. It covers **missing topologies, incorrect or stale claims, gateway and translation paths, timing/load budgets, and concrete failure points**. Every finding carries a concrete fix recommendation; the 14 new IDs `NET-TOPO-018..031` are defined in [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md).

Method:

1. **Edition check** of every normative standard cited in [topology-catalogue.md](../../03b-networks/topology-catalogue.md) section 2 and in [Communication and Diagnostic Standards](../../08-standards/communication-and-diagnostic-standards.md) against 2026 published editions (ISO, IEEE, AUTOSAR, 3GPP/ETSI).
2. **Production-reality check** against [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2, §4 and §6 (gaps G1-G12), including OEM/Tier-1 architecture disclosures and 2026 IEEE Ethernet & IP Automotive Technology Day presentations.
3. **Budget and latency check** of catalogue section 9 and the three variant topology pages against standard-defined limits, silicon ceilings and measured field data; unsourced numbers are retained only as *(illustrative)* or *(assumption)* with a calibration action.
4. **Failure-point and zone check** of topology patterns `NET-TOPO-011..013` and end-to-end paths `NET-TOPO-014..016` for single points of failure, false redundancy claims, security-boundary bypass and timing-integrity loss.
5. **Priority assignment** P0 (blocks safety/security claim or contains a factual standard error), P1 (material architecture or budget omission), P2 (forward-looking variant completeness).

Out of scope: edits to existing `book/03b-networks/` files, UI catalogue generation, per-ECU V-cycle dossiers, and any commit, push or merge. This report owns exclusively `book/01d-domain-ecu-vmodel/audits/network-topology-gap-analysis.md`.

---

## 2. Missing Topologies and Under-Specified Physical Media

| Gap ID | Missing in `NET-TOPO-001..017` | 2026 production / standard reality | Fix recommendation | New ID | Priority |
|---|---|---|---|---|---|
| `GAP-01` | Multidrop 10 Mbit/s Ethernet edge segment; `NET-TOPO-003` is point-to-point only and rim is implicitly CAN FD/LIN | IEEE 802.3cg-2019 / 802.3da-2026 10BASE-T1S with PLCA, >= 8 PHYs over >= 25 m; widely adopted in 2026 body/chassis/powertrain edge; 2026 PLCA CFI flags latency/jitter limits for tight control loops | Add multidrop PLCA segment with measured cycle budget; restrict to control loops >= 10 ms *(assumption)* and keep tight loops on CAN FD or TSN | `NET-TOPO-018` | P1 |
| `GAP-02` | CAN XL frame format, 2048-byte payload, 20 Mbit/s SIC XL PHY | ISO 11898-1:2024 specifies CAN CC/FD/XL; AUTOSAR CP R24-11 `CANXLDriver`/`CanXlProps`; CAN SIC XL has no selective wake and FAST mode disables error signaling | Add CAN XL zonal trunk / high-payload diagnostic-flash path; retain CAN FD with partial networking on rim | `NET-TOPO-019` | P1 |
| `GAP-03` | 25GBASE-T1 and rate-tier channel constraints above 10 Gbit/s | IEEE 802.3cy-2023 Clause 165 defines 25GBASE-T1 (11 m, 2 inline connectors); 802.3ch-2020 2.5/5/10G requires shielded pair, 15 m, 4 inline connectors, RS-FEC | Extend multi-gig ID to 2.5/5/10 Gbit/s production tier and 25 Gbit/s ADS-forward tier; add connector/bend and MACsec rules | `NET-TOPO-020` | P1 |
| `GAP-04` | A2B cabin audio and microphone/sensor daisy-chain | A2B 1.0 50 Mbit/s, 50 us fixed latency, power over one UTP; A2B 2.0 quadruples audio bandwidth; topology is a **daisy-chain, not a ring** | Add A2B topology with explicit chain-break failure mode and dual-chain option for fail-operational cabin functions | `NET-TOPO-024` | P1 |
| `GAP-05` | Camera/display SerDes (GMSL2, FPD-Link III) | GMSL2 3/6 Gbit/s forward over coax/STP with PoC; FPD-Link III 3/4 Gbit/s with bidirectional control channel and PoC; production ADAS/cockpit standard | Add point-to-point SerDes link with PoC power budget, link diagnostics and reverse-channel firewalling | `NET-TOPO-025` | P1 |
| `GAP-06` | External RF V2X path (C-V2X PC5 / NR-V2X) | 3GPP Rel-16 NR sidelink PC5 in 5.9 GHz ITS band; TS 23.287 architecture, TS 33.536 security; IEEE 1609.2-2022 / ETSI TS 103 097 message security | Add region-gated PC5 path ending in central gateway allowlist and advisory-only HPC fusion interface | `NET-TOPO-027` | P1 |
| `GAP-07` | GNSS RF ingress as an explicit untrusted path | GNSS jamming/spoofing and time-integrity requirements; 802.1AS-2025 discontinuity indication and 802.1ASed-2026 fault-tolerant time selection | Add RF-to-1PPS/ToD ingress topology with integrity flags, holdover and dead-reckoning fallback | `NET-TOPO-028` | P0 |
| `GAP-08` | Charging PLC (ISO 15118-20) external path; only cellular OTA `NET-TOPO-015` exists | ISO 15118-20:2022 + Amd 1:2026 (AC DER, MCS, improved security), HomePlug Green PHY PLC over control pilot, TLS 1.3 / V2G PKI | Add EVCC as hard security boundary; no EVSE path into powertrain/chassis safety bus | `NET-TOPO-031` | P1 |
| `GAP-09` | SOVD diagnostic API for HPC and legacy ECU diagnosis | ISO 17978-1/-2/-3:2026 published March-May 2026, REST-style API aligned with ISO 20077 ExVe; AUTOSAR AP SOVD server incorporates UDS | Extend `NET-TOPO-008`/`014` realization with SOVD path, TLS enablement decision and `0x29` Authentication | `NET-TOPO-026` | P1 |
| `GAP-10` | Explicit legacy FlexRay topology and migration route | ISO 17458-1..5:2013 confirmed 2025, dual channel up to 10 Mbit/s, static/dynamic slots, UDSonFR ISO 14229-4:2012; catalogue standards page already documents it | Add legacy chassis topology with bus guardian, gateway bridging and isolation from external paths | `NET-TOPO-030` | P2 |
| `GAP-26` | ID-range inconsistency: brief enumerates `NET-TOPO-001..017` (17 IDs) but [topology-catalogue.md](../../03b-networks/topology-catalogue.md) and [README.md](../../03b-networks/README.md) define only `001..016` (16 IDs); `NET-TOPO-017` is unallocated | Repo grep finds no `NET-TOPO-017` definition; new addenda therefore start at `NET-TOPO-018` to preserve the brief's numbering | Main agent to either explicitly reserve `NET-TOPO-017` as a retired/unallocated ID in the catalogue index or renumber the addenda range; do not silently backfill `017` | `NET-TOPO-018..031` (numbering preserved) | P2 |

---

## 3. Incorrect or Stale Baseline Claims

| Gap ID | Baseline claim and location | Verified 2026 reality | Concrete fix recommendation | Priority |
|---|---|---|---|---|
| `GAP-11` | `NET-TOPO-002`: "one commander and **up to 16 responders**" and "8 bytes per frame nominal *(illustrative of standard LIN frame capacity)*" | LIN cluster = **16 nodes total** (1 commander + up to 15 responders); 8-byte data field is **standard-defined** in LIN 2.2A / ISO 17987-3:2025; LIN 2.2A (2010) was transcribed into ISO 17987 (first published 2016, parts 1-4 updated 2025) with commander/responder terminology | Correct node count and mark 8-byte field as standard-defined; add `NET-TOPO-029` for 2.2A/ISO 17987-2025 mixed installed base | P0 |
| `GAP-12` | `NET-TOPO-001` cites ISO 11898-1:2024 but tabulates only CAN FD up to 64 bytes; `NET-TOPO-003`/`011` assume no multidrop Ethernet rim | ISO 11898-1:2024 adds CAN XL (2048 byte, 20 Mbit/s SIC XL), CAN FD light; 10BASE-T1S multidrop is in volume edge adoption | Add `NET-TOPO-019` and `NET-TOPO-018`; clarify `NET-TOPO-001` row as CAN CC/FD subset | P0 |
| `GAP-13` | `NET-TOPO-005` lists 2.5/5/10GBASE-T1 and calls 2.5 Gbit/s "chosen for premium redundancy"; no 25GBASE-T1 | 2.5/5/10G+ is used in production sensor aggregation, but D7 gap G1 shows 10GBASE-T1 is not a volume passenger-car default for every zone uplink; 802.3cy-2023 adds 25GBASE-T1 | Split rate tiers in variant pages: 100BASE-T1/1000BASE-T1/2.5GBASE-T1 zone uplinks, 5/10GBASE-T1 HPC aggregation, 25GBASE-T1 forward-looking; cite `NET-TOPO-020` | P1 |
| `GAP-14` | `NET-TOPO-006` and `NET-TOPO-012`; `premium-suv.md` `SYNC-LINK` implies single-GNSS GM + BMCA re-election | IEEE 802.1ASdm-2024 (consolidated into 802.1AS-2025 Clause 18) specifies hot standby **without BMCA**, static external port configuration, two gPTP domains, IWF/split, drift-tracking TLV (1 us over 100 hops); 2026 production AV uses primary + HPC-created secondary domain; 802.1ASed-2026 adds time integrity | Replace BMCA-only redundancy with dual-domain hot standby for ADS-grade variants, specify IWF placement and `primarySecondaryOffset` skew rejection; cite `NET-TOPO-022` | P0 |
| `GAP-15` | `NET-TOPO-006`/`012` and `premium-suv.md` imply full TSN (Qbv+Qci+CB) across all planes | IEEE 802.1DG-2025 is a published **profile** selecting features and suggesting optional parameters, not a mandate to enable every tool; D7 G2 reports field failures with synthetic GCLs and 180 ms gPTP recovery vs 50 ms assumption | Make TSN feature activation selective per port and measured-burst-driven; record hardware-measured GCL and recovery evidence before FTTI claims; cite `NET-TOPO-021` | P0 |
| `GAP-16` | `NET-TOPO-010` and catalogue section 8 describe signal-to-service translation generically | AUTOSAR CP R24-11 Translation SWC + SOME/IP is production-ready with byte-order differences between serialized SOME/IP and Com PDUs; AP `RS_CM_00004`/`RS_CM_00006` IEEE 1722 ACF S2S are **Status: DRAFT** in R24-11; CP `IEEE1722Tp` is CDD-only (no RTE); ACF binding has no service discovery | Fix S2S baseline as CP Translation SWC + SOME/IP + E2E + SecOC; gate IEEE 1722 ACF as forward-compatible option requiring conformance evidence; cite `NET-TOPO-023` | P0 |
| `GAP-17` | `NET-TOPO-008` reference URL `https://www.iso.org/standard/13400-2`; `NET-TOPO-014` describes DoIP routing activation with TLS only as an optional note | Canonical ISO 13400-2:2025 catalogue page is `https://www.iso.org/standard/87961.html`; ISO 13400-2:2025 third edition (2025-06) specifies secured and unsecured communication with TLS, firewall and status monitoring **optional**; SOVD is now ISO 17978-1/-2/-3:2026 | Correct reference URL; make TLS 3496 and UDS `0x29` Authentication explicit policy decisions per CSMS/TARA; add SOVD path `NET-TOPO-026` | P0 |
| `GAP-18` | `premium-suv.md` `SENSOR-ETH` assigns 100/1000BASE-T1 to cameras; `ZONE-*` uplinks are 100BASE-T1 | Production ADAS cameras predominantly use GMSL2/FPD-Link III SerDes at 3-6 Gbit/s per link; Aptiv zone controllers support up to 2.5 Gbit/s over up to 7 Ethernet ports | Add `NET-TOPO-025` for camera/display links and provide 1000BASE-T1/2.5GBASE-T1 zone uplink upgrade path where aggregated Eth camera traffic is chosen | P1 |

---

## 4. Gateway, Translation and Diagnostic Path Gaps

| Gap ID | Gateway / path omission | Concrete failure or interoperability risk | Fix recommendation | Priority |
|---|---|---|---|---|
| `GAP-19` | No explicit identity, placement or capacity check for signal-to-service translation in `NET-TOPO-010` / section 8 | Byte-order mismatch between SOME/IP payload and Com PDU; loss of E2E/SecOC protection at translation; CP/AP DRAFT IEEE 1722 ACF binding mistaken for series baseline | Assign `SWC-ZC-GATEWAY` translation to CP Translation SWC + SOME/IP + E2E/SecOC; specify byte-order, freshness-counter and timeout supervision contract; defer ACF option | P0 |
| `GAP-20` | No gateway forwarding throughput budget versus sum of attached link rates | S32G3 PFE2 ceiling is 3 Gbit/s at 64-byte fast-path forwarding with 3 x 2.5 Gbit/s Ethernet ports (sourced silicon ceiling); 4 zones x 100 Mbit/s plus multi-gig backbone can exceed forwarding or SRAM buffering under OTA/flash bursts | Add per-variant gateway aggregate ingress/egress matrix and worst-case 64-byte frame forwarding check against selected silicon; enable 802.1Qci policing | P1 |
| `GAP-21` | No standard-defined SOME/IP to DDS bridge; `NET-TOPO-007` lists SOME/IP only while D7 domain references DDS on AP | Treating SOME/IP-SD and DDS Service Discovery as one protocol creates an unvalidated security/QoS boundary | Keep `ECU-NW-BGW` as allowlisted OEM integration *(assumption)* with explicit QoS, authentication and liveness mapping (D7 G6) | P1 |
| `GAP-22` | No MACsec / VLAN / TCAM / IDS tap allocation in `NET-TOPO-010` or section 10 | MACsec capability in PHYs and switch silicon is not automatic; unauthenticated DoIP or AVTP streams could cross trust zones | Define VLAN trust-zone map, MACsec termination point, switch TCAM/ACL default-deny rules and IDS mirror per ISO/SAE 21434 TARA (D7 G7) | P0 |
| `GAP-23` | Diagnostic path `NET-TOPO-014` lacks SOVD, TLS enablement policy, logical-address allowlist lifecycle, and `0x27` vs `0x29` discipline | DoIP base transport is unauthenticated and unencrypted; workshop/fleet/remote SOVD methods on HPCs widen the attack surface; `0x85 02` / `0x28` suspension during OTA must be restored | Adopt `NET-TOPO-026`: TLS 3496 *(assumption)*, `0x29` Authentication plus `0x27` legacy levels, allowlisted logical addresses, and verified `0x85 01` / `0x28 00` restoration after programming | P0 |
| `GAP-24` | `NET-TOPO-015` OTA path does not distinguish cellular Uu ingress from EVSE PLC ingress or V2X PC5 ingress | Charging PLC or V2X traffic could be mistaken for a backend update channel, bypassing ISO/SAE 21434 boundaries and UN R156 preconditions | Keep OTA strictly on authenticated cellular/Uu backend; EVCC and V2X TCU are isolated ingress nodes (`NET-TOPO-027`, `NET-TOPO-031`) | P1 |
| `GAP-25` | Dual-domain gPTP interworking function (IWF/split) and time-source arbitration not assigned to a physical node in `NET-TOPO-010` or `premium-suv.md` | No owner for `primarySecondaryOffset` monitoring or skew rejection; end stations may select stale or spoofed time | Assign IWF and time-integrity supervision to `ECU-NW-TSYNC` / `HPC-CENTRAL` with explicit state machine per `NET-TOPO-022` and `NET-TOPO-028` | P0 |

```mermaid
flowchart LR
    CAT["Baseline NET-TOPO-001 to NET-TOPO-016"] --> GAPS["7-section gap audit GAP-01 to GAP-26"]
    GAPS --> MEDIA["Physical media addenda 018 019 020 024 025 029 030 031"]
    GAPS --> TIME["Timing addenda 021 022 028"]
    GAPS --> GW["Gateway and diagnostic addenda 023 026"]
    GAPS --> RF["External RF addenda 027 028 031"]
    MEDIA --> VARIANTS["Variant topology pages - main agent integration"]
    TIME --> VARIANTS
    GW --> VARIANTS
    RF --> VARIANTS
    VARIANTS --> VERIFY["Measurements HARA TARA and check_repo plus validate-mermaid"]
```

---

## 5. Timing, Load and Bandwidth Budget Gaps

Baseline section 9 gives single-number targets that do not decompose across newer media or mixed-criticality bursts. All targets below are *(illustrative)* or *(assumption)* unless cited as a standard or measured value.

| Budget item | Baseline target | Gap versus 2026 reality | Concrete recalibration |
|---|---|---|---|
| CAN FD body load | <= 45 percent at 2 Mbit/s *(illustrative)* | No worst-case 64-byte frame latency, no 5 Mbit/s CAN FD capability check (S32G3 LLCE supports 5 Mbit/s on 16 interfaces), and no mixed CAN XL priority admission | Keep <= 45 percent per bus; add worst-case arbitration + 64-byte frame calculation and separate CAN XL budget <= 45 percent (`NET-TOPO-019`) with short-frame priority class for control loops |
| LIN sub-bus load | <= 60 percent at 20 kbit/s *(illustrative)* | Node-count error (16 responders vs 15), no distinction between 2.2A and ISO 17987-2025 frames, no diagnostic slot reservation | Recalculate with <= 15 responders, reserve event/diagnostic/sleep-wake slots, verify schedule-table cycle <= 100 ms *(illustrative)* (`NET-TOPO-029`) |
| 100BASE-T1 zone uplink | <= 40 percent of 100 Mbit/s *(illustrative)* | Four-zone premium architecture plus SOME/IP-SD, DoIP, OTA staging and dual-domain gPTP event frames; D7 G1 shows 1000BASE-T1/2.5GBASE-T1 uplinks are production reality | Add per-zone measured traffic matrix; upgrade option to 1000BASE-T1 or 2.5GBASE-T1 where burst utilisation exceeds 40 percent; cap gPTP + SD overhead explicitly |
| 1000BASE-T1 backbone | <= 50 percent of 1 Gbit/s *(assumption)* | Does not cover 2.5/5/10GBASE-T1 (15 m, 4 inline connectors, shielded, RS-FEC) or 25GBASE-T1 (11 m, 2 inline connectors) sensor aggregation | Separate HPC aggregation tier (5/10/25 Gbit/s) from control backbone (1/2.5 Gbit/s); include RS-FEC interleaver latency and connector-count budget (`NET-TOPO-020`) |
| Body command latency | <= 30 ms *(illustrative)* | No per-hop decomposition for PLCA cycle (`NET-TOPO-018`), A2B 50 us TDM (`NET-TOPO-024`), SerDes < 1 ms (`NET-TOPO-025`), gateway CPU, E2E/SecOC checks and LIN schedule cycle | Publish per-hop budget ledger per variant and verify by bench measurement; prohibit ASIL-D actuation over PLCA or LIN-only paths |
| gPTP accuracy / recovery | <= 1 us *(illustrative)* | 802.1ASdm/2025 drift TLV gives 1 us over 100 hops; academic 3-hop measurement < ±100 ns against ±500 ns automotive target; D7 field report measured **180 ms recovery vs 50 ms assumption** | Replace single number with steady-state accuracy, holdover duration and switchover-time targets measured on selected silicon under both gPTP domains (`NET-TOPO-022`) |
| Partial-networking wake | <= 250 ms *(illustrative)* | CAN SIC XL transceivers do **not** support selective wake; CAN XL FAST mode cannot replace CAN FD partial networking | Keep CAN FD/LIN partial networking on rim; document CAN XL trunk wake via gateway, not selective wake (`NET-TOPO-016` + `NET-TOPO-019`) |
| Diagnostic initial response | <= 2 s *(assumption)* | TLS handshake, DoIP routing activation and SOVD capability discovery add setup; UDS P2/P2* remain normative | Split request into transport setup and UDS P2/P2* response budgets; verify with TLS enabled (`NET-TOPO-026`) |
| Edge audio/sensor and camera links | none in section 9 | A2B 1.0 fixed 50 us latency, 50 Mbit/s; GMSL2 3/6 Gbit/s, FPD-Link III 3/4 Gbit/s with PoC | Add TDM slot utilisation, PoC current, and link-unlock detection budgets (`NET-TOPO-024`, `NET-TOPO-025`) |
| External RF and charging | none in section 9 | PC5 shared-channel duty cycle, GNSS 1PPS phase accuracy, ISO 15118-20 PLC application throughput <= 1 Mbit/s *(assumption)* | Add RF/PLC bandwidth, latency and confidence budgets; keep all three out of FTTI-critical control paths (`NET-TOPO-027`, `028`, `031`) |

---

## 6. Failure Points and Safety / Cyber Zone Gaps

| FP ID | Topology / zone | Failure point | Consequence and safe state | Concrete fix recommendation | Priority |
|---|---|---|---|---|---|
| `FP-01` | `NET-TOPO-018` body/comfort rim | PLCA node stuck transmitting or single mixing-segment cut | All downstream edge nodes lose Ethernet access; no FRER on shared medium | Per-node current limiting via zone eFuse, PLCA node health supervision, segment split for safety-relevant branches; never claim ring redundancy | P1 |
| `FP-02` | `NET-TOPO-024` cabin QM zone | A2B daisy-chain cable or node break | All downstream microphones/speakers/sensors lost; fail-silent audio, voice command unavailable | Two independent A2B chains for safety-relevant cabin sensing; chain-break DTC and application-layer command authentication | P1 |
| `FP-03` | `NET-TOPO-019` zonal trunk | CAN XL FAST mode error signaling disabled; no CAN SIC XL selective wake | Latent bus fault or unrecoverable sleep state if CAN XL is sole trunk/wake path | Retain CAN FD partial-networking rim, supervise XL trunk with independent heartbeat, do not allocate ASIL-D rim actuation to XL FAST mode alone | P0 |
| `FP-04` | `NET-TOPO-020` ADS backbone | Shielded multi-gig cable damage, excess inline connectors or bend loss; RS-FEC latency overrun | Link drop or FRER failover; sensor fusion frame starvation | Enforce 15 m / 4 inline connector (2.5/5/10G) and 11 m / 2 inline connector (25G) channel budgets; dual physical routes with FRER and Qci policing | P1 |
| `FP-05` | `NET-TOPO-021` TSN safety zone | 802.1Qbv GCL built from synthetic traffic; gPTP recovery > 50 ms | Protected control stream misses FTTI; 180 ms field recovery overrun | Build GCLs from measured bursts; measure recovery on target switch silicon; preemption + FRER degraded mode and documented minimal-risk state | P0 |
| `FP-06` | `NET-TOPO-022`/`028` time authority | GNSS spoofing/jamming feeding single GM, or BMCA flapping | Wrong timebase corrupts sensor fusion and scheduled traffic | Dual-domain hot standby with BTCA disabled, static configuration, `primarySecondaryOffset` skew rejection, phase/frequency-discontinuity handling, IMU dead reckoning | P0 |
| `FP-07` | `NET-TOPO-023` CP/AP boundary | SOME/IP vs Com PDU byte-order mismatch or lost E2E/SecOC at translation | Corrupted body/chassis command interpreted as valid | Explicit byte-order and freshness contract on CP Translation SWC; E2E + SecOC on both sides; block IEEE 1722 ACF DRAFT binding from series use | P0 |
| `FP-08` | `NET-TOPO-026` external diagnostic zone | DoIP base transport unauthenticated; TLS optional; SOVD HPC methods exposed | Unauthorized read/write, reprogramming or data extraction | TLS 3496 *(assumption)*, `0x29` Authentication, `0x27` level policy, logical-address allowlist, firewall and `0x85`/`0x28` restoration gate | P0 |
| `FP-09` | `NET-TOPO-027` untrusted RF zone | Spoofed or replayed C-V2X PC5 CAM/DENM/SPaT/CPM | False hazard warning or unsafe manoeuvre request | SCMS/IEEE 1609.2 signature validation, freshness/plausibility checks, gateway allowlist, advisory-only path requiring onboard sensor confirmation (ISO 21448:2022) | P1 |
| `FP-10` | `NET-TOPO-031` untrusted EVSE zone | Malicious EVSE SECC or PLC link loss during DC charging | Unauthorized gateway access or uncontrolled charge termination | EVCC TLS 1.3 + V2G PKI boundary, default-deny from EVSE to vehicle safety buses, contactor opening enforced by local OBC/BMS safety path | P0 |
| `FP-11` | `NET-TOPO-030` legacy chassis zone | FlexRay channel A/B loss or bus-guardian trip; no native link crypto | Loss of deterministic chassis frames or unauthenticated legacy diagnostic frames | Dual-channel supervision, bus guardians, gateway E2E/SecOC wrapping where feasible, physical isolation from external diagnostic/V2X/OTA ingress | P2 |
| `FP-12` | `NET-TOPO-025` sensor front-end | SerDes reverse control channel write access or PoC short affecting zone supply | Camera reconfiguration or zone eFuse trip disabling multiple rim functions | Reverse-channel firewall at HPC/zone, PoC current limit and short-circuit protection, per-link unlock/CRC diagnostics to safety supervisor | P1 |

---

## 7. Prioritised Fix Recommendations and Traceability

**P0 — correct factual errors and close safety/security gaps before requirements freeze**

1. Correct `NET-TOPO-002` LIN node count to 1 commander + up to 15 responders, mark 8-byte data field as standard-defined, and adopt `NET-TOPO-029` (fixes `GAP-11`).
2. Replace single-GM BMCA redundancy with dual-domain hot standby (`NET-TOPO-022`) and assign IWF plus time-integrity supervision to `ECU-NW-TSYNC`; add GNSS RF ingress (`NET-TOPO-028`) (fixes `GAP-07`, `GAP-14`, `GAP-25`, `FP-06`).
3. Make TSN activation selective and measurement-driven per IEEE 802.1DG-2025, with hardware-measured GCL and gPTP recovery evidence before any FTTI claim (`NET-TOPO-021`) (fixes `GAP-15`, `FP-05`).
4. Fix S2S baseline as CP Translation SWC + SOME/IP + E2E + SecOC with explicit byte-order and freshness contract; gate IEEE 1722 ACF on DRAFT resolution (`NET-TOPO-023`) (fixes `GAP-16`, `GAP-19`, `FP-07`).
5. Correct ISO 13400-2:2025 reference to `https://www.iso.org/standard/87961.html`, make TLS 3496 + `0x29` explicit policy, add SOVD ISO 17978:2026 path and allowlist lifecycle (`NET-TOPO-026`) (fixes `GAP-09`, `GAP-17`, `GAP-23`, `FP-08`).
6. Define MACsec, VLAN trust map, TCAM default-deny and IDS tap placement between `ECU-NW-FW` and `ECU-NW-SW` (fixes `GAP-22`, D7 G7).
7. Enforce EVCC security boundary for ISO 15118-20 PLC and isolate CAN XL FAST mode from ASIL-D rim actuation and selective wake (`NET-TOPO-019`, `NET-TOPO-031`) (fixes `FP-03`, `FP-10`).

**P1 — complete media, variant and budget coverage**

8. Add 10BASE-T1S PLCA (`NET-TOPO-018`), CAN XL (`NET-TOPO-019`), 2.5/5/10/25GBASE-T1 (`NET-TOPO-020`), A2B (`NET-TOPO-024`), SerDes (`NET-TOPO-025`) and C-V2X PC5 (`NET-TOPO-027`) to the variant topology matrix (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001`) by referencing the new IDs without renumbering `NET-TOPO-001..017` (fixes `GAP-01`..`GAP-06`, `GAP-12`, `GAP-13`, `GAP-18`).
9. Recalibrate section 9 budgets with per-hop latency decomposition, per-zone measured traffic matrices, gateway aggregate forwarding check against selected silicon, and PoC/PLCA/TDM/RF/PLC budgets (fixes `GAP-20`, section 5 items).
10. Keep OTA on authenticated cellular/Uu only and treat `ECU-NW-BGW` SOME/IP-to-DDS bridging as an allowlisted OEM integration with QoS and security verification (fixes `GAP-21`, `GAP-24`).

**P2 — legacy completeness and verification gates**

11. Add FlexRay legacy topology `NET-TOPO-030` for `VAR-CVAN-001` legacy fleets and document migration to CAN FD/TSN; resolve the `NET-TOPO-017` ID-allocation discrepancy in the catalogue index while keeping `NET-TOPO-018..031` numbering stable (fixes `GAP-10`, `GAP-26`, `FP-11`).

**Traceability anchors:** `REQ-BODY-SYS-004`, `REQ-BODY-SYS-005`, `REQ-BODY-SYS-012`..`016`, `REQ-BODY-SYS-020`..`023`, `REQ-BODY-SYS-026`, `REQ-BODY-SYS-029`, `REQ-BODY-SYS-030`; `REQ-NW-FR-003`, `REQ-NW-PERF-*`, `REQ-NW-SF-*`, `REQ-NW-SEC-003`, `REQ-NW-DIAG-001`, `REQ-NW-DIAG-004`, `REQ-NW-ENV-001`..`004`; `CH-EEA-001`, `ECU-ZONE-ZCU`, `SWC-ZC-GATEWAY`, `ECU-NW-CGW`, `ECU-NW-SW`, `ECU-NW-TSYNC`, `ECU-NW-FW`, `ECU-NW-BGW`, `ECU-NW-DIAG`; D7 web-evidence gaps G1-G12. All unsourced thresholds remain *(illustrative)* or *(assumption)* pending OEM HARA, TARA, traffic-matrix, thermal and hardware timing measurement.

**Verification of the two agent-owned deliverables:** `node scripts/check_repo.mjs` and `node scripts/validate-mermaid.mjs` (relative link resolution and Mermaid parse) on [topology-addenda-2026.md](../../03b-networks/topology-addenda-2026.md) and this audit.

---

## References

1. [IEEE 802.3da-2026 - 10 Mb/s Multidrop Enhancement](https://standards.ieee.org/ieee/802.3da/10282) - accessed 2026-12-26.
2. [IEEE 802.3 July 2026 PLCA CFI - Latency, Jitter and Scalability](https://www.ieee802.org/3/cfi/0726_1/CFI_01_0726.pdf) - accessed 2026-12-26.
3. [ISO 11898-1:2024 - CAN DLL and PCS](https://www.iso.org/standard/86384.html) - accessed 2026-12-26.
4. [CiA - CAN XL](https://www.can-cia.org/canxl) - accessed 2026-12-26.
5. [IEEE 802.3cy-2023 - 25 Gb/s Electrical Automotive Ethernet](https://standards.ieee.org/ieee/802.3cy/10280) - accessed 2026-12-26.
6. [IEEE Std 802.1DG-2025 - Automotive TSN Profile](https://ieeexplore.ieee.org/document/11026844) - accessed 2026-12-26.
7. [IEEE 802.1ASdm-2024 - Hot Standby and Clock Drift Error Reduction](https://ieeexplore.ieee.org/document/10707145) - accessed 2026-12-26.
8. [IEEE 802.1AS-2025 - gPTP](https://ieeexplore.ieee.org/document/11302966) - accessed 2026-12-26.
9. [IEEE 802.1ASed-2026 - Fault-Tolerant Timing with Time Integrity](https://standards.ieee.org/ieee/802.1ASed/11749) - accessed 2026-12-26.
10. [AUTOSAR AP R24-11 - Requirements on Communication Management](https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_CommunicationManagement.pdf) - accessed 2026-12-26.
11. [AUTOSAR CP R24-11 - Layered Software Architecture](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) - accessed 2026-12-26.
12. [Analog Devices - A2B 1.0 Solutions](https://www.analog.com/en/solutions/a2b-automotive-audio-bus/a2b-audio-bus-solutions.html) - accessed 2026-12-26.
13. [Analog Devices - GMSL2 Hardware Design and Validation Guide](https://www.analog.com/media/en/technical-documentation/user-guides/public-gmsl2-hardware-design-and-validation-guide.pdf) - accessed 2026-12-26.
14. [TI - FPD-Link ADAS Power-Over-Coax Design Guidelines](https://www.ti.com/lit/an/snla224a/snla224a.pdf) - accessed 2026-12-26.
15. [ISO 13400-2:2025 - DoIP](https://www.iso.org/standard/87961.html) - accessed 2026-12-26.
16. [ISO 17978-3:2026 - SOVD API](https://www.iso.org/standard/86587.html) - accessed 2026-12-26.
17. [3GPP TS 33.536 V16.0.0 - Security aspects of 3GPP V2X](https://www.etsi.org/deliver/etsi_ts/133500_133599/133536/16.00.00_60/ts_133536v160000p.pdf) - accessed 2026-12-26.
18. [IEEE 1609.2-2022 - V2X Security Services](https://standards.ieee.org/ieee/1609.2/10258/) - accessed 2026-12-26.
19. [ISO 17987-2:2025 - LIN Transport Protocol and Network Layer Services](https://www.iso.org/standard/85126.html) - accessed 2026-12-26.
20. [ISO 17458-2:2013 - FlexRay Data Link Layer](https://www.iso.org/standard/59806.html) - accessed 2026-12-26.
21. [ISO 15118-20:2022/Amd 1:2026 - V2G Interface](https://www.iso.org/standard/87920.html) - accessed 2026-12-26.
22. [D7 Web Evidence - Zonal Gateways, HPC and Networking Reality Cross-Check](../web-evidence/07-zonal-gateways-and-hpc.md) - repository document, accessed 2026-12-26.
