# D5 — Infotainment, Connectivity & HMI Domain Architecture

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1–SWE.4  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)  
**Baseline:** [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md) · [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Related:** [zonal-allocation-matrix.md](../zonal-allocation-matrix.md) · [soc-and-compute-platforms.md](../soc-and-compute-platforms.md) · [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md) · [vehicle-flows-and-sequence-diagrams.md](../vehicle-flows-and-sequence-diagrams.md) · [module-application-catalogue.md](../module-application-catalogue.md) · [level-chain.md](../level-chain.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Network topologies](../../03b-networks/README.md) · [ECU packages](../../../ecus/README.md)

---

## 1. Domain charter and architectural boundaries

Domain D5 covers the 18 canonical entries derived from `USER-31..39`, two web-inventory items and seven SDV-native additions in [ecu-master-catalogue.md](../ecu-master-catalogue.md). It is the only domain where **quality-managed consumer software and safety-relevant driver information coexist on the same physical compute host** (`HPC-COCKPIT`), and where **external radio interfaces** (cellular, Wi-Fi, Bluetooth, UWB, GNSS, V2X relay) create the widest attack surface in the vehicle. The central engineering problem is therefore freedom from interference (FFI) both in time and in safety integrity, plus authenticated external connectivity governed by ISO/SAE 21434 and UNECE R155/R156.

The physical split follows the placement gates G1–G5 of [sdv-architecture-overview.md](../sdv-architecture-overview.md):

- **`HPC-COCKPIT` (upper tier)** hosts virtualised IVI, cluster, HUD graphics compositing, navigation, voice, gesture, ANC DSP, rear-seat entertainment, media flow and the safety-isolated tell-tale / AR warning overlay. Gate **G3** (graphics, fusion of vehicle state, cross-zone service orchestration) drives consolidation; gate **G4** adds an ASIL-B safety island partition for the tell-tale and AR warning path so a Linux/QNX guest crash cannot suppress mandatory warnings *(illustrative ASIL allocation)*.
- **`ZCU-FL` (front-left zone)** terminates the radio and cabin-front rim: telematics front-end share, eCall modem, Wi-Fi/BT/UWB combo, digital-key secure element, cabin microphone array, and the overhead solar/antenna feeders. Gate **G2** (regional I/O and local power switching) plus gate **G4** (independent emergency-call supply and key storage) keep these as zonal-attached hardware rather than pure software partitions.
- **`ZCU-RR` (rear-right zone)** hosts the premium amplifier/DSP (`ECU-IF-AMP`), the single-point audio bus termination for rear speakers and subwoofer, reducing analogue speaker wiring to a digital A2B daisy-chain *(illustrative topology)*.
- **`HPC-CENTRAL` (middle tier)** terminates authenticated fleet, OTA and security back-end channels for `ECU-IF-TEL` and `ECU-IF-ECL` through `ECU-NW-CGW` / `ECU-SY-SEC`, so cockpit guests never hold a direct unmediated path to the internet.

Safety-signals contract with other domains: `HPC-ADAS` publishes ADAS state, MRM state and AR overlay primitives over DDS/SOME/IP; `ECU-PT-VCU` and `ECU-CH-ESC` publish drive-ready, gear, speed and brake-lamp status over secured CAN FD gateway; `ECU-EN-PWR` publishes power mode and load-shedding requests; `ECU-SY-DEM` receives DFC/DTC events from every D5 partition. Cockpit must never generate propulsion or braking commands: all driver requests for drive mode or climate flow through `HPC-CENTRAL` arbitration.

## 2. Per-ECU catalogue (all 18 D5 canonical IDs)

Safety, SoC and power figures below are *(illustrative)* pending OEM HARA/TARA, thermal design and platform selection. Variant columns use the archetypes of [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and are *(assumption)* content mappings.

| Canonical ID | Name | Input | Host / Runtime | SoC class *(illustrative)* | Primary stack | Safety *(illustrative)* | Placement / Gate | Core responsibility and principal signals | CEV | PSUV | CVAN |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `ECU-IF-ICU` | Infotainment Control Unit / IVI Head Unit | USER-31 | `HPC-COCKPIT` guest VM | Cockpit SoC + hypervisor | SOME/IP, AUTOSAR AP, TLS 1.3 | ASIL-B warning display, QM media | HPC / G3+G4 | Media, app runtime, settings, HMI shell; consumes `veh_speed`, `gear_state`, `power_mode` | Yes | Yes | Reduced *(assumption)* |
| `ECU-IF-TEL` | Telematics Control Unit | USER-32 | `ZCU-FL` modem + `HPC-CENTRAL` service | 5G/LTE modem SoC | SOME/IP, TLS 1.3, DoIP | ASIL-B | SHARED / G2+G3+G4 | Mobile network, GNSS correction feed, back-end tunnel; `tel_rssi`, `sim_state`, `data_session` | Yes | Yes | Yes |
| `ECU-IF-NAV` | Navigation ECU / vECU | USER-33 | `HPC-COCKPIT` partition | Cockpit SoC partition | SOME/IP, GNSS, DDS | QM / ASIL-B route guidance | HPC / G3 | Map render, route guidance, ETA; consumes `gnss_pos`, `wheel_speed`, ADAS map match | Yes | Yes | Basic *(assumption)* |
| `ECU-IF-AUD` | Audio System ECU | USER-34 | `HPC-COCKPIT` partition | Audio DSP / cockpit SoC | SOME/IP, A2B / MOST legacy bridge | QM | HPC / G3 | Source mix, EQ, announcement ducking, A2B stream out | Yes | Yes | Yes |
| `ECU-IF-HUD` | Head-Up Display ECU | USER-35 | `HPC-COCKPIT` safety partition | Graphics SoC + safety island | SOME/IP, GMSL2, E2E | ASIL-B AR overlay | HPC / G3+G4 | Speed, ADAS AR cue, turn-by-turn projection; `hud_brightness`, `hud_fault` | No *(assumption)* | Yes | No *(assumption)* |
| `ECU-IF-IC` | Digital Instrument Cluster ECU | USER-36 | `HPC-COCKPIT` safety island | Cockpit SoC + safety island | SOME/IP, CAN FD gateway, E2E | ASIL-B tell-tales | HPC / G3+G4 | Speed, gear, range, tell-tales; direct safety channel from `ECU-SY-SAFE` | Yes | Yes | Yes |
| `ECU-IF-GEST` | Gesture Control ECU | USER-37 | `HPC-COCKPIT` vision partition | Vision SoC partition | SOME/IP, DDS | QM | HPC / G3 | 3D hand-gesture classification, cabin occupancy gating | No *(assumption)* | Yes | No *(assumption)* |
| `ECU-IF-VR` | Voice Recognition ECU | USER-38 | `HPC-COCKPIT` NPU partition | Cockpit SoC NPU | SOME/IP, cloud TLS | QM | HPC / G3 | Wake-word, local ASR, cloud fallback, intent dispatch to HVAC/NAV/IVI | Basic *(assumption)* | Yes | Basic *(assumption)* |
| `ECU-IF-RSE` | Rear Seat Entertainment ECU | USER-39 | `HPC-COCKPIT` guest partition | Cockpit SoC partition | SOME/IP, Wi-Fi, HDMI | QM | HPC / G3 | Rear display app, media sink, independent audio zone | No *(assumption)* | Yes | No *(assumption)* |
| `ECU-IF-AMP` | Premium Audio Amplifier / DSP ECU | WEB-B | `ZCU-RR` | Audio DSP + class-D output stage | A2B, CAN FD | QM | ZCU / G2 | Channel amplification, speaker protection, load diagnostics; `amp_temp`, `speaker_oc` | No *(assumption)* | Yes | No *(assumption)* |
| `ECU-IF-CDC` | Cockpit / Cluster Domain Controller | DERIVED (`ecus/cockpit-domain-controller`) | `HPC-COCKPIT` | Cockpit SoC | SOME/IP, AUTOSAR AP | ASIL-B | HPC / G3 | Vehicle-state proxy, power-mode HMI state machine, boot orchestration | Yes | Yes | Yes |
| `ECU-IF-ANC` | Active Noise Cancellation vECU | DERIVED | `HPC-COCKPIT` audio partition | Audio DSP | A2B, CAN FD | QM | HPC / G3 | Road-noise anti-phase generation from mic array and wheel-speed feed | No *(assumption)* | Yes | No *(assumption)* |
| `ECU-IF-DKEY` | Smartphone / Digital Key vECU | DERIVED | `ZCU-FL` | Secure element + UWB/BLE | SecOC, SOME/IP, TLS 1.3 | ASIL-B | ZCU / G2+G4 | UWB ranging, BLE wake, certificate provisioning, access token to `ECU-BD-PEPS` | Basic *(assumption)* | Yes | Yes |
| `ECU-IF-ECL` | eCall / Emergency Services Module | DERIVED | `ZCU-FL` + `HPC-CENTRAL` proxy | Modem + GNSS | TLS, UDS, SOME/IP | ASIL-B | ZCU / G2+G4 | Minimum Set of Data, crash-triggered call, independent antenna and supply | Yes | Yes | Yes |
| `ECU-IF-WIFI` | Wi-Fi / BT / UWB Connectivity Module | DERIVED | `ZCU-FL` | Combo wireless SoC | SOME/IP, TLS 1.3 | QM | ZCU / G2 | Cabin hotspot, phone projection, BLE/UWB radio front-end | Basic *(assumption)* | Yes | Basic *(assumption)* |
| `ECU-IF-DISP` | Display / Graphics Compositor vECU | DERIVED | `HPC-COCKPIT` GPU partition | GPU partition / hypervisor | Wayland/QNX, SOME/IP | ASIL-B composition guard | HPC / G3+G4 | Multi-surface layering, black-screen detector, safety-surface priority | Yes | Yes | Yes |
| `ECU-IF-MIC` | Cabin Mic Array / Voice Front-End ECU | DERIVED | `ZCU-FL` | Audio MCU | A2B / LIN | QM | ZCU / G2 | Beam-forming front-end, voice activity detection, ANC reference capture | Basic *(assumption)* | Yes | No *(assumption)* |
| `ECU-IF-MFM` | Media & Flow Manager vECU | DERIVED | `HPC-COCKPIT` partition | Cockpit SoC partition | SOME/IP, DDS | QM | HPC / G3 | Audio-focus arbitration, media session handoff, RSE to cabin routing | Yes | Yes | Basic *(assumption)* |

**Coverage check:** 18/18 D5 canonical IDs accounted for; every ID has one host primary assignment and one gate justification. Multi-host `SHARED` entries (`ECU-IF-TEL`) name both primary hardware and service host.

## 3. Domain architecture and physical interconnects

```mermaid
flowchart LR
  subgraph RADIO["Front rim radio termination - ZCU-FL"]
    TEL["ECU-IF-TEL modem front-end"]
    ECL["ECU-IF-ECL eCall"]
    WIFI["ECU-IF-WIFI combo radio"]
    DKEY["ECU-IF-DKEY secure element"]
    MIC["ECU-IF-MIC mic array"]
  end
  subgraph CENTRAL["Orchestration and security - HPC-CENTRAL"]
    CGW["ECU-NW-CGW gateway"]
    SEC["ECU-SY-SEC IDS and firewall"]
    OTA["ECU-SY-OTA campaign"]
  end
  subgraph COCKPIT["Upper cockpit compute - HPC-COCKPIT"]
    HYP["Hypervisor and ECU-IF-DISP compositor"]
    QM["QM guests - ICU NAV AUD VR GEST RSE ANC MFM"]
    SAFE["Safety island - ECU-IF-IC ECU-IF-HUD tell-tales"]
    CDC["ECU-IF-CDC vehicle-state proxy"]
  end
  subgraph REAR["Rear rim - ZCU-RR"]
    AMP["ECU-IF-AMP A2B amp"]
  end
  subgraph SOURCES["Vehicle state producers"]
    ADAS["HPC-ADAS ADAS state"]
    VCU["ECU-PT-VCU drive state"]
    PWR["ECU-EN-PWR power mode"]
  end
  TEL -- "TLS 1.3 authenticated tunnel" --> CGW
  ECL -- "eCall MSD and audio" --> CGW
  CGW --> SEC
  SEC -- "service allowlist" --> HYP
  OTA -- "signed A/B cockpit image" --> HYP
  RADIO -- "SOME/IP over 100BASE-T1" --> CDC
  MIC -- "A2B TDMA" --> QM
  AMP -- "A2B daisy-chain" --> QM
  SOURCES -- "secured CAN FD and SOME/IP" --> CDC
  CDC -- "E2E protected vehicle signals" --> SAFE
  SAFE -- "priority surface" --> HYP
  HYP -- "GMSL2 displays" --> QM
  HYP -- "GMSL2 cluster and HUD" --> SAFE
```

The cockpit host uses a type-1 hypervisor with one QM guest for media/apps, one safety-isolated partition for the cluster and HUD warning surfaces, and a small deterministic vehicle-state proxy (`ECU-IF-CDC`) *(illustrative partition layout)*. The safety partition receives a dedicated, E2E-protected subset of vehicle signals through a unidirectional gateway so that a compromised QM guest cannot forge a tell-tale cancellation or a speed reading. `ECU-IF-DISP` owns surface composition and implements a black-screen / frozen-frame supervisor; on detection of an unresponsive safety surface, the safety island drives a fail-safe tell-tale pattern directly to the cluster panel.

Radio hardware stays at the rim (`ZCU-FL`) so antennas, coax, UWB anchors and the emergency microphone are short, serviceable harness runs, while the expensive cockpit SoC is not permanently powered for parking wake-up. Only `ECU-IF-DKEY` and `ECU-IF-ECL` can wake `HPC-COCKPIT` from `PARK` *(illustrative policy)*; all other connectivity events are terminated in `ZCU-FL` and forwarded as signed service requests.

## 4. Control and logic flowchart — warning priority, audio focus and connectivity failover

```mermaid
flowchart TD
  START["New HMI or media event"] --> SAF["Is event safety-relevant tell-tale or AR overlay"]
  SAF -- "Yes" --> E2E["Verify E2E CRC and rolling counter"]
  E2E -- "Invalid" --> DEM["Report Dem DFC and hold last safe tell-tale"]
  E2E -- "Valid" --> PRIO["Apply warning priority arbitration"]
  PRIO --> DUCK["Request audio ducking via ECU-IF-MFM"]
  DUCK --> SURF["ECU-IF-DISP promotes safety surface"]
  SURF --> ACK["Confirm render within FTTI budget"]
  ACK -- "Timeout" --> FALL["Safety island direct tell-tale pattern"]
  SAF -- "No" --> FOCUS["ECU-IF-MFM audio focus check"]
  FOCUS -- "Focus denied" --> QUEUE["Defer announcement and log event"]
  FOCUS -- "Focus granted" --> ROUTE["ECU-IF-AUD selects A2B sink"]
  ROUTE --> NET["Check radio link and authentication state"]
  NET -- "Cellular down" --> FALLBACK["Fail over to Wi-Fi or stored offline map"]
  NET -- "Auth failed" --> QUARANTINE["Isolate guest and report ECU-SY-SEC"]
  FALLBACK --> END["Commit HMI state"]
  QUARANTINE --> END
  DEM --> END
  FALL --> END
  QUEUE --> END
```

Concrete decision signals and conditions: `telltale_req` with E2E profile *(illustrative CRC-8 / 4-bit counter)*, `ttc_advisory` from `HPC-ADAS`, `fuel_or_soc_warning` from `ECU-EN-PWR`, `audio_focus_token` issued by `ECU-IF-MFM`, `link_quality_rssi` and `tls_session_state` from `ECU-IF-TEL`. Warning priority order is *(assumption)*: restraint/airbag and brake warning > ADAS take-over request > HV isolation and charging fault > powertrain derate > navigation guidance > entertainment ducking. Every transition that changes a tell-tale is timestamped against `ECU-NW-TSYNC` gPTP time so `ECU-SY-EDR` can reconstruct the driver-visible state during incident analysis.

## 5. Interaction sequence — ADAS AR overlay, cluster tell-tale and eCall fallback

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant ADAS as HPC-ADAS
  participant CDC as ECU-IF-CDC
  participant SAFE as ECU-IF-IC and ECU-IF-HUD
  participant DISP as ECU-IF-DISP
  participant AUD as ECU-IF-AUD and ECU-IF-MFM
  participant TEL as ECU-IF-TEL and ECU-IF-ECL
  participant SEC as HPC-CENTRAL security
  ADAS->>CDC: Publish ar_overlay and mrm_state over DDS
  CDC->>SAFE: Forward E2E protected warning packet
  SAFE->>SAFE: Verify CRC counter and deadline
  SAFE->>DISP: Claim safety surface at priority high
  DISP->>AUD: Request ducking for chime
  AUD->>DRV: Play take-over chime via A2B
  DISP->>DRV: Render AR cue and cluster tell-tale
  Note over SAFE,DISP: If render ack misses FTTI, safety island drives direct panel pattern
  DRV->>TEL: Press SOS button or SRS crash signal arrives
  TEL->>SEC: Request authenticated eCall channel
  SEC->>TEL: Issue short-lived TLS credential
  TEL->>DRV: Establish voice call and transmit MSD
  TEL->>CDC: Report eCall active to suppress non-safety popups
```

The sequence shows two independent channels: the warning path is local and deterministic (no cloud dependency, no QM guest in the loop), while eCall is an authenticated external service with a dedicated supply and an independent modem antenna so a damaged main radio or a locked cockpit guest cannot block emergency services *(assumption)*.

## 6. Cockpit power, display and degraded-mode state machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> BOOT_COCKPIT: KL30 wake from DKEY or ECL or IG_ON
  BOOT_COCKPIT --> ACTIVE: Hypervisor guests and safety island ready
  ACTIVE --> WARNING_OVERLAY: Safety tell-tale or AR cue received
  WARNING_OVERLAY --> ACTIVE: Warning cleared and acknowledged
  ACTIVE --> AUDIO_DEGRADED: A2B daisy-chain break or amp fault
  AUDIO_DEGRADED --> ACTIVE: Ring recovered
  ACTIVE --> CONNECTIVITY_DEGRADED: Cellular and Wi-Fi unavailable
  CONNECTIVITY_DEGRADED --> ACTIVE: Link restored and auth OK
  ACTIVE --> DISPLAY_SAFE: Compositor black-screen or frozen-frame
  DISPLAY_SAFE --> BOOT_COCKPIT: Guest restart and compositor resync
  ACTIVE --> OTA_STAGED: UCM session with ignition off
  OTA_STAGED --> BOOT_COCKPIT: A/B switch and rollback check
  ACTIVE --> PARK: IG_OFF with stay-alive timer
  PARK --> OFF: Quiescent timer expiry or low 12V
  WARNING_OVERLAY --> DISPLAY_SAFE: Safety surface render timeout
```

Exit conditions are explicit: `PARK` retains only `ECU-IF-DKEY`, `ECU-IF-ECL` and the safety-island cluster wake logic; `OTA_STAGED` is rejected while any safety-relevant tell-tale is latched; `DISPLAY_SAFE` asserts the direct fail-safe tell-tale pattern and forbids media playback until the compositor passes a frame-liveness check *(illustrative policy)*.

## 7. Component and BOM inventory

Quantities and ratings are *(illustrative)* architecture-level selections, not a specific production bill of materials.

| Subsystem | Representative components | Quantity / topology *(illustrative)* | Host | Notes |
|---|---|---|---|---|
| Cockpit compute | Cockpit SoC with GPU, NPU, hardware video codec, safety island; hypervisor; UFS A/B storage | 1 SoC, 2 A/B slots + golden image | `HPC-COCKPIT` | Partition isolation certified per ISO 26262 *(illustrative)* |
| Cluster and HUD | Cluster panel, HUD optical unit, GMSL2 deserialisers | 1 cluster, 1 HUD, 2 serial links | `HPC-COCKPIT` | Safety island drives direct panel fallback |
| Centre and rear displays | Centre touch display, rear displays, GMSL2 or HDMI distribution | 1 centre + 1 to 2 rear | `HPC-COCKPIT` | `ECU-IF-DISP` compositor |
| Audio chain | Audio DSP, A2B controller, class-D amplifier, speakers, subwoofer | 1 A2B daisy-chain, 1 amplifier | `HPC-COCKPIT` + `ZCU-RR` | `ECU-IF-AMP` owns thermal and speaker protection |
| Acoustic I/O | Cabin mic array, ANC reference microphones, A2B or LIN front-end | 1 mic array module | `ZCU-FL` | Feeds `ECU-IF-VR` and `ECU-IF-ANC` |
| Cellular and GNSS | 5G/LTE modem, SIM or eSIM, GNSS receiver, roof antenna, coax | 1 modem, 2 antenna paths | `ZCU-FL` | `ECU-IF-TEL` front-end |
| eCall | Dedicated modem or shared modem with independent backup supply, SOS switch, GNSS | 1 module | `ZCU-FL` | Minimum Set of Data per UNECE R100 / eCall regulation *(assumption)* |
| Short-range radio | Wi-Fi 6, Bluetooth, UWB anchors, BLE wake | 1 combo SoC + UWB anchors | `ZCU-FL` | `ECU-IF-WIFI`, `ECU-IF-DKEY` |
| Key storage | Secure element / HSM, tamper-resistant key slot | 1 | `ZCU-FL` | Digital key certificates and SecOC keys |
| Gesture / DMS camera | Cabin IR and ToF sensor | 1 | `HPC-COCKPIT` | `ECU-IF-GEST`; DMS is `ECU-AD-DMS` in D3 |

## 8. Protocol and stack matrix

| Interface | Protocol / standard | Endpoints | Protection | Typical cycle or latency *(illustrative)* |
|---|---|---|---|---|
| Backbone | 1000/100BASE-T1, IEEE 802.1Qbv/Qci, gPTP 802.1AS, MACsec | `HPC-COCKPIT` ↔ `HPC-CENTRAL`, `ZCU-FL`, `ZCU-RR` | VLAN separation, MACsec, frame replication | 10–50 ms service update |
| Service discovery | SOME/IP + SOME/IP-SD, AUTOSAR AP | All D5 vECUs | TLS for external-facing services | 100–500 ms subscription |
| Safety HMI | CAN FD gateway + E2E profile, direct safety Island I/O | `HPC-ADAS`, `ECU-CH-SRS`, `ECU-SY-SAFE` → `ECU-IF-IC` | CRC, counter, timeout, dual-channel check | < 20 ms warning onset *(illustrative)* |
| Audio | A2B TDMA, MOST legacy bridge where retained | `ECU-IF-AUD`, `ECU-IF-ANC`, `ECU-IF-MIC`, `ECU-IF-AMP` | Bus CRC, frame counter | < 10 ms audio buffer *(illustrative)* |
| Display video | GMSL2 / FPD-Link III, HDMI for RSE | `HPC-COCKPIT` → panels | Link CRC, parity, frame-liveness | < 50 ms glass-to-command *(illustrative)* |
| Wireless | Wi-Fi 6, Bluetooth 5.x, UWB, C-V2X relay via `ECU-AD-V2X` | `ECU-IF-WIFI`, `ECU-IF-DKEY`, handsets | WPA3, TLS 1.3, BLE LE Secure Connections | 50–500 ms link event *(illustrative)* |
| Cellular / emergency | 5G/LTE, GNSS, eCall, TLS 1.3 | `ECU-IF-TEL`, `ECU-IF-ECL` ↔ back end | Mutual TLS, certificate pinning | Call setup seconds *(assumption)* |
| Diagnostics | UDS ISO 14229 over DoIP ISO 13400 and CAN FD | `ECU-NW-DIAG`, `ECU-SY-DCM` | 0x29 Authentication, role-based | Diagnostic session < 2 s *(illustrative)* |

## 9. Operating modes and trigger conditions

| Mode | Active D5 entries | Entry condition | Exit condition / constraint |
|---|---|---|---|
| `OFF` | `ECU-IF-DKEY`, `ECU-IF-ECL` wake logic only | Quiescent timer expiry or 12V low *(illustrative)* | Wake on UWB/BLE authenticated token, SOS switch, or IG_ON |
| `PARK` | Radio rim, key, eCall, cluster stay-alive | IG_OFF after drive cycle | Cockpit QM guests suspended; no OTA on safety tell-tales |
| `BOOT_VEHICLE` | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC` | KL30 wake + verified boot | Safety partition ready before any QM surface is visible |
| `ACTIVE` | All 18 content-dependent entries | Drive-ready or ignition-on | Continuous `ECU-SY-SAFE` heartbeat supervision |
| `WARNING_OVERLAY` | `ECU-IF-IC`, `ECU-IF-HUD`, `ECU-IF-DISP`, `ECU-IF-AUD` | E2E-valid safety-relevant signal | Highest surface priority; audio ducking asserted *(assumption)* |
| `CONNECTIVITY_DEGRADED` | `ECU-IF-TEL`, `ECU-IF-NAV`, `ECU-IF-VR` | No authenticated cellular or GNSS fix | Offline map and local ASR fallback; eCall still independent |
| `DISPLAY_SAFE` | `ECU-IF-IC` safety island, `ECU-IF-DISP` | Frozen frame or black-screen detector trip | Media suppressed until liveness check passes |
| `OTA_STAGED` | `ECU-SY-UCM` + D5 A/B slot | Ignition off, no latched warning, 12V above threshold *(illustrative)* | Rollback to golden image on boot-failure counter |

## 10. Power and thermal budgets *(illustrative)*

| Host / partition | Active power *(illustrative)* | Park / quiescent *(illustrative)* | Thermal envelope *(illustrative)* | Supply domain |
|---|---|---|---|---|
| `HPC-COCKPIT` compute + GPU | 25–60 W | < 0.5 W in sleep state *(assumption)* | Liquid or forced-air cooling, junction limit 105 degC *(illustrative)* | PWR-LV-HPC, eFuse HPC-CK |
| `ECU-IF-IC` / `ECU-IF-HUD` safety partition | 5–15 W | < 0.1 W *(assumption)* | Conductive to chassis | PWR-LV-HPC safety rail |
| `ECU-IF-TEL` + `ECU-IF-ECL` rim | 3–12 W peak transmit *(illustrative)* | < 0.05 W *(assumption)* | Natural convection | PWR-LV-ZONE-FL plus independent backup supply for eCall |
| `ECU-IF-DKEY` + `ECU-IF-WIFI` | 1–5 W | < 0.02 W *(assumption)* | Natural convection | PWR-LV-ZONE-FL stay-alive |
| `ECU-IF-AMP` class-D amplifier | 20–80 W audio dependent *(illustrative)* | < 0.05 W *(assumption)* | Heatsink to rear quarter panel, thermal derate above 85 degC *(illustrative)* | PWR-LV-ZONE-RR |
| `ECU-IF-MIC` + `ECU-IF-DISP` panels | 2–20 W | < 0.05 W *(assumption)* | Natural convection | PWR-LV-ZONE-FL / PWR-LV-HPC |

Power-domain and eFuse coordination is owned by `ECU-EN-EFUSE` via `ZCU-FL`/`ZCU-RR` and `ECU-EN-PWR` on `HPC-CENTRAL`; see [zonal-allocation-matrix.md](../zonal-allocation-matrix.md). Load shedding order *(assumption)*: RSE → premium amplifier → Wi-Fi hotspot → centre display dimming → cluster and eCall retained last.

## 11. Safety and security mechanisms

**Safety (ISO 26262:2018, illustrative ASIL allocation):** Safety Goal `SG-D5-001` — "The vehicle shall present mandatory warnings and AR take-over cues within the FTTI after a safety-relevant request" *(illustrative ASIL-B)*. TSRs: E2E CRC/counter/deadline on all `tell-tale_req`, `ar_overlay` and `mrm_state`; independent watchdog on the safety island; compositor frame-liveness and black-screen supervision; direct panel fail-safe pattern on partition loss; hardware isolation of the safety partition from QM guests (MMU/IOMPU, no shared DMA buffers). Freedom from interference is demonstrated by budgeted CPU, memory and Ethernet scheduling plus a unidirectional signal bridge. `ECU-IF-IC` tell-tales and `ECU-IF-HUD` AR overlay are treated as ASIL-B display paths, while media, navigation, voice, gesture, ANC and RSE are QM *(illustrative)*. Cluster warning and HUD warning are cross-checked against `ECU-SY-SAFE` so a single stuck pixel or panel driver fault does not silently remove a mandatory tell-tale.

**Security (ISO/SAE 21434, UNECE R155/R156):** TARA threats include cellular stalking and IMSI catching, rogue UWB relay attack on `ECU-IF-DKEY`, malicious SOME/IP service injection, compromised infotainment guest pivoting to the backbone, eCall spoofing/suppression, and privacy leakage from cabin microphones and GNSS traces. Controls: mutual TLS 1.3 with certificate pinning for back-end channels; MACsec on the backbone; SOME/IP service allowlist enforced by `ECU-NW-FW` and `ECU-SY-SEC`; SecOC on the key-to-PEPS CAN FD path; secure element key storage with `ECU-SY-HSM`; hardware wake authentication for UWB/BLE; guest isolation and no raw socket from QM partition to safety bus; microphone mute hardware interlock and user-visible recording indicator *(assumption)*; 0x29 Authentication for diagnostics; signed A/B OTA via `ECU-SY-UCM` and `ECU-SY-BOOT`. Security events are forwarded to `ECU-SY-SOC` and logged with gPTP timestamps.

## 12. Diagnostics (UDS / DTC) and vehicle health

UDS ISO 14229 services are routed by `ECU-NW-DIAG` over DoIP ISO 13400 or CAN FD gateway to each D5 logical function; `ECU-SY-DEM` stores DFC/DTC with fault-occurrence counter, ageing counter and snapshot of `power_mode`, `veh_speed` and `tls_session_state` *(illustrative snapshot set)*.

| UDS service | D5 usage | Representative DTC / DFC *(illustrative)* | Safe reaction |
|---|---|---|---|
| `0x10` Diagnostic Session Control | Extended session for cockpit logs and speaker tests | — | Return to default on S3 timeout |
| `0x14` Clear Diagnostic Information | Service clearing after repair | — | Safety DTCs require authenticated session |
| `0x19` Read DTC Information | Read D5 fault memory and snapshot | `U0100` lost communication with vehicle-state producer; `B1291` display communication fault; `B1342` ECU internal fault; `U3000` control module internal; `B22A1` microphone circuit open; `B2573` speaker output short; `U2101` cockpit OTA update failed *(illustrative OEM DTC)*; `U2103` software provenance mismatch *(illustrative OEM DTC)* | Latch tell-tale or degrade audio zone |
| `0x22` Read Data By Identifier | `F190` VIN, `F195` software version, cockpit partition state | — | Read-only |
| `0x29` Authentication | Role-based access before `0x2E` or `0x31` | `0x29` failed authentication attempt counter | Lock out after limit *(illustrative)* |
| `0x2A` Read Data By Periodic Identifier | Stream `hud_brightness`, `amp_temp`, `tel_rssi` | — | Stops on session end |
| `0x2E` Write Data By Identifier | Display brightness calibration, variant coding | — | Signed write, dual-bank storage |
| `0x31` Routine Control | Speaker sweep, display liveness, eCall self-test, UWB ranging calibration | Routine aborted on safety state | Abort if drive state active *(assumption)* |
| `0x85` Control DTC Setting | Suppress non-safety DTCs during production test | — | Never suppresses ASIL-B safety events |

`ECU-SY-VHM` aggregates D5 health indicators (display restart rate, A2B error rate, modem attach failure rate, OTA rollback count) for predictive diagnostics and fleet reporting *(illustrative metrics)*.

## 13. Failure modes and safe state

| Failure mode | Detection mechanism | Safe state | Driver / system impact |
|---|---|---|---|
| QM guest hang or hypervisor fault | Guest heartbeat, watchdog, compositor frame-liveness | Safety island drives direct tell-tale pattern; media blacked out; cluster speed and warnings preserved | Loss of infotainment, safety HMI retained |
| Loss of E2E on `tell-tale_req` | CRC/counter/deadline check in `ECU-IF-IC` | Hold last valid safety tell-tale or fail-safe default warning; report DFC | No false cancellation of warnings |
| Display panel or GMSL2 link break | Link CRC, black-screen detector | Fail over to secondary display if available; acoustic warning via `ECU-IF-AUD` | Degraded HMI, audible warning maintained |
| `ECU-IF-AMP` A2B daisy-chain break or thermal overtemperature | A2B CRC, `amp_temp` threshold *(illustrative)* | Mute affected speaker group, thermal derate, log DTC | Reduced audio; chimes rerouted to retained speakers |
| Cellular denied or no SIM | `sim_state`, `tls_session_state`, attach timer *(illustrative)* | Offline navigation, cached media; eCall retains independent path | No remote services, emergency path intact |
| eCall unavailable | Modem health and antenna fault detection | Visual SOS fault tell-tale; retry with backup network *(assumption)* | Emergency call degraded, not silently hidden |
| UWB relay / digital key replay | Distance-bound check, rolling code, secure element counter | Deny unlock; require physical key or PEPS fallback | Access denied, no unintended unlock |
| Microphone short or privacy switch open | A2B diagnostic, hardware mute line | Mute voice and ANC channel; disable cloud ASR | Voice control unavailable |
| Cockpit A/B slot boot failure or provenance mismatch after OTA | `ECU-SY-BOOT` boot counter, `ECU-SY-HSM` measured-boot digest and `APP-07-04` post-update check | Roll back to previous verified cockpit slot; safety island retains direct cluster tell-tale and `DISPLAY_SAFE` pattern; `U2101` / `U2103` latched *(illustrative)* | QM media and apps unavailable during rollback, mandatory warnings preserved |
| Low-voltage recovery / crank dip below 12 V *(illustrative)* | `ECU-EN-IBS` `lv_soc` and `ECU-EN-PWR` shed level via `ECU-EN-EFUSE` | Shed RSE → amplifier → Wi-Fi → centre display dimming; retain cluster safety surface, eCall and `ECU-IF-DKEY` wake; defer OTA staging | Infotainment degraded, safety HMI and emergency services retained |

## 14. Use-case coverage

| Use case | Primary D5 IDs | Supporting IDs | Observable outcome |
|---|---|---|---|
| Cold-start boot and welcome animation | `ECU-IF-CDC`, `ECU-IF-DISP`, `ECU-IF-IC` | `ECU-EN-PWR`, `ECU-BD-PEPS` | Safety partition initialises first, then welcome surface *(illustrative order)* |
| ADAS take-over request with AR cue | `ECU-IF-HUD`, `ECU-IF-IC`, `ECU-IF-DISP` | `HPC-ADAS`, `ECU-IF-AUD` | AR cue and cluster tell-tale before FTTI with chime ducking |
| Turn-by-turn navigation and offline fallback | `ECU-IF-NAV`, `ECU-IF-MFM` | `ECU-IF-TEL`, `ECU-NW-TSYNC` | Route guidance continues on GNSS loss using dead reckoning *(assumption)* |
| Voice command to change climate | `ECU-IF-MIC`, `ECU-IF-VR`, `ECU-IF-MFM` | `ECU-BD-CLIM-Z`, `ZCU-FL` | Intent dispatched via `HPC-CENTRAL` to HVAC, not direct CAN actuation |
| Gesture command with cabin-occupancy gating | `ECU-IF-GEST`, `ECU-IF-MFM` | `ECU-AD-DMS`, `ECU-IF-DISP`, `HPC-COCKPIT` | 3D hand gesture accepted only when driver occupancy and gaze plausibility are confirmed; never routes to safety actuation *(assumption)* |
| Phone-as-key unlock and drive permission | `ECU-IF-DKEY`, `ECU-IF-WIFI` | `ECU-BD-PEPS`, `ECU-SY-HSM` | UWB range and certificate check precede unlock |
| Manual or automatic eCall after crash | `ECU-IF-ECL`, `ECU-IF-TEL` | `ECU-CH-SRS`, `ECU-NW-CGW` | MSD and voice channel established with independent supply |
| Premium audio and ANC | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-ANC`, `ECU-IF-MIC` | `ECU-PT-VCU` speed | A2B streams, phase-cancelled road noise, ducking on warnings |
| Rear-seat entertainment with zone isolation | `ECU-IF-RSE`, `ECU-IF-MFM` | `ECU-IF-DISP` | Rear media does not interrupt driver warnings or cluster surfaces |
| Cabin hotspot and phone projection | `ECU-IF-WIFI`, `ECU-IF-ICU` | `ECU-NW-FW` | Guest VLAN with no route to safety bus |
| OTA notification and cockpit A/B update | `ECU-SY-UCM`, `ECU-IF-ICU`, `ECU-IF-CDC` | `ECU-SY-OTA`, `ECU-SY-BOOT` | Update staged only in `PARK`, rollback on failed boot |

### 14.1 Cross-domain and cross-module interface handoffs

| Handoff | Interface contract | Requesting / serving applications | Failure or inhibit behaviour |
|---|---|---|---|
| OTA rollback and cockpit safety surface | `ECU-SY-OTA` / `ECU-SY-UCM` stage cockpit A/B slots only in `PARK` with no latched ASIL-B tell-tale; `ECU-SY-BOOT` confirms boot within the rollback budget, otherwise restores the previous verified slot; `ECU-IF-DISP` and `ECU-IF-IC` safety island keep the direct tell-tale pattern throughout | [APP-07-01](../modules/07-ota-and-software-lifecycle.md), [APP-07-02](../modules/07-ota-and-software-lifecycle.md), [APP-07-04](../modules/07-ota-and-software-lifecycle.md) | Rollback retains driveable safety HMI; `U2101` / `U2103` *(illustrative OEM DTCs)* reported via `ECU-SY-DEM` |
| Diagnostics routing and forensic evidence | `ECU-NW-DIAG` routes DoIP ISO 13400 to `ECU-SY-DCM` on `HPC-CENTRAL` and `ZCU-FL`/`ZCU-RR`; `ECU-SY-DEM` stores D5 DFCs with gPTP snapshot and `APP-08-04` seals cockpit partition and display-liveness events | [APP-08-01](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-02](../modules/08-diagnostics-and-vehicle-health.md), [APP-08-04](../modules/08-diagnostics-and-vehicle-health.md) | `0x85` never suppresses ASIL-B tell-tale events; authenticated `0x29` / `0x27` required before writes |
| Security isolation and incident containment | `ECU-NW-FW` service allowlist and `ECU-SY-SEC` IDS quarantine a compromised QM cockpit guest on its VLAN; `APP-09-03` enforces MMU/IOMPU and unidirectional signal bridge so no QM guest can cancel a tell-tale; `ECU-SY-SOC` receives signed security audit | [APP-09-02](../modules/09-security-isolation-and-trust.md), [APP-09-03](../modules/09-security-isolation-and-trust.md), [APP-09-04](../modules/09-security-isolation-and-trust.md) | Guest reset only; no full cockpit HPC reset while driving; safety island retains cluster |
| Energy, thermal and load-shedding arbitration | `ECU-EN-PWR` publishes `power_mode` and `shed_level` to `ECU-IF-CDC`; `ECU-EN-EFUSE` shed order degrades RSE, amplifier and centre display brightness before safety HMI; `ECU-EN-TSUP` thermal derate may reduce `ECU-IF-AMP` output and dim panels *(assumption)* | [APP-02-01](../modules/02-power-modes-and-energy-orchestration.md), [APP-02-04](../modules/02-power-modes-and-energy-orchestration.md), [APP-08-03](../modules/08-diagnostics-and-vehicle-health.md) | Low-voltage recovery defers OTA and non-safety media; `ECU-IF-ECL` and cluster retained last |
| Zone failover and central HPC degradation | `ZCU-FL` radio rim and `ZCU-RR` audio rim follow R1 zone failover; `HPC-COCKPIT` safety island follows R5 when the QM guest or compositor fails; `ECU-IF-IC` tells driver via direct panel pattern | [APP-06-04](../modules/06-connectivity-and-v2x.md), [APP-09-03](../modules/09-security-isolation-and-trust.md) | Radio or audio loss is fail-silent; mandatory warnings and eCall survive zone loss |

## 15. Open calibration items

1. OEM HARA confirmation of ASIL-B versus QM split for `ECU-IF-IC`, `ECU-IF-HUD` and the AR overlay path, including FTTI for take-over cues *(illustrative values pending)*.
2. Measured glass-to-command and tell-tale onset latency for GMSL2 panels, compositor and safety island under worst-case CPU load.
3. Hypervisor partition budget for CPU, GPU, memory and IOMPU, plus evidence of freedom from interference under ISO 26262 Part 6 Annex D/E.
4. A2B daisy-chain topology, cable length and fault-isolation strategy for `ECU-IF-AMP` and `ECU-IF-MIC` across `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`.
5. Variant content decisions for HUD, RSE, ANC, gesture and premium amplifier per vehicle family *(assumption today)*.
6. eCall regulatory type-approval scope, backup-supply hold-up time and Minimum Set of Data content for target markets.
7. UWB anchor geometry, relay-attack resistance test plan and digital-key certificate lifecycle with `ECU-SY-PKI`.
8. Quiescent-current allocation for `ZCU-FL` radio stay-alive and `HPC-COCKPIT` sleep state against the vehicle target.
9. TARA sign-off for back-end API, cloud ASR privacy, microphone privacy switch and DoIP diagnostic authentication.
10. Diagnostic DTC list and routine-control safety interlocks aligned with `ECU-SY-DCM` and `ECU-SY-DEM`.

## Reality Cross-Check

| Claim | Basis | Limitation |
|---|---|---|
| Cockpit consolidation onto a hypervisor with a safety island while keeping QM guests isolated is consistent with current automotive practice | AUTOSAR Adaptive Platform and ISO 26262:2018 Part 6 FFI guidance; public cockpit SoC and hypervisor documentation accessed 2026-12-26 | Exact partition layout, ASIL-B allocation and latency budgets are *(illustrative)* and require OEM HARA and timing proof |
| External connectivity demands authenticated channels and update management | ISO/SAE 21434:2021, UNECE R155 and R156, TLS 1.3, ISO 15118-adjacent certificate practice (accessed 2026-12-26) | No vehicle-specific TARA, key lifecycle or threat model is published here |
| Rim termination of antennas and amplifiers reduces harness length and allows parking wake-up without powering the cockpit HPC | Architecture-level derivation from [sdv-architecture-overview.md](../sdv-architecture-overview.md) gates G2 and G4 (2026-12-26) | Harness mass, RF loss and cost deltas are unmeasured *(assumption)* |
| 18 D5 entries form a superset across compact EV, premium SUV and commercial van | [ecu-master-catalogue.md](../ecu-master-catalogue.md) and [book/01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) | A single production trim implements a subset; no claim of a specific OEM BOM |

## References

1. ISO 26262:2018, Road vehicles — Functional safety, Parts 3, 4, 6 and 8 (HARA, ASIL allocation, freedom from interference, safety mechanisms) - accessed 2026-12-26.
2. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering (TARA, secure development and operations) - accessed 2026-12-26.
3. UNECE Regulation No. 155 (Cybersecurity and CSMS) and No. 156 (Software updates and SUMS) - accessed 2026-12-26.
4. ISO 14229-1 (UDS) and ISO 13400 (DoIP) diagnostics - accessed 2026-12-26.
5. ISO 11898-1 (CAN FD), ISO 17987 (LIN 2.2A), IEEE 802.1AS / 802.1Qbv / 802.1Qci (gPTP and TSN) - accessed 2026-12-26.
6. AUTOSAR Adaptive Platform and Classic Platform specifications, SOME/IP, SOME/IP-SD, UCM and SecOC - accessed 2026-12-26.
7. Public datasheet and documentation families: Infineon AURIX TC3x/TC4x, NXP S32G/S32K3, Renesas R-Car, Qualcomm Snapdragon Cockpit, NVIDIA DRIVE Thor, Analog Devices A2B, Maxim GMSL2, QNX Hypervisor - accessed 2026-12-26.
8. Baseline repository documents: [sdv-architecture-overview.md](../sdv-architecture-overview.md), [ecu-master-catalogue.md](../ecu-master-catalogue.md), [user-ecu-derivation-trace.md](../user-ecu-derivation-trace.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) - 2026-12-26.
