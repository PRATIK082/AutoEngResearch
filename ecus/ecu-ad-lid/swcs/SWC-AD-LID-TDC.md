# SWC-AD-LID-TDC

**Parent ECU:** `ECU-AD-LID`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

### 6.2 `SWC-AD-LID-TDC` — Bounded Range and Intensity Conversion

**Responsibility:** convert raw TDC return slices into calibrated range/intensity points using signed calibration constants, rejecting saturated and out-of-range returns with deterministic loop bounds. Traces `REQ-LID-FUN-002`, `REQ-LID-PRF-003`, `REQ-LID-IF-001`, `UTP-LID-002`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `RawReturnSlice` | in | Optical head via `ZCU-FL` | 10–20 Hz *(illustrative)* | TDC ticks, intensity, sector ID; CRC-32 |
| `FiringEnable` | in | `SWC-AD-LID-LASERCTRL` | per scan slice | Dual-inverted interlock |
| `TdcCalibration` | in | `SWC-AD-LID-PACKETISE` | boot + on calibration | Signed range offset, intensity LUT, CRC and version |
| `CalibratedPoints` | out | `SWC-AD-LID-PACKETISE` | 10–20 Hz *(illustrative)* | Range in m, normalized intensity, quality flags |

Diagram D11 — `TDC` block architecture:

```mermaid
flowchart LR
  RAW["RawReturnSlice and FiringEnable"] --> SAT["Saturation and range gate"]
  SAT --> CONV["Fixed-point tick to metres conversion"]
  CAL["Signed TDC calibration and intensity LUT"] --> CONV
  CONV --> QUAL["Return-quality and aerosol filter"]
  QUAL --> OUT["CalibratedPoints publisher"]
```

Diagram D12 — `TDC` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Receive RawReturnSlice"] --> B{"FiringEnable dual-inverted valid?"}
  B -->|"no"| Z["Discard slice and report U1A82"]
  B -->|"yes"| C{"CRC-32 and slice bound valid?"}
  C -->|"no"| E["Report U1A84 and request partial-scan veto"]
  C -->|"yes"| D["Convert ticks with static cap on returns"]
  D --> G{"Returns saturated or beyond calibrated range?"}
  G -->|"yes"| H["Drop invalid returns and set quality flags"]
  G -->|"no"| I["Publish CalibratedPoints"]
  H --> I
```

Diagram D13 — `TDC` sequence:

```mermaid
sequenceDiagram
  participant HEAD as "Optical head"
  participant LC as "LASERCTRL"
  participant TDC as "TDC"
  participant PK as "PACKETISE"
  HEAD->>LC: "Firing request and telemetry"
  LC->>TDC: "FiringEnable dual-inverted"
  HEAD->>TDC: "RawReturnSlice with CRC-32"
  TDC->>PK: "CalibratedPoints and quality flags"
  Note over HEAD,PK: "Fault injection: saturated return burst"
  HEAD-->>TDC: "Saturated ticks exceeding static cap"
  TDC->>PK: "Truncated points and U1A84 quality flag"
```

**SWE.3 / SWE.4 design rules:** fixed-point tick-to-metre scaling *(assumption)*, static return-array cap *(assumption: <=65536 points per slice)*, bounded loops, explicit initialisation, MISRA C:2025 / CERT C compliance; `LID_TdcConvert()` WCET 3–6 ms *(assumption)*.
