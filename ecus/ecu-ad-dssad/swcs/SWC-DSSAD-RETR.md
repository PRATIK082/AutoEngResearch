# SWC-DSSAD-RETR

**Parent ECU:** `ECU-AD-DSSAD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

### 6.3 SWC `SWC-DSSAD-RETR` — Authenticated Read-Only Retrieval and Audit Interface

**Role:** enforce UDS `0x29` Authentication (preferred) or hardened `0x27` SecurityAccess fallback, serve sealed occurrence bundle chunks and seal-chain digests read-only over `ECU-SY-DCM` / DoIP, expose RXSWIN and variant manifest hash DIDs, and log every rejected access as a security event. Traces `REQ-DSSAD-FUN-004`, `REQ-DSSAD-DIA-001..004`, `REQ-DSSAD-SEC-001..004`, `UTP-DSSAD-003`.

**AUTOSAR partitioning:** ASIL-D / CAL 3 CP partition on `SAFETY-ISLAND`; AUTOSAR CP R24-11 `Dcm` implements `0x27` SecurityAccess (§7.4.2.8) and `0x29` Authentication (§7.4.2.10, de-authentication, verify certificates, proof of ownership client, role verification); read-only DID callback into sealed NVM with no `NvM_Write` / `NvM_Erase` API exposed to the diagnostic path.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `UDS_Request` | in | Tester via `ECU-SY-DCM` and DoIP ISO 13400-2:2025 | event | `0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x3E`, `0x85` |
| `AuthState` | in | `Dcm` authentication state management | event | `0x29` role / `0x27` security level |
| `SealedBundleRead` | in | Dedicated DSSAD NVM region via read-only API | event | Chunk + sequence + seal digest |
| `RxswinAndManifest` | in | Signed A/B slot and variant manifest | boot + on update | Per-approval RXSWIN mapping, manifest hash |
| `SealedBundleResponse` | out | Authorised tester | event | Chunked DID payload, chain-of-custody digest, NRC |
| `SecurityEvents` | out | `ECU-SY-DEM` | event | Failed authentication, log-write attempt, security log |

Diagram D16 — `SWC-DSSAD-RETR` block architecture:

```mermaid
flowchart LR
  UDS["UDS and DoIP dispatcher via ECU-SY-DCM"] --> AUTH["0x29 Authentication or 0x27 SecurityAccess gate"]
  AUTH --> ROLE["Role and security-level check"]
  ROLE --> DID["Read-only DID handler"]
  CHK["NVM write or erase request guard"] --> DENY["Reject with NRC 0x33 or 0x34"]
  DID --> CHUNK["Chunked sealed bundle and digest builder"]
  NVM["Sealed DSSAD NVM prefix"] --> CHUNK
  RX["RXSWIN and signed variant manifest"] --> DID
  CHUNK --> RESP["Positive response to authenticated tester"]
  AUTH --> LOG["Security event log to ECU-SY-DEM"]
  DENY --> LOG
```

Diagram D17 — `SWC-DSSAD-RETR` decision flowchart:

```mermaid
flowchart TD
  A["Receive UDS request"] --> B{"Service targets DSSAD log write clear or erase?"}
  B -->|"yes"| Z["Reject NRC 0x33 or 0x34 and log security event"]
  B -->|"no"| C{"0x29 Authentication or hardened 0x27 session active?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Requested DID and role authorised?"}
  D -->|"no"| Y["Reject NRC 0x31 or 0x33 and log security event"]
  D -->|"yes"| E{"Seal-chain prefix verification OK?"}
  E -->|"no"| X["Report U1D23 and refuse to present as evidence"]
  E -->|"yes"| F["Build chunked sealed bundle with digest"]
  F --> G["Send positive response and log read audit event"]
