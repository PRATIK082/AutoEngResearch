# SWC-PT-FCU-DIA

**Parent ECU:** `ECU-PT-FCU`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-fcu.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-fcu.md).

### 6.5 `SWC-PT-FCU-DIA` — UDS Diagnostics, H2 Sensor Calibration and Type-Approval Evidence Logger

**ASIL:** QM (legislated evidence) with ASIL-D / SEC P0 interface guards · **Partition:** AUTOSAR CP R24-11 QM diagnostic partition with MPU-guarded access to safety-event journal · **Function:** serve UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`/`0x3E` via `ECU-NW-CGW`, store DTCs and freeze frames, gate calibration and actuator routines behind ISO 14229-1:2026 authentication, and maintain the append-only UN R134 evidence journal.

#### Block architecture

```mermaid
flowchart LR
    CGW["ECU NW CGW DoCAN and DoIP"] --> DCM["Dcm UDS dispatcher"]
    DCM --> AUTH["0x29 Authentication preferred and 0x27 SecurityAccess legacy"]
    AUTH -->|"denied"| SECLOG["Security event log and deny response"]
    AUTH -->|"passed"| SRV["DID RID and calibration services"]
    SRV --> CAL["H2 sensor calibration and purge counter dataset"]
    SRV --> RID["Standstill leak and purge self test RID"]
    EVENTS["Safety events from SAFE H2SENS STACK PWR"] --> DEM["Dem DTC freeze frame and append only journal"]
    DEM --> RDB["0x19 read DTC and snapshot"]
    CAL --> NVM["CRC NvM signed calibration"]
    DEM --> NVM
    HSM["HSM signature and anti rollback check"] --> CAL
    HSM --> AUTH
