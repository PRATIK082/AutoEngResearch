# User ECU Input → Canonical Derivation Trace

**Level:** DOM / SYS.1  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](./README.md)  
**Related:** [ecu-master-catalogue.md](./ecu-master-catalogue.md), [zonal-allocation-matrix.md](./zonal-allocation-matrix.md), [Two-Book Strategy and Improvement Plan](../../docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md)

---

## 1. Input provenance

The user supplied three inventories in one brief (attached as `ECUS` and `ECUS_data.txt`; raw input files are kept out of git because they contain third-party search-page branding):

1. **`USER-01..58`** — a 58-item ECU list grouped into 6 categories (Powertrain & Drivetrain 1–10, Chassis & Safety 11–20, Body & Comfort 21–30, Infotainment & Connectivity 31–39, ADAS & Autonomous Driving 40–49, Energy Management & Cybersecurity 50–58).
2. **`WEB-A01..20`** — a publicly sourced "Complete List of ECUs in High-End Cars with Descriptions" (20 highlighted modules) included in the same brief.
3. **`WEB-B01..30+`** — a publicly sourced "High-End Cars with Descriptions / Flagship Luxury Vehicle" breakdown (~30 named modules across five domains), plus the SDV consolidation note about virtual ECUs and zonal gateways.

All three are **inputs**, not authorities: names are normalised to neutral canonical IDs, duplicates are merged with an explicit decision, and derived additions are justified by production/SDV engineering needs. No third-party web branding is carried into published docs; citations use neutral standards and public datasheets.

## 2. Complete `USER-01..58` mapping

