# MOD-06 — Connectivity and V2X

**Level:** SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Parent:** [module-application-catalogue.md](../module-application-catalogue.md) · [sdv-architecture-overview.md](../sdv-architecture-overview.md) · [ecu-master-catalogue.md](../ecu-master-catalogue.md)  
**Related:** [domains/05-infotainment-connectivity-hmi.md](../domains/05-infotainment-connectivity-hmi.md) · [domains/07-zonal-gateways-and-hpc.md](../domains/07-zonal-gateways-and-hpc.md) · [protocol-and-stack-matrix.md](../protocol-and-stack-matrix.md)

---

## 1. Module charter and placement boundary

MOD-06 owns the **vehicle-to-outside-world boundary**: cellular and C-V2X radio, eCall emergency channel, backend TLS tunnel, GNSS and in-vehicle time distribution, digital key and remote commands, and the **zone-to-backbone bridging fabric**. Radio and antenna front-ends stay at the `ZCU-FL` rim for short coax runs, while authentication, certificate lifecycle, routing policy and IDS run on `HPC-CENTRAL` under **G3**. No external message may directly actuate a safety actuator: V2X and remote commands are advisory inputs gated by `ECU-NW-FW`, `ECU-SY-SEC` and the safety supervisor of MOD-04.

| Application | Name | Host / gate | Canonical ECU/vECU ID anchors |
|---|---|---|---|
| `APP-06-01` | Cellular/V2X modem, eCall and backend TLS tunnel | `HPC-CENTRAL` + `ZCU-FL` / **G3 + G2 + G4** | `HPC-CENTRAL`, `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-AD-V2X`, `ECU-NW-FW`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC`, `ZCU-FL` |
| `APP-06-02` | GNSS, time synchronisation (gPTP/NTP) and positioning service | `HPC-CENTRAL` / **G3** | `HPC-CENTRAL`, `ECU-NW-TSYNC`, `ECU-IF-NAV`, `ECU-AD-MAP`, `HPC-ADAS`, `HPC-COCKPIT`, `ZCU-FL`, `ECU-AD-V2X`, `ECU-NW-SW` |
| `APP-06-03` | Remote command, digital key and smartphone/IoT pairing | `HPC-CENTRAL` + `ZCU` / **G3 + G2** | `HPC-CENTRAL`, `ZCU-FL`, `ECU-BD-PEPS`, `ECU-IF-DKEY`, `ECU-IF-WIFI`, `ECU-NW-FW`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC`, `HPC-COCKPIT` |
| `APP-06-04` | In-vehicle network bridging, SOME/IP service discovery and gateway routing | `ZCU` + `HPC-CENTRAL` / **G2 + G4 + G3** | `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-NW-SW`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SEC` |

Shared budgets *(illustrative)*: V2X CAM/BSM broadcast 10 Hz, message validity TTL 500 ms *(assumption)*, replay window 5 s *(assumption)*, backend TLS 1.3 handshake <1 s on healthy LTE/5G *(assumption)*, gPTP grandmaster accuracy <1 ms in-vehicle with 100 s holdover *(assumption)*, UWB ranging time-of-flight bound <2 m *(illustrative)*, SOME/IP-SD offer/subscribe 100–500 ms *(illustrative)*, zone failover ring reconvergence <50 ms *(illustrative)*. Unless explicitly attributed to a cited standard, every numeric timing, voltage, distance, confidence, retry-count and TTL figure in this page, including Mermaid labels, is *(illustrative)* or *(assumption)* and requires regional spectrum, OEM TARA and network timing calibration.

---

## 2. APP-06-01 — Cellular/V2X modem, eCall and backend TLS tunnel

**Placement:** `HPC-CENTRAL`, gate **G3** for TLS tunnel, PKI/HSM trust policy and IDS; RF front-ends terminate at `ZCU-FL` under **G2** (`ECU-AD-V2X` G2) with **G4** shared placement for `ECU-IF-TEL` (`ZCU-FL / HPC-CENTRAL`, G2+G4) and `ECU-IF-ECL` (G2+G4) with an independent backup supply for eCall, matching [zonal-allocation-matrix.md](../zonal-allocation-matrix.md).

**Canonical anchors:** `HPC-CENTRAL`, `ECU-IF-TEL`, `ECU-IF-ECL`, `ECU-AD-V2X`, `ZCU-FL`, `ECU-NW-FW`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC`, `HPC-COCKPIT`, `HPC-ADAS`, `ECU-CH-SRS`.

### 2.1 Architecture diagram

```mermaid
flowchart TB
  subgraph RIM["ZCU-FL radio rim"]
    TEL["ECU-IF-TEL 5G LTE modem and SIM"]
    V2X["ECU-AD-V2X C-V2X PC5 and ITS container"]
    ECL["ECU-IF-ECL eCall modem SOS switch backup supply"]
    ANT["Roof antennas cellular GNSS V2X"]
  end
  subgraph CENTRAL["HPC-CENTRAL connectivity and trust"]
    TUN["Mutual TLS 1.3 backend tunnel"]
    PKI["ECU-SY-PKI certificate and pseudonym manager"]
    HSM["ECU-SY-HSM key storage and signing"]
    FW["ECU-NW-FW allowlist and rate limit"]
    SEC["ECU-SY-SOC and ECU-SY-SEC IDS"]
    MSD["eCall MSD encoder and crash state"]
  end
  subgraph CONSUMERS["Internal consumers"]
    ADAS["HPC-ADAS V2X advisory"]
    HMI["HPC-COCKPIT eCall active and network status"]
    OTA["ECU-SY-OTA signed package download"]
  end
  ANT --> TEL
  ANT --> V2X
  ANT --> ECL
  TEL --> TUN
  V2X --> FW
  ECL --> MSD
  TUN --> PKI
  PKI --> HSM
  FW --> SEC
  SEC --> ADAS
  MSD --> HMI
  TUN --> OTA
  TUN --> HMI
```

