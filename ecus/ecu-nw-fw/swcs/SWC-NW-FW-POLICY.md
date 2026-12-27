# SWC-NW-FW-POLICY

**Parent ECU:** `ECU-NW-FW`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-fw.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-fw.md).

### 4.1 `SWC-NW-FW-POLICY` — Deny-by-Default Rule Engine & Trust-Zone Map

**Role:** AUTOSAR AP R24-11 Firewall functional cluster application implementing HSM-verified rule tables, VLAN trust-zone mapping, SOME/IP service-ID and DoIP logical-address admission, and the immutable hardcoded safety allowlist. **Safety/security:** ASIL-B / SEC. **Status**: Approved · `**Implements**: REQ-FW-FR-001, REQ-FW-SF-002, REQ-FW-CFG-001, REQ-FW-CFG-003`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Ingress | VLAN-tagged Ethernet frames, SOME/IP-SD entries, DoIP activation payload `0x0005`, SecOC CAN FD group status | Allow / drop decision, mirrored copy hint | HSM-signed rule table CRC; dual-inverted policy state |
| Control | Signed variant policy from `ECU-SY-UCM`, `0x29` auth result, `StbM` sync status | Active table pointer, fail-closed bitmap, Dem DFC | `0x2E`/`0x31` gated by `0x29`; LKG fallback |
| Safety | `ZoneHeartbeat`, gPTP `Sync`/`Follow_Up`, `ECU-SY-SAFE` supervision flags | Unconditional allowlist pass | Immutable, versioned with boot image |

**Scheduling:** `Runnable_FwPolicyRx` event-driven per ingress frame on AP real-time worker; `Runnable_FwPolicyCrc` 100 ms *(illustrative)*; `Runnable_FwFailClosed` watchdog <= 20 ms *(illustrative)*. TCAM hardware lookup target <= 10 us *(illustrative)*, CPU <= 20 % *(illustrative)*.

**Calibration / configuration:** <= 4096 TCAM rules *(illustrative)*, trust-zone VLAN IDs, service-ID/instance allowlists, DoIP logical-address map, `LKG` retry count <= 3 *(illustrative)*, safety allowlist MAC/VLAN tuples fixed at build.

```mermaid
flowchart TD
  subgraph IN["Policy inputs"]
    FR["VLAN tagged ingress frame"]
    SD["SOME-IP-SD or DoIP activation metadata"]
    TBL["HSM signed dual-inverted rule table"]
    ALL["Immutable safety allowlist"]
  end
  subgraph CORE["SWC-NW-FW-POLICY"]
    CRC["Rule CRC and signature check"]
    TCAM["TCAM lookup VLAN MAC service ID logical address"]
    TOK["Token-bucket consultation"]
    SAFE["Safety allowlist override"]
    DEC["Allow or deny decision"]
    DEM["Dem DFC and SEv report"]
  end
  subgraph OUT["Outputs"]
    FWD["Forward to trusted VLAN and CGW"]
    DRP["Drop frame and mirror"]
    FC["Fail-closed external ingress"]
  end
  FR --> CRC
  SD --> CRC
  TBL --> CRC
  CRC --> TCAM
  ALL --> SAFE
  TCAM --> TOK
  TOK --> DEC
  SAFE --> DEC
  DEC -->|"Allow"| FWD
  DEC -->|"Deny"| DRP
  CRC -->|"CRC or signature mismatch"| FC
  DEC --> DEM
  FC --> DEM
```

```mermaid
flowchart TD
  START["Ingress frame or policy health event"]
  HLT{"Rule engine watchdog and HSM health OK"}
  CRC{"Dual-inverted policy CRC valid"}
  ALLOW{"Tuple matches immutable safety allowlist"}
  RULE{"Explicit allowlist rule match and token available"}
  FWD["Forward frame"]
  LKG["Load last-known-good signed policy"]
  FC["Fail closed external and consumer ingress safety allowlist retained"]
  DRP["Drop frame emit SEv and optional Dem DFC"]
  START --> HLT
  HLT -->|"No"| FC
  HLT -->|"Yes"| CRC
  CRC -->|"No"| LKG
  LKG --> ALLOW
  CRC -->|"Yes"| ALLOW
  ALLOW -->|"Yes"| FWD
  ALLOW -->|"No"| RULE
  RULE -->|"Yes"| FWD
  RULE -->|"No"| DRP
  LKG -->|"LKG CRC also invalid"| FC
```

