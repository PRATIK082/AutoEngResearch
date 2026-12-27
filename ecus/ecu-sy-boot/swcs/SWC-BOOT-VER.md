# SWC-BOOT-VER

**Parent ECU:** `ECU-SY-BOOT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-boot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-boot.md).

### 6.1 `SWC-BOOT-VER` — BootROM, HSM and IVT Verification Chain

**Architecture (SWE.2/SWE.3):**

```mermaid
flowchart LR
  ROM["BootROM executes on HSE_M7"] --> IVT["BOOT_SEQ in IVT selects secure boot"]
  IVT --> HSE["HSE HSM firmware root of trust"]
  HSE --> HDR["Slot header and image digest verification"]
  PKI["ECU-SY-PKI signing key status"] --> HDR
  CNT["Monotonic anti-rollback counter"] --> SIG{"Signature hash counter and key valid"}
  HDR --> SIG
  SIG --> REL["Release main application core"]
  SIG -- "Fail" --> RB["Request SWC-BOOT-ROLL known-good slot"]
  REL --> EXT["Extend measured-boot digest via SWC-BOOT-ATTEST"]
```

Diagram 5 cites `REQ-BOOT-FUN-001`, `REQ-BOOT-SEC-001` and sourced NXP/AURIX boot structures.

**Decision with explicit fail-safe branch:**

```mermaid
flowchart TD
  BOOT["IVT and active B slot presented"] --> SEQ{"BOOT_SEQ secure boot enabled"}
  SEQ -- "No" --> SAFE["Fail closed halt main core and latch SY_BOOT_SIG_FAIL"]
  SEQ -- "Yes" --> SIG{"HSM signature hash and PKI revocation pass"}
  SIG -- "No" --> SAFE
  SIG -- "Yes" --> CNT{"Monotonic counter >= stored floor"}
  CNT -- "No" --> SAFE
  CNT -- "Yes" --> RX{"RXSWIN per-approval assignment present where required"}
  RX -- "No" --> SAFE
  RX -- "Yes" --> REL["Release main core in provisional confirmation state"]
```

Diagram 6 realises `UC-BOOT-001` with a fail-closed halt on every negative branch.

**MISRA C:2025 / CERT C-oriented monotonic counter and commit guard (`MOD-BOOT-001` / `MOD-BOOT-002`):**

```c
#include <stdint.h>
#include <stdbool.h>

#define BOOT_SLOT_COUNT     2U
#define BOOT_MAGIC_VALID    0x5A5AA5A5UL

typedef struct {
    uint32_t magic;
    uint32_t anti_rollback_cnt;
    uint32_t image_crc32;
    uint8_t  rxswin_digest[32];
} BootSlotHeader;

static BootSlotHeader boot_hdr[BOOT_SLOT_COUNT];
static uint32_t boot_cnt_floor = 0U;

bool Boot_VerifySlot(uint32_t slot, uint32_t hsm_sig_ok, uint32_t rxswin_ok)
{
    bool verdict = false;
    if ((slot < BOOT_SLOT_COUNT) && (hsm_sig_ok == 1U) && (rxswin_ok == 1U)) {
        const BootSlotHeader *h = &boot_hdr[slot]; /* static, read-only access */
        if ((h->magic == BOOT_MAGIC_VALID) &&
            (h->anti_rollback_cnt >= boot_cnt_floor)) {
            boot_cnt_floor = h->anti_rollback_cnt; /* monotonic, never decreased */
            verdict = true;
        }
    }
    /* fail-safe default false: any invalid input halts in known-good or safe boot */
    return verdict;
}
```

`UTP-BOOT-002` checks bounded inputs, absence of dynamic allocation, explicit initialisation, integer-width safety, constant-time signature comparison in the HSM adapter and single-exit fail-closed behaviour.