| Input | User-supplied name | Canonical ID(s) | Derivation decision |
|---|---|---|---|
| USER-01 | Engine Control Unit (ECU/ECM) | `ECU-PT-ECM` | Retained as deterministic edge ECU (ASIL-D, ICE/HEV variants) |
| USER-02 | Transmission Control Unit (TCU) | `ECU-PT-TCM` | Retained as edge ECU; may merge into `ECU-PT-PCM` in cost variants |
| USER-03 | Battery Management System (BMS) | `ECU-PT-BMS`, `ECU-PT-CMU` | Split into master + cell-monitoring slaves for multi-pack HV systems |
| USER-04 | Hybrid Control Unit (HCU) | `ECU-PT-HCU` | Retained for HEV/PHEV; torque arbitration shared with `ECU-PT-VCU` |
| USER-05 | Motor Control Unit (MCU) | `ECU-PT-MCU` | Retained as traction inverter + motor control edge ECU |
| USER-06 | Turbocharger Control ECU | `ECU-PT-TC` | Retained, migrated to `ZCU-FR` with local LIN/CAN FD I/O |
| USER-07 | Fuel Injection Control ECU | `ECU-PT-FIC` | Retained as safety-relevant edge control (may merge with ECM) |
| USER-08 | Exhaust Gas Recirculation (EGR) ECU | `ECU-PT-EGR` | Retained, zonal I/O in `ZCU-FR` |
| USER-09 | Thermal Management ECU | `ECU-PT-TMS`, `ECU-EN-TSUP` | Split: supervisory thermal strategy on `HPC-CENTRAL`, local loops in D6 |
| USER-10 | Start-Stop System ECU | `ECU-PT-SSS` | Retained for ICE/HEV; function absorbed by HCU/VCU in SDV variants |
| USER-11 | ABS Control Module | `ECU-CH-ABS` | Retained in safety island; may consolidate with ESC as `ECU-CH-EBCM` |
| USER-12 | Electronic Stability Control (ESC) ECU | `ECU-CH-ESC` | Retained ASIL-D safety island |
| USER-13 | Traction Control ECU | `ECU-CH-TCS` | Retained logically; typically fused with ESC/EBCM in production |
| USER-14 | Airbag Control Module (ACM) | `ECU-CH-SRS` | Retained ASIL-D standalone with pyrotechnic drivers |
| USER-15 | Brake-by-Wire ECU | `ECU-CH-BBW`, `ECU-CH-BBW-RED` | Derived redundancy channel for fail-operational BbW |
| USER-16 | Adaptive Suspension ECU | `ECU-CH-ASUS`, `ECU-CH-CDC`, `ECU-CH-CAMB` | Expanded into damping, ride-height and camber/toe actuation |
| USER-17 | Power Steering ECU | `ECU-CH-EPS` | Retained ASIL-D, direct ADAS safety channel |
| USER-18 | Collision Avoidance ECU | `ECU-CH-CA`, `ECU-AD-CA` | Split into HPC-ADAS planning + safety-island backup execution |
| USER-19 | Hill Start Assist ECU | `ECU-CH-HSA` | Retained as function on brake/ESC edge ECU |
| USER-20 | Electronic Parking Brake (EPB) ECU | `ECU-CH-EPB` | Retained; link to `specs/EPB_electric-parking-brake` exemplar via `ecus/` |
| USER-21 | Body Control Module (BCM) | `ECU-BD-BCM`, `ECU-ZC-REF` | Migrated into ZCU-FL/ZCU-RL; baseline package `ecus/bcm/` preserved |
| USER-22 | HVAC Control ECU | `ECU-BD-HVAC`, `ECU-BD-CLIM-Z` | Retained + multi-zone extension |
| USER-23 | Smart Key & Immobilizer ECU | `ECU-BD-PEPS`, `ECU-IF-DKEY` | PEPS control + smartphone/UWB digital key vECU |
| USER-24 | Seat Control ECU | `ECU-BD-SEAT`, `ECU-BD-SCM-D/P/R` | Expanded to per-seat instances with memory/massage |
| USER-25 | Sunroof Control Unit | `ECU-BD-SRF`, `ECU-BD-SUNSH` | Sunroof + power sunshade/panoramic roof |
| USER-26 | Power Tailgate ECU | `ECU-BD-PTG`, `ECU-BD-KICK` | Tailgate actuator + kick-sensor access |
| USER-27 | Smart Glass ECU | `ECU-BD-SG` | Retained, electrochromic tinting |
| USER-28 | Interior Lighting Control ECU | `ECU-BD-IL`, `ECU-BD-AMB` | Interior + ambient lighting; link to `ecus/lighting-driver/` |
| USER-29 | Door Control ECU | `ECU-BD-DOOR`, `ECU-BD-DCM-FL/FR/RL/RR` | Expanded to four physical door modules; link to `ecus/door-module/` |
| USER-30 | Wiper Control ECU | `ECU-BD-WIPER`, `ECU-BD-RLS` | Wiper + rain/light sensing dependency (`ecus/rain-light-sensor/`) |
| USER-31 | Infotainment Control Unit (ICU) | `ECU-IF-ICU` | Migrated to `HPC-COCKPIT` virtualised partition |
| USER-32 | Telematics Control Unit (TCU) | `ECU-IF-TEL` | Retained as secured connectivity gateway (5G/LTE/GNSS/eCall) |
| USER-33 | Navigation ECU | `ECU-IF-NAV` | Virtualised app on `HPC-COCKPIT` |
| USER-34 | Audio System ECU | `ECU-IF-AUD`, `ECU-IF-AMP`, `ECU-IF-ANC` | Split head-unit audio, amplifier DSP and ANC vECU |
| USER-35 | Head-Up Display (HUD) ECU | `ECU-IF-HUD` | Retained with ASIL-B AR warning overlay path |
| USER-36 | Digital Instrument Cluster ECU | `ECU-IF-IC`, `ECU-IF-CDC` | Cluster + cockpit domain controller (`ecus/cockpit-domain-controller/`) |
| USER-37 | Gesture Control ECU | `ECU-IF-GEST` | Virtualised perception app on `HPC-COCKPIT` |
| USER-38 | Voice Recognition ECU | `ECU-IF-VR`, `ECU-IF-MIC` | Voice app + cabin mic-array front-end |
| USER-39 | Rear Seat Entertainment ECU | `ECU-IF-RSE` | Virtualised cockpit partition / rear display host |
| USER-40 | Radar & Camera ECU | `ECU-AD-RC`, `ECU-AD-CAM-F`, `ECU-AD-CAM-R`, `ECU-AD-FR` | Split by sensor modality and physical zone; fusion in `HPC-ADAS` |
| USER-41 | Lane-Keeping Assist (LKA) ECU | `ECU-AD-LKA` | Migrated to `HPC-ADAS`, actuator command via `ECU-CH-EPS` |
| USER-42 | Adaptive Cruise Control (ACC) ECU | `ECU-AD-ACC` | Migrated to `HPC-ADAS`, torque/brake arbitration via VCU/ESC |
| USER-43 | Blind Spot Monitoring (BSM) ECU | `ECU-AD-BSM` | Corner-radar fusion in `HPC-ADAS` |
| USER-44 | Parking Assist ECU | `ECU-AD-PA`, `ECU-AD-USS` | Parking planner + zonal ultrasonic sensor ECUs |
| USER-45 | Driver Monitoring System (DMS) ECU | `ECU-AD-DMS` | Cabin IR camera on `HPC-COCKPIT`; link to `ecus/adas-domain-controller/` |
| USER-46 | LiDAR ECU | `ECU-AD-LID` | Retained as sensor front-end + point-cloud feed to `HPC-ADAS` |
| USER-47 | V2X Communication ECU | `ECU-AD-V2X` | Retained in `ZCU-FL`, fused by `HPC-ADAS` and security-monitored |
| USER-48 | Surround View Camera ECU | `ECU-AD-SVC` | Stitching on `HPC-COCKPIT` / `HPC-ADAS` |
| USER-49 | Traffic Sign Recognition ECU | `ECU-AD-TSR` | Vision app on `HPC-ADAS`; display via `HPC-COCKPIT` |
| USER-50 | Onboard Charger ECU | `ECU-EN-OBC` | Retained edge HV power ECU |
| USER-51 | DC-DC Converter ECU | `ECU-EN-DCDC` | Retained edge HV/LV power ECU |
| USER-52 | Regenerative Braking ECU | `ECU-EN-REGEN` | Function coordinated by `ECU-PT-VCU` + `ECU-CH-ESC` |
| USER-53 | Wireless Charging ECU | `ECU-EN-WPT` | Retained edge resonant-power ECU |
| USER-54 | Solar Panel Management ECU | `ECU-EN-SOLAR` | MPPT controller in `ZCU-FL` |
| USER-55 | Gateway ECU | `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-NW-SW` | Expanded to central gateway + service gateway + TSN switch |
| USER-56 | Firewall & Security ECU | `ECU-NW-FW`, `ECU-SY-SEC`, `ECU-SY-HSM` | Expanded to firewall, IDS/TARA monitor and HSM key management |
| USER-57 | OTA (Over-the-Air Update) ECU | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT` | Expanded to campaign orchestrator, UCM and signed bootloader chain |
| USER-58 | Vehicle Health Monitoring ECU | `ECU-SY-VHM`, `ECU-SY-DEM`, `ECU-SY-EDR` | Expanded to health analytics, DTC/DFC events and EDR |

**Coverage check:** 58/58 user items mapped to at least one canonical ID; no user item dropped.

## 3. Web-inventory deduplication summary

| Web inventory item | Canonical resolution |
|---|---|
| PCM (`WEB-A3`), BCM brake (`WEB-A4`), SCM (`WEB-A6`), CCM climate (`WEB-A7`), Lighting Control (`WEB-A17`), Vehicle Dynamics (`WEB-A20`) | Merged or split into `ECU-PT-PCM`, `ECU-CH-EBCM`, `ECU-CH-SCM`/`ECU-CH-ASUS`, `ECU-BD-CLIM-Z`, `ECU-BD-LCM`, `ECU-CH-VDC` |
| RWS, ARS, AWD, TPMS, SRS, Night Vision, Central ADAS, Surround View, PEPS, Power Tailgate, Sunroof, Matrix Headlight, Ambient Lighting, IVI, Cluster, HUD, TCU, Audio Amp/DSP, RSE, CGW | Mapped 1:1 or multi-instance in the master catalogue (D2–D7) |
| SDV note: Virtual ECUs (vECUs), Zonal Gateways (FL/FR/RL/RR) and Central Compute | Realised as `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT` and `*-vECU` software partitions |

## 4. Derived additions and engineering rationale

| Category | Derived IDs | Why needed |
|---|---|---|
| Fail-operational redundancy | `ECU-CH-PED`, `ECU-CH-BBW-RED`, `ECU-CH-CRASH`, `ECU-SY-SAFE`, `ECU-AD-CTRL` | Brake-by-wire and ADS require independent power/clock/sensor channels for ASIL-D / fail-operational safe state |
| Multi-instance hardware | `ECU-PT-CMU`, `ECU-BD-DCM-FL/FR/RL/RR`, `ECU-BD-SCM-D/P/R`, `ECU-BD-HLD-L/R`, `ECU-AD-CAM-F/R`, `ECU-AD-FR`, `ECU-AD-USS` | Production vehicles have physically distributed sensors/actuators per corner and per battery pack |
| HV / LV energy topology | `ECU-PT-ISG`, `ECU-PT-HV-JB`, `ECU-PT-EAXLE`, `ECU-EN-HEAT`, `ECU-EN-BTHERM`, `ECU-EN-CTHERM`, `ECU-EN-PWR`, `ECU-EN-V2L`, `ECU-EN-IBS`, `ECU-EN-EFUSE`, `ECU-EN-COOLP`, `ECU-EN-ISO15118`, `ECU-EN-TSUP`, `ECU-PT-FUEL` | Real EV/HEV architectures require HV junction/PDU, contactor interlock, thermal-loop arbitration, 12V health and bidirectional charging |
| SDV compute & networking | `ZCU-FL/FR/RL/RR`, `HPC-CENTRAL`, `HPC-ADAS`, `HPC-COCKPIT`, `ECU-NW-SW`, `ECU-NW-BGW`, `ECU-NW-TSYNC`, `ECU-NW-DIAG`, `ECU-ZC-REF` | Four-zone topology, TSN backbone, deterministic timebase, service gateway and diagnostics routing |
| ADS-native virtual ECUs | `ECU-AD-ADS`, `ECU-AD-SF`, `ECU-AD-PLN`, `ECU-AD-MAP` | Sensor fusion, behaviour planning, fail-operational control and HD-map localisation are distinct ASIL-separated partitions |
| Cockpit services | `ECU-IF-ANC`, `ECU-IF-DKEY`, `ECU-IF-ECL`, `ECU-IF-WIFI`, `ECU-IF-DISP`, `ECU-IF-MFM`, `ECU-IF-MIC` | Modern cockpit virtualisation, connectivity and acoustic services |
| Body extras | `ECU-BD-MIRROR`, `ECU-BD-HORN`, `ECU-BD-AQ`, `ECU-BD-COL`, `ECU-BD-KICK`, `ECU-BD-SUNSH`, `ECU-CH-CAMB`, `ECU-CH-CDC`, `ECU-CH-PED-PROT` | Camera mirrors/dimming, acoustic alerts, cabin air quality, steering-column controls, active aero/suspension and pedestrian protection |
| Security / lifecycle | `ECU-SY-PKI`, `ECU-SY-SOC`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-BOOT`, `ECU-SY-UCM` | UN R155/R156 and ISO/SAE 21434 key lifecycle, diagnostics, EDR and signed update chain |