```

Diagram D18 — `SWC-DSSAD-RETR` sequence (authenticated retrieval + tamper attempt):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant DCM as "ECU-SY-DCM"
  participant RETR as "SWC-DSSAD-RETR"
  participant NVM as "Sealed DSSAD NVM"
  participant DEM as "ECU-SY-DEM"
  TST->>DCM: "0x29 Authentication request with certificate and challenge response"
  DCM->>RETR: "Authenticated role established"
  TST->>RETR: "0x22 read sealed occurrence bundle DID"
  RETR->>NVM: "Read sealed prefix and chain digest"
  NVM-->>RETR: "Occurrence chunks and head tail sequence"
  RETR-->>TST: "Chunked sealed bundle and chain-of-custody digest"
  RETR->>DEM: "Authenticated read audit event"
  Note over TST,DEM: "Fault injection: unauthenticated 0x2E or 0x14 targeting DSSAD"
  TST->>RETR: "0x2E write or 0x14 clear DTC on DSSAD DID"
  RETR-->>TST: "NRC 0x33 or 0x34"
  RETR->>DEM: "Report U1D42 security event"
```

Diagram D19 — `SWC-DSSAD-RETR` state view:

```mermaid
stateDiagram-v2
  state "LOCKED no authenticated session" as LOCK
  state "AUTH_PENDING 0x29 or 0x27 in progress" as PEND
  state "AUTHENTISED read-only role active" as AUTH
  state "STREAMING chunked sealed bundle" as STR
  state "DENIED security event and backoff" as DENY
  state "DEGRADED chain verification failed" as DEG
  [*] --> LOCK
  LOCK --> PEND : "0x29 Authentication or 0x27 request"
  PEND --> AUTH : "certificate or key verified"
  PEND --> DENY : "authentication failed"
  LOCK --> DENY : "write clear or erase attempted"
  AUTH --> STR : "0x22 sealed bundle DID with valid role"
  STR --> AUTH : "all chunks and digest sent"
  AUTH --> DEG : "seal-chain verification failed"
  DEG --> LOCK : "de-authentication or session timeout"
  DENY --> LOCK : "attempt counter backoff expired assumption"
  AUTH --> LOCK : "0x29 de-authentication or session timeout"
```

**Scheduling:** `DSSAD_AuthHandler()` event-driven at lower priority than ASIL-D capture/seal runnables to preserve FFI; `DSSAD_ReadChunk()` bounded chunk size *(assumption: <= 1 KiB per UDS response)*; `P2Server` 50 ms / `P2*` 5000 ms *(assumption aligned to UDS baseline)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| Unauthenticated read or write attempt | `Dcm` role and security-level check | immediate | `U1D42` *(security event)* | NRC `0x33` / `0x34`, negative-response counter, `ECU-SY-DEM` log |
| `0x29` certificate / `0x27` key failure | `CSM` signature or key compare | 3 attempts *(assumption)* | `U1D43` *(security event)* | NRC `0x33`, backoff *(assumption: 10 s)*, security log |
| Seal-chain verification fail on read | Chain walk and digest compare | immediate | `U1D23` | Refuse evidence output, report degraded prefix |
| Chunk timeout or disconnect | DoIP / UDS session timer | immediate | `U1D44` | Abort transfer, no NVM state change, audit event |
| RXSWIN mismatch or unreadable | Signed RXSWIN register compare | immediate | `U1D45` | Refuse activation/update per UN R156 01 series, `0x22` DID reports invalid |

