# SWC-CH-CAMB-DIA

**Parent ECU:** `ECU-CH-CAMB`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-camb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-camb.md).

### 5.4 `SWC-CH-CAMB-DIA` — E2E, SecOC and Diagnostics

Implements E2E Profile 5 check/protect (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for `CH_CAMB_TargetDeg`, `CH_VDC_CAMB_Limit` and status PDUs [R6]; SecOC MAC and freshness verification uses `16-bit SecOCDataId` and big-endian `DataToAuthenticator` [R7]. Diagnostics provides `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP; UDS `0x31` neutral-angle learn is interlocked to vehicle standstill, neutral position and `0x29` Authentication per ISO 14229-1:2026. `0x27` SecurityAccess remains a separate legacy service and is not treated as equivalent to `0x29` [R11].

Failure modes: E2E CRC/counter timeout → drop PDU, `U0121`, neutral return; SecOC freshness rollback → drop PDU, security event log `0x19 0x30` *(illustrative)* without blocking `ECU-CH-VDC` braking/steering paths.

---

## 6. Timing View (End-to-End Camber Command)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| CAN FD reception + E2E P05/SecOC verdict | 1 ms | `DIA` | `E2E_P05Check` + freshness value |
| Kinematic conversion + speed envelope saturation | 1 ms | `KIN` | Rate and angle envelope |
| Dual-angle plausibility + FFI check | 1 ms | `GUARD` | Divergence debounce, MPU trap |
| Bounded PI + current limiting + PWM update | 2 ms | `CTRL` | End-stop/thermal derate |
| Actuator mechanical response to neutral | `<= 50 ms` *(illustrative FTTI)* | Actuator hardware | Achieved-angle feedback, `C1B00` |

Chassis command cycle is 5 ms, matching the 48 V active chassis command cadence reported in public service documentation [R10]; final yaw stability remains with `ECU-CH-VDC` and ESC/EBCM.

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **Function superset, not a 22-box BOM (G1).** Active camber/toe is supplier-specific and commonly integrated into a central Electronic Chassis Platform coordinator with axle-local 48 V actuator controllers rather than a dedicated `ZCU-RR` ECU [R3][R10]. The `ECU-CH-CAMB` ID is retained as a functional allocation for V-Model traceability, with packaging variants explicit.
2. **ASIL B is not a settled classification (G6).** Public 48 V active roll actuators deliver up to 1,400 Nm and are subject to UN R79 Annex 4 ASE failure tests at 100 m radius / 80 km/h [R2][R3]. Although camber/toe authority is lower, OEM HARA must re-derive the ASIL rather than carry ASIL B as an assumption; this dossier marks ASIL B *(illustrative)* throughout.
3. **ZCU partition requires evidence, not assertion (G4).** ISO 26262-9:2018 Clause 6 defaults to inheriting the highest ASIL without freedom-from-interference evidence, and ISO 26262-6:2018 7.4.9 requires MPU-equivalent hardware plus integration evidence [R4][R5]. `SWC-CH-CAMB-GUARD` and `REQ-CAMB-SAF-002` make FFI a gated artefact rather than a claim.
4. **Supply common cause (G13).** 48 V active chassis controllers use 12 V Terminal 30 for logic and 48 V Terminal 40 for power, with high peak axle power [R10]. A shared 12 V eFuse trip can remove logic and backup simultaneously; `REQ-CAMB-ENV-002` requires explicit supply FMEA across `PWR-LV-CRITICAL`, ZCU rails and the 48 V DC/DC.
5. **SOTIF boundary.** Unintended camber change without E/E malfunction (kinematic model bias, split-mu misestimate) is an ISO 21448:2022 functional-insufficiency concern [R8]; envelope limiting and triggering-condition logging are design derivations requiring scenario validation.
6. **Open calibration and evidence ledger.** Angle/rate envelope per variant, dual-sensor divergence threshold and debounce, end-stop current/position signature, thermal derate curve, 12 V/48 V rail sizing, E2E Data IDs and `MaxDeltaCounter`, SecOC freshness sync, UDS DID map, MPU/WCET/DMA FFI evidence, and UN R79 ASE transient test profile.

---

## References

- [R1] [ISO 26262-2/3/4:2018 — Functional safety lifecycle, HARA and system development](https://www.iso.org/standard/68383.html), accessed 2026-12-26; [ISO 26262-9:2018 preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26.
- [R2] [EUR-Lex — UN Regulation No. 79, Steering equipment (consolidated 2025/3, incl. Annex 4 Auxiliary Steering Equipment)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26. ASE 100 m radius circular test at 80 km/h, no sudden significant behaviour change on failure, control-cut-off and wiring-break warnings.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.4, §4 (G4, G6, G13) and §5 (items 8, 10), accessed 2026-12-26; primary sources: [Audi Technology Portal 48 V active chassis](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r), [ZF Electromechanical Roll Control](https://www.zf.com/products/en/cars/products_64236.html), [Schaeffler ATZ Mechatronic Roll Control](https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/technicalpaper_1/download_1/ATZ_Mechatronic-Roll-Controll.pdf), accessed 2026-12-26.
- [R4] [ISO 26262-9:2018 (Clause 6 coexistence, Clause 7 dependent failure)](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R5] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26.
- [R6] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26. Profile 5 CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, detection-only semantics.
- [R7] [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R8] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R9] [EP2999614A1 — Rear wheel steering control (speed-dependent angle and yaw-rate limits)](https://patents.google.com/patent/EP2999614A1/en) and [MDPI Vehicles 2021 — 4WS/ESC/TVD angle bounds](https://www.mdpi.com/1996-1073/14/19/6306), accessed 2026-12-26. Source of *(assumption)* angle/rate envelope adapted for camber/toe.
- [R10] [NHTSA Technical Service Bulletin MC-10172997-0001 — 48 V active suspension control architecture (5 ms control, 12 V Terminal 30 / 48 V Terminal 40)](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
