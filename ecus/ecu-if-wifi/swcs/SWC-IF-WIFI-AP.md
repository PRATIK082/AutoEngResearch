# SWC-IF-WIFI-AP

**Parent ECU:** `ECU-IF-WIFI`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-wifi.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-wifi.md).

### 5.1 `SWC-IF-WIFI-AP` — Guest AP & VLAN Containment

**Responsibility:** Operate the WPA3 cabin access point, enforce guest VLAN, client isolation and NAT, apply firewall rules from `ECU-SY-SEC`, and shut down on shed or emergency priority. AUTOSAR **Adaptive (AP)** QM partition on `ZCU-FL`. Traces `FR-WIFI-001`, `FR-WIFI-002`, `FR-WIFI-006`, `SEC-WIFI-001`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  CFG["Regional channel and power coding"] --> AP["WPA3 SAE AP controller"]
  RAD["RF front-end and band switch"] --> AP
  FW["ECU-SY-SEC firewall rule set"] --> VLAN["Guest VLAN and client isolation"]
  AP --> VLAN
  VLAN --> NAT["NAT and DHCP guest scope"]
  NAT --> CLT["Guest phones"]
  VLAN --> AUDIT["Flow audit and IdsM reporter"]
  PWR["CAN FD E2E shed_level"] --> PRIO["Shed and emergency priority gate"]
  ECL["ecall_active priority"] --> PRIO
  PRIO --> AP
  PRIO --> VLAN
  PRIO --> DEM["Dem event reporter"]
```

#### 5.1.2 Decision flowchart — guest admission and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SEC-WIFI-001`, `FR-WIFI-006`; enforces WPA3-only policy *(assumption)*.

```mermaid
flowchart TD
  START["Guest association request"] --> POL["Firewall and VLAN policy loaded"]
  POL -- "No" --> FS["Fail-safe: keep AP disabled and report U3000"]
  POL -- "Yes" --> WPA["WPA3 SAE handshake valid"]
  WPA -- "No" --> REJ["Reject association and log security event"]
  WPA -- "Yes" --> SHED["Shed level low and no eCall priority"]
  SHED -- "No" --> OFF["Fail-safe: disable hotspot within 100 ms"]
  SHED -- "Yes" --> VLAN["Assign guest VLAN with client isolation"]
  VLAN --> NAT["NAT only and no safety-bus route"]
  NAT --> MON["Monitor for anomaly"]
  MON -- "Anomaly detected" --> QUAR["Fail-safe: quarantine VLAN and disable AP"]
  MON -- "Normal" --> OK["Guest session active"]
  FS --> END["End"]
  REJ --> END
  OFF --> END
  QUAR --> END
  OK --> END
```

#### 5.1.3 Interaction sequence — boot, guest session and shed (Diagram 5 — `sequenceDiagram`)

Traces `UC-WIFI-002`, `UC-WIFI-006`, `IF-WIFI-001`.

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant SEC as "ECU-SY-SEC and ECU-NW-FW"
  participant AP as "SWC-IF-WIFI-AP"
  participant CLT as "Guest phone"
  participant ECL as "ECU-IF-ECL"
  participant IDS as "ECU-SY-SOC"
  PWR->>AP: "power_mode = RUN"
  AP->>SEC: "Request firewall and VLAN policy"
  SEC-->>AP: "Allowlist loaded and VLAN isolated"
  CLT->>AP: "WPA3 SAE association"
  AP->>SEC: "Verify guest credential and band policy"
  SEC-->>AP: "Admitted to guest VLAN"
  AP-->>CLT: "DHCP lease with client isolation"
  ECL->>AP: "Emergency priority asserted"
  AP->>AP: "Disable hotspot and clear guest leases"
  AP->>IDS: "gPTP-stamped containment event"
```

#### 5.1.4 State machine — AP containment states (Diagram 6 — `stateDiagram-v2`)

```mermaid
stateDiagram-v2
  state "AP_Disabled" as A0
  state "Policy_Sync" as A1
  state "Beaconing" as A2
  state "Guest_Associated" as A3
  state "Quarantine" as A4
  [*] --> A0: "Boot"
  A0 --> A1: "KL30 stable"
  A1 --> A2: "Policy loaded"
  A1 --> A4: "Policy invalid"
  A2 --> A3: "WPA3 admission"
  A3 --> A2: "Guest disconnected"
  A3 --> A4: "Rogue client or VLAN escape"
  A2 --> A4: "RF jam detected"
  A4 --> A1: "Containment reset"
  A2 --> A0: "Shed or eCall priority"
  A3 --> A0: "Shed or eCall priority"
```

#### 5.1.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR AP `SWC-IF-WIFI-AP`, QM, `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | `power_mode`, `shed_level` (CAN FD E2E), `ecall_active`, firewall/VLAN rules, regional channel/power coding | [R1][R6] |
| Outputs | `hotspot_state`, guest VLAN flows, IdsM events, Dem events | D5 §6 signal set + *(assumption)* |
| Scheduling | 100 ms policy/supervision task *(illustrative)*; event-driven association with 100 ms shed shutdown *(illustrative)* | *(illustrative)* |
| Calibration | Channel plan, max TX power per UN R10 RF statement [R1], client isolation timer *(illustrative)*, shed priority | [R1] + *(illustrative)* |
| Failure modes / DTC | Lost `power_mode` `U0100` *(illustrative)*; RF/antenna fault `U2101` *(illustrative)*; policy violation `U3000` *(illustrative)*; internal fault `B1342` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` / `0x22` DID `hotspot_state` and `F190` / `F195`; `0x31` WPA3 self-test requires `0x29` Authentication; `0x85` never masks security events | [R5][R6] |
