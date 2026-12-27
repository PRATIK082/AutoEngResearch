# SWC-SOVD-AUTH-TLS

**Parent ECU:** `ECU-D8-SOVD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-d8-sovd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-d8-sovd.md).

### 4.3 `SWC-SOVD-AUTH-TLS` — TLS, OAuth 2.0 Role Resolution & Proximity Challenge Gate

**Role:** Secures HTTP connections with TLS per `SWS_DM_01371`, resolves OAuth bearer tokens through `SovdAuthorization` into DEXT `DiagnosticAuthRoles` derived for UDS `0x29` Authentication, and enforces `SovdProximityChallenge` proof before privileged operations (`EXP SOVD` §3.2.1). UDS `0x27` SecurityAccess is **never** exposed as a direct SOVD mechanism; it remains inside `ECU-SY-DCM` for legacy seeded targets only. **Partitioning / safety:** AP R25-11 DM security port + `ECU-SY-PKI`/`ECU-SY-HSM` client, QM / SEC.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | TLS client hello, OAuth 2.0 bearer token, proximity proof | TLS session with scoped role handle or HTTP 401 `insufficient-access-rights` (`SWS_DM_01376`) | `securePropsForTcp`, pinned issuer/JWKS, HSM-backed private key |
| Context | `VehicleSpeed`, standstill/voltage, `ECU-SY-SAFE` state, `StbM` timestamp | Gate open/closed for privileged SOVD operations | Standstill < 5 km/h *(illustrative)*, voltage > 11 V *(illustrative)* |
| Egress | Scoped role + proximity-verified flag | Authorised request to `SWC-SOVD-API-SERVER` and `SWC-SOVD-UDS-CDA` | Per-session revocable role; zero secret logging |

**Scheduling / calibration:** TLS handshake <= 2 s *(assumption)*; certificate/token validation delegated to HSM with bounded WCET <= 3 ms *(illustrative)*; proximity nonce TTL <= 30 s *(illustrative)*. Calibration: TLS version/cipher profile *(assumption)*, OAuth issuer/JWKS pins, `DiagnosticAccessPermission` matrix, proximity-exempt methods per DEXT special data group, attempt counter and back-off *(illustrative: 5 failures per 60 s)*.

```mermaid
flowchart TD
  subgraph IN["Client proofs"]
    TLS["TLS handshake and certificate chain"]
    TOK["OAuth 2.0 bearer token"]
    PROX["SovdProximityChallenge proof"]
  end
  subgraph CORE["SWC-SOVD-AUTH-TLS"]
    HSM["HSM and ECU-SY-PKI verification"]
    ROLE["SovdAuthorization to DiagnosticAuthRoles"]
    NONCE["Proximity nonce and TTL check"]
    COND["Standstill voltage and safe-state gate"]
    DENY["HTTP 401 insufficient-access-rights and event"]
  end
  subgraph OUT["Authorised path"]
    API["SWC-SOVD-API-SERVER"]
    CDA["SWC-SOVD-UDS-CDA"]
  end
  TLS --> HSM
  TOK --> ROLE
  HSM --> ROLE
  ROLE --> NONCE
  PROX --> NONCE
  NONCE --> COND
  COND -->|"Pass"| API
  COND -->|"Pass"| CDA
  ROLE -->|"Expired or over-scoped"| DENY
  NONCE -->|"Proof missing or stale"| DENY
  COND -->|"Moving or low voltage"| DENY
```

```mermaid
flowchart TD
  START["Incoming HTTPS SOVD request"]
  TLS{"TLS chain and securePropsForTcp valid"}
  TOK{"OAuth token issuer signature and scope valid"}
  PROX{"Proximity challenge required and satisfied"}
  ROLE{"DEXT DiagnosticAccessPermission allows method"}
  COND{"Standstill voltage and safe state OK"}
  GRANT["Issue scoped role and forward request"]
  DENY["HTTP 401 insufficient-access-rights and SOVD_AUTH_DENIED"]
  START --> TLS
  TLS -->|"No"| DENY
  TLS -->|"Yes"| TOK
  TOK -->|"No"| DENY
  TOK -->|"Yes"| PROX
  PROX -->|"No"| DENY
  PROX -->|"Yes"| ROLE
  ROLE -->|"No"| DENY
  ROLE -->|"Yes"| COND
  COND -->|"No"| DENY
  COND -->|"Yes"| GRANT
