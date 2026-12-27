# SWC-HSM-CRYPTO

**Parent ECU:** `ECU-SY-HSM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

### 6.1 `SWC-HSM-CRYPTO` — Crypto Dispatch & Primitive Execution

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Handle API inputs"]
    REQ["Job request and handle ID"]
    ALG["Algorithm and usage flags"]
    TRNGR["TRNG health status"]
  end
  subgraph MOD["SWC-HSM-CRYPTO internals"]
    VAL["Handle and policy validator"]
    ARB["Priority job arbiter"]
    PRIM["Symmetric and asymmetric primitives"]
    CMPC["Constant time compare"]
    ERR["Error code mapper"]
  end
  subgraph OUT["Outputs"]
    RES["Signature MAC or derived handle"]
    DEM["Dem fault report"]
  end
  REQ --> VAL
  ALG --> VAL
  TRNGR --> VAL
  VAL --> ARB
  ARB --> PRIM
  PRIM --> CMPC
  CMPC --> RES
  VAL --> ERR
  ERR --> DEM
  PRIM --> ERR
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Job request received"] --> TRNG["TRNG and self test healthy"]
  TRNG -->|"No"| FALL["Fail closed deny job and report SY_HSM_TRNG_FAIL"]
  TRNG -->|"Yes"| HND["Handle valid and usage flags permit operation"]
  HND -->|"No"| DENY["Return key not valid and emit security event"]
  HND -->|"Yes"| QUOTA["Queue depth and verify attempt budget OK"]
  QUOTA -->|"No"| THROT["Return busy or exceeded attempts and report SY_HSM_SEC_FLOOD"]
  QUOTA -->|"Yes"| EXEC["Execute primitive in HSM accelerator"]
  EXEC --> CMP["Constant time tag or signature compare"]
  CMP --> RES["Return result handle and audit counter"]
  DENY --> DEM["Report to ECU-SY-DEM"]
  THROT --> DEM
  FALL --> DEM
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant DCM as "ECU-SY-DCM"
  participant PKI as "ECU-SY-PKI"
  participant CRYPTO as "SWC-HSM-CRYPTO"
  participant TRNG as "TRNG health"
  participant NVM as "Protected key NVM"
  participant DEM as "ECU-SY-DEM"
  DCM->>CRYPTO: "0x29 APCE challenge verify with device handle"
  CRYPTO->>TRNG: "Request health status and nonce"
  TRNG-->>CRYPTO: "Health pass and 128 bit nonce"
  CRYPTO->>NVM: "Load wrapped key under KEK inside HSM"
  NVM-->>CRYPTO: "Decrypted working key in HSM SRAM only"
  CRYPTO->>CRYPTO: "Constant time MAC or signature verify"
  CRYPTO-->>DCM: "Verdict and derived session key handle"
  PKI->>CRYPTO: "Sign attestation or certificate CSR"
  CRYPTO-->>PKI: "Signature over handle with no key export"
  CRYPTO->>DEM: "Symbolic DFC on TRNG or handle fault"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Initializing" as INIT
  state "Serving" as SERV
  state "Saturated" as SAT
  state "Fail closed" as FC
  [*] --> INIT
  INIT --> SERV: "Self test and TRNG health pass"
  INIT --> FC: "Self test or TRNG health fail"
  SERV --> SAT: "Queue depth or verify attempts at limit"
  SAT --> SERV: "Budget refilled or timeout"
  SERV --> FC: "Key CRC or accelerator fault"
  FC --> INIT: "Authenticated recovery and reseal"
  SAT --> FC: "Sustained flood beyond threshold"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `CryptoJob_IF`, `HandleTable_IF`, `TrngHealth_IF`, `UsagePolicy_IF`. Outputs: `CryptoResult_IF`, `SessionKeyHandle_IF`, `DemReport_IF`. |
| Scheduling | Event-driven on authenticated job, WCET <= 100 us for AES-128 CMAC *(illustrative; >= 25 MBytes/s class throughput)*, ECDSA P-256 verify typically < 50 ms *(silicon dependent)*. |
| Calibration | Algorithm allowlist, verify-attempt threshold, queue depth, session-key lifetime *(all illustrative; pending TARA and CSMS policy)*. |
| Failure modes | TRNG health failure, handle reuse after revocation, accelerator fault, queue overflow, timing side channel, counter wrap. |
| DTC / UDS | Symbolic `SY_HSM_TRNG_FAIL`, `SY_HSM_SEC_FLOOD` *(illustrative)* via `ECU-SY-DEM` and UDS `0x19`; handle diagnostics via `0x22` DID only after `0x29` Authentication, NRC `0x33`/`0x34`. |
| SWE.3 / SWE.4 guards | Constant-time compare, static job slots, algorithm allowlist enforced by switch with default deny, zero dynamic allocation, MISRA C:2025 / CERT C rules. |

**MISRA / CERT-oriented C guard pattern (SWE.4).**

```c
/* SWE.4: constant-time tag compare with explicit length and handle guards */
#include <stdint.h>
#include <stddef.h>

#define HSM_TAG_LEN 16U

boolean Hsm_VerifyTag(const uint8_t *expected, const uint8_t *received,
                      uint32_t handle, boolean trng_ok)
{
    uint32_t diff = 0U;
    size_t idx;
    boolean verdict = FALSE;

    if ((expected == NULL) || (received == NULL) || (!trng_ok) || (handle == 0U)) {
        return FALSE; /* fail closed on invalid handle or failed TRNG */
    }
    for (idx = 0U; idx < HSM_TAG_LEN; ++idx) {
        diff |= (uint32_t)(expected[idx] ^ received[idx]); /* no early exit */
    }
    if (diff == 0U) {
        verdict = TRUE;
    }
    return verdict;
}
```
