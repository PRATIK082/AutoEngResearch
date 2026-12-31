# SWC-ZC-UPDATE: Zonal OTA Update Coordinator

**SWC ID:** SWC-ZC-UPDATE  
**ECU:** [ECU-ZONE-ZCU](../README.md)  
**Partition:** P3 Adaptive AUTOSAR (UCM, campaign handling, A/B management); uses the HSM, the flash bootloader and the power hold from [SWC-ZC-POWER](SWC-ZC-POWER.md) - see [architecture](../architecture.md)  
**Status:** Draft (working baseline for review, 2026-12-25)  
**Sources accessed:** 2026-12-25

## 1. Purpose and Responsibilities

SWC-ZC-UPDATE is the zone's **OTA update coordinator**: it receives update campaigns from the OEM backend through the central OTA master, checks that the vehicle and zone are in a safe update state, downloads the package into the inactive A/B bank, verifies signature and version through the HSM, activates the new bank atomically, confirms or rolls back after a trial boot, reports the result, and orchestrates updates of subordinate LIN/CAN ECUs in the zone. It is built around AUTOSAR Adaptive Update and Configuration Management (UCM) and the Classic flash bootloader mechanism ([AUTOSAR AP UCM R25-11](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf), accessed 2026-12-25; [AUTOSAR CP FOTA explanation R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf), accessed 2026-12-25), in the regulatory context of UNECE R156 and ISO 24089 ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

**It does:** parse and validate campaign metadata (campaign ID, target list, versions, dependencies, hash, signature); verify update preconditions (vehicle standstill, power mode, battery/charger, no active safety actuation, hardware/software compatibility); download and write package chunks to the inactive bank with per-chunk CRC, resumable committed offset and bounded retries; verify package authenticity, integrity, signer authorization and anti-rollback counter via the HSM; stage, activate via an atomic swap marker, run a trial boot with a bounded boot counter and roll back on failure; request a power hold from SWC-ZC-POWER during critical phases; report status and software identifiers (RXSWIN where required); update subordinate ECUs in dependency order; write an update audit log and forward security events to the security partition.

**It does not:** operate the OEM backend, campaign authoring or fleet targeting; own signing keys or the key lifecycle (HSM/security organisation); implement the low-level flash driver or bootloader (platform); perform the physical eFuse switching or sleep decision (SWC-ZC-POWER); route the update data on the bus (SWC-ZC-GATEWAY); verify the signature itself in software without HSM support as the root of trust.

**Safety and security relevance.** The update coordinator is QM software, but an update failure or an interrupted flash could remove safety functions or leave the zone inoperable; update preconditions, power-fail-safe bank handling and rollback are therefore required functions. Security is central: package authenticity, anti-rollback, authenticated campaigns and audit logging address ISO/SAE 21434 and UNECE R155/R156 risks (illustrative; no ASIL claim for the update coordinator itself). The safe state during an update is "normal body operation inhibited, all zone loads in their defined off state, previous valid software recoverable". Platform context: [OTA software update platform](../../../book/03-platform/ota/README.md), [HPC software stack - update and configuration management](../../../book/03-platform/hpc/hpc-software-stack.md), [body domain overview](../../../book/02-domains/body/README.md).

## 2. Ports and Interfaces

### Required Ports (inputs)

| Port | Interface / Data Type | Provider | Period / Event | Notes |
|---|---|---|---|---|
| P-UPD-01 | `IF-ZC-UPDATE-001` `UpdateCampaign` (campaign id, target software list, versions, package URI, size, hash, signature, dependencies, min version) | Central OTA master / OEM backend via authenticated Ethernet session | Event | Campaign assignment checked against the vehicle's campaign list; stale or replayed campaign rejected |
| P-UPD-02 | `IF-ZC-UPDATE-002` `UpdatePackageChunk` (offset, length, data, chunk CRC) | Central OTA master | Streaming per chunk | Bounded buffer; retried up to a configured limit |
| P-UPD-03 | `IF-ZC-UPDATE-004` `PreconditionState` (vehicle speed, standstill flag, gear/park brake where available, power mode, battery voltage/SoC, charger connected) | SWC-ZC-POWER, vehicle state via SWC-ZC-GATEWAY | 100 ms during campaign | Values older than 500 ms (illustrative) are treated as invalid |
| P-UPD-04 | `HsmVerifyResult` (hash result, signature valid, signer id, anti-rollback result) | HSM via crypto driver | Event | Root of trust; HSM unavailable blocks verification and activation |
| P-UPD-05 | `BankInfo` (active bank, inactive bank, versions, valid flags, boot attempt counter, swap marker) | Bootloader / NvM | Start-up and event | Bootloader is the final authority on which bank boots |
| P-UPD-06 | `IF-ZC-POWER-004` `ZonePowerMode`, `LoadShedLevel` | SWC-ZC-POWER | Event plus 100 ms cyclic | Power-mode change aborts before activation |
| P-UPD-07 | `UpdatePowerHoldAck` (hold granted, abort request) | SWC-ZC-POWER | Event | Abort request when battery approaches the low threshold |
| P-UPD-08 | `BackendAck` / campaign authorization | Central OTA master | Event | Freshness and campaign-id match |

### Provided Ports (outputs)

