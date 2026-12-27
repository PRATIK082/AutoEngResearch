# SWC-OTA-SECIF

**Parent ECU:** `ECU-SY-OTA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-ota.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-ota.md).

### 6.4 `SWC-OTA-SECIF` — HSM Verification & Diagnostic Interface Adaptor

**Responsibility:** sole gateway to `ECU-SY-HSM` sign/verify, monotonic counter and certificate status APIs (private keys never exported) and to `ECU-SY-DCM` for UDS programming-session gating, `0x29` Authentication, DID/RID campaign status and security-event reporting.

**HSM and diagnostic programming sequence:**

```mermaid
sequenceDiagram
  participant TST as External tester
  participant DCM as ECU-SY-DCM
  participant SEC as SWC-OTA-SECIF
  participant HSM as ECU-SY-HSM
  participant PKI as ECU-SY-PKI
  participant CAMP as SWC-OTA-CAMP
  TST->>DCM: DoIP routing activation and UDS 0x10 0x02
  DCM->>SEC: Request programming gate check
  SEC->>HSM: Verify 0x29 Authentication challenge proof
  SEC->>PKI: Query certificate revocation status
  alt Auth pass and certificate valid
    SEC->>DCM: Standstill and voltage pass programming allowed
    DCM->>CAMP: Grant programming session with 0x28 and 0x85 02
    CAMP->>SEC: Verify staged package signature and counter
    SEC->>HSM: Verify package integrity tag and counter increment
    HSM-->>SEC: Verified and counter updated
    SEC-->>CAMP: Package release token
    DCM->>TST: Restore 0x85 01 and 0x28 01 on commit or rollback
  else Auth denied or certificate revoked
    DCM-->>TST: NRC 0x33 or 0x34
    SEC->>SEC: Emit timestamped security event
  end
```

Diagram 14 cites `UC-OTA-007`, `UC-OTA-008`, `REQ-OTA-DIAG-001`..`003`, `REQ-OTA-SEC-001`..`002`.

**Diagnostic authentication and session state machine:**

```mermaid
stateDiagram-v2
  [*] --> DEFAULT_SESSION
  DEFAULT_SESSION --> AUTH_PENDING: UDS 0x10 0x02 or 0x29 challenge
  AUTH_PENDING --> AUTHENTICATED: HSM proof pass and certificate valid
  AUTH_PENDING --> DENIED: Invalid proof or revoked certificate
  DENIED --> DEFAULT_SESSION: NRC 0x33 or 0x34 and security event
  AUTHENTICATED --> PROGRAMMING: Standstill and voltage gates pass
  AUTHENTICATED --> DEFAULT_SESSION: Gate fail with NRC 0x22
  PROGRAMMING --> SUSPENDED_COM: UDS 0x28 and 0x85 02 applied
  SUSPENDED_COM --> RESTORING: Commit or rollback complete
  RESTORING --> DEFAULT_SESSION: UDS 0x85 01 and 0x28 01 restored
  DEFAULT_SESSION --> DEFAULT_SESSION: P2 or S3 timeout