```

#### Decision flowchart

```mermaid
flowchart TD
    START["FcuDiag_Run on UDS request"] --> SVC["Service is read only DID or 0x19"]
    SVC -->|"yes"| RDB["Return CRC checked snapshot and DTC record"]
    SVC -->|"no"| AUTH["0x29 Authentication or 0x27 SecurityAccess passed"]
    AUTH -->|"no"| DENY["Deny write log security event and mirror IDS"]
    AUTH -->|"yes"| INTERLOCK["Standstill stack isolated and signed dataset valid"]
    INTERLOCK -->|"no"| DENY
    INTERLOCK -->|"yes"| EXEC["Execute 0x2E calibration or 0x31 RID with A B slot check"]
    EXEC --> VERIFY["CRC and post routine safety self test OK"]
    VERIFY -->|"no"| ROLL["Roll back to last known good slot and preserve journal"]
    VERIFY -->|"yes"| COMMIT["Commit NvM and append audit record"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant TST as "Authorised tester and OTA backend"
    participant CGW as "ECU NW CGW"
    participant DIA as "SWC PT FCU DIA"
    participant HSM as "HSM"
    participant SAFE as "SWC PT FCU SAFE"
    TST->>CGW: "UDS 0x29 Authentication or 0x27 SecurityAccess"
    CGW->>DIA: "Authenticated diagnostic request routed"
    DIA->>HSM: "Verify certificate or seed key and dataset signature"
    alt Authentication or signature fail
        DIA->>CGW: "Negative response and security event"
    else Authentication passed
        DIA->>SAFE: "Standstill and stack isolation status request"
        SAFE-->>DIA: "StackIsolated and standstill verified"
        TST->>DIA: "0x2E H2 calibration or 0x31 RID 0x0320 leak self test"
        DIA->>SAFE: "Bounded self test request with abort on leak"
        SAFE-->>DIA: "Test result and containment state"
        DIA->>CGW: "Positive response and appended audit record"
    end
```

#### State / timing view (diagnostic session)

```mermaid
stateDiagram-v2
    [*] --> DEFAULT_SESSION
    DEFAULT_SESSION --> EXTENDED_SESSION : uds_0x10_extended
    EXTENDED_SESSION --> AUTH_PENDING : write_or_routine_request
    AUTH_PENDING --> DEFAULT_SESSION : authentication_failed
    AUTH_PENDING --> INTERLOCK_CHECK : authentication_passed
    INTERLOCK_CHECK --> DEFAULT_SESSION : standstill_or_stack_active_fail
    INTERLOCK_CHECK --> SERVICE_ACTIVE : interlocks_ok
    SERVICE_ACTIVE --> DEFAULT_SESSION : service_completed_and_committed
    SERVICE_ACTIVE --> DEFAULT_SESSION : rollback_on_verify_fail
```

| Aspect | Specification |
|---|---|
| Inputs | UDS requests via `ECU-NW-CGW`, HSM signature result, `SafeContainmentState`, standstill signal from `ECU-PT-VCU`, safety events from `SAFE`/`H2SENS`/`STACK`/`PWR` |
| Outputs | DTC and freeze-frame responses, DID `0xF6A0`..`0xF6A2` snapshots *(illustrative)*, RID `0x0320`/`0x0321` results *(illustrative)*, signed calibration activation, append-only UN R134 evidence record |
| Scheduling | Event-driven with 100 ms *(illustrative)* journal commit cage; WCET 1.5 ms *(assumption)* |
| Calibration | DID/RID allocation, DTC `P1A60`..`P1A66` mapping, H2 sensor calibration dataset schema, security-access timeout *(all illustrative pending OEM service database)* |
| Failure modes | Unauthenticated calibration write, stale crash-clear request, NvM journal full, misrouted UDS service, forged standstill signal |
| DTC / UDS | `0x27` SecurityAccess (legacy) and `0x29` Authentication (preferred) kept distinct per ISO 14229-1:2026; `0x19` read, `0x2E` write, `0x31` routine, `0x3E` tester present; append-only post-crash evidence cannot be erased by `0x14` without authority clear |

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC / local event | Condition | Detection owner | Safe state | Regulatory / UDS handling |
|---|---|---|---|---|
| `P1A60` H2 leak detected *(illustrative allocation)* | H2 concentration above calibrated shutdown threshold or HW comparator trip | **`ECU-PT-FCU` on `SWC-PT-FCU-H2SENS` / `SAFE` only** | Shut-off valves closed, stack contactor open via `ECU-PT-HV-JB`, conditional safe-direction vent, restart inhibited | UN R134 hydrogen leak safety; UDS `0x19` freeze frame, DID `0xF6A1`; `0x29` / `0x27` required for clear |
| `P1A61` Tank pressure implausible *(illustrative)* | Tank pressure outside calibrated range, stuck-at or temperature/pressure inconsistency | `SWC-PT-FCU-H2SENS` | Fuel isolation and zero stack power; no purge | UDS `0x19`; DID `0xF6A1` |
| `P1A62` Purge valve stuck *(illustrative)* | Purge valve feedback disagrees with dual-inverted command | `SWC-PT-FCU-STACK` / `SAFE` | Valves spring-closed, stack isolated, vent inhibited | UDS `0x19`; RID `0x0321` standstill purge test with `0x29` / `0x27` |
| `P1A63` Stack isolation fault *(illustrative)* | `ECU-PT-HV-JB` contactor feedback or FCU isolation command mismatch | `SWC-PT-FCU-SAFE` with `ECU-PT-HV-JB` | Open stack contactor, inhibit stack power, report `FC_UNAVAILABLE` | UDS `0x19`; DIA evidence log |
| `P1A64` Cathode air starvation *(illustrative)* | Air compressor flow or cell-voltage spread outside calibrated envelope | `SWC-PT-FCU-STACK` | Stack power derate to zero if persistent; prevent carbon corrosion | UDS `0x19`; freeze frame with stack current and air flow |
| `P1A65` Stack power limit implausible *(illustrative)* | VCU/BMS/DC/DC E2E conflict or limit disagreement | `SWC-PT-FCU-PWR` | Zero stack power limit; `ECU-PT-VCU` battery-only fallback | UDS `0x19`; DID `0xF6A0` |
| `P1A66` Post-crash fuel isolation *(illustrative)* | Authenticated crash PDU from `ECU-CH-CRASH` | **`ECU-PT-FCU` / `SAFE` with `ECU-PT-HV-JB`** | Valves closed, stack isolated, no vent if outlet unverified, latched integrity evidence | UN R134 post-crash integrity record; read-only DID / `0x19`; no automatic restart |
| `FcuEvidenceInvalid` (local Dem) | E2E/SecOC failure, stale PDU or sensor plausibility conflict for > 30 ms *(illustrative)* | `SWC-PT-FCU-H2SENS` | Fail-safe hydrogen isolation; no fabricated leak-free state | UDS `0x19`; DID `0xF6A1`; notify `ECU-SY-SEC` IDS mirror |
| `FcuValveFeedbackFault` (local Dem) | Dual-inverted command read-back mismatch or valve stuck-at | `SWC-PT-FCU-SAFE` | Passive-safe spring-close, vent inhibited, stack contactor open | UDS `0x19`; RID `0x0320` / `0x0321` standstill self-test |
| `FcuPostCrashIntegrityLatch` (local Dem) | Crash-triggered containment and timestamped evidence commit | `SWC-PT-FCU-SAFE` / `DIA` | Append-only latch; authenticated inspection clear only | Discovery §6 row 14 type-approval evidence; preserved across `0x14` |
| `FcuVariantMismatch` (local event) | Signed FCU dataset disagrees with `ECU-PT-HV-JB`, `ECU-EN-DCDC` or `ECU-PT-BMS` calibration | `SWC-PT-FCU-DIA` / `SAFE` | Inhibit stack activation; valves closed | Enforces `REQ-PT-FCU-CFG-003`, `G-04` |

---

## Reality Cross-Check

1. **Discovery anchor and why `ECU-PT-FCU` is a distinct canonical ID.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14 states that D1's 20 IDs cover ICE, HEV and BEV only and that no ID covers FCEV stack air/hydrogen recirculation, purge, humidification and fault response mandated by UN R134 hydrogen-fuel safety; §6 row 14 keeps `FCEV stack pressure, hydrogen leak detection, purge and UN R134 post-crash fuel-system integrity` as an **Open** gap owned jointly by `ECU-PT-FCU` and `ECU-PT-HV-JB`, with calibration ledger items `Fuel-system type approval, H2 sensor calibration, stack degradation and purge strategy evidence`. §7.1 places the dossier in the P1 batch and §7.3 labels FCU **Forward-looking** (standard-complete or emerging, not asserted as volume passenger-car production). `REQ-PT-FCU-DIA-001` and `REQ-PT-FCU-SAF-001`..`005` enforce the containment and evidence ownership split.
2. **UN R134 Rev.1 and EU publication.** [UN R134 Rev.1](https://unece.org/sites/default/files/2025-03/R134r1e.pdf) governs safety-related performance of hydrogen-fuelled vehicles and hydrogen storage systems; [EUR-Lex Commission Regulation (EU) 2019/795](https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng) publishes the UN R134 basis for EU type approval. Exact type-approval concentration thresholds, pressure-test limits, post-crash leak-rate criteria and applicable test sequences are **authority and OEM programme decisions** *(assumption)*; the H2 ppm shutdown value, FTTI, tank pressure class and valve response times in this dossier are explicitly *(illustrative)* or *(assumption)* and must not be read as quoted UN R134 clauses.
3. **ISO 14687:2019 hydrogen fuel quality boundary.** [ISO 14687:2019](https://www.iso.org/standard/70398.html) defines hydrogen fuel quality and contaminant limits for fuel-cell road vehicles. A production FCEV normally has **no onboard gas chromatograph**; the FCU cannot certify dispensed hydrogen quality directly. `SWC-PT-FCU-H2SENS` / `STACK` therefore infer off-spec fuel indirectly from stack voltage degradation, purge burden and anode-tail-gas behaviour *(assumption)*, while fuel-grade conformity remains a fuelling-station and upstream supply-chain obligation. Exact ISO 14687 grade selection and contaminant limits are *(assumption)* pending programme purchase of the standard text.
4. **ISO 14229-1:2026 diagnostic security split.** [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) (Edition 4, June 2026) retains `0x27` SecurityAccess (symmetric seed-key) and `0x29` Authentication (PKI certificate exchange APCE or challenge-response ACR) as distinct services. `REQ-PT-FCU-SEC-003` selects `0x29` preferred with `0x27` fallback for legacy tools; hydrogen leak and post-crash evidence reads are diagnostic data, while calibration writes, DTC clears and actuator routines are gated. DID `0xF6A0`..`0xF6A2`, RID `0x0320`/`0x0321` and DTC `P1A60`..`P1A66` allocations are *(illustrative)* pending the OEM service database.
5. **AUTOSAR transport and E2E/SecOC boundary.** [AUTOSAR_CP_EXP_AIPowertrain.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) place Signal-to-Service Translation between signal-based CP and SOME/IP AP domains; [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) defines Profile 4 and Profile 11; [AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) defines PDU-level SecOC MAC and freshness. `REQ-PT-FCU-IF-003` prohibits SOME/IP for leak, shut-off, vent and stack-isolation signals; AUTOSAR baseline is R24-11 with R26-11 (published 2026-12-01) as the forward migration path.
6. **Safety, SOTIF, security and OTA baseline.** ASIL-D containment and ASIL-B stack control, 50 ms FTTI, 10/20 ms cages, WCET figures and FFI are *(illustrative)* or *(assumption)* pending OEM HARA/TARA and SEooC-FFI analysis under ISO 26262-9:2018 Clause 5.4.9 / Table 1; ISO 21448:2022 SOTIF informs false-negative H2 sensor drift and sensor degradation detection *(assumption)*. UN R155 [2025/5] and UN R156 01 series (in force 2026-06-04) govern CSMS/SUMS, signed purge and calibration datasets and RXSWIN treatment.
7. **HV and environmental boundary with `ECU-PT-HV-JB` / `ECU-PT-BMS`.** `ECU-PT-FCU` commands the stack contactor open request through `ECU-PT-HV-JB` and receives RESS limits from `ECU-PT-BMS`, but does not own main HV contactors, HVIL continuity or battery isolation-resistance monitoring (see [ecu-pt-bms.md](./ecu-pt-bms.md) and [ecu-pt-hv-jb.md](./ecu-pt-hv-jb.md)). HV-LV isolation follows [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) (>= 100 ohm/V DC, >= 500 ohm/V AC); EMC and environmental loads follow [UN R10](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) and ISO 16750-1/2:2023 *(standard scope; levels per OEM)*.
8. **Catalogue deviation and calibration ledger.** `ECU-PT-FCU` is a `DERIVED` Wave B addition absent from the 153-entry [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md); it is a dedicated `EDGE-LOCAL` FCEV controller, not a virtual partition on an existing ICE/BEV ECU, because hydrogen leak, purge and vent hardware has no alternative owner. Open calibration ledger: H2 warning and shutdown concentration thresholds, tank pressure class and pressure/temperature bounds, purge schedule and max purge duty, stoichiometry and humidifier maps, cell-voltage spread and stack derate curves, FTTI and 10/20 ms task cages, vent-outlet validity rule, post-crash evidence schema, H2 sensor drift/calibration interval, `P1A60`..`P1A66` DTC mapping, DID `0xF6A0`..`0xF6A2` and RID `0x0320`/`0x0321` allocation *(all illustrative or assumption)* require UN R134 type-approval authority, stack supplier and OEM sign-off before production release.
9. **Live web verification limitation.** Three `websearch` calls and `ctx_index` URL fallbacks for UN R134 Rev.1, EUR-Lex 2019/795 and ISO 14687:2019 returned HTTP 429 / 403 or client-rendered empty content during this session. All regulatory figures above are carried from the repository's 2026-12-26 web-verified primary-source corpus ([missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 14 / §6 row 14, [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md)) and the real primary URLs listed below. Direct clause-level re-verification of R134r1e.pdf leak thresholds, post-crash test annexes and ISO 14687:2019 grade tables remains an open calibration gap.

---

## References

All sources accessed **2026-12-26**:

1. UNECE, UN Regulation No. 134 Rev.1 — Safety-related performance of hydrogen-fuelled vehicles and hydrogen storage systems (R134r1e) — https://unece.org/sites/default/files/2025-03/R134r1e.pdf (accessed 2026-12-26)
2. EUR-Lex, Commission Regulation (EU) 2019/795 implementing UN Regulation No. 134 on safety-related performance of hydrogen-fuelled vehicles — https://eur-lex.europa.eu/eli/reg/2019/795/oj/eng (accessed 2026-12-26)
3. ISO 14687:2019 — Hydrogen fuel — Product specification — https://www.iso.org/standard/70398.html (accessed 2026-12-26)
4. ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess and `0x29` Authentication) — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
5. SAE J2012:202509 — Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
6. ISO 26262-3:2018 — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
7. ISO 26262-4:2018 — Functional safety — Part 4: Product development at the system level — https://www.iso.org/standard/68386.html (accessed 2026-12-26)
8. ISO 26262-9:2018 — Functional safety — Part 9: ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
9. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF) — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
10. ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
11. ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html (accessed 2026-12-26)
12. ISO 16750-1:2023 and ISO 16750-2:2023 — Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
13. UN Regulation No. 100 Rev.3 — Electric power train vehicle safety (R0100r3e) — https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
14. UN Regulation No. 10, 07 series amendment 4 (R10r6am4e) — Electromagnetic compatibility — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
15. UN Regulation No. 155 [2025/5] — Cybersecurity and Cybersecurity Management System — https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng (accessed 2026-12-26)
16. UN Regulation No. 156 01 series — Software Updates and Software Update Management System (in force 2026-06-04) — https://unece.org/transport/documents/2023/03/standards/un-regulation-no-156-software-updates-and-software-update (accessed 2026-12-26)
17. AUTOSAR CP R24-11 — Explanation of Application Interfaces of the Powertrain Engine Domain — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_AIPowertrain.pdf (accessed 2026-12-26)
18. AUTOSAR CP R24-11 — Explanation of Layered Software Architecture — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf (accessed 2026-12-26)
19. AUTOSAR FO R24-11 — E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
20. AUTOSAR CP R24-11 — Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
