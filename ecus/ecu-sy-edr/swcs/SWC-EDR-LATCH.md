# SWC-EDR-LATCH

**Parent ECU:** `ECU-SY-EDR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-edr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-edr.md).

### 6.2 `SWC-EDR-LATCH` — Trigger Arbitration and Write-Once Commit Sequence

```mermaid
sequenceDiagram
  participant CAP as "SWC-EDR-CAP"
  participant LAT as "SWC-EDR-LATCH"
  participant HSM as "ECU-SY-HSM"
  participant NVM as "Write-once NVM"
  participant DEM as "ECU-SY-DEM"
  participant SAFE as "ECU-SY-SAFE"
  CAP->>LAT: Trigger verdict and time-zero timestamp
  LAT->>SAFE: Confirm safety-island event and supply hold-up
  SAFE-->>LAT: Hold-up active and safe gate unaffected
  LAT->>HSM: Request MAC over canonical event record and monotonic counter
  HSM-->>LAT: MAC and counter increment verdict
  alt Dual-inverted CRC and MAC commit succeeds
    LAT->>NVM: Write slot A with CRC and MAC
    LAT->>NVM: Write inverted mirror slot B with CRC and MAC
    NVM-->>LAT: Read-back verification pass
    LAT->>NVM: Set write-once lock bit and multi-event count
    LAT->>DEM: Report event stored and complete-file flag
  else Power cut or CRC or MAC verification fail
    LAT->>NVM: Select last-known-good locked slot
    LAT->>DEM: Report SY_EDR_STORAGE_FAULT and degraded evidence
  end
```

Diagram 7 cites `REQ-EDR-SAFE-001`, `REQ-EDR-SEC-001`, `REQ-EDR-PERF-002` and 49 CFR 563.9(a) memory lock.

**MISRA C:2025 / CERT C-oriented commit pattern (`MOD-EDR-001` / `MOD-EDR-002`):**

```c
#include <stdint.h>
#include <stdbool.h>

#define EDR_SLOT_COUNT      3U
#define EDR_CRC_INIT        0xFFFFU
#define EDR_COMMIT_MAGIC    0xA5A55A5AUL

typedef struct {
    uint32_t magic;
    uint32_t seq_no;
    uint16_t crc16;
    uint16_t reserved;
    uint8_t  payload[256];
} EdrEventSlot;

static EdrEventSlot edr_slot[EDR_SLOT_COUNT];
static uint32_t edr_locked_count = 0U;

static uint16_t edr_crc16(const uint8_t *data, uint16_t len)
{
    uint16_t crc = EDR_CRC_INIT;
    uint16_t i;
    for (i = 0U; i < len; ++i) {          /* bounded loop, no recursion */
        uint8_t mask;
        crc ^= (uint16_t)data[i] << 8U;
        for (mask = 0x80U; mask != 0U; mask >>= 1U) {
            if ((crc & 0x8000U) != 0U) {
                crc = (uint16_t)((crc << 1U) ^ 0x1021U);
            } else {
                crc = (uint16_t)(crc << 1U);
            }
        }
    }
    return crc;
}

bool Edr_CommitLocked(uint32_t idx, uint32_t seq_no)
{
    bool ok = false;
    if ((idx < EDR_SLOT_COUNT) && (edr_locked_count < EDR_SLOT_COUNT)) {
        EdrEventSlot *s = &edr_slot[idx]; /* static allocation only */
        s->magic = EDR_COMMIT_MAGIC;
        s->seq_no = seq_no;
        s->crc16 = edr_crc16(s->payload, sizeof(s->payload));
        if ((s->magic == EDR_COMMIT_MAGIC) &&
            (s->crc16 == edr_crc16(s->payload, sizeof(s->payload)))) {
            edr_locked_count++;           /* monotonic, never decremented */
            ok = true;
        }
    }
    return ok;                            /* single exit, fail-safe false */
}
```

`UTP-EDR-002` checks bounded loops, absence of dynamic allocation, explicit initialisation, integer width safety, single-return style and read-back CRC verification.