| Port | Interface / Data Type | Consumer | Period / Event | Notes |
|---|---|---|---|---|
| P-UPD-09 | `IF-ZC-UPDATE-005` `FlashWriteReq` (bank, offset, data, erase flag) | Bootloader / flash driver | Per chunk | Only the inactive bank can be addressed; active bank write attempts rejected |
| P-UPD-10 | `IF-ZC-UPDATE-005` `ActivationReq` (swap flag write, target bank) | Bootloader / NvM | Event | Single atomic marker; executed only in safe state |
| P-UPD-11 | `IF-ZC-UPDATE-003` `UpdateStatus` (state, progress, result, error code, active and previous version, RXSWIN) | Central OTA master / OEM backend; HMI via HPC | Event plus 1 s progress | Also readable via UDS DIDs |
| P-UPD-12 | `IF-ZC-UPDATE-006` `PowerModeHoldReq` (hold active, criticality, deadline) | SWC-ZC-POWER | Event plus 1 s renewal while active | Released when campaign ends or aborts |
| P-UPD-13 | `IF-ZC-UPDATE-007` `SubEcuUpdateReq` (target ECU, package chunk, activate/commit command) | SWC-ZC-GATEWAY, SWC-ZC-IO | Event per target/chunk | Routed to CAN FD (ISO-TP/bootloader) or LIN slaves via the LIN master |
| P-UPD-14 | `UpdateAuditRecord` (campaign id, versions, result, timestamps, failure reason, time status) | NvM update log, P4 security log | Event | Survives power loss and rollback |
| P-UPD-15 | `UpdateSecurityEvent` (verification failure, unauthorized campaign, rollback) | P4 security partition, Dem | Event | Logged and counted |

### Data Types

| Data type | Definition | Range / notes |
|---|---|---|
| `UpdateCampaign` | Campaign metadata | Campaign id, OEM version, target list, package URI, size in bytes, SHA-256 (illustrative), signature, dependencies, minimum version |
| `UpdatePackageChunk` | Package data block | Offset, length (bounded, illustrative 4-64 KB), data, CRC |
| `UpdateState` | Current update state | Idle, CampaignReceived, PreconditionCheck, Downloading, Verifying, Staged, Activating, TrialBoot, RollingBack, Completed, Failed |
| `PreconditionState` | Vehicle and zone conditions | Speed in km/h, standstill flag, zone power mode, battery voltage in V, SoC in percent, charger connected, validity flag |
| `HsmVerifyResult` | Verification outcome | Hash ok, signature valid, signer id, anti-rollback ok, reason code |
| `BankInfo` | A/B bank status | Active bank id, version, valid flag; inactive bank id, version, valid flag, staged flag; boot attempt counter; swap marker |
| `UpdateStatus` | Reported status | State, progress percent, result (completed, rejected, rolled back, partial), error code, active version, previous version, RXSWIN (if required) |

## 3. Internal Behaviour and State Machine

The update state machine is persisted in NvM at every state change. On restart after a power loss the coordinator resumes from the persisted state: `Downloading` resumes from the committed offset, `Staged` remains staged, and `Activating`/`TrialBoot` are resolved by the bootloader using the swap marker and boot attempt counter.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> CampaignReceived: campaign from OTA master
    CampaignReceived --> PreconditionCheck: metadata parsed and campaign authorized
    PreconditionCheck --> Idle: precondition failed or campaign rejected
    PreconditionCheck --> Downloading: precondition passed
    Downloading --> Verifying: all chunks received and CRC ok
    Downloading --> Idle: transfer aborted or timeout
    Downloading --> Downloading: resume from committed offset after reconnect
    Verifying --> Staged: signature, hash and anti-rollback valid
    Verifying --> Failed: signature or version invalid
    Staged --> Activating: activation requested in safe state
    Staged --> Idle: campaign cancelled or precondition lost
    Activating --> TrialBoot: swap marker written and reboot
    TrialBoot --> Completed: new image boot confirmed healthy
    TrialBoot --> RollingBack: boot counter exceeded limit
    RollingBack --> Failed: previous valid bank restored
    Completed --> Idle: result reported
    Failed --> Idle: fault recorded and reported
```

**Precondition thresholds (illustrative, set by the OEM):** vehicle speed 0 km/h and standstill confirmed; zone power mode RUN or service/update; battery SoC at least 50 percent or charger connected and voltage within the operating range; no active safety/actuator function and load-shed level NONE; package target list and hardware/software variant match; no other update active. The power hold keeps the zone awake and the loads in their defined off state during `Downloading`, `Verifying`, `Activating` and `TrialBoot`.

**Boot confirmation contract with the bootloader (illustrative):** the bootloader increments the boot attempt counter before starting a trial bank. The application marks the boot healthy only after the safety partition, Classic software, Ethernet communication and the update service are up. If the counter exceeds the limit (3 attempts, illustrative) or the watchdog expires before confirmation, the bootloader sets the swap marker back and boots the previous bank. Under UNECE R156 / ISO 24089 the vehicle must be able to restore the previous version or a safe state ([UNECE R156](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update); [ISO 24089:2023](https://www.iso.org/standard/77796.html), accessed 2026-12-25).

## 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant BE as OEM backend
    participant OTA as Central OTA master on HPC
    participant UPD as SWC-ZC-UPDATE
    participant HSM as HSM
    participant PWR as SWC-ZC-POWER
    participant BL as Bootloader and A/B flash
    OTA->>UPD: UpdateCampaign metadata
    UPD->>PWR: request precondition state
    PWR-->>UPD: speed zero, power mode OK, battery SoC OK
    UPD->>PWR: PowerModeHoldReq active
    loop each package chunk
        OTA->>UPD: UpdatePackageChunk
        UPD->>BL: FlashWriteReq to inactive bank
        BL-->>UPD: chunk committed
    end
    UPD->>HSM: verify hash, signature and anti-rollback version
    alt verification failed
        HSM-->>UPD: verification failed
        UPD->>BL: invalidate inactive bank
        UPD->>OTA: UpdateStatus rejected with reason
        UPD->>UPD: store security event and DTC
    else verification passed
        HSM-->>UPD: verification passed
        UPD->>BL: mark bank staged and write atomic swap marker
        BL->>BL: reboot into new bank in trial mode
        alt trial boot healthy and confirmed
            BL-->>UPD: boot confirmed, bank valid
            UPD->>OTA: UpdateStatus completed with new version
            OTA->>BE: campaign result reported
        else trial boot fails or watchdog expires
            BL->>BL: boot counter exceeded, rollback to previous bank
            UPD->>OTA: UpdateStatus rolled back, previous version active
        end
    end
    UPD->>PWR: release PowerModeHoldReq
```

