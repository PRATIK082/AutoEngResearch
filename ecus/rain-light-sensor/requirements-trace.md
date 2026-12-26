# ECU-BODY-RLS: Requirements Traceability Matrix

**ECU ID:** ECU-BODY-RLS  
**Parent:** [README.md](README.md)  
**Status:** Draft (working baseline for review, 2026-12-26)  
**Sources accessed:** 2026-12-25/26

## 1. Purpose and Reading Guide

This matrix provides bidirectional traceability from upstream body-domain and spec 002 requirements through ECU-BODY-RLS software requirements (`REQ-RLS-SENSE-*`, `REQ-RLS-DIAG-*`) to scenarios, use cases and verification tests. Canonical upstream anchors are [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md) (`REQ-BODY-EXT-011`, `REQ-BODY-EXT-036`, `REQ-BODY-EXT-037`, `REQ-BODY-EXT-038`), [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md) (`REQ-BODY-WIP-001..010`, in particular `REQ-BODY-WIP-002` and `REQ-BODY-WIP-006`), [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md) (`REQ-BODY-SYS-*`), and [spec 002 auto-light-control](../../specs/002-auto-light-control/spec.md) plus [spec 002 V-Model requirements](../../specs/002-auto-light-control/v-model/requirements.md). SWC designs are [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md) and [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md); the domain-to-code chain is [level-chain.md](level-chain.md).

**Documented open calibration item (not resolved):** the upstream timing baselines disagree on the RLS sensor cycle and diagnosis timers. The BCM baseline (`SWC-BCM-LIGHT`, `IF-BCM-LIGHT-003`, `REQ-BODY-EXT-037`, `REQ-BODY-WIP-006`, `SCN-BODY-EXT-012`) uses 100 ms cycle, 1 s frame-age timeout, 300 ms / 3-sample darkness qualification or 1 s debounce, 1 s invalid time and 3 s resume; spec 002 (`REQ-IF-002`, `FR-003`, `FR-004`, `FR-005`, `FR-007`) uses 20 ms cycle, 60 ms RLS LIN timeout, 100 ms ON debounce, 500 ms sensor-fault fallback and 5 s heal. All are illustrative; [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md) records them as competing alternatives pending an OEM functional timing specification. `REQ-RLS-SENSE-010` and `REQ-RLS-DIAG-009` preserve both profiles as calibration options; no row below declares either profile regulatory.

## 2. Coverage Summary

| Upstream source | Upstream IDs traced | RLS SWC requirements | Verification IDs |
|---|---|---|---|
| exterior lighting function page | REQ-BODY-EXT-011, REQ-BODY-EXT-036, REQ-BODY-EXT-037, REQ-BODY-EXT-038 | REQ-RLS-SENSE-001, -003, -004, -007, -010; REQ-RLS-DIAG-002, -004, -009 | UT-RLS-SENSE-001..004, UT-RLS-DIAG-001, BENCH-RLS-SENSE-001, BENCH-RLS-DIAG-001, HIL-RLS-SENSE-002, HIL-RLS-DIAG-001 |
| wiper and washer function page | REQ-BODY-WIP-001, REQ-BODY-WIP-002, REQ-BODY-WIP-006, REQ-BODY-WIP-009 | REQ-RLS-SENSE-002, -005, -006, -007; REQ-RLS-DIAG-002, -004, -006, -009 | BENCH-RLS-SENSE-002, HIL-RLS-SENSE-001, HIL-RLS-DIAG-001, HIL-RLS-DIAG-002 |
| body cross-cutting catalogue | REQ-BODY-SYS-002, -003, -005, -006..-009, -012, -013, -014, -016..-021, -023, -026, -029 | REQ-RLS-SENSE-006, -008, -009; REQ-RLS-DIAG-003, -005, -006, -007, -008 | IT-RLS-SENSE-001, IT-RLS-DIAG-001, HIL-RLS-SENSE-003, HIL-RLS-DIAG-002..004 |
| spec 002 auto-light-control | FR-001, FR-003, FR-004, FR-005, FR-007, FR-008, FR-009, FR-011, FR-012, NFR-001, NFR-004, IF-002, CN-001, CN-003, CN-004; V-Model `REQ-IF-002`, `REQ-005`, `REQ-006`, `REQ-008`, `REQ-012` | REQ-RLS-SENSE-001, -004, -006, -007, -008, -010; REQ-RLS-DIAG-004, -005, -006, -007, -008, -009 | UT-RLS-SENSE-001..004, HIL-RLS-SENSE-001..003, HIL-RLS-DIAG-001..004 |

