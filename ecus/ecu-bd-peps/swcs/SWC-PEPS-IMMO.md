# SWC-PEPS-IMMO

**Parent ECU:** `ECU-BD-PEPS`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-peps.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-peps.md).

### 6.3 `SWC-PEPS-IMMO` — Immobiliser / Start Authorisation & Diagnostics

**Responsibility.** Convert a valid `AuthToken` into a bounded, dual-inverted start-authorisation output and SecOC-protected CAN FD command; enforce the UN R116 immobiliser set/unset and 5 min auto-set rules *[Ref 3, Ref 4]*; own the UDS/Dcm/Dem/NvM interface, `0x31` calibration routines, crank load-shed interaction and signed A/B rollback state preservation.

#### 6.3.1 Block architecture (SWE.2)

Diagram 11 traces `SWE2-PEPS-001`, `REQ-PEPS-FN-003`, `REQ-PEPS-DI-001`..`004` and `REQ-PEPS-SF-004`.

```mermaid
flowchart LR
  subgraph IN["Inputs and gated tester path"]
    TOKEN["AuthToken and key role"]
    VEH["Brake gear start button and latch veto"]
    UDS["Dcm UDS requests over DoIP"]
    PWR["Low-voltage and shed status"]
  end
  subgraph MOD["SWC-PEPS-IMMO internal modules"]
    FSM["Immobiliser set unset FSM and 5 min timer"]
    VOTE["Dual-inverted enable word and plausibility"]
    TX["SecOC start and access command encoder"]
    DIAG["DID RID DTC snapshot and routine handler"]
    NVM["CRC NVM save and anti-rollback epoch keeper"]
  end
  subgraph OUT["Outputs"]
    HWEN["Dual-inverted hardware start-enable gate"]
    CANOUT["SecOC CAN FD access start commands"]
    DEMOUT["Dem DTC and security events"]
  end
  TOKEN --> FSM
  VEH --> FSM
  FSM --> VOTE
  PWR --> VOTE
  VOTE --> HWEN
  FSM --> TX
  TX --> CANOUT
  UDS --> DIAG
  DIAG --> NVM
  DIAG --> DEMOUT
  FSM --> DEMOUT
  NVM --> FSM
```

#### 6.3.2 Decision flowchart (SWE.1 / SWE.3)

Diagram 12 realises `REQ-PEPS-FN-003`, `REQ-PEPS-SF-002` and UN R116 8.2.4 / 8.3.5.1.3 *[Ref 3]*.

```mermaid
flowchart TD
  EV["Start request or auth token received"] --> A1{"AuthToken fresh MAC and key role valid"}
  A1 -->|"No"| SET["Immobiliser set start-enable off"]
  A1 -->|"Yes"| A2{"Interior zone and brake gear plausibility"}
  A2 -->|"No"| SET
  A2 -->|"Yes"| A3{"SecOC freshness and E2E valid on vehicle state"}
  A3 -->|"No"| SET
  A3 -->|"Yes"| UNSET["Unset by code interference and arm dual-inverted enable"]
  UNSET --> A4{"Starter circuit action within 5 min"}
  A4 -->|"No"| SET
  A4 -->|"Yes"| A5{"Dual-inverted words agree and watchdog healthy"}
  A5 -->|"No"| SET
  A5 -->|"Yes"| START["Assert start-authorisation command and start auto-set timer"]
  SET --> DTC["Report Dem event if unexpected denial"]
  START --> DTC
```

#### 6.3.3 Interaction sequence: start authorisation and gated diagnostics (SYS.2 / SWE.2)

Diagram 13 realises `REQ-PEPS-FN-003`, `REQ-PEPS-DI-002`, `REQ-PEPS-DI-004` and `REQ-PEPS-SE-004`.

```mermaid
sequenceDiagram
  participant DRV as Driver and start button
  participant AUTH as SWC-PEPS-AUTH
  participant IMMO as SWC-PEPS-IMMO
  participant BSW as SecOC Com Dcm Dem NvM
  participant HW as Dual-inverted start-enable gate
  participant TEST as Authorised diagnostic tester
  DRV->>IMMO: Start button press and brake pedal state
  IMMO->>AUTH: Request interior authorisation token
  AUTH-->>IMMO: AuthGranted token with counter and freshness
  alt Token valid and vehicle plausibility pass
    IMMO->>BSW: SecOC UnsetRequest with freshness value and MAC
    BSW->>HW: Dual-inverted enable word asserted
    IMMO->>IMMO: Start 5 min auto-set timer
  else Token denied or watchdog fault
    IMMO->>HW: Mirrored safe-off word asserted
    IMMO->>BSW: Dem immobiliser denial event with snapshot
  end
  TEST->>BSW: UDS 0x27 SecurityAccess or 0x29 Authentication
  BSW-->>TEST: Seed and authentication challenge
  TEST->>BSW: Gated 0x2E write or 0x31 antenna calibration routine
  BSW->>IMMO: Authorised routine dispatch with CRC check
  IMMO->>BSW: Routine result and NVM commit with anti-rollback epoch
```

