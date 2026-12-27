# SWC-AD-GNSS-TIME

**Parent ECU:** `ECU-AD-GNSS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-gnss.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-gnss.md).

### 6.4 `SWC-AD-GNSS-TIME` — 1PPS / ToA Discipline and Holdover Guard

**Role:** convert validated UTC time into a disciplined 1PPS/ToA stroke (strobe) for `ECU-NW-TSYNC`, detect discontinuities and enforce a dual-inverted `TimeValid` gate so a spoofed clock cannot poison the gPTP grandmaster. Traces `REQ-AD-GNSS-FUN-005`, `REQ-AD-GNSS-PRF-003`, `REQ-AD-GNSS-IF-004`, `REQ-AD-GNSS-SAF-004`, D7 G3.

**AUTOSAR partitioning:** Classic safety MCU strobe driver with hardwired enable (ASIL-D *(illustrative)*) plus Adaptive status publisher on `HPC-ADAS`; local oscillator holdover supervised by `ECU-NW-TSYNC` dual-domain hot standby per IEEE 802.1AS-2025 / 802.1ASdm-2024.

**Interface / signal / service contract:**

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `ValidatedUtc` | in | `SWC-AD-GNSS-POS`, `SWC-AD-GNSS-INT` | 20 ms *(illustrative)* | UTC seconds/ns, leap-second valid, integrity mask |
| `TimeValid` | out | `ECU-NW-TSYNC` | 1 Hz strobe + 10 ms status | dual-inverted hardware gate; deasserted on any spoof/time-step verdict |
| `TimeDriftStatus` | out | `ECU-NW-TSYNC`, `ECU-AD-DC`, `SWC-AD-GNSS-DIA` | 100 ms *(illustrative)* | oscillator offset, holdover duration, discontinuity counter; E2E Profile 5 |

Diagram D19 — `SWC-AD-GNSS-TIME` architecture and hardwired gate:

```mermaid
flowchart LR
    U["ValidatedUtc from POS"] --> STEP["Clock step and rate detector"]
    V["IntegrityVerdict from INT"] --> AND["Dual-inverted TimeValid gate"]
    STEP --> AND
    OSC["Local OCXO TCXO oscillator assumption"] --> STEP
    AND --> PPS["1PPS and ToA strobe to ECU-NW-TSYNC"]
    AND --> ST["TimeDriftStatus over SOME/IP and CAN FD"]
    GM["ECU-NW-TSYNC hot standby domain"] --> ST
```

Diagram D20 — `SWC-AD-GNSS-TIME` decision with explicit fail-safe branch:

```mermaid
flowchart TD
    A["UTC update and integrity verdict"] --> B{"IntegrityVerdict allows time?"}
    B -->|"no"| F["Fail-safe: deassert TimeValid and freeze discipline"]
    B -->|"yes"| C{"Step within 1 ms assumption and rate within bound?"}
    C -->|"no"| F
    C -->|"yes"| D{"UTC traceability and leap second valid?"}
    D -->|"no"| F
    D -->|"yes"| E["Assert TimeValid and emit 1PPS ToA"]
    F --> G["Increment discontinuity counter and report DID F7A5"]
```