## 5. Use Cases

| Use Case | Trigger | Main Flow | Postcondition |
|---|---|---|---|
| UC-ZC-UPDATE-001 Start and complete an OTA campaign update | Authenticated campaign from the central OTA master/OEM backend | Check preconditions, hold power, download to inactive bank, verify via HSM, stage, activate atomically, trial boot, confirm and report | New software active and reported; previous bank retained as fallback |
| UC-ZC-UPDATE-002 Reject an invalid or unauthorized update package | Campaign with bad signature, downgrade version, wrong target or replayed campaign id | Verify campaign authorization and package via HSM, reject, delete invalid image, log security event and report | Active bank unchanged; no activation; security event and DTC stored |
| UC-ZC-UPDATE-003 Recover from power loss or failed boot with rollback | Power loss during download/activation or trial boot failure | Resume download from committed offset, or bootloader rolls back after boot counter limit; report result | Valid software running (old or new); audit log intact; campaign status reported |
| UC-ZC-UPDATE-004 Update subordinate LIN/CAN ECUs in the zone | Campaign includes sub-ECU targets with dependencies | Sequence sub-ECU updates via gateway/LIN master after or before own update per dependency plan, track per-target results, report partial failure | Sub-ECUs updated or failed per target; zone controller activation consistent with dependency plan |

#### UC-ZC-UPDATE-001 - Start and complete an OTA campaign update

- **Actors:** Vehicle owner (accepts update via HMI where required), OEM backend, central OTA master, HSM, bootloader, SWC-ZC-POWER.
- **Goal:** The zone controller is updated to the new software version safely and the result is reported.
- **Preconditions:** Vehicle parked and at standstill, power mode permits update, battery/charger condition OK, no other update active, central OTA master authenticated.
- **Trigger:** Authenticated `UpdateCampaign` assigned to this vehicle and accepted for the zone controller.
- **Main success scenario:** (1) Parse metadata and check campaign authorization. (2) Check preconditions every 100 ms (illustrative). (3) Request power hold. (4) Download chunks to the inactive bank and commit offsets. (5) Verify hash, signature, anti-rollback via HSM. (6) Mark bank staged and write atomic swap marker. (7) Reboot, run trial boot, confirm health. (8) Report completed status and RXSWIN/version; release power hold.
- **Alternative A1 - vehicle not parked or battery low:** reject the campaign with the specific reason; no bank is modified; update may be retried when conditions are met.
- **Alternative A2 - network interruption during download:** resume from the last committed offset when the OTA master reconnects.
- **Fault F1 - signature invalid:** delete the invalid image, log security event and DTC, report rejected.
- **Fault F2 - trial boot failure:** bootloader rolls back to the previous bank; report rolled back; keep the failed bank marked invalid.
- **Postconditions:** Success: new version active, previous version retained, audit record stored. Failure: previous valid version active, report and DTC stored, audit record stored.
- **Linked requirements and scenarios:** REQ-ZC-UPDATE-001 to REQ-ZC-UPDATE-006, REQ-ZC-UPDATE-009; SCN-ZC-UPDATE-001.

#### UC-ZC-UPDATE-002 - Reject an invalid or unauthorized update package

- **Actors:** OEM backend, central OTA master, HSM, P4 security partition.
- **Goal:** No unauthenticated, tampered, incompatible or downgraded software is activated.
- **Preconditions:** Campaign received (valid or malicious); active bank valid.
- **Trigger:** Package or campaign with invalid signature, wrong signer, hash mismatch, wrong target variant, anti-rollback violation, stale/replayed campaign id or unauthorized source.
- **Main success scenario:** (1) Check campaign freshness and authorization against the vehicle campaign list. (2) Verify package hash and signature via HSM and check anti-rollback counter. (3) On any failure, reject the campaign, invalidate/delete the inactive image, log the security event and DTC, report the reason to the OTA master.
- **Alternative A1 - HSM unavailable:** refuse verification and activation (fail secure); report a temporary failure and retry later.
- **Fault F1 - tampered chunk during download:** chunk CRC fails; retries exhaust; package is discarded; security event logged.
- **Fault F2 - replay of a valid old campaign:** rejected because campaign id/freshness and anti-rollback version do not match.
- **Postconditions:** Active bank unchanged and still bootable; no activation; security event, DTC and status report stored.
- **Linked requirements and scenarios:** REQ-ZC-UPDATE-003, REQ-ZC-UPDATE-007, REQ-ZC-UPDATE-009; SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-007.

#### UC-ZC-UPDATE-003 - Recover from power loss or failed boot with rollback

