# SWC-VHM-FLEET

**Parent ECU:** `ECU-SY-VHM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-vhm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-vhm.md).

### 6.4 `SWC-VHM-FLEET` — Predictive Maintenance & RXSWIN Compliance

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Fleet inputs"]
    HIST["Health history ring"]
    RX["RXSWIN register from ECU-SY-PKI"]
    ODO["Mileage and operating cycles"]
  end
  subgraph MOD["SWC-VHM-FLEET internals"]
    TREND["Bounded trend and service predictor"]
    RXCHK["RXSWIN per approval checker"]
    ALERT["Maintenance and compliance alerts"]
  end
  subgraph OUT["Outputs"]
    SCHED["Service schedule and fleet summary"]
    READY["Update readiness and RXSWIN status"]
    DEM["Dem self event"]
  end
  HIST --> TREND
  ODO --> TREND
  RX --> RXCHK
  TREND --> ALERT
  RXCHK --> ALERT
  ALERT --> SCHED
  ALERT --> READY
  RXCHK --> DEM
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Checkpoint or RXSWIN change"] --> RX["Every UN Regulation X approval has dedicated RXSWIN"]
  RX -->|"No"| FALL["Set RXSWIN noncompliant report SY_VHM_RXSWIN_MISMATCH and block update readiness"]
  RX -->|"Yes"| INT["Register manipulation protection status valid"]
  INT -->|"No"| FALL
  INT -->|"Yes"| TREND["Evaluate bounded health trend and service band"]
  TREND --> ALERT["Publish service alert and update readiness"]
  FALL --> SEV["Report SEv to ECU-SY-SEC and DFC to ECU-SY-DEM"]
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant PKI as "ECU-SY-PKI"
  participant FLT as "SWC-VHM-FLEET"
  participant HSM as "ECU-SY-HSM"
  participant OTA as "ECU-SY-OTA"
  participant SOC as "ECU-SY-SOC"
  participant DEM as "ECU-SY-DEM"
  PKI->>FLT: "RXSWIN to UN Regulation X approval register"
  FLT->>HSM: "Verify register integrity tag"
  HSM-->>FLT: "Tag verdict"
  FLT->>FLT: "Check 7.1.1.3 dedicated RXSWIN and 7.1.4 precondition"
  FLT-->>OTA: "Update readiness and RXSWIN compliance status"
  FLT->>SOC: "Predictive maintenance fleet summary"
  FLT->>DEM: "SY_VHM_RXSWIN_MISMATCH on missing or tampered RXSWIN"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Collecting trend" as COL
  state "Compliant nominal" as NOM
  state "Service due" as SRV
  state "RXSWIN noncompliant" as RXF
  [*] --> COL
  COL --> NOM: "RXSWIN register valid and trend nominal"
  COL --> RXF: "Missing or tampered RXSWIN"
  NOM --> SRV: "Trend crosses service threshold"
  SRV --> NOM: "Service reset and trend nominal"
  NOM --> RXF: "RXSWIN register inconsistency detected"
  RXF --> NOM: "Signed CSMS register restored and verified"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `HealthHistory_IF`, `RxswinRegister_IF`, `Odometer_IF`, `HsmTag_IF`. Outputs: `ServiceSchedule_IF`, `UpdateReadiness_IF`, `DemReport_IF`, `SecurityEvent_IF`. |
| Scheduling | Periodic checkpoint + on-change RXSWIN event, WCET <= 20 ms *(illustrative)*. |
| Calibration | Trend window, service thresholds, RXSWIN register schema *(pending OEM CSMS/SUMS and fleet policy)*. |
| Failure modes | Missing dedicated RXSWIN, tampered register, history ring CRC fault, odometer rollback, trend false positive. |
| DTC / UDS | Symbolic `SY_VHM_RXSWIN_MISMATCH`, `SY_VHM_HIST_CRC` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`; SEv to `ECU-SY-SEC`. |
| SWE.3 / SWE.4 guards | Monotone odometer check, CRC-checked history ring, exact per-approval RXSWIN presence check, default noncompliant on unknown approval. |