### 2.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  BOOT["Modem boot and HSM key unwrapping"] --> SIM{"eSIM active and PKI certificate valid"}
  SIM -- "No" --> QUAR["Quarantine external tunnel and report IDS event"]
  SIM -- "Yes" --> REG{"Cellular PLMN registered and TLS handshake OK"}
  REG -- "No" --> FALL["Fail-safe branch multi-PLMN retry then offline mode"]
  REG -- "Yes" --> TUN["Open authenticated backend TLS tunnel"]
  V2XIN["Incoming C-V2X CAM BSM or emergency vehicle alert"] --> CERT{"Certificate chain signature freshness and replay window"}
  CERT -- "No" --> DROP["Discard message and log security event"]
  CERT -- "Yes" --> PLAUS{"Cross-check against radar camera and GNSS position"}
  PLAUS -- "No" --> DROP
  PLAUS -- "Yes" --> ADV["Publish advisory to HPC-ADAS and HMI"]
  CRASH{"ECU-CH-SRS crash signal or SOS pressed"} -->|"Yes"| ECALL["Independent eCall modem voice and MSD"]
  ECALL --> ECHK{"eCall channel or backup supply fault"}
  ECHK -- "Yes" --> SAT["Retry alternate PLMN and repeat once"]
  ECHK -- "No" --> ACTIVE["eCall active suppress non-safety popups"]
  FALL --> HMI["Network degraded advisory and eCall still armed"]
  QUAR --> HMI
```

### 2.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | Cellular, C-V2X PC5 and eCall RF plus antenna status from the `ZCU-FL` rim (`ECU-IF-TEL`, `ECU-AD-V2X`, `ECU-IF-ECL`); eSIM credentials, certificates and pseudonym material from `ECU-SY-PKI` and `ECU-SY-HSM`; peer CAM/BSM/DENM messages and backend push or signed OTA download requests via `ECU-SY-OTA`; crash deployment from `ECU-CH-SRS`, SOS switch and `ecall_active` state from `HPC-COCKPIT`; gPTP time from `APP-06-02`; allowlist and IDS policy from `ECU-NW-FW` and `ECU-SY-SEC`. |
| Trigger conditions | KL15 on and HSM key unwrapping; cellular registration and mutual TLS 1.3 session; C-V2X PC5 periodic CAM/BSM at 10 Hz *(illustrative)*; emergency-vehicle or hazard alert; `ECU-CH-SRS` crash deployment or SOS switch press for eCall; backend push for diagnostic or OTA tunnel. |
| Inhibit conditions | Revoked or expired V2X pseudonym certificate; failed certificate chain or replay outside 5 s window *(assumption)*; IDS jammer or spoofing alert on PC5; `ECU-NW-FW` deny rule; OTA window suspends non-emergency backend sessions; tunnel quarantine after repeated TLS failures (3 attempts *(assumption)*). |
| Fallback / degradation | Multi-PLMN SIM and fallback RAT for cellular; backend unavailable → cached configuration and offline services in `APP-05-02`; V2X cert invalid → discard message with zero actuation influence and rotate pseudonym via `ECU-SY-PKI`; eCall primary modem failure → independent backup supply and antenna path with 1 retry *(assumption)*; crash signal overrides TLS session state. |
| Outputs and signals | `v2x_cam_msgs`, `v2x_bsm`, `v2x_ev_alert`, `cert_validity`, `pseudonym_id`, `tls_session_state`, `link_quality_rssi`, `plmn_id`, `ecall_active`, `ecall_msd`, `ecall_supply_v`, `ids_event_flag`. C-V2X message TTL 500 ms *(assumption)*. |
| Protocols and stacks | 3GPP C-V2X PC5 broadcast for V2X safety messages over 100BASE-T1 from `ZCU-FL`; ETSI ITS message container where applicable; LTE/5G NAS and IP with mutual TLS 1.3 RFC 8446 for backend; eCall voice and Minimum Set of Data over circuit-switched or IMS fallback *(assumption)*; MACsec on backbone, SecOC on zone CAN FD, HSM-backed certificate storage, DoIP/UDS for module diagnostics. |
| DTC / UDS behaviour | `B1601` *(illustrative)* modem no service or SIM failure; `B1602` *(illustrative)* V2X certificate invalid or pseudonym exhausted; `B1603` *(illustrative)* eCall backup supply undervoltage; `B1604` *(illustrative)* TLS handshake or pinning failure; `B1605` *(illustrative)* IDS anomaly or PC5 jamming suspect. UDS `0x19` stores PLMN, TLS error class, certificate serial hash and RSSI but never user payload; `0x2E` + `0x29` gates certificate provisioning; `0x31` runs eCall loopback and antenna path check. |

### 2.4 Interaction sequence

```mermaid
sequenceDiagram
  participant SRS as ECU-CH-SRS
  participant ECL as ECU-IF-ECL
  participant V2X as ECU-AD-V2X
  participant HSM as ECU-SY-HSM and ECU-SY-PKI
  participant FW as ECU-NW-FW and ECU-SY-SEC
  participant TEL as ECU-IF-TEL and HPC-CENTRAL
  participant HMI as HPC-COCKPIT
  TEL->>HSM: Unwrap keys and verify backend certificate
  HSM-->>TEL: Mutual TLS 1.3 session established
  V2X->>HSM: Request pseudonym signature for CAM
  HSM-->>V2X: Signed ITS message container
  V2X->>FW: Broadcast CAM and ingest peer messages
  alt Peer certificate invalid or replay detected
    FW->>FW: Discard and increment IDS event
  else Peer valid and plausible
    FW->>HMI: Advisory display and no actuation authority
  end
  SRS->>ECL: Crash deployment signal
  ECL->>TEL: Seize independent backup supply and antenna
  ECL->>FW: Transmit MSD and establish voice channel
  ECL->>HMI: eCall active suppress non-safety popups
