# SWC-EN-WPT-FOD

**Parent ECU:** `ECU-EN-WPT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-wpt.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-wpt.md).

### 5.4 SWC-3: `SWC-EN-WPT-FOD` — MOD/FOD/LOD, Field Decay and Diagnostics

**Responsibility:** Independent G1/G4 safety supervisor fusing MOD, FOD and LOD sensor channels, driving the comparator-based hardware inverter inhibit and `ECU-SY-SAFE` request, verifying magnetic-field decay before permitting restart, and owning Dem/UDS, `0x29` Authentication boundary, SecOC freshness and authenticated OTA staging. Implements `REQ-WPT-SAF-001..003`, `REQ-WPT-PER-001`, `REQ-WPT-FUN-003`, `REQ-WPT-SEC-001..002`, `REQ-WPT-DIA-001..003`, `REQ-WPT-CFG-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph SENS["Independent Safety Sensors"]
        MOD["Metal Object Detection Coils"]
        FODS["Foreign Object Thermal And Inductive Channel"]
        LODS["Living Object Detection Channel"]
        FLD["Residual Magnetic Field Sensor"]
        CMP["Comparator Hardware Inhibit"]
    end
    subgraph SWC["SWC-EN-WPT-FOD"]
        FUSE["MOD FOD LOD Sensor Fusion"]
        DECAY["Field Decay Verifier"]
        INH["Dual Inverted Inhibit Latch"]
        E2E["E2E And SecOC Monitor"]
        DEM["Dem And UDS 0x29 Boundary"]
        CFG["Config CRC And OTA Staging"]
    end
    MOD --> FUSE
    FODS --> FUSE
    LODS --> FUSE
    FLD --> DECAY
    ALN["SWC-EN-WPT-ALIGN"] --> FUSE
    BMS["ECU-PT-BMS Envelope"] --> FUSE
    FUSE --> INH
    DECAY --> INH
    E2E --> INH
    INH -->|"hardwired inverter inhibit and shutdown"| RES["SWC-EN-WPT-RES And ECU-SY-SAFE"]
    CMP -->|"independent comparator inhibit"| RES
    INH --> DEM
    CFG --> INH
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Continuous MOD FOD LOD supervision"] --> B{"Any MOD FOD LOD channel active?"}
    B -->|"yes"| Z["FAIL_SAFE Comparator inverter inhibit and field decay verification"]
    B -->|"no"| C{"Alignment and BMS and isolation predicates valid?"}
    C -->|"no"| Z
    C -->|"yes"| D{"E2E SecOC and dual inverted inhibit storage consistent?"}
    D -->|"no"| Z
    D -->|"yes"| E{"Restart requested after prior trip?"}
    E -->|"yes"| F{"Magnetic field decay confirmed below threshold?"}
    F -->|"no"| Z
    F -->|"yes"| G["Release transfer_gate"]
    E -->|"no"| G
    Z --> DEC["Verify field decay and latch DTC with freeze frame"]
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant SENS as "MOD FOD LOD Sensors"
    participant FUSE as "Sensor Fusion"
    participant INH as "Inhibit Latch"
    participant RES as "SWC-EN-WPT-RES"
    participant FLD as "Field Decay Sensor"
    participant SYSAFE as "ECU-SY-SAFE"
    participant DEM as "Dem"
    SENS->>FUSE: "MOD FOD LOD channel states E2E"
    FUSE->>INH: "All clear request"
    INH->>RES: "transfer_gate true"
    Note over SENS,INH: "Fault injection: metal object enters field"
    SENS->>FUSE: "FOD channel active"
    FUSE->>INH: "Trip request"
    INH->>RES: "Hardwired inverter gate off"
    INH->>SYSAFE: "Hardwired HV shutdown request"
    FLD->>INH: "Field decay below threshold confirmation"
    INH->>DEM: "Latch FOD DTC with decay evidence"
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "SUPERVISING Clear" as SUP
    state "TRIP_PENDING Debounce" as PEN
    state "INHIBITED Gate Off" as INH
    state "DECAY_VERIFY Field Measurement" as DEC
    state "SERVICE UDS Session" as DIAG
    [*] --> SUP
    SUP --> PEN : "MOD FOD LOD or E2E anomaly"
    PEN --> SUP : "Anomaly clears before debounce"
    PEN --> INH : "Debounce expired or immediate LOD"
    INH --> DEC : "Inverter gate off and field sensing"
    DEC --> INH : "Field above decay threshold"
    DEC --> DIAG : "Decay confirmed and UDS 0x29 unlocked"
    DIAG --> SUP : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `mod_ch`, `fod_ch`, `lod_ch`, `residual_field`, `align_ok`, `bms_charge_limit` | bool / ADC / enum / A | Independent sensor channels + dual-sense | MOD/FOD/LOD hardware, `ALIGN`, `ECU-PT-BMS` |