---

## 7. Failure Modes, Diagnostics and Safety-Security Cross-Check

| Failure mode | Detection | Safe / security state | ASIL / FTTI *(illustrative)* | DTC / UDS | Trace |
|---|---|---|---|---|---|
| Corrupt or stale health source | E2E CRC/counter/DataID and freshness window | Quarantine source; defer-campaign verdict; safety plane unchanged | ASIL-B · <= 100 ms | `SY_VHM_SOURCE_CRC`, `SY_VHM_CACHE_STALE` *(illustrative)*, `0x19` | `REQ-VHM-SAFE-002` |
| VHM/HPC restart or heartbeat loss | HPC supervisor and ZCU cache status | ZCU local health retained; OTA campaign deferred; no actuator effect | ASIL-B(D) · <= 60 ms | `SY_VHM_CACHE_STALE` *(illustrative)*, `0x19` | `REQ-VHM-SAFE-001` |
| HSM signing fault or revoked upload cert | Handle verdict and PKI revocation status | Withhold signed report; queue store-and-forward; SEv to `ECU-SY-SOC` | SEC · P2 | `SY_VHM_SIGN_FAIL` *(illustrative)*, `0x19` | `REQ-VHM-SEC-001` |
| Unauthenticated health DID readout | `0x29`/`0x27` auth gate in `ECU-SY-DCM` | NRC `0x33`/`0x34`; no fleet topology disclosure | SEC · P2 | `SY_VHM_AUTH_DENY` *(illustrative)*, `0x19` | `REQ-VHM-DIAG-002` |
| RXSWIN missing or manipulated | Per-approval register check and integrity tag | Block update readiness; report `SY_VHM_RXSWIN_MISMATCH` and SEv | SEC · P2 | `SY_VHM_RXSWIN_MISMATCH` *(illustrative)*, `0x19` | `REQ-VHM-SEC-003` |
| Latent thermal/12 V degradation without DTC | SOTIF degradation trend and saturation guard | Degraded verdict and service alert; OTA deferred if outside band | QM / ASIL-B · P2 | Symbolic health alert *(illustrative)* | `REQ-VHM-SAFE-003`, ISO 21448:2022 |

**Cross-ECU contract:** `ECU-SY-VHM` consumes integrity-checked snapshots from `ECU-SY-DEM`, read-only latch digests from `ECU-SY-EDR`, RXSWIN status from `ECU-SY-PKI` and signing handles from `ECU-SY-HSM`; it supplies a fail-safe health precondition verdict to `ECU-SY-OTA`, publishes signed SOME/IP/DDS health reports, exposes a secured DID via `ECU-SY-DCM`, and hands off cloud uploads to `ECU-SY-SOC`. It never writes safety-plane state or asserts actuator outputs.

---

## 8. Variant and Calibration Ledger

| Calibration item | `VAR-CEV-001` | `VAR-PSUV-001` | `VAR-CVAN-001` | Status |
|---|---|---|---|---|
| Degradation weights and bands *(illustrative)* | Basic thermal/12 V/DTC | Full predictive trend model | Uptime and RXSWIN emphasis | Pending OEM HARA/SOTIF and fleet validation |
| Report cadence and ring size *(illustrative)* | 1 s in-vehicle / 4 MiB ring | 1 s / 4 MiB ring | 1 s / 8 MiB fleet ring | Open |
| OTA health gate thresholds | Battery/thermal floor pending | Battery/thermal floor pending | Battery/thermal plus RXSWIN gate | Pending UN R156 01-series calibration |
| RXSWIN register scope | Type approvals present | Type approvals present | Full registered 01-series approvals | Pending CSMS/SUMS register |
| Health DID and DFC numeric map | Symbolic only | Symbolic only | Symbolic only | Pending diagnostics authority |

---

## Reality Cross-Check