## 5. Reality cross-check and open calibration

- This trace is a **derivation**, not a claim of a specific OEM bill of materials. A concrete vehicle programme selects a subset per variant (`VAR-CEV-001`, `VAR-PSUV-001`, `VAR-CVAN-001` in [book/01b-vehicle-variants/README.md](../01b-vehicle-variants/README.md)).
- Consolidation trade-offs (merge ECM+TCM into PCM, fold BCM into ZCU, virtualise ADAS functions) depend on supplier certification boundaries and certification reuse; see [ADR-006](../../adr/ADR-006-vehicle-variant-network-and-visual-explorer-layers.md) and [docs/reality-check/REALITY_CHECK_REPORT.md](../../docs/reality-check/REALITY_CHECK_REPORT.md).
- All ASIL / FTTI / latency / power figures remain *(illustrative)* until confirmed against OEM HARA, TARA, timing and thermal budgets.

## 6. References

- User-supplied 58-ECU inventory and two public high-end vehicle ECU inventories (brief dated 2026-12-26; normalised and deduplicated above).
- ISO 26262:2018, ISO/SAE 21434:2021, UNECE R155/R156, AUTOSAR CP/AP, ISO 14229 / ISO 13400, IEEE 802.1 TSN, ISO 15118 (accessed 2026-12-26).
