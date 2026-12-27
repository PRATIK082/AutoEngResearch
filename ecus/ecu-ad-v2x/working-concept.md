# ECU-AD-V2X Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-v2x.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-v2x.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-V2X` is the **C-V2X PC5 radio, ITS message codec and V2X trust-validation function** terminated at `ZCU-FL`. It receives authenticated cooperative-intelligence messages (CAM/DENM/SPaT/MCM/BSM-class *(assumption)*) from surrounding vehicles, road-side units and vulnerable-road-user devices, validates the ETSI trust chain, `ITS-AID` + `SSP` service permissions, CRL/CTL revocation state and freshness against the GNSS/PPS time reference, and publishes an **advisory-only `ITSMessage` SOME/IP service** to `ECU-AD-SF` and `ECU-AD-ADS` plus an HMI advisory to `HPC-COCKPIT`. It has **no direct brake, steering or propulsion actuation authority**: every V2X-derived hazard must be corroborated by on-board perception inside `ECU-AD-SF` / `ECU-AD-ADS` before any D2/D1 request, and UN R152 AEBS deactivation during active ADS remains governed by `ECU-AD-DC` (`REQ-AD-FUN-011`).

Working principle in one cycle: (1) `V2X-PC5` demodulates the PC5 sidelink, applies congestion/duty-cycle control and stamps reception against the `IEEE 802.1AS` / GNSS 1-PPS domain time; (2) `V2X-CertVerify` delegates ECDSA verification and certificate-chain validation to the HSM, checks `ITS-AID` and `SSP` permission bits for the received message type, verifies the certificate is not on a fresh CRL and chains to a trusted CTL anchor, and manages pseudonym certificate rotation; (3) `V2X-ITSCodec` decodes ASN.1 PER payloads into SI-unit normalised fields with region and message-version tagging; (4) `V2X-Freshness` enforces the TTL and replay window, gates publication on all trust checks passing, and emits security events to `ECU-SY-DEM` / `ECU-SY-SEC` on rejection; (5) `ECU-AD-SF` converts accepted advisory inputs into tagged world-model hints rather than confirmed tracks.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-V2X` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — stays in `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | V2X messages are advisory inputs only; an untrusted radio must never hold a direct safety actuation channel |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL`** (`USER-47`, G2) | Minimises RF coax loss and harness length; `ZCU-FL` provides eFuse power, GNSS 1-PPS and hardware receive timestamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Consumer on `HPC-ADAS`** — `ECU-AD-SF` / `ECU-AD-ADS` own plausibility | V2X has no fusion authority; semantic adjudication happens next to the world model |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable directly**; V2X health is one input to `ECU-AD-DC` mode arbitration | Loss of V2X reduces cooperative-vehicle awareness but does not by itself trigger MRM |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Modem/HSM SEooC boundary** behind `V2X-CertVerify` and SOME/IP service gateway | Preserves modem assumptions of use; only validated `ITSMessage` objects cross the zone-to-HPC boundary |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` front-left zone controller; consumers on `HPC-ADAS` and `HPC-COCKPIT` | Baseline catalogue |
| **SoC class** | V2X SoC with C-V2X PC5 modem, HSM/ECDSA accelerator and secure key store *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE on `ZCU-FL` (SOME/IP over 100BASE-T1, SecOC/MACsec, UDS over DoIP, Dem/Dcm/NvM) + Adaptive `ara::com` consumer on `HPC-ADAS`; IEEE 802.1AS gPTP and GNSS 1-PPS; ETSI TS 102 941 / TS 103 097 / TS 103 097 trust and revocation | Baseline + standard mapping |
| **Power / thermal** | 3–8 W cruise, <=12 W peak for the V2X module share of `ZCU-FL` *(illustrative)*; 100BASE-T1 PHY and PC5 PA dominate peak; thermal derate reduces TX duty cycle before RX trust verification *(assumption)* | *(illustrative)* / *(assumption)* |
| **Memory / compute** | Static certificate/CRL cache ring sized for regional CTL + CRLs and 256 concurrent pseudonym entries *(assumption)*; HSM queue bounded to 8 verification jobs *(assumption)*; no heap in trust path | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for the "no hazardous advisory from corrupted or stale V2X data" safety requirement; CAL 3 *(assumption)* security target under ISO/SAE 21434 TARA | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: V2X optional safety advisory (CAM/DENM) *(assumption)* · `VAR-PSUV-001`: full V2X + SPaT/GLOSA advisory to `ECU-AD-ADS` *(assumption)* · `VAR-CVAN-001`: regional PC5 profile and heavy-vehicle message set *(assumption)*; unknown signed variant manifest inhibits V2X activation | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-V2X-001`, `HWE-V2X-001`, `REQ-V2X-IF-001`, `REQ-V2X-SEC-001`):

```mermaid
flowchart LR
  RF["C-V2X PC5 antenna and RF front-end"] --> PC5["V2X-PC5 modem and congestion control"]
  GNSS["ECU-AD-MAP GNSS 1-PPS and time"] --> FR["V2X-Freshness time gate"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> FR
  PC5 --> CERT["V2X-CertVerify ETSI trust chain"]
  HSM["ZCU-FL HSM and key store"] --> CERT
  CTL["CTL CRL and ITS-AID SSP cache"] --> CERT
  CERT --> CODEC["V2X-ITSCodec ASN.1 PER decode"]
  CODEC --> FR
  FR -->|"ITSMessage SOME/IP advisory"| SF["ECU-AD-SF world model"]
  FR -->|"Hazard advisory only"| ADS["ECU-AD-ADS"]
  FR -->|"HMI advisory"| HMI["HPC-COCKPIT"]
  FR -->|"Security event"| DEM["ECU-SY-DEM and ECU-SY-SEC"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| PC5
```

Diagram D2 — Trust and safe-state decision (traces `G1`–`G5`, `REQ-V2X-SEC-001`, `REQ-V2X-SAF-002`):

```mermaid
flowchart TD
  A["PC5 frame received"] --> B{"G2 RF front-end at ZCU-FL?"}
  B -->|"yes"| C{"ETSI chain to CTL trust anchor valid?"}
  B -->|"no"| Z["Reject frame and report U1A50 DTC"]
  C -->|"no"| Y["Discard and log revocation or chain fault"]
  C -->|"yes"| D{"ITS-AID and SSP permit message type?"}
  D -->|"no"| Y
  D -->|"yes"| E{"Certificate absent from fresh CRL?"}
  E -->|"no"| Y
  E -->|"yes"| F{"ECDSA signature OK in HSM?"}
  F -->|"no"| Y
  F -->|"yes"| G{"GNSS time valid, TTL and replay window OK?"}
  G -->|"no"| X["Quarantine stale or replayed message"]
  G -->|"yes"| H{"Cross-modality plausibility at ECU-AD-SF?"}
  H -->|"no"| W["Publish low-confidence hint only"]
  H -->|"yes"| I["Publish authenticated ITSMessage advisory"]
  Y --> Y1["Never command actuation"]
  X --> Y1
```

---