```

### 2.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> REGISTERING: KL30 wake and eSIM ready
  REGISTERING --> TLS_ACTIVE: PLMN registered and mutual TLS OK
  REGISTERING --> OFFLINE_DEGRADED: Registration failure after 3 attempts
  TLS_ACTIVE --> V2X_ACTIVE: Pseudonym valid and PC5 radio healthy
  V2X_ACTIVE --> TLS_ACTIVE: PC5 jamming or cert renewal
  TLS_ACTIVE --> QUARANTINE: IDS alert or certificate revoked
  QUARANTINE --> REGISTERING: Key rotation and policy clear
  TLS_ACTIVE --> ECALL_ACTIVE: Crash signal or SOS switch
  OFFLINE_DEGRADED --> ECALL_ACTIVE: Crash signal or SOS switch
  V2X_ACTIVE --> ECALL_ACTIVE: Crash signal or SOS switch
  ECALL_ACTIVE --> TLS_ACTIVE: Emergency session closed
  OFFLINE_DEGRADED --> REGISTERING: Network available and TLS OK
```

---

## 3. APP-06-02 — GNSS, time synchronisation (gPTP/NTP) and positioning service

**Placement:** `HPC-CENTRAL`, gate **G3**. `ECU-NW-TSYNC` is the gPTP grandmaster distributing IEEE 802.1AS time to `ECU-NW-SW`, all ZCUs and both upper HPCs; GNSS antenna and receiver front-end sit on `ZCU-FL`.

**Canonical anchors:** `HPC-CENTRAL`, `ECU-NW-TSYNC`, `ECU-IF-NAV`, `ECU-AD-MAP`, `HPC-ADAS`, `HPC-COCKPIT`, `ZCU-FL`, `ECU-AD-V2X`, `ECU-NW-SW`.

### 3.1 Architecture diagram

```mermaid
flowchart TB
  subgraph ANT_RIM["ZCU-FL positioning rim"]
    GNSS["GNSS antenna and multi-band receiver"]
    PPS["1PPS and NMEA time fix"]
    IMU["Wheel speed and IMU dead-reckoning"]
  end
  subgraph MASTER["HPC-CENTRAL time authority"]
    GM["ECU-NW-TSYNC grandmaster"]
    HOLDOVER["Oscillator holdover and NTP fallback"]
    SPOOF["CNR multipath and position plausibility"]
    POS["ECU-IF-NAV and ECU-AD-MAP positioning"]
  end
  subgraph DISTR["TSN and consumers"]
    SW["ECU-NW-SW 802.1AS and 802.1Qbv schedule"]
    ADAS["HPC-ADAS sensor timestamp alignment"]
    CK["HPC-COCKPIT and ECU-SY-EDR timestamps"]
    CAN["CAN FD time sync to ZCU and edge ECUs"]
    V2X["ECU-AD-V2X message timestamp"]
  end
  GNSS --> PPS
  GNSS --> SPOOF
  PPS --> GM
  IMU --> SPOOF
  HOLDOVER --> GM
  SPOOF --> GM
  SPOOF --> POS
  GM --> SW
  SW --> ADAS
  SW --> CK
  SW --> V2X
  GM --> CAN
```

### 3.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  START["GNSS acquisition and 1PPS validation"] --> ANT{"Antenna current and CNR plausible"}
  ANT -- "No" --> HOLD["Enter holdover with degraded-confidence flag"]
  ANT -- "Yes" --> SPOOF{"Position rate consistent with IMU and wheel odometry"}
  SPOOF -- "No" --> REJECT["Reject GNSS fix and report spoofing suspect"]
  SPOOF -- "Yes" --> LOCK["Discipline grandmaster and publish gPTP"]
  LOCK --> OFFSET{"Slave offset below 1 ms and Announce alive"}
  OFFSET -- "No" --> DEG["Flag time-sync degraded and inhibit L3"]
  OFFSET -- "Yes" --> FUSE["Timestamp fusion sensor frames and V2X"]
  HOLD --> HCHECK{"Holdover within 100 s and drift below 1 ms"}
  HCHECK -- "Yes" --> DEG
  HCHECK -- "No" --> FREE["Free-run clock with invalid timebase"]
  REJECT --> HOLD
  DEG --> VETO{"Safety-island fusion accepts degraded timebase"}
  VETO -- "No" --> MRM["Fail-safe branch inhibit ADS and hand over to APP-04-02"]
  VETO -- "Yes" --> FUSE
  FREE --> MRM