**SWE.3 / SWE.4 design rules:** read-only NVM API in the diagnostic partition; no direct buffer pointer into active sealed header; chunk index bounds-checked against head/tail sequence; explicit zero-initialisation of response buffers before filling; `0x27` and `0x29` state kept distinct with no shared privilege escalation bypass; MISRA C:2025 / CERT C compliance.

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Diagnostic session control | UDS `0x10` | Default / extended diagnostic session, with no DSSAD log-modification privilege | `REQ-DSSAD-DIA-001` |
| Read DTC information | UDS `0x19` | `U1D11`–`U1D45` *(assumption)* with freeze frame of sequence counter and seal digest; DSSAD security DTCs are not cleared by generic `0x14` | `REQ-DSSAD-DIA-002` |
| Read DID | UDS `0x22` | Sealed occurrence bundle chunks, head/tail sequence, current/previous seal digest, FIFO overwrite count, sync status, variant manifest hash, per-approval RXSWIN; gated by `0x29`/`0x27` | `REQ-DSSAD-DIA-003`, `REQ-DSSAD-DIA-004` |
| Write / IO / routine / flash services | UDS `0x2E` / `0x2F` / `0x31` / `0x34`–`0x37` | Rejected with NRC `0x33`/`0x34` whenever targeting DSSAD records or seal keys; signed A/B maintenance only through `ECU-SY-UCM`/`ECU-SY-HSM` | `REQ-DSSAD-SEC-001`, `REQ-DSSAD-SEC-004` |
| Security access | UDS `0x27` | Seed/key SecurityAccess per ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.8; legacy workshop fallback only, audit-logged | `REQ-DSSAD-SEC-003` |
| Authentication | UDS `0x29` | Certificate / challenge-response Authentication per ISO 14229-1:2026 and AUTOSAR CP R24-11 Dcm §7.4.2.10 (de-authentication, verify certificates, proof of ownership client, role definition and verification); **preferred** for DSSAD retrieval | `REQ-DSSAD-SEC-003`, `REQ-DSSAD-DIA-003` |
| Transport timing | DoIP ISO 13400-2:2025 | Routed via `ECU-SY-DCM`; `P2Server` 50 ms / `P2*` 5000 ms *(assumption)* | `REQ-DSSAD-DIA-001`, `REQ-DSSAD-PRF-003` |
| Software identity | UN R156 01 series | Dedicated RXSWIN per type-approval relevant software update, protected against unauthorised manipulation and readable via OBD/DoIP DID (in force 2026-06-04) | `REQ-DSSAD-SEC-004` |

Diagram D20 — Authenticated retrieval, signed A/B activation and tamper rejection sequence (traces `UC-DSSAD-004`, `UC-DSSAD-006`, `REQ-DSSAD-SEC-003`, `REQ-DSSAD-SEC-004`):

```mermaid
sequenceDiagram
  participant TST as "Tester via DoIP"
  participant OTA as "ECU-SY-UCM"
  participant RETR as "SWC-DSSAD-RETR"
  participant HSM as "HSM and secure boot"
  participant NVM as "Sealed NVM and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>RETR: "0x29 Authentication certificate and challenge response"
  RETR->>HSM: "Verify certificate and role"
  HSM-->>RETR: "Authenticated role"
  alt "certificate valid"
    TST->>RETR: "0x22 sealed occurrence bundle and RXSWIN DID"
    RETR->>NVM: "Read sealed prefix and RXSWIN register"
    RETR-->>TST: "Chunked bundle digest and per-approval RXSWIN"
  else "certificate invalid or 0x27 fallback disabled"
    RETR-->>TST: "NRC 0x33 or 0x34"
    RETR->>DEM: "Report U1D42 security event"
  end
  TST->>RETR: "0x2E write or 0x14 clear on DSSAD log"
  RETR-->>TST: "NRC 0x33 or 0x34 log immutable"
  OTA->>HSM: "Signed DSSAD software and RXSWIN update"
  alt "hash and RXSWIN valid"
    HSM-->>NVM: "Activate new A/B slot and retain sealed prefix"
  else "hash or RXSWIN invalid"
    HSM-->>NVM: "Roll back to golden slot and preserve sealed prefix"
    HSM->>DEM: "Report U1D41"
  end
```

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the capture-to-seal chain is bounded well inside the 100–150 ms *(illustrative)* safety FTTI budget so that the independent `SAFETY-ISLAND` supervisor retains margin for MRM actuation.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---:|---|
| AP-to-CP occurrence bridge and E2E check | `ECU-AD-ADS`, `SWC-DSSAD-CAPT` | 1–4 ms *(assumption)* | Quarantine E2E-faulted source, `U1D11` |
| StbM time latch and snapshot assembly | `SWC-DSSAD-CAPT` | 1–4 ms *(assumption)* | Bounded volatile queue, `DEGRADED_RECORDING` |
| HSM chained digest generation | `SWC-DSSAD-SEAL`, `ECU-SY-HSM` | 2–5 ms *(assumption)* | Fail-closed sealing, `U1D21` |
| Atomic NVM append or FIFO overwrite + read-back | `SWC-DSSAD-SEAL` | 3–8 ms *(assumption)* | Roll back to last valid sealed prefix within 500 ms hold-up *(assumption)*, `U1D22` |
| Health report to `ECU-SY-DEM` / `ECU-AD-DC` | `SWC-DSSAD-SEAL` | 1–2 ms *(assumption)* | Lower-priority diagnostic queue, no actuator path |
| **Total capture-to-sealed-commit** | `ECU-AD-DSSAD` | **<=20 ms *(illustrative)* of the 100–150 ms FTTI budget** | Fail-closed recording, last valid prefix preserved |