- **Actors:** Bootloader, HSM, SWC-ZC-POWER, central OTA master.
- **Goal:** Any interruption leaves a valid software version running and the failure recorded.
- **Preconditions:** Campaign in `Downloading`, `Activating` or `TrialBoot`.
- **Trigger:** Power loss during erase, write or swap; watchdog expiry or missing boot confirmation; corrupted image that passes download CRC but fails to boot.
- **Main success scenario:** (1) On restart, bootloader reads swap marker and boot counter. (2) If the new bank is in trial mode and not confirmed, increment the counter and retry boot up to the limit. (3) Above the limit, clear the swap marker and boot the previous bank. (4) SWC-ZC-UPDATE reports the rollback and stores the audit record; the failed bank is marked invalid.
- **Alternative A1 - power loss during download:** on restart the active bank boots; the coordinator marks the inactive bank incomplete and resumes from the committed offset when the campaign resumes.
- **Fault F1 - power loss while writing the swap marker:** atomic marker write either completes or does not; bootloader always has one valid bank.
- **Fault F2 - power loss during rollback:** the previous bank is untouched; rollback repeats on the next boot.
- **Postconditions:** Valid software running; no bricked zone controller; audit log and report available.
- **Linked requirements and scenarios:** REQ-ZC-UPDATE-002, REQ-ZC-UPDATE-004, REQ-ZC-UPDATE-009; SCN-ZC-UPDATE-002, SCN-ZC-UPDATE-004, SCN-ZC-UPDATE-006.

#### UC-ZC-UPDATE-004 - Update subordinate LIN/CAN ECUs in the zone

- **Actors:** Central OTA master, SWC-ZC-GATEWAY (CAN FD routing), SWC-ZC-IO (LIN master), subordinate ECUs.
- **Goal:** Subordinate ECUs are updated consistently with the zone controller in the dependency order defined by the campaign.
- **Preconditions:** Zone controller update (if any) staged or completed per dependency plan, preconditions still valid, subordinate update route configured.
- **Trigger:** Campaign contains target list entries for subordinate ECUs.
- **Main success scenario:** (1) Read dependency order from the campaign. (2) For each target, stream package chunks through the gateway/LIN master to the target bootloader. (3) Track per-target state and retries. (4) Verify each target result and report aggregated status. (5) Activate own bank only when the dependency plan allows.
- **Alternative A1 - target not reachable or does not answer:** retry per policy, then mark that target failed and continue or stop per dependency plan.
- **Fault F1 - subordinate update fails mid-campaign:** partial failure reported with per-target results; zone controller activation deferred or skipped per dependency plan; retry available.
- **Fault F2 - power mode change during subordinate update:** abort before activation, report and resume later.
- **Postconditions:** Per-target results recorded; overall campaign result complete or partial; audit log updated.
- **Linked requirements and scenarios:** REQ-ZC-UPDATE-008, REQ-ZC-UPDATE-001; SCN-ZC-UPDATE-008.

## 6. Requirements