```

```mermaid
sequenceDiagram
  participant C as "SOVD client"
  participant A as "SWC-SOVD-AUTH-TLS"
  participant P as "ECU-SY-PKI and HSM"
  participant S as "SWC-SOVD-API-SERVER"
  C->>A: "HTTPS TLS and OAuth bearer token for privileged operation"
  A->>P: "Verify TLS chain and token issuer signature"
  P-->>A: "Valid role diagnostic_writer"
  A->>C: "Proximity challenge nonce"
  C->>A: "Proximity proof response"
  A->>A: "Check nonce TTL and standstill conditions"
  A->>S: "Scoped role and proximity verified"
  S-->>A: "Operation result JSON"
  A-->>C: "200 OK"
  Note over C,S: "Fault injection: expired token or direct 0x27 attempt"
  C->>A: "Request with expired token and 0x27 seed request"
  A-->>C: "HTTP 401 insufficient-access-rights and no 0x27 bridge"
  A->>A: "Increment SOVD_AUTH_DENIED and mirror to IDS"
```

**MISRA C:2025 / CERT C-oriented SWE.4 snippet (defensive authorisation gate):**

```c
/* SWE4-SOVD-001: bounded, statically allocated SOVD authorisation condition check */
#include <stdint.h>
#include <stdbool.h>

#define SOVD_AUTH_MAX_FAILURES  5U
#define SOVD_STANDSTILL_KMH     5U
#define SOVD_MIN_VOLTAGE_MV     11000U
#define SOVD_PROXIMITY_TTL_S    30U

typedef struct {
    uint16_t speed_kmh;
    uint16_t supply_mv;
    uint8_t  failed_attempts;
    uint16_t proximity_age_s;
    bool     tls_verified;
    bool     oauth_scope_valid;
    bool     proximity_verified;
    bool     safety_critical_active;
} SovdAuthContext;

bool SovdAuth_PrivilegedAllowed(const SovdAuthContext *const ctx)
{
    bool allowed = false;

    if (ctx == NULL) {
        allowed = false;
    } else if ((ctx->tls_verified == true) &&
               (ctx->oauth_scope_valid == true) &&
               (ctx->proximity_verified == true) &&
               (ctx->proximity_age_s <= SOVD_PROXIMITY_TTL_S) &&
               (ctx->failed_attempts < SOVD_AUTH_MAX_FAILURES) &&
               (ctx->safety_critical_active == false) &&
               (ctx->speed_kmh < SOVD_STANDSTILL_KMH) &&
               (ctx->supply_mv >= SOVD_MIN_VOLTAGE_MV)) {
        allowed = true;
    } else {
        allowed = false; /* fail-closed; caller emits SOVD_AUTH_DENIED */
    }
    return allowed;
}
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| TLS handshake or certificate chain failure | HSM/PKI verify | Drop connection, no resource dispatch | `SOVD_TLS_FAIL` |
| Expired/over-scoped OAuth token | `SovdAuthorization` + pinned JWKS | HTTP 401 `insufficient-access-rights` per `SWS_DM_01376`; no UDS mapping | `SOVD_AUTH_DENIED` |
| Missing or stale proximity proof | `SovdProximityChallenge` nonce age | Deny privileged operation, read-only remains | `SOVD_PROXIMITY_FAIL` |
| `0x27` injection at SOVD API | Method allowlist | No bridge to `0x27`; return HTTP 401/404 | `SOVD_AUTH_DENIED` + IDS event |

`**Implements**:` `SWE1-SOVD-001`, `REQ-SOVD-SEC-001`, `REQ-SOVD-SEC-002`, `REQ-SOVD-SEC-003`, `REQ-SOVD-DIA-002`. **Status**: Approved.