```

### 3.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | 1PPS, NMEA/UBX fix and antenna-current supervision from the `ZCU-FL` GNSS receiver; wheel-speed and IMU dead-reckoning from `ECU-CH-ESC` and `ZCU-FL`; IEEE 802.1AS Announce/Sync/Follow_Up and Qbv gate state from `ECU-NW-SW`; NTP fallback from the `APP-06-01` backend tunnel; V2X message timestamps from `ECU-AD-V2X`; localisation and map requests from `ECU-IF-NAV` and `ECU-AD-MAP`. |
| Trigger conditions | Boot GNSS cold or hot start and 1PPS pulse; gPTP Announce, Sync and Follow_Up from `ECU-NW-TSYNC`; GNSS loss or antenna current out of range; NTP fallback when GNSS unavailable; TSN 802.1Qbv gate schedule aligned to grandmaster time. |
| Inhibit conditions | L3 ADS and time-critical V2X safety advisory inhibited when `gPTP_offset` above 1 ms *(illustrative)* or holdover exhausted; GNSS fix rejected on spoofing suspicion (CNR anomaly, clock jump >10 ms *(assumption)*, mismatch against wheel odometry >3 percent *(illustrative)*); leap-second or time-step discontinuity requires monotonic slew before fusion use. |
| Fallback / degradation | GNSS outage → oscillator holdover <1 ms over 100 s *(assumption)* with `time_confidence` degraded; beyond holdover → free-run with `timebase_invalid`, fused perception freezes timestamp alignment and `APP-04-04` inhibits L3; jammed GNSS → dead-reckoning from IMU and wheel speed for navigation only, never for ADS certification. |
| Outputs and signals | `gPTP_offset_ns`, `gm_state`, `gnss_fix_quality`, `cnr_dbhz`, `pps_lock`, `holdover_elapsed_s`, `time_confidence`, `spoof_suspect`, `position_lat_lon`, `position_uncertainty_m`, `ntp_fallback_active`. |
| Protocols and stacks | IEEE 802.1AS gPTP grandmaster over 1000BASE-T1 with IEEE 802.1Qbv/Qci TSN scheduling; CAN FD time synchronisation to ZCUs and edge ECUs; NTP over backend tunnel as lower-accuracy fallback; GNSS 1PPS and NMEA/UBX receiver interface at `ZCU-FL`; DDS timestamped topics to `HPC-ADAS`; MACsec on backbone, DoIP/UDS diagnostic requests routed by `ECU-NW-DIAG` and `ECU-SY-DCM`, with `0x22` reading offset and holdover state. |
| DTC / UDS behaviour | `B1611` *(illustrative)* GNSS antenna open or short; `B1612` *(illustrative)* gPTP offset out of range; `B1613` *(illustrative)* holdover exhausted or oscillator fault; `B1614` *(illustrative)* GNSS spoofing or jamming suspect; `B1615` *(illustrative)* grandmaster role conflict. UDS `0x19` stores `gPTP_offset_ns`, `cnr_dbhz`, `holdover_elapsed_s` and GM state; `0x2E` + `0x29` gates time-offset calibration; `0x31` runs 1PPS and TSN schedule verification. |

### 3.4 Interaction sequence

```mermaid
sequenceDiagram
  participant GNSS as ZCU-FL GNSS receiver
  participant GM as ECU-NW-TSYNC
  participant SW as ECU-NW-SW
  participant ADAS as HPC-ADAS fusion
  participant SUP as ECU-AD-CTRL supervisor
  participant NAV as ECU-IF-NAV
  GNSS->>GM: 1PPS and NMEA time fix
  GM->>SW: IEEE 802.1AS Sync and Announce
  SW->>ADAS: Scheduled gPTP time and Qbv gate
  ADAS->>ADAS: Stamp camera radar and LiDAR frames
  alt GNSS antenna open or spoofing suspect
    GNSS->>GM: Fix invalid and CNR drop
    GM->>GM: Switch to oscillator holdover
    GM->>SUP: Publish time_confidence degraded
    SUP->>ADAS: Inhibit L3 and request L2 fallback
  else Healthy
    GM->>NAV: Publish validated UTC and position
    ADAS->>SUP: fusion_timestamp_valid true
  end
```

### 3.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> ACQUIRING
  ACQUIRING --> GRANDMASTER_LOCKED: 1PPS valid and spoof checks pass
  ACQUIRING --> HOLDOVER: GNSS unavailable at boot
  GRANDMASTER_LOCKED --> HOLDOVER: GNSS loss or spoof reject
  HOLDOVER --> GRANDMASTER_LOCKED: GNSS fix plausible again
  HOLDOVER --> FREE_RUN: Holdover elapsed above 100 s
  GRANDMASTER_LOCKED --> DEGRADED_OFFSET: Slave offset above 1 ms
  DEGRADED_OFFSET --> GRANDMASTER_LOCKED: Offset recovered
  DEGRADED_OFFSET --> HOLDOVER: Grandmaster instability
  FREE_RUN --> ACQUIRING: GNSS recovered and monotonic slew
  FREE_RUN --> SAFE_INHIBIT: Safety supervision active
  DEGRADED_OFFSET --> SAFE_INHIBIT: L3 requested
```

---

## 4. APP-06-03 — Remote command, digital key and smartphone/IoT pairing

**Placement:** `HPC-CENTRAL` + `ZCU` / **G3 + G2**. Backend command authentication and certificate revocation run on `HPC-CENTRAL` with `ECU-SY-PKI` and `ECU-SY-HSM`; `ZCU-FL` owns UWB/BLE/NFC ranging and `SecOC` command handover to `ECU-BD-PEPS`.