| ID | Title / Requirement | Rationale | ASIL | Source | Verification | Linked Scenarios | Status |
|---|---|---|---|---|---|---|---|
| REQ-ZC-UPDATE-001 | **Update precondition verification.** Before downloading or activating an update, the SWC shall verify that the vehicle is at standstill (0 km/h), the zone power mode permits update, battery SoC/voltage or charger state meets the configured threshold (illustrative: SoC at least 50 percent or charger connected), no safety or actuator function is active and the load-shed level is NONE, and the package matches the installed hardware/software variant; if any check fails, it shall reject the campaign without modifying either bank. | Safe update conditions (UNECE R156, ISO 24089); prevents bricking and unintended actuation during update. | QM | `REQ-BODY-SYS-030`; UNECE R156; ISO 24089:2023 | Test - HIL precondition matrix and rejection tests | SCN-ZC-UPDATE-001, SCN-ZC-UPDATE-005, SCN-BODY-SYS-030 | Draft |
| REQ-ZC-UPDATE-002 | **A/B bank download and staging.** The SWC shall write the update package only to the inactive A/B bank, verify each chunk (length, sequence, CRC), keep the active bank unmodified, support resuming an interrupted transfer from the last committed offset, and mark the inactive bank staged only after complete transfer and verification. | Power-fail-safe update; the active software always remains bootable. | QM | `REQ-BODY-SYS-030`; AUTOSAR AP UCM R25-11; AUTOSAR CP FOTA explanation R25-11 | Test - HIL interruption, resume and bank-integrity tests | SCN-ZC-UPDATE-001, SCN-ZC-UPDATE-002 | Draft |
| REQ-ZC-UPDATE-003 | **Authenticity, integrity and anti-rollback verification.** The SWC shall verify the package hash and signature against authorized OEM keys stored in the HSM, check the anti-rollback version counter and software/hardware compatibility before marking a bank staged; it shall reject and invalidate any package that fails verification and record a security event and DTC. | ISO/SAE 21434, UNECE R155/R156; prevents unauthorized or downgraded firmware. | QM | `REQ-BODY-SYS-030`, `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018`; ISO/SAE 21434:2021; UNECE R156; ISO 24089:2023; AUTOSAR FO Security Overview R24-11 | Test - tampered package, wrong key, downgrade and replay tests; Analysis - key provisioning review | SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-007 | Draft |
| REQ-ZC-UPDATE-004 | **Power-fail-safe activation, trial boot and rollback.** The SWC shall activate a staged bank only by an atomic swap marker in non-volatile memory, boot the new bank in trial mode with a bounded boot-attempt counter (illustrative 3 attempts), confirm the image only after application and communication are healthy, and otherwise roll back automatically to the previous valid bank; power loss at any point shall leave the bootloader able to start a valid bank. | Power-fail-safe update and restoration of the previous version or a safe state (UNECE R156, ISO 24089). | QM | `REQ-BODY-SYS-030`; UNECE R156; ISO 24089:2023 | Test - power-cut tests during erase, write, swap and trial boot; HIL rollback test | SCN-ZC-UPDATE-002, SCN-ZC-UPDATE-004, SCN-ZC-UPDATE-006 | Draft |
| REQ-ZC-UPDATE-005 | **Version reporting, RXSWIN and campaign status.** The SWC shall report active and previous bank versions, the software identifier (RXSWIN where required by the OEM SUMS) and the campaign result (completed, rejected, rolled back, partial) to the central OTA master and OEM backend and make the same identifiers readable via UDS DIDs; reports shall carry a timestamp with the time-sync status. | Software update management system traceability (UNECE R156, ISO 24089). | QM | `REQ-BODY-SYS-030`; UNECE R156; ISO 24089:2023 | Test - HIL status report and UDS DID readback; Inspection - SUMS record format | SCN-ZC-UPDATE-001 | Draft |
| REQ-ZC-UPDATE-006 | **Update coordination with power modes and failsafe.** The SWC shall request a power hold from SWC-ZC-POWER during download, verification and activation, renew it while active, release it on completion or abort, abort before activation if the power mode changes or battery falls below threshold, suppress normal body actuation during critical phases, and prevent sleep entry while activation is in progress. | Prevents interrupted critical phases and unintended body actuation during update. | QM | `REQ-BODY-SYS-001`, `REQ-BODY-SYS-030`, `REQ-BODY-SYS-027` | Test - HIL power-mode change, low-battery abort and sleep-veto tests | SCN-ZC-UPDATE-005, SCN-ZC-UPDATE-002 | Draft |
| REQ-ZC-UPDATE-007 | **Secure update channel and campaign authorization.** The SWC shall accept campaigns and package data only from an authenticated central OTA master/OEM backend session (mutual authentication and encrypted transport or an equivalent secured in-vehicle channel), authorize each campaign against the vehicle's campaign assignment, and reject replayed, stale or spoofed campaign messages using campaign identifiers, nonces and freshness checks. | Prevents malicious campaign injection or replay (ISO/SAE 21434, UNECE R155). | QM | `REQ-BODY-SYS-016`, `REQ-BODY-SYS-018`; ISO/SAE 21434:2021; UNECE R155 | Test - replay, spoofing and man-in-the-middle tests; Analysis - threat model | SCN-ZC-UPDATE-007, SCN-ZC-UPDATE-003 | Draft |
| REQ-ZC-UPDATE-008 | **Zone-wide campaign orchestration.** The SWC shall coordinate updates of subordinate LIN/CAN ECUs and other zone targets in the dependency order defined by the campaign, distribute package data via SWC-ZC-GATEWAY/SWC-ZC-IO, track per-target results and report partial failures; it shall activate its own bank only when the dependency plan allows. | The zone controller is the update gateway for body sub-ECUs; consistent campaign state is required. | QM | `REQ-BODY-SYS-030`; UNECE R156; ISO 24089:2023 | Test - HIL multi-target campaign with injected single-target failure | SCN-ZC-UPDATE-008, SCN-BODY-SYS-030 | Draft |
| REQ-ZC-UPDATE-009 | **Audit logging and update history.** The SWC shall record an update history in non-volatile memory (campaign id, package version and hash, previous and new bank, result, timestamps, failure reason) that survives power loss and rollback, and forward security-relevant events to the security partition and Dem. | SUMS audit trail (UNECE R156, ISO 24089) and forensic evidence. | QM | `REQ-BODY-SYS-030`; UNECE R156; ISO 24089:2023; ISO/SAE 21434:2021 | Test - log retention across rollback and power cut; Inspection - log fields | SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-004 | Draft |

### Scenarios

#### SCN-ZC-UPDATE-001 - Successful OTA campaign in a parked vehicle

- **Preconditions:** Vehicle parked at standstill, zone power mode RUN/service, battery SoC 70 percent (illustrative) or charger connected, central OTA master authenticated, active bank valid, campaign assigned to the vehicle.
- **Trigger:** Central OTA master sends `UpdateCampaign` and streams the package chunks.
- **Expected Behavior:** Preconditions pass; power hold is granted; chunks are written to the inactive bank and committed; HSM verifies hash, signature and anti-rollback; bank is staged, swap marker written, reboot into trial boot; health confirmation marks the bank valid; status completed with new version and RXSWIN is reported; previous bank remains as fallback; audit record stored.
- **Fault Injection:** None (nominal); variant injects a short network interruption during download to verify resume from the committed offset.
- **Recovery:** Transfer resumes from the last committed offset; campaign completes without re-downloading committed chunks.
- **Linked Requirements:** REQ-ZC-UPDATE-001, REQ-ZC-UPDATE-002, REQ-ZC-UPDATE-004, REQ-ZC-UPDATE-005, REQ-ZC-UPDATE-006; `SCN-BODY-SYS-030`.

#### SCN-ZC-UPDATE-002 - Power loss during download and resume