#### 6.3.4 State machine (SWE.3)

Diagram 14 covers normal, degraded, safe and diagnostic states (`REQ-PEPS-SF-001`, `REQ-PEPS-EN-004`).

```mermaid
stateDiagram-v2
  [*] --> IMMO_SET
  IMMO_SET --> AUTH_PENDING: Start button or passive wake
  AUTH_PENDING --> IMMO_SET: Auth denied or timeout
  AUTH_PENDING --> IMMO_UNSET: Auth granted and plausibility pass
  IMMO_UNSET --> IMMO_SET: 5 min elapsed without starter action
  IMMO_UNSET --> CRANK_SHED: Low-voltage crank dip
  CRANK_SHED --> IMMO_SET: Supply collapse or watchdog reset
  CRANK_SHED --> IMMO_UNSET: Rail recovered and state resynced
  IMMO_UNSET --> DIAG_SESSION: Authorised UDS extended session
  DIAG_SESSION --> IMMO_SET: Gated calibration failed or rollback refused
  DIAG_SESSION --> IMMO_UNSET: Routine pass and NVM CRC verified
  IMMO_SET --> SAFE_OFF: Dual-word mismatch or SBC watchdog trip
  IMMO_UNSET --> SAFE_OFF: Dual-word mismatch or SBC watchdog trip
  SAFE_OFF --> IMMO_SET: Fault cleared by authorised service reset
```

#### 6.3.5 Inputs, outputs, scheduling and calibration

| Direction | Port / signal | Type and unit | Timing / protection |
|---|---|---|---|
| Input | `AuthToken`, `DenyReason` | protected struct, enum | 10 ms; E2E CRC/counter/Data-ID |
| Input | `BrakeSwitch`, `GearState`, `StartButton`, `LatchVeto[]` | bool / enum | CAN FD 20 ms cyclohexic *(illustrative)*; E2E + SecOC |
| Input | `UdsRequest`, `SupplyState` | Dcm PDU, enum | Event-driven; `0x27` / `0x29` gate |
| Output | `StartEnable_A`, `StartEnable_B` | dual-inverted bool pair | Dedicated hardware pins; checked by SBC |
| Output | `SecOC_AccessCmd`, `SecOC_StartCmd` | secured I-PDU | 20 ms cycle; SecOC MAC + freshness *[Ref 7]* |
| Output | `DtcSnapshot`, `NvmEpoch` | Dem snapshot, uint32 monotonic | On event / authenticated commit |

**Scheduling.** 10 ms cyclic `Immo_MainFunction` with WCET at most 2 ms *(illustrative)*; 1 ms hardware dual-word supervision tick in the safe island *(illustrative)*; `Dcm` scheduled via BSW with P2Server 50 ms *(assumption)*.

**Calibration / routines (`0x31`).** `RID-PEPS-01` LF antenna trim learning, `RID-PEPS-02` UWB anchor distance-offset learning, `RID-PEPS-03` rolling-code resynchronisation with primary-user proof, `RID-PEPS-04` hardware start-enable dual-word self-test. DID examples: `F190` PEPS variant and anchor map, `F191` close-proximity threshold, `F192` anti-rollback epoch *(all DID numbers illustrative)*.

#### 6.3.6 Failure modes and DTC / UDS

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS service |
|---|---|---|---|---|
| Dual-inverted enable word mismatch | Independent SBC/hardware comparator | Force start-enable off; immobiliser set | `B1A20` Start-enable plausibility fault | `0x19`, `0x31` self-test |
| Immobiliser fails to re-set after 5 min | Cyclic timer supervision and peer mirror | Hardware gate forces set on next 1 ms tick | `B1A21` Immobiliser auto-set failure | `0x19`, `0x14` |
| SecOC / E2E command loss on CAN FD | Freshness window and counter skip | Drop command; hold immobiliser set | `B1A22` SecOC authentication failure | `0x19`, `0x22` freshness DID |
| NVM CRC corruption or rollback epoch downgrade | CRC + anti-rollback epoch vs peer ZCU | Default to immobiliser-set and least-featured variant | `B1A23` Key NVM integrity fault | `0x19`, `0x29`, `0x2E` gated recovery |
| Crank dip / supply collapse | Supply supervision and SBC reset reason | Shed non-essential RF; preserve counter and set state | `B1A24` Low-voltage PEPS reset | `0x19`, `0x14` |