## 3. Verification Test IDs

| Test ID | Level | Method | Subject | Linked Scenarios |
|---|---|---|---|---|
| UT-RLS-SENSE-001 | Unit / SIL | Lux linearisation, filtering and calibration CRC fallback | REQ-RLS-SENSE-001, -008 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-002 |
| UT-RLS-SENSE-002 | Unit / SIL | Plausibility gates, stuck/step/range debounce | REQ-RLS-SENSE-004 | SCN-RLS-SENSE-002, SCN-RLS-SENSE-004 |
| UT-RLS-SENSE-003 | Unit / SIL | Invalid sentinel and rain invalid status | REQ-RLS-SENSE-005, -007 | SCN-RLS-SENSE-004 |
| UT-RLS-SENSE-004 | Unit / SIL | Counter wrap, checksum/CRC, profile selection | REQ-RLS-SENSE-006, -010 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-005 |
| UT-RLS-DIAG-001 | Unit / SIL | Fault debounce, contamination counter, heal state machine | REQ-RLS-DIAG-001, -002, -004 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002 |
| UT-RLS-DIAG-002 | Unit / SIL | Supply classification, calibration CRC, security rejection | REQ-RLS-DIAG-003, -007, -008 | SCN-RLS-DIAG-003, SCN-RLS-DIAG-004 |
| BENCH-RLS-SENSE-001 | Bench | Illuminance sweep, sunlight/glare, wide/narrow agreement | REQ-RLS-SENSE-001, -003, -004 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-002 |
| BENCH-RLS-SENSE-002 | Bench | Artificial wetting, rain intensity and wiper-pass blanking | REQ-RLS-SENSE-002, -005 | SCN-RLS-SENSE-003 |
| BENCH-RLS-DIAG-001 | Bench | Emitter/open/short, ADC saturation, contamination rig, supply/temperature corners | REQ-RLS-DIAG-001, -002, -003, -007 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002, SCN-RLS-DIAG-004 |
| HIL-RLS-SENSE-001 | HIL | Restbus with BCM `SWC-BCM-LIGHT` and `SWC-BCM-WIPER`, both timing profiles | REQ-RLS-SENSE-001..003, -006, -010 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-003; SCN-BODY-EXT-011, SCN-BODY-WIP-002 |
| HIL-RLS-SENSE-002 | HIL | Sensor invalid injection and BCM manual/fixed-interval fallback | REQ-RLS-SENSE-004, -006, -007 | SCN-RLS-SENSE-004; SCN-BODY-EXT-012, SCN-BODY-WIP-003 |
| HIL-RLS-SENSE-003 | HIL | Sleep/wake, quiescent current and no false activation | REQ-RLS-SENSE-009, -010 | SCN-RLS-SENSE-005; SCN-BODY-EXT-020, SCN-BODY-WIP-001 |
| HIL-RLS-DIAG-001 | HIL | Limp-home sentinel with BCM lighting/wiping fallback | REQ-RLS-DIAG-001, -002, -004, -009 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002; SCN-BODY-EXT-012, SCN-BODY-EXT-022 |
| HIL-RLS-DIAG-002 | HIL | LIN/CAN loss, CRC/counter error, supply sweep | REQ-RLS-DIAG-003, -006, -009 | SCN-RLS-DIAG-004; SCN-BODY-WIP-003 |
| HIL-RLS-DIAG-003 | HIL | UDS 0x19/0x22/0x14/0x2E/0x31 and 0x27/0x29 security | REQ-RLS-DIAG-005, -008 | SCN-RLS-DIAG-003 |
| HIL-RLS-DIAG-004 | HIL | Startup self-test, calibration CRC and production lock | REQ-RLS-DIAG-007, -008 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-003 |
| IT-RLS-SENSE-001 | Integration | LIN/CAN frame contract, E2E/counter and NAD addressing | REQ-RLS-SENSE-006, -008, -009 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-005 |
| IT-RLS-DIAG-001 | Integration | Dem/Dcm snapshot and healing with BCM host or local class III | REQ-RLS-DIAG-005 | SCN-RLS-DIAG-003 |

## 4. SWC Requirement Trace

### 4.1 SWC-RLS-SENSE