- **Preconditions:** Campaign in `Downloading`, 40 percent of chunks committed to the inactive bank, active bank valid.
- **Trigger:** KL30 supply is interrupted (fault injection) and restored after 5 s (illustrative).
- **Expected Behavior:** On restart the bootloader boots the active bank; the coordinator finds the incomplete inactive bank and resumes from the committed offset when the OTA master reconnects; no chunk is written to the active bank; active software and body functions operate normally.
- **Fault Injection:** Power cut at random chunk boundaries; second variant cuts power during flash erase.
- **Recovery:** Download resumes, verification and activation proceed normally once all chunks are present; audit log records the interruption and resume.
- **Linked Requirements:** REQ-ZC-UPDATE-002, REQ-ZC-UPDATE-004, REQ-ZC-UPDATE-006.

#### SCN-ZC-UPDATE-003 - Tampered or unsigned package rejected

- **Preconditions:** Campaign received with valid metadata but a modified package payload (fault injection) or a signature from an unauthorized key.
- **Trigger:** Coordinator completes download and requests HSM verification.
- **Expected Behavior:** HSM reports hash or signature failure or anti-rollback violation; the inactive bank is invalidated/deleted; the campaign is rejected with a specific reason reported to the OTA master; a security event is sent to P4 and a DTC stored; the active bank is untouched and keeps running.
- **Fault Injection:** Flip one byte in a chunk after CRC is computed correctly (so only the package hash/signature fails); second variant uses a revoked/unknown signer key; third variant tries a lower version (downgrade).
- **Recovery:** Campaign ends as rejected; a corrected package can be downloaded afterwards; security event remains in the audit log.
- **Linked Requirements:** REQ-ZC-UPDATE-003, REQ-ZC-UPDATE-007, REQ-ZC-UPDATE-009.

#### SCN-ZC-UPDATE-004 - New image fails trial boot and rolls back

- **Preconditions:** New image staged and verified, swap marker written, boot attempt counter 0.
- **Trigger:** New image crashes or fails health confirmation during trial boot (fault injection: corrupted application causing watchdog reset, or missing communication start).
- **Expected Behavior:** Bootloader increments the boot attempt counter on each trial; after exceeding the limit (3 attempts, illustrative) it clears the swap marker and boots the previous valid bank; coordinator reports rolled back with the previous version active, stores DTC and audit record; failed bank is marked invalid.
- **Fault Injection:** Watchdog reset during application start; variant where the new image boots but SOME/IP and Classic communication never become healthy.
- **Recovery:** Previous version runs normally; a fixed package can be downloaded in a later campaign; rollback event available in logs.
- **Linked Requirements:** REQ-ZC-UPDATE-004, REQ-ZC-UPDATE-009.

#### SCN-ZC-UPDATE-005 - Update rejected while the vehicle is moving or battery is low

- **Preconditions:** Campaign received; vehicle speed 30 km/h (variant A) or battery SoC 20 percent with no charger (variant B); zone power mode RUN.
- **Trigger:** Coordinator performs precondition check.
- **Expected Behavior:** Campaign is rejected with the specific reason (vehicle not at standstill / battery condition not met); neither bank is modified; no power hold is requested; status is reported; update can be retried when conditions are met; no body actuation is suppressed.
- **Fault Injection:** Preconditions become invalid mid-download in a third variant (vehicle starts moving or battery drops below threshold).
- **Recovery:** Coordinator aborts before activation, releases the power hold, leaves the active bank untouched, and reports aborted; retry starts from the committed offset later.
- **Linked Requirements:** REQ-ZC-UPDATE-001, REQ-ZC-UPDATE-006; `SCN-BODY-SYS-030`.

#### SCN-ZC-UPDATE-006 - Power loss during activation or swap

- **Preconditions:** Campaign staged and verified, activation in progress.
- **Trigger:** Power loss during swap marker write or immediately after reboot (fault injection at every phase boundary).
- **Expected Behavior:** Atomic swap marker and boot counter ensure the bootloader can always start a valid bank: either the new bank is trial-booted and confirmed, or the previous bank is restored; no sequence of power cuts leaves both banks invalid; after power returns, the coordinator reports the resolved state.
- **Fault Injection:** Power cut before marker write, between marker write and reboot, during trial boot confirmation, and during rollback.
- **Recovery:** Bootloader resolves to a valid bank on the next power-up; audit log records the interruption; campaign result reported.
- **Linked Requirements:** REQ-ZC-UPDATE-004.

#### SCN-ZC-UPDATE-007 - Replayed or unauthorized campaign rejected

- **Preconditions:** Active software valid; coordinator idle; a previously valid campaign (variant A) or a forged campaign from an unknown source (variant B) is sent.
- **Trigger:** Spoofed or replayed `UpdateCampaign` arrives over the update channel.
- **Expected Behavior:** Authentication/freshness check fails: wrong session credential, replayed nonce/campaign id, or campaign not assigned to this vehicle; no download starts; security event and DTC are recorded; status reports unauthorized; active bank unchanged.
- **Fault Injection:** Replay of a captured campaign; spoofed backend address; valid campaign with modified target list.
- **Recovery:** Coordinator returns to Idle; security event available to P4/incident response; legitimate campaign from authenticated session works afterwards.
- **Linked Requirements:** REQ-ZC-UPDATE-003, REQ-ZC-UPDATE-007.

#### SCN-ZC-UPDATE-008 - Subordinate LIN ECU update fails mid-campaign

