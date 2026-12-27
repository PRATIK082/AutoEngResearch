# ECU-AD-DMS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dms.md).

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-AD-DMS` is a cabin-facing vision function that continuously observes the driver with a near-infrared (NIR) camera, estimates face/eye geometry, gaze direction, head pose and eyelid closure, and converts those observations into two distinct safety outputs: (a) driver state warnings and adaptive support interventions for L2 and Euro NCAP Driver Engagement, and (b) a regulatory driver-availability verdict for UN R157 ALKS L3 operation. It is a **virtual ECU partition**, not a discrete metal box: the NIR sensor terminates at the cabin optical front-end while inference, availability arbitration and HMI coupling run inside `HPC-COCKPIT` behind a privacy-restricted partition, with authenticated services toward `HPC-ADAS` and `SAFETY-ISLAND`.

| Attribute | Canonical / derived value | Basis |
|---|---|---|
| Canonical ID / name | `ECU-AD-DMS` — Driver Monitoring System ECU | Master catalogue row 86 |
| Input provenance | USER-45 | Master catalogue |
| Host | `HPC-COCKPIT`, cabin-facing HMI sharing | Master catalogue; D3 domain Sec. 2 |
| SoC class | Vision SoC / HPC partition with deterministic NPU and safety wrapper | Master catalogue |
| Stack | SOME/IP + SOME/IP-SD, DDS, DoIP, UDS, SecOC / MACsec | Master catalogue; AUTOSAR R24-11 baseline |
| Safety | ASIL-B *(illustrative)*; FFI-protected ASIL-D *(illustrative)* safety interface | Master catalogue; `REQ-AD-SAF-004` |
| Placement | HPC with G5 sensor SEooC boundary; G1/G4 interface for L3 fallback | Master catalogue; D3 domain Sec. 2 |

### 1.1 Placement Gate Decision (G1–G5)

| Gate | Applies to `ECU-AD-DMS`? | Decision and rationale |
|---|---|---|
| **G1** | Interface only | Emergency braking/steering supervision remains on an independent lockstep `SAFETY-ISLAND` MCU with separate power, clock and CAN FD (`REQ-AD-SAF-003`). DMS never commands actuators directly; it supplies an availability/transition-demand input. |
| **G2** | Partial | Cabin NIR sensor deserialisation and LED current limiting sit at the nearest cabin sensor interface / zone eFuse boundary to minimise analogue loss and harness length; raw pixels are not routed across the vehicle backbone. |
| **G3** | No | Compute-bound multi-sensor world model and planning stay on `HPC-ADAS`; DMS inference stays local to `HPC-COCKPIT` to avoid raw cabin image egress and to preserve partition-level FFI. |
| **G4** | Interface only | In L3, DMS status is one of two independent availability criteria feeding `ECU-AD-ADS` and the `SAFETY-ISLAND` fallback supervisor; failure of the cockpit SoC shall not mask an unavailable driver. |
| **G5** | **Primary gate** | Supplier-certified NIR front-end object generation (face box, landmarks, illumination quality) stays inside its own isolated partition; derived numeric driver-state outputs cross a secured gateway under SEooC assumptions of use. |

### 1.2 Power, Thermal and Resource Envelope

| Parameter | Value | Status / trace |
|---|---|---|
| DMS subsystem electrical budget | 2–4 W nominal *(illustrative)* | D3 `REQ-AD-ENV-004`; covers NIR imager, LED illumination and partition compute share |
| NIR LED illumination | Pulsed current-limited drive with photodiode feedback; eye-safety verification required at certification *(assumption)* | Cabin optical safety; no unverified numeric limit asserted |
| Partition compute reservation | <=60 % steady-state NPU/CPU share *(assumption: static resource group per REQ-AD-PRF-007)* | FFI against QM cabin infotainment on `HPC-COCKPIT` |
| Thermal derate policy | Shed non-safety HMI effects and raise exposure frame-skipping before any reduction of availability publication rate *(assumption)* | Aligned with `REQ-AD-ENV-003` |
| Supply and EMC | UN R10 EMC and ISO 16750 cabin temperature, humidity, mechanical and chemical loading | `REQ-AD-ENV-001` |
| Frame cadence | 30–60 fps NIR capture *(illustrative)*; 20 ms availability arbitration *(illustrative)* | D3 `REQ-AD-PRF-005`; this dossier |

### 1.3 Variant Applicability

| Variant | DMS configuration and regulatory scope |
|---|---|
| `VAR-CEV-001` *(assumption: base electric vehicle)* | DMS mandatory; L2 drowsiness, long/short distraction and phone-use warnings; Euro NCAP Driver Engagement target where rated; L3 `ECU-AD-ADS` dual-compute channel optional (`REQ-AD-CFG-001`). |
| `VAR-PSUV-001` *(assumption: premium SUV)* | Full feature set: all Euro NCAP 2026 transient and non-transient states, adaptive Forward/Lane Support Sensitivity, Emergency Function coupling and UN R157 driver-availability recognition for L3 ALKS (`REQ-AD-CFG-002`). |
| `VAR-CVAN-001` *(assumption: commercial van)* | Drowsiness/attention baseline; when ALKS is type-approved for heavy vehicles, presence and availability criteria apply per UN R157 heavy-vehicle extension; parking/night-vision disabled (`REQ-AD-CFG-003`). |

Signed variant manifest at boot selects the parameter set; an unknown or tampered manifest fails silent the DMS activation gate (`REQ-AD-CFG-004`).

---
