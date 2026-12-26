# Variant, Domain, Feature, ECU, Network and Safety Target Matrix

**Layer:** `book/01b-vehicle-variants/`  
**Scope:** consolidated allocation matrix for `VAR-CEV-001`, `VAR-PSUV-001`, and `VAR-CVAN-001` across domains, features, canonical IDs, ECUs, network segments, and safety targets.  
**Status:** Draft baseline, 2026-12-26.  
**Related:** [Layer overview](README.md) - [Vehicle families](vehicle-families.md) - [Use-case coverage](variant-to-use-case-matrix.md) - [ECU allocation](variant-to-ecu-allocation.md) - [Body requirements catalogue](../02-domains/body/04-requirements/requirements-catalogue.md).

The matrix below keeps canonical requirement, scenario, ECU, and SWC IDs **unchanged** from their owning pages. All ASIL assignments, bus rates, and feature availability flags are *(illustrative)* or *(assumption)* pending a variant-specific HARA, TARA, and bus-load measurement ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html)) **(normative)**. "QM" is the baseline quality-management classification; it is not a claim of zero risk.

## 1. Consolidated Variant Matrix

Legend: **Included** = feature present in the archetype; **Reduced** = scaled content; **Optional** = trim- or body-style-dependent *(assumption)*. Safety target values are *(illustrative)* unless a regulation sets the applicable test criterion.

