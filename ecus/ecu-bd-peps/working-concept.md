# ECU-BD-PEPS Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-peps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md).

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-PEPS` is the local authority for passive access and immobiliser start authorisation on `ZCU-FL`. It is not a standalone metal box: per the canonical catalogue row, it is a `ZCU`-hosted function on `S32K3 + UWB/BLE` with `LIN, CAN FD, SecOC` and `ASIL-B` *(catalogue; ASIL pending OEM HARA confirmation)*. Its control loop proceeds through six phases:

1. **Sleep and wake qualification.** The ZCU stays in low-power sleep with LF wake antennas, BLE advertiser and UWB anchor front-ends duty-cycled *(assumption)*. A handle capacitive touch, LF wake response, BLE connection request or KL15 wake edge qualifies a wake; spurious RF energy and stuck handle inputs are debounced before any actuator path is armed *(illustrative: 20 ms debounce)*.
2. **Coarse localisation.** LF low-frequency field strength at multiple antennas (typically 6–8 antenna channels *(assumption)*) and BLE RSSI classify the key as outside / approach / interior zone. LF-only RSSI is treated as a hint, never as an authorisation proof.
3. **Fine ranging.** IEEE 802.15.4z HRP UWB double-sided two-way ranging (DS-TWR) with a Scrambled Timestamp Sequence (STS) derived from a shared secret by an AES-128 deterministic random bit generator measures distance to each exterior and interior anchor *[Ref 5, Ref 6]*. BPRF mode uses a nominal 64 MHz pulse repetition frequency; HPRF mode uses 124.8 MHz or 249.6 MHz mean PRF *[Ref 5]*. SS-TWR may be used only for non-security coarse timing; DS-TWR is required for distance bounding *(assumption)*.
4. **Authentication and relay-attack defence.** Cryptographic challenge-response over UWB/BLE/LF and a distance-bound gate (key within close proximity, i.e. less than 6 m per UN R116 para. 8.1.13 *[Ref 3]*) reject relay amplification, replay and signal amplification. Rolling-code and credential counters are monotonically persisted in HSM-backed NVM with anti-rollback; authentication failures emit security events to `ECU-SY-SEC` and never expose key material.
5. **Access actuation.** On a valid approach or lock decision, a SecOC-protected CAN FD command is sent to the zone gateway (`ZCU-FL`) and door modules `ECU-BD-DCM-FL/FR/RL/RR`, with LIN sub-bus distribution where applicable. Walk-away locking additionally requires all latches fully latched and no handle veto, preserving `REQ-BODY-DOOR-014` and `UC-BD-01` of the D4 domain.
6. **Immobiliser / passive start.** Push-button start is authorised only after fresh in-cabin localisation, key authentication and rolling-code verification. The immobiliser unsets by code interference with the start/engine control path rather than by a permanent override: UN R116 para. 8.3.1.1 permits interference by code of at least one control unit required for vehicle operation *[Ref 3]*, and para. 8.2.4 forbids a permanent override *[Ref 3]*. If no starter circuit action follows an unset event, the immobiliser returns to set within 5 minutes *[Ref 3, Ref 4]*. It never prevents brake release and never applies the brakes *[Ref 3]*.

### 1.2 Placement gate decision (G1–G5)

| Gate | Canonical rule | Decision for `ECU-BD-PEPS` | Rationale |
|---|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop | **Conditional local safety island inside `ZCU-FL`** *(assumption)* | Catalogued ASIL-B does not force a dedicated metal ECU, but start-authorisation and immobiliser-set fail-safe must remain local to `ZCU-FL` with an independent hardware start-enable gate, never dependent on `HPC-CENTRAL` or Ethernet availability *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement** | LF wake drivers, UWB anchors, BLE radio, handle capacitive inputs, LIN/CAN FD transceivers and local power supervision are physically terminated at `ZCU-FL` (catalogue). |
| **G3** | Sensor fusion, optimisation, graphics, cloud/OTA orchestration | **Policy consumer, not owner** | `HPC-CENTRAL` owns digital-key provisioning policy, backend pairing, OTA campaign orchestration and security-event correlation; PEPS enforces authorisation locally so loss of central compute cannot unlock or start the vehicle *(assumption)*. |
| **G4** | Redundancy, portability, failover across hardware | **Peer-mirrored authorisation ledger** *(assumption)* | Minimum anti-rollback counter and immobiliser state are mirrored to `ZCU-FR` / `ECU-EN-PWR` over a SecOC-protected link so a `ZCU-FL` reset does not roll back a revoked key or lose start state. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only** | A legacy certified immobiliser binary may be retained unchanged during transition if its interface is wrapped behind the PEPS SecOC gateway; no new functionality is allocated to G5. |

### 1.3 Host, SoC class, stack and resource envelope

| Attribute | Specification | Basis |
|---|---|---|
| Host / placement | `ZCU-FL`, logical ECU partition (G2 primary) | Canonical catalogue |
| SoC class | `S32K3` + UWB/BLE radio front-end; UWB MAC/PHY typically a separate SPI/QSPI-attached transceiver *(assumption)* | Canonical catalogue; hardware assumption |
| Software stack | AUTOSAR Classic Platform (R24-11 / R23-11 baseline): Application SWCs, RTE/VFB, `Com`, `PduR`, `CanIf`, `LinIf`, `E2EXf`, `SecOC`, `CSM`, `CryIf`, `Crypto` (HSM), `Dcm`, `Dem`, `NvM`, `WdgIf`/SBC watchdog; SOME/IP client to `HPC-CENTRAL` for key policy and DoIP diagnostics *(illustrative)* | Protocol baseline; AUTOSAR SecOC *[Ref 7, Ref 8]* |
| Buses | CAN FD (ISO 11898-1/-2) zone access with SecOC MAC and E2E; LIN 2.2A / ISO 17987 for handle/antenna slave modules; 1000BASE-T1 to central compute *(illustrative)* | Canonical catalogue; D4 domain |
| Supply / electrical stress | 12 V system; ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / 60 s jump start, -14 V / 60 s reverse polarity; LV 124 E-01..E-23 electrical qualification; UN R10 EMC | Inherited D4 domain envelope; ISO 16750-2 / LV 124 / UN R10 baseline *(assumption pending bench plan)* |
| Power envelope | PEPS partition quiescent target < 3 mA at 12 V *(illustrative)* within ZCU-FL < 5 mA *(illustrative)*; active ranging peak 45 mA and 12 mA mean over a 2 s approach window *(illustrative)* | Marked illustrative |
| Thermal envelope | Ambient -40 to 85 C *(assumption)*; UWB/BLE front-end derate above 105 C junction and shutdown at 125 C junction *(illustrative)*; RF duty cycle bounded by applicable short-range device regulations *[Ref 4]* | Marked assumption / illustrative |
| Memory / CPU | Static RAM 64 KB, ROM/Flash 256 KB, peak CPU load 35 % of a 10 ms task budget *(illustrative)*; no dynamic allocation | Marked illustrative |

### 1.4 Variant applicability

| Variant code | PEPS configuration delta *(assumption)* | Configuration anchor |
|---|---|---|
| `VAR-CEV-001` | Compact electric vehicle: 2 exterior + 1 interior UWB anchor, 4 LF antenna channels, passive start enabled, no kick tailgate or rear proximity handles | `REQ-PEPS-CF-001` |
| `VAR-PSUV-001` | Premium SUV: 4 exterior + 2 interior UWB anchors, 8 LF antennas, tailgate kick and walk-away mirror fold, multi-device digital-key sharing with role-based revocation | `REQ-PEPS-CF-001`, `REQ-PEPS-CF-003` |
| `VAR-CVAN-001` | Commercial van: 24 V electrical option, 2 exterior + 1 interior anchor, reinforced handle debounce, passive start disabled on cargo-only derivatives, mechanical key fallback mandatory | `REQ-PEPS-CF-002` |

Variant coding is read from authenticated NVM with CRC and defaults to the least-featured safe configuration on invalid data; absent antennas are disabled at the configuration gate rather than by unconnected wiring *(assumption)*.

---
