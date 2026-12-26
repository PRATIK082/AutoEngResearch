# D2 Chassis, Braking & Dynamics — Web-Evidence Reality Cross-Check

**Level:** `01d` web-evidence / domain D2  
**Date:** 2026-12-26  
**Branch:** `research/domain-ecu-vmodel-deep-research`  
**Protocol:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Baseline:** [01c D2 domain derivation](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [153-ID canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [Domain vs zonal](../../01-vehicle-ee-architecture/domain-vs-zonal.md) · [01d README](../README.md)  
**Scope:** all 22 canonical IDs `ECU-CH-ABS`, `ECU-CH-ESC`, `ECU-CH-TCS`, `ECU-CH-SRS`, `ECU-CH-BBW`, `ECU-CH-ASUS`, `ECU-CH-EPS`, `ECU-CH-CA`, `ECU-CH-HSA`, `ECU-CH-EPB`, `ECU-CH-RWS`, `ECU-CH-ARS`, `ECU-CH-TPMS`, `ECU-CH-VDC`, `ECU-CH-SCM`, `ECU-CH-EBCM`, `ECU-CH-PED`, `ECU-CH-BBW-RED`, `ECU-CH-CAMB`, `ECU-CH-CDC`, `ECU-CH-CRASH`, `ECU-CH-PED-PROT`.

**Method:** primary-source web research (ISO 26262:2018 parts 4/5/6/8/9, UNECE WP.29 regulations R13 / R13-H / R64 / R79 / R100 / R141, US eCFR FMVSS 126 / 138 / 563.5, AUTOSAR, PSI5, SAE, OEM and Tier-1 public technical documentation) cross-checked against the 01c catalogue. Long web sources were indexed and searched with `ctx_index` / `ctx_search`. Every numeric value is tied to a cited URL or marked *(illustrative)* / *(assumption)*. Reference keys `[R1]`–`[R30]` resolve to full URLs with access date **2026-12-26** in `## References`.

---

## 1. Production-reality evidence by function family

### 1.1 ABS / ESC / TCS / HSA / EBCM / VDC — consolidation and homologation envelope

Production passenger-car braking consolidates hydraulic ABS, TCS, ESC and hill-hold into one electronic brake control module (01c `ECU-CH-EBCM`); discrete `ABS`, `ESC`, `TCS` and `HSA` metal ECUs are largely a functional decomposition in the 153-ID catalogue, not a modern BOM. Regulatory definitions enforce the functional split: FMVSS 126 S5.1.1 requires ESC to apply brake torque **individually to all four wheels**, S5.1.2 requires operation in all driving phases except driver-off, speed **below 20 km/h**, reverse or initialisation, and S5.1.3 requires ESC to remain activatable **even when ABS or TCS is active** (`https://www.ecfr.gov/current/title-49/section-571.126`, accessed 2026-12-26; `[R11]`). The sine-with-dwell performance envelope limits yaw rate to **35 percent** of first peak at **1.0 s** after completion of steer and **20 percent** at **1.75 s** (`[R11]`), with a mandatory ESC malfunction tell-tale for faults affecting control or response signal generation/transmission (`[R11]`; UN R140 `[R9]`).

For heavy vehicles, UN R13 electrical brake system drafting principles require **at least two independent braking circuits each acting on at least two wheels**, each with its own independent energy reserve, monitored with a driver warning, and a reserve sized to deliver secondary braking after isolation (`https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf`, accessed 2026-12-26; `[R6]`). This two-circuit principle is the physical boundary that 01c's `ECU-CH-BBW-RED` must satisfy in any type-approved architecture.

The 02 series of UN R13-H (EU 2026/502) adds a dedicated **Electrical Transmission Braking System (ETBS)** chapter for systems where service braking depends exclusively on electrical storage devices (`https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502`, accessed 2026-12-26; `[R7]`): electrical storage devices must allow **eight full brake pedal applications** and still achieve secondary braking on the **ninth**; an Energy Management System monitors storage; a **red warning** activates when service braking is no longer ensured by at least two independent circuits achieving secondary performance; an **acoustic signal** activates no later than **60 s** after the red warning; a **Low Energy Emergency Function** must progressively reduce speed to **at most 20 km/h within 60 s** after the acoustic signal; Annex 8 requires FMEA/FTA, safety strategy, fallback description and verification plans. Earlier R13-H text explicitly defines the safety concept as allowing fall-back to partial operation, change-over to a separate back-up system, or removal of the high-level function, and requires explaining change-over logic, redundancy level and back-up checking features (`https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:42023X0401`, accessed 2026-12-26; `[R7]`).

### 1.2 BBW, pedal simulator and electro-hydraulic vs independent backup

Real production BBW is a spectrum rather than the single `ECU-CH-BBW` + `ECU-CH-BBW-RED` pair in 01c:

- **Dual independent electro-hydraulic actuators with mutual fallback:** an electromechanical brake booster paired with a regenerative-capable ESC acts as two independently capable deceleration paths; public supplier documentation states that if the booster fails the ESC builds hydraulic pressure, and if the ESC fails the booster builds hydraulic pressure (`https://doi.org/10.1007/s38311-018-0009-8`, accessed 2026-12-26). The same two units enable purely regenerative deceleration of up to **0.3 g** with the electromechanical booster versus **0.2 g** with a vacuum booster (`https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module`, accessed 2026-12-26; `[R17]`). The iBooster builds full autonomous braking pressure in about **120 ms**, roughly **three times faster** than a conventional ESP (`https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_180288_en.pdf`, accessed 2026-12-26; `[R16]`); published technical characteristics give supporting force up to **6.2 kN**, main operating voltage **9.8–16 V**, mass **4.4–4.8 kg**, current consumption **< 1 A per 10 bar** at comfort application and motor mechanical power up to **450 W** (`https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf`, accessed 2026-12-26; `[R16]`).
- **Integrated power brake plus redundant brake unit:** one compact vacuum-independent electro-hydraulic unit merges boosting and ESC, giving up to **0.3 g** recuperation and up to **150 ms** time-to-lock; for automated vehicles it is supplemented with a **redundant brake unit** so that a primary failure still brings the vehicle safely to a stop without driver intervention (`https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake/`, accessed 2026-12-26, indexed and searched via `ctx_index` / `ctx_search`; `[R17]`).
- **BBW with hydraulic fallback versus HAD redundancy:** the first production electro-hydraulic BBW (2016) retained a **hydraulic fallback mode** that preserves driver braking on complete loss of onboard electrical power; the HAD variant adds a redundant fall-back level with two networked braking units (`https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future`, accessed 2026-12-26; `[R19]`). Two independent actuators can provide either mechanical/hydraulic fallback or full brake-by-wire functionality (`[R19]`).
- **Dry electromechanical braking (EMB):** public SAE work describes an architecture with a Main Center Control Unit, a **redundant Backup Center Control Unit** and **four Wheel Control Units** over CAN FD (`https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801`, accessed 2026-12-26; `[R20]`). Fail-operational EMB literature requires double wiring and a second energy storage for spontaneous power loss (`https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF`, accessed 2026-12-26; `[R20]`), and public reporting of braking-loss analysis quotes an **ASIL D target of 10 FIT** (`https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems`, accessed 2026-12-26; `[R30]`). Academic integrated EHB actuator requirements state **0–10 MPa within 200 ms**, static pressure error within **±0.1 MPa** and piston displacement velocity **0–0.12 m/s** (`https://link.springer.com/article/10.1186/s10033-024-01175-6`, accessed 2026-12-26; `[R18]`).

ISO 26262-4:2018 6.4.2 NOTE 3 specifically uses a **brake-by-wire application whose safety mechanism depends on the power supply** as the example for specifying the emergency operation tolerance time interval when the safe state cannot be reached within the FTTI (`https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf`, accessed 2026-12-26; `[R2]`). ISO 26262-9:2018 Table 1 permits ASIL D decomposition only into **ASIL C(D) + ASIL A(D)**, **ASIL B(D) + ASIL B(D)** or **ASIL D(D) + QM(D)**, with independence and dependent-failure analysis required (Clause 7) and the safety mechanism taking the higher decomposed ASIL where decomposition splits intended functionality and safety mechanism (5.4.7) (`https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-9-2018.pdf`, accessed 2026-12-26; `[R1]`). This constrains how 01c can claim an independent `ECU-CH-BBW-RED` without a shared-supply or shared-software common-cause argument.

### 1.3 EPS, RWS and steering safety goals

NHTSA's functional safety assessment of a generic EPS with active steering and four-wheel steering features defines the top safety goal **SG 1: prevent unintended self-steering in any direction under all vehicle operating conditions, ASIL D**, and imposes an explicit interface requirement that on an ASIL C/D violation the EPS sends a **vehicle instability message to the vehicle stability controller**; it also records the mechanical steering system as the fallback when electric assist is unavailable (`https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13501_812575_electricpowersteeringreport.pdf`, accessed 2026-12-26; `[R22]`). A public MCU application note classifies the "unwanted steering" hazard as **ASIL D with FTTI in the order of milliseconds**, safe state being assist warning plus driver manual control (`https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982`, accessed 2026-12-26; `[R22]`). Power-supply architecture analysis concludes that single-logic EPS with a single-channel supply fits up to ASIL B, ASIL C needs dual logic, and **ASIL D in general requires dual logic and dual-channel supply** (`https://rpsonline.com.sg/proceedings/esrel2020/pdf/5731.pdf`, accessed 2026-12-26; `[R22]`).

Production assist envelopes: standard column EPS delivers **40–95 Nm**, high-output column EPS up to **110 Nm** (`https://www.nexteer.com/release/nexteer-expands-portfolio-with-high-output-column-assist-electric-power-steering`, accessed 2026-12-26; `[R23]`), and high-torque column EPS quotes **80–100 Nm** with rack forces up to **12 kN** (`http://www.thyssenkrupp-automotive-technology.com/en/products-and-services/steering/column-eps`, accessed 2026-12-26; `[R23]`).

UN R79 (consolidated 2025/3) governs both EPS and RWS: for power-assisted steering, engine stop or transmission failure shall cause **no immediate change in steering angle**; for full power steering the vehicle must not be driven indefinitely above **10 km/h** with a fault warning active; energy/control transmission failure must still permit at least **24 "figure of eight" manoeuvres** (40 m loop diameter at 10 km/h) for control energy source failure and **25** for energy transmission failure; M1 steering effort limits are **15 daN intact** and **30 daN with failure** (`https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng`, accessed 2026-12-26; `[R14]`). Auxiliary Steering Equipment (which includes RWS) must not cause a sudden significant change in vehicle behaviour on failure and is verified by a **100 m radius circular test at 80 km/h** for M1/N1 plus a manufacturer-defined transient test, with warnings on control cut-off, energy supply failure and external wiring break (`[R14]`). A published RWS control patent gives a concrete ASIL D speed-dependent angle-limit method for an actuator rotating at **20°/s**: actuator FTT **13 ms** plus ESP FTT **100 ms** gives a combined **113 ms** reaction budget, with yaw-rate change limits **< 5°/s below 50 km/h** and **< 3°/s above 50 km/h** (`https://patents.google.com/patent/EP2999614A1/en`, accessed 2026-12-26; `[R24]`). Academic and OEM-adjacent studies bound rear steer angle typically to **±2.9°–5°** at high speed (up to **10°** for a low-speed manoeuvrability variant) and rate **≥ 25°/s** (`https://www.mdpi.com/1996-1073/14/19/6306`, accessed 2026-12-26; `[R24]`). AWD/torque-vectoring yaw authority is coordinated with ESC rather than packaged as a D2 ECU: over-actuation studies use constraints of **0 < T < 300 Nm** and **±150 kNm/s** slew for 4WD and independent-wheel i-AWD, with rear axle steering **±2.9° / ±20°/s** and front axle steering **±22.9° / ±75°/s** *(assumption — academic optimiser constraints, not a type-approval limit)* (`https://doi.org/10.1016/j.mechatronics.2019.02.006`, accessed 2026-12-26; `[R24]`).

### 1.4 EPB, air suspension, active roll stabilisation, damping and active camber/toe

EPB production hardware is motor-on-caliper with a self-locking spindle and **no clamp-load sensor** in most designs; clamp force is inferred from motor current, and calibration drift with low-temperature grease is a recognised non-fault hazard (`https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate`, accessed 2026-12-26; `[R21]`). A published Tier-1 product family quotes **13.5–25 kN clamp force**, **< 1 Nm residual drag**, **> 100,000 duty cycles**, more than **250 million calipers** in service, and AD redundancy features (`https://www.zf.com/products/en/cars/products_64237.html`, accessed 2026-12-26, indexed and searched via `ctx_index` / `ctx_search`; `[R21]`). An earlier production EPB design paper specifies **17 ± 2 kN** maximum clamp force, **100,000** full-load cycles, and a constant reduced clamping force giving **0.15 g** dynamic deceleration with ignition off assuming tyre-road friction > 0.2 (`https://www.researchgate.net/publication/296664252_Design_and_Control_of_an_Electric_Park_Brake`, accessed 2026-12-26; `[R21]`). The current-proxy worked example shows about **30 percent clamp-force loss at -25 °C** for unchanged current cut-off *(illustrative worked example)* (`[R21]`).

Active chassis in production is organised around a **central Electronic Chassis Platform coordinator plus axle-local 48 V actuator controllers**, not four independent ZCU-hosted ASIL-B `ASUS`/`SCM`/`CDC`/`ARS`/`CAMB` boxes. Public OEM technical documentation describes electromechanical active roll stabilisation with two split stabiliser halves per axle and a three-stage planetary gearbox delivering up to **1,200 Nm**, latency of **a few milliseconds** between roll sensing and motor response, commands from front/rear axle control units belonging to the Electronic Chassis Platform, and a **48 V** power net (`https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r`, accessed 2026-12-26; `[R25]`). A NHTSA technical service bulletin describes the same family: Driver Assistance Systems Control Module sends control signals every **5 ms**, one axle suspension stabilisation control module processes each axle, a **48 V** brushless motor peaks around **2.0 kW** briefly, and control modules use **12 V Terminal 30** for networking plus **48 V Terminal 40** for the power path (`https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf`, accessed 2026-12-26; `[R25]`). Tier-1 documentation gives ZF ERC up to **1,400 Nm** (`https://www.zf.com/products/en/cars/products_64236.html`, accessed 2026-12-26; `[R25]`) and Schaeffler eARC **±30°** rotation, **4,500 Nm/s** adjustment speed, **850–1,200 Nm** support torque, **> 1.5 kW peak per axle** on 48 V, with 12 V and 48 V variants and separate actuator/ECU mounting (`https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf`, accessed 2026-12-26; `[R25]`). Active camber/toe (`ECU-CH-CAMB`) and continuous damping control (`ECU-CH-CDC`) remain supplier-specific *(assumption)* and are commonly integrated into the same chassis/suspension controller rather than separate ECUs.

### 1.5 SRS / ACM / CRASH / PED-PROT — dual-microcontroller safing and PSI5 satellites

Production airbag control units are **single self-contained safety islands with a main microcontroller plus a redundant safety microcontroller**, internal accelerometers cross-checked against distributed satellite accelerometers and pressure sensors, and **AND-gated firing decisions** from both controllers; capacitors provide typically **100–200 ms** of autarkic operation so deployment still works if the vehicle battery is severed early in a crash (`https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf`, accessed 2026-12-26; `[R26]`). Independent circuit design separates collision detection, firing determination and firing drive, with a safing sensor gate that blocks squib firing even if the main G-sensor path commands it (`https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf`, accessed 2026-12-26; `[R26]`). Probabilistic model checking of a two-microcontroller ACU confirms ASIL D compliance for unintended deployment where a single-microcontroller variant does not, and states ASIL D tolerable hazard rate **10^-8 per hour** (`https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf`, accessed 2026-12-26; `[R26]`). Public airbag IC documentation confirms ASIL D system readiness, two fully isolated deployment voltage regulators with nominal **18 V** deployment voltage, external safing FETs, configurable squib drivers, energy-reserve capacitor diagnostics and **PSI5 v2.3** satellite sensor interfaces (`https://www.st.com/en/automotive-analog-and-power/l9690.html`, accessed 2026-12-26; `[R26]`).

PSI5 is the production satellite link: **two unshielded wires** carry both power and Manchester-encoded current-modulated data at **125 kbps** (189 kbps optional), **8–24 data bits** plus parity or **3-bit CRC**, maximum sensor quiescent current approximately **50 mA**, and a **20 mA** additional sink current for logic high (`https://www.psi5.org/overview`, accessed 2026-12-26, indexed and searched via `ctx_index` / `ctx_search`; `[R27]`). Qualified satellite accelerometers cover **±120/240/480 g** for ASIL D airbag systems (`https://www.bosch-semiconductors.com/products/mems-sensors/safety-systems/sma886`, accessed 2026-12-26; `[R27]`) and **±15.5 g to ±500 g** with AK-LV 27 / ISO 26262 ASIL D development (`https://www.nxp.com/assets/block-diagram/en/NXLS96.pdf`, accessed 2026-12-26; `[R27]`). MCU PSI5 modules support 125/189 kbps, two independent parallel channels, 32 frames per channel and **1 µs** timestamp resolution (`https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-peripheral-sensor-interface-v1.0.pdf-training-en.pdf`, accessed 2026-12-26; `[R27]`).

Pedestrian protection active-hood actuators (`ECU-CH-PED-PROT`) are pyrotechnic or spring-driven and must be safed like squib loops; public crash-sensing literature treats pedestrian impact detection as a satellite-sensor input to the ACU *(assumption on 01c-specific partition)* (`[R27]`).

### 1.6 TPMS — direct RF sensing and dual-market reporting windows

Direct TPMS uses wheel-mounted pressure/temperature transmitters with LF wake and UHF RF reporting; **433 MHz** in 01c is region-specific *(illustrative)* and must be type-approved per market (315/433 MHz variants exist). US FMVSS 138 S4.2 requires the low-pressure tell-tale to illuminate within **20 minutes** after pressure falls to **25 percent below cold placard pressure** or the Table 1 minimum activation pressure, whichever is higher: **140 kPa (20 psi)** for P-metric Standard Load, **160 kPa (23 psi)** for Extra Load, **200 kPa (29 psi)** for Load Range C, **240 kPa (35 psi)** for Load Ranges D and E (`https://www.ecfr.gov/current/title-49/section-571.138`, accessed 2026-12-26; `[R12]`). The stowed spare is not required to be monitored (`[R12]`). UNECE regimes are tighter: UN R64 (02 series) requires warning within **10 minutes** for a puncture of **20 percent** or **150 kPa** (whichever is higher), within **60 minutes cumulative driving** for diffusion loss of **20 percent**, and within **10 minutes** for a malfunction affecting generation/transmission of control or response signals; operation is required from **40 km/h or below** up to maximum design speed, and UN R10 EMC compliance applies (`https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng`, accessed 2026-12-26; `[R13]`). UN R141 tightens this to **10 minutes** for 20 percent loss with minimum **150 kPa** for C1 and **220 kPa** for C2 tyres (`https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng`, accessed 2026-12-26; `[R13]`).

### 1.7 Communication protection and safety-element coexistence

AUTOSAR E2E Protocol R24-11 / R22-11 defines Profile 4 with **16-bit length, 16-bit counter, 32-bit CRC (polynomial 0xF4ACFB13) and 32-bit Data ID** (12-byte header, up to 4096 bytes user data) and Profile 5 with **8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID** (3-byte overhead), both supporting ASIL D when the residual error probability is quantitatively justified (`https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf`, accessed 2026-12-26; `[R15]`). E2E is **detection only**; the consumer must implement the reaction and timeout (`[R15]`). ISO 26262-9:2018 Clause 6 states that a lower-ASIL or QM sub-element may coexist with a higher-ASIL element **only with evidence of freedom from interference**, otherwise it inherits the highest ASIL; ISO 26262-6:2018 7.4.9 requires dedicated hardware support such as an MPU for ASIL D software partitioning plus integration verification evidence (`https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf`, accessed 2026-12-26; `[R4]`). ISO 26262-5:2018 reference targets for ASIL D are **SPFM ≥ 99 percent, LFM ≥ 90 percent, PMHF < 10 FIT (10^-8 /h)** (`https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf`, accessed 2026-12-26; `[R3]`). ISO 21448:2022 (SOTIF) complements ISO 26262 for `ECU-CH-CA` functional insufficiencies without faults (`https://www.iso.org/standard/77490.html`, accessed 2026-12-26; `[R5]`).

---

## 2. Normative standards mapping table

All entries `[R1]`–`[R30]` have full primary URLs accessed **2026-12-26** in `## References`.

| Standard / regulation | Normative scope used in D2 | Mapped canonical IDs | Ref |
|---|---|---|---|
| ISO 26262-2:2018 / -3:2018 | Safety lifecycle, item definition, HARA and ASIL determination | All 22 `ECU-CH-*` | `[R1]` |
| ISO 26262-4:2018 6.4.2 | FTTI, FHTI and emergency operation tolerance time interval; BbW supply-dependent example | `BBW`, `BBW-RED`, `PED`, `EPS`, `EBCM` | `[R2]` |
| ISO 26262-5:2018 Tables 4–6 | Hardware metrics SPFM, LFM, PMHF targets and fault classification | All ASIL-D and ASIL-B D2 ECUs | `[R3]` |
| ISO 26262-6:2018 7.4.8–7.4.9, Annex D | Software coexistence, MPU-backed ASIL-D partitioning, memory/timing/communication FFI evidence | `EPB`, `PED-PROT`, `CA`, `VDC`, `EBCM` | `[R4]` |
| ISO 26262-8:2018 | Verification, confirmation measures, safety case and dependent-failure support | All 22 `ECU-CH-*` | `[R1]` |
| ISO 26262-9:2018 Clause 5 Table 1 | ASIL decomposition schemas for ASIL D; safety-mechanism ASIL allocation | `BBW` / `BBW-RED`, `PED` / `EBCM`, `CA` / `VDC` | `[R1]` |
| ISO 26262-9:2018 Clause 6–7 | Coexistence criteria and dependent-failure / independence analysis | `EPB`, `PED-PROT`, ZCU-hosted ASIL-B functions | `[R1]` |
| ISO 21448:2022 (SOTIF) | Hazardous behaviour without fault, ODD and trigger conditions | `CA`, `VDC`, `BBW`, `EPS` | `[R5]` |
| UN R13 (heavy vehicles) | Two independent brake circuits, independent energy reserves, electrical transmission principles | `EBCM`, `ABS`, `ESC`, `BBW`, `BBW-RED` | `[R6]` |
| UN R13-H 02 series (EU 2026/502) | ETBS electrical storage, 8+1 brake applications, EMS, red/acoustic warnings, low-energy emergency function, Annex 8 safety concept | `BBW`, `BBW-RED`, `PED`, `EPB` | `[R7]` |
| UN R13-H earlier series | ABS/ESC/BAS provisions, fall-back and back-up change-over documentation | `ABS`, `ESC`, `TCS`, `HSA`, `EBCM` | `[R7]` |
| UN R140 | Passenger-car ESC performance and malfunction tell-tale | `ESC`, `VDC`, `EBCM` | `[R9]` |
| UN R79 (2025/3) + Annex 4 | Power-assisted/full-power steering failure behaviour, figure-of-eight reserve, ASE/RWS failure circular test and warnings | `EPS`, `RWS`, `VDC` | `[R14]` |
| UN R64 (02 series) and UN R141 | TPMS puncture/diffusion/malfunction detection windows and minimum activation pressures | `TPMS` | `[R13]` |
| UN R100 Rev.3 + 2025 amendment | Electric powertrain safety, HV isolation and post-crash electrical safety interaction | `SRS`, `CRASH`, `BBW`, `PED` | `[R10]` |
| UN R10 | EMC for TPMS RF receivers and all chassis ECUs | All 22 `ECU-CH-*` | `[R13]` |
| FMVSS 126 (49 CFR 571.126) | Four-wheel independent brake torque, sine-with-dwell yaw ratios, ESC malfunction tell-tale | `ESC`, `EBCM`, `VDC`, `ABS`, `TCS` | `[R11]` |
| FMVSS 138 (49 CFR 571.138) | 25 percent underinflation within 20 minutes, minimum activation pressure table, malfunction tell-tale | `TPMS` | `[R12]` |
| 49 CFR 563.5 + UN GRSG EDR | Deployment time definition, 0–250 ms range with ±2 ms accuracy and 1 ms resolution | `SRS`, `CRASH`, `PED-PROT` | `[R28]` |
| PSI5 V1.3 / V2.1 | Two-wire 125/189 kbps current-modulated satellite accelerometer interface | `SRS`, `CRASH`, `PED-PROT` | `[R27]` |
| AUTOSAR FO R24-11 E2E | Detection-only E2E Profiles 4 and 5, CRC/counter/Data ID, periodic-data assumption | `BBW`, `BBW-RED`, `EPS`, `VDC`, `CA` | `[R15]` |
| ISO 14229-1 UDS / ISO 13400 DoIP | Diagnostic services, routines, safing interlocks and DTC/freeze-frame reporting | All 22 `ECU-CH-*` | `[R7]` |
| ISO/SAE 21434 + UN R155 / R156 | CSMS, TARA, SUMS, signed OTA, rollback and safe-state update gating | All 22 `ECU-CH-*` | `[R29]` |

---

## 3. Quantitative envelope table

Values without a reference key are explicitly marked *(illustrative)* or *(assumption)*. Production targets must be re-derived from OEM HARA, HIL timing measurement and type-approval testing.

| Quantity | Envelope / value | Status and source | Mapped IDs |
|---|---|---|---|
| FTTI, EPS unintended steering | "in the order of milliseconds"; ASIL D | Source `[R22]` (Infineon AN1100) | `EPS`, `VDC` |
| FTTI, RWS ASIL D safe action | Actuator 13 ms at 20°/s + ESP 100 ms = 113 ms combined; yaw-rate change < 5°/s below 50 km/h, < 3°/s above 50 km/h | Source `[R24]` (EP2999614A1 design example) | `RWS`, `VDC` |
| FTTI, ABS/ESC/BBW/EPS | 10–20 ms | *(illustrative)* — 01c open item, no HARA or HIL trace | `ABS`, `ESC`, `BBW`, `EPS` |
| Brake pressure build, iBooster | Full autonomous pressure in about 120 ms; ~3x faster than conventional ESP | Source `[R16]` (Bosch press kit) | `BBW`, `PED`, `EBCM` |
| Brake pressure build, integrated power brake | Up to 150 ms time-to-lock; up to 0.3 g recuperation | Source `[R17]` (Bosch IPB) | `BBW`, `EBCM` |
| Brake pressure build, integrated EHB | 0–10 MPa within 200 ms; static error ±0.1 MPa; piston speed 0–0.12 m/s | Source `[R18]` (Springer CJME) | `BBW`, `BBW-RED` |
| Brake booster mechanical envelope | Supporting force up to 6.2 kN; 9.8–16 V; 4.4–4.8 kg; < 1 A per 10 bar; motor ≤ 450 W mechanical | Source `[R16]` (iBooster summary PDF) | `BBW`, `PED` |
| Regenerative deceleration | 0.3 g with electromechanical booster + ESC hev; 0.2 g with vacuum booster + ESC hev | Source `[R17]` | `BBW`, `EBCM`, `VDC` |
| ETBS reserve and emergency function | 8 full applications then 9th secondary; acoustic ≤ 60 s after red warning; reduce to ≤ 20 km/h within 60 s after acoustic | Source `[R7]` (UN R13-H 02 series) | `BBW`, `BBW-RED`, `EPB` |
| ASIL D random hardware targets | SPFM ≥ 99 percent; LFM ≥ 90 percent; PMHF < 10 FIT (10^-8 /h); braking-loss analysis target 10 FIT | Sources `[R3]`, `[R30]` | All ASIL-D D2 IDs |
| EPS assist torque / rack force | 40–95 Nm standard column, up to 110 Nm high output; 80–100 Nm high torque, rack force up to 12 kN | Sources `[R23]` | `EPS`, `VDC` |
| Steering effort limits, UN R79 | M1 15 daN intact / 30 daN failed; 24 or 25 figure-of-eight loops, 40 m diameter at 10 km/h | Source `[R14]` | `EPS`, `RWS` |
| RWS angle and rate | ±2.9°–5° typical, up to 10° low-speed variant; rate ≥ 25°/s | Source `[R24]` | `RWS`, `VDC` |
| EPB clamp force and durability | 13.5–25 kN portfolio; 17 ± 2 kN design example; < 1 Nm residual drag; > 100,000 duty cycles; 0.15 g dynamic hold when ignition off | Sources `[R21]` | `EPB`, `BBW-RED` |
| EPB cold-current drift | ~30 percent clamp loss at -25 °C at unchanged current cut-off | *(illustrative)* worked example `[R21]` | `EPB` |
| EPB apply time / hold duration | 0.3–0.8 s apply; 12 V hold during post-crash window | *(assumption)* — pending caliper dyno and supply sizing | `EPB`, `BBW-RED` |
| Active roll torque / response | Up to 1,200 Nm (eAWS) and 1,400 Nm (ERC); ±30° and 4,500 Nm/s (eARC); > 1.5 kW peak/axle; 5 ms control cycle; few ms sensor-to-motor latency; 2.0 kW peak 48 V motor | Sources `[R25]` | `ARS`, `ASUS`, `SCM`, `CDC` |
| AWD / i-AWD torque slew | 0–300 Nm per wheel, ±150 kNm/s slew | *(assumption)* — academic optimiser constraint `[R24]`, not a production limit | `VDC` (interface to D1) |
| ESC sine-with-dwell yaw ratio | ≤ 35 percent of first peak at 1.0 s after completion of steer; ≤ 20 percent at 1.75 s | Source `[R11]` | `ESC`, `EBCM`, `VDC` |
| ESC operating speed floor | Active in all phases except driver-off, reverse, initialisation and speed < 20 km/h | Source `[R11]` | `ESC`, `HSA`, `VDC` |
| SRS crash sensing / inflator / bag fill | Sensing 10–15 ms; inflator signal 2–3 ms; bag inflation ~30 ms; 13 cm minus 30 ms criterion gives ~15–20 ms sensing at 48 km/h barrier | Source `[R28]` (NASA assessment) | `SRS`, `CRASH` |
| SRS deployment command, EDR | 0–250 ms range, ±2 ms accuracy, 1 ms resolution; crash-test first-stage commands 2.5–17.5 ms; capacitor reserve 100–200 ms; deployment voltage nominal 18 V; belt tensioner ~4 kN | Sources `[R26]`, `[R28]` | `SRS`, `CRASH`, `PED-PROT` |
| PSI5 link | 125 kbps (189 kbps optional), 2 wires, 8–24 data bits, parity or 3-bit CRC, ~50 mA quiescent, +20 mA data sink, 1 µs MCU timestamp | Source `[R27]` | `SRS`, `CRASH` |
| TPMS US reporting | ≤ 20 min at 25 percent under cold placard or MAP 140/160/200/240 kPa by tyre class | Source `[R12]` | `TPMS` |
| TPMS UN reporting | Puncture ≤ 10 min at 20 percent or 150 kPa; diffusion ≤ 60 min cumulative at 20 percent; malfunction ≤ 10 min; active from ≤ 40 km/h | Sources `[R13]` | `TPMS` |
| TPMS UHF / LF physical layer | 433 MHz RF and LF wake coils | *(illustrative)* — region-specific, verify market allocation | `TPMS` |
| E2E protection overhead | Profile 4: 12-byte header, 16-bit counter, CRC-32 (0xF4ACFB13); Profile 5: 3-byte header, 8-bit counter, CRC-16 (0x1021) | Source `[R15]` | `BBW`, `EPS`, `VDC`, `CA` |
| CH-CAN FD cycle times | 2–5 ms regen blend; < 10 ms dual pedal; < 20 ms ADAS brake/steer request | *(illustrative)* — 01c backlog items 1 and 15; requires bus-load and HIL verification | All safety-island D2 IDs |

---

## 4. Reality-gap ledger vs 01c catalogue

| Gap ID | 01c catalogue / derivation claim | Production and normative reality | Impact and required fix |
|---|---|---|---|
| G1 | 22 discrete `ECU-CH-*` hardware identities | Production consolidates ABS/TCS/ESC/HSA into `EBCM`, integrates EPB control into the brake module in some BBW systems, and coordinates suspension/roll/damping through a central chassis platform with axle-local controllers (`[R16]`, `[R17]`, `[R19]`, `[R25]`) | Declare the 22 IDs as functional/vECU allocations with explicit packaging variants; stop implying a 22-box BOM |
| G2 | `ECU-CH-BBW` primary + `ECU-CH-BBW-RED` independent ASIL-D ECU, independent battery feed and CAN FD | Production uses mutually independent booster + ESC, integrated power brake + redundant brake unit, hydraulic-fallback BBW, or dual centre units + 4 wheel control units (`[R16]`, `[R17]`, `[R19]`, `[R20]`) | Map `BBW-RED` to an actual second actuator/control channel with verified independence (supply, clock, software, bus) and dependent-failure analysis per ISO 26262-9 Clause 7 `[R1]` |
| G3 | BBW-RED defined only as a separate clamp actuator path with direct battery feed | UN R13-H 02 ETBS requires monitored electrical energy reserves, 8+1 brake applications, red/acoustic warnings and a 60 s low-energy emergency function to ≤ 20 km/h; first-generation BBW relies on hydraulic fallback `[R7]`, `[R19]` | Add ETBS energy-management state machine, reserve sizing, warning ladder and low-energy emergency deceleration to `BBW`/`BBW-RED` requirements and safe-state tables |
| G4 | `ECU-CH-EPB` on `ZCU-RL` and `ECU-CH-PED-PROT` on `ZCU-FL` with "hardware-isolated ASIL-D partition" | ISO 26262-9 Clause 6 defaults to inheriting the highest ASIL unless freedom from interference is evidenced; ISO 26262-6 7.4.9 demands MPU-equivalent hardware and integration evidence for ASIL D partitioning `[R1]`, `[R4]`. Production pyrotechnic loops live inside the ACU, not a body ZCU `[R26]` | Either reparent `PED-PROT` pyro drivers to `SRS`/`CRASH` safety island or produce MPU/WCET/E2E/DMA/lockout FFI evidence; do not assume a ZCU software partition is sufficient |
| G5 | `EPB` components list "clamp-load sensors" and motor H-bridges | Most production motor-on-caliper EPBs infer clamp from motor current; cold grease shifts current-to-force by ~30 percent without any fault `[R21]` | Replace sensor-dependent safety argument with current-to-force calibration across temperature, ageing and voltage plus parking-grade holds; keep force sensor as optional variant |
| G6 | ASIL-B for `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `TPMS` (all *(illustrative)*) | 48 V ARS actuators deliver up to 1,400 Nm and are subject to UN R79 ASE failure tests at 100 m radius / 80 km/h; unintended roll torque can create yaw/loss-of-control `[R14]`, `[R25]`. TPMS is typically QM with regulated warning lamp rather than ASIL B `[R12]`, `[R13]` | Re-run OEM HARA for active chassis actuators; do not carry ASIL-B as a settled classification. Split `TPMS` safety-relevant warning supervision from QM RF sensing |
| G7 | `SRS` and `CRASH` modelled as two ASIL-D edge ECUs plus `PED-PROT` on `ZCU-FL` | Production ACU is one dual-µC safety island with internal + PSI5 satellite sensors, safing gate, dual firing capacitors and AND-gated dual-µC firing decision `[R26]`, `[R27]` | Model `CRASH` as satellite sensor interface into `SRS` and keep all squib/safing FETs inside the ACU boundary; treat `PED-PROT` hood pyro as a firing channel of the ACU or an equally isolated pyro island |
| G8 | `ECU-CH-CA` on `HPC-ADAS` with "direct ASIL-D channel" plus DDS/SOME/IP supervision | Adaptive Platform compute is an SEooC; ISO 26262-6 7.4.8 and -9 Clause 6/5 Table 1 constrain mixed-ASIL software and decompositions `[R1]`, `[R4]`. E2E detects faults only and covers periodic/semi-periodic traffic `[R15]` | Document decomposition of `CA` planning (QM/D or C(D)) vs independent safety evaluator on safety island; use periodic E2E-protected frames plus consumer timeout, not event-triggered DDS alone |
| G9 | E2E Profile 4 applied to 2–5 ms CH-CAN FD control frames | Profile 4 adds a 12-byte header (16-bit counter, CRC-32, Data ID) and requires configured MaxDeltaCounter and timeout handling `[R15]` | Budget CAN FD payload and bus load; specify MaxDeltaCounter, timeout and safe reaction per signal; consider Profile 5 (3-byte overhead) where the quantitative safety case permits |
| G10 | 433 MHz RF and LF wake coils assumed for `TPMS` | FMVSS 138 and UN R64/R141 specify performance, not a single RF frequency; regional spectrum allocation applies `[R12]`, `[R13]` | Make RF band, wake strategy and spare/winter-wheel relearn a variant parameter |
| G11 | `FTTI` of 10–20 ms for ABS/ESC/BBW/EPS with no HARA derivation | FTTI is hazard- and actuator-dependent: EPS unwanted steering is "order of milliseconds" `[R22]`; the RWS patent computes 113 ms for a 20°/s actuator plus 100 ms ESP `[R24]`; ISO 26262-4 6.4.2 permits a separate emergency operation tolerance interval for supply-dependent BbW `[R2]` | Replace one blanket FTTI with per-safety-goal FTTI, FDTI/FRTI allocation, and explicit emergency-operation tolerance interval backed by HIL and vehicle test |
| G12 | UN R100 / HV post-crash isolation and `SRS` battery-disconnect interplay | UN R100 governs electric powertrain safety including HV isolation; 01c only notes HV/LV de-energisation for pyro diagnostics `[R10]` | Add normative post-crash HV disconnect and service-isolation interface between `SRS`, `ECU-EN-PWR` and D1 HV safety; verify brake/steering availability after HV loss |
| G13 | ZCU loss safe state asserts safety-island braking/steering unaffected; EPB clamp loss relies on "independent 12 V hold" | 48 V active chassis controllers draw 12 V Terminal 30 logic and 48 V Terminal 40 power, with > 1.5 kW peak per axle `[R25]`; a shared 12 V eFuse fault can affect both logic and backup if not separated | Perform supply FMEA / common-cause eFuse analysis across `PWR-LV-CRITICAL`, ZCU rails and 48 V DC/DC; verify crank dips and post-crash hold |
| G14 | EDR / crash deployment timing not mapped to `SRS`/`CRASH` diagnostics | 49 CFR 563.5 and UN GRSG define deployment time 0–250 ms ±2 ms at 1 ms resolution; EDR crash tests show 2.5–17.5 ms first-stage commands with much longer real-world low-delta-V times `[R28]` | Add deployment-time recording, crash-severity classification trace and safing-window calibration evidence to `SRS` diagnostics |

---

## 5. Open calibration checklist

1. **Per-safety-goal FTTI derivation:** separate FDTI/FRTI for unintended steering, unintended deceleration, brake-demand loss and unintended pyro firing; validate against ISO 26262-4 6.4.2 and HIL fault injection (`[R2]`, `[R22]`).
2. **BBW redundancy topology election:** choose hydraulic-fallback BBW, integrated power brake + redundant brake unit, or dry EMB dual-centre + wheel ECUs; map `ECU-CH-BBW`/`BBW-RED` to physical channels and close ISO 26262-9 Table 1 decomposition and DFA (`[R1]`, `[R16]`–`[R20]`).
3. **ETBS energy reserve and EMS calibration:** storage sizing for 8 full applications + 9th secondary, ageing and cold-temperature derate, red/yellow/acoustic warning thresholds and the 60 s ≤ 20 km/h low-energy emergency function (`[R7]`).
4. **Regen-to-friction blend:** 0.2–0.3 g regenerative blend with `ECU-PT-BMS`, `ECU-PT-MCU`/`EAXLE` and `EBCM`, including ABS cut-out, low-speed, cold battery, full battery and split-mu transitions (`[R17]`).
5. **Brake actuator dynamics:** pressure build 120–200 ms targets, ±0.1 MPa static tolerance, pedal-simulator feel map and fallback switchover hysteresis (`[R16]`–`[R18]`).
6. **EPS/RWS stability envelope:** dual torque/angle plausibility, assist fade-out curve, UN R79 24/25 figure-of-eight energy reserve, RWS speed-dependent angle limiter and 113 ms-class combined FTT check (`[R14]`, `[R22]`, `[R24]`).
7. **EPB clamp model and cold calibration:** motor-current-to-clamp-force map over -40 °C to +85 °C, grease ageing, voltage sag, hill-hold grade margin and 0.15 g dynamic hold (`[R21]`).
8. **Active chassis HARA re-assessment:** ASIL classification of `ARS`, `ASUS`, `SCM`, `CDC`, `CAMB` versus UN R79 ASE failure tests, plus 48 V / 12 V supply partition and 5 ms control-cycle budget (`[R14]`, `[R25]`).
9. **ACU and PSI5 calibration:** crash discriminators, safing thresholds, dual-µC AND gating, PSI5 satellite placement and CRC/parity error handling, 100–200 ms capacitor reserve and 18 V deployment rail (`[R26]`, `[R27]`).
10. **ZCU ASIL-D partition evidence:** MPU configuration review against linker map, worst-case response-time bound including high-rate wheel interrupts, per-message E2E counter/CRC/timeout injection and pyro diagnostic lockouts for `EPB` and `PED-PROT` (`[R1]`, `[R4]`).
11. **TPMS dual-market calibration:** FMVSS 138 25 percent / 20 min / MAP thresholds and UN R64/R141 20 percent / 10 min puncture / 60 min diffusion with 150/220 kPa floors, RF band variant, wheel-ID auto-location and spare-wheel policy (`[R12]`, `[R13]`).
12. **E2E and diagnostic budgets:** Profile 4 vs Profile 5 selection, 12-byte or 3-byte header fit in 2–5 ms CAN FD frames, MaxDeltaCounter, timeout reactions, UDS `0x31` safing interlocks and EDR deployment-time logging (`[R15]`, `[R28]`).

---

## 6. Production partitioning and safety-island flow

```mermaid
flowchart TD
  subgraph PEDAL["Driver and pedal interface"]
    PED["ECU-CH-PED dual pedal travel and force sensors"]
    PEDM["Pedal simulator and isolation valve"]
  end
  subgraph ISLAND["SAFETY-ISLAND ASIL-D edge electronics"]
    EBCM["ECU-CH-EBCM ABS TCS ESC HSA and VDC stabilizer"]
    BBW["ECU-CH-BBW primary booster or integrated power brake"]
    BBR["ECU-CH-BBW-RED redundant unit or hydraulic fallback"]
    EPS["ECU-CH-EPS dual logic and dual supply assist"]
    ACU["ECU-CH-SRS and ECU-CH-CRASH dual MCU ACU"]
  end
  subgraph HPC["HPC-ADAS and zonal I O"]
    CA["ECU-CH-CA planning and independent safety evaluator"]
    ZRL["ZCU-RL EPB ASUS SCM CDC and RF aggregation"]
    ZRR["ZCU-RR TPMS ARS and CAMB aggregation"]
    ZFL["ZCU-FL pedestrian sensor and AVAS termination"]
  end
  subgraph ACT["Physical actuators"]
    HYD["Four wheel hydraulic modulator and calipers"]
    BACK["Independent actuator or accumulator reserve"]
    RACK["Steering rack and mechanical column link"]
    PYRO["Squib loops safing FETs and belt tensioners"]
    CHAS["48 V active roll and air spring actuators"]
  end
  PED --> PEDM
  PEDM --> BBW
  PEDM --> EBCM
  CA -- "Periodic E2E Profile 4 request" --> EBCM
  CA -- "Periodic E2E Profile 4 request" --> BBW
  CA -- "Periodic E2E Profile 4 request" --> EPS
  BBW --> HYD
  EBCM --> HYD
  BBW -- "Supply and compute independence" --> BBR
  BBR --> BACK
  EBCM -- "E2E status and yaw authority" --> EPS
  EPS --> RACK
  ACU -- "PSI5 two wire satellite link" --> ZFL
  ACU --> PYRO
  ZRL --> CHAS
  ZRR --> CHAS
  ZRL -- "E2E status only" --> EBCM
  ZRR -- "E2E status only" --> EBCM
```

## 7. Brake-by-wire primary-to-backup handover sequence

```mermaid
sequenceDiagram
  participant DRV as Driver pedal or ADS request
  participant PED as ECU-CH-PED and pedal simulator
  participant BBW as ECU-CH-BBW primary actuator
  participant VDC as ECU-CH-EBCM and ECU-CH-VDC
  participant RED as ECU-CH-BBW-RED backup path
  participant EMS as Energy management and warning
  participant ZRL as ZCU-RL and ECU-CH-EPB

  DRV->>PED: Pedal travel and force dual channel
  PED->>BBW: Redundant demand with E2E counter and CRC
  PED->>VDC: Mirrored demand and plausibility reference
  BBW->>VDC: Achieved pressure and actuator health
  VDC->>BBW: Regen blend and stability modulation
  alt Primary deviation or rail undervoltage
    VDC->>RED: Independent switchover request and demand
    RED->>EMS: Reserve state and independent supply status
    EMS->>DRV: Red warning and acoustic signal within 60 s
    RED->>VDC: Backup deceleration achieved
  else Primary healthy
    BBW->>VDC: Pressure within 120 to 200 ms envelope
  end
  alt Low energy emergency condition
    EMS->>RED: Progressive deceleration aim at or below 20 km/h
    RED->>ZRL: Standstill hold and EPB apply request
    ZRL->>DRV: Parking hold confirmation
  else Service braking available
    EMS->>EMS: Continue energy reserve supervision
  end
```

## 8. Chassis braking and steering safety state model

```mermaid
stateDiagram-v2
  state "BOOT_SELF_TEST" as BOOT_SELF_TEST
  state "NORMAL_BRAKE" as NORMAL_BRAKE
  state "REGEN_BLEND" as REGEN_BLEND
  state "STABILITY_INTERVENTION" as STABILITY_INTERVENTION
  state "BBW_BACKUP_ACTIVE" as BBW_BACKUP_ACTIVE
  state "LOW_ENERGY_EMERGENCY" as LOW_ENERGY_EMERGENCY
  state "EPB_HOLD_AT_STANDSTILL" as EPB_HOLD_AT_STANDSTILL
  state "ASSIST_FADE_OUT" as ASSIST_FADE_OUT
  state "SAFE_STOP_LOCKOUT" as SAFE_STOP_LOCKOUT

  [*] --> BOOT_SELF_TEST
  BOOT_SELF_TEST --> NORMAL_BRAKE: Pedal IMU wheel speed and redundant supply pass
  BOOT_SELF_TEST --> SAFE_STOP_LOCKOUT: Fatal self test fault
  NORMAL_BRAKE --> REGEN_BLEND: BMS regen available and pedal demand valid
  REGEN_BLEND --> STABILITY_INTERVENTION: ABS ESC or RWS yaw limit active
  NORMAL_BRAKE --> STABILITY_INTERVENTION: Yaw rate or slip residual exceeds threshold
  STABILITY_INTERVENTION --> NORMAL_BRAKE: Demand resolved and sensors plausible
  NORMAL_BRAKE --> BBW_BACKUP_ACTIVE: Primary actuator supply or E2E fault
  REGEN_BLEND --> BBW_BACKUP_ACTIVE: Primary brake deviation
  BBW_BACKUP_ACTIVE --> LOW_ENERGY_EMERGENCY: Reserve below EMS red threshold
  BBW_BACKUP_ACTIVE --> EPB_HOLD_AT_STANDSTILL: Standstill reached
  LOW_ENERGY_EMERGENCY --> EPB_HOLD_AT_STANDSTILL: Speed at or below 20 km/h and stopped
  NORMAL_BRAKE --> ASSIST_FADE_OUT: EPS dual torque sensor divergence
  ASSIST_FADE_OUT --> SAFE_STOP_LOCKOUT: Driver control lost or ADS MRM cancelled
  EPB_HOLD_AT_STANDSTILL --> NORMAL_BRAKE: Driver release and self test pass
  EPB_HOLD_AT_STANDSTILL --> SAFE_STOP_LOCKOUT: Backup channel fault and no driver brake
```

## 9. Restraint firing and TPMS reporting flow

```mermaid
flowchart TD
  subgraph SENSE["Crash and tire sensing"]
    SAT["PSI5 satellite accelerometers 125 kbps"]
    INT["ACU internal accelerometers and safing sensor"]
    WSS["Wheel speed and TPMS RF sensors"]
  end
  subgraph DECIDE["ASIL-D decision logic"]
    MAIN["Main microcontroller crash discrimination"]
    SAFE["Safety microcontroller safing gate"]
    AND["Dual microcontroller AND firing decision"]
    CAP["Energy reserve capacitor 100 to 200 ms"]
    TPMSD["TPMS threshold and debounce logic"]
  end
  subgraph ACTUATE["Irreversible outputs and warnings"]
    FET["Safing FET and squib driver nominal 18 V"]
    PYRO["Airbag belt tensioner and active hood pyro"]
    LAMP["TPMS low pressure and malfunction telltale"]
    EDR["EDR deployment time 0 to 250 ms"]
  end
  SAT --> MAIN
  SAT --> SAFE
  INT --> MAIN
  INT --> SAFE
  MAIN --> AND
  SAFE --> AND
  CAP --> FET
  AND -- "Timely event correlated firing" --> FET
  FET --> PYRO
  PYRO --> EDR
  WSS --> TPMSD
  TPMSD -- "20 min or 25 percent FMVSS 138" --> LAMP
  TPMSD -- "10 min or 20 percent UN R64" --> LAMP
```

---

## Reality Cross-Check

- The 22 `ECU-CH-*` IDs are a **functional superset**, not a production ECU bill of materials. Production collapses ABS/TCS/ESC/HSA into `EBCM`, integrates EPB into brake controllers in some BBW designs, and coordinates `ARS`/`ASUS`/`CDC`/`CAMB` through a central chassis platform with axle-local 48 V controllers (`[R16]`, `[R17]`, `[R19]`, `[R25]`). Keeping 22 virtual IDs is valid for V-Model traceability only if packaging variants are explicit.
- **BBW redundancy in 01c is under-specified relative to UN R13-H 02 ETBS.** A second ASIL-D ECU with an independent battery feed is not sufficient without monitored electrical energy reserves, 8+1 brake applications, red/acoustic warning ladder, a 60 s low-energy emergency function to ≤ 20 km/h and Annex 8 safety-concept documentation (`[R7]`). Production also still uses hydraulic fallback on first-generation BBW, so `BBW-RED` should not be assumed to be a dry caliper path in all variants (`[R19]`).
- **Zonal hosting of ASIL-D chassis functions is the highest architectural risk.** `EPB` on `ZCU-RL` and `PED-PROT` on `ZCU-FL` depend on coexistence evidence under ISO 26262-9 Clause 6 and MPU-backed partitioning under ISO 26262-6 7.4.9 (`[R1]`, `[R4]`); production ACU pyrotechnic firing is confined to a dual-µC safety island with PSI5 satellites and a hardware safing gate (`[R26]`). Reparenting pyro channels is safer than claiming a ZCU software partition.
- **ASIL-B on active roll stabilisation and QM-like TPMS need HARA re-derivation.** A 48 V ARS actuator producing up to 1,400 Nm is tested under UN R79 Annex 4 ASE failure conditions at 100 m radius / 80 km/h (`[R14]`, `[R25]`); TPMS is driven primarily by warning-time performance standards (`[R12]`, `[R13]`).
- **Quantitative 10–20 ms blanket FTTI is not defensible across functions.** EPS unwanted steering is "in the order of milliseconds" (`[R22]`) while a published RWS ASIL D angle-limit method computes 113 ms for a 20°/s actuator plus a 100 ms ESP budget (`[R24]`), and ISO 26262-4 6.4.2 explicitly allows an emergency operation tolerance interval for supply-dependent brake-by-wire (`[R2]`).
- All 01c ASIL assignments, DTC hex families, 2–20 ms bus cycles, 433 MHz RF band, EPB apply times, power/thermal budgets and supply margins not sourced above remain *(illustrative)* or *(assumption)* pending OEM HARA, HIL timing measurement, caliper/actuator dyno data and regional type approval.

## References

1. `[R1]` ISO 26262-9:2018, Road vehicles — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses (Table 1, Clauses 5–7) — `https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-9-2018.pdf` · `https://standards.iteh.ai/catalog/standards/iso/2ac3ad99-7439-4817-a402-74543eb2965b/iso-26262-9-2018` — accessed 2026-12-26.
2. `[R2]` ISO 26262-4:2018, Product development at the system level (6.4.2, FTTI and BbW power-supply emergency operation example) — `https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-4-2018.pdf` — accessed 2026-12-26.
3. `[R3]` TI, Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables) — `https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf` · Infineon FMEDA knowledge base — `https://community.infineon.com/t5/Knowledge-Base-Articles/Failure-Modes-Effects-and-Diagnostic-Analysis-FMEDA-AURIX-MCU/ta-p/372906` — accessed 2026-12-26.
4. `[R4]` ISO 26262-6:2018, Product development at the software level (7.4.8–7.4.9, Annex D freedom from interference) — `https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf` — accessed 2026-12-26.
5. `[R5]` ISO 21448:2022, Road vehicles — Safety of the intended functionality (SOTIF) — `https://www.iso.org/standard/77490.html` — accessed 2026-12-26.
6. `[R6]` UNECE WP.29 GRVA-16-07e, UN Regulations Nos. 13 & 13-H Electrical Brake System (two-circuit and energy-reserve principles) — `https://unece.org/sites/default/files/2023-05/GRVA-16-07e.pdf` · GRVA-19-25e (EBSIG drafting principles) — `https://unece.org/sites/default/files/2024-05/GRVA-19-25e.pdf` · UN R13 Rev.9 — `https://unece.org/sites/default/files/2024-03/R013r9e.pdf` — accessed 2026-12-26.
7. `[R7]` UN Regulation No. 13-H, 02 series of amendments (EU 2026/502, ETBS Annex 4 Part B and Annex 8) — `https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ:L_202600502` · earlier consolidated text — `https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:42023X0401` — accessed 2026-12-26.
8. `[R8]` UNECE Regulation No. 13-H Rev.3 (ABS and ESC provisions) — `https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2015/R13hr3e_.pdf` — accessed 2026-12-26.
9. `[R9]` UNECE Regulation No. 140 (ESC systems for passenger cars) — `https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2017/R140e.pdf` — accessed 2026-12-26.
10. `[R10]` UN Regulation No. 100 Rev.3 (electric powertrain safety) — `https://unece.org/sites/default/files/2024-01/R0100r3e.pdf` · 2025 amendment — `https://unece.org/sites/default/files/2025-05/R100r2am5e.pdf` · UNECE landing page — `https://unece.org/transport/documents/2022/03/standards/regulation-no-100-rev3` — accessed 2026-12-26.
11. `[R11]` US eCFR 49 CFR 571.126, Standard No. 126; Electronic stability control systems for light vehicles — `https://www.ecfr.gov/current/title-49/section-571.126` — accessed 2026-12-26.
12. `[R12]` US eCFR 49 CFR 571.138, Standard No. 138; Tire pressure monitoring systems — `https://www.ecfr.gov/current/title-49/section-571.138` — accessed 2026-12-26.
13. `[R13]` UN Regulation No. 64 (02 series, TPMS) — `https://eur-lex.europa.eu/eli/reg/2010/64(2)/oj/eng` · UN Regulation No. 141 (TPMS 2021/1463) — `https://eur-lex.europa.eu/eli/reg/2021/1463/oj/eng` — accessed 2026-12-26.
14. `[R14]` UN Regulation No. 79, Steering equipment (2025/3, incl. Annex 4 Auxiliary Steering Equipment) — `https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng` · UNECE PDF — `https://unece.org/sites/default/files/2024-04/R079r5e.pdf` — accessed 2026-12-26.
15. `[R15]` AUTOSAR FO R24-11 / R22-11, E2E Protocol Specification; AUTOSAR RS E2E — `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf` · `https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf` · `https://autosar.org/fileadmin/standards/R21-11/FO/AUTOSAR_RS_E2E.pdf` — accessed 2026-12-26.
16. `[R16]` Bosch iBooster product page — `https://bosch-mobility.com/en/solutions/braking-systems/ibooster` · iBooster technical characteristics PDF — `https://bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driving-safety-systems/brake-booster/ibooster/summary-ibooster.pdf` · iBooster press kit (120 ms pressure build) — `https://www.bosch-presse.de/pressportal/de/media/pressemappen/press_kit_180288_en.pdf` — accessed 2026-12-26.
17. `[R17]` Bosch ESP hev module — `https://bosch-mobility.com/en/solutions/braking-systems/esp-hev-module` · Integrated power brake — `https://bosch-mobility.com/en/solutions/braking-systems/integrated-power-brake` · ATZ Electromechanical Brake Booster — `https://doi.org/10.1007/s38311-018-0009-8` — accessed 2026-12-26.
18. `[R18]` Chinese Journal of Mechanical Engineering, Adaptative Pressure Estimation and Control Architecture for Integrated Electro-Hydraulic Brake System — `https://link.springer.com/article/10.1186/s10033-024-01175-6` — accessed 2026-12-26.
19. `[R19]` Continental, The Future of Brakes — Brake Systems of the Future — `https://continental.com/en/press/studies-publications/technology-dossiers/brake-systems-of-the-future` · MK C1 HAD redundant fall-back level — `https://continental.com/en/press/press-releases/cutting-edge-brake-technology-mk-c1` — accessed 2026-12-26.
20. `[R20]` SAE 2026-01-0801, A Study on TSC Design and Verification in EMB Systems — `https://saemobilus.sae.org/papers/a-study-tsc-technical-safety-concept-design-verification-emb-brake-wire-systems-2026-01-0801` · SAE 2025-01-8804 — `https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF` · SAE brake-by-wire topic — `https://saemobilus.sae.org/topics/chassis/braking-systems/electronic-braking-systems/brake-by-wire` — accessed 2026-12-26.
21. `[R21]` ZF Electric Park Brake — `https://www.zf.com/products/en/cars/products_64237.html` · Design and Control of an Electric Park Brake (17 ± 2 kN, 0.15 g) — `https://www.researchgate.net/publication/296664252_Design_and_Control_of_an_Electric_Park_Brake` · EPB clamp force from motor current at low temperature — `https://iso26262.academy/blog/electric-parking-brake-safety-clamp-force-estimate` — accessed 2026-12-26.
22. `[R22]` NHTSA, Functional Safety Assessment of a Generic Electric Power Steering System — `https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13501_812575_electricpowersteeringreport.pdf` · Infineon AN1100 FuSa in a Nutshell EPS — `https://documentation.infineon.com/aurixtc3xx/docs/iat1745576007982` · ESREL 2020 fail-operational EPS power supply — `https://rpsonline.com.sg/proceedings/esrel2020/pdf/5731.pdf` — accessed 2026-12-26.
23. `[R23]` Nexteer high-output column-assist EPS (40–95 Nm and 110 Nm) — `https://www.nexteer.com/release/nexteer-expands-portfolio-with-high-output-column-assist-electric-power-steering` · thyssenkrupp Column-EPS (12 kN rack, 80–100 Nm) — `http://www.thyssenkrupp-automotive-technology.com/en/products-and-services/steering/column-eps` — accessed 2026-12-26.
24. `[R24]` EP2999614A1 Rear wheel steering control (FTTI and yaw-rate limits) — `https://patents.google.com/patent/EP2999614A1/en` · MDPI Vehicles 2021 4WS/ESC/TVD — `https://www.mdpi.com/1996-1073/14/19/6306` · Mechatronics 2019 Energy efficient cornering using over-actuation — `https://doi.org/10.1016/j.mechatronics.2019.02.006` — accessed 2026-12-26.
25. `[R25]` Audi Technology Portal, 48 V electromechanical active roll stabilisation — `https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r` · ZF Electromechanical Roll Control — `https://www.zf.com/products/en/cars/products_64236.html` · Schaeffler ATZ Mechatronic Roll Control — `https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf` · NHTSA 48 V active suspension technical bulletin — `https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf` — accessed 2026-12-26.
26. `[R26]` Airbag Control Unit dual-microcontroller and capacitor reserve — `https://cuvillier.de/uploads/preview/public_file/1680/9783869553481.pdf` · Development of the electronic safing system for airbag ECUs — `https://www.denso-ten.com/business/technicaljournal/pdf/24-3.pdf` · ST L9690 ASIL-D airbag IC — `https://www.st.com/en/automotive-analog-and-power/l9690.html` · Probabilistic FMEA of an airbag system — `https://www.uni-konstanz.de/soft/research/publications/pdf/soft-09-01.pdf` — accessed 2026-12-26.
27. `[R27]` PSI5 overview and data link layer — `https://www.psi5.org/overview` · Bosch SMA886 satellite accelerometer — `https://www.bosch-semiconductors.com/products/mems-sensors/safety-systems/sma886` · NXP NXLS96 PSI5 inertial sensor — `https://www.nxp.com/assets/block-diagram/en/NXLS96.pdf` · Infineon AURIX TC4x PSI5 training — `https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc4x-peripheral-sensor-interface-v1.0.pdf-training-en.pdf` — accessed 2026-12-26.
28. `[R28]` US eCFR 49 CFR 563.5 EDR definitions — `https://www.ecfr.gov/current/title-49/section-563.5` · UNECE GRSG EDR performance elements — `https://unece.org/fileadmin/DAM/trans/doc/2020/wp29grsg/GRSG-118-13e.pdf` · NASA Advanced Air Bag Technology Assessment — `https://ntrs.nasa.gov/api/citations/19990018952/downloads/19990018952.pdf` · PMC Evaluation of Advanced Air Bag Deployment Algorithm Performance using EDRs — `https://pmc.ncbi.nlm.nih.gov/articles/PMC3256779` — accessed 2026-12-26.
29. `[R29]` UN Regulation No. 156 (SUMS) — `https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf` · UNECE Vehicle Regulations portal (UN R10, R13, R13-H, R155, R156 family) — `https://unece.org/transport/vehicle-regulations` · AUTOSAR standards portal — `https://www.autosar.org/standards/` — accessed 2026-12-26.
30. `[R30]` GM engineers develop analysis tool for brake-by-wire systems (ASIL D 10 FIT braking-loss target) — `https://thebrakereport.com/gm-engineers-develop-analysis-tool-for-brake-by-wire-systems` — accessed 2026-12-26.