```

Diagram 15 cites `REQ-SY-DIAG-001`, `REQ-SY-DIAG-003`, `REQ-OTA-DIAG-001`, `REQ-OTA-IF-003`.

**Inputs / outputs, scheduling, calibration:**

| Interface | Name | Type / protection | Notes |
|---|---|---|---|
| Input | `SignVerifyReq`, `MonotonicCounterRead` | Internal HSM API | HSM key handles only; no private key export |
| Input | `AuthChallenge`, `AuthResponse`, `SessionLevel` | UDS `0x29` over `ECU-SY-DCM` | `0x27` legacy only where explicitly configured *(assumption)* |
| Output | `VerifyVerdict`, `CounterValue`, `SecurityEventRef`, `NrcCode` | `ara::com` / Dem / `ECU-SY-SOC` | Timestamped with StbM sync status |

- **Scheduling:** `CryptoVerify_Run` event-triggered with WCET *(illustrative: 30 ms for signature verification, HSM-dependent)*; `DcmAdapter_Run` event-triggered on UDS indication with P2/P2* budget *(illustrative: 50 ms / 5000 ms)*.
- **Calibration (all *(illustrative)* / *(assumption)*):** failed-auth lockout threshold 3 attempts *(illustrative)*; lockout duration 15 min *(illustrative)*; `0x29` certificate validity leeway 0 s *(assumption)*; security-event retention 180 days *(assumption)*; P2 timeout 50 ms and P2* 5000 ms *(illustrative)*.

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* / UDS |
|---|---|---|---|
| Private key extraction attempt or HSM error | HSM API error `SY_E_HSM` | Deny verification; lock privileged services; SOC alert | `U3012-87` *(illustrative)*; NRC `0x34` |
| Replay or revoked certificate | Counter regression / PKI revocation list | Reject package and session; increment failed-auth counter | `U3002-87` *(illustrative)*; NRC `0x33`/`0x34` |
| DoIP routing activation flood | Allowlist and rate limit | Token-bucket drop; safety allowlist untouched | Security event to `ECU-SY-SOC`; NRC `0x33` *(illustrative)* |
| Missing timestamp synchronisation | StbM sync status invalid | Buffer event with sync status flag; store-and-forward upload | Diagnostic DID *(illustrative: 0xF19B)* |

### 6.5 SWE.3 Module Contract and SWE.4 Code-Level Pattern (`MOD-OTA-001` / `MOD-OTA-002`)

**`MOD-OTA-001` module contract (campaign gate and atomic commit):**
- Ports: `ManifestSig`, `CertStatus`, `MonotonicCounter`, `PreconditionVector`, `RxswinValid`, `SlotHeader[A/B]`, `CommitFlagPos`, `CommitFlagInv`, `CommitCrc`, `DemEventRef`, `EdrLatchReq`.
- Internal data: static campaign FSM state, double-buffered commit record with CRC, monotonic counter shadow, static precondition bitmask, bounded chunk counter, dual-inverted commit invariant `CommitFlagPos == (uint32)~CommitFlagInv`.
- Return codes: `SY_OK`, `SY_E_SIG`, `SY_E_ROLLBACK`, `SY_E_CERT`, `SY_E_PRECOND`, `SY_E_RXSWIN`, `SY_E_CHUNK`, `SY_E_SLOT_CRC`, `SY_E_AUTH_DENIED`, `SY_E_TIMEOUT`. Every non-`SY_OK` path leaves the active slot untouched, restores `0x85 01` / `0x28 01` where a programming session was active, reports a Dem/DFC entry and emits a timestamped security event.

**`MOD-OTA-002` SWE.4 illustrative defensive guard (static allocation, bounded loops, dual-inverted commit, MISRA C:2025 / CERT C aligned):**

```c
/* SWE.4 illustrative ASIL-B(D) commit guard: static allocation, bounded loops */
#define OTA_SLOT_COUNT 2U
#define OTA_COMMIT_ASSERT 0xA5A55A5AU

typedef struct {
    uint32 commit_pos;
    uint32 commit_inv;
    uint32 commit_crc;
    uint32 counter_shadow;
    uint8  active_slot;
    uint8  precond_mask;
} OtaCommitState;

static OtaCommitState ota_state; /* explicit zero-init at boot */

