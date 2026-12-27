# SWC-CH-CDC-DIAG

**Parent ECU:** `ECU-CH-CDC`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-cdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-cdc.md).

### 5.4 `SWC-CH-CDC-DIAG` — E2E, SecOC and Diagnostics

Implements E2E Profile 5 check/protect (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for `CH_CDC_CurrentLim`, `CH_CDC_Mode` and status PDUs [R6], plus SecOC MAC and freshness verification over big-endian `DataToAuthenticator` [R7]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP; UDS `0x31` valve characterisation is interlocked to standstill, passive current and `0x29` Authentication per ISO 14229-1:2026, with `0x27` SecurityAccess kept distinct [R11].

Failure modes: E2E CRC/counter timeout → drop PDU, `U0121`, passive current; SecOC MAC/freshness failure → drop PDU, security event `0x19 0x30` *(illustrative)* without blocking passive damping or brake/steer functions.

---

## 6. Timing View (End-to-End Damping Command)

| Stage | Budget *(illustrative unless sourced)* | Owner | Watchdog / guard |
|---|---|---|---|
| CAN FD reception + E2E P05/SecOC verdict | 1 ms | `DIAG` | `E2E_P05Check` + freshness value |
| Body estimation + skyhook/groundhook law | 1 ms | `SKY` | Sensor plausibility + current envelope |
| FFI and passive-hold decision | 1 ms | `FFI` | MPU trap, `WdgM` alive |
| Current PI loop + PWM update | 2 ms | `VALVE` | Open/short detect, thermal derate |
| Valve hydraulic response to passive current | `<= 20 ms` *(illustrative FTTI)* | Valve / damper hardware | Current feedback, `C1C00` |

Chassis command cadence is 5 ms, matching public 48 V active chassis control documentation [R10]; final yaw/roll authority remains with `ECU-CH-VDC` and ESC/EBCM.

---

## Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

1. **Function superset, not a standalone box (G1).** `ECU-CH-CDC` is commonly integrated into a central Electronic Chassis Platform with axle-local 48 V actuator controllers rather than a discrete `ZCU-RL` ECU [R3][R10]. The canonical ID is retained for V-Model traceability under explicit packaging variants.
2. **ASIL B requires HARA re-derivation (G6).** Active chassis actuators on 48 V nets can create significant yaw/roll disturbances; UN R79 Annex 4 ASE failure envelopes apply [R2][R3]. ASIL B here is *(illustrative)*, not a settled OEM classification.
3. **Zonal FFI requires evidence (G4).** ISO 26262-9:2018 Clause 6 and ISO 26262-6:2018 7.4.9 require MPU-equivalent partitioning plus integration verification [R4][R5]; `SWC-CH-CDC-FFI` and `REQ-CDC-SAF-002` gate that evidence rather than assume it.
4. **Supply common cause (G13).** 12 V Terminal 30 logic and 48 V Terminal 40 power paths share vehicle energy sources [R10]; a single eFuse trip must not remove both active damping and its passive fallback supervision, so `REQ-CDC-ENV-002` requires explicit supply FMEA and hardware passive-current default.
5. **SOTIF boundary.** Damper-characteristic drift or split-mu body-acceleration bias without E/E fault is an ISO 21448:2022 functional-insufficiency case [R8]; envelope limiting and triggering-condition logging require scenario validation.
6. **Open calibration and evidence ledger.** Skyhook/groundhook gains and mode blend, valve current characteristic and open/short thresholds, passive fallback current, coil thermal model, 12 V/48 V rail sizing, E2E Data IDs and `MaxDeltaCounter`, SecOC freshness sync, UDS DID/routine map, MPU/WCET/DMA FFI evidence, and UN R79 ASE transient test profile.

---

## References

- [R1] [ISO 26262-2/3/4:2018 — Functional safety lifecycle, HARA and system development](https://www.iso.org/standard/68383.html), accessed 2026-12-26; [ISO 26262-9:2018 preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26.
- [R2] [EUR-Lex — UN Regulation No. 79, Steering equipment (consolidated 2025/3, incl. Annex 4 Auxiliary Steering Equipment)](https://eur-lex.europa.eu/eli/reg/2025/3/oj/eng), accessed 2026-12-26.
- [R3] [D2 Web-Evidence Reality Cross-Check](../web-evidence/02-chassis-braking-dynamics.md) §1.4, §4 (G1, G4, G6, G13) and §5 (items 8, 10), accessed 2026-12-26; primary sources: [Audi Technology Portal 48 V active chassis](https://www.audi-technology-portal.de/en/chassis/suspension-control-systems/audi-sq7-tdi-48-volt-electrical-sub-system-with-electro-mechanical-active-r), [NHTSA 48 V active suspension technical bulletin](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26.
- [R4] [ISO 26262-9:2018 (Clause 6 coexistence, Clause 7 dependent failure)](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+26262-9-2018.pdf) and [ISO 26262-6:2018 7.4.8–7.4.9](https://www.kekaoxing.com/wp-content/uploads/standard/ISO26262-2018/ISO-26262-6-2018.pdf), accessed 2026-12-26.
- [R5] [TI — Understanding Functional Safety FIT Base Failure Rate Estimates (ISO 26262-5:2018 SPFM/LFM/PMHF tables)](https://www.ti.com/lit/wp/sloa294a/sloa294a.pdf), accessed 2026-12-26.
- [R6] [AUTOSAR FO R24-11 — E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26. Profile 5 CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, detection-only semantics.
- [R7] [AUTOSAR FO R24-11 — Secure Onboard Communication Protocol](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf), accessed 2026-12-26.
- [R8] [ISO 21448:2022 (SOTIF)](https://www.iso.org/standard/77490.html), accessed 2026-12-26.
- [R9] [UNECE — UN R10 EMC and vehicle regulations portal](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26.
- [R10] [NHTSA Technical Service Bulletin MC-10172997-0001 — 48 V active suspension control architecture (5 ms command cycle, 12 V Terminal 30 / 48 V Terminal 40)](https://static.nhtsa.gov/odi/tsbs/2020/MC-10172997-0001.pdf), accessed 2026-12-26.
- [R11] [UNECE — UN R156 (SUMS)](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf) and [ISO 14229-1:2026 UDS service overview](https://www.iso.org/standard/86243.html), accessed 2026-12-26. `0x27` SecurityAccess vs `0x29` Authentication.

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*
