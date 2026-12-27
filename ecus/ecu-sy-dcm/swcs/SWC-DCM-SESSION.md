# SWC-DCM-SESSION

**Parent ECU:** `ECU-SY-DCM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-dcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-dcm.md).

### 6.2 `SWC-DCM-SESSION` — UDS Session & Timer Control

**Block architecture (SWE.2).**

```mermaid
flowchart LR
  subgraph IN["Session triggers"]
    SID10["0x10 session request"]
    TICK["1 ms timer and 0x3E TesterPresent"]
    PROG["Programming gate from ECU-SY-UCM"]
  end
  subgraph MOD["SWC-DCM-SESSION internals"]
    FSM["Session FSM"]
    P2["P2 and P2* watchdog"]
    S3["S3Server supervision"]
    RESTORE["0x85 and 0x28 restore manager"]
  end
  subgraph OUT["Outputs"]
    STATE["Active session and auth freshness"]
    PEND["NRC 0x78 response pending"]
    REST["Communication and DTC restore commands"]
  end
  SID10 --> FSM
  TICK --> P2
  TICK --> S3
  PROG --> FSM
  FSM --> STATE
  P2 --> PEND
  S3 --> FSM
  FSM --> RESTORE
  RESTORE --> REST
```

**Decision flowchart (SWE.3).**

```mermaid
flowchart TD
  START["Session or timer event"] --> AUTH["0x10 0x02 or 0x03 allowed by auth and vehicle state"]
  AUTH -->|"No"| NRC["Return NRC 0x22 or 0x34 and remain in default session"]
  AUTH -->|"Yes"| SWITCH["Switch session and apply 0x85 02 and 0x28"]
  SWITCH --> P2["Response within P2 or send NRC 0x78 before P2"]
  P2 --> ACTIVE["Supervise S3Server and pending operations"]
  ACTIVE --> TIMEOUT["S3 or programming timeout"]
  TIMEOUT -->|"Yes"| FALL["Safe fallback restore 0x85 01 and 0x28 01 and return to default session"]
  TIMEOUT -->|"No"| ACTIVE
```

**Interaction sequence (SWE.2 / SWE.3).**

```mermaid
sequenceDiagram
  participant TST as "UDS tester"
  participant SES as "SWC-DCM-SESSION"
  participant AUTH as "SWC-DCM-AUTH"
  participant DEM as "ECU-SY-DEM"
  participant UCM as "ECU-SY-UCM"
  TST->>SES: "0x10 0x02 enterProgrammingSession"
  SES->>AUTH: "Authentication level and vehicle state query"
  AUTH-->>SES: "Authorised or denied"
  SES->>DEM: "0x85 02 ControlDTCSetting off on affected targets"
  SES->>UCM: "Programming session gate open"
  SES-->>TST: "Positive response within P2"
  TST->>SES: "0x3E TesterPresent keep alive"
  SES->>SES: "Refresh S3Server"
  SES->>DEM: "0x85 01 restore on commit or S3 timeout"
  SES->>UCM: "Programming gate closed"
```

**State machine (SWE.3).**

```mermaid
stateDiagram-v2
  state "Default session" as DEF
  state "Extended diagnostic" as EXT
  state "Programming pending auth" as PND
  state "Programming active" as PRG
  state "Safe restore" as RST
  [*] --> DEF
  DEF --> EXT: "0x10 0x03 and auth pass"
  DEF --> PND: "0x10 0x02 requested"
  PND --> PRG: "0x29 auth and standstill voltage pass"
  PND --> DEF: "Auth denied or conditions fail"
  PRG --> RST: "Commit rollback S3 timeout or power cycle"
  EXT --> DEF: "S3 timeout"
  RST --> DEF: "0x85 01 and 0x28 01 restored and verified"
```

**Contract, scheduling, calibration and failure modes.**

| Aspect | Specification |
|---|---|
| Ports / I-O | Inputs: `SessionReq_IF`, `TimerTick_IF`, `AuthLevel_IF`, `UcmGate_IF`. Outputs: `SessionState_IF`, `DtcSettingCtrl_IF`, `CommCtrl_IF`, `PendingResp_IF`. |
| Scheduling | 1 ms cyclic timer, WCET <= 100 us *(illustrative)*; P2/P2*/S3 timers sourced from synchronised system time. |
| Calibration | P2 <= 50 ms, P2* <= 5000 ms, S3 5000 ms *(standard defaults)*; programming-session timeout *(illustrative)*. |
| Failure modes | S3 expiry mid-programming, missed `0x78` pending, failed `0x85 01` restore, power loss during session, stale auth level. |
| DTC / UDS | Symbolic `SY_DCM_SESSION_TIMEOUT`, `SY_DCM_RESTORE_FAIL` *(illustrative)* via `ECU-SY-DEM`, UDS `0x19`; default session always active after reset. |
| SWE.3 / SWE.4 guards | Monotone session-state enum, explicit restore table with confirmation, timer saturation guard, no implicit privilege retention across sessions. |

**MISRA / CERT-oriented C guard pattern (SWE.4).**

```c
/* SWE.4: session gate with explicit default-deny and fail-safe restore */
#include <stdint.h>
#include <stdbool.h>

#define DCM_SESS_DEFAULT   0U
#define DCM_SESS_EXTENDED  3U
#define DCM_SESS_PROGRAM   2U
#define DCM_AUTH_NONE      0U
#define DCM_AUTH_APCE      2U

typedef struct {
    uint8_t session;
    uint8_t auth_level;
    bool    standstill_ok;
    bool    voltage_ok;
    bool    restore_pending;
} Dcm_SessionStateType;

bool Dcm_AllowPrivilegedSession(const Dcm_SessionStateType *state, uint8_t requested)
{
    if (state == NULL) {
        return false; /* fail closed on invalid state pointer */
    }
    if (state->restore_pending) {
        return false; /* complete 0x85 01 and 0x28 01 restore first */
    }
    if (requested == DCM_SESS_EXTENDED) {
        return (state->auth_level >= DCM_AUTH_APCE);
    }
    if (requested == DCM_SESS_PROGRAM) {
        return ((state->auth_level >= DCM_AUTH_APCE) &&
                state->standstill_ok && state->voltage_ok);
    }
    return (requested == DCM_SESS_DEFAULT); /* default deny for unknown values */
}
```