**Canonical anchors:** `HPC-CENTRAL`, `ZCU-FL`, `ECU-BD-PEPS`, `ECU-IF-DKEY`, `ECU-IF-WIFI`, `ECU-NW-FW`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC`, `HPC-COCKPIT`, `ZCU-RR`.

### 4.1 Architecture diagram

```mermaid
flowchart TB
  subgraph EXTERNAL["External actors"]
    PHONE["Smartphone UWB BLE NFC and digital key"]
    BACK["Owner backend remote command"]
  end
  subgraph RIM["ZCU-FL key rim"]
    UWB["ECU-IF-DKEY UWB anchors and BLE"]
    WIFI["ECU-IF-WIFI Wi-Fi and Bluetooth"]
    PEPS["ECU-BD-PEPS immobilizer and wake"]
    SE["Secure element key slot"]
  end
  subgraph TRUST["HPC-CENTRAL trust policy"]
    TLS["Authenticated backend API"]
    PKI["ECU-SY-PKI revocation and key lifecycle"]
    FW["ECU-NW-FW command allowlist"]
    POL["Policy gear OTA battery and role gate"]
    SOC["ECU-SY-SOC audit upload"]
  end
  subgraph ZONES["Zone execution"]
    ZFL["ZCU-FL doors and climate proxy"]
    ZRR["ZCU-RR tailgate and charging port"]
    HMI["HPC-COCKPIT key status"]
  end
  PHONE --> UWB
  PHONE --> WIFI
  BACK --> TLS
  TLS --> PKI
  UWB --> SE
  SE --> PKI
  PKI --> FW
  FW --> POL
  POL --> PEPS
  PEPS --> ZFL
  PEPS --> ZRR
  POL --> HMI
  POL --> SOC
```

### 4.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  CMD["UWB unlock or backend remote command"] --> REV{"Key certificate valid and not revoked"}
  REV -- "No" --> DENY["Deny command and log security event"]
  REV -- "Yes" --> RANGE{"UWB time-of-flight distance below 2 m for passive entry"}
  RANGE -- "No" --> RELAY["Fail-safe branch block relay attack and require NFC"]
  RANGE -- "Yes" --> POL{"Gear P ignition off OTA idle 12V above 12.2 V"}
  POL -- "No" --> DENY
  POL -- "Yes" --> FRESH{"Command nonce fresh within 5 s and role authorized"}
  FRESH -- "No" --> DENY
  FRESH -- "Yes" --> SECOC["Sign local command with SecOC MAC to ZCU"]
  SECOC --> ACK{"PEPS and ZCU actuator feedback OK"}
  ACK -- "No" --> HOLD["Hold last safe lock state and alert owner"]
  ACK -- "Yes" --> DONE["Commit unlock or climate or remote park session"]
  RELAY --> NFC["NFC physical proximity challenge"]
  NFC --> REV
```

### 4.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | Smartphone UWB/BLE/NFC/Wi-Fi frames and ranging measurements from `ECU-IF-DKEY` and `ECU-IF-WIFI` at `ZCU-FL`; owner backend signed commands over the `APP-06-01` mutual TLS 1.3 tunnel; revocation list and certificate chain from `ECU-SY-PKI`; secure-element key slots from `ECU-SY-HSM`; gear, ignition and 12V state from `ECU-PT-VCU`, `ECU-EN-IBS` and `ECU-EN-PWR`; OTA programming lock from `ECU-SY-UCM`; PEPS and ZCU actuator feedback from `ECU-BD-PEPS`, `ZCU-FL` and `ZCU-RR`. |
| Trigger conditions | Authenticated UWB/BLE approach for passive entry; NFC tap; owner backend command over mutual TLS 1.3 (lock, unlock, cabin preconditioning, remote park handover to `APP-04-03`); Bluetooth or Wi-Fi pairing request; key sharing with revocation timer. |
| Inhibit conditions | Certificate revoked or expired; UWB time-of-flight distance above 2 m *(illustrative)* or relay timing anomaly; gear not P for remote start; OTA programming active on target ZCU; 12V below 12.2 V *(illustrative)*; cyber quarantine from `ECU-SY-SEC`; command nonce older than 5 s *(assumption)*; multiple failed authentication attempts (5 *(assumption)*) trigger cooldown. |
| Fallback / degradation | UWB relay suspect → require NFC or physical key; backend unavailable → local BLE/NFC still works with cached revocation list *(assumption: valid 24 h)*; `ZCU-FL` offline → mechanical key and local PEPS; `ZCU-RR` offline → tailgate and charge-port commands denied while cabin access retained; revoked temporary key → immediate deletion of secure-element slot and owner notification. |
| Outputs and signals | `key_id`, `cert_serial_hash`, `uwb_range_m`, `relay_suspect`, `command_nonce`, `auth_role`, `remote_cmd_type`, `secosc_mac_ok`, `revocation_list_version`, `pa_session_id`. |
| Protocols and stacks | UWB IEEE 802.15.4z with time-of-flight distance bounding, BLE LE Secure Connections, NFC and Wi-Fi WPA3 at `ZCU-FL`; mTLS 1.3 backend API; X.509 certificate lifecycle with `ECU-SY-PKI` and `ECU-SY-HSM`; SOME/IP between `HPC-CENTRAL` and `ZCU-FL`; CAN FD SecOC to `ECU-BD-PEPS`; LIN 2.2A to door/latch nodes; MACsec on backbone; DoIP/UDS `0x29` for key provisioning. |
| DTC / UDS behaviour | `B1621` *(illustrative)* UWB ranging anomaly or relay suspect; `B1622` *(illustrative)* digital key certificate revoked; `B1623` *(illustrative)* backend remote command rejected; `B1624` *(illustrative)* PEPS SecOC MAC failure; `B1625` *(illustrative)* secure element write fault. UDS `0x19` stores hashed key ID, ranging result and rejection reason without storing credentials; `0x2E` + `0x29` gates key slot provisioning; `0x31` runs UWB anchor self-test. |

### 4.4 Interaction sequence