| Variant ID | Family | Domain | Feature / Use Case | Canonical Requirements | Canonical Scenarios | Allocated ECUs / SWCs | Network Segment *(illustrative)* | Safety Target *(illustrative)* | Security / Update Anchor | Content / Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `VAR-CEV-001` | Compact EV | Body - access and doors | Walk-away locking, passive entry | `REQ-BODY-DOOR-014`, `REQ-BODY-ACC-001`, `REQ-BODY-SYS-016` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`, `SCN-BODY-ACC-002` | `ECU-BODY-BCM` / `SWC-BCM-DOOR`; `ECU-BODY-DDM` / `SWC-DDM-LOCK`; [specs/001](../../specs/001-walk-away-locking/spec.md) `REQ-001..015` | CAN FD body backbone via zone gateway; LIN latch channel; private RKE/LF antenna links | QM (walk-away locking per `REQ-BODY-DOOR-014`); ASIL A if door-ajar warning allocated *(assumption)* | ISO/SAE 21434 authenticated ranging; UNECE R155; UNECE R156 | Included; 2 s lock completion target *(illustrative)* |
| `VAR-CEV-001` | Compact EV | Body - exterior lighting | Automatic low-beam control, DRL, telltales | `REQ-BODY-EXT-011`, `REQ-BODY-SYS-002` | `SCN-BODY-EXT-011`, `SCN-BODY-EXT-012` | `ECU-BODY-BCM` / `SWC-BCM-LIGHT`; `ECU-BODY-LIGHT` / `SWC-LIGHT-BEAM`; `ECU-BODY-HLD`; [specs/002](../../specs/002-auto-light-control/spec.md) `REQ-001..013` | Dedicated sensor LIN to rain/light sensor; body LIN to lighting driver; CAN FD telltale | ASIL A *(illustrative)*; UN R48 Annex 13 timing and UN R121 telltales **(normative)** | E2E counters on LIN/CAN; signed calibration; UNECE R156 | Included; manual fallback mandatory |
| `VAR-CEV-001` | Compact EV | Body - windows and mirrors | One-touch window, anti-pinch, global close, mirror fold | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `REQ-BODY-MIR-001` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-MIR-002` | `ECU-BODY-DDM` / `SWC-DDM-WIN`, `SWC-DDM-MIR`; `ECU-BODY-LWD`; [specs/003](../../specs/003-anti-pinch-window/spec.md) `REQ-001..015` | Body LIN to door modules; local H-bridge and Hall feedback | ASIL B anti-pinch *(illustrative)*; FMVSS No. 118 / UN R21 100 N limit **(normative)** | UDSonLIN secured calibration; CRC NVM | Included front; rear anti-pinch reduced *(assumption)* |
| `VAR-CEV-001` | Compact EV | Body - climate, wipers, interior | Single-zone HVAC, rain-sensing wiper, courtesy lighting | `REQ-BODY-CLI-001`, `REQ-BODY-WIP-001`, `REQ-BODY-INT-001` | `SCN-BODY-CLI-001`, `SCN-BODY-WIP-002`, `SCN-BODY-INT-004` | `ECU-BODY-BCM` / `SWC-BCM-WIPER`; `ECU-BODY-HVAC`, `ECU-BODY-RLS` | HVAC LIN; sensor LIN; discrete switch inputs | QM; visibility-critical degradation monitored **(assumption)** | LIN supervision and DTC logging | Included; rear zone not fitted |
| `VAR-CEV-001` | Body / Powertrain | Powertrain and energy | READY arbitration, torque, thermal, low-voltage load shedding | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-029` | `SCN-BODY-EXT-017`, `SCN-BODY-CLI-002` | `ECU-PTW-VCU` / `SWC-VCU-TORQUE`, `SWC-VCU-THERMAL`; `ECU-BODY-BCM` / `SWC-BCM-PWR` | CAN FD powertrain bus via central gateway | ASIL C/D powertrain *(illustrative; family HARA pending)* | Gateway segmentation; UNECE R156 | Included; efficiency-focused load shedding |
| `VAR-CEV-001` | ADAS / Cockpit | ADAS and cockpit | Basic ADAS telltales, cluster, user settings | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-022` | `SCN-BODY-DOOR-021` (confirmation flash), `SCN-BODY-EXT-012` | `ECU-ADAS-DC` / `SWC-ADAS-PLAN`; `ECU-IVI-CDC` / `SWC-CDC-HMI`, `SWC-CDC-VSTATE` | CAN FD to front zone and SOME/IP over 100BASE-T1 Ethernet to central HPC | QM to ASIL B ADAS *(illustrative; ISO 26262 / ISO 21448)* | Secure gateway; signed update | Entry ADAS tier sharing central HPC *(assumption)* |
| `VAR-PSUV-001` | Premium SUV | Body - access and doors | Walk-away locking, soft close, power sliding door, child lock | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-031`, `REQ-BODY-ACC-001` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-005`, `SCN-BODY-DOOR-007`, `SCN-BODY-ACC-002` | `ECU-BODY-BCM` / `SWC-BCM-DOOR`; `ECU-BODY-DDM` / `SWC-DDM-LOCK`; `ECU-BODY-LWD`; [specs/001](../../specs/001-walk-away-locking/spec.md) `REQ-001..015` | Zone CAN FD; LIN smart-latch channel; UWB ranging interfaces | QM access; ASIL A/B powered-door obstruction *(illustrative)* | Secure zone gateway; ISO/SAE 21434 TARA; UNECE R155 | Included; power sliding door optional by trim |
| `VAR-PSUV-001` | Premium SUV | Body - exterior lighting | Automatic low beam, adaptive high beam, matrix/ADB, welcome lighting | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-030`, `REQ-BODY-SYS-002` | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-015`, `SCN-BODY-EXT-020` | `ECU-BODY-BCM` / `SWC-BCM-LIGHT`; `ECU-BODY-LIGHT`; `ECU-BODY-HLD`, `ECU-BODY-RLS`; [specs/002](../../specs/002-auto-light-control/spec.md) `REQ-001..013` | Sensor LIN to zone; zone CAN FD; Ethernet service status to HPC | ASIL A/B *(illustrative)*; UN R48, UN R149, UN R121 **(normative)** | Zone firewall; signed lamp calibration | Included; ADB subject to regional approval |
| `VAR-PSUV-001` | Premium SUV | Body - windows, seats, mirrors | Anti-pinch windows, memory seats, heated/auto-fold mirrors | `REQ-BODY-WIN-002`, `REQ-BODY-SEAT-001`, `REQ-BODY-MIR-001` | `SCN-BODY-WIN-002`, `SCN-BODY-SEAT-002`, `SCN-BODY-MIR-005` | `ECU-BODY-DDM` / `SWC-DDM-WIN`, `SWC-DDM-MIR`; `ECU-BODY-SEAT` / `SWC-SEAT-POS`, `SWC-SEAT-MEM`; `ECU-BODY-LWD`; [specs/003](../../specs/003-anti-pinch-window/spec.md) `REQ-001..015` | Zone CAN FD and LIN; local H-bridge/Hall loops | ASIL B anti-pinch and seat motion *(illustrative)*; FMVSS No. 118 / UN R21 **(normative)** | Secured NVM calibration; UDS access control | Included on all four doors and front seats |
| `VAR-PSUV-001` | Premium SUV | Body - climate and wipers | Multi-zone HVAC, remote preconditioning, heated washer, rain sensing | `REQ-BODY-CLI-001`, `REQ-BODY-WIP-001`, `REQ-BODY-SYS-019` | `SCN-BODY-CLI-001`, `SCN-BODY-CLI-005`, `SCN-BODY-WIP-002` | `ECU-ZONE-ZCU` / `SWC-ZC-IO`; `ECU-BODY-BCM` / `SWC-BCM-WIPER`; `ECU-BODY-HVAC`, `ECU-BODY-RLS` | Zone LIN and CAN FD; HVAC LIN; Ethernet backend path for preconditioning | QM; SOTIF for rain/light sensing *(assumption)* | Authenticated remote request; ISO/SAE 21434; UNECE R156 | Included; rear climate zone included |
| `VAR-PSUV-001` | ADAS / Cockpit / Zone | Central compute and zonal gateway | Sensor fusion, planning, cluster HMI, OTA relay, partial networking | `REQ-BODY-SYS-022`, `REQ-BODY-SYS-030` | `SCN-BODY-DOOR-021` (fob zone distribution), `SCN-BODY-EXT-012` | `ECU-ZONE-ZCU` / `SWC-ZC-GATEWAY`, `SWC-ZC-UPDATE`; `ECU-ADAS-DC` / `SWC-ADAS-PERCEPT`, `SWC-ADAS-PLAN`; `ECU-IVI-CDC` / `SWC-CDC-HMI` | 100/1000BASE-T1 Ethernet backbone with gPTP/TSN; CAN FD and LIN behind zones | ASIL B to D ADAS and ASIL B gateway routing *(illustrative; HARA pending)* | Hypervisor freedom-from-interference; secure boot; signed OTA | Included; highest integration tier |
| `VAR-PSUV-001` | Powertrain / Chassis | Powertrain and chassis coordination | Hybrid/EV torque, READY, chassis motion requests | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-024` | `SCN-BODY-CLI-002`, `SCN-BODY-EXT-017` | `ECU-PTW-VCU` / `SWC-VCU-TORQUE`, `SWC-VCU-GEAR`; `ECU-ADAS-DC` / `SWC-ADAS-PLAN` | CAN FD / FlexRay powertrain and chassis segments via zone gateway | ASIL C/D powertrain, ASIL D chassis *(illustrative; HARA pending)* | Segmented safety and infotainment VLANs | Included; powertrain variant dependent |
| `VAR-CVAN-001` | Commercial van | Body - access and doors | Remote/keyless locking, latch/ajar detection, cargo-door supervision | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-011`, `REQ-BODY-SYS-016` | `SCN-BODY-DOOR-002`, `SCN-BODY-DOOR-003`, `SCN-BODY-ACC-002` | `ECU-BODY-BCM` / `SWC-BCM-DOOR`; `ECU-BODY-DDM` / `SWC-DDM-LOCK`; `ECU-BODY-LWD`; [specs/001](../../specs/001-walk-away-locking/spec.md) `REQ-001..015` | Body CAN FD; legacy CAN branch for serviceable latch nodes | QM; ASIL A for door-ajar warning if HARA allocates *(illustrative)* | Gateway isolates service port; ISO/SAE 21434; UNECE R155 | Reduced convenience; fleet access logging |
| `VAR-CVAN-001` | Commercial van | Body - exterior lighting | Manual and automatic low beam, work-lamp interface, telltales | `REQ-BODY-EXT-011`, `REQ-BODY-SYS-002` | `SCN-BODY-EXT-012`, `SCN-BODY-EXT-013`, `SCN-BODY-EXT-018` | `ECU-BODY-BCM` / `SWC-BCM-LIGHT`; `ECU-BODY-LIGHT`; `ECU-BODY-HLD`, `ECU-BODY-RLS`; [specs/002](../../specs/002-auto-light-control/spec.md) `REQ-001..013` | Body LIN to lighting driver and sensor; CAN FD telltales | QM to ASIL A *(illustrative)*; UN R48 / UN R149 / UN R121 or FMVSS No. 108 **(normative)** | E2E counters; signed calibration | Included; work lamps subject to market rules |
| `VAR-CVAN-001` | Commercial van | Body - windows and mirrors | Front manual/one-touch windows, mirror adjust and heat | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `REQ-BODY-MIR-001` | `SCN-BODY-WIN-001`, `SCN-BODY-WIN-002`, `SCN-BODY-MIR-001` | `ECU-BODY-DDM` / `SWC-DDM-WIN`, `SWC-DDM-MIR`; `ECU-BODY-LWD`; [specs/003](../../specs/003-anti-pinch-window/spec.md) `REQ-001..015` | Body LIN to door node; local H-bridge and Hall feedback | ASIL B where fitted *(illustrative)*; FMVSS No. 118 / UN R21 **(normative)** | UDSonLIN diagnostics | Reduced: front doors only for cargo body styles *(assumption)* |
| `VAR-CVAN-001` | Commercial van | Body - climate, wipers, power | Cab HVAC, panel requests, wiper/washer, parked load budget | `REQ-BODY-CLI-001`, `REQ-BODY-WIP-001`, `REQ-BODY-SYS-006` | `SCN-BODY-CLI-002`, `SCN-BODY-WIP-001`, `SCN-BODY-WIP-005` | `ECU-BODY-BCM` / `SWC-BCM-WIPER`, `SWC-BCM-PWR`; `ECU-BODY-HVAC`, `ECU-BODY-RLS` | HVAC LIN; sensor LIN; discrete hardwired switches | QM; cold-crank and low-voltage survival per ISO 16750-2 **(normative test family)** | Service-tool authentication on diagnostics | Included; rear cargo climate optional |
| `VAR-CVAN-001` | Body / Gateway | Diagnostics and fleet services | UDS readout, DTC history, variant coding, service isolation | `REQ-BODY-SYS-012`, `REQ-BODY-SYS-013`, `REQ-BODY-SYS-029` | `SCN-BODY-DOOR-034`, `SCN-BODY-EXT-023` | `ECU-BODY-BCM` / `SWC-BCM-DIAG`; `ECU-ZONE-ZCU` / `SWC-ZC-GATEWAY` (where fitted) | CAN FD diagnostic channel via central gateway; DoIP path *(assumption)* | QM; safety-related DTC visibility *(assumption)* | UNECE R155 service-port controls; UNECE R156 campaign control | Included; fleet uptime emphasis |
| `VAR-CVAN-001` | Powertrain / Cockpit | Powertrain and fleet HMI | READY/crank, torque coordination, fleet telltales and messages | `REQ-BODY-SYS-006`, `REQ-BODY-SYS-022` | `SCN-BODY-CLI-002`, `SCN-BODY-EXT-017` | `ECU-PTW-VCU` / `SWC-VCU-TORQUE`, `SWC-VCU-ENERGY`; `ECU-IVI-CDC` / `SWC-CDC-HMI` | CAN FD powertrain and body gateway; diagnostic CAN | ASIL C/D powertrain *(illustrative; HARA pending)* | Gateway segmentation; signed calibration | Included; ICE/hybrid/electric sub-variants |

