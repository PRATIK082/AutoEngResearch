# SWC-AD-PA-STOPGATE

**Parent ECU:** `ECU-AD-PA`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ad-pa.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ad-pa.md).

### 6.4 `SWC-AD-PA-STOPGATE` — Dual-Inverted Stop Latch and Diagnostic Gateway

**Responsibility:** hold the dual-inverted motion/stop latch, protect and publish 10 ms CAN FD requests or immediate emergency-stop frames through `SAFETY-ISLAND`, publish `PaStatus`, and serve UDS diagnostics, signed calibration and A/B rollback. Traces `REQ-PA-DIA-001..004`, `REQ-PA-SAF-002`, `REQ-PA-SEC-002`, `UC-PA-005`.

| Port | Direction | Source / consumer | Rate | Units / protection |
|---|---|---|---|---|
| `CorridorVerdict` | in | `SWC-AD-PA-SAFETYCORRIDOR` | 10 ms *(illustrative)* | CLEAR / HOLD / VIOLATION |
| `OperatorAuthorisation` | in | Driver / remote operator via `ECU-AD-DC` | event + 10 ms *(illustrative)* | Authenticated authorisation token, E2E Profile 5 |
| `Low-Speed Request / Stop` | out | `SAFETY-ISLAND` → `ECU-CH-EPS` / `ECU-CH-BBW` | 10 ms *(illustrative)* | CAN FD, E2E Profile 5, SecOC MAC |
| `PaStatus` | out | `ECU-AD-DC`, `ECU-SY-DEM`, `ECU-SY-EDR` | 10 ms + event *(illustrative)* | DDS, degradation mask and DID snapshot |

Diagram D17 — `STOPGATE` block architecture with SWE.4 guard pattern:

```mermaid
flowchart LR
  VER["CorridorVerdict and OperatorAuthorisation"] --> LATCH{"Dual-inverted enable pair valid?"}
  LATCH -->|"no"| STOP["Emit emergency stop frame and U1A14"]
  LATCH -->|"yes"| P5["AUTOSAR E2E Profile 5 and SecOC"]
  P5 --> TX["CAN FD EPS and BBW request"]
  UDS["UDS over DoIP"] --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> NVM["Signed calibration and A/B slots"]
  AUTH --> DEM["ECU-SY-DEM DTC and DID handler"]
```

Diagram D18 — `STOPGATE` decision flowchart with fail-safe branch:

```mermaid
flowchart TD
  A["Prepare 10 ms parking request"] --> B{"CorridorVerdict VIOLATION or authorisation lost?"}
  B -->|"yes"| Z["Fail-safe emergency stop and U1A14"]
  B -->|"no"| C{"Dual-inverted enable pair valid?"}
  C -->|"no"| Z
  C -->|"yes"| D{"E2E Profile 5 and SecOC context healthy?"}
  D -->|"no"| Z
  D -->|"yes"| E{"CAN FD ACK and deadline within 30 ms assumption?"}
  E -->|"no"| F["3-cycle debounce then U1A71 and emergency stop"]
  E -->|"yes"| G["Publish request and PaStatus"]
```

Diagram D19 — `STOPGATE` calibration and signed A/B rollback sequence (traces `UC-PA-005`, `REQ-PA-SEC-002`, `REQ-PA-DIA-003`):

```mermaid
sequenceDiagram
  participant OTA as "ECU-SY-OTA"
  participant TST as "Tester via DoIP"
  participant SG as "SWC-AD-PA-STOPGATE"
  participant HSM as "HSM and secure boot"
  participant NVM as "Calibration and A/B slots"
  participant DEM as "ECU-SY-DEM"
  TST->>SG: "0x27 SecurityAccess or 0x29 Authentication"
  TST->>SG: "0x31 signed USS extrinsics and corridor margin"
  SG->>HSM: "Verify signature and checksum"
  HSM-->>SG: "Verification verdict"
  alt "signature valid"
    SG->>NVM: "Commit calibration with monotonic version"
    SG-->>TST: "0x31 positive response"
  else "signature invalid"
    SG->>NVM: "Retain previous valid calibration"
    SG->>DEM: "Report U1A72 and security event"
    SG-->>TST: "0x31 negative response"
  end
  OTA->>SG: "0x34 to 0x37 signed A/B image under UN R156 01 series"
  SG->>HSM: "Verify active slot image hash"
  alt "hash valid"
    HSM-->>SG: "Activate new slot"
  else "hash invalid"
    HSM-->>SG: "Roll back to golden slot and fail-silent"
    SG->>DEM: "Report U1A76"
  end
```

**SWE.4 illustrative defensive corridor-stop guard pattern** *(illustrative)*:

```c
/* SWE4-PA-001: illustrative ASIL-D corridor stop guard */
typedef struct {
    uint16_t motion_enable;
    uint16_t motion_enable_inv;  /* dual-inverted safety storage */
    uint16_t e2e_counter;
} PaStopGateState;

static PaStopGateState pa_gate = {0U, 0xFFFFU, 0U};

static bool Pa_MotionPermitted(const PaCorridorVerdict *cor,
                               const PaOperatorAuth *auth,
                               const PaSupervisorVerdict *sup)
{
    if ((cor == NULL) || (auth == NULL) || (sup == NULL)) {
        return false;
    }
    if ((pa_gate.motion_enable ^ pa_gate.motion_enable_inv) != 0xFFFFU) {
        return false; /* dual-inverted storage corrupted */
    }
    if ((cor->state != PA_CORRIDOR_CLEAR) || (auth->authorised == false)) {
        return false; /* corridor violation or authorisation withdrawn */
    }
    if (E2E_CheckProfile5(cor->payload, cor->crc, cor->counter) != E_OK) {
        return false; /* CRC or counter failure */
    }
    return (sup->agreement == AD_AGREE_OK);
}
```

Every rejection path issues an emergency stop via `SAFETY-ISLAND`, reports a Dem event and sets `U1A14`; no rejection path may fall through to motion transmission.

**Failure modes and DTC / UDS:**

| Failure mode | Detection mechanism | Debounce | DTC *(assumption)* | UDS service / reaction |
|---|---|---|---|---|
| PA emergency stop / corridor violation | Corridor verdict and stop gate | immediate | `U1A14` | `0x19`, `0x22` DID stop reason, emergency stop via `SAFETY-ISLAND` |
| Timestamp discontinuity | gPTP delta >1 ms *(assumption)* | 1 cycle *(illustrative)* | `U1A70` | `0x19`, discard frame, re-evaluate `SYNC_LOCK` |
| LIN / E2E CRC or counter / CAN FD ACK loss | LIN checksum / `E2E_P05Check` and ACK monitor | 2 cycles USS, 3 cycles CAN FD *(illustrative)* | `U1A71` | `0x19`, quarantine source, emergency stop |
| USS echo anomaly or calibration invalid | Echo plausibility and signed hash | 2 cycles / immediate | `U1A72` | `0x31` rollback to previous valid calibration, fail-silent |
| Pose/localisation low confidence | `ECU-AD-MAP` confidence and jump check | 3 cycles *(illustrative)* | `U1A73` | `0x19`, abort trajectory, emergency stop |
| Corridor violation / rear cross-traffic inhibit | Swept-path grid and `BsmStatus` | immediate | `U1A74` / `U1A75` | `0x19`, hold or stop, inhibit resumption |
| Boot / A/B image hash invalid | HSM secure boot and model hash | immediate | `U1A76` | `0x34`–`0x37` golden slot rollback, log `ECU-SY-DEM` event |

---

## 7. Diagnostics, Calibration and OTA A/B Rollback Contract

| Diagnostic item | ID / service | Details | Source / trace |
|---|---|---|---|
| Read DTC information | UDS `0x19` | `U1A14`, `U1A70`–`U1A76` *(assumption)* with status mask and snapshot | `REQ-PA-DIA-001`, `REQ-PA-DIA-002` |
| Read / write DID | UDS `0x22` / `0x2E` | Stop reason, active slot ID, corridor-clearance bitmask, last USS snapshot, authorisation state, calibration hash; writes require `0x27` SecurityAccess or `0x29` Authentication | `REQ-PA-DIA-003`, `REQ-PA-DIA-004`, `REQ-PA-SEC-003` |
| Routine control | UDS `0x31` | USS transducer offsets, surround-view extrinsics, swept-path safety margin, stop distance; signed payload, checksum and monotonic version before NvM commit | `REQ-PA-DIA-003` |
| Download / upload / exit transfer | UDS `0x34`–`0x37` | Signed A/B image transfer via DoIP ISO 13400 under UN R156 01 series SUMS (in force 2026-06-04); golden slot retained; RXSWIN reported | `REQ-PA-SEC-002`, `UC-PA-005` |
| Security access / authentication | UDS `0x27` / `0x29` | Distinguish `0x27` SecurityAccess (seed/key) from `0x29` Authentication (PKI certificate / challenge-response) per ISO 14229-1:2026; audit-logged per UN R155 | `REQ-PA-SEC-003` |
| Transport timing | DoIP ISO 13400 | `P2Server` 50 ms, `P2*` 5000 ms, `S3Server` 5000 ms *(standard ISO 14229 defaults)* | `REQ-PA-DIA-001` |

---

## 8. Timing Budget and Resource Envelope

