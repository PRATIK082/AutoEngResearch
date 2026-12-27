# SWC-DSSAD-SEAL

**Parent ECU:** `ECU-AD-DSSAD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-dssad.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-dssad.md).

### 6.2 SWC `SWC-DSSAD-SEAL` — Append-Only Sealed Store and FIFO Manager

**Role:** compute the HSM-backed seal digest chained over `(previous_digest || sequence || payload)`, commit atomically to tamper-evident NVM, enforce monotonic anti-rollback, apply FIFO overwrite on saturation per UN R157 Rev.1 §8.4.2 and manage power-loss recovery to the last valid sealed prefix. Traces `REQ-DSSAD-FUN-003`, `REQ-DSSAD-PRF-001`, `REQ-DSSAD-PRF-004`, `REQ-DSSAD-SAF-001..003`, `REQ-DSSAD-SEC-001`, `UTP-DSSAD-002`.

**AUTOSAR partitioning:** ASIL-D CP RTE runnable on `SAFETY-ISLAND`, using `CSM` for HSM MAC, `NvM` / `Fls` with a dedicated sealed region, `Dem` for DTCs and `StbM` for seal timestamps; no AP services and no network client access.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `OccurrenceSnapshot` | in | `SWC-DSSAD-CAPT` | event *(illustrative)* | CRC, sequence, capture health |
| `HsmSealKey` | in | `ECU-SY-HSM` / `CSM` | boot + on key rotation *(assumption)* | HSM-resident key, never exported |
| `MonotonicSealCounter` | in / out | HSM / sealed NVM header | per commit *(illustrative)* | Anti-rollback counter, sealed header |
| `SealedRecordSlot` | out | Dedicated DSSAD NVM region | event *(illustrative)* | Payload + seal digest + header CRC |
| `SealChainStatus` | out | `SWC-DSSAD-RETR`, `ECU-SY-DEM`, `ECU-AD-DC` | 10 ms + event *(illustrative)* | Head/tail sequence, digest, FIFO count, health |

Diagram D12 — `SWC-DSSAD-SEAL` block architecture:

```mermaid
flowchart LR
  SNAP["OccurrenceSnapshot ingress and header CRC"] --> CHK["Monotonic counter and seal prefix check"]
  KEY["HSM seal key and CSM MAC"] --> MAC["Chained digest over prev digest sequence payload"]
  CHK --> MAC
  MAC --> COMMIT["Atomic dual-header NVM commit"]
  FULL["FIFO saturation monitor"] --> OVR["Oldest-record overwrite pointer"]
  OVR --> COMMIT
  COMMIT --> VER["Read-back verify and digest chain confirm"]
  VER --> STATUS["SealChainStatus and U1D DTC report"]
  PWR["Power hold-up and brownout monitor"] --> COMMIT
```

Diagram D13 — `SWC-DSSAD-SEAL` decision flowchart:

```mermaid
flowchart TD
  A["Receive OccurrenceSnapshot"] --> B{"Monotonic counter and previous seal digest valid?"}
  B -->|"no"| Z["Halt sealing preserve last valid prefix and set U1D21"]
  B -->|"yes"| C{"HSM MAC computed within budget?"}
  C -->|"no"| Z
  C -->|"yes"| D{"Record region full?"}
  D -->|"yes"| E["Advance FIFO overwrite pointer per R157 Rev1 8.4.2"]
  D -->|"no"| F["Allocate next append slot"]
  E --> G["Atomic dual-header write with power hold-up"]
  F --> G
  G --> H{"Read-back CRC and digest chain OK?"}
  H -->|"no"| I["Roll back header to previous valid prefix and set U1D22"]
  H -->|"yes"| J["Advance monotonic counter and publish SealChainStatus"]
```

Diagram D14 — `SWC-DSSAD-SEAL` sequence (commit + rollback):

```mermaid
sequenceDiagram
  participant CPT as "SWC-DSSAD-CAPT"
  participant SEAL as "SWC-DSSAD-SEAL"
  participant HSM as "HSM CSM"
  participant NVM as "Sealed NVM"
  participant DEM as "ECU-SY-DEM"
  CPT->>SEAL: "OccurrenceSnapshot sequence and payload"
  SEAL->>HSM: "Generate MAC over previous digest and payload"
  HSM-->>SEAL: "Seal digest and counter increment"
  SEAL->>NVM: "Write payload and candidate header"
  NVM-->>SEAL: "Read-back CRC OK"
  SEAL->>NVM: "Commit active header and advance tail"
  SEAL->>DEM: "SealChainStatus OK"
  Note over CPT,DEM: "Fault injection: HSM MAC failure or interrupted write"
  HSM-->>SEAL: "MAC generation failed"
  SEAL->>NVM: "Preserve previous active header"
  SEAL->>DEM: "Report U1D21 and fail-closed sealing"
