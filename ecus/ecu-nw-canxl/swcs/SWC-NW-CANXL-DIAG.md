# SWC-NW-CANXL-DIAG

**Parent ECU:** `ECU-NW-CANXL`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-canxl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-canxl.md).

### 4.4 `SWC-NW-CANXL-DIAG` — UDS Diagnostic, DTC and Flash Session Supervisor

**Role:** AUTOSAR CP Application SWC working with Dcm/Dem and `ECU-NW-DIAG` to supervise UDS sessions (`0x10`, `0x22`, `0x2E`, `0x31`, `0x34`/`0x36`/`0x37`, `0x28`, `0x85`, `0x19`), authenticate writes and flash with `0x29` Authentication per ISO 14229-1:2026, keep `0x27` SecurityAccess solely for legacy non-flash compatibility, enforce standstill/voltage preconditions, and coordinate signed UN R156 01 series flash campaigns with `ECU-SY-UCM`. **Safety/security:** ASIL-B / SEC; no XL bulk download authorised without `0x29`.

| Direction | Input | Output | Encoding / protection |
|---|---|---|---|
| Diagnostic | UDS request from `ECU-NW-DIAG` via DoIP or CAN FD | UDS response, NRC, `0x19` DTC snapshot | ISO 14229-1:2026 / ISO 15765-2 / ISO 13400-2:2025 |
| Auth | `0x29` Authentication (`0x01`/`0x02`/`0x03`) or legacy `0x27` SecurityAccess | Session security level and write/download grant | Certificate/PKI vs seed/key distinctly tracked; `0x27` cannot grant `0x34` on XL |
| Flash | Signed campaign manifest, RXSWIN, inactive A/B slot | `0x34`/`0x36`/`0x37` staging, CRC/signature check, `0x85 01`/`0x28 01` restore | UN R156 01 series SUMS/RXSWIN; rollback on abort or timeout |

**Scheduling:** `Runnable_DIAG_Session` event-triggered on Dcm callback; `Runnable_DIAG_Precondition` 100 ms *(illustrative)*; watchdog-supervised session timeout *(assumption: 5 s P2* max)*. **Calibration / configuration:** standstill < 5 km/h *(illustrative)*, voltage window 11–16 V *(illustrative)*, signature algorithm per OEM PKI *(assumption)*, CAN FD fallback grant after 100 ms *(illustrative)*.

```mermaid
flowchart TD
  subgraph IN["Diagnostic inputs"]
    TEST["UDS request via ECU-NW-DIAG"]
    VCOND["Standstill and voltage precondition"]
    MAN["Signed flash manifest and RXSWIN"]
  end
  subgraph CORE["SWC-NW-CANXL-DIAG DCM and DEM"]
    SESS["0x10 session control"]
    AUTH29["0x29 Authentication PKI"]
    AUTH27["0x27 SecurityAccess legacy gate"]
    PRE["Precondition and write gate"]
    FLASH["0x34 0x36 0x37 staging"]
    RESTORE["0x85 01 and 0x28 01 restore"]
    DEM["Own Dem events and 0x19 read"]
  end
  subgraph OUT["Outputs"]
    GRANT["Grant to BRIDGE and CSEC"]
    ROLL["Rollback to ECU-SY-UCM"]
    NRC["UDS negative response"]
  end
  TEST --> SESS
  SESS --> AUTH29
  SESS --> AUTH27
  AUTH29 --> PRE
  AUTH27 -->|"Non flash read only"| PRE
  AUTH27 -->|"Flash or key refresh"| NRC
  VCOND --> PRE
  MAN --> FLASH
  PRE --> FLASH
  PRE --> GRANT
  FLASH --> RESTORE
  FLASH -->|"Signature or CRC fail"| ROLL
  RESTORE --> DEM
  DEM --> TEST
```

```mermaid
flowchart TD
  START["UDS service request received"]
  SESS{"Session 0x10 0x02 or extended allowed"}
  AUTH{"0x29 Authentication valid for write or flash"}
  PRE{"Standstill less than 5 km/h and 11 to 16 V"}
  SIG{"Signed manifest and RXSWIN valid"}
  RUN["Execute read write or flash via BRIDGE"]
  RESTORE["On end abort or timeout restore 0x85 01 and 0x28 01"]
  NRC["Return NRC 0x34 or 0x22 and report Dem"]
  START --> SESS
  SESS -->|"No"| NRC
  SESS -->|"Yes"| AUTH
  AUTH -->|"No for write flash or key refresh"| NRC
  AUTH -->|"Yes or read only"| PRE
  PRE -->|"No"| NRC
  PRE -->|"Yes"| SIG
  SIG -->|"No for flash"| NRC
  SIG -->|"Yes or non flash"| RUN
  RUN --> RESTORE
  RUN -->|"Abort or deadline miss"| RESTORE
```

