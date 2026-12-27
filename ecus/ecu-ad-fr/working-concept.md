# ECU-AD-FR Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-fr.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-FR` is the **multi-instance 76–77 GHz FMCW radar front-end** (one front long-range instance plus corner instances as equipped), hosted at `ZCU-FL` / `ZCU-FR` and supplying `ECU-AD-RC` / `ECU-AD-SF` (front perception/fusion) and `ECU-AD-BSM` (corner occupancy). It performs chirp scheduling, range/Doppler/angle FFT, CFAR detection, clustering and object/track generation within its own supplier-oriented partition, then exports ISO 23150-11 radar detection-level / feature-level and ISO 23150-2 object-level logical data with ISO 23150-20 sensor health, performance and calibration signals. A high-bandwidth raw Doppler / radar-cube export over 100BASE-T1 or 1000BASE-T1 is an optional variant *(assumption)*. It has **no brake or steering authority**: radar objects are consumed by `ECU-AD-RC` / `ECU-AD-SF` and independently checked by `ECU-AD-CA` on `SAFETY-ISLAND` before any UN R152 AEBS request reaches D2.

Working principle in one cycle: (1) `FR-MMICCtrl` configures the FMCW chirp sequence, transmit/receive channels and radome heater via the zone eFuse, monitoring MMIC temperature, PLL lock and antenna mismatch; (2) `FR-DopplerDSP` runs range FFT, Doppler FFT, angle estimation, CFAR peak detection and clustering with static memory caps; (3) `FR-ObjGen` associates detections into tracks, estimates range/range-rate/azimuth/RCS *(illustrative)* and covariance, stamps each object with the hardware capture time referenced to `IEEE 802.1AS` gPTP, and formats ISO 23150-11 / -2 / -20 logical signals; (4) `FR-E2ETx` protects the object stream with AUTOSAR E2E Profile 5 and SecOC (CAN FD for corner objects, 100BASE-T1 + SOME/IP or DDS for front objects), exposes UDS over DoIP, and reports degradation (radome icing, RF interference, E2E faults) to `ECU-AD-DC` via `ECU-AD-RC`.

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Rule from baseline | Decision for `ECU-AD-FR` | Rationale |
|---|---|---|---|
| **G1** | Emergency deceleration / steering supervision on independent lockstep safety MCU with separate power, clock and CAN FD | **Not hosted here** — `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | Radar is a sensor SEooC producer; a radar-only fault must never reach D2 unchecked |
| **G2** | Terminate analogue / RF / short-reach sensors in the nearest zone controller | **Primary placement: `ZCU-FL` (front) and `ZCU-FR` (corner)** (`WEB-B`, G2) | Minimises RF feed loss and harness length; ZCU supplies eFuse power, heater control and capture stamps |
| **G3** | Centralise cross-zone fusion and compute-bound perception/planning on `HPC-ADAS` | **Consumer on `HPC-ADAS`** — `ECU-AD-RC` / `ECU-AD-SF` | Cross-modal radar-camera association needs the shared timebase and calibrated extrinsics on HPC |
| **G4** | Split L3/L4 fail-operational functions across HPC and independent safety-island supervisor | **Not applicable directly**; radar health feeds `ECU-AD-DC` ODD/health vector | Radar loss degrades ODD/capability, not an independent MRM trigger by itself |
| **G5** | Keep supplier-certified front-end algorithms in their own partition behind a secured gateway | **Primary placement rule** — radar MMIC/DSP SEooC behind ISO 23150 / secured gateway | Preserves supplier assumptions of use; consumers integrate only through standardised logical interfaces |

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Derivation | Status |
|---|---|---|
| **Host** | `ZCU-FL` (front instance) and `ZCU-FR` (corner instances); consumers on `HPC-ADAS` | Baseline catalogue |
| **SoC class** | Radar MMIC (76–77 GHz FMCW) + radar signal-processing MCU / DSP, HSM, radome heater driver *(illustrative selection; no specific part number mandated)* | *(illustrative)* |
| **Stack** | AUTOSAR Classic RTE on `ZCU-FL/FR` (CAN FD and 100BASE-T1, SOME/IP or DDS publisher, E2E Profile 5, SecOC, Dem/Dcm/NvM, UDS over DoIP via zone gateway); Adaptive `ara::adi::sensoritf` consumer on `HPC-ADAS`; IEEE 802.1AS gPTP | Baseline + standard mapping |
| **Power / thermal** | Front long-range radar head 3–6 W and corner radar 1.5–3 W each *(illustrative)*; radome heater added peak load shed by `ECU-EN-EFUSE` during crank dip; thermal derate reduces non-safety raw-Doppler export before object generation | *(illustrative)* |
| **Memory / compute** | Static ADC/FFT buffers and bounded track pool *(assumption: <=128 detections, <=32 tracks per frame)*; no heap; FFT/DSP WCET measured at worst-case temperature *(assumption)* | *(assumption)* |
| **Safety target** | ASIL-B *(illustrative)* for front/corner radar object integrity; ASIL-D *(illustrative)* AEBS safety goal is satisfied only via `ECU-AD-RC` fusion and `ECU-AD-CA` independent evaluation; CAL 2 *(assumption)* for diagnostic/calibration protection | *(illustrative)* / *(assumption)* |
| **Variant applicability** | `VAR-CEV-001`: front long-range + two corner radars for UN R152 AEBS and UN R151 Amd.1 BSIS *(assumption)* · `VAR-PSUV-001`: front + four corner radars with optional raw Doppler export to `ECU-AD-SF` *(assumption)* · `VAR-CVAN-001`: wider front corridor and heavy-vehicle detection profile *(assumption)* | *(assumption)* |

Diagram D1 — Block architecture (traces `SYS2-FR-001`, `HWE-FR-001`, `REQ-FR-IF-001`, `REQ-FR-SAF-001`):

```mermaid
flowchart LR
  RF["76 to 77 GHz antenna and radome heater"] --> MMIC["FR-MMICCtrl chirp scheduler"]
  EFUSE["ECU-EN-EFUSE heater power"] --> RF
  MMIC --> DSP["FR-DopplerDSP FFT CFAR cluster"]
  DSP --> OBJ["FR-ObjGen tracks and ISO 23150 logical signals"]
  TSYNC["ECU-NW-TSYNC gPTP grandmaster"] --> OBJ
  OBJ --> TX["FR-E2ETx E2E Profile 5 and SecOC"]
  TX -->|"CAN FD corner objects"| BSM["ECU-AD-BSM"]
  TX -->|"100BASE-T1 front objects"| RC["ECU-AD-RC and ECU-AD-SF"]
  RC -->|"Independent plausibility"| CA["ECU-AD-CA SAFETY-ISLAND"]
  TX -->|"RadarHealth and degradation"| DC["ECU-AD-DC"]
  TST["Tester via DoIP"] -->|"UDS 0x19 0x22 0x2E 0x31 0x34 to 0x37"| TX
```

Diagram D2 — Radar processing and fail-silent decision (traces `G1`–`G5`, `REQ-FR-SAF-002`, `REQ-FR-FUN-003`):

```mermaid
flowchart TD
  A["Chirp frame and hardware capture stamp"] --> B{"G2 MMIC PLL temperature and heater OK?"}
  B -->|"no"| Z["Fail-silent object output and set U1A1C DTC"]
  B -->|"yes"| C{"ADC sample buffer within static cap?"}
  C -->|"no"| Z
  C -->|"yes"| D["Range Doppler angle FFT and CFAR"]
  D --> E{"Detections and cluster count within caps?"}
  E -->|"no"| Y["Truncate to bounded caps and set overflow flag"]
  E -->|"yes"| F["Track update and ISO 23150 formatting"]
  Y --> F
  F --> G{"G5 E2E Profile 5 and SecOC and timestamp OK?"}
  G -->|"no"| Z
  G -->|"yes"| H["Publish radar object list and SensorHealthInformation"]
```

---
