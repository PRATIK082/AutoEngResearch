# SWC-IF-ECL-TRIG

**Parent ECU:** `ECU-IF-ECL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-ecl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-ecl.md).

### 5.1 `SWC-IF-ECL-TRIG` — Emergency Trigger & Backup Power Supervisor

**Responsibility:** De-bounce and arbitrate hardwired `srs_crash` and `sos_trig`, enforce dual-inverted emergency-enable storage, command backup-supply switchover, and supervise `power_mode` / `shed_level`. AUTOSAR **Classic (CP)** ASIL-B *(illustrative)* on `ZCU-FL`. Traces `FR-ECL-001`, `FR-ECL-002`, `SAF-ECL-001`..`003`, `ENV-ECL-004`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  SRS["Hardwired srs_crash input"] --> DB["Debounce and dual-inverted latch"]
  SOS["Manual SOS switch"] --> DB
  PWR["CAN FD E2E power_mode and shed_level"] --> E2E["CRC counter deadline check"]
  E2E --> ARB["Emergency priority arbiter"]
  DB --> ARB
  BKP["Backup supply charge and voltage monitor"] --> ARB
  ARB --> SW["Backup supply switchover command"]
  ARB --> WAKE["Wake MSD and AUDIO SWCs"]
  ARB --> LAMP["ecall_fault_lamp request"]
  ARB --> DEM["Dem event and snapshot reporter"]
  WD["Independent watchdog"] --- ARB
```

#### 5.1.2 Decision flowchart — trigger validation and fail-safe branch (Diagram 4 — `flowchart`)

Traces `SAF-ECL-002`, `SAF-ECL-003`, `FR-ECL-002`; implements the dual-inverted fail-safe rule *(illustrative)*.

```mermaid
flowchart TD
  START["Trigger input sampled"] --> INV["Dual-inverted latch agrees"]
  INV -- "No" --> FS["Fail-safe: hold no-call and latch B1342"]
  INV -- "Yes" --> DEB["Debounce window passed"]
  DEB -- "No" --> FS
  DEB -- "Yes" --> E2E["power_mode E2E valid or backup active"]
  E2E -- "No" --> BK["Force backup supply and continue"]
  E2E -- "Yes" --> ORIG["Activate MSD and AUDIO"]
  BK --> ORIG
  ORIG --> CHK["Backup supply above minimum duty threshold"]
  CHK -- "No" --> LAMP["Fail-safe: assert visual fault lamp and DFC B1291"]
  CHK -- "Yes" --> CALL["Commit emergency call sequence"]
  FS --> DEM["Report Dem event and gPTP snapshot"]
  LAMP --> DEM
  CALL --> END["End"]
  DEM --> END
```

#### 5.1.3 Interaction sequence — SRS crash, power collapse and status mirror (Diagram 5 — `sequenceDiagram`)

Traces `UC-ECL-002`, `UC-ECL-005`, `IF-ECL-001`.

```mermaid
sequenceDiagram
  participant SRS as "ECU-CH-SRS"
  participant TRIG as "SWC-IF-ECL-TRIG"
  participant BKP as "Backup supply"
  participant MSD as "SWC-IF-ECL-MSD"
  participant AUD as "SWC-IF-ECL-AUDIO"
  participant PWR as "ECU-EN-PWR"
  participant HPC as "HPC-CENTRAL status proxy"
  SRS->>TRIG: "Hardwired srs_crash pulse"
  TRIG->>TRIG: "Dual-inverted latch and debounce"
  PWR-->>TRIG: "CAN FD power_mode = CRANK_LOSS"
  TRIG->>BKP: "Switch to independent backup supply"
  BKP-->>TRIG: "Backup voltage within duty envelope"
  TRIG->>MSD: "Originate eCall with SRS trigger source"
  TRIG->>AUD: "Open PSAP voice and fault-lamp channel"
  TRIG-->>HPC: "Best-effort ecall_state = ORIGINATING"
  Note over TRIG,HPC: "Status mirror is non-essential and call continues if HPC is unavailable"
  MSD-->>TRIG: "MSD transmit acknowledged"
  AUD-->>TRIG: "Bidirectional voice active"
```

#### 5.1.4 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Partitioning | AUTOSAR CP `SWC-IF-ECL-TRIG`, ASIL-B *(illustrative)*, lockstep core on `ZCU-FL` | D5 §6 + *(assumption)* |
| Inputs | Hardwired `srs_crash`, `sos_trig`; CAN FD E2E `power_mode`, `shed_level`; `backup_voltage`, `backup_soc`, watchdog status | D5 `IF-IF-005` + *(assumption)* |
| Outputs | `ecall_trigger`, `backup_active`, `ecall_state`, `ecall_fault_lamp`, Dem events, status proxy field | D5 §6 signal set + *(assumption)* |
| Scheduling | 10 ms cyclic E2E and supply supervision; event-triggered hardwired ISR <= 1 ms *(illustrative)*; priority above all comfort runnables | *(illustrative / assumption)* |
| Calibration | SOS debounce 200 ms *(illustrative)*, SRS validation window 50 ms *(illustrative)*, backup undervoltage threshold *(assumption)*, shed order [R1] | *(illustrative)* + [R1] |
| Failure modes / DTC | Lost `srs_crash` E2E `U0100` *(illustrative)*; backup supply depleted `B1291` *(illustrative)*; dual-inverted latch mismatch `B1342` *(illustrative)*; watchdog reset `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative)* |
| UDS handling | `0x19` DFC + snapshot `power_mode` / `backup_soc`; `0x31` trigger-loop self-test aborts while `backup_active = true`; `0x85` cannot mask safety events | [R7] + *(assumption)* |
