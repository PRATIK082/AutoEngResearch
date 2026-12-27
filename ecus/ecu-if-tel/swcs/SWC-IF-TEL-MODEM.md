# SWC-IF-TEL-MODEM

**Parent ECU:** `ECU-IF-TEL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-tel.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-tel.md).

### 5.1 `SWC-IF-TEL-MODEM` — Modem & Radio Resource Manager

**Responsibility:** PLMN attach, PDU session and IMS bearer management, LTE/NR PC5 and Uu radio-resource authorisation, GNSS/RF link supervision, Wi-Fi/cellular coexistence and `v2x_link_quality` publication to `ECU-AD-V2X`. Traces `FR-TEL-001`, `FR-TEL-004`, `PERF-TEL-001`, `IF-TEL-004`, `ENV-TEL-003`.

#### 5.1.1 Block architecture (Diagram 3 — `flowchart`)

```mermaid
flowchart TD
  RF["RF front-end and antenna mux"] --> NAS["NAS and AS attach handler"]
  UICC["eUICC profile store"] --> NAS
  NAS --> PDU["PDU session and IMS bearer manager"]
  SIB["Serving-cell SIB and ME/UICC policy"] --> RES["PC5 and Uu radio resource arbiter"]
  GNSS["GNSS time and position input"] --> RES
  RES --> PC5["PC5 LTE/NR resource gate"]
  RES --> UU["Uu NR/E-UTRA resource gate"]
  PDU --> PRIO["IMS emergency priority arbiter"]
  PC5 --> PRIO
  PRIO --> TX["TX scheduler and RF power derate"]
  PRIO --> PUB["v2x_link_quality and tel_rssi publisher"]
  PUB --> CGW["SOME/IP to ECU-NW-CGW and ECU-AD-V2X"]
  TEMP["Modem and PA temperature sensors"] --> TX
  DEM["Dem event reporter"] --- NAS
  DEM --- RES
  DEM --- TX
```

#### 5.1.2 Decision flowchart — radio authorisation and emergency preemption (Diagram 4 — `flowchart`)

Traces `FR-TEL-004`, `PERF-TEL-002`, `SEC-TEL-001`; implements 3GPP TS 23.287 clause 5.1.2 radio-resource rules [R1] and IMS priority over PC5 [R1].

```mermaid
flowchart TD
  START["Radio resource request"] --> EM["Is IMS emergency session active"]
  EM -- "Yes" --> BLOCK["Block non-emergency PC5 TX"]
  BLOCK --> IMS["Grant IMS emergency Uu bearer"]
  EM -- "No" --> SERV["UE served by NR or E-UTRA cell"]
  SERV -- "Yes" --> SIB["Cell provides V2X radio resources"]
  SIB -- "Yes" --> USECELL["Use cell radio resource description"]
  SIB -- "No" --> NORX["Do not TX on cell carrier"]
  SERV -- "No" --> PROV["Operator-managed or non-operator-managed provision"]
  PROV -- "Provisioned and authorised" --> OUTCOV["Search authorised PLMN then use ME/UICC provision"]
  PROV -- "Missing or unauthorised" --> DENY["Deny PC5 TX and report Dem"]
  USECELL --> POL["Check PC5 security policy with SWC-IF-TEL-V2XSEC"]
  OUTCOV --> POL
  POL -- "REQUIRED and security inactive" --> DENY
  POL -- "Allowed" --> TX["Schedule TX and update v2x_link_quality"]
  IMS --> END["Commit radio state"]
  NORX --> END
  DENY --> END
  TX --> END
```

#### 5.1.3 Interaction sequence — attach, link loss and IMS preemption (Diagram 5 — `sequenceDiagram`)

Traces `UC-TEL-001`, `UC-TEL-004`, `IF-TEL-004`, `PERF-TEL-002`.

```mermaid
sequenceDiagram
  participant PWR as "ECU-EN-PWR"
  participant MOD as "SWC-IF-TEL-MODEM"
  participant UICC as "eUICC and HSM"
  participant RAN as "5G NR or E-UTRA RAN"
  participant V2X as "ECU-AD-V2X"
  participant SEC as "SWC-IF-TEL-V2XSEC"
  participant ECL as "SWC-IF-TEL-ECLDIAG"
  PWR->>MOD: "power_mode = RUN"
  MOD->>UICC: "Request profile and auth vector"
  UICC-->>MOD: "Authenticated profile handle"
  MOD->>RAN: "NAS attach and PDU session establishment"
  RAN-->>MOD: "Registration accepted and radio resource description"
  MOD->>SEC: "Request V2X service authorisation"
  SEC-->>MOD: "Authorised PSIDs and security policy"
  MOD->>V2X: "Publish v2x_link_quality and pc5_rat_state"
  Note over MOD,V2X: "Out-of-coverage: fall back to ME/UICC provisioned PC5 resources only if authorised"
  ECL->>MOD: "Emergency IMS session requested"
  MOD->>V2X: "Suspend non-emergency PC5 transmission"
  Note over MOD,V2X: "3GPP TS 23.287 clause 5.2.1: IMS emergency session takes priority over PC5 V2X"
  MOD->>RAN: "Establish IMS emergency Uu bearer"
  RAN-->>MOD: "Emergency bearer active"
  MOD-->>ECL: "Emergency radio ready"