```mermaid
sequenceDiagram
  participant TST as "Workshop tester"
  participant DIAG as "ECU-NW-DIAG"
  participant CXLDIAG as "SWC-NW-CANXL-DIAG"
  participant CSEC as "SWC-NW-CANXL-CSEC"
  participant BRI as "SWC-NW-CANXL-BRIDGE"
  participant UCM as "ECU-SY-UCM"
  TST->>DIAG: "0x10 0x02 ProgrammingSession"
  DIAG->>CXLDIAG: "Authenticated routing activation"
  CXLDIAG->>TST: "0x29 0x01 requestChallengeForAuthentication"
  TST->>CXLDIAG: "0x29 0x02 verifyProofOfAuthentication certificate"
  CXLDIAG->>CSEC: "Authentication pass and key refresh grant"
  CXLDIAG->>CXLDIAG: "Check standstill and voltage"
  TST->>BRI: "0x34 RequestDownload via XLFF 2048 byte"
  BRI->>UCM: "Staged inactive A/B slot with signed manifest"
  Note over TST,UCM: "Fault injection: forced abort before 0x37"
  CXLDIAG->>UCM: "Rollback to last-known-good slot"
  CXLDIAG->>TST: "0x85 01 and 0x28 01 restored with CANXL_FLASH_ABORT"
```

**Failure modes and DTC / UDS:**

| Failure mode | Detection | Reaction / safe state | DFC / UDS evidence |
|---|---|---|---|
| Unauthenticated write or CANsec key refresh | Dcm `0x29` gate | NRC `0x34` *(illustrative)*; no key or slot modification | `CANXL_DIAG_AUTH_DENIED` |
| Legacy `0x27` used to request XL bulk download | Service-level policy guard | Reject with NRC `0x34` *(illustrative)*; require `0x29` | `CANXL_DIAG_LEGACY_SEED_DENY` |
| Precondition violation or session timeout | 100 ms monitor and watchdog | Abort staging, restore `0x85 01` / `0x28 01` | `CANXL_FLASH_ABORT` |
| Signature or CRC mismatch of staged image | Post-transfer verification | Rollback to last-known-good A/B slot; RXSWIN unchanged | `CANXL_FLASH_SIG_FAIL` |

---

## 5. Cross-Cutting Failure, DTC and Timing Summary

| Fault class | Detection mechanism | Safe state | DFC / UDS handling |
|---|---|---|---|
| CAN XL frame CRC / stuff error | 13-bit PCRC + cascaded 32-bit FCRC, HD=6 *(sourced)* | Discard frame; 3-error debounce *(illustrative)* → XL fail-silent | `CANXL_FCRC_ERR` via `0x19` |
| CAN XL bus-off or PHY mode-switch fault | `CanXL_GetControllerMode`, `CanXL_GetTxStats`, PHY status | Bounded restart → CAN FD ISO-TP fallback | `CANXL_BUS_OFF`, `CANXL_PHY_MODE_FAULT` |
| Long-frame starvation | Priority/AF classification and token bucket | Defer 128–2,048-byte bulk frames; protect control frames | `CANXL_LONG_FRAME_BLOCK` |
| CANsec tag or freshness failure | 4-byte header + 16-byte tag verification, HSM monotonic counter | Drop frame, close secure channel, seal key slot | `CANXL_CSEC_TAG_FAIL`, `CANXL_CSEC_FRESHNESS` |
| Signed route-matrix mismatch | Boot and 100 ms CRC + signature check | Last-known-good matrix or XL fail-silent | `CANXL_CFG_CRC` |
| Diagnostic misuse | `0x29` Authentication, standstill and voltage checks | NRC `0x34` *(illustrative)*, rate-limited security event | `CANXL_DIAG_AUTH_DENIED` |
| Thermal / low-voltage | PMIC sensors and supply monitor | Shed bulk XL flash, preserve CAN FD fallback and validity flag | `CANXL_THERMAL_DERATE`, `CANXL_LV_RECOVERY` |