| Input | `tls_state`, `wpt_session_authorisation`, `config_item` | enum / bool / CRC struct | TLS 1.3 for `-20`, TLS 1.2 for `-2`, CRC + version | `ECU-EN-ISO15118`, `ECU-SY-BOOT` |
| Output | `transfer_gate`, `hardwired_inhibit`, `shutdown_req` | bool / discrete / discrete | Dual-inverted storage + comparator | `SWC-EN-WPT-RES`, `ECU-SY-SAFE` |
| Output | `fod_lod_fault_event`, `field_decay_ok`, `security_event` | uint16 enum + freeze frame / bool | Dem event, no secrets | Dem / `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ModFodLodRunnable` | 2 ms *(illustrative)*, highest priority | <= 200 us *(illustrative)* | Independent from RES core |
| `FieldDecayRunnable` | 5 ms *(illustrative)*, P1 | <= 120 us *(illustrative)* | Blocking restart until confirmed |

| Calibration item | Value | Status |
|---|---|---|
| `C_FOD_LOD_FTTI_MS` | *(to be derived from ISO 5474-4:2025 field-decay and EMF safety case; NOT a fixed 50 ms figure)* | Closes `G-D6-02` |
| `C_FIELD_DECAY_THRESHOLD` | *(illustrative, EMF survey dependent)* | ISO 5474-4:2025 / SAE J2954 EMF limits |
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| MOD/FOD metal object detected | Dedicated sensor channel + comparator | Inverter inhibit + field decay | `U3011` WPT FOD trip *(illustrative)*; `0x19`, DID `0xF1E4` *(illustrative)* |
| LOD living object detected | Independent LOD channel | Immediate inhibit + hard-wired shutdown + field decay | `U3012` WPT LOD trip *(illustrative)*; `0x19` with decay evidence |
| Field decay not confirmed | Residual magnetic field sensor | Block restart and keep inhibit latched | `U3013` Field decay failure *(illustrative)*; `0x31` decay self-test |
| ISO 15118-20 over TLS 1.2 / plaintext | TLS version + namespace check | Reject WPT session, no transfer gate | `U3014` TLS downgrade blocked *(illustrative)*; `0x19` security event |
| Config CRC / version invalid | CRC32 + monotonic counter | Inhibit resonant inverter | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot / signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed WPT transfer gate */
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    bool     mod_clear;
    bool     fod_clear;
    bool     lod_clear;
    bool     aligned;
    bool     field_decayed;
    bool     e2e_valid;
    bool     inhibit_storage_ok;
} WptSafetyInputsType;

