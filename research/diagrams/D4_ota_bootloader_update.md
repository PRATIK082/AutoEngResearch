---
id: D4_ota_bootloader_update
title: "D4 — Bootloader, Secure Flash, OTA and Rollback Flow"
type: reference
summary: "Mermaid state/flow views of secure boot, update, verification, and rollback paths."
layer: bootloader
tags: [documentation, bootloader, ota, cybersecurity/secure-boot, process/release]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D4 — Bootloader, Secure Flash, OTA and Rollback Flow

This diagram note summarizes secure boot, software update, verification, and rollback paths for automotive ECUs/HPCs. It is a synthesis of repository research sources; it does not invent field rates, timing budgets, or certification claims. Safety-relevant activation and rollback decisions remain subject to human/program approval gates and vehicle safe-state constraints.

## Scope and source basis

- Bootloader/flash problem context: [W6 — Bootloader & Flash Programming](../W6_bootloader_flash.md) (notably [W6-003](../W6_bootloader_flash.md#w6-003), [W6-005](../W6_bootloader_flash.md#w6-005), [W6-006](../W6_bootloader_flash.md#w6-006), [W6-007](../W6_bootloader_flash.md#w6-007), [W6-008](../W6_bootloader_flash.md#w6-008), [W6-009](../W6_bootloader_flash.md#w6-009), [W6-025](../W6_bootloader_flash.md#w6-025), [W6-026](../W6_bootloader_flash.md#w6-026), [W6-028](../W6_bootloader_flash.md#w6-028)).
- Release/manufacturing/OTA lifecycle context: [Part II Ch13 — Release, Manufacturing and Maintenance](../book/part2_ch13_release_manufacturing.md) (§13.4 ECU flashing and bootloader validation, §13.5 OTA deployment).
- Use-case framing: [NG9 — Feature Use Cases and Engineering Techniques](../next_generation/NG9_feature_use_cases.md) ([UC-6](../next_generation/NG9_feature_use_cases.md#uc-6-fleet-cloud-telemetry-and-ota-campaign), [UC-7](../next_generation/NG9_feature_use_cases.md#uc-7-secure-boot-and-rollback-in-the-bootloader)).
- Technique framing: [NG10 — Engineering Techniques](../next_generation/NG10_techniques.md) (§3.6 software clusters/UCM/update atomicity and rollback, §3.7 secure boot/chain of trust).

## 1) ECU boot and update state view

```mermaid
stateDiagram-v2
    [*] --> PowerOn
    PowerOn --> SecureBootVerify: reset/startup

    SecureBootVerify --> ActiveImage: signature + integrity OK\nanti-rollback OK
    SecureBootVerify --> RollbackImage: active invalid/unbootable\nrollback image verified
    SecureBootVerify --> RecoveryMode: no valid image

    ActiveImage --> UpdateReceive: update authorized\nsafe preconditions met
    UpdateReceive --> VerifyUpdate: image/package received
    VerifyUpdate --> ActivatePending: signature/integrity verified\nversion policy OK
    VerifyUpdate --> UpdateRejected: verify fail / policy fail

    ActivatePending --> HealthConfirm: reboot or controlled activation
    HealthConfirm --> Commit: health checks pass\nhuman/program release gate satisfied
    HealthConfirm --> Rollback: health check fail\nboot fail / watchdog / operator trigger

    Commit --> ActiveImage: mark slot confirmed
    Rollback --> RollbackImage: restore previous known-good image
    UpdateRejected --> ActiveImage: keep current image
    RecoveryMode --> UpdateReceive: service/secure recovery path
    RollbackImage --> ActiveImage: after validated recovery/update
```

**Notes:** "Safe preconditions met" and "human/program release gate satisfied" represent operational approval/safety gates (e.g., vehicle state, campaign approval, service authorization). They are not automatic bypass points.

## 2) OTA campaign flow (backend to vehicle)

```mermaid
flowchart TB
    A[Backend: signed release published\nSBOM/SUMS identity recorded] --> B{Human/program approval gate\nfor campaign?}
    B -- No --> Z[Hold campaign / revise release]
    B -- Yes --> C[Select campaign scope]
    C --> D{Vehicle eligible?\nVIN/config/SW identity/power/connectivity}
    D -- No --> R1[Report: not eligible / deferred]
    D -- Yes --> E[Download package to vehicle/HPC]
    E --> F{Download verified?}
    F -- No --> R2[Report failure / retry later]
    F -- Yes --> G{Safe-state preconditions met?\nparked, power, thermal, user/safety constraints}
    G -- No --> R3[Defer install / keep current image]
    G -- Yes --> H[Install to inactive slot / staged target]
    H --> I[Verify signature, integrity, compatibility]
    I --> J{Verification passed?}
    J -- No --> K[Reject update / keep active image]
    J -- Yes --> L[Activate pending image]
    L --> M[Post-activation health/diagnostic checks]
    M --> N{Health confirmed?}
    N -- Yes --> O[Commit update / report success]
    N -- No --> P[Rollback to previous known-good image]
    K --> Q[Report status + diagnostics]
    P --> Q
    O --> Q
    Q --> S{Campaign issue requires fix?}
    S -- Yes --> T[Engineering triage / corrected release\nnew approval gate]
    S -- No --> U[Campaign monitoring continues]
    T --> A
```

**Notes:** Eligibility, safe-state preconditions, and rollback decisions may differ across heterogeneous ECUs. Cross-ECU campaigns need explicit consistency/rollback handling (see W6-026, G3-018).

## 3) Secure flash/update sequence

```mermaid
sequenceDiagram
    autonumber
    participant RS as OEM/Tier-1 Release Signer
    participant BE as Backend/Campaign Service
    participant VH as Vehicle HPC/TCU/ECU Gateway
    participant BL as Bootloader / Update Agent
    participant HSM as HSM/Secure Element/Trust Anchor

    RS->>BE: Publish signed software package + metadata
    BE->>VH: Offer update (campaign-scoped)
    VH->>VH: Check eligibility + safe-state preconditions
    VH->>BE: Request download when approved/eligible
    BE-->>VH: Deliver package/chunks

    VH->>BL: Hand off package for verification/install
    BL->>HSM: Verify signature / trust chain / anti-rollback policy
    HSM-->>BL: Verification result (pass/fail)

    alt Verification passed and install approved
        BL->>BL: Write/program flash (inactive slot or controlled region)
        BL->>HSM: Verify written image measurement/integrity
        HSM-->>BL: Integrity result
        BL-->>VH: Install staged / activation pending ACK
        VH->>BL: Request activation at safe point
        BL->>BL: Switch boot target / reboot
        BL-->>VH: Boot health status
        alt Health confirmed
            VH-->>BE: Report success / committed
        else Health check failed
            BL->>BL: Rollback to previous known-good image
            VH-->>BE: Report rollback/failure status
        end
    else Verification or policy failed
        BL-->>VH: Reject update (no unsafe activation)
        VH-->>BE: Report rejected/failed verification
    end
```

**Notes:** The sequence keeps cryptographic verification and activation control inside trusted boot/update components. Human approval is represented by campaign/release approval and service/operational safety gates before activation.

## Reading guidance

- **Secure boot** establishes trust before execution (ROM/bootloader/application chain as applicable).
- **Update verification** should cover authenticity, integrity, compatibility, and version/anti-rollback policy before activation.
- **Rollback** requires a known-good recovery path (e.g., dual-bank/A-B or validated recovery image) and clear status reporting.
- **Safety gate**: do not treat download success as install/activation approval; activation depends on safe-state and program rules.