| This SWC requirement | Upstream requirement | Scenario | Verification |
|---|---|---|---|
| REQ-RLS-SENSE-001 | REQ-BODY-EXT-011, REQ-BODY-EXT-036; spec 002 FR-001, REQ-IF-002 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-002; SCN-BODY-EXT-011 | UT-RLS-SENSE-001, BENCH-RLS-SENSE-001, HIL-RLS-SENSE-001 |
| REQ-RLS-SENSE-002 | REQ-BODY-WIP-002, REQ-BODY-WIP-001 | SCN-RLS-SENSE-003; SCN-BODY-WIP-002 | BENCH-RLS-SENSE-002, HIL-RLS-SENSE-001 |
| REQ-RLS-SENSE-003 | REQ-BODY-EXT-038, REQ-BODY-WIP-002 | SCN-RLS-SENSE-002; SCN-BODY-EXT-021 | BENCH-RLS-SENSE-001, UT-RLS-SENSE-001 |
| REQ-RLS-SENSE-004 | REQ-BODY-EXT-037, REQ-BODY-EXT-038; spec 002 FR-004, REQ-IF-002 | SCN-RLS-SENSE-002, SCN-RLS-SENSE-004; SCN-BODY-EXT-012 | UT-RLS-SENSE-002, BENCH-RLS-SENSE-001, HIL-RLS-SENSE-002 |
| REQ-RLS-SENSE-005 | REQ-BODY-WIP-002, REQ-BODY-WIP-006 | SCN-RLS-SENSE-003, SCN-RLS-SENSE-004; SCN-BODY-WIP-003 | BENCH-RLS-SENSE-002, UT-RLS-SENSE-003 |
| REQ-RLS-SENSE-006 | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-WIP-006; spec 002 IF-002, REQ-IF-002 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-004 | UT-RLS-SENSE-004, HIL-RLS-SENSE-001, IT-RLS-SENSE-001 |
| REQ-RLS-SENSE-007 | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020; spec 002 FR-004, FR-005 | SCN-RLS-SENSE-004; SCN-BODY-EXT-012, SCN-BODY-WIP-003 | UT-RLS-SENSE-003, HIL-RLS-SENSE-002 |
| REQ-RLS-SENSE-008 | REQ-BODY-SYS-018, REQ-BODY-SYS-029; spec 002 FR-012 | SCN-RLS-SENSE-004 | UT-RLS-SENSE-001, IT-RLS-SENSE-001 |
| REQ-RLS-SENSE-009 | REQ-BODY-SYS-002, REQ-BODY-SYS-003, REQ-BODY-SYS-023, REQ-BODY-EXT-025 | SCN-RLS-SENSE-005; SCN-BODY-EXT-020, SCN-BODY-WIP-001 | HIL-RLS-SENSE-003, IT-RLS-SENSE-001 |
| REQ-RLS-SENSE-010 | REQ-BODY-EXT-011, REQ-BODY-EXT-037, REQ-BODY-WIP-006; spec 002 REQ-IF-002 | SCN-RLS-SENSE-001, SCN-RLS-SENSE-005 | UT-RLS-SENSE-004, HIL-RLS-SENSE-001 |

### 4.2 SWC-RLS-DIAG