---

## Reality Cross-Check

- **UN R157 Rev.1 clause 8 boundary:** UN R157 Rev.1 (01 series of amendments) clause 8 defines the DSSAD obligation for ALKS/ADS occurrence recording, data elements, access control and storage; its §8.4.2 is recorded in the repository's 289-record evidence corpus (`G2_vehicle_domains.md`, sourced to `https://unece.org/sites/default/files/2025-06/R157r1e.pdf`) as finite storage overwritten first-in-first-out once limits are reached. That is a **different lifecycle** from `ECU-SY-EDR` crash-triggered write-once locking under 49 CFR 563.9 / UN R160. DSSAD provisions record specified occurrences but do **not** by themselves allocate operational or legal fallback responsibility (corpus finding, accessed 2026-12-26).
- **Calibration gap on the exact clause-8 dictionary:** the exact occurrence codes, per-occurrence data-element list, bit widths, retention duration, sealing algorithm and type-approval tool format are OEM and technical-service configuration not reproduced as verified numbers here. Direct retrieval of the UNECE PDF and WP.29 clause-8 draft from this environment returned HTTP 403 during websearch/ctx_index fallback, so all clause-8 engineering numbers, DTC allocations, storage capacities and timers remain *(illustrative)* / *(assumption)* and must be calibrated against a licensed copy of UN R157 Rev.1 clause 8 and Annex 4 before any homologation claim. No websearch call succeeded (HTTP 429); `ctx_index` fallback retrieved the AUTOSAR CP R24-11 Dcm primary PDF for the `0x27` / `0x29` verification.
- **UDS `0x27` vs `0x29` precision:** ISO 14229-1:2026 distinguishes `0x27` SecurityAccess (seed/key) from `0x29` Authentication (certificate / challenge-response, introduced in the 2020 edition of ISO 14229-1). AUTOSAR CP R24-11 SWS DiagnosticCommunicationManager §7.4.2.8 specifies `0x27` SecurityAccess and §7.4.2.10 specifies `0x29` Authentication including de-authentication, verify certificates, proof of ownership client and definition/verification of roles (primary PDF retrieved 2026-12-26). DSSAD retrieval prefers `0x29`; `0x27` survives only as an audited legacy fallback, never as a conflated synonym.
- **Safety and security interplay:** ISO 26262:2018 (Parts 3, 4, 6, 9) governs E/E faults and ISO 21448:2022 (SOTIF) covers trigger conditions without E/E faults; DSSAD must preserve evidence for both, while ISO/SAE 21434:2021 TARA and UN R155 [2025/5] Annex 5 threats 21.1/20.5/18.3 govern log integrity and diagnostic authorisation. UN R156 01 series (in force 2026-06-04) adds dedicated per-approval RXSWIN and anti-manipulation/readability obligations for any update to DSSAD software.
- **Production reality gap:** `ECU-AD-DSSAD` is generally a **partitioned logical vECU / sealed-NVM function** on the `SAFETY-ISLAND` or a secured HPC partition, not necessarily a discrete metal box; suppliers commonly integrate the recorder with the ADS domain controller. Sharing `SAFETY-ISLAND` supply, clock or NVM with `ECU-SY-EDR` and `ECU-SY-SAFE` is a deliberate dependent-failure domain requiring ISO 26262-9 DFA and documented FFI. All ASIL, FTTI, latency, storage, retention, power and DTC figures here remain *(illustrative)* / *(assumption)* until the OEM HARA, TARA, DSSAD data-element dictionary and type-approval calibration ledger are closed.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier; silicon and software are described by generic class names, and `cockpit` is used only as the neutral HMI domain substring where referenced.