```mermaid
sequenceDiagram
  participant OWN as Smartphone or owner backend
  participant TLS as HPC-CENTRAL TLS and PKI
  participant DKEY as ZCU-FL ECU-IF-DKEY
  participant FW as ECU-NW-FW
  participant PEPS as ECU-BD-PEPS
  participant ZCU as ZCU-FL and ZCU-RR
  OWN->>TLS: Signed command with certificate and nonce
  TLS->>TLS: Verify revocation list role and freshness
  alt Certificate revoked or relay anomaly
    TLS->>OWN: Deny and request NFC or physical key
    TLS->>FW: Report security event
  else Authenticated
    TLS->>DKEY: Authorised command over SOME/IP
    DKEY->>DKEY: UWB distance bounding and secure element check
    DKEY->>FW: Command envelope with SecOC MAC request
    FW->>PEPS: SecOC protected CAN FD wake and unlock
    PEPS->>ZCU: Actuate latch and climate proxy
    ZCU-->>TLS: Achieved state and audit record
  end
```

### 4.5 Mode state table

| Mode | Entry condition | Permitted action | Exit / fail-safe |
|---|---|---|---|
| `PARK_LOCKED` | IG_OFF, doors locked, UWB listening | Passive UWB, NFC, backend unlock | Valid key distance <2 m → `AUTH_PENDING` |
| `AUTH_PENDING` | Certificate and nonce under verification | Verification only | Pass → `COMMAND_EXEC`; fail → `DENIED` |
| `DENIED` | Revoked key, relay suspect or policy block | No actuation, owner notification | Re-auth via NFC or physical key |
| `COMMAND_EXEC` | SecOC command dispatched to PEPS | Unlock, climate start, remote park handover | Feedback OK → `ACTIVE_SESSION`; else `HOLD_SAFE` |
| `ACTIVE_SESSION` | Remote park or preconditioning active | Bounded session with heartbeat | Expiry → `PARK_LOCKED`; `APP-04-03` takeover on park |
| `HOLD_SAFE` | Actuator feedback missing or eFuse trip | Retain last lock state, alert owner | Diagnostic clear and new authentication |
| `OTA_LOCKED` | OTA campaign programming ZCU | Remote commands blocked | Update complete and verification OK |

---

## 5. APP-06-04 — In-vehicle network bridging, SOME/IP service discovery and gateway routing

**Placement:** `ZCU` / **G2 + G4** for the four regional bridge instances, plus `HPC-CENTRAL` / **G3** for central coordination. Each ZCU terminates its regional CAN FD and LIN buses and bridges to the redundant 1000/100BASE-T1 TSN backbone; `ECU-NW-CGW` (G3+G4 SHARED), `ECU-NW-BGW` (G3) and `ECU-NW-SW` (G3) on `HPC-CENTRAL` coordinate global service discovery, DDS-to-SOME/IP bridging and DoIP routing, consistent with [zonal-allocation-matrix.md](../zonal-allocation-matrix.md).

**Canonical anchors:** `ZCU-FL`, `ZCU-FR`, `ZCU-RL`, `ZCU-RR`, `HPC-CENTRAL`, `ECU-NW-CGW`, `ECU-NW-BGW`, `ECU-NW-SW`, `ECU-NW-DIAG`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-NW-FW`.

### 5.1 Architecture diagram

```mermaid
flowchart TB
  subgraph RING["Redundant TSN backbone ring"]
    SW["ECU-NW-SW 802.1Qbv Qci CB and gPTP"]
    CGW["ECU-NW-CGW and ECU-NW-BGW"]
    DIAG["ECU-NW-DIAG and ECU-SY-DCM"]
    SEC["ECU-SY-SEC and ECU-NW-FW IDS tap"]
  end
  subgraph ZONES["Four ZCU bridge instances"]
    ZFL["ZCU-FL CAN FD LIN and Ethernet bridge"]
    ZFR["ZCU-FR CAN FD LIN and Ethernet bridge"]
    ZRL["ZCU-RL CAN FD LIN and Ethernet bridge"]
    ZRR["ZCU-RR CAN FD LIN and Ethernet bridge"]
  end
  subgraph EDGE["Edge buses"]
    CH["Safety island CAN FD direct channel"]
    BODY["Body comfort LIN and CAN FD"]
    SEN["Radar camera USS zone sensors"]
    DHB["DoIP diagnostic tester"]
  end
  DHB --> DIAG
  DIAG --> CGW
  CGW --> SEC
  SEC --> SW
  SW --> ZFL
  SW --> ZFR
  SW --> ZRL
  SW --> ZRR
  ZFL --> SEN
  ZFR --> CH
  ZRL --> BODY
  ZRR --> BODY
  ZFL -. "802.1CB redundant path" .-> ZRR
```

### 5.2 Decision flowchart with fail-safe branch

```mermaid
flowchart TD
  FRAME["Frame or SOME/IP service event arrives"] --> INTEG{"E2E CRC counter or MACsec and SecOC valid"}
  INTEG -- "No" --> DROP["Drop frame increment Dem DFC and IDS counter"]
  INTEG -- "Yes" --> FW{"Source service in allowlist and rate within limit"}
  FW -- "No" --> QUAR["Quarantine service and alert ECU-SY-SEC"]
  FW -- "Yes" --> RT{"Route table entry and TSN queue available"}
  RT -- "No" --> ALT{"Redundant ring path available"}
  ALT -- "Yes" --> REROUTE["802.1CB path reroute within 50 ms"]
  ALT -- "No" --> LIMP["Fail-safe branch static CAN FD limp-home route"]
  RT -- "Yes" --> SD{"SOME/IP-SD offer subscribe or DDS bridge"}
  SD -- "Yes" --> SUB["Update service registry and multicast SD"]
  SD -- "No" --> FWD["Forward CAN FD LIN or DoIP per gateway table"]
  SUB --> FWD
  FWD --> IDS["Mirror metadata to IDS with gPTP timestamp"]
  QUAR --> IDS
  DROP --> IDS
  LIMP --> SAFE["Preserve braking steering and power channels only"]