| This SWC requirement | Upstream requirement | Scenario | Verification |
|---|---|---|---|
| REQ-RLS-DIAG-001 | REQ-BODY-EXT-037, REQ-BODY-SYS-020; spec 002 FR-004 | SCN-RLS-DIAG-001; SCN-BODY-EXT-022 | UT-RLS-DIAG-001, BENCH-RLS-DIAG-001, HIL-RLS-DIAG-001 |
| REQ-RLS-DIAG-002 | REQ-BODY-EXT-037, REQ-BODY-EXT-038, REQ-BODY-WIP-006; ISO 21448:2022 | SCN-RLS-DIAG-002; SCN-BODY-WIP-003 | UT-RLS-DIAG-001, BENCH-RLS-DIAG-001, HIL-RLS-DIAG-001 |
| REQ-RLS-DIAG-003 | REQ-BODY-SYS-006..-009, REQ-BODY-EXT-026 | SCN-RLS-DIAG-004 | UT-RLS-DIAG-002, BENCH-RLS-DIAG-001, HIL-RLS-DIAG-002 |
| REQ-RLS-DIAG-004 | REQ-BODY-EXT-037, REQ-BODY-WIP-006, REQ-BODY-SYS-020; spec 002 FR-004, FR-005 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-002; SCN-BODY-EXT-012, SCN-BODY-WIP-003 | UT-RLS-DIAG-001, HIL-RLS-DIAG-001 |
| REQ-RLS-DIAG-005 | REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-WIP-006; spec 002 FR-007, FR-011 | SCN-RLS-DIAG-003 | HIL-RLS-DIAG-003, IT-RLS-DIAG-001 |
| REQ-RLS-DIAG-006 | REQ-BODY-SYS-020, REQ-BODY-SYS-021, REQ-BODY-WIP-006; spec 002 FR-005, REQ-IF-002 | SCN-RLS-DIAG-004; SCN-BODY-WIP-003 | HIL-RLS-DIAG-002 |
| REQ-RLS-DIAG-007 | REQ-BODY-SYS-007, REQ-BODY-SYS-018, REQ-BODY-SYS-029; spec 002 FR-012 | SCN-RLS-DIAG-001, SCN-RLS-DIAG-004 | UT-RLS-DIAG-002, HIL-RLS-DIAG-004 |
| REQ-RLS-DIAG-008 | REQ-BODY-SYS-014, REQ-BODY-SYS-016..-019; spec 002 FR-012, NFR-004 | SCN-RLS-DIAG-003 | UT-RLS-DIAG-002, HIL-RLS-DIAG-003, HIL-RLS-DIAG-004 |
| REQ-RLS-DIAG-009 | Documented BCM baseline vs spec 002 timing discrepancy | SCN-RLS-DIAG-004 | HIL-RLS-DIAG-001, HIL-RLS-DIAG-002, configuration-matrix review |

## 5. Scenario Coverage Matrix

| Scenario | Normal / boundary / fault / recovery | Linked RLS requirements | Upstream scenarios |
|---|---|---|---|
| SCN-RLS-SENSE-001 | Normal, counter wrap | REQ-RLS-SENSE-001, -002, -006, -010 | SCN-BODY-EXT-011, SCN-BODY-WIP-002 |
| SCN-RLS-SENSE-002 | Boundary, tunnel/glare plausibility | REQ-RLS-SENSE-001, -003, -004 | SCN-BODY-EXT-011, SCN-BODY-EXT-021 |
| SCN-RLS-SENSE-003 | Normal/boundary rain sweep | REQ-RLS-SENSE-002, -005 | SCN-BODY-WIP-002 |
| SCN-RLS-SENSE-004 | Sensor invalid, fallback, recovery | REQ-RLS-SENSE-004, -005, -006, -007, -008 | SCN-BODY-EXT-012, SCN-BODY-WIP-003 |
| SCN-RLS-SENSE-005 | Sleep/wake, no false activation | REQ-RLS-SENSE-009, -010 | SCN-BODY-EXT-020, SCN-BODY-WIP-001 |
| SCN-RLS-DIAG-001 | Optical fault, limp-home, DTC, recovery | REQ-RLS-DIAG-001, -004, -005, -007, -009 | SCN-BODY-EXT-012, SCN-BODY-EXT-022, SCN-BODY-WIP-003 |
| SCN-RLS-DIAG-002 | Contamination/icing, degradation, healing | REQ-RLS-DIAG-002, -004, -005 | SCN-BODY-WIP-003 |
| SCN-RLS-DIAG-003 | Diagnostics, security, coding integrity | REQ-RLS-DIAG-005, -008 | REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014 |
| SCN-RLS-DIAG-004 | Supply, communication loss, sleep/wake | REQ-RLS-DIAG-003, -006, -007, -009 | SCN-BODY-WIP-003, SCN-BODY-WIP-001 |

## 6. Use Case Index

| Use case | SWC | Requirements | Scenario |
|---|---|---|---|
| UC-RLS-SENSE-001 | SWC-RLS-SENSE | REQ-RLS-SENSE-001, -002, -006 | SCN-RLS-SENSE-001 |
| UC-RLS-SENSE-002 | SWC-RLS-SENSE | REQ-RLS-SENSE-001, -003, -004 | SCN-RLS-SENSE-002 |
| UC-RLS-SENSE-003 | SWC-RLS-SENSE | REQ-RLS-SENSE-002, -005 | SCN-RLS-SENSE-003 |
| UC-RLS-SENSE-004 | SWC-RLS-SENSE | REQ-RLS-SENSE-004, -007 | SCN-RLS-SENSE-004 |
| UC-RLS-DIAG-001 | SWC-RLS-DIAG | REQ-RLS-DIAG-001, -004, -007 | SCN-RLS-DIAG-001 |
| UC-RLS-DIAG-002 | SWC-RLS-DIAG | REQ-RLS-DIAG-002, -004 | SCN-RLS-DIAG-002 |
| UC-RLS-DIAG-003 | SWC-RLS-DIAG | REQ-RLS-DIAG-005, -008 | SCN-RLS-DIAG-003 |

