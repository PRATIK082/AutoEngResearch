# ECU-BD-BCM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-BCM` is a **logical ECU function**, not a discrete metal box: it is the body-control aggregate partitioned across `ZCU-FL` (primary) and `ZCU-RL` (mirrored peer), owning vehicle-state and power-mode arbitration, central lock/alarm policy, lamp and low-power actuator drive with electronic fuse (eFuse) supervision, and CAN FD/LIN/Diagnostics gateway duties [D4 domain derivation](../domains/04-body-comfort-lighting.md) section 6. It consumes policy from `HPC-CENTRAL` over service-oriented Ethernet, actuates local high-side outputs and commands LIN responders (door modules, rain/light sensor, interior/ambient lighting, switch matrices), and keeps the safety-relevant escape path (crash unlock, compliant exterior lighting) independent of central compute availability.

1. **Boot and state reconstruction.** HSM-verified A/B slot selection boots an AUTOSAR Classic Platform (CP) R24-11 image. `SWC-BCM-PWRMODE` reconstructs last confirmed lock, alarm-armed and lamp states from CRC-checked double-buffered NVM; corrupt or absent NVM defaults to `AJAR_UNKNOWN`, alarm disarmed and lamps safe-off *(assumption)*.
2. **Wake qualification.** KL30-fed wake inputs (PEPS LF/UWB, local switch matrix, LIN responder wake, CAN FD partial networking) qualify in the system basis chip (SBC) before the MCU leaves sleep; `ECU-EN-PWR` / `ECU-EN-EFUSE` distribute power-mode and shed commands *(assumption)*.
3. **Authority and message validation.** CAN FD command I-PDUs are checked by AUTOSAR SecOC (MAC + freshness counter via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE) before delivery to SWCs [Ref 1, Ref 2, Ref 3]. Comfort authentication never blocks the independently E2E-monitored `CrashUnlockReq` from `ECU-CH-SRS` [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
4. **Power-mode arbitration.** `SWC-BCM-PWRMODE` arbitrates KL15, wake source, SOME/IP power mode, crank dip and crash escalation with fixed priority; on loss of `PowerModeState` it holds the last safe local state rather than transitioning to an unverified mode *(assumption)*.
5. **Lamp and actuator supervision.** `SWC-BCM-LAMP-EFUSE` drives high-side/eFuse channels with current-sense and temperature feedback, detects open load, short to ground/battery and overcurrent, and enforces thermal derating and hardware trip independence from software [Ref 5, Ref 6].
6. **Gateway and diagnostics.** `SWC-BCM-GW-DIAG` routes CAN FD ↔ LIN signal frames, performs UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` gatewaying to LIN responders over `0x3C`/`0x3D`, and gates protected writes behind `0x27` SecurityAccess / `0x29` Authentication [Ref 4, Ref 5, Ref 6, Ref 9].
7. **Safe-state and load shedding.** During cold-crank dip or thermal stress, comfort loads are shed before exterior lighting, PEPS wake and emergency unlock; on `ZCU-FL` heartbeat loss `ZCU-RL` enters `DEGRADED_ZONE` and takes over configurable non-safety loads [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.
8. **Service and update lifecycle.** DoIP/UDS diagnostic sessions and signed A/B image updates preserve lock state and fail-safe output defaults on rollback; security events are forwarded to `ECU-SY-SEC` without exposing key material *(assumption)*.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-BCM` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / not primary.** BCM owns ASIL-B *(illustrative)* body policy; local anti-pinch reversal and wiper stall cut-off stay in the ZCU I/O island with FHTI <= 200 ms *(illustrative)*, so no separate discrete edge ECU is created by BCM [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** CAN FD zone access, LIN 2.2A commander channels, high-side/eFuse lamp and lock outputs and local switch acquisition are physically hosted in `ZCU-FL` / `ZCU-RL` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Vehicle access policy, welcome choreography and OTA campaign orchestration remain on `HPC-CENTRAL` / `HPC-HMI`; BCM executes authenticated commands and holds last safe state on timeout [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G4** | Redundancy, portability, failover across hardware | **Active.** `SWC-BCM-PWRMODE` and `SWC-BCM-GW-DIAG` are peer-mirrored on `ZCU-RL` with a configurable non-safety load takeover and crash-unlock bypass [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy body binaries may persist on the CAN FD trunk during phased migration; no new BCM function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` primary, `ZCU-RL` peer mirror; LIN responder clusters attached per variant topology *(catalogue baseline)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with hardware security module, lockstep core pair and SBC watchdog *(assumption)*; no ADC saturation or DMA arbitration claim is made without a project-specific datasheet. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `WdgIf`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. Signal-to-service translation for SOME/IP power-mode requests follows the R24-11 E2EXf methodology [Ref 2]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless contract states otherwise), LIN 2.2A / ISO 17987 commander on 1–20 kbit/s, 1–8 data bytes, PID parity and classic/enhanced checksum; `0x3C` master request and `0x3D` slave response always use classic checksum [Ref 6, Ref 9]; 1000BASE-T1 + SOME/IP + SOME/IP-SD to `HPC-CENTRAL`, DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous (functional status A in active modes), 18 V / 60 min at `(Tmax - 20) °C` long-term overvoltage (status C minimum), 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage (status B minimum), load dump test A 79–101 V with `Ri` 0.5–4 Ω and `td` 40–400 ms or test B clamped 27/30/32/35 V per vehicle architecture [Ref 5]. LV 124 E-01 long-term overvoltage 17 V (+4 %, 0 %) / 60 min and E-02..E-23 electrical tests as OEM-derived [Ref 6]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min long-term overvoltage [Ref 5]; LV 124 Part I 12 V limits do **not** transfer directly [Ref 6]. |
| **Quiescent / output current** | LV 124 E-19 closed-circuit target ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` and ≤ 0.2 mA above `+40 °C` for DUTs required to operate after Terminal 15 OFF [Ref 6]; E-22 electronic outputs withstand at least 3× nominal load for 30 min at `Tmax` without damage, with functional status C permitted where overload detection exists [Ref 6]. Per-output nominal currents (e.g. 0.5 A lamp, 10 A lock/relay group) are *(illustrative)* pending load list. |
| **Thermal / EMC** | Junction derate start at 110 °C and cut-back at 125 °C *(illustrative)*; ambient class and heat-sink budget *(assumption)*. ISO 16750-2 explicitly excludes EMC [Ref 5]; emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for crash-unlock, power-mode safety state and lighting availability; QM for comfort choreography; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 7]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-BCM` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2 front door lock channels; no rear-zone mirror; reduced ambient channel map; single-zone shed table | `SWC-BCM-LAMP-EFUSE` disables unused eFuse groups by NVM configuration gate; `SWC-BCM-PWRMODE` uses 2-door ajar veto |
| `VAR-PSUV-001` (premium SUV) | 4 powered door lock channels, tailgate latch supervision, extended interior/welcome lamp groups, 4-zone shed table | Full eFuse group map; peer mirror takeover active on `ZCU-RL` |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced horn/load duty, cargo-area lamp group, simplified comfort and no sunroof | 24 V eFuse trip curve and ISO 16750-2 code E qualification; shed order prioritises lighting and access |

### 1.5 Diagram — logical and physical BCM topology

```mermaid
flowchart TD
  HPC["HPC-CENTRAL policy and HPC-HMI requests"] -->|"SOME/IP and SD over 1000BASE-T1"| GW["ZCU-FL backbone gateway"]
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD with independent E2E"| PWR["SWC-BCM-PWRMODE"]
  PWRMGR["ECU-EN-PWR and ECU-EN-EFUSE"] -->|"ShedCommand and power mode"| PWR
  GW --> CAN["CAN FD zone bus"]
  GW --> PWR
  CAN --> LIN["SWC-BCM-GW-DIAG"]
  LIN -->|"LIN 2.2A commander 0x3C and 0x3D"| DCM["ECU-BD-DCM-FL FR RL RR"]
  LIN --> RLS["ECU-BD-RLS"]
  LIN --> IL["ECU-BD-IL and ECU-BD-AMB"]
  PWR -->|"VehicleState and PowerMode"| LAMP["SWC-BCM-LAMP-EFUSE"]
  PWR -->|"LockPolicy and CrashUnlock"| LIN
  LAMP --> EFUSE["High-side eFuse groups and current sense"]
  EFUSE --> OUT["Exterior lamps, lock actuators, horn and interior lamps"]
  LAMP -->|"Dem event"| DIAG["Dcm and Dem"]
  LIN --> DIAG
  PWR -->|"WdgM alive"| SBC["SBC independent watchdog and hardware cut-off"]
  DIAG --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-BCM-FN-001`..`003`, `REQ-BD-IF-001`..`004`, `REQ-BD-CF-001`.

### 1.6 Diagram — AUTOSAR CP R24-11 layered stack allocation

```mermaid
flowchart LR
  subgraph APP["Application Layer"]
    A1["SWC-BCM-LAMP-EFUSE"]
    A2["SWC-BCM-PWRMODE"]
    A3["SWC-BCM-GW-DIAG"]
  end
  subgraph RTE["RTE and VFB"]
    R1["RTE E2EXf inverse transformer"]
    R2["Ports and runnable dispatch"]
  end
  subgraph CS["Communication Services"]
    C1["Com and PduR"]
    C2["SecOC with CSM and Freshness Manager"]
    C3["CanIf and LinIf with CanTp and LinTp"]
    C4["Dcm UDS L5 to L7"]
  end
  subgraph SS["System Services"]
    S1["Dem and FiM"]
    S2["NvM and WdgM"]
  end
  subgraph MCAL["MCAL and Hardware"]
    M1["Mcu Adc Dio Pwm Gpt"]
    M2["CAN FD and LIN transceivers"]
    M3["eFuse drivers and SBC watchdog"]
  end
  A1 --> R2
  A2 --> R2
  A3 --> R2
  R1 --> R2
  R2 --> C1
  R2 --> S1
  R2 --> S2
  C1 --> C2
  C1 --> C3
  C1 --> C4
  C4 --> S1
  C3 --> M2
  S2 --> M3
  M1 --> M3
```

Traces: `REQ-BCM-SW-001`..`003`, `REQ-BD-SE-002`; SecOC PduR/CSM integration and RTE-invoked E2EXf per [Ref 2, Ref 3].

---