/* Returns true only when every independent safety predicate is satisfied. */
bool Wpt_ReleaseTransferGate(const WptSafetyInputsType *in)
{
    bool release = false;

    if (in != NULL) {
        release = in->mod_clear && in->fod_clear && in->lod_clear &&
                  in->aligned && in->field_decayed && in->e2e_valid &&
                  in->inhibit_storage_ok;
    }
    return release; /* any NULL or false input -> false (fail-closed) */
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..003`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `ALIGN` | DIPS pairing or signature invalid | `alignment_ok = false` | `0x19`, DID `0xF1E1` |
| `U1012` | `ALIGN` | XY offset beyond ±75 / ±100 mm | Transfer inhibited | `0x19`, `0x22` DID `0xF1E2` |
| `U1013` | `ALIGN` | Ground clearance outside Z class | Transfer inhibited | `0x19` |
| `U2011` | `RES` | VA coil current plausibility fault | Gate off + field decay | `0x19`, DID `0xF1E3` |
| `U2012` | `RES` | Resonant inverter overcurrent / DC-link overvoltage | Hardware inhibit | `0x31` inverter self-test |
| `U2013` | `RES` | Coil or inverter overtemperature | Derate then latch-off | `0x19` with freeze frame |
| `U2014` | `RES` | Resonant frequency / phase lock lost | Inhibit gate + field decay | `0x19` |
| `U3011` | `FOD` | MOD/FOD metal object detected | Inverter inhibit + field decay | `0x19`, DID `0xF1E4` |
| `U3012` | `FOD` | LOD living object detected | Hardwired shutdown + field decay | `0x19` with decay evidence |
| `U3013` | `FOD` | Magnetic-field decay not confirmed | Restart blocked | `0x31` field decay self-test |
| `U3014` | `FOD` | ISO 15118-20 offered over TLS 1.2 / plaintext | WPT session rejected | `0x19` security event |
| `U4011` | `FOD` | Variant coding CRC / version invalid | Inverter inhibited | `0x2E`, `0x22` |
| `U2101` | `FOD` | OTA boot / signature verification failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| `< 50 ms FOD trip` in the 01c D6 baseline | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) defines on-board MF-WPT functional and safety requirements; [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408) and [FOD review](https://www.mdpi.com/2079-9292/9/5/805) require MOD/FOD/LOD throughout transfer with shutdown and field-decay verification on LOD trigger (accessed 2026-12-26). | `G-D6-02`: the 50 ms figure is *(illustrative)* and **not normative**; `C_FOD_LOD_FTTI_MS` must be derived from the ISO 5474-4:2025 field-decay and EMF-exposure safety case, sensor latency and inverter decay time, not copied from a fixed table. |
| ISO 5474-4:2025 vs ISO 19363:2020 | [ISO 5474-4:2025](https://www.iso.org/standard/81300.html) (published 2025-03-11) supersedes withdrawn ISO 19363:2020; [catalog preview](https://ecommerce.sist.si/catalog/standards/iso/81a061c1-0633-4284-8ef8-39a3ef1e5a97/iso-5474-4-2025) gives compatibility class A 79–90 kHz, ground clearance 100–250 mm, x ±75 mm, y ±100 mm, up to 11.1 kW (accessed 2026-12-26). | All vehicle-side safety and compatibility requirements must cite ISO 5474-4:2025; off-board SAE J2954 / IEC 61980 conformance is a separate GA deliverable. |
| Power classes, Z-classes, DIPS alignment and efficiency | [SAE J2954_202408](https://www.sae.org/standards/content/j2954_202408), [preview Table 2](https://www.avadocuments.com/preview/sae-j2954-202408.pdf), [SAE DIPS blog](http://sae.org/blog/J2954-WPT-DIPS-taskforce-gp-1) and [EMF best-practice guide](https://iris.inrim.it/bitstream/11696/67612/1/BPG_Micev_2021.pdf) (accessed 2026-12-26): WPT1 3.7 / WPT2 7.7 / WPT3 11.1 kVA; Z1 100–150, Z2 140–210, Z3 170–250 mm; ±75/±100 mm XY; DIPS alignment; WPT3 Class I minimum efficiency 85 % centered / 80 % in tolerance. | `REQ-WPT-FUN-001`, `REQ-WPT-PER-004` and `SWC-EN-WPT-ALIGN` use sourced values; production volume remains low/optional, so `VAR-PSUV-001` WPT is programme-gated rather than baseline. |
| ISO 15118-20 EVCC/SECC TLS split | [ISO 15118-20:2022 full text](https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf) `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]` and [CharIN TLS guide](https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf) (accessed 2026-12-26): EVCC = TLS client; TLS 1.3 mutual X.509 mandatory for `-20` including WPT; TLS 1.2 only for `-2`. | `ECU-EN-ISO15118` terminates the WPT application session on `HPC-CENTRAL`; `ECU-EN-WPT` consumes bounded signed schedules and never claims the SECC role or enforces LOD from TLS state. |
| HV shock protection and EMF | [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) and [UN R100 Rev.3](https://unece.org/sites/default/files/2024-01/R0100r3e.pdf) fix >= 100 ohm/V DC and >= 500 ohm/V AC isolation and de-energization floors; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) extends UN R10 07 series immunity to 6 GHz (accessed 2026-12-26). | ISO 15118-20 governs the signalling session, not shock or EMF limits; `REQ-WPT-SAF-001` and `REQ-WPT-ENV-001` anchor safety in ISO 6469-3, UN R100, ISO 5474-4:2025 and UN R10. |

**Open calibration ledger:** (1) WPT go/no-go per variant and power/Z-class selection; (2) FOD/LOD sensor architecture, detection thresholds and FTTI derived from ISO 5474-4:2025 field-decay and EMF exposure assessment; (3) DIPS pairing identity binding to the ISO 15118-20 WPT session; (4) coil/inverter derate and liquid-cold-plate thermal map; (5) GA/VA interoperability test matrix across WPT1/2/3 and ±75/±100 mm tolerance; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- ISO 5474-4:2025 — Electrically propelled road vehicles — Functional and safety requirements for power transfer between vehicle and external electric circuit — Part 4: Magnetic field wireless power transfer: https://www.iso.org/standard/81300.html ; catalog preview https://ecommerce.sist.si/catalog/standards/iso/81a061c1-0633-4284-8ef8-39a3ef1e5a97/iso-5474-4-2025 (accessed 2026-12-26)
- SAE J2954_202408 — Wireless Power Transfer for Light-Duty Plug-in/Electric Vehicles and Alignment Methodology: https://www.sae.org/standards/content/j2954_202408 ; preview https://www.avadocuments.com/preview/sae-j2954-202408.pdf ; SAE DIPS overview http://sae.org/blog/J2954-WPT-DIPS-taskforce-gp-1 (accessed 2026-12-26)
- IEC PAS 61980-5:2024 — Electric vehicle wireless power transfer systems — Part 5: Dynamic WPT: https://webstore.iec.ch/en/publication/64273 (accessed 2026-12-26)
- MDPI Electronics — Foreign-Object Detection review for EV WPT: https://www.mdpi.com/2079-9292/9/5/805 (accessed 2026-12-26)
- INRiM — Best practice guide for the assessment of EMF exposure from vehicle WPT systems: https://iris.inrim.it/bitstream/11696/67612/1/BPG_Micev_2021.pdf (accessed 2026-12-26)
- ISO 15118-20:2022 — Vehicle to grid communication interface — Part 20: https://www.iso.org/standard/77845.html ; public copy with `[V2G20-1235]`, `[V2G20-1237]`, `[V2G20-1264]`, `[V2G20-2359]`, `[V2G20-2362]`: https://downloads.regulations.gov/FHWA-2022-0008-0405/attachment_3.pdf (accessed 2026-12-26)
- ISO 15118-20:2022/Amd 1:2026: https://www.iso.org/standard/87920.html ; CharIN TLS implementation guide: https://www.charin.global/media/pages/technology/knowledge-base/03858ecdca-1779802496/20260418_charin_implementation_guide_for_tls_with_iso_15118_-_avoidance_and_handling_of_wrong_implementations_-2.pdf (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrical safety (100 ohm/V DC, 500 ohm/V AC, de-energization): https://www.iso.org/standard/81746.html ; UN Regulation No. 100 Rev.3: https://unece.org/sites/default/files/2024-01/R0100r3e.pdf (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