- **Catalogue provenance and deployment reality:** `ECU-SY-VHM` is the one `USER-58` entry in this D8 batch (canonical catalogue line: `ECU-SY-VHM | Vehicle Health Monitoring ECU | USER-58 | HPC-CENTRAL | HPC partition | SOME/IP, DDS, cloud TLS | QM / ASIL-B | HPC`), whereas `ECU-SY-HSM`, `ECU-SY-DCM` and `ECU-SY-DEM` are `DERIVED` shared functions (`https://github.com/AutoEngResearch/AutoEngResearch` catalogue baseline: [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md)); VHM is a virtualised HPC function fed by distributed Dem/EDR/ZCU caches, not a standalone physical box.
- **Regulatory grounding:** UN R156 01 series (in force 2026-06-04) inserts `7.1.1.3` requiring a dedicated RXSWIN for every UN Regulation X type approval whose approval-relevant software is updated, `7.1.4` forbidding software updates to registered 01-series vehicles without an assigned RXSWIN, and `7.2.1.2` requiring RXSWIN readability via OBD/DoIP; ISO 24089:2023 (+ Amd 1:2024) addresses software update engineering without prescribing specific technologies (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, `https://www.iso.org/standard/77796.html`, referenced from D8 web-evidence, accessed 2026-12-26). UN R155 [2025/5] Annex 5 threats 20.5/21.1 motivate integrity-protected health and forensic evidence (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, accessed 2026-12-26).
- **Middleware and diagnostic reality:** AUTOSAR CP Dem R25-11 provides debounce, event-to-DTC mapping, freeze frame, aging and NvM persistence; VHM is a consumer of those matured snapshots and of EDR latch digests, with health DID exposure through `ECU-SY-DCM` under ISO 14229-1:2026 `0x29` Authentication preferred over `0x27` (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.iso.org/standard/87962.html`, accessed 2026-12-26).
- **Contradictions and open calibration:** the 01c catalogue assigns `QM / ASIL-B` without an OEM HARA; ISO 26262-9:2018 Table 1 permits decomposition of safety **requirements**, never the safety goal, and hardware metric targets remain at the parent ASIL — hence `ASIL-B(D)` markings here are illustrative pending HARA/DFA. ISO 21448:2022 SOTIF applies to latent degradation affecting intended function without a single fault; no universal degradation-index formula or threshold exists in public standards, so all bands and weights are *(illustrative)*.
- **Unresolved gaps:** RXSWIN-to-approval register contents, health DID/RID numeric allocation, fleet report schema, HPC/ZCU cache failover timing, CSMS/SUMS evidence, SOTIF validation of latent degradation and power/CPU budgets remain open.

- **Vehicle-level failure-point handoff (`VLP-015`, `VLP-028` (P1-5)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), RXSWIN health compliance summary and variant-frozen timing / RXSWIN manifests must be auditable per approval so mismatched calibration cannot ship across `VAR-*` *(residual vehicle-level proof item)*.
## References

1. UN Regulation No. 155 [2025/5] — consolidated CSMS and vehicle cybersecurity regulation, Annex 5 threats 20.5 and 21.1, post-production monitoring — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
2. UNECE proposal ECE/TRANS/WP.29/2025/142 — 01 series amendments to UN Regulation No. 156 (RXSWIN `7.1.1.3`, `7.1.4`, `7.2.1.2`, in force 2026-06-04) — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
3. UNECE UN Regulation No. 156 — Software update and software update management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
4. ISO 24089:2023 (+ Amd 1:2024) — Road vehicles, software update engineering — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
5. AUTOSAR CP R25-11 — Specification of Diagnostic Event Manager — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
6. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer, Edition 4 (`0x19`, `0x22`, `0x27`, `0x29`) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
7. UDS SecurityAccess (`0x27`) vs Authentication (`0x29`) — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
8. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. ISO 26262-9:2018 — ASIL decomposition Table 1 and dependent failure analysis — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
10. ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF) — <https://www.iso.org/standard/77490.html> — accessed 2026-12-26.
11. ITU-T X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments — <https://www.itu.int/epublications/en/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
12. AUTOSAR AP R26-11 — Specification of Vehicle Update and Configuration Management (V-UCM campaign and RXSWIN context) — <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