## 2. Variant-to-Domain and Safety-Target Flow

**Figure - Shared canonical requirements, variant-specific allocations.** The same canonical body requirements are realized through different ECU and network partitions, while safety targets remain HARA-gated per variant.

```mermaid
flowchart LR
    CEV["VAR-CEV-001 - compact EV"]
    PSUV["VAR-PSUV-001 - premium SUV"]
    CVAN["VAR-CVAN-001 - commercial van"]

    CEV --> CEV_N["Entry zonal gateways plus CAN FD body and LIN"]
    PSUV --> PSUV_N["Ethernet backbone plus zone CAN FD and LIN"]
    CVAN --> CVAN_N["CAN FD plus legacy CAN and LIN service branches"]

    CEV_N --> BODY["Body domain - REQ-BODY-SYS and REQ-BODY-FUNC"]
    PSUV_N --> BODY
    CVAN_N --> BODY

    BODY --> WALK["Walk-away locking - REQ-BODY-DOOR-014 - QM"]
    BODY --> LIGHT["Auto low beam - REQ-BODY-EXT-011 - ASIL A illustrative"]
    BODY --> WIN["Anti-pinch - REQ-BODY-WIN-002 - ASIL B illustrative"]
    BODY --> PWR["Power and diagnostics - REQ-BODY-SYS-006 - QM to ASIL B illustrative"]

    WALK --> SPEC1["specs/001 - walk-away locking"]
    LIGHT --> SPEC2["specs/002 - auto light control"]
    WIN --> SPEC3["specs/003 - anti-pinch window"]
    PWR --> VER["Verification - scenario and V-Model acceptance"]
    SPEC1 --> VER
    SPEC2 --> VER
    SPEC3 --> VER
```

