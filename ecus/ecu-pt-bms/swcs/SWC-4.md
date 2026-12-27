# SWC-4

**Parent ECU:** `ECU-PT-BMS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-bms.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-bms.md).

### 6.4 SWC-4 `ChargeGate_Iso15118_SW` — ISO 15118-20 Charging Gate and Security Boundary

**ASIL:** QM / ASIL-B interface supervision *(illustrative)*, separated from ASIL-D contactor drive by FFI and a signed rate-limited gateway · **Function:** validate TLS 1.3 mutual authentication context from the EVCC, map authenticated charge limits into BMS-safe bounds, enforce SecOC freshness on CAN FD, and contain replay/spoof attempts.

#### Block architecture

```mermaid
flowchart LR
    subgraph SEC["Isolated QM gateway"]
        TLS["EVCC TLS 1.3 context"]
        CERT["X509 chain and revocation status"]
        RATE["Rate and range limiter"]
        SECOC["SecOC freshness check"]
    end
    subgraph BOUND["Signed gateway to ASIL D"]
        SIGN["Signed charge setpoint"]
        GATE["BMS charge allow"]
        AUDIT["Security event log"]
    end
    TLS --> CERT --> RATE --> SIGN --> GATE
    SECOC --> RATE
    RATE --> AUDIT