uint8 Ota_CheckAndArmCommit(const OtaCommitRecord *rec, uint32 hsm_counter) {
    uint8 slot;
    uint8 crc_ok = 0U;

    if ((rec == NULL) || (hsm_counter <= ota_state.counter_shadow)) {
        return SY_E_ROLLBACK;
    }
    for (slot = 0U; slot < OTA_SLOT_COUNT; ++slot) {
        if (rec->slot_crc[slot] == Ota_Crc32Calc(&rec->slot_meta[slot])) {
            crc_ok = 1U;
        }
    }
    if ((crc_ok == 0U) ||
        (rec->commit_pos != (uint32)(~rec->commit_inv)) ||
        (rec->commit_pos != OTA_COMMIT_ASSERT)) {
        (void)Dem_ReportErrorStatus(OTA_DFC_SLOT_CRC, DEM_EVENT_STATUS_FAILED);
        (void)Edr_LatchRequest();
        return SY_E_SLOT_CRC;
    }
    ota_state.commit_pos = rec->commit_pos;
    ota_state.commit_inv = (uint32)(~OTA_COMMIT_ASSERT);
    ota_state.commit_crc = Ota_Crc32Calc(&ota_state.commit_pos);
    ota_state.counter_shadow = hsm_counter;
    ota_state.active_slot = rec->inactive_slot;
    return SY_OK;
}
```

Code-level rules: no dynamic allocation; bounded `for` loops over compile-time constant `OTA_SLOT_COUNT`; explicit initialisation; CRC and HSM monotonic counter verified before any flash erase or commit; dual-inverted storage checked before state transition; no security-plane crypto call inside the safety-plane abort path; no direct actuator output; unit verification `UTP-OTA-002`.

---

## 7. Cross-Cutting Matrix: FFI, Diagnostics and Calibration Ledger

| Concern | Control | Verification | Trace |
|---|---|---|---|
| Freedom from interference | No actuator path from update plane; independent supply/clock on `ECU-SY-SAFE`; E2E + SecOC on heartbeat; no safety-plane writes | `STP-OTA-003`, `ITP-OTA-004` | `REQ-OTA-SAFE-002`, `REQ-SY-SAFE-004` |
| Anti-rollback and downgrade protection | HSM monotonic counters plus UCM downgrade protection `[SWS_UCM_00103]`; out-of-band cluster update excluded by configuration policy | `ATP-OTA-001`, `ITP-OTA-003` | `REQ-OTA-SEC-001`, `REQ-OTA-CFG-002` |
| RXSWIN integrity | Dedicated RXSWIN per affected Regulation No. X; protected on vehicle; auditable manufacturer register; only affected RXSWINs change | `ATP-OTA-006` | `REQ-OTA-SEC-003`, `REQ-OTA-CFG-002` |
| Diagnostic restoration | `0x10 0x02` -> `0x28` / `0x85 02` -> commit or rollback -> `0x85 01` / `0x28 01`; safety-relevant fault reporting never suppressed | `ATP-OTA-005` | `REQ-OTA-DIAG-001`, `REQ-SY-DIAG-003` |
| Power-fail atomicity | CRC-checked double-buffered commit record and dual-inverted flags; known-good slot fallback | `ITP-OTA-005` | `REQ-OTA-ENV-002`, `REQ-OTA-SAFE-003` |
| Open calibration ledger | SoC floor, ambient window, retry cadence, boot window, A/B margin, heartbeat FTTI, DTC numbering, freeze-frame content, SIEM schema, HSM family and key-rotation interval | Pending OEM CSMS/SUMS and HARA/TARA freeze | `REQ-OTA-CFG-003`; all figures *(illustrative)* or *(assumption)* |

---

## Reality Cross-Check

- **UN R156 and the 01 series of amendments:** UN R156 requires a certified Software Update Management System (SUMS), secure and safe update execution, user information before and after an update (Annex 1 item 9.4.2), and protection of RXSWIN against unauthorised manipulation (01 series Annex 1 item 9.3.2). The 01 series inserts paragraph 7.1.1.3 requiring a dedicated RXSWIN for every Regulation No. X type approval affected by a software update, and paragraph 7.1.4 forbidding updates to registered 01-series vehicles unless every assessed approval has an RXSWIN ([ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf), accessed 2026-12-26). The depositary notification confirms the amendments became binding as of 4 June 2026 ([C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf), accessed 2026-12-26); transitional provisions in paragraph 13 set 1 September 2028 and 1 September 2030 milestones. The 2026 interpretation guidance clarifies that RXSWIN information is stored at the manufacturer, that only affected RXSWINs change, and that ISO 24089:2023 is supportive rather than mandatory ([ECE/TRANS/WP.29/2026/46](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf), accessed 2026-12-26). `SWC-OTA-RBSUP` therefore performs compatibility verification against a signed RXSWIN record rather than assuming an on-vehicle RXSWIN is universally mandated.
- **ISO 24089:2023 (+ Amd 1:2024):** specifies software update engineering requirements and recommendations at organisational and project level for vehicles, vehicle systems, ECUs, infrastructure and the assembly/deployment of update packages; it does not prescribe specific technologies ([ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-26). This explains why `ECU-SY-OTA` carries campaign policy, compatibility and evidence artifacts in addition to transport security.
- **AUTOSAR AP R24-11 UCM:** the UCM functional cluster is responsible for version reporting, receiving and buffering updates, resource checks, installation, outcome validation and rollback, exposing its functionality via `ara::com` service interfaces ([SWS UCM](https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-26). Its documented limitations are decisive: UCM does **not** initiate the update process, does **not** manage the backend download, does **not** expose diagnostic services, and does **not** enforce authentication, access control, confidentiality or DoS protection; it also cannot protect against downgrading if alternative update paths exist. Thus treating `ECU-SY-OTA` as "UCM Master" means the orchestrator/Campaign layer supplies those missing controls, while ARA-UCM supplies Preparation/Activation/Cleanup phases, `RequestUpdateSession` with State Management, `RevertProcessedSwPackages` (pre-activation) versus `Rollback` (post-activation), and R24-11 `Suspend`/`Resume`.
- **ISO/SAE 21434:2021:** provides technology-agnostic cybersecurity risk management across concept, product development, production, operations and maintenance (including updates) and decommissioning, with TARA methods in Clause 15 and a normative reference to ISO 26262-3:2018; it is complementary to functional safety rather than a substitute ([ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), accessed 2026-12-26). The standard entered systematic review in 2026 with a revision in development, so TARA treatment decisions should be re-checked against the revision when published.
- **UDS / DoIP boundary:** `0x29` Authentication was added in ISO 14229-1:2020; DoIP ISO 13400-2:2025 defines **optional** TLS, so TLS activation on the diagnostic transport remains an explicit *(assumption)* at vehicle type level, consistent with D8 `REQ-SY-DIAG-002`.
- **Contradictions and unresolved gaps:** no single ECU or firewall rule is itself UN R156/R155 certified — approval applies to the vehicle type and manufacturer SUMS/CSMS. `ECU-SY-OTA` and `ECU-SY-UCM` are architectural functions on `HPC-CENTRAL` rather than necessarily discrete physical boxes. OEM HARA/TARA, SUMS certification evidence, HSM silicon selection, exact FTTI/WCET budgets, DTC allocation, EDR thresholds, RXSWIN register contents, A/B partition sizes, campaign power/SoC floor and SIEM event schema remain open; all numeric values in this dossier except standard-sourced citations are *(illustrative)* or *(assumption)*.
`ECU-SY-OTA` A/B activation, anti-rollback and campaign gates are anchored in `W6-003`, `W6-005`, `W6-006`, `W6-026`, `G3-017`, `G3-018` and `W4-016`.

## References

1. UNECE, *Proposal for a new 01 series of amendments to UN Regulation No. 156 (Software Update and Software Update Management System)*, ECE/TRANS/WP.29/2025/142 — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
2. United Nations Depositary, *C.N.237.2026.TREATIES-XI.B.16.156 — Amendments to UN Regulation No. 156 (entry into force 4 June 2026)* — <https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf> — accessed 2026-12-26.
3. UNECE, *Proposal for amendments to the Interpretation Document for UN Regulation No. 156*, ECE/TRANS/WP.29/2026/46 — <https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-46e.pdf> — accessed 2026-12-26.
4. UNECE, *UN Regulation No. 156 — Software update and software update management system* — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update> — accessed 2026-12-26.
5. ISO, *ISO 24089:2023 — Road vehicles — Software update engineering* (including Amd 1:2024) — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
6. AUTOSAR, *Specification of Update and Configuration Management*, AUTOSAR AP R24-11 — <https://autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
7. AUTOSAR, *Requirements on Update and Configuration Management*, AUTOSAR AP R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_RS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
8. ISO/SAE, *ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering* — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
9. ISO, *ISO 14229-1:2020 — Unified diagnostic services (UDS), application layer* — <https://www.iso.org/standard/72439.html> — accessed 2026-12-26.
10. AUTOSAR, *Classic and Adaptive Platform specifications (DCM, Dem, SecOC, UCM)* — <https://www.autosar.org/standards/> — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)