- **Preconditions:** Campaign includes the zone controller and a subordinate LIN ECU with a dependency rule (for example LIN ECU must be updated before the zone application activates), preconditions valid.
- **Trigger:** LIN ECU stops acknowledging flash chunks mid-transfer (fault injection: LIN bus open or ECU reset loop).
- **Expected Behavior:** Coordinator retries per policy, marks the LIN target failed, records per-target result, reports partial failure to the OTA master, and defers or skips zone controller activation according to the dependency plan; the zone controller stays on the previous valid bank; audit log records the failed target.
- **Fault Injection:** LIN bus interruption; second variant injects a wrong-checksum response from the subordinate ECU.
- **Recovery:** After the LIN ECU is repaired or replaced, the campaign can be retried; already-updated targets are handled per idempotent campaign rules.
- **Linked Requirements:** REQ-ZC-UPDATE-008, REQ-ZC-UPDATE-001; `SCN-BODY-SYS-030`.

## 7. Internal Data and Error Handling

**Key state variables (all persisted in NvM where marked)**

| Variable | Meaning | Initial / safe value |
|---|---|---|
| `updateState` (persisted) | Current state of the update state machine | Idle |
| `campaignId`, `campaignMeta` (persisted) | Active campaign identifiers, versions, target list, hash, signature | none |
| `activeBank`, `inactiveBank`, `bankInfo` (persisted via bootloader/NvM) | Bank identity, version, valid/staged flags, boot attempt counter, swap marker | bootloader defaults |
| `writeOffset` (persisted) | Last committed offset in the inactive bank | 0 |
| `chunkRetryCount`, `transferTimeout` | Retry and timeout counters | 0 |
| `verificationResult` | HSM result for the package | invalid |
| `precondState` | Last precondition snapshot and validity | invalid |
| `powerHoldActive`, `powerHoldDeadline` | Power hold state | inactive |
| `subTargetState[ ]` | Per-target subordinate update state and result | idle |
| `lastResult`, `lastFailureReason` (persisted) | Result of the last campaign for reporting | none |
| `updateAuditLog` (persisted) | Ring buffer of update history records | empty |

**Error detection and reaction**

| Fault | Detection | Reaction | Safe state | Recovery |
|---|---|---|---|---|
| Precondition not met | Precondition check (100 ms during campaign) | Reject / abort before activation; report reason | Active bank untouched; normal operation continues | Retry when conditions met |
| Campaign unauthorized, stale or replayed | Authentication, campaign id, nonce/freshness check | Reject, security event, DTC | No download | Legitimate campaign later |
| Chunk CRC error or sequence gap | Per-chunk CRC and offset check | Retry chunk up to limit; abort transfer on exhaustion; DTC | Active bank untouched; inactive partial | Resume from committed offset |
| Download timeout / connection loss | Transfer supervision | Pause and resume; abort after campaign timeout | Active bank running | Reconnect and resume |
| Hash/signature invalid | HSM verification | Invalidate inactive bank, security event, DTC, report rejected | Active bank running | Corrected package |
| Anti-rollback violation | Version counter comparison | Reject package | Active bank running | Version greater than installed |
| Target hardware/software mismatch | Metadata compatibility check | Reject before download | No change | Correct package |
| Power loss during download | Reboot, persisted state | Active bank boots; resume from committed offset | Previous valid bank running | Resume campaign |
| Power loss or failure during activation / trial boot | Bootloader swap marker and boot counter | Retry trial boot up to limit, then roll back | Previous valid bank running | Fixed package or service |
| Activating without valid confirmation | Bootloader watchdog / health check | Rollback | Previous valid bank | Report rolled back |
| Battery drops or power mode changes mid-campaign | Precondition monitoring / power-hold abort | Abort before activation, release hold, report | Active bank running | Retry when conditions met |
| HSM unavailable | Crypto driver error / timeout | Refuse verification and activation (fail secure); DTC; report temporary failure | No activation | Retry when HSM responds |
| NvM write failure | NvM job status | Update disabled; DTC; report | Keep previous state | Service |
| Subordinate target failure | Per-target result | Retry, mark failed, report partial; follow dependency plan | Own bank unchanged if dependency blocks | Retry campaign |
| Audit log write failure | NvM status | Report and raise DTC; keep in RAM until flushed | Update result still reported; retry flush | Next successful flush |

## 8. Scheduling and Resource Notes

| Component / thread | Period / trigger | Budget (illustrative) | Notes |
|---|---|---|---|
| Update state machine | Event + 100 ms cyclic | 2 ms | Runs in the Adaptive partition as a non-real-time process; lower priority than gateway and platform services |
| Package transfer and flash writer | Streaming per chunk | Bounded buffer 64 KB; write throughput limited by flash driver | Back-pressure to OTA master; bounded queue; no unbounded buffering |
| Precondition monitor | 100 ms while campaign active | 1 ms | Reads precondition state and power-mode changes; triggers abort |
| HSM verification | Per package (incremental hash during download) | Outside process WCET (crypto hardware) | Async request; timeout watch |
| Subordinate ECU updater | Event per target/chunk | 5 ms per routing action | Uses SWC-ZC-GATEWAY/SWC-ZC-IO services; no direct bus access |
| Report and audit logger | Event + 1 s progress | 2 ms | Batches status reports; persists audit record at each state change |
| Boot confirmation | Startup, before update service is ready | Bounded by boot flow | Marks the trial bank healthy only after Classic and Ethernet services are up |

- The Adaptive process runs with a CPU quota and cannot starve P1/P2; memory use is bounded by the chunk buffer and fixed tables; the OTA master controls the transfer rate.
- Flash writes occur only in the inactive bank; the bootloader owns the flash driver and swap marker; the update process cannot write the active bank or the bootloader.
- The power hold prevents sleep; a maximum hold duration and the power-hold abort request from SWC-ZC-POWER bound the time the zone is kept awake.

