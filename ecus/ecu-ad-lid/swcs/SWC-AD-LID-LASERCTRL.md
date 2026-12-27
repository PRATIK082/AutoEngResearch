# SWC-AD-LID-LASERCTRL

**Parent ECU:** `ECU-AD-LID`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-lid.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-lid.md).

### 6.1 `SWC-AD-LID-LASERCTRL` — Eye-Safety Interlock and Optical Health

**Responsibility:** supervise IEC 60825-1 Class 1 *(assumption)* firing interlocks, laser current, APD/SPAD bias, cover-glass heater and optical window temperature, and publish `FiringEnable` plus laser health. Traces `REQ-LID-FUN-001`, `REQ-LID-SAF-002`, `REQ-LID-ENV-001`, `UTP-LID-001`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `LaserCmd` | in | `ECU-AD-LID` scan scheduler | 10–20 Hz *(illustrative)* | Firing pattern, sector ID, eye-safety mode |
| `OpticalTelemetry` | in | Sensor head | 10 ms *(illustrative)* | mA, V, deg C, window contamination estimate |
| `FiringEnable` | out | `SWC-AD-LID-TDC` | per scan slice | Dual-inverted interlock + reason code |
| `LaserHealth` | out | `SWC-AD-LID-PACKETISE`, `ECU-AD-DC` | 10 ms *(illustrative)* | Class 1 interlock status, APD bias, heater/soiling flags |

Diagram D8 — `LASERCTRL` block architecture:

```mermaid
flowchart LR
  CMD["LaserCmd and OpticalTelemetry"] --> CLASS["Class 1 eye-safety interlock check"]
  CLASS --> BIAS["Laser current and APD bias regulator"]
  BIAS --> THERM["Thermal and window soiling monitor"]
  THERM --> LATCH["Dual-inverted firing enable"]
  LATCH --> OUT["FiringEnable and LaserHealth"]
```

Diagram D9 — `LASERCTRL` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Evaluate firing request and optical telemetry"] --> B{"Eye-safety interlock and enclosure closed?"}
  B -->|"no"| Z["Fail-safe disable firing and report U1A82"]
  B -->|"yes"| C{"Laser current, APD bias and temperature in range?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Window heater or soiling fault active?"}
  D -->|"yes"| E["Permit firing if safe, set soiling degradation flag"]
  D -->|"no"| F["Set dual-inverted FiringEnable"]
  E --> F
```

Diagram D10 — `LASERCTRL` sequence:

```mermaid
sequenceDiagram
  participant SCH as "Scan scheduler"
  participant HEAD as "Optical head telemetry"
  participant LC as "LASERCTRL"
  participant TDC as "TDC"
  participant PK as "PACKETISE"
  SCH->>LC: "LaserCmd for next scan slice"
  HEAD->>LC: "Laser current APD bias window temperature"
  LC->>TDC: "FiringEnable dual-inverted"
  LC->>PK: "LaserHealth OK"
  Note over HEAD,PK: "Fault injection: APD bias out of range"
  HEAD-->>LC: "Bias fault and cover-glass icing"
  LC->>TDC: "Disable FiringEnable and report U1A82"
```

**Scheduling / failure modes:** `LID_LaserGuard()` 10 ms *(illustrative)*, WCET <1 ms *(assumption)*; dual-inverted interlock; faults `U1A16` LiDAR degraded, `U1A80` timestamp discontinuity (PTP), `U1A81` FPGA/bitstream fault, `U1A82` laser/APD interlock fault (immediate), `U1A83` thermal/soiling exceedance. MISRA C:2025 / CERT C compliant; no heap or recursion.