---

## 7. Cross-SWC Interface Contract Summary

| Producer -> Consumer | Signal / service | Update rate | Protection | Failure reaction |
|---|---|---|---|---|
| `SWC-PEPS-RANGING` -> `SWC-PEPS-AUTH` | `RangeCm[]`, `ZoneEnum`, `RangeQuality` | 10 ms *(illustrative)* | E2E Profile 2 + freshness | Invalidate zone; deny authorisation |
| `SWC-PEPS-AUTH` -> `SWC-PEPS-IMMO` | `AuthToken`, `KeyRole`, `DenyReason` | Event / 10 ms | Internal MAC + monotonic counter | Immobiliser set |
| `SWC-PEPS-IMMO` -> `ZCU-FL` gateway / `ECU-BD-DCM-*` | `AccessCmd`, `StartCmd` | 20 ms *(illustrative)* | SecOC MAC + truncated freshness *[Ref 7]* | Drop I-PDU; safe-off |
| All SWCs -> `Dcm` / `Dem` / `ECU-SY-SEC` | DIDs, DTC snapshots, security events | Event | `0x27` / `0x29` gate; no key material | Log only; no actuation |

---

## Reality Cross-Check

**Web-verified anchors (accessed 2026-12-26).** Six primary standards/regulatory landmarks were checked directly:

1. **ISO/SAE 21434:2021** is published (Edition 1, 2021-08) and technology-agnostic; its lifecycle clauses cover concept TARA, product development and operations, with Edition 2 already an approved work item under development *[Ref 1, Ref 2]*. The dossier therefore states process goals (TARA, security-event logging, anti-rollback) rather than prescribing a single crypto primitive as mandated by the standard.
2. **UN R116** (as amended) defines "close proximity" as less than 6 m (para. 8.1.13), requires digital keys to comply with Annex 11 (para. 8.2.11), requires at least 50,000 electronic-code variants with rolling codes and a minimum 10-day scan time (para. 8.3.5.1.2), requires unset-to-set return within 5 minutes with no starter action (para. 8.3.5.1.3), forbids permanent override (para. 8.2.4) and forbids the immobiliser from applying or preventing release of brakes (paras. 8.2.9–8.2.10) *[Ref 3]*. **UN R97 Part III** carries equivalent immobiliser definitions and variant/scan-time rules, and R116 Parts III/IV approvals are deemed compliant with R97 Parts II/III *[Ref 4]*. The dossier's 5 min timer, < 6 m close-proximity gate and rolling-code monotonicity are anchored to these texts; all other timings and thresholds remain *(illustrative)*.
3. **IEEE 802.15.4z-2020** specifies HRP-ERDEV with BPRF (nominal 64 MHz PRF), HPRF (124.8 MHz or 249.6 MHz mean PRF), an AES-128 DRBG-generated Scrambled Timestamp Sequence (STS), STS packet configurations 0/1/3 mandatory, and SS-TWR/DS-TWR ranging without clock synchronisation *[Ref 5, Ref 6]*. The IEEE SA catalogue now marks 802.15.4z-2020 as a **Superseded Standard** *[Ref 5]*; production UWB digital-key stacks must confirm the current consolidated IEEE 802.15.4 base plus active amendment status and regional radio approvals before freezing the PHY/MAC conformance plan. This is an explicit **standard-version gap** relative to the repository's 2021-era UWB references.
4. **AUTOSAR CP SecOC** (checked in R25-11 and R24-11) defines `DataToAuthenticator = Data Identifier | secured Authentic I-PDU | Complete Freshness Value`, the `SecuredPDU` assembly with truncated Freshness Value and Authenticator, and Freshness Value Manager counter/timestamp construction plus `SecOC_GetRxFreshness` *[Ref 7, Ref 8]*. The repository protocol baseline names R24-11 / R23-11; the live standard has advanced to R25-11 (and R26-11 material is published), so a **release-drift gap** is recorded for the BSW configuration baseline. The dossier uses the version-independent SecOC construction, which is consistent across checked releases.
5. **ISO 14229-1** has moved to Edition 4 (ISO 14229-1:2026, published 2026-06), which withdraws Edition 3 (2020) and its 2022 amendment *[Ref 9, Ref 10]*. Domain documents in this repository still cite the 2020 edition; the UDS service IDs used here (`0x10`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E`, `0x85`) are carried forward, but the diagnostic conformance plan must be re-baselined to ISO 14229-1:2026 and checked for edition-specific `0x29` authentication details.

**Contradictions and calibration ledger.**

| Item | Catalogue / domain baseline | Web-verified reality | Resolution / open gap |
|---|---|---|---|
| Antenna topology | `S32K3 + UWB/BLE`, `LIN, CAN FD, SecOC` | No anchor count specified in standards; 2–6 anchors are an implementation choice | Anchor counts, LF channels and ranges are *(assumption)*; freeze with OEM packaging study |
| ASIL classification | `ASIL-B` in master catalogue | UN R116/R97 are type-approval regulations, not ASIL assignments; ISO 26262 HARA is OEM-specific | Treat ASIL-B as *(catalogue; pending HARA)*; complete `HAZ-PEPS-001` before safety sign-off |
| Immobiliser disablement | Catalogue mentions Smart Key & Immobilizer | UN R116 para. 8.3.1.1 allows code interference of at least one control unit, or two separate circuits for aftermarket/diesel *[Ref 3]* | Production EV/PHEV architecture uses code interference to powertrain start path; verify circuit-level coverage at vehicle homologation |
| Digital-key relay defence | D4 `REQ-BD-SE-001` requires distance-bound check | IEEE 802.15.4z STS + DS-TWR are the standardised anti-distance-fraud building blocks *[Ref 5]*; robustness under multi-user interference is documented as a trade-off | Calibrate STS length, anchor scheduling and retry policy in RF chamber; no claimed numerical accuracy without measurement |
| Standard editions | Protocol cites AUTOSAR R24-11/R23-11 and ISO 14229-1:2020 | AUTOSAR R25-11 SecOC and ISO 14229-1:2026 are current *[Ref 7, Ref 9]* | Version-drift items logged; no functional requirement invalidated |
| Parked current / WCET / power | D4 sets ZCU-FL < 5 mA *(illustrative)* | No public normative value for the PEPS partition | < 3 mA, 3 ms WCET, 45 mA peak remain *(illustrative)*; pending LV 124 E-19 bench and target measurement |

---

## References

- **[Ref 1]** ISO/SAE 21434:2021, *Road vehicles — Cybersecurity engineering*, ISO/TC 22/SC 32, published 2021-08: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- **[Ref 2]** ISO/SAE AWI 21434 (Edition 2, under development), lifecycle and revision status: https://www.iso.org/standard/95437.html (accessed 2026-12-26)
- **[Ref 3]** UNECE, *UN Regulation No. 116 — Uniform provisions concerning the protection of motor vehicles against unauthorized use*, Revision 1 consolidated text and Amendment 10 (digital-key / close-proximity / immobiliser provisions, paras. 8.1.11–8.1.13, 8.2.4, 8.2.9–8.2.11, 8.3.1.1, 8.3.4–8.3.6): https://unece.org/sites/default/files/2023-09/R116r1e.pdf and https://unece.org/sites/default/files/2023-02/R116am10e.pdf (accessed 2026-12-26)
- **[Ref 4]** EUR-Lex, *UN Regulation No. 97 — Vehicle alarm systems and immobilisers (Part III)*, OJ L 122, 8.5.2012, paras. 31.x / 32.x and equivalence to R116: https://eur-lex.europa.eu/eli/reg/2012/97/oj/eng (accessed 2026-12-26)
- **[Ref 5]** IEEE SA, *IEEE 802.15.4z-2020 — Amendment 1: Enhanced Ultra Wideband (UWB) Physical Layers and Associated Ranging Techniques* (superseded status noted): https://standards.ieee.org/ieee/802.15.4z/10230/ (accessed 2026-12-26)
- **[Ref 6]** IEEE 802.15 Working Group, *IEEE 802.15.4z Enhanced Impulse Radio Task Group scope* (LRP/HRP PHY enhancements, ranging information elements, range up to 100 m): https://www.ieee802.org/15/pub/TG4z.html (accessed 2026-12-26)
- **[Ref 7]** AUTOSAR, *Specification of Secure Onboard Communication (AUTOSAR_CP_SWS_SecureOnboardCommunication), R25-11*, Document ID 654 (DataToAuthenticator, SecuredPDU, Freshness Manager, SecOC_GetRxFreshness): https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- **[Ref 8]** AUTOSAR, *Specification of Secure Onboard Communication (AUTOSAR_CP_SWS_SecureOnboardCommunication), R24-11* (protocol baseline cited by this repository): https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- **[Ref 9]** ISO 14229-1:2026, *Road vehicles — Unified diagnostic services (UDS) — Part 1: Application layer*, Edition 4, published 2026-06: https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- **[Ref 10]** ISO 14229-1:2020, Edition 3 (withdrawn 2026-06, replaced by Edition 4): https://www.iso.org/standard/72439.html (accessed 2026-12-26)
- **Repository baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) (accessed 2026-12-26)