## 7. Interface Index

| Interface | Contents | Consumers / providers | Canonical anchors |
|---|---|---|---|
| `IF-RLS-SENSE-001` | Raw IR rain reflection, wide/narrow ambient ADC, IR reference, NTC, ADC validity | AFE -> SENSE, DIAG | REQ-RLS-SENSE-001, REQ-RLS-DIAG-001 |
| `IF-RLS-SENSE-002` | `RLS_LightRainSts`: lux, rain intensity, validity, status, contamination bit, counter, checksum/CRC | RLS -> BCM (`IF-BCM-LIGHT-003`, `IF-BCM-WIPER-003`; spec 002 `IF-002`) | REQ-RLS-SENSE-006; REQ-BODY-SYS-021; spec 002 REQ-IF-002 |
| `IF-RLS-SENSE-003` | NAD, LIN wake/go-to-sleep, diagnostic addressing | BCM master <-> RLS responder | REQ-RLS-SENSE-009; REQ-BODY-SYS-023 |
| `IF-RLS-DIAG-001` | Fault mask, contamination, supply class, limp-home request | DIAG -> SENSE | REQ-RLS-DIAG-004 |
| `IF-RLS-DIAG-002` | Dem event, status, freeze-frame snapshot, UDSonLIN response | DIAG -> BCM Dem / local Dem | REQ-RLS-DIAG-005 |
| `IF-RLS-DIAG-003` | NvM calibration, optical gain, thresholds, NAD, CRC, version | NvM -> SENSE, DIAG | REQ-RLS-SENSE-008; REQ-RLS-DIAG-007 |
| `IF-RLS-DIAG-004` | Power mode, supply class, wake cause, sleep acknowledge | Power manager -> SENSE, DIAG, LIN | REQ-RLS-SENSE-009; REQ-RLS-DIAG-003 |
| `IF-RLS-DIAG-005` | SecurityAccess/session result, protected diagnostic requests | BCM gateway / Dcm -> DIAG | REQ-RLS-DIAG-008 |

## 8. Upstream Body Requirement Coverage and Open Gaps

| Upstream ID | Coverage in RLS ECU | Gap / open item |
|---|---|---|
| REQ-BODY-EXT-011 | REQ-RLS-SENSE-001, -003, -010 | 300 ms auto-light latency target is BCM + driver budget; sensor cycle not frozen (open discrepancy) |
| REQ-BODY-EXT-036 | REQ-RLS-SENSE-001, -004 | 1000/7000 lux hysteresis and 5-300 s OFF delay are BCM calibration, not sensor-decided |
| REQ-BODY-EXT-037 | REQ-RLS-SENSE-004, -007; REQ-RLS-DIAG-002, -004, -009 | 1 s invalid / 3 s resume illustrative vs spec 002 500 ms / 5 s; open reconciliation |
| REQ-BODY-EXT-038 | REQ-RLS-SENSE-003, -004; REQ-RLS-DIAG-002 | Tunnel bridge and transient-light qualification performed in BCM; narrow-angle channel optional |
| REQ-BODY-WIP-001 | REQ-RLS-SENSE-002 | Manual wiper speeds and vision-area coverage are wiper ECU/BCM responsibilities; RLS supplies rain input only |
| REQ-BODY-WIP-002 | REQ-RLS-SENSE-002, -003, -005 | Dwell versus rain-intensity mapping is BCM calibration; sensor reports intensity and debounce |
| REQ-BODY-WIP-006 | REQ-RLS-SENSE-005, -006, -007; REQ-RLS-DIAG-002, -004, -006, -009 | 1 s LIN timeout illustrative vs spec 002 60 ms; open reconciliation (also `REQ-BODY-WIP-003` scenario `SCN-BODY-WIP-003`) |
| REQ-BODY-WIP-009 | None (interface boundary) | Washer fluid level switch is monitored by BCM, not by RLS; documented out-of-scope boundary |
| spec 002 FR-001, FR-003, FR-004, FR-005, FR-007, FR-008, FR-009, FR-011, FR-012; IF-002; CN-001, CN-003, CN-004 | REQ-RLS-SENSE-001, -004, -006, -007, -008, -010; REQ-RLS-DIAG-004..-009 | FR-002 (DRL to position), FR-006 (lighting-driver retries), FR-010 (lamp failure) and IF-001/003/004 are BCM/lighting-driver responsibilities; RLS contributes sensor validity and timing inputs |
| REQ-BODY-SYS-002, -003, -005, -006..-009, -012..-014, -016..-021, -023, -026, -029 | REQ-RLS-SENSE-006, -008, -009; REQ-RLS-DIAG-003, -005..-008 | REQ-BODY-SYS-026 FFI applies at BCM level where QM RLS input feeds higher-ASIL consumers; RLS supplies integrity/validity flags |

## Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| `REQ-BODY-EXT-011` and `REQ-BODY-WIP-002` / `REQ-BODY-WIP-006` are canonical upstream anchors for the shared LIN RLS sensor | [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), accessed 2026-12-26; [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md), accessed 2026-12-26; [body interfaces](../../book/02-domains/body/06-interfaces/README.md), accessed 2026-12-26 | Verified repository baseline |
| Spec 002 RLS contract uses 0..200000 lux, `0xFFFF` invalid sentinel, 20 ms period, 60 ms timeout, 100 ms debounce and 500 ms fault fallback | [spec 002 spec](../../specs/002-auto-light-control/spec.md), accessed 2026-12-26; [spec 002 requirements](../../specs/002-auto-light-control/v-model/requirements.md), accessed 2026-12-26 | (illustrative; spec 002 profile) |
| BCM baseline uses 100 ms period, 1 s timeout, 300 ms / 3-sample darkness qualification, 1 s invalid time and 3 s resume | [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), accessed 2026-12-26; [deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md), accessed 2026-12-26; [dtc-catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), accessed 2026-12-26 | (illustrative; baseline profile, open reconciliation) |
| `U1C01-87` service analogue uses a 1 s LIN error detection window | [dtc-catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), accessed 2026-12-26; [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md), accessed 2026-12-26 | (illustrative; service-data analogue) |
| UN R48 Annex 13 defines legal automatic dipped-beam limits but does not prescribe RLS LIN cycle or fault timers | [EUR-Lex 2026/2595](https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng), accessed 2026-12-25 | Standard / Verified |

## References

All external URLs accessed 2026-12-25 unless noted as 2026-12-26 below.

| Ref | Source | URL | Accessed |
|---|---|---|---|
| 1 | EUR-Lex 2026/2595, UN R48 consolidated text | <https://eur-lex.europa.eu/eli/reg/2026/2595/oj/eng> | 2026-12-25 |
| 2 | ISO 17987-1:2025, LIN protocol | <https://www.iso.org/standard/85125.html> | 2026-12-25 |
| 3 | ISO 14229-1:2026, UDS | <https://www.iso.org/standard/87962.html> | 2026-12-25 |
| 4 | ISO 21448:2022, SOTIF | <https://www.iso.org/standard/77490.html> | 2026-12-25 |
| 5 | Repository: [README](README.md), [architecture](architecture.md), [working-concept](working-concept.md), [level-chain](level-chain.md), [SWC-RLS-SENSE](swcs/SWC-RLS-SENSE.md), [SWC-RLS-DIAG](swcs/SWC-RLS-DIAG.md), [SWC-BCM-LIGHT](../bcm/swcs/SWC-BCM-LIGHT.md), [SWC-BCM-WIPER](../bcm/swcs/SWC-BCM-WIPER.md), [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), [exterior lighting deep dive](../../book/02-domains/body/deep-dives/exterior-lighting.md), [wiper and washer](../../book/02-domains/body/03-functions/wiper-and-washer.md), [body interfaces](../../book/02-domains/body/06-interfaces/README.md), [dtc-catalogue](../../book/02-domains/body/07-diagnostics/dtc-catalogue.md), [spec 002 spec](../../specs/002-auto-light-control/spec.md), [spec 002 requirements](../../specs/002-auto-light-control/v-model/requirements.md), [spec 002 level-chain](../../specs/002-auto-light-control/level-chain.md) | Repository relative links | 2026-12-26 |