```

#### Decision flowchart

```mermaid
flowchart TD
    PLUG["Plug connected and SLAC complete"] --> TLS["TLS 1.3 mutual auth and certificate valid"]
    TLS -->|no| ABORT["Abort session and log security DTC"]
    TLS -->|yes| FRESH["SecOC freshness and counter valid"]
    FRESH -->|no| ABORT
    FRESH -->|yes| LIMIT["Setpoint within BMS charge and discharge envelope"]
    LIMIT -->|no| CLAMP["Clamp to BMS limits and warn EVSE"]
    LIMIT -->|yes| ALLOW["Forward signed charge allow"]
    CLAMP --> ALLOW
    ALLOW --> STOP["Session stop or fault stops charge"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EVSE as "EVSE SECC"
    participant EVCC as "EVCC TLS stack"
    participant GATE as "ChargeGate_Iso15118_SW"
    participant SAF as "HvSafety_Contactor_SW"
    participant DEM as "Dem and DCM"
    EVSE->>EVCC: "SLAC and SDP and TLS 1.3 mutual auth"
    EVCC->>GATE: "Authenticated session context and charge setpoint"
    GATE->>GATE: "Check certificate profile and SecOC freshness"
    alt authentication or freshness fail
        GATE->>DEM: "Log security event DTC"
        GATE->>SAF: "Charge allow false"
    else authenticated and bounded
        GATE->>SAF: "Signed bounded charge allow"
        SAF->>EVSE: "Charge contactors closed after precharge"
    end
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> NO_SESSION
    NO_SESSION --> TLS_HANDSHAKE : plug_connected
    TLS_HANDSHAKE --> AUTHENTICATED : mutual_tls_and_cert_ok
    TLS_HANDSHAKE --> BLOCKED : tls_or_cert_fail
    AUTHENTICATED --> CHARGE_ALLOWED : setpoint_within_bms_envelope
    AUTHENTICATED --> BLOCKED : freshness_or_range_fail
    CHARGE_ALLOWED --> NO_SESSION : session_stopped
    BLOCKED --> NO_SESSION : retry_after_cooldown
```

| Aspect | Specification |
|---|---|
| Inputs | EVCC session context, X.509 chain status, `PT_BMS_PowerLimits`, SecOC freshness value, IDS alert, variant bidirectional flag |
| Outputs | `Charge_Allow`, bounded charge/discharge kW setpoint, security event counter, audit log |
| Scheduling | 50 ms *(illustrative)* gateway task on QM partition; TLS handshake handled by EVCC; no Ethernet or TLS in ASIL-D task cage |
| Calibration | `TLS_Profile = ISO 15118-20 TLS 1.3`, `Cipher = TLS_AES_256_GCM_SHA384`, `Curve = secp521r1` *(sourced from CharIN TLS guide)*, `Auth_Fail_Threshold` *(illustrative)*, `Gateway_Rate_Limit_ms` *(illustrative)* |
| Failure modes | TLS version/curve mismatch with older EVSE, certificate revocation check failure, replayed setpoint, SecOC counter desync, gateway flooding |
| DTC / UDS | `U0100` Lost communication with ECM/VCU *(gateway timeout)*, `P1A20` Charging authentication failed *(illustrative)*, `B1A00` Security event counter overflow *(illustrative)*; audit readable via UDS `0x19` and security log DID *(illustrative)* |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0A80` | Cell voltage delta above calibrated threshold *(illustrative)* | `CellMon_SocSoh_SW`, `ThermalBalance_Diag_SW` | Derate then contactor open | `0x19`, `0x22` DID `0xF40B`, freeze frame |
| `P0AA6` | HV isolation resistance below UN R100 100 ohm/V floor | `HvSafety_Contactor_SW` | Contactors open + active discharge + tell-tale | `0x19`, `0x14` |
| `P0A93` | Thermal management performance insufficient | `ThermalBalance_Diag_SW` | Charge/discharge derate | `0x19`, `0x22` |
| `U0100` | Lost communication with `ECU-PT-VCU` | `ChargeGate_Iso15118_SW`, `CellMon_SocSoh_SW` | Reject setpoints; zero power limits | `0x19`, freeze frame |
| `U0293` | Lost communication with `ECU-PT-CMU` chain | `CellMon_SocSoh_SW` | Freeze limits to zero; open contactors | `0x19`, RID `0x0302` blocked |
| `P1A01` | Contactor weld detected > 100 ms *(illustrative)* | `HvSafety_Contactor_SW` | Pyrofuse path + propulsion unavailable | `0x19`, RID `0x0301` in `SERVICE` |
| `P1A02` | Precharge timeout > 500 ms *(illustrative)* | `HvSafety_Contactor_SW` | Precharge abort, contactors open | `0x19`, `0x31` `0x0301` |
| `P1A20` | Charging authentication or freshness failure *(illustrative)* | `ChargeGate_Iso15118_SW` | Charge allow false, security audit log | `0x19`, SecurityAccess `0x27` |

---

## 8. Reality Cross-Check

1. **ISO 26262 scope boundary for a BMS.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) explicitly states that the standard does not address hazards related to electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion, release of energy and similar hazards *unless directly caused by malfunctioning behaviour of safety-related E/E systems*. A BMS safety case therefore cannot rest on ISO 26262 alone: UN R100 (HV shock, overcharge/over-discharge/overcurrent, thermal propagation, driver warning) and cell-level non-E/E safety measures must be combined. [ISO/TR 9968:2023](https://www.iso.org/standard/83638.html) provides the informative RESS framework explicitly covering BMS, cells, harnesses and connectivity, and confirms that non-E/E product safety requirements must be fulfilled by the other technologies themselves. This dossier reflects that split via `REQ-PT-BMS-SAF-001`, `REQ-PT-BMS-ENV-004` and the separate QM charging gateway.
2. **UN R100 05 series and thermal propagation.** The 05 series draft supplement 2 ([GRSP-79-14.pdf](https://unece.org/sites/default/files/2026-05/GRSP-79-14.pdf)) and adopted amendments ([ECE-TRANS-WP.29-2026-49e.pdf](https://unece.org/sites/default/files/2026-02/ECE-TRANS-WP.29-2026-49e.pdf)) require a driver warning on operational failure of REESS controls (5.2.3, 6.13), an on-board isolation resistance monitoring confirmation (5.1.4.4, Annex 6), 100 ohm/V isolation resistance for HV REESS (6.4.1.3(c2) alternative), and a 5-minute warning window prior to hazardous situation or 2-hour non-propagation for thermal propagation (6.15.1). The 2 kWh pack-capacity alternative (risk-management analysis only) applies to internally charged REESS. These are regulatory facts, unlike the illustrative 10 ms/20 ms software FTTI values in this dossier.
3. **ISO 15118-20 TLS interoperability reality.** [ISO 15118-20:2022](https://www.iso.org/standard/77845.html) mandates TLS 1.3 and mutual X.509 authentication for bidirectional power transfer; the [CharIN TLS implementation guide (2026-04-18)](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) reports field failures when dual TLS 1.3/1.2 ClientHello offers negotiate mismatched cipher suites and curves (`secp521r1` vs `secp256r1`), and recommends ISO 15118-2 with TLS 1.2 only, ISO 15118-20 with TLS 1.3 only, and ISO 15118-202 (ESDP) early capability exchange. Consequently `ChargeGate_Iso15118_SW` treats TLS alerts as recoverable session faults with cooldown rather than latching permanent propulsion blocking, while keeping the ASIL-D contactor path independent of EVCC availability.
4. **AUTOSAR CP R24-11 E2E caveat.** [AUTOSAR_CP_SWS_E2ELibrary.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) states that the E2E Library provides mechanisms adequate for ASIL D but that *an appropriate usage of the E2E Library alone is not sufficient*; the user must demonstrate error-detection capability for the specific network (bit error rate, node count, repetition rate, gateway). [AUTOSAR_CP_SWS_E2ETransformer.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) likewise warns that a receiver SWC ignoring E2E transformer return codes may consume corrupted data. `REQ-PT-BMS-SAF-003` and `UTP-BMS-001` therefore require explicit SWC-level validation of the return code, not merely configuration of the transformer.
5. **Security and watchdog reality.** [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) specifies SecOC at the PduR layer with 128-bit MAC generation, truncation and freshness-counter synchronisation; [AUTOSAR_FO_RS_Safety.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf) requires WdgM to inherit the highest ASIL of supervised SWCs and to perform alive and logical supervision. The BMS implements both, with WdgM at ASIL-D *(illustrative)* and SecOC protecting CAN FD safety frames.
6. **EMC and environmental reality.** [R10r6am4e.pdf](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) states that UN R10 immunity levels contribute to the external environment considered for functional safety (note to 1.3), with ALSE 30 V/m over 90 percent of 20–2000 MHz and 10 V/m over 2000–6000 MHz, and ISO 7637-2 pulses -75 V, +37 V, +10 V on 12 V systems. [ISO 16750-1:2023](https://www.iso.org/standard/77578.html) and [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) cover voltage class B installations and electrical loads but explicitly exclude EMC, so UN R10 must be cited separately.
7. **Contradictions and gaps versus the 153-ID catalogue.** The catalogue lists `ECU-PT-BMS` as `EDGE-LOCAL` / `AURIX / S32K3` / `ASIL-D` / `EDGE`, consistent with `G1`. However, the catalogue does not allocate: (a) a dedicated insulation-resistance measurement front end or UN R100 Annex 6 confirmation procedure; (b) an explicit pyrofuse interface to `ECU-PT-HV-JB`; (c) the separate QM EVCC that must terminate ISO 15118-20 TLS; (d) pack-chemistry-specific SOC/SOH calibration ownership. Open calibration ledger: `IMD_Threshold_kOhm`, `CellV_Min/Max_mV`, `Derate_Start_degC`, `Thermal_Trip_degC`, `Precharge_Timeout_ms`, `Weld_Debounce_ms`, `SOC_OcvBlend_Gain` and `Auth_Fail_Threshold` remain OEM- and cell-supplier-specific *(illustrative)* and require signed dataset sign-off before `**Status**: Approved` production release.

---
`ECU-PT-BMS` design and DTC coverage respond to `G4-001`, `G4-002`, `G4-003`, `G4-004`, `G4-021`, `G4-029` and `G2-011` on SoC/SoH drift, cell balancing, voltage accuracy and runaway detection.

## 9. References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO/TR 9968:2023, Application of ISO 26262 to generic rechargeable energy storage systems for new energy vehicles — https://www.iso.org/standard/83638.html (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. ISO 15118-20:2022, Vehicle to grid communication interface — Part 20 — https://www.iso.org/standard/77845.html (accessed 2026-12-26)
5. CharIN, Implementation guide for TLS with ISO 15118: avoidance and handling of wrong implementations, v1.0, 2026-04-18 — https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
6. UNECE, UN Regulation No. 100, 05 series of amendments, supplement 2 proposal (GRSP-79-14, June 2026) — https://unece.org/sites/default/files/2026-05/GRSP-79-14.pdf (accessed 2026-12-26)
7. UNECE, ECE/TRANS/WP.29/2026/49e, amendments to UN R100 including 5.1.4.4 and 6.4.1.3(c2) — https://unece.org/sites/default/files/2026-02/ECE-TRANS-WP.29-2026-49e.pdf (accessed 2026-12-26)
8. UNECE, UN Regulation No. 100, 04 series amendment 1 (R100r4a1e) — https://unece.org/sites/default/files/2025-08/R100r4a1e..pdf (accessed 2026-12-26)
9. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11, Specification of Module E2E Transformer — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
12. AUTOSAR FO R24-11, Safety Requirements for Classic and Adaptive Platform — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Safety.pdf (accessed 2026-12-26)
13. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
14. UNECE, UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
15. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
16. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
17. UNECE, UN R180 / UN GTR No. 22 battery durability (SOCE/SOCR) — https://unece.org/sites/default/files/2023-01/ECE_TRANS_180a22e.pdf (accessed 2026-12-26)