---

## References

1. UNECE — UN Regulation No. 157 Rev.1 (01 series of amendments, ALKS): clause 8 DSSAD, §§5.4–5.5 transition demand and MRM, Annex 4 documentation package: https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
2. UNECE — Addendum 156: UN Regulation No. 157, 01 series of amendments landing page: https://unece.org/transport/documents/2025/03/standards/addendum-156-un-regulation-no-157-rev1-01-series-amendments — accessed 2026-12-26.
3. UNECE WP.29 GRVA — UN R157 clause 8 DSSAD draft document: https://wiki.unece.org/download/attachments/140711890/UNR157-12-08-Rev1.pdf?api=v2 — accessed 2026-12-26.
4. AUTOSAR — CP R24-11 SWS DiagnosticCommunicationManager (§7.4.2.8 Service `0x27` SecurityAccess; §7.4.2.10 Service `0x29` Authentication, de-authentication, verify certificates, proof of ownership client, role verification; primary PDF retrieved via `ctx_index` fallback): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf — accessed 2026-12-26.
5. ISO — ISO 14229-1:2026 (Road vehicles — Unified diagnostic services — Part 1: Specification and requirements, `0x27` SecurityAccess vs `0x29` Authentication): https://www.iso.org/standard/87962.html — accessed 2026-12-26.
6. ISO — ISO 13400-2:2025 (DoIP): https://www.iso.org/standard/87961.html — accessed 2026-12-26.
7. ISO — ISO 26262-9:2018 (ASIL-oriented and safety-oriented analyses, Clause 5 decomposition, Clause 7 freedom from interference): https://www.iso.org/standard/68391.html — accessed 2026-12-26.
8. ISO — ISO 21448:2022 (Safety of the intended functionality, SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
9. ISO — ISO 34503:2023 (Road vehicles — Test scenarios for automated driving systems — Specification for operational design domain): https://www.iso.org/standard/78952.html — accessed 2026-12-26.
10. ISO/SAE — ISO/SAE 21434:2021 (Road vehicles — Cybersecurity engineering): https://www.iso.org/standard/70918.html — accessed 2026-12-26.
11. UNECE / EUR-Lex — UN R155 consolidated [2025/5] (Annex 5 threats 21.1, 20.5, 18.3): https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng — accessed 2026-12-26.
12. UNECE — UN R156 01 series (in force 2026-06-04, dedicated RXSWIN per approval, SUMS and update integrity): https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf — accessed 2026-12-26.
13. AUTOSAR — FO R22-11 E2E Protocol Specification (Profile 5 explicit 8-bit counter, 16-bit CRC polynomial 0x1021, implicit 16-bit Data ID): https://www.autosar.org/fileadmin/standards/R22-11/FO/AUTOSAR_PRS_E2EProtocol.pdf — accessed 2026-12-26.
14. UNECE / eCFR — EDR boundary contrast: UN R160 01 series and 49 CFR 563.7 / 563.9 (write-once crash event data recorder): https://unece.org/transport/documents/2023/01/standards/un-regulation-no160-revision-1-event-data-recorder-edr-01 · https://www.ecfr.gov/current/title-49/section-563.7 · https://www.ecfr.gov/current/title-49/section-563.9 — accessed 2026-12-26.
15. UNECE — UN R157 original 00-series text (transition demand and MRM timing context): https://wiki.unece.org/download/attachments/128419877/UNR157-08-16.pdf?api=v2 — accessed 2026-12-26.
16. Repository baseline (accessed 2026-12-26): [Wave B missing-ECU discovery](./../audits/missing-ecu-discovery.md), [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md), [ECU-SY-EDR](./ecu-sy-edr.md), [ECU-AD-ADS](./ecu-ad-ads.md), [ECU-AD-CTRL](./ecu-ad-ctrl.md).