```

#### 5.1.4 State machine — modem and radio resource states (Diagram 6 — `stateDiagram-v2`)

Traces `SWE3-TEL-001` and `FR-TEL-001` / `FR-TEL-004`.

```mermaid
stateDiagram-v2
  state "SIM_Locked" as M0
  state "PLMN_Selecting" as M1
  state "Attached_Data" as M2
  state "PC5_Active" as M3
  state "IMS_Emergency" as M4
  state "RF_Derate" as M5
  state "No_Service" as M6
  [*] --> M0: "Power valid"
  M0 --> M1: "eUICC authenticated"
  M0 --> M6: "No UICC or PIN blocked"
  M1 --> M2: "PDU session established"
  M1 --> M6: "Attach failed"
  M2 --> M3: "PC5 authorised and policy met"
  M3 --> M2: "PC5 released"
  M2 --> M4: "IMS emergency trigger"
  M3 --> M4: "IMS emergency trigger"
  M4 --> M2: "Emergency ended"
  M2 --> M5: "Junction temperature above derate threshold"
  M3 --> M5: "Junction temperature above derate threshold"
  M5 --> M2: "Temperature recovered"
  M2 --> M6: "Out of coverage"
  M3 --> M6: "Authorisation revoked"
  M6 --> M1: "Coverage or provision recovered"
  M6 --> M4: "SRS crash or SOS press"
```

#### 5.1.5 SWC contract tables

| Aspect | Specification | Source / marker |
|---|---|---|
| Inputs | `power_mode`, `shed_level` (CAN FD E2E), `srs_crash` / `sos_trig` via `SWC-IF-TEL-ECLDIAG`, eUICC auth handle, serving-cell SIB radio-resource description, GNSS time/position, `modem_temp` / `pa_temp`, V2X service authorisation and security policy from `SWC-IF-TEL-V2XSEC`, `v2x_service_authorization` | [R1][R2] + D5 `IF-IF-004` |
| Outputs | `tel_rssi`, `sim_state`, `data_session`, `gnss_pos`, `v2x_link_quality`, `cam_relay` context, `pc5_rat_state`, `ims_emergency_active`, Dem events | D5 §6 `ECU-IF-TEL` signal set + *(assumption)* extensions |
| Scheduling | 10 ms cyclic radio-resource and E2E supervision runnable on `ZCU-FL` CP core *(illustrative)*; 100 ms SOME/IP publication task *(illustrative)*; event-triggered IMS preemption with priority above all non-emergency runnables *(assumption)*; HSM auth handled asynchronously with 200 ms timeout *(illustrative)* | *(illustrative / assumption)* |
| Calibration | PLMN retry count *(illustrative 5)*, attach timer *(illustrative 3 s)*, RSSI hysteresis *(illustrative 3 dB)*, RF derate threshold 90 degC *(illustrative)*, PC5 carrier priority table, Geographical Area provisioning per 3GPP TS 23.287 [R1], GNSS trust-confidence threshold *(assumption)* | [R1] + *(illustrative / assumption)* |
| Failure modes / DTC | No UICC / SIM lock `B22A1` *(illustrative)*; attach failure or out-of-coverage `U2103` *(illustrative)*; missed `power_mode` `U0100` *(illustrative)*; PC5 unauthorised TX attempt -> security event + `U3000` *(illustrative)*; PA overtemperature `B1342` *(illustrative)*; watchdog reset -> `U3000` *(illustrative)* | D5 `DIAG-IF-003` + *(illustrative assignments)* |
| UDS handling | `0x19` ReadDTCInformation + `0x22` DID `F190` VIN / `F195` SW version *(illustrative)*; `0x31` RF loopback routine aborts when `ims_emergency_active = true` *(assumption)*; `0x85` cannot clear emergency-related DFCs | [R6] + *(assumption)* |
