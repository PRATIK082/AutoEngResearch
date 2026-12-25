---
id: D21_w6_bootloader_flash
title: "D21 — Bootloader/Flash/OTA Failure and Recovery Flow"
type: reference
summary: "Mermaid views of bootloader flash/update failure modes, recovery decisions, and interrupted-programming boot recovery paths."
layer: bootloader-flash
tags: [documentation, bootloader, flash, ota, cybersecurity/secure-boot, safety/iso26262]
platform: []
status: draft
confidence: needs-verification
related:
  - {id: W6_bootloader_flash, rel: source}
  - {id: D4_ota_bootloader_update, rel: see-also}
  - {id: W2_autosar_middleware, rel: see-also}
last_reviewed: "2026-12-22"
---

# D21 — Bootloader/Flash/OTA Failure and Recovery Flow

This diagram note summarizes failure and recovery paths for bootloader, flash programming, and OTA/update handling. It is a synthesis of W6; it does not invent field failure rates, flash timing budgets, recovery success rates, or certification claims. Safety-relevant activation, rollback, and service-recovery decisions remain subject to human/program approval gates and vehicle safe-state constraints.

## Scope and source basis

- Primary source: [W6 — Bootloader & Flash Programming](../W6_bootloader_flash.md).
- Boot/update security and integrity context: [W6-003](../W6_bootloader_flash.md#w6-003) (secure boot chain of trust), [W6-005](../W6_bootloader_flash.md#w6-005) (anti-rollback/version monotonicity), [W6-018](../W6_bootloader_flash.md#w6-018) (security vs. upgradability), [W6-019](../W6_bootloader_flash.md#w6-019) (key/certificate lifecycle), [W6-025](../W6_bootloader_flash.md#w6-025) (signing/verification performance).
- Flash programming and power-transient context: [W6-007](../W6_bootloader_flash.md#w6-007) (UDS flash programming), [W6-008](../W6_bootloader_flash.md#w6-008) (power transients), [W6-013](../W6_bootloader_flash.md#w6-013) (flash endurance/wear), [W6-014](../W6_bootloader_flash.md#w6-014) (power-loss/interrupted-programming testing), [W6-028](../W6_bootloader_flash.md#w6-028) (flash driver timing/error handling).
- Recovery, rollback, and platform context: [W6-006](../W6_bootloader_flash.md#w6-006) (dual-bank/A-B), [W6-009](../W6_bootloader_flash.md#w6-009) (recovery/brick prevention), [W6-010](../W6_bootloader_flash.md#w6-010) (bootloader/application contract), [W6-026](../W6_bootloader_flash.md#w6-026) (OTA orchestration across heterogeneous ECUs), [W6-030](../W6_bootloader_flash.md#w6-030) (late bootloader rework).

## 1) Flash/update failure and recovery decision flow

```mermaid
flowchart TB
    START([Update or flash request]) --> PRE{"Preconditions OK?<br/>(authorized session, vehicle safe state,<br/>power/voltage margin, compatibility)"}
    PRE -- "No" --> DEFER["Defer / reject request<br/>Keep current image"]
    PRE -- "Yes" --> DL["Download or transfer image<br/>(UDS/CAN/DoIP/OTA transport)"]

    DL --> DLQ{"Transfer complete<br/>and checksums OK?"}
    DLQ -- "No: timeout, sequence/block error,<br/>power drop, transport fault" --> RETRY{"Retry allowed<br/>within safe limits?"}
    RETRY -- "Yes" --> DL
    RETRY -- "No" --> SAFEKEEP["Abort programming<br/>Keep last known-good image<br/>Record diagnostics"]

    DLQ -- "Yes" --> VERIFY{"Security/integrity checks pass?<br/>(signature, trust chain,<br/>anti-rollback/version policy,<br/>compatibility)"}
    VERIFY -- "No" --> REJECT["Reject image<br/>Do not activate<br/>Audit/log reason"]
    VERIFY -- "Yes" --> WRITE["Program flash<br/>(inactive slot / controlled region)"]

    WRITE --> PWR{"Power/transient interruption<br/>during write/erase?"}
    PWR -- "Yes" --> INT["Programming interrupted<br/>Image may be incomplete/corrupt"]
    PWR -- "No" --> POST["Post-write verify<br/>(integrity/measurement/readback)"]

    INT --> NEXT["Next boot / recovery entry"]
    POST --> POSTQ{"Post-write verification OK?"}
    POSTQ -- "No" --> NEXT
    POSTQ -- "Yes" --> ACT{"Activation allowed?<br/>(safe-state, campaign/policy gate,<br/>boot target switch)"}

    ACT -- "No" --> PENDING["Keep pending/staged image<br/>or discard per policy"]
    ACT -- "Yes" --> BOOT["Boot/activate target image"]

    BOOT --> HEALTH{"Health/boot checks pass?<br/>(bootloader-app contract,<br/>watchdog/startup, diagnostics)"}
    HEALTH -- "Yes" --> COMMIT["Commit/confirm image<br/>Report success"]
    HEALTH -- "No" --> ROLLBACK{"Rollback image available<br/>and verified?"}

    ROLLBACK -- "Yes" --> RESTORE["Rollback to previous known-good image"]
    ROLLBACK -- "No" --> RECOVERY["Enter recovery mode<br/>(service/secure reflash path,<br/>UART/SWD/JTAG as designed)"]

    NEXT --> BOOTCHECK{"Any verified bootable image?"}
    BOOTCHECK -- "Active image valid" --> ACTIVE["Boot active known-good image"]
    BOOTCHECK -- "Rollback image valid" --> RESTORE
    BOOTCHECK -- "No valid image" --> RECOVERY

    RESTORE --> REPORT["Report status + diagnostics"]
    RECOVERY --> REPORT
    SAFEKEEP --> REPORT
    REJECT --> REPORT
    DEFER --> REPORT
    COMMIT --> REPORT
    ACTIVE --> REPORT
    PENDING --> REPORT
```

**Notes:** Recovery options depend on platform design choices such as dual-bank/A-B layout, recovery partition, bootloader update policy, and service access (W6-006, W6-009, W6-018). A failed or interrupted update should not overwrite the last known-good image unless the design explicitly supports and validates that path.

## 2) Interrupted programming and boot recovery sequence

```mermaid
sequenceDiagram
    autonumber
    participant OP as Operator/OTA Backend/Service Tool
    participant BL as Bootloader / Update Agent
    participant PWR as Power/Voltage Monitor
    participant FL as Flash Memory
    participant HSM as Trust Anchor/HSM/Secure Element
    participant APP as Application Image

    OP->>BL: Start flash/update request
    BL->>BL: Check preconditions (session, safe state, compatibility)
    BL->>HSM: Verify package/image metadata (signature/policy)
    HSM-->>BL: Verification result

    alt Preconditions or verification fail
        BL-->>OP: Reject/defer update, keep current image
    else Verification passed
        BL->>PWR: Check voltage/power margin
        PWR-->>BL: Margin OK
        BL->>FL: Erase/program target slot
        Note over BL,FL: Power transient may occur during erase/write

        alt Power loss or reset during programming
            PWR--x BL: Power drop / reset event
            Note over FL: Target slot may be incomplete/corrupt
            OP->>BL: ECU restart / next boot
            BL->>FL: Read boot metadata / slot status
            BL->>HSM: Verify active slot integrity
            HSM-->>BL: Active slot result
            alt Active known-good image valid
                BL->>APP: Boot active image
                BL-->>OP: Report interrupted update, no activation
            else Active invalid, rollback valid
                BL->>HSM: Verify rollback image
                HSM-->>BL: Rollback valid
                BL->>FL: Select rollback target
                BL->>APP: Boot rollback image
                BL-->>OP: Report rollback recovery
            else No valid image
                BL-->>OP: Enter recovery mode (service/secure reflash)
            end
        else Programming completes
            BL->>HSM: Verify written image/integrity
            HSM-->>BL: Post-write result
            alt Post-write verification fails
                BL-->>OP: Mark target invalid, keep known-good image
            else Post-write verification passes
                BL->>FL: Mark slot pending/active per policy
                BL->>APP: Controlled activation / reboot handover
                APP-->>BL: Health status after startup
                alt Health confirmed
                    BL->>FL: Commit/confirm image
                    BL-->>OP: Report success
                else Health check fails
                    BL->>FL: Select rollback image
                    BL->>APP: Boot previous known-good image
                    BL-->>OP: Report rollback after health failure
                end
            end
        end
    end
```

**Notes:** The sequence emphasizes interrupted-programming recovery (W6-008, W6-009, W6-014). Actual reset handling, boot flags, and handover behavior depend on the bootloader/application contract (W6-010) and MCU-specific flash/reset behavior (W6-028).

## Source basis

- [W6 — Bootloader & Flash Programming](../W6_bootloader_flash.md) (problem catalogue W6-001 to W6-030, cross-cutting observations, evidence index, unanswered research questions).

## Reading rule

This is a summary view of W6, not new evidence. Use the linked W6 problem records and the related D4 diagram before treating any recovery path, security control, or boot policy as a project fact.

## See also

- [D4 — Bootloader, Secure Flash, OTA and Rollback Flow](D4_ota_bootloader_update.md)
- [D7 — Problem to Solution to Decision Flow](D7_problem_solution_decision.md)
- [D10 — Part II Engineering Lifecycle Diagram](D10_part2_lifecycle.md)
