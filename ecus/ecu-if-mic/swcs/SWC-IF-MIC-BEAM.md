# SWC-IF-MIC-BEAM

**Parent ECU:** `ECU-IF-MIC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-mic.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-mic.md).

### 5.1 `SWC-IF-MIC-BEAM` — A2B Acquisition & Zone Beamforming

**Responsibility:** Lock A2B 48 kHz main sync, verify 16-bit control CRC, enumerate subordinate pods, detect open/short faults and beamform zone-selective PCM. AUTOSAR **Classic (CP)** QM on `ZCU-FL`. Traces `FR-MIC-001`, `FR-MIC-004`, `PERF-MIC-001`, `IF-MIC-001`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  POD["Cabin mic pods PDM or I2S"] --> A2B["A2B main transceiver and 48 kHz sync"]
  A2B --> CRC["Control CRC and link status check"]
  CRC --> PODMAP["Pod enumeration and fault mask"]
  PODMAP --> BEAM["Zone beamforming and delay alignment"]
  REF["A2B sync and audio focus zone"] --> BEAM
  BEAM --> OUT["Zone PCM and pod_fault_mask"]
  CRC -- "CRC or segment break" --> FS["Fail-safe: mute affected segment and report DFC"]
  FS --> DEM["Dem event reporter"]
  PODMAP --> LIN["LIN pod fault diagnostics"]
```

#### 5.1.2 Decision flowchart — A2B health and fail-safe branch (Diagram 4 — `flowchart`)

Traces `FR-MIC-001`, `FR-MIC-004`, `IF-MIC-001`; reflects single-main daisy-chain rather than ring topology [R1].

```mermaid
flowchart TD
  START["A2B frame received"] --> SYNC["48 kHz main sync locked"]
  SYNC -- "No" --> FS["Fail-safe: gate PCM and report B22A1"]
  SYNC -- "Yes" --> CRC["16-bit control CRC valid"]
  CRC -- "No" --> FS
  CRC -- "Yes" --> POD["All configured pods responding"]
  POD -- "No" --> ISO["Isolate faulty daisy-chain segment and set pod_fault_mask"]
  POD -- "Yes" --> BEAM["Beamform active zone"]
  ISO --> ANC["Request ANC mute and chime reroute via ECU-IF-AUD"]
  ISO --> DEM["Latch DFC"]
  BEAM --> MUTECHK["Hardware mute open"]
  MUTECHK -- "No" --> GATE["Fail-safe: discard PCM"]
  MUTECHK -- "Yes" --> PUB["Publish zone PCM"]
  FS --> END["End"]
  ANC --> END
  DEM --> END
  GATE --> END
  PUB --> END
```

#### 5.1.3 Interaction sequence — boot sync and segment break (Diagram 5 — `sequenceDiagram`)

Traces `UC-MIC-001`, `UC-MIC-004`, `IF-MIC-001`.

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant BEAM as "SWC-IF-MIC-BEAM"
  participant PODS as "A2B subordinate mic pods"
  participant AUD as "ECU-IF-AUD"
  participant ANC as "ECU-IF-ANC"
  participant DEM as "ECU-SY-DEM"
  PWR->>BEAM: "power_mode = RUN"
  BEAM->>PODS: "A2B 48 kHz main sync and control CRC"
  PODS-->>BEAM: "Pod enumeration and PCM TDMA slots"
  BEAM-->>AUD: "Zone PCM with pod_fault_mask"
  Note over BEAM,PODS: "Daisy-chain segment break downstream"
  PODS-->>BEAM: "Control CRC loss and pod timeout"
  BEAM->>BEAM: "Isolate faulty segment and set fail-safe mute"
  BEAM->>AUD: "Request chime reroute around break"
  BEAM->>ANC: "Request ANC mute on mic fault"
  BEAM->>DEM: "Latch DFC with pod_fault_mask snapshot"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-MIC-BEAM`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | A2B subordinate PCM/TDMA slots, 48 kHz main sync, 16-bit control CRC, pod fault flags, active audio zone | [R1] |
| Outputs | Beamformed `mic_pcm`, `pod_fault_mask`, `a2b_link_state`, Dem events | D5 §6 signal set |
| Scheduling | 48 kHz A2B TDMA frame *(< 50 µs transport [R1])*; 10 ms fault supervision task *(illustrative)* | [R1] + *(illustrative)* |
| Calibration | Pod count and geometry, A2B span <= 15 m per segment [R1], beamformer coefficients *(assumption)* | [R1] + *(assumption)* |
| Failure modes / DTC | Pod open/short or A2B link break `B22A1` *(illustrative)*; lost `power_mode` `U0100` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC + `pod_fault_mask` snapshot; `0x31` A2B loopback requires `0x29` Authentication | [R5] + *(assumption)* |