```

### 5.3 Trigger, inhibit, fallback and diagnostic contract

| Aspect | Concrete engineering definition |
|---|---|
| Inputs and sources | Regional CAN FD, LIN and 100/1000BASE-T1 frames from `ZCU-FL`, `ZCU-FR`, `ZCU-RL` and `ZCU-RR`; SOME/IP-SD OfferService, SubscribeEventgroup and StopOfferService from HPC and ZCU services; DDS topics from `HPC-ADAS` bridged by `ECU-NW-BGW`; DoIP diagnostic tester requests routed by `ECU-NW-DIAG` and `ECU-SY-DCM`; TSN link-state and gPTP time from `ECU-NW-SW` and `ECU-NW-TSYNC`; allowlist and IDS policy from `ECU-NW-FW` and `ECU-SY-SEC`. |
| Trigger conditions | Incoming CAN FD, LIN or Ethernet frame; SOME/IP-SD OfferService, SubscribeEventgroup and StopOfferService; DDS-to-SOME/IP bridge publication from `HPC-ADAS`; DoIP diagnostic request routed by `ECU-NW-DIAG`; TSN link-state change or ring break; IDS policy update from `ECU-SY-SEC`. |
| Inhibit conditions | E2E CRC or rolling-counter failure; MACsec or SecOC authentication failure; source or service outside `ECU-NW-FW` allowlist; rate limit exceeded on diagnostic or service-discovery traffic; VLAN isolation rule blocking QM guest access to safety CAN FD; security quarantine command. |
| Fallback / degradation | Ring link loss → IEEE 802.1CB frame replication and elimination reroutes within 50 ms *(illustrative)*; ZCU offline → adjacent zone proxy takes non-safety loads while deterministic safety channels remain on `SAFETY-ISLAND`; central HPC degradation → static gateway table in each ZCU maintains body and sensor-to-edge routing; cyber incident → isolate offending VLAN and fall back to signed static route table. |
| Outputs and signals | `sd_offer_service`, `sd_subscribe_eventgroup`, `route_table_version`, `vlan_id`, `qbv_gate_state`, `cb_lost_frames`, `secoc_mac_fail_cnt`, `macsec_sci_state`, `ids_alert`, `diag_route_state`. Cycle/timeout *(illustrative)*: SD offer 1 s, SD TTL 3 s, SOME/IP service timeout 500 ms. |
| Protocols and stacks | AUTOSAR CP on ZCU PduR/Com/SoAd/Sd and AUTOSAR AP on HPC; SOME/IP + SOME/IP-SD, DDS RTPS bridged by `ECU-NW-BGW`; CAN FD ISO 11898-1, CAN XL where required, LIN 2.2A ISO 17987; 100/1000BASE-T1 with IEEE 802.1AS/Qbv/Qci/CB TSN; DoIP ISO 13400 and UDS ISO 14229; AUTOSAR E2E Profile 1/2/5, SecOC on CAN FD, MACsec on backbone. |
| DTC / UDS behaviour | `B1631` *(illustrative)* SOME/IP service timeout or missing OfferService; `B1632` *(illustrative)* route table CRC mismatch; `B1633` *(illustrative)* MACsec or SecOC authentication failure; `B1634` *(illustrative)* TSN Qbv queue congestion or 802.1CB lost frames; `B1635` *(illustrative)* IDS quarantine active; `U0100` *(illustrative)* lost communication with target ECU. UDS `0x19` stores VLAN, route version, CB counters and drop reason; `0x22` reads service registry; `0x28` CommunicationControl is restricted to diagnostic sessions and never silences safety channels. |

### 5.4 Interaction sequence

```mermaid
sequenceDiagram
  participant ZFL as ZCU-FL bridge
  participant BGW as ECU-NW-BGW and ECU-NW-CGW
  participant SW as ECU-NW-SW
  participant FW as ECU-NW-FW and ECU-SY-SEC
  participant DIAG as ECU-NW-DIAG
  participant ZRR as ZCU-RR bridge
  ZFL->>BGW: SOME/IP-SD OfferService for front sensors
  BGW->>FW: Validate service ID and instance allowlist
  FW-->>BGW: Allow and sign service registry update
  BGW->>SW: Publish multicast SD over TSN Qbv queue
  SW->>ZRR: Replicate frame for 802.1CB path redundancy
  alt Ring link break during session
    SW->>ZFL: Link down and alternate path active within 50 ms
    ZFL->>ZRR: Direct bridge path for non-safety body traffic
  else Ring healthy
    DIAG->>BGW: DoIP diagnostic route to ZCU-FL
    BGW->>ZFL: Routed UDS PDU over MACsec VLAN
  end
  SW->>FW: Mirror flow metadata with gPTP timestamp
```

### 5.5 Mode state machine

```mermaid
stateDiagram-v2
  [*] --> BOOT_TABLE
  BOOT_TABLE --> ACTIVE_ROUTING: Static table loaded and SD healthy
  ACTIVE_ROUTING --> RING_RECOVERY: TSN link down or CB loss
  RING_RECOVERY --> ACTIVE_ROUTING: Alternate path stable for 2 s
  RING_RECOVERY --> STATIC_LIMP: Dual path failure
  STATIC_LIMP --> BOOT_TABLE: Link restored and table verified
  ACTIVE_ROUTING --> QUARANTINED: IDS or MACsec failure
  QUARANTINED --> ACTIVE_ROUTING: Key rotation and policy clear
  ACTIVE_ROUTING --> DIAG_SESSION: DoIP route authorised
  DIAG_SESSION --> ACTIVE_ROUTING: Session closed and S3Server expiry
  STATIC_LIMP --> SAFE_ONLY: Safety channels isolated and retained