## 3. How to Read Safety and Regulatory Columns

- **Normative criteria:** UN R48 Annex 13 low-beam activation timing, UN R121 telltales, FMVSS No. 108 / UN R48 lighting installation, and the 100 N window closing-force limit under FMVSS No. 118 / UN R21 are cited from public regulatory sources in [References](#references) and in [book/08-standards/communication-and-diagnostic-standards.md](../08-standards/communication-and-diagnostic-standards.md). They apply by vehicle market and class, not by archetype name.
- **Illustrative ASIL:** ISO 26262 ASIL values in the table are engineering starting points for decomposition exercises. ISO 26262-3 requires a HARA on the specific vehicle function, operating scenarios, and hazard severity / exposure / controllability **(normative)**.
- **Security and update:** [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) and [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) are cited for all three families; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) and [ISO 24089:2023](https://www.iso.org/standard/77796.html) provide the engineering processes.

## 4. Open Questions

- Which of the illustrative ASIL assignments survive a real HARA for each family and trim?
- Which LIN sub-buses migrate to 10BASE-T1S in later `VAR-PSUV-001` derivates?
- Are cargo-body `VAR-CVAN-001` configurations exempt from rear powered-window anti-pinch in each target market?
- Which variant-coding parameters (`REQ-BODY-SYS-029`) must be safety-verified after an OTA campaign?

## Reality Cross-Check

| Claim | Source | Notes |
|---|---|---|
| CAN FD and LIN remain the dominant body-edge buses while Ethernet connects domain or zonal controllers | [VW ID.4 SSP 871213](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf), [LIN 2.2A specification](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [ISO 11898-1:2015](https://www.iso.org/standard/63648.html) | accessed 2026-12-25; OEM training document plus normative / consortium bus specifications |
| Automatic low-beam timing and lamp/telltale compliance are regulated, while ASIL depends on HARA | [UNECE 1958 Agreement - Regulations 41-60 including UN R48](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60), [49 CFR 571.108 / FMVSS No. 108](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108), [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) | accessed 2026-12-25; normative; UN R48 Annex 13 timing is regulatory, ASIL A above is *(illustrative)* |
| Cybersecurity and software-update management are required across vehicle types | [UNECE R155](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security), [UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) | accessed 2026-12-25; normative |

## References

1. [ISO 26262-3:2018 - Concept phase](https://www.iso.org/standard/68385.html) - accessed 2026-12-25.
2. [ISO/SAE 21434:2021 - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
3. [UNECE R155 - Cyber security and CSMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
4. [UNECE R156 - Software update and SUMS](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
5. [ISO 24089:2023 - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
6. [VW ID.4 Electrical and Communication Systems, SSP 871213 (NHTSA)](https://static.nhtsa.gov/odi/inv/2024/INRD-RQ24010-10876.pdf) - accessed 2026-12-25.
7. [ISO 11898-1:2015 - CAN data link layer and physical signalling](https://www.iso.org/standard/63648.html) - accessed 2026-12-25.
8. [LIN Specification Package Revision 2.2A - LIN Consortium](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) - accessed 2026-12-25.
9. [UNECE 1958 Agreement - Regulations 41-60 including UN R48](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-41-60) - accessed 2026-12-25.
10. [49 CFR 571.108 / FMVSS No. 108 - Lamps, reflective devices, and associated equipment](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.108) - accessed 2026-12-25.
