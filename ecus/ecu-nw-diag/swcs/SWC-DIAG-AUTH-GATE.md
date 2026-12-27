# SWC-DIAG-AUTH-GATE

**Parent ECU:** `ECU-NW-DIAG`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-diag.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-diag.md).

### 4.2 `SWC-DIAG-AUTH-GATE` — UDS `0x29`/`0x27` Authentication & SOVD OAuth Policy Gate

**Role:** Enforces the UDS authorisation gate before any privileged diagnostic operation. Implements ISO 14229-1:2026 `0x29` Authentication (Authentication with PKI Certificate Exchange, APCE, and Authentication with Challenge-Response, ACR) as the preferred role-establishment mechanism, with `0x27` SecurityAccess retained for legacy seeded ECUs, plus SOVD OAuth 2.0 token-to-role mapping. **Standards:** ISO 14229-1:2026, ISO/SAE 21434:2021, ISO 17978-3:2026, AUTOSAR CP `Dcm` and AP `ara::diag`. ASIL-B / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | UDS `0x29` subfunction APCE/ACR, legacy `0x27` requestSeed/sendKey, SOVD OAuth bearer token | Positive response with role/session handle or NRC `0x33`/`0x34`/`0x36`/`0x37` | HSM-backed PKI verification; attempt counters and back-off |
| Context | `VehicleSpeed`, supply voltage, `ECU-SY-SAFE` state, signed variant manifest | Write/flash gate open or closed | Standstill < 5 km/h *(illustrative)*, voltage > 11 V *(illustrative)* |
| Egress | Approved role + DID/SID allowlist | Authorisation token to `SWC-DIAG-UDS-ROUTER` and `SWC-DIAG-SOVD-ADAPTER` | Per-connection role, revocable certificate, no secret logging |

**Scheduling:** `Runnable_Auth_Challenge` event-driven with <= 500 ms challenge expiry *(illustrative)*; `Runnable_Auth_ConditionCheck` 20 ms *(illustrative)*; certificate chain validation delegated to HSM with bounded WCET <= 3 ms *(illustrative)*. **Calibration:** `0x29` role-to-SID/DID matrix, `0x27` attempt limit *(illustrative: 3)* and delay *(illustrative: 10 s)*, standstill threshold, voltage threshold, OAuth issuer/JWKS pinning.

```mermaid
flowchart TD
  subgraph REQ["Diagnostic requests"]
    UDS["UDS 0x29 APCE or ACR"]
    LEG["Legacy UDS 0x27 seed and key"]
    SOVD["SOVD OAuth 2.0 bearer token"]
  end
  subgraph GATE["SWC-DIAG-AUTH-GATE"]
    HSM["HSM certificate and signature verification"]
    ROLE["Role and SID DID allowlist"]
    COND["Standstill voltage and safe-state gate"]
    CNT["Attempt counter and back-off"]
    DENY["NRC 0x33 0x34 0x36 0x37 and event log"]
  end
  subgraph OUT["Downstream"]
    ROUT["SWC-DIAG-UDS-ROUTER"]
    ADP["SWC-DIAG-SOVD-ADAPTER"]
  end
  UDS --> HSM
  LEG --> CNT
  SOVD --> HSM
  HSM --> ROLE
  CNT --> ROLE
  ROLE --> COND
  COND -->|"Pass"| ROUT
  COND -->|"Pass"| ADP
  HSM -->|"Invalid chain or token"| DENY
  CNT -->|"Attempt limit exceeded"| DENY
  COND -->|"Moving or low voltage"| DENY
```

```mermaid
flowchart TD
  START["Privileged UDS or SOVD request"]
  MECH{"0x29 Authentication presented"}
  LEG{"Legacy target and 0x27 permitted"}
  PROOF{"Certificate chain or ACR proof valid"}
  COND{"Standstill and voltage conditions met"}
  ROLE{"Role allows requested SID DID"}
  GRANT["Issue scoped role and forward request"]
  DENY["Return NRC 0x33 or 0x34 and log security event"]
  START --> MECH
  MECH -->|"Yes"| PROOF
  MECH -->|"No"| LEG
  LEG -->|"Yes"| PROOF
  LEG -->|"No"| DENY
  PROOF -->|"No"| DENY
  PROOF -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| ROLE
  ROLE -->|"No"| DENY
  ROLE -->|"Yes"| GRANT
```

```mermaid
sequenceDiagram
  participant T as "Authenticated tester or SOVD client"
  participant A as "SWC-DIAG-AUTH-GATE"
  participant H as "HSM and PKI"
  participant R as "SWC-DIAG-UDS-ROUTER"
  T->>A: "0x29 APCE certificate exchange or ACR challenge"
  A->>H: "Verify chain revocation and proof"
  H-->>A: "Valid role flash_writer"
  A->>A: "Check standstill supply voltage and safe-state flag"
  A->>R: "Scoped role token for 0x2E and 0x34 to 0x37"
  R-->>A: "Target positive response"
  A-->>T: "UDS 0x69 or SOVD 200 OK"
  Note over T,R: "Fault injection: attempt limit exceeded on legacy path"
  T->>A: "0x27 sendKey wrong key after 3 attempts"
  A-->>T: "NRC 0x37 requiredTimeDelayNotExpired"
  A->>A: "Increment DIAG_AUTH_DENIED and notify IDS"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (defensive condition check):**

```c
/* SWE4-DIAG-001: bounded, statically allocated authentication condition check */
#include <stdint.h>
#include <stdbool.h>

#define DIAG_AUTH_MAX_ATTEMPTS 3U
#define DIAG_STANDSTILL_KMH    5U
#define DIAG_MIN_VOLTAGE_MV    11000U

typedef struct {
    uint16_t speed_kmh;
    uint16_t supply_mv;
    uint8_t  failed_attempts;
    bool     safety_critical_active;
    bool     auth_role_verified;
} DiagAuthContext;

bool DiagAuth_PrivilegedAllowed(const DiagAuthContext *const ctx)
{
    bool allowed = false;

    if (ctx == NULL) {
        allowed = false;
    } else if ((ctx->auth_role_verified == true) &&
               (ctx->failed_attempts < DIAG_AUTH_MAX_ATTEMPTS) &&
               (ctx->safety_critical_active == false) &&
               (ctx->speed_kmh < DIAG_STANDSTILL_KMH) &&
               (ctx->supply_mv >= DIAG_MIN_VOLTAGE_MV)) {
        allowed = true;
    } else {
        allowed = false; /* fail-closed; caller emits DIAG_AUTH_DENIED */
    }
    return allowed;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Missing or invalid `0x29` proof / `0x27` key | HSM verify or `CompareKey` | NRC `0x33`/`0x34` *(illustrative)*; no write forwarded | `DIAG_AUTH_DENIED` |
| Repeated wrong key | Attempt counter | NRC `0x36` then `0x37` delay *(standard NRC semantics)* | `DIAG_AUTH_LOCKOUT` + IDS event |
| Vehicle moving or low voltage | `VehicleSpeed`, supply monitor | Deny write/flash; read-only remains available | `DIAG_AUTH_COND_FAIL` |
| SOVD OAuth token expired or wrong scope | JWKS/issuer validation | HTTP 401/403; no UDS mapping | `DIAG_SOVD_AUTH_DENIED` |

`**Implements**:` `SWE1-DIAG-001`, `REQ-DIAG-SEC-001`, `REQ-DIAG-SEC-005`, `REQ-DIAG-SF-001`. **Status**: Approved.