```mermaid
sequenceDiagram
  participant EXT as "External QM VLAN node"
  participant FW as "SWC-NW-FW-POLICY"
  participant HSM as "HSM and boot verifier"
  participant DEM as "Dem and IdsM"
  participant CGW as "ECU-NW-CGW"
  HSM->>FW: "Verified signed policy table and CRC"
  FW->>FW: "Install dual-inverted rule state and safety allowlist"
  EXT->>FW: "SOME-IP-SD OfferService on unlisted service ID"
  FW->>FW: "TCAM lookup deny by default"
  FW->>DEM: "Report SEv FW_UNLISTED_SERVICE and Dem FW_POLICY_DENY"
  FW--xEXT: "Drop offer and mirror to IDS"
  EXT->>FW: "Allowed ZoneHeartbeat class-A frame"
  FW->>CGW: "Forward via immutable safety allowlist"
  Note over FW,HSM: "Fault injection: corrupt active policy CRC"
  HSM->>FW: "CRC mismatch on 100 ms check"
  FW->>FW: "Load last-known-good signed table preserve safety allowlist"
  FW->>DEM: "Report FW_LKG_TABLE_ACTIVE"
```

```mermaid
stateDiagram-v2
  [*] --> BOOT_DENY
  BOOT_DENY --> ACTIVE: "HSM signature and dual CRC OK"
  BOOT_DENY --> POLICY_FAULT: "No signed table valid"
  ACTIVE --> FILTERING: "Allowlisted frame admitted"
  FILTERING --> ACTIVE: "Decision complete"
  ACTIVE --> RATE_LIMITED: "Token bucket exhausted"
  RATE_LIMITED --> ACTIVE: "Bucket refilled"
  ACTIVE --> LKG_ACTIVE: "Active table CRC mismatch"
  POLICY_FAULT --> LKG_ACTIVE: "Last-known-good table verified"
  LKG_ACTIVE --> ACTIVE: "Signed replacement installed"
  LKG_ACTIVE --> FAIL_CLOSED: "LKG invalid or watchdog expired"
  FAIL_CLOSED --> BOOT_DENY: "Recovery and reinit"
  FAIL_CLOSED --> [*]
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Policy CRC or HSM signature mismatch | Boot + 100 ms CRC task *(illustrative)* | Load LKG; else fail-closed with safety allowlist | `FW_POLICY_CRC`, `FW_LKG_TABLE_ACTIVE` via `0x19` |
| Rule-engine watchdog expiry / TCAM fault | Lockstep monitor + watchdog <= 20 ms *(illustrative)* | Inhibit external ingress, preserve safety allowlist | `FW_RULE_ENGINE_FAULT` |
| Unlisted service / DoIP logical address | TCAM deny | Drop, SEv to IdsM, IDS mirror | `FW_POLICY_DENY` SEv/QSEv; no target DTC |
| Diagnostic policy write without `0x29` | Dcm auth gate | Reject, NRC `0x34` *(illustrative)* | `FW_AUTH_DENIED` SEv |

**SWE.4 MISRA C:2025 / CERT C pattern (policy decision guard):**

```c
/* MISRA C:2025 / CERT C compliant fail-closed rule evaluation */
#include <stdint.h>
#include <stdbool.h>
#include "fw_policy_types.h"

static bool Fw_PolicyCrcValid(const Fw_PolicyTable *tbl)
{
    uint32_t calc;
    if ((tbl == NULL) || (tbl->rule_count > FW_MAX_RULES)) {
        return false;                       /* CERT C ARR30-C: explicit bound */
    }
    calc = Fw_Crc32(tbl->rules, tbl->rule_count * sizeof(Fw_RuleType));
    return (calc == tbl->crc) && (tbl->signature_ok != 0U);
}

Fw_DecisionType Fw_EvaluateIngress(const Fw_PolicyTable *tbl,
                                   const Fw_FrameMeta *frame,
                                   bool token_available)
{
    uint32_t idx;
    if (!Fw_PolicyCrcValid(tbl) || (frame == NULL)) {
        return FW_DECISION_FAIL_CLOSED;     /* never permit-all on fault */
    }
    if (Fw_IsSafetyAllowlistTuple(frame->vlan_id, frame->mac_src) != 0U) {
        return FW_DECISION_ALLOW;           /* immutable heartbeat/time path */
    }
    for (idx = 0U; idx < tbl->rule_count; ++idx) { /* bounded loop, no malloc */
        if (Fw_RuleMatches(&tbl->rules[idx], frame) != 0U) {
            return token_available ? FW_DECISION_ALLOW : FW_DECISION_DROP;
        }
    }
    return FW_DECISION_DROP;                /* deny by default */
}
```

---
