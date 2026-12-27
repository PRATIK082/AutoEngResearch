# ECU-IF-MIC Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md).

## 1. ECU working concept, placement gates, host and envelope

### 1.1 Working concept

`ECU-IF-MIC` is the cabin microphone array and voice front-end on `ZCU-FL`, feeding beamformed PCM over an A2B single-main daisy-chain to `ECU-IF-AUD`, `ECU-IF-VR` and `ECU-IF-ANC`:

1. `SWC-IF-MIC-BEAM` acquires synchronised microphone channels from the A2B daisy-chain (48 kHz main sync, < 50 µs deterministic transport, 16-bit control CRC) and performs beamforming and acoustic echo-reference alignment for driver/occupant zone selection [R1].
2. `SWC-IF-MIC-VAD` computes voice activity detection (`vad_flag`), wake-word pre-gate and signal-quality metrics; it publishes `mic_pcm` only to authorised consumers and suppresses transmission when the hardware mute is asserted [R2][R6].
3. `SWC-IF-MIC-MUTE` enforces a **hardware mute interlock** independent of software, drives a user-visible recording indication through `ECU-IF-IC` / `ECU-IF-DISP`, authenticates mute-state diagnostic writes with UDS `0x29` (distinct from `0x27`), and reports gPTP-stamped privacy/security events [R3][R4][R5].

Three invariants govern all design decisions:

- **Hardware mute dominance:** a physical mute interlock or detected mic fault disables PCM output regardless of software state; no cloud ASR or safety-critical function may depend on the cabin array [R6].
- **Privacy by design:** recording indication is visible whenever the microphone is live, and voice frames are never broadcast to arbitrary QM guests or external back-ends without Automotive API Gateway authorisation [R4][R8].
- **A2B topology honesty:** the transport is a **single-main multi-subordinate daisy-chain**, not a ring; a broken segment is bypassed or isolated by rerouting the chime/ANC path rather than assuming ring closure [R1].

### 1.2 Placement gate evaluation (G1-G5)

| Gate | Question | Decision for `ECU-IF-MIC` | Rationale |
|---|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop? | **Not triggered** *(assumption)* | QM audio front-end with no actuator path; mute interlock is a safety/privacy mechanism, not a vehicle control loop |
| `G2` | Regional I/O, local bus, high channel count, local power switching? | **Active — primary** | Multi-channel microphone pods, A2B main/subordinate daisy-chain, LIN local diagnostics and `ZCU-FL` power switching |
| `G3` | Cross-zone fusion, cloud/PKI, OTA campaign, central orchestration? | **Not active** *(assumption)* | ASR intent dispatch and VSS/VISS authorisation live on `HPC-COCKPIT` / `HPC-CENTRAL` |
| `G4` | Safety redundancy or variant portability with independent power/clock? | **Not triggered** *(assumption)* | No independent safety redundancy; `ECU-IF-ECL` retains its own crash-survivable eCall microphone |
| `G5` | Certified legacy black-box algorithm retained? | **Not triggered** *(assumption)* | No certified legacy beamforming black box is carried over |

**Active gate set:** `G2` — consistent with D5 domain §6 (18/18 D5 IDs) and the canonical catalogue entry.

### 1.3 Host, SoC class, stack and power/thermal envelope

| Attribute | Allocation | Source / marker |
|---|---|---|
| Physical host | `ZCU-FL` audio front-end / main A2B node | Catalogue + D5 §6 (2026-12-26) |
| SoC class *(illustrative selection)* | Audio MCU with A2B main transceiver, PDM/I2S microphone pod inputs, hardware mute switch and LIN transceiver | D5 §6 `Audio MCU`; part selection *(assumption)* |
| Software stack | AUTOSAR Classic for deterministic A2B TDMA, beamforming and hardware mute interlock; LIN diagnostics and UDS over DoIP gateway *(assumption)* | [R1][R2][R5] + *(assumption)* |
| External protocols | A2B single-main daisy-chain (48 kHz main sync, < 50 µs transport, 16-bit control CRC), LIN, SOME/IP via `ECU-IF-AUD`, UDS ISO 14229-1:2026 | [R1][R2][R5] + D5 §5.10 |
| Nominal supply / power | 12 V nominal LV bus *(illustrative)*; A2B phantom-powered microphone pods *(illustrative)*; front-end 1.5 W typical *(illustrative)* | *(illustrative)* |
| Quiescent / sleep | Stay-alive < 0.02 W *(assumption)*; mute interlock remains active in all power modes | *(assumption)* |
| Thermal / EMC | MCU junction limit 105 degC *(illustrative)*; UN R10 EMC and ISO 16750 / LV 124 transients | *(illustrative)* + D5 `ENV-IF-001` |

### 1.4 Variant applicability

| Variant | Mic pod count | Beamforming zones | Notes |
|---|---|---|---|
| `VAR-CEV-001` (compact EV) | 2-4 pods *(assumption)* | Driver + front passenger *(assumption)* | A2B span <= 15 m per segment [R1] |
| `VAR-PSUV-001` (premium SUV) | 6-8 pods *(assumption)* | Driver + all rows + ANC reference [R1] | Full voice and ANC reference content |
| `VAR-CVAN-001` (commercial van) | 4 pods *(assumption)* | Driver + cabin zone *(assumption)* | Privacy recording indication mandatory [R8] |

### 1.5 Overall ECU block architecture (Diagram 1 — `flowchart`)

Traces `SYS2-MIC-001`, `HWE-MIC-001`, `SEC-MIC-001`..`003`.

```mermaid
flowchart LR
  subgraph ZCU["ZCU-FL audio front-end"]
    POD["Cabin mic pods PDM or I2S"]
    A2B["A2B main node 48 kHz sync"]
    BEAM["SWC-IF-MIC-BEAM"]
    VAD["SWC-IF-MIC-VAD"]
    MUTE["SWC-IF-MIC-MUTE hardware interlock"]
    MCU["Audio MCU and LIN transceiver"]
  end
  subgraph OUT["Consumers and indication"]
    AUD["ECU-IF-AUD A2B main audio"]
    VR["ECU-IF-VR and ECU-IF-GEST"]
    ANC["ECU-IF-ANC reference"]
    ECL["ECU-IF-ECL separate eCall mic"]
    IC["ECU-IF-IC and ECU-IF-DISP recording indication"]
    SEC["ECU-SY-SEC and ECU-SY-SOC"]
    DIAG["ECU-NW-DIAG OBD and DoIP"]
  end
  POD --> A2B
  A2B --> BEAM
  BEAM --> VAD
  VAD -- "mic_pcm and vad_flag" --> AUD
  AUD --> VR
  AUD --> ANC
  MUTE -- "Hardware PCM gate" --> A2B
  MUTE --> IC
  MUTE --> SEC
  MCU --> MUTE
  DIAG -- "UDS 0x29 and 0x22" --> MUTE
  ECL -. "Independent crash-survivable path" .-> AUD
```

---