End-to-end worst-case authenticated bulk-segment budget *(illustrative)*: PHY receive and mode-switch <= 0.2 ms + `CanXL_Receive` and CRC check <= 0.4 ms + CANsec tag/freshness verify <= 0.4 ms + admission and route lookup <= 0.3 ms + E2E recompute and DoIP/ISO-TP handover <= 0.7 ms = **<= 2.0 ms** inside the <= 2 ms receive-to-route target; control-frame deferral bound <= 5 ms *(illustrative)*; fallback switch <= 100 ms *(illustrative)*. These are engineering budgets, not measured production values. No target-ECU DTC is fabricated on a proxy path: each receiving node logs its own network-loss DTC such as `U0140-87` *(illustrative OEM-specific mapping)*.

---

## Reality Cross-Check

1. **CAN XL is real and normatively specified, but not a volume rim bus.** ISO 11898-1:2024 defines XLFF data fields from 1 to 2,048 byte in one-byte steps and CAN XL nodes able to receive all ISO 11898-1 frame formats; 20 Mbit/s data phase requires CAN SIC XL transceivers per CiA 610-3 with arbitration/SIC, FAST TX and FAST RX mode switching maintained by optional PWM coding per CiA 610-1. [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.6 and §4 G4 records that public CAN XL IP/tool evidence remains evaluation-board/FPGA-stage, so this dossier scopes `ECU-NW-CANXL` as `Forward-looking` P1 for diagnostic/flash and future zonal trunks while leaving CAN FD on the volume rim.
2. **Priority and addressing are separated in CAN XL.** Unlike CAN CC/FD where the CAN-ID serves both arbitration and addressing, CAN XL uses an 11-bit priority ID plus a 32-bit acceptance field in the controller hardware filter, with an 8-bit VCID (up to 256 logical networks) and an 8-bit SDT indicating the next OSI protocol (CiA 611-1: content-based addressing, CAN CC/FD mapped tunneling, Ethernet-frame tunneling nodes). `SWC-NW-CANXL-DRV` and `SWC-NW-CANXL-BRIDGE` are specified against these actual fields rather than treating CAN XL as a wider CAN FD identifier.
3. **Error detection is stronger than CAN FD, but long frames can block arbitration.** CAN XL cascades a 13-bit preface CRC (PCRC) with a 32-bit frame CRC (FCRC), giving a true Hamming distance of 6 and detection of any five randomly distributed bit errors. CiA 613-3 LLC frame fragmentation is explicitly *under development* to prevent 128–2,048-byte long frames from blocking high-priority control traffic; therefore `REQ-NW-CANXL-PERF-002` uses admission control and deferral in the bridge instead of assuming fragmentation exists in series silicon.
4. **CANsec is controller-resident, optional at DLL level, and R26-11 supports it on CAN XL only.** Per [CiA CAN XL](https://www.can-cia.org/can-knowledge/can-xl), CiA 613-2 is an optional DLL security add-on indicated by the SEC bit, with a 4-byte header (cipher control information, secure channel ID, freshness value) and a 16-byte authentication-tag trailer; key management remains a priority topic. The [AUTOSAR R26-11 release event](https://www.autosar.org/news-events/release-event) Q&A confirms CANsec on CAN XL in R26-11, planned extension to CAN FD once CiA publishes that specification, and explicitly states CANsec is implemented in the controller with no plans to extend the transceiver. Consequently `REQ-NW-CANXL-CFG-002` gates CANsec by variant and `REQ-NW-CANXL-SEC-002` places keys and freshness in the HSM.
5. **AUTOSAR CP driver support is concrete in R24-11.** [AUTOSAR CP SWS CAN XL Driver R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf) (`CP_SWS_CanXL_00001`..`00119`) specifies the `CanXL_*` API surface, ECUC parameters including `CanXLController`, `CanXLEthPhysAddress`, `CanXLCtrlEthDefaultPriority` and `CanXLEthEgressFifo`, and references CiA 610-1, CiA 611-1, ISO 11898, the CP CAN XL Transceiver Driver and the Ethernet Driver/Interface. This dossier's `SWC-NW-CANXL-DRV` uses those exact API and error names rather than inventing a proprietary driver contract.
6. **UDS `0x27` and `0x29` are distinct.** ISO 14229-1:2026 defines `0x27` SecurityAccess (seed/key) and `0x29` Authentication (certificate/PKI) as different services; following the D7 baseline (`REQ-NW-SEC-003`), `SWC-NW-CANXL-DIAG` requires `0x29` for XL bulk downloads, diagnostic writes and CANsec key provisioning, with `0x27` limited to legacy non-flash compatibility *(assumption)*.
7. **Open calibration and programme gaps.** The 8 Mbit/s sustained throughput assumption, <= 5 ms control deferral, <= 2 ms receive-to-route latency, <= 100 ms fallback switch, 1,024-entry route table, 3-error debounce, 3–7 W typical / <= 10 W peak power, <= 5 mA sleep quiescent, 6 V cold-crank recovery, 105 °C ambient, 11–16 V flash window, standstill < 5 km/h, <= 10 events/s security-event rate and 2.0 ms path budget are *(illustrative)* or *(assumption)* and must be replaced with measured SIC XL PHY, HSM and vehicle/HIL data per `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001`. SIC XL transceiver qualification, CANsec key/counter policy and bus-load/flash-time measurement remain open items in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §4. The split of duty between `ECU-NW-CANXL`, `ECU-NW-CGW`, `ECU-NW-DIAG` and `ECU-NW-FW` remains an OEM architecture decision; ISO 21448:2022 SOTIF does not apply directly to this transport bridge, while ISO 26262:2018 ASIL/DFA/SEooC-FFI caveats remain pending OEM HARA and ISO/SAE 21434 TARA.

---

## References

All sources accessed **2026-12-26**. Standards-body and public-documentation URLs only; local-only toolchain and internal playbooks are referenced in plain code, not linked.

1. ISO — ISO 11898-1:2024, Road vehicles — Controller area network (CAN) — Part 1: Data link layer and physical coding sublayer (CAN XL XLFF, 1–2,048-byte data field, all frame formats) — <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
2. CiA — CAN XL data link layer and physical coding sublayer knowledge page (11-bit priority ID, 32-bit acceptance field, 8-bit VCID/SDT, 13-bit PCRC + 32-bit FCRC HD=6, CAN SIC XL / CiA 610-3 mode switching, PWM coding CiA 610-1, CiA 611-1 SDT values, CiA 613-2 CANsec 4-byte header and 16-byte tag, CiA 613-3 fragmentation under development) — <https://www.can-cia.org/can-knowledge/can-xl> — accessed 2026-12-26.
3. AUTOSAR — CP SWS CAN XL Driver R24-11 (`CanXL_*` API, `CP_SWS_CanXL_00001`..`00119`, `CanXLController`, `CanXLEthPhysAddress`, `CanXLCtrlEthDefaultPriority`, `CanXLEthEgressFifo`, citations CiA 610-1 / 611-1 / ISO 11898) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_CANXLDriver.pdf> — accessed 2026-12-26.
4. AUTOSAR — R26-11 release event Q&A (CANsec on CAN XL supported in R26-11; extension to CAN FD planned after CiA specification; CANsec implemented in controller and not transceiver) — <https://www.autosar.org/news-events/release-event> — accessed 2026-12-26.
5. AUTOSAR — CP R24-11 Layered Software Architecture (Signal-Service-Translation, Translation SWC, E2E CRC/MAC recomputation on uint8 payload) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf> — accessed 2026-12-26.
6. ISO — ISO 14229-1:2026, Road vehicles — Unified diagnostic services (UDS) — Application layer (`0x27` SecurityAccess vs `0x29` Authentication) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
7. ISO — ISO 13400-2:2025, Road vehicles — Diagnostic communication over Internet Protocol (DoIP) — Part 2: Network and transport layer requirements — <https://www.iso.org/standard/87961.html> — accessed 2026-12-26.
8. ISO — ISO 15765-2:2024 (DoCAN ISO-TP) and ISO 17987 (LIN transport protocol and network layer services), catalogued with ISO 11898-1:2024 in [D7 web evidence](../web-evidence/07-zonal-gateways-and-hpc.md) §2.5 — primary entry <https://www.iso.org/standard/86384.html> — accessed 2026-12-26.
9. ISO — ISO 26262:2018 (Parts 2–9), Road vehicles — Functional safety, including ISO 26262-9:2018 Clause 5.4.9 / Table 1 dependent-failure analysis — <https://www.iso.org/standard/68383.html> — accessed 2026-12-26.
10. ISO / SAE — ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
11. UNECE — UN Regulation No. 155, Cyber security and cyber security management system — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-155-cyber-security-and-cyber-security> — accessed 2026-12-26; UN Regulation No. 156 01 series, Software updates and software update management system (in force 2026-06-04) — <https://unece.org/transport/documents/2021/03/standards/un-regulation-no-156-software-updates-and-software-update-management> — accessed 2026-12-26.
12. AUTOSAR — CP SWS Diagnostic Communication Manager R24-11 (Dcm session/security gate and `0x29` Authentication handling) — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf> — accessed 2026-12-26.

---

*End of `ECU-NW-CANXL` dossier. Governing local references (plain code, not linked): `docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md`, `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md`, `scripts/validate-mermaid.mjs`, `scripts/check_repo.mjs`.*