All per-stage numbers below are *(illustrative)* / *(assumption)* pending target-hardware WCET measurement; the sum is bounded by the <=100 ms corridor-to-stop *(assumption)* and D3 100–150 ms FTTI envelope *(illustrative)* with supervisor sub-chain <20 ms *(illustrative)*.

| Stage | Owner | Budget *(illustrative)* | Mechanism on overrun |
|---|---|---|---|
| USS echo and camera capture with gPTP timestamp | `ECU-AD-USS`, `ECU-AD-CAM-R`, `ZCU-*` | 0–20 ms *(assumption)* | 2-cycle USS debounce / 150 ms timeout quarantine |
| `SLOTDET` filtering and slot fusion | `SWC-AD-PA-SLOTDET` | 2–4 ms *(assumption)* | Mark slot unconfirmed, stop demand |
| `TRAJPLAN` bounded trajectory | `SWC-AD-PA-TRAJPLAN` | 4–7 ms *(assumption)* | Static iteration cap, abort trajectory |
| `SAFETYCORRIDOR` and `STOPGATE` E2E/SecOC | `SWC-AD-PA-SAFETYCORRIDOR`, `SWC-AD-PA-STOPGATE` | 1–3 ms *(assumption)* | Invalidate dual-inverted enable, emergency stop |
| Independent supervisor stop gate | `ECU-AD-CA` / `ECU-AD-CTRL` on `SAFETY-ISLAND` | <20 ms *(illustrative)* | Direct emergency stop via `ECU-CH-BBW` |
| **Total corridor violation to stop decision** | `ECU-AD-PA` + `SAFETY-ISLAND` | **<=50 ms *(assumption)* of the 100 ms budget** | Preserves margin for `ECU-CH-BBW` friction brake |

---

## Reality Cross-Check