## 9. Verification

| Level | Verification | Examples |
|---|---|---|
| Unit | Requirement-based unit tests, structural coverage | State machine transitions and guards, manifest parsing (with fuzzing), CRC/hash chaining, anti-rollback logic, precondition evaluation, dependency ordering; state and transition coverage 100 percent, MC/DC for decision logic |
| Interface | Mocked/real bootloader, flash emulation, HSM interface, OTA master simulator | Chunk write/commit/replay, swap marker and boot counter, HSM verification responses (valid, invalid, unavailable), NvM persistence across restart |
| Integration (HIL) | Programmable power supply, backend/OTA master simulator, LIN/CAN subordinate targets | Full campaign, power-cut matrix at every phase boundary, rollback, tampered package, replay, low battery/moving vehicle rejection, subordinate update failure, audit log retention |
| Security | Fuzzing, penetration test on update channel | Malformed campaign metadata, oversized fields, replayed campaigns, spoofed master, signature/key misuse; Analysis - threat model and key provisioning review |
| Inspection | SUMS/R156 evidence review | Audit log fields, RXSWIN reporting, status report content, dependency plan documentation |

## 10. Traceability

| Upstream requirement | This SWC requirement | Body scenarios | SWC scenarios | Test |
|---|---|---|---|---|
| `REQ-BODY-SYS-030` | REQ-ZC-UPDATE-001 | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-001, SCN-ZC-UPDATE-005 | HIL-ZC-UPD-001 (precondition matrix) |
| `REQ-BODY-SYS-030` | REQ-ZC-UPDATE-002 | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-001, SCN-ZC-UPDATE-002 | HIL-ZC-UPD-002 (download, resume, bank integrity) |
| `REQ-BODY-SYS-030`, `-016`, `-018` | REQ-ZC-UPDATE-003 | `SCN-BODY-SYS-030`, `SCN-BODY-SYS-018` | SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-007 | HIL-ZC-UPD-003 (signature, anti-rollback), PENTEST-ZC-UPD-001 |
| `REQ-BODY-SYS-030` | REQ-ZC-UPDATE-004 | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-002, SCN-ZC-UPDATE-004, SCN-ZC-UPDATE-006 | HIL-ZC-UPD-004 (power-cut matrix and rollback) |
| `REQ-BODY-SYS-030` | REQ-ZC-UPDATE-005 | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-001 | HIL-ZC-UPD-005 (status report and DID readback) |
| `REQ-BODY-SYS-001`, `-027`, `-030` | REQ-ZC-UPDATE-006 | `SCN-BODY-SYS-030`, `SCN-BODY-SYS-001` | SCN-ZC-UPDATE-005, SCN-ZC-UPDATE-002 | HIL-ZC-UPD-006 (power hold, abort, sleep veto) |
| `REQ-BODY-SYS-016`, `-018` | REQ-ZC-UPDATE-007 | `SCN-BODY-SYS-016`, `SCN-BODY-SYS-018` | SCN-ZC-UPDATE-007, SCN-ZC-UPDATE-003 | PENTEST-ZC-UPD-002 (replay, spoofing) |
| `REQ-BODY-SYS-030` | REQ-ZC-UPDATE-008 | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-008 | HIL-ZC-UPD-007 (multi-target campaign) |
| `REQ-BODY-SYS-030` | REQ-ZC-UPDATE-009 | `SCN-BODY-SYS-030` | SCN-ZC-UPDATE-003, SCN-ZC-UPDATE-004 | HIL-ZC-UPD-008 (audit log retention) |

## 11. References

1. [AUTOSAR Adaptive Platform](https://www.autosar.org/standards/adaptive-platform) - accessed 2026-12-25.
2. [AUTOSAR AP R25-11 - Specification of Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
3. [AUTOSAR AP R26-11 - Specification of Vehicle Update and Configuration Management](https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf) - accessed 2026-12-25.
4. [AUTOSAR AP R25-11 - Specification of State Management](https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_StateManagement.pdf) - accessed 2026-12-25.
5. [AUTOSAR CP R25-11 - Explanation of Firmware Over-The-Air](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_EXP_FirmwareOverTheAir.pdf) - accessed 2026-12-25.
6. [AUTOSAR FO Explanation of Security Overview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf) - accessed 2026-12-25.
7. [UNECE R156 - Software update and software update management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-update-and-software-update) - accessed 2026-12-25.
8. [UNECE R155 - Cyber security and cyber security management system](https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security) - accessed 2026-12-25.
9. [ISO 24089:2023 - Road vehicles - Software update engineering](https://www.iso.org/standard/77796.html) - accessed 2026-12-25.
10. [ISO/SAE 21434:2021 - Road vehicles - Cybersecurity engineering](https://www.iso.org/standard/70918.html) - accessed 2026-12-25.
11. [ISO 14229-1:2026 - Unified diagnostic services, application layer](https://www.iso.org/standard/87962.html) - accessed 2026-12-25.
12. [EVITA project - Vehicular Hardware Security Module (2011)](https://evita-project.org/Publications/WG11.pdf) - accessed 2026-12-25.
13. Internal: [HPC software stack](../../../book/03-platform/hpc/hpc-software-stack.md); [hypervisors and mixed-criticality](../../../book/03-platform/os-and-hypervisor/hypervisor-and-mixed-criticality.md); [architecture](../architecture.md); [working concept](../working-concept.md).