```

Diagram D15 — `SWC-DSSAD-SEAL` state view:

```mermaid
stateDiagram-v2
  state "INIT load sealed prefix and counter" as INIT
  state "VERIFY check chain and HSM key" as VER
  state "MAC compute chained digest" as MAC
  state "COMMIT atomic dual-header write" as COM
  state "FIFO overwrite oldest record" as FIFO
  state "FAIL_CLOSED halt sealing preserve prefix" as CLOSED
  state "RECOVER select last valid header" as REC
  [*] --> INIT
  INIT --> CLOSED : "prefix or HSM key invalid"
  INIT --> VER : "prefix loaded"
  VER --> CLOSED : "seal chain break or counter rollback"
  VER --> MAC : "chain valid"
  MAC --> CLOSED : "MAC failure"
  MAC --> COM : "digest ready and hold-up OK"
  COM --> FIFO : "region full"
  COM --> VER : "commit and read-back OK"
  FIFO --> VER : "FIFO overwrite verified"
  COM --> REC : "interrupted write or read-back mismatch"
  REC --> CLOSED : "no valid prefix recovered"
  REC --> VER : "previous valid prefix restored"
  CLOSED --> INIT : "authenticated service reset"
```

**Scheduling:** `DSSAD_SealCommit()` event-driven, WCET 6–12 ms *(assumption)*; `DSSAD_ChainMonitor()` 10 ms *(illustrative)*, WCET 1–2 ms *(assumption)*; static single active commit buffer *(assumption: <= 4 KiB)*; no dynamic allocation; brownout interrupt aborts candidate header write and leaves previous active header intact.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| HSM MAC failure or key fault | `CSM` status and digest mismatch | immediate | `U1D21` | `0x19`, `0x22` seal status DID, fail-closed sealing |
| NVM write / read-back CRC mismatch | Dual-header commit and read-back verify | immediate | `U1D22` | `0x19`, rollback to last valid sealed prefix |
| Seal-chain discontinuity or FIFO corruption | Chain walk over head/tail and counter | immediate | `U1D23` | `0x19`, halt retrieval output, preserve prefix |
| NVM endurance window exceeded | Wear-level counter vs qualified limit *(assumption)* | warning threshold *(assumption)* | `U1D24` | `0x19`, plan controlled saturation and FIFO policy |
| Power hold-up exhausted during commit | Brownout monitor and header active flag | immediate | `U1D25` | `0x19`, recover previous valid header on restart |

**MISRA C:2025 / CERT C-oriented snippet (`SWE.4`, `SWC-DSSAD-SEAL`):**

```c
/* Static-capacity sealed append guard; no heap, no recursion, bounded loops.
 * MISRA C:2025 / CERT C oriented: explicit init, dual-inverted enable,
 * integer-checked length, HSM status checked before any NvM commit.
 */
#define DSSAD_REC_MAX_LEN_U16 ((uint16_t)4096U)

typedef struct {
    uint32_t seq;
    uint16_t len;
    uint16_t reserved;
    uint8_t  payload[DSSAD_REC_MAX_LEN_U16];
} Dssad_RecordType;

static Dssad_RecordType s_pending;
static uint32_t         s_last_seq;
static uint8_t          s_commit_enable;
static uint8_t          s_commit_enable_inv;

static boolean Dssad_IsCommitAllowed(const Dssad_RecordType *rec,
                                     uint32_t prev_digest_ok,
                                     uint8_t  hsm_mac_ok)
{
    boolean ok = FALSE;
    if ((rec == NULL) || (s_commit_enable != 0xA5U) ||
        (s_commit_enable_inv != 0x5AU)) {
        ok = FALSE;                       /* fail-closed on inverted-word fault */
    } else if ((rec->len > DSSAD_REC_MAX_LEN_U16) ||
               (rec->seq <= s_last_seq)) {
        ok = FALSE;                       /* bounded size and strict monotonicity */
    } else if ((prev_digest_ok == FALSE) || (hsm_mac_ok == FALSE)) {
        ok = FALSE;                       /* seal chain and HSM gate */
    } else {
        ok = TRUE;
    }
    return ok;
}
```

---