```

---

## 6. Cross-cutting scenario mapping (section 3 of the catalogue)

| Scenario | Concrete path in MOD-06 | Governing applications |
|---|---|---|
| Cold start, wake/sleep and low-voltage recovery | `ECU-IF-DKEY` authenticated UWB wake from `PARK`; `ECU-NW-TSYNC` locks 1PPS before ADAS fusion; low 12V blocks remote climate and suspends non-safety SD traffic while retaining PEPS and eCall | `APP-06-01`, `APP-06-02`, `APP-06-03`, `APP-06-04` |
| Fail-silent / limp-home / MRM | GNSS spoofing or timebase invalid sets `time_confidence` degraded and `APP-04-04` inhibits L3; ring dual-path failure selects `STATIC_LIMP` preserving brake/steer CAN FD; eCall stays independent of backend TLS | `APP-06-01`, `APP-06-02`, `APP-06-04` |
| Zone failover and central HPC degradation | `ZCU-FL` loss removes radio rim and front sensors → V2X and GNSS degraded while `ECU-IF-ECL` backup supply retains emergency call; `HPC-CENTRAL` loss → ZCU static route table and NTP fallback retain body bridging | `APP-06-01`, `APP-06-02`, `APP-06-03`, `APP-06-04` |
| OTA campaign, A/B slot switch and rollback | `ECU-SY-OTA` downloads signed package over `APP-06-01` mTLS tunnel; remote commands locked in `OTA_LOCKED`; `ECU-NW-BGW` updates SD registry only after `ECU-SY-BOOT` confirms A/B slot and route-table CRC | `APP-06-01`, `APP-06-03`, `APP-06-04` |
| Cyber incident, secure diagnostic unlock and key rotation | V2X cert revocation discards peer messages; IDS quarantine isolates a ZCU VLAN while preserving MACsec backbone; key rotation via `ECU-SY-PKI` and `ECU-SY-HSM`; UDS `0x29` gates PEPS key provisioning and calibration | `APP-06-01`, `APP-06-03`, `APP-06-04` |
| Thermal derate and energy / torque arbitration | Modem TX duty limited on thermal rise *(illustrative)*; `ECU-EN-PWR` low-voltage shed disables Wi-Fi hotspot before eCall and PEPS; remote preconditioning denied when battery energy budget is exhausted | `APP-06-01`, `APP-06-03` |

---

## Reality Cross-Check

- **Standards-backed:** 3GPP C-V2X PC5 architecture (Release 14 and later), ETSI ITS message containers, IEEE 802.1AS gPTP, IEEE 802.1Qbv/Qci/CB TSN, IEEE 802.15.4z UWB ranging, TLS 1.3 RFC 8446, ISO/SAE 21434:2021, UNECE R155/R156, ISO 14229 UDS, ISO 13400 DoIP, ISO 11898-1 CAN FD, ISO 17987 LIN, AUTOSAR Classic/Adaptive Platform with SOME/IP, SOME/IP-SD, E2E and SecOC.
- **Illustrative / assumption:** all numeric values — 10 Hz CAM, 500 ms V2X TTL, 5 s replay window, 3 TLS retries, <1 ms gPTP accuracy, 100 s holdover, 10 ms GNSS clock-jump veto, 3 percent odometry mismatch, 2 m UWB distance bound, 5 s command freshness, 12.2 V battery floor, 50 ms ring reconvergence, 1 s SD offer, 3 s SD TTL, 500 ms service timeout, 24 h cached revocation list and all `B16xx`/`U01xx` DTC codes — are *(illustrative)* or *(assumption)*.
- **Architecture reality:** regional spectrum and Stolen Vehicle Security rules vary by market; eCall applicability, C-V2X versus ITS-G5 radio selection and UWB distance-bound requirements are *(assumption)* pending market confirmation. No external message is given direct actuator authority; V2X and remote commands are advisory or body-domain only and pass through `ECU-NW-FW` and `ECU-SY-SEC`.
- **Open calibration items:** confirm cellular and PC5 modem integration and antenna diversity with the selected module supplier; validate gPTP grandmaster holdover oscillator against ADAS fusion timing; quantify UWB relay-attack resistance and NFC fallback policy; finalise pseudonym rotation cadence, revocation-list freshness, IDS thresholds, DTC numbering, DID/RID assignments and security levels.

## References

- 3GPP TS 22.185 / TS 23.285 (V2X services and architecture, C-V2X PC5), 3GPP Release 14/15/16; ETSI EN 302 637-2 / EN 302 637-3 (ITS CAM and DENM); ETSI TS 102 894-2 — accessed 2026-12-26.
- Regulation (EU) 2015/758 (eCall), EN 15722 (Minimum Set of Data), CEN/TS 16434; UNECE R155 (Cybersecurity), R156 (Software Updates); ISO/SAE 21434:2021 — accessed 2026-12-26.
- IEEE 802.1AS (gPTP), 802.1Qbv, 802.1Qci, 802.1CB; IEEE 802.3bp (1000BASE-T1), 802.3bw (100BASE-T1); IEEE 802.15.4z (UWB); IETF RFC 8446 (TLS 1.3) — accessed 2026-12-26.
- ISO 14229-1/-7 (UDS), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD / CAN XL), ISO 17987 (LIN); AUTOSAR Classic Platform, Adaptive Platform, SOME/IP, SOME/IP-SD, E2E, SecOC and UCM specifications — accessed 2026-12-26.
- Public silicon and module documentation: Infineon AURIX TC3x/TC4x, NXP S32G/S32Z, Renesas R-Car, Qualcomm Snapdragon Auto connectivity public documentation, u-blox and Quectel automotive cellular/GNSS module datasheets — accessed 2026-12-26.