- **Virtual/functional vECU nature:** `ECU-AD-PA` is one of the 22 canonical `ECU-AD-*` functional/virtual anchors on `HPC-ADAS`, **not a separate production metal ECU**; production parking stacks commonly combine USS gateway, surround-view and trajectory functions in a domain or parking controller (gap `G1` in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md)). The four named SWCs are a virtual-ECU partition decomposition.
- **ISO 21448:2022 (SOTIF) vs ISO 26262:** low-speed VRU intrusion, USS crosstalk, tow-ball/curb false echoes and camera glare are functional insufficiencies without E/E faults and require scenario-based V&V per ISO 34505:2025 plus ODD restriction and corridor margins in addition to ASIL-B/D E/E safety. ISO/PAS 21448:2019 is withdrawn; ed. 2 remains ISO/WD 21448 (`G6`).
- **UN R151 Amd.1 BSIS / UN R152 AEBS envelopes (G13):** UN R151 Amd.1 para 5.3.1.4 defines a concrete bicycle BSIS envelope (5–20 km/h, 0.9–4.25 m lateral separation, impact position 0–6 m from front-right corner, no signal required beyond 30 m rear / 7 m front) and paras 6.5.8 / 6.7 require non-activation for stationary objects; UN R152 02 series plus Supplement 6 (adopted 2026-06-24, **not yet in force**, para 12.3.3 12-month transition) defines M1/N1 AEBS rear-end/pedestrian/bicycle scope and AEBS/ADS mutual exclusion paras 5.4.4.1–5.4.4.3. Neither regulation type-approves automated parking; both inform adjacent VRU geometry and the AEBS/ADS mode boundary owned by `ECU-AD-DC`. UN R157 Rev.1 MRM applies to ALKS, not parking.
- **ISO 23150:2026 series and AUTOSAR (verified against ISO catalogue):** ISO 23150:2023 is **withdrawn** and replaced by ISO 23150-1:2026, -2:2026 (potentially moving, road, static and free-space object interfaces), -11/-12/-13/-14/-15:2026 (technology-specific; -14 is ultrasonic specific) and -20:2026 (supportive sensor performance, health, calibration and common sensor input interfaces). Electrical, mechanical and raw-data interfaces are excluded, so GMSL2 / LIN / 100BASE-T1 / CAN FD bindings are implementation choices. AUTOSAR AP R24-11 `ara::adi::sensoritf` binds the logical interface via non-platform `ara::com` services, `SWS_ADI_00005` mandates processing by package timestamp, and ADI excludes sensor control, so calibration routes through UDS `0x31`. Current platform baseline is AUTOSAR R26-11 (published 2026-12-01).
- **E2E semantics:** AUTOSAR E2E protects periodic/semi-periodic data and provides **detection only**; Profile 5 uses explicit 8-bit counter, 16-bit CRC (polynomial 0x1021) and implicit 16-bit Data ID, while USS LIN segments rely on LIN checksum / E2E Profile 1 *(assumption)*. Event-based authorisation and HMI topics require explicit timeout/liveliness reaction owners (`G9`).
- **ISO 14229-1:2026 / UN R156:** `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate / challenge-response) are distinct services; UN R156 01 series (in force 2026-06-04) governs SUMS, signed A/B update, rollback and RXSWIN.
- **Production L2+ fail-silent vs forward-looking L3/L4 fail-operational MRM:** Production L2+ parking stacks are **fail-silent without redundancy**, so `ECU-AD-PA` inhibits manoeuvres and holds a safe stop on fault; any dual-channel fail-operational emergency stop is **forward-looking** and confined to the parking ODD pending OEM homologation. UN R157 Rev.1 ALKS MRM (deceleration aim <=4.0 m/s^2, hazard lamps at MRM start, standstill, reactivation only after a new engine start/run cycle; [UN R157 Rev.1](https://unece.org/sites/default/files/2025-06/R157r1e.pdf), accessed 2026-12-26) is a highway-ALKS system-level concept (G2) and is not claimed as parking type approval.
- **Calibration ledger:** every ASIL, FTTI, cycle, latency, speed, margin, power, memory and DTC figure remains *(illustrative)* or *(assumption)* until the open calibration checklist in the [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md) is closed, including USS/camera capture-skew measurement and the OEM ISO 26262-9:2018 Clause 5.4.9 / Table 1 decomposition tuple for the ASIL-D stop path.
- **Neutrality:** no exact-token forbidden proprietary organisation or vendor name appears in this dossier.

---

## References

1. ISO 21448:2022 — Road vehicles — Safety of the intended functionality (SOTIF): https://www.iso.org/standard/77490.html — accessed 2026-12-26.
2. ISO 26262-3:2018 (HARA and safety goals) and ISO 26262-9:2018 (ASIL decomposition, coexistence, dependent failures): https://www.iso.org/publication/PUB200262.html · https://www.iso.org/standard/68391.html — accessed 2026-12-26.
3. ISO 34503:2023 (ODD taxonomy) and ISO 34505:2025 (scenario evaluation): https://www.iso.org/standard/78952.html · https://www.iso.org/standard/78954.html — accessed 2026-12-26.
4. ISO 23150-1:2026, -2:2026, -13:2026, -14:2026, -20:2026 and withdrawn ISO 23150:2023: https://www.iso.org/standard/87975.html · https://www.iso.org/standard/87971.html · https://www.iso.org/standard/87965.html · https://www.iso.org/standard/87966.html · https://www.iso.org/standard/87976.html · https://www.iso.org/standard/83293.html — accessed 2026-12-26.
5. AUTOSAR AP R24-11 Specification of Sensor Interfaces (`ara::adi::sensoritf`, `SWS_ADI_00005`) and FO E2E Protocol Specification (Profile 5): https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_SensorInterfaces.pdf · https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf — accessed 2026-12-26; AUTOSAR R26-11 release (2026-12-01): https://www.autosar.org/ — accessed 2026-12-26.
6. AUTOSAR FO R24-11 Explanation of Time Sensitive Network features and AP Communication Management (MACsec): https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_TimeSensitiveNetworkFeatures.pdf · https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_CommunicationManagement.pdf — accessed 2026-12-26.
7. UNECE UN Regulation No. 151 Amendment 1 (BSIS bicycle envelope para 5.3.1.4, stationary-object paras 6.5.8 and 6.7): https://unece.org/sites/default/files/2025-05/R151am1.e.pdf — accessed 2026-12-26; UN R152 Supplement 6 draft (ECE/TRANS/WP.29/2026/84, adopted 2026-06-24, entry into force pending): https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-84e.pdf — accessed 2026-12-26; UN R157 Rev.1: https://unece.org/sites/default/files/2025-06/R157r1e.pdf — accessed 2026-12-26.
8. UNECE UN Regulation No. 155 (CSMS) and UN R156 01 series (SUMS, in force 2026-06-04), ISO/SAE 21434:2021: https://unece.org/2020-16 · https://www.iso.org/standard/70918.html — accessed 2026-12-26.
9. ISO 14229-1:2026 (UDS, `0x27` SecurityAccess vs `0x29` Authentication), ISO 13400 (DoIP), ISO 11898-1/-2 (CAN FD), ISO 17987 (LIN), ISO 16750, UN R10: https://www.iso.org/standard/87962.html · https://www.iso.org/standard/87961.html — accessed 2026-12-26.
10. Repository baseline (accessed 2026-12-26): [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [01d handbook](../README.md), [canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D3 domain V-Model specification](../domains/03-adas-autonomous-driving.md), [D3 web evidence](../web-evidence/03-adas-autonomous-driving.md).
