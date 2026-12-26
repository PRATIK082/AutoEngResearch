# D8 Safety, Cyber, OTA & Diagnostics — Web-Researched Reality Cross-Check

**Layer:** `01d` web-evidence · **Domain:** D8 (12 canonical `ECU-SY-*` IDs)  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Access date for all web sources:** `2026-12-26`  
**Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Baseline read-only:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [08-safety-cyber-ota-diagnostics.md](../../01c-sdv-zonal-architecture/domains/08-safety-cyber-ota-diagnostics.md) · [01d README](../README.md)

---

## 1. Scope and method

This report cross-checks the 12 canonical D8 entries against public primary standards and production silicon / middleware documentation: `ECU-SY-OTA`, `ECU-SY-VHM`, `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-SAFE`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-EDR`, `ECU-SY-SOC`, `ECU-SY-PKI`, `ECU-SY-BOOT`, `ECU-SY-UCM`.

Evidence collection used repeated `websearch` queries over ISO, UNECE / EUR-Lex, AUTOSAR, ITU-T and silicon vendor primary documents; long PDFs and articles were stored with `ctx_index` and queried with `ctx_search` (indexed sources: AUTOSAR AP UCM/V-UCM R23-11, R24-11, R25-11 and R26-11, AUTOSAR CP Firewall R24-11, AUTOSAR CP SecOC R24-11, AUTOSAR CP Dem R25-11, AUTOSAR FO IDS R23-11/R25-11, AUTOSAR CP IdsM R25-11, Infineon AURIX HSM training, UDS `0x27`/`0x29` comparison, UN R156 01-series analysis). Every URL in this report was accessed `2026-12-26`.

The central 01c invariant — separation of the ISO 26262 safety plane from the update, diagnostic and security plane — is consistent with public standards, but standards do **not** certify any individual D8 logical ECU: UN R155 CSMS and UN R156 SUMS approvals apply to the manufacturer organisation and the vehicle type, while ISO 26262 ASIL allocation comes from the OEM HARA.

---

## 2. Production-reality evidence

### 2.1 HSM and secure boot (`ECU-SY-HSM`, `ECU-SY-BOOT`)

- Production automotive MCUs integrate an isolated HSM subsystem with its own CPU, TRNG, AES and public-key accelerator, protected DFlash for keys, and a bus bridge acting as an access firewall against non-HSM masters; secured boot uses AES-CMAC tamper detection before releasing the main core (`https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf`, `https://www.infineon.com/dgdl/Infineon-AURIX_Hardware_Security_Module-Training-v01_01-EN.pdf?fileId=5546d46269bda8df0169ca6e34c62549`, accessed 2026-12-26).
- SHA-224/SHA-256 and public-key curves up to 256 bits (NIST P-256, Brainpool P-256, Curve25519, Ed25519) are implemented in HSM hardware, making signature verification of boot images and OTA packages a silicon-supported path rather than a software-only assumption (`https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf`, accessed 2026-12-26).
- Next-generation safety-island silicon (AURIX TC4x CSRM) explicitly lists secure boot, secure key storage, key management, secure update, debugger protection, device attestation, flight recorder and remote diagnosis as hardware security use cases, with AEAD/AAD modes for in-vehicle CAN FD and Ethernet (`https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62`, accessed 2026-12-26).
- Network-processor boot reality: the S32G3 BootROM executes on `HSE_M7` immediately after hardware reset; `BOOT_SEQ` in the IVT boot configuration word selects secure boot where control passes to HSE firmware, with 16 XRDC isolation domains and an HSE root of trust supporting secure boot and PKI (`https://www.nxp.com/docs/en/application-note/AN13456.pdf`, `https://www.nxp.com/docs/en/fact-sheet/S32G3VNPFS.pdf`, accessed 2026-12-26). This maps directly to `ECU-SY-HSM` and `ECU-SY-BOOT` on `HPC-CENTRAL` and `ZCU-*`.

### 2.2 PKI and certificate lifecycle (`ECU-SY-PKI`, `ECU-SY-SOC`)

- ISO/SAE 21434:2021 covers the full E/E lifecycle (concept, development, production, operation, maintenance, decommissioning), TARA, CAL 1-4 and cybersecurity management; public implementation guidance maps unique per-ECU cryptographic identity to Clause 10 (development) and production provisioning to Clause 12 (`https://www.iso.org/standard/70918.html`, `https://www.keyfactor.com/blog/iso-sae-21434-how-cryptography-and-pki-keep-connected-vehicles-road-legal/`, accessed 2026-12-26).
- UN R155 Annex 5 explicitly lists compromise of software-provider cryptographic keys (12.4), extraction of cryptographic keys (19.3), use of short keys with long validity (26.1) and development/debug leftovers such as JTAG and development certificates (28.2), so key rotation, revocation and production debug closure are regulatory TARA concerns rather than optional hardening (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, accessed 2026-12-26).
- Commercial key-management stacks provide secure ECU provisioning, AUTOSAR SHE injection and automotive PKI aligned to ISO/SAE 21434 and UN R155, confirming that `ECU-SY-PKI` is a real production function rather than a derived-only construct (`https://etas.com/en/products-services/cybersecurity-products/cycur-kms`, accessed 2026-12-26).

### 2.3 IDS, firewall, SecOC and MACsec (`ECU-SY-SEC`, `ECU-NW-FW`)

- AUTOSAR CP Firewall R24-11 and AP Firewall R25-11 specify stateless filtering (L2-L4 header fields), stateful TCP state-machine and connection-limit checks, rate limiting, allowlist/blocklist and state-dependent filtering, plus deep packet inspection of SOME/IP, SOME/IP-SD, DDS, DoIP and generic byte patterns, with runtime rule adaptation for Intrusion Prevention Systems (`https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_Firewall.pdf`, `https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_RS_Firewall.pdf`, accessed 2026-12-26).
- AUTOSAR on-board IDS is a distributed chain of security sensors, IdsM, Security Event Memory (Sem) and IdsR, not a single central IDS box: raw SEvs are qualified through configurable filter chains into QSEvs with optional timestamp, context data and authenticator, then forwarded to Sem, Dem or IdsR for SOC / SIEM upload; the IDS protocol defines an 8-byte Event Frame and recommends a 16 kByte maximum per individual QSEv (`https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf`, `https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf`, accessed 2026-12-26).
- Production IDS products follow exactly this distributed split, with CAN and Ethernet sensors, an IDS manager and reporter feeding a vehicle SOC, and coverage of UDS, SOME/IP and DoIP (`https://www.etas.com/en/products-services/cybersecurity-products/escrypt-cycurids`, `https://www.etas.com/en/products-services/cybersecurity-products/escrypt-intrusion-detection-and-prevention-solution`, accessed 2026-12-26). ITU-T X.1375 (in-vehicle IDS guidelines), X.1378 (08/2026 IDS evaluation methodology) and X.1381 (Ethernet in-vehicle security guidelines) provide neutral normative context (`https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en`, `https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems`, `https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items`, accessed 2026-12-26).
- AUTOSAR SecOC CP R24-11 standardises Profile 1 (`24Bit-CMAC-8Bit-FV`), Profile 2 (`24Bit-CMAC-No-FV`) and Profile 3 (JASPAR), with freshness-value callouts; MACsec (IEEE 802.1AE + MKA per IEEE 802.1X) is point-to-point Layer 2 protection with GCM-AES-128 default, GCM-AES-256 supported and at least two security associations to rotate keys without traffic interruption (`https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_MACsec.pdf`, accessed 2026-12-26).

### 2.4 Secure OTA, A/B rollback and RXSWIN (`ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-VHM`)

- UN R156 (original version in force 2021-01-22) requires protection of update authenticity and integrity, and for OTA specifically: ability to restore the previous version or place the vehicle in a safe state after a failed or interrupted update, sufficient power to complete the update including recovery, prevention of unsafe driving during update, and informing the user before and after execution (`https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf`, accessed 2026-12-26).
- **R156 01 series:** adopted by WP.29 in November 2025 and in force since 4 June 2026, it inserts new paragraph `7.1.1.3` requiring a SUMS process that assigns a dedicated RXSWIN for every UN Regulation No. X type approval whose type-approval-relevant software is updated, and new paragraph `7.1.4` forbidding software updates to already-registered 01-series vehicles unless an RXSWIN has been assigned to every approval assessed in the update process; `7.2.1.2` becomes "Requirements for RXSWIN", and transitional provisions `13.2`/`13.4` set 1 September 2028 for new approvals and 1 September 2030 for all approvals of the original version (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, `https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf`, `https://www.iso.org/standard/77796.html`, `https://diadrom.com/insights/un-r156-01-series-rxswin`, accessed 2026-12-26). Annex 1 amendment additionally requires documents showing RXSWINs are protected against unauthorised manipulation and describing how RXSWINs or relevant software versions are readable (at least via the OBD interface) and traceable to the auditable register (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, accessed 2026-12-26).
- ISO 24089:2023 (published 2023-02, Amendment 1:2024) specifies software update engineering at organisational and project level for vehicles, vehicle systems, ECUs and infrastructure, covering update-package assembly and deployment after initial development, while explicitly not prescribing specific technologies (`https://www.iso.org/standard/77796.html`, accessed 2026-12-26).
- AUTOSAR AP UCM R24-11/R25-11 is the production middleware realisation of A/B update: `ProcessSwPackage` into the inactive B partition, `Activate` with dependency check and State Management `PrepareUpdate`/`VerifyUpdate`, `Finish` (partition swap and copy of the new inactive slot) or `Rollback` (`PrepareRollback`, optional `ResetMachine`, `VerifyUpdate`), plus production errors `UCM_ROLLBACK_FAILED`, `UCM_UPDATE_VERIFICATION_REJECTED`, `HISTORY_RECORD_FAILED` and `UCM_PREPAREROLLBACK_REJECTED` (`https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf`, `https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`, accessed 2026-12-26). Vehicle-level campaign coordination is separated into V-UCM since R23-11, with a dedicated V-UCM SWS in R26-11 (`https://www.autosar.org/fileadmin/standards/R23-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf`, `https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf`, accessed 2026-12-26).

### 2.5 EDR, DTC and DoIP diagnostics (`ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-VHM`)

- AUTOSAR CP Dem R25-11 provides debouncing, event-to-DTC mapping, DTC priority, aging and post-build configuration, 64-bit DiagnosticDataElements, freeze-frame / extended data records and NvM persistence; DCM dispatches UDS services and queries Dem, while FiM inhibits functions on confirmed faults (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`, `https://www.autosar.org/fileadmin/standards/R3.0.7/CP/AUTOSAR_SWS_DCM.pdf`, accessed 2026-12-26).
- UN R155 Annex 5 threat 21.1 ("unauthorized deletion/manipulation of system event logs"), 20.5 ("unauthorized changes to system diagnostic data") and 18.3 ("diagnostic access via OBD dongle") make tamper-evident event storage and diagnostic authorisation regulatory controls; ITU-T X.1380 (03/2023) gives security guidelines for cloud-based EDR and data storage systems in automotive environments (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`, `https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en`, accessed 2026-12-26).
- DoIP ISO 13400-2:2025 (Edition 3, 2025-06) defines secured and unsecured transport: UDP discovery port 13400, TCP 13400 unsecured, TLS port 3496; payload `0x0004` vehicle announcement, `0x0005` routing activation request, `0x0006` routing activation response, `0x8001` diagnostic message. TLS and DoIP entity firewall are **optional** features, so routed DoIP alone is not authentication (`https://www.iso.org/standard/13400-2`, `https://www.sis.se/en/produkter/road-vehicles-engineering/road-vehicle-systems/electrical-and-electronic-equipment/ss-iso-13400-2-2025`, `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf`, `https://diadrom.com/insights/doip-iso-13400`, accessed 2026-12-26). AUTOSAR DoIP SWS R24-11 checks the tester source address against configured `DoIPTesterSA` and activation type, and sets the "Further action" byte to `0x10` when an `0xE0` secured routing activation is configured but not yet performed.
- UDS ISO 14229-1:2020 introduced Authentication (`0x29`) with PKI Certificate Exchange (APCE) and Authentication with Challenge-Response (ACR), bidirectional authentication and optional session-key derivation for `0x84` SecuredDataTransmission; `0x27` SecurityAccess (OEM-defined seed/key) remains in the standard and in most production ECUs, with ISO 15765-4 reported as deprecating `0x27` for new designs (`https://simmasoftware.com/uds-security-access-authentication`, `https://diadrom.com/insights/securing-the-diagnostic-channel`, accessed 2026-12-26). ISO 14229-1:2026 (Edition 4, published 2026-06-05) cancels and replaces ISO 14229-1:2020 and its 2022 amendment while retaining `0x29` (`https://www.iso.org/standard/87962.html`, `https://diadrom.com/insights/iso-14229-1-2026-what-changed`, accessed 2026-12-26).

### 2.6 Safety supervisor and ASIL decomposition (`ECU-SY-SAFE`)

- ISO 26262-9:2018 Clause 5 / Table 1 permits decomposition of **safety requirements** (never the safety goal) over sufficiently independent elements: ASIL D into `D(D)+QM(D)`, `C(D)+A(D)` or `B(D)+B(D)`; ASIL C into `C(C)+QM(C)` or `B(C)+A(C)`; ASIL B into `B(B)+QM(B)` or `A(B)+A(B)`; ASIL A into `A(A)+QM(A)`. The parenthetical ASIL records the originating safety requirement, independence must be demonstrated (dependent failure analysis, Part 9 Clause 7), and hardware metric targets stay at the original ASIL (`https://www.iso.org/standard/68391.html`, `https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405`, `https://ti.com/lit/wp/sway028/sway028.pdf`, accessed 2026-12-26).
- Production safety-island silicon supports independent fail-safe supervision: S32G3 provides ASIL D lockstep Cortex-M7 and lockstep A53 clusters, 16 XRDC isolation domains, FCCU, LBIST/MBIST, 12 watchdog timers and a stateful inspection firewall/PFE; AURIX TC4x CSRM pairs up to 500 MHz TriCore 1.8 with private NVM and integrated security (`https://www.nxp.com/products/processors-and-microcontrollers/s32-automotive-platform/s32g-vehicle-network-processors/s32g3-processors-for-vehicle-networking:S32G3?tid=vanS32G3`, `https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf`, `https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62`, accessed 2026-12-26).

---

## 3. Normative standards mapping table

| Standard / edition | Normative anchor | D8 canonical IDs | Production / implementation evidence |
|---|---|---|---|
| ISO 26262-9:2018 | Clause 5 Table 1 ASIL decomposition; Clause 7 dependent failures; ASIL retention of safety goal | `ECU-SY-SAFE`, `ECU-SY-EDR`, `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-BOOT` | Lockstep safety-island MCUs, dual-inverted safe-state output, OEM HARA/DFA (`https://www.iso.org/standard/68391.html`) |
| ISO/PAS 21448 (SOTIF) | Intended-function hazard analysis without fault; ODD and MRM interface | `ECU-SY-SAFE`, `ECU-SY-VHM` | Safety supervisor monitors plausibility and latching; no SOTIF certification of a vECU |
| ISO/SAE 21434:2021 | Clause 5 CSMS, TARA, CAL 1-4, Clauses 10/12 development and production identity, Clause 13 incident response | `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-PKI`, `ECU-SY-SOC`, `ECU-SY-EDR` | Per-ECU X.509 identity, HSM provisioning, IdsM/IdsR QSEv pipeline (`https://www.iso.org/standard/70918.html`) |
| UN R155 consolidated 2025/5 (Supplement 3, in force 2025-01-10) | Para 1.1 scope L/M/N/O with >=1 ECU; 2.3 CSMS; 7.2.2.1 three phases; 7.3.1 CSMS CoC; 7.3.3-7.3.4 and Annex 5 Parts A/B/C | `ECU-SY-SEC`, `ECU-SY-PKI`, `ECU-SY-SOC`, `ECU-SY-EDR`, `ECU-SY-DCM` | Threats 12.1/12.4 OTA, 18.3 OBD, 19.3 key extraction, 20.5 diagnostic data, 21.1 log deletion, 24.1 CAN flood (`https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng`) |
| UN R156 + 01 series (in force 2026-06-04) | SUMS, update integrity, OTA rollback/safe state and sufficient power, user information; 01-series `7.1.1.3` and `7.1.4` dedicated RXSWIN per approval; `7.2.1.2` RXSWIN readability; `13.2`/`13.4` transition | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-VHM`, `ECU-SY-PKI` | AUTOSAR UCM/V-UCM A/B activation and rollback; RXSWIN readable via OBD or declared version mapping (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`) |
| ISO 24089:2023 (+ Amd 1:2024) | Organisational and project-level software update engineering; no prescribed technology | `ECU-SY-OTA`, `ECU-SY-UCM`, `ECU-SY-BOOT`, `ECU-SY-VHM` | Campaign manifest, dependency check, activation/rollback record, RXSWIN register (`https://www.iso.org/standard/77796.html`) |
| ISO 14229-1:2020 / 2026 (Edition 4, 2026-06-05) | UDS application layer; `0x10` session, `0x19` DTC, `0x27` SecurityAccess, `0x29` Authentication (APCE/ACR), `0x84` SecuredDataTransmission, `0x85` DTC setting, `0x28` CommunicationControl | `ECU-SY-DCM`, `ECU-SY-DEM`, `ECU-SY-UCM` | AUTOSAR DCM native `0x29` support from CP 4.4.0 and AP; `0x27` still dominant in field (`https://simmasoftware.com/uds-security-access-authentication`) |
| ISO 13400-2:2025 | DoIP secured/unsecured transport; mandatory discovery/routing, optional TLS (3496) and DoIP firewall | `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-NW-DIAG` | AUTOSAR DoIP SWS R24-11 `DoIPTesterSA` allowlist and `0xE0` secured routing activation |
| AUTOSAR AP UCM / V-UCM (R24-11 to R26-11) | `ProcessSwPackage`, `Activate`, `Finish`, `Rollback`, `VerifyUpdate`, A/B inactive partition, production errors | `ECU-SY-UCM`, `ECU-SY-OTA`, `ECU-SY-BOOT` | Verified state machine and campaign coordination (`https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf`) |
| AUTOSAR CP Dem / DCM (R25-11) | DTC maturity/debounce, freeze frame, NvM storage, aging and post-build configuration | `ECU-SY-DEM`, `ECU-SY-DCM` | Fault maturity and healing integrated with FiM (`https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`) |
| AUTOSAR Firewall / MACsec / SecOC / IDS (R23-11 to R25-11) | Stateless, stateful, DPI; 802.1AE GCM-AES-128/256; SecOC profiles 1-3; SEv/IdsM/QSEv/IdsR | `ECU-SY-SEC`, `ECU-SY-HSM`, `ECU-SY-SOC` | Rules in CP/AP middleware, MACsec on Ethernet hops, SecOC on CAN FD PDU groups |
| ITU-T X.1375 / X.1378 / X.1380 / X.1381 | In-vehicle IDS guidelines and evaluation, cloud EDR security, Ethernet IVN security | `ECU-SY-SEC`, `ECU-SY-EDR`, `ECU-SY-SOC` | Neutral test and forensic guidance (`https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems`) |
| IEEE 802.1AE / 802.1AS | Layer 2 MACsec; gPTP time synchronisation for event timestamps | `ECU-SY-SEC`, `ECU-SY-EDR`, `ECU-SY-SOC` | Switch-to-host hop protection and StbM/gPTP-aligned QSEv timestamps |

---

## 4. Quantitative envelope table

All values not explicitly tied to a cited document are marked *(illustrative)* or *(assumption)*. No production measurement is implied for the D8 architecture.

| Parameter | Envelope / value | Basis and source, or explicit tag | D8 owner |
|---|---|---|---|
| Boot trust chain from HSE/HSM BootROM to application release | BootROM -> HSE firmware -> IVT/slot signature check -> application core release; <= 500 ms *(illustrative)* | Structure sourced from `https://www.nxp.com/docs/en/application-note/AN13456.pdf` and `https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf`; timing *(illustrative)* | `ECU-SY-BOOT`, `ECU-SY-HSM` |
| HSM AES-128 CMAC throughput (secured boot integrity) | >= 25 MBytes/s | `https://www.infineon.com/dgdl/Infineon-AURIX_Hardware_Security_Module-Training-v01_01-EN.pdf?fileId=5546d46269bda8df0169ca6e34c62549`, accessed 2026-12-26 | `ECU-SY-HSM` |
| HSM public-key capability | Curves up to 256-bit including P-256, Brainpool P-256, Curve25519, Ed25519; ECDSA P-256 verification typically < 50 ms on Cortex-M4F/M33 class crypto units | Curves: `https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf`; verify time: `https://simmasoftware.com/uds-security-access-authentication`, accessed 2026-12-26 | `ECU-SY-HSM`, `ECU-SY-PKI` |
| A/B rollback time after failed activation | <= 120 s including boot and `VerifyUpdate` *(illustrative)*; one power cycle required by 01c | 01c baseline `08-safety-cyber-ota-diagnostics.md` marks <= 120 s illustrative; UN R156 fallback obligation `https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf`; AUTOSAR UCM rollback states `https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf` | `ECU-SY-UCM`, `ECU-SY-BOOT` |
| Anti-rollback monotonic counter width | 32 or 64 bits stored in HSM NVM *(assumption)* | HSM secure key/storage and monotonic counter architecture inferred from `https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62`; width *(assumption)* | `ECU-SY-HSM`, `ECU-SY-BOOT` |
| Certificate / key rotation interval | Session or campaign keys per update; long-lived ECU identity certificate 365 days with 5-10 year root *(assumption)* | No rotation interval mandated by ISO/SAE 21434 or UN R155; threat 26.1 in `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` requires short keys not to have long validity; numbers *(assumption)* | `ECU-SY-PKI`, `ECU-SY-HSM` |
| MACsec cipher and key-change continuity | GCM-AES-128 default, GCM-AES-256 supported; >= 2 SAs per channel for hitless SAK change | `https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf`, accessed 2026-12-26 | `ECU-SY-SEC`, `ECU-NW-FW` |
| SecOC authenticator and freshness overhead | Profile 1: 24-bit CMAC + 8-bit freshness value; Profile 2: 24-bit CMAC without FV; Profile 3: JASPAR | `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf`, accessed 2026-12-26 | `ECU-SY-HSM`, `ECU-SY-SEC` |
| IDS detection latency (rule-based CAN/Ethernet flood and DoIP activation anomaly) | <= 10 ms local detection; <= 15 min VSOC/SIEM upload when connectivity available *(assumption)* | AUTOSAR IDS pipeline `https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf` specifies no latency; values *(assumption)* pending OEM IDS rule benchmark | `ECU-SY-SEC`, `ECU-SY-SOC` |
| IDS QSEv event frame and context size | 8-byte standard Event Frame; recommended max 16 kByte per individual QSEv | `https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf`, accessed 2026-12-26 | `ECU-SY-SEC`, `ECU-SY-SOC` |
| UDS timing (P2server_max, P2*server_max, S3Server) | 50 ms / 5000 ms / 5000 ms defaults | `https://udssimulator.com/docs/learn/fundamentals` and `https://piembsystech.com/iso-14229-session-timing`, accessed 2026-12-26 (secondary UDS references; verify against licensed ISO 14229-2) | `ECU-SY-DCM` |
| DTC / freeze-frame retention | 200-500 DTC slots with 8-32 KB NvM allocation per host, 1-4 freeze frames per DTC *(illustrative)* | Dem NvM persistence and aging sourced from `https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf`; capacities *(illustrative)* | `ECU-SY-DEM`, `ECU-SY-VHM` |
| EDR pre-fault circular buffer and retention | 5-10 s pre-fault window, tamper-evident write-once region *(illustrative)* | Regulatory log-integrity driver from `https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng` threat 21.1 and `https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en`; sizing *(illustrative)* | `ECU-SY-EDR` |
| Safety supervisor heartbeat and FTTI | 10 ms heartbeat, <= 20 ms internal fault FTTI, 3 missed heartbeats before safe-state inhibit *(illustrative)* | 01c safety mechanism table marks <= 20 ms illustrative; no universal standard value | `ECU-SY-SAFE` |
| OTA precondition floor | Battery state of charge >= 30 %, standstill and parking brake applied, ambient temperature window defined per variant *(illustrative)* | UN R156 sufficient-power rule `https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf`; numeric floor *(illustrative)* | `ECU-SY-OTA`, `ECU-SY-VHM` |
| A/B storage overhead | 2x active image plus >= 15 % free-space margin per HPC/ZCU host *(assumption)* | A/B inactive partition and copy-on-Finish behaviour `https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf`; margin *(assumption)* | `ECU-SY-UCM`, `ECU-SY-BOOT` |

---

## 5. Reality-gap ledger vs 01c catalogue

| Gap ID | 01c catalogue statement | Production / normative reality | Impact on D8 design | Calibration action |
|---|---|---|---|---|
| G-D8-01 | `ECU-SY-DCM` states "`0x29` Authentication preferred over `0x27`" and sequence uses `0x29` | `0x29` entered ISO 14229-1:2020 (APCE + ACR, mutual auth, DHE session key for `0x84`); `0x27` remains in ISO 14229-1:2026 and dominates fielded ECUs; ISO 15765-4 reported deprecation of `0x27` for new designs; `0x29` requires PKI, certificate revocation and time/validity handling (`https://simmasoftware.com/uds-security-access-authentication`, `https://diadrom.com/insights/securing-the-diagnostic-channel`) | A pure `0x29` mandate breaks legacy workshop tooling and needs an explicit coexistence/migration policy, not just a preference | Define per-variant `0x27` HMAC-SHA256 per-device fallback with TRNG seed and NvM lockout counter, and `0x29` APCE mandatory on DoIP / OTA programming path |
| G-D8-02 | 01c References cite ISO 14229-1:2026 and ISO 13400-2:2025; task brief cites ISO 14229-1:2020 | ISO 14229-1:2026 Edition 4 published 2026-06-05 cancels and replaces 2020 + Amd 1:2022; `0x29` introduced in 2020 is retained (`https://www.iso.org/standard/87962.html`, `https://diadrom.com/insights/iso-14229-1-2026-what-changed`) | Normative citations must distinguish origin edition from current edition | Pin dossier citations to ISO 14229-1:2026 for current compliance and note 2020 as the introduction point of `0x29` |
| G-D8-03 | 01c says UNECE R156 / RXSWIN generally, with no 01-series treatment; task brief asks for "R156 + 01 series" | 01 series in force since 2026-06-04 adds `7.1.1.3` dedicated RXSWIN per Regulation X approval and `7.1.4` RXSWIN precondition for updating registered 01-series vehicles; Annex 1 adds RXSWIN manipulation protection and OBD/readability evidence; 2028/2030 transition for original series (`https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf`, `https://diadrom.com/insights/un-r156-01-series-rxswin`) | 01c `ECU-SY-PKI`/`ECU-SY-OTA`/`ECU-SY-VHM` must expose per-approval RXSWIN mapping and protect it against unauthorised manipulation; a single vehicle-wide software version string is insufficient | Add RXSWIN-to-approval register to SUMS evidence, define RXSWIN read path via UDS DID on OBD/DoIP, and gate campaign precheck on RXSWIN presence |
| G-D8-04 | 01c treats `ECU-SY-OTA` + `ECU-SY-UCM` as a single campaign orchestrator pair | AUTOSAR R23-11 split UCM Master into Vehicle Update and Configuration Management (V-UCM), now with a dedicated R26-11 SWS; UCM handles per-ECU package processing/activation/rollback while V-UCM coordinates vehicle-wide campaign, backend authentication and dependency checks (`https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf`) | Campaign orchestration and host-level activation are separate responsibilities; rollback of one ECU can cancel a multi-ECU campaign | Split traceability between `ECU-SY-OTA` (V-UCM + backend) and `ECU-SY-UCM` (per-host UCM), including V-UCM `kCancelling` path |
| G-D8-05 | 01c notes DoIP base transport has no built-in authentication and assumes TLS enablement | ISO 13400-2:2025 lists TLS (TCP 3496) and DoIP entity firewall as **optional**; secured routing activation `0xE0` with "Further action" byte `0x10` is an OEM-configured control in AUTOSAR DoIP R24-11 (`https://www.iso.org/standard/13400-2`, `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf`) | If TLS or `0xE0` is not explicitly enabled, `0x0005` routing activation grants reachability without identity | Make TLS 3496 and/or `0xE0` plus `0x29` APCE a calibrated variant gate, not an implicit stack feature |
| G-D8-06 | 01c models `ECU-SY-SEC` as a central S32G3 + HSM IDS/IPS ECU | AUTOSAR on-board IDS is distributed: sensors in BSW/SWCs -> IdsM (filter chain, SEv->QSEv) -> Sem/Dem/IdsR -> SOC/SIEM; production IDS products use CAN and Ethernet sensors plus IDS manager/reporter (`https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf`, `https://www.etas.com/en/products-services/cybersecurity-products/escrypt-cycurids`) | `ECU-SY-SEC` should be modelled as central correlator/IDS manager plus distributed sensors rather than a single sniffing box | Assign sensor roles to `ECU-NW-FW`, ZCUs and `ECU-SY-DCM`; define QSEv schema and authenticator policy |
| G-D8-07 | 01c assumes MACsec/SecOC, deny-by-default firewall and 802.1Qci policing as a single security stack | SecOC, MACsec and TLS protect different scopes (PDU, hop, session); AUTOSAR Firewall DPI covers SOME/IP, SOME/IP-SD, DDS and DoIP; MACsec is point-to-point L2 with GCM-AES-128/256 (`https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf`, `https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf`) | Blanket "MACsec everywhere" is neither required nor sufficient; CAN FD still needs SecOC and E2E | Define per-link protection matrix and confirm switch/TCAM rule capacity per variant |
| G-D8-08 | 01c labels `ECU-SY-SAFE` ASIL-D and `ECU-SY-DCM`/`DEM`/`BOOT`/`UCM` ASIL-B, with `ASIL-B(D)` in some mechanisms | ISO 26262-9 Table 1 permits decomposition of safety **requirements** only; the safety goal keeps its original ASIL and hardware metric targets; sufficient independence must be shown via DFA (`https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405`, `https://www.iso.org/standard/68391.html`) | Assigning ASIL-B(D) to a diagnostic vECU without a decomposed parent requirement and independence argument is non-compliant | Record parent safety goal, decomposition scheme, independence evidence and DFA in the HARA/TSC before reusing `ASIL-B(D)` |
| G-D8-09 | 01c `ECU-SY-EDR` specifies "tamper-evident write-once flash" and authenticated log region | ISO/SAE 21434 and UN R155 require protection of event-log integrity (Annex 5 threat 21.1) and ITU-T X.1380 gives cloud-EDR security guidelines, but no automotive standard mandates a specific write-once silicon primitive; academic work reports EDR tampering/overwrite risks (`https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en`, `https://usenix.org/system/files/vehiclesec25-setiadji.pdf`) | Implementation choice, not a standard-mandated design; needs explicit threat-model evidence | Calibrate write-once vs authenticated append-only storage, key custody and evidence retention with OEM CSMS |
| G-D8-10 | 01c OTA state machine combines `INSTALL` with `0x85 02` DTC suspension and `0x28` CommunicationControl | UDS `0x85` (ControlDTCSetting) and `0x28` are standard session controls, but AUTOSAR UCM activation/rollback is driven by State Management `PrepareUpdate`/`VerifyUpdate`/`PrepareRollback` and UCM production errors, not by UDS service calls (`https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf`) | Programmer-centric UDS flow can mask platform-level verification failure and rollback production errors | Map DCM/UDS programming-session gates to UCM `kVerifying`/`kActivated`/`kRollingBack` states and log `UCM_ROLLBACK_FAILED` as Dem/EDR evidence |
| G-D8-11 | 01c states "rollback within one power cycle" as `NFR-SDV-004` | UN R156 requires restoration of the previous version **or** a safe state on failed/interrupted OTA, sufficient power including recovery, and user information; it does not mandate A/B slots or a specific rollback time (`https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf`, `https://www.iso.org/standard/77796.html`) | A/B rollback is an implementation choice; safe-state fallback is the regulatory minimum | Confirm whether each variant implements full A/B rollback or safe-state fallback; calibrate <= 120 s *(illustrative)* per host |
| G-D8-12 | 01c `ECU-SY-PKI` lists "UN R155/R156 lifecycle" with key rotation | R155/R156 define CSMS/SUMS processes and threat mitigation duties, not specific rotation intervals, algorithms or PKI hierarchy; ISO/SAE 21434 is process-oriented and technology-neutral (`https://www.iso.org/standard/70918.html`, `https://www.iso.org/standard/77796.html`) | Any numeric rotation interval in D8 dossiers is an engineering assumption, not a standard requirement | Mark all rotation/validity numbers *(assumption)* and validate with OEM CSMS key-management policy |

---

## 6. Open calibration checklist

- [ ] Confirm per-variant UDS diagnostic authorisation split: `0x29` APCE over TLS DoIP / `0xE0` secured routing activation for new OTA path, plus hardened `0x27` HMAC-SHA256 per-device fallback for legacy workshop tools.
- [ ] Pin normative edition labels in all D8 dossiers: ISO 14229-1:2026 (origin of `0x29`: 2020), ISO 13400-2:2025, ISO/SAE 21434:2021, ISO 24089:2023 + Amd 1:2024, UN R155 consolidated 2025/5, UN R156 + 01 series (in force 2026-06-04).
- [ ] Establish RXSWIN-to-UN-Regulation-X register, UDS DID read path (OBD/DoIP), manipulation protection and campaign precheck gate for 01-series vehicles; record 2028/2030 original-series transition exposure.
- [ ] Split `ECU-SY-OTA` (V-UCM campaign orchestration) from `ECU-SY-UCM` (host UCM activation/rollback) in requirement and trace artefacts; include `kCancelling` multi-ECU rollback path.
- [ ] Calibrate secure-boot chain timing, A/B slot partitioning, `VerifyUpdate` window and rollback time per HPC and ZCU variant; replace the *(illustrative)* <= 120 s figure with measured boot/rollback data.
- [ ] Define HSM key hierarchy, monotonic anti-rollback counter width, SecOC freshness synchronisation, MACsec SAK rotation and certificate revocation / key-rotation intervals with the OEM CSMS.
- [ ] Calibrate IDS rule sets, SEv-to-QSEv filter chains, detection latency, QSEv authenticator use, Sem capacity and SOC/SIEM upload schedule against the chosen IDS manager/reporter implementation.
- [ ] Confirm Dem DTC capacity, freeze-frame content, `0x85` DTC suspension behaviour during programming and `0x19` readout policy; no new OEM-specific DTC is invented in this report.
- [ ] Validate EDR pre-fault window, tamper-evidence primitive, StbM/gPTP timestamp sync-status semantics and forensic retention against UN R155 Annex 5 threat 21.1 and ITU-T X.1380.
- [ ] Complete HARA/TARA and dependent failure analysis to justify any `ASIL-B(D)` decomposition and the separation of the safety plane from QM security, diagnostic and update controls.

---

## 7. Mermaid diagrams

### 7.1 Trust chain, OTA A/B rollback and diagnostics boundary (flowchart)

```mermaid
flowchart TD
  BACKEND["Backend signed campaign and RXSWIN mapping"] -->|"mTLS TLS 1.3"| TCU["ECU-IF-TEL TCU"]
  TCU -->|"signed manifest"| VUCM["ECU-SY-OTA V-UCM campaign"]
  VUCM -->|"precheck RXSWIN health SoC"| VHM["ECU-SY-VHM"]
  VUCM -->|"stage image to inactive B slot"| UCM["ECU-SY-UCM ProcessSwPackage"]
  UCM -->|"verify signature and counter"| HSM["ECU-SY-HSM hardware root of trust"]
  HSM -->|"pass"| BOOT["ECU-SY-BOOT Activate and VerifyUpdate"]
  HSM -->|"fail"| REJECT["Reject package and raise QSEv"]
  BOOT -->|"Finish"| ACTIVE["B slot active A slot cloned"]
  BOOT -->|"VerifyUpdate failed or safety fault"| ROLL["UCM Rollback PrepareRollback"]
  ROLL -->|"A slot reactivated"| SAFE_OK["Known good slot and Dem EDR evidence"]
  SAFE["ECU-SY-SAFE independent safety island"] -->|"hard wired inhibit only"| ACTUATORS["Brake steer HV safe state"]
  FW["ECU-NW-FW Firewall and MACsec"] -->|"stateless stateful DPI"| IDS["ECU-SY-SEC IdsM"]
  IDS -->|"QSEv via IdsR"| SOC["ECU-SY-SOC SIEM upload"]
  TST["Workshop tester"] -->|"DoIP UDP 13400 and TLS 3496"| DIAG["ECU-NW-DIAG DoIP gateway"]
  DIAG -->|"routing activation 0x0005 and 0xE0"| DCM["ECU-SY-DCM UDS 0x29 APCE"]
  DCM -->|"0x19 read DTC"| DEM["ECU-SY-DEM NvM DTC and freeze frame"]
  DCM -->|"privileged write denied"| REJECT
  SEC_PLANE["Security and update plane"] -.->|"no actuator assertion"| SAFE
```

### 7.2 Authenticated diagnostic readout and security event reporting (sequenceDiagram)

```mermaid
sequenceDiagram
  participant TST as "Workshop tester"
  participant GW as "ECU-NW-DIAG DoIP gateway"
  participant DCM as "ECU-SY-DCM"
  participant HSM as "ECU-SY-HSM"
  participant DEM as "ECU-SY-DEM"
  participant IDSM as "ECU-SY-SEC IdsM"
  participant SOC as "ECU-SY-SOC"
  TST->>GW: "UDP 13400 vehicle announcement and identification"
  TST->>GW: "TCP 3496 TLS handshake and routing activation 0x0005"
  GW->>DCM: "Authenticated DoIP diagnostic message 0x8001"
  DCM->>TST: "UDS 0x10 0x03 P2 50 ms P2star 5000 ms"
  TST->>DCM: "UDS 0x29 0x00 authenticationConfiguration"
  DCM->>TST: "Supported APCE and ACR suites"
  TST->>DCM: "UDS 0x29 0x02 verifyCertificateBidirectional"
  DCM->>HSM: "Verify X.509 chain and revocation"
  HSM-->>DCM: "Trust anchor and ECDSA P-256 verified"
  DCM-->>TST: "ECU certificate challenge nonce"
  TST->>DCM: "UDS 0x29 0x03 proofOfOwnership"
  DCM->>HSM: "Derive optional DHE session key for 0x84"
  DCM-->>TST: "Role based access granted"
  TST->>DCM: "UDS 0x19 read DTC and freeze frame"
  DCM->>DEM: "GetDTCAndFreezeFrame via NvM"
  DEM-->>DCM: "DTC status and snapshot data"
  DCM-->>TST: "Positive response"
  DCM->>IDSM: "SEv authentication failure or anomaly"
  IDSM->>IDSM: "Filter chain SEv to QSEv with authenticator"
  IDSM->>SOC: "QSEv to IdsR and mTLS SIEM upload"
```

### 7.3 AUTOSAR UCM activation and rollback with RXSWIN gate (stateDiagram-v2)

```mermaid
stateDiagram-v2
  [*] --> kPreparing
  kPreparing --> kPreparing: "ProcessSwPackage into inactive B slot"
  kPreparing --> kVerifying: "Activate and PrepareUpdate after RXSWIN gate"
  kPreparing --> kCleaningUp: "Dependency check rejected"
  kVerifying --> kActivated: "VerifyUpdate passed"
  kVerifying --> kRollingBack: "VerifyUpdate failed"
  kActivated --> kCleaningUp: "Finish swaps A and B slots"
  kActivated --> kCancelling: "V-UCM cancels multi-ECU campaign"
  kCancelling --> kRollingBack: "Coordinated rollback across affected ECUs"
  kActivated --> kRollingBack: "Rollback called by V-UCM"
  kRollingBack --> kRolledBack: "PrepareRollback and ResetMachine passed"
  kRollingBack --> kRollingBackFailed: "UCM ROLLBACK FAILED production error"
  kRolledBack --> kCleaningUp: "Verify rolled back clusters safe"
  kCleaningUp --> kPreparing: "Ready for next campaign"
  kRollingBackFailed --> [*]: "Safe state and EDR evidence latch"
  kCleaningUp --> [*]: "Campaign reported to backend"
```

---

## Reality Cross-Check

| Claim in 01c D8 baseline | Reality / authoritative source | Verdict |
|---|---|---|
| 12 canonical D8 entries are logical functions hosted across HPC, ZCU and safety island | Confirmed: AUTOSAR DCM, Dem, UCM, IdsM and Firewall are software modules instantiated per host, while HSM/secure boot are silicon subsystems; no single ECU holds R155/R156 type approval | Supported; keep separation of logical IDs from physical boxes |
| `0x29` preferred over `0x27` | `0x29` introduced in ISO 14229-1:2020 and retained in 2026 Edition 4 with APCE/ACR, mutual auth and DHE session keys; `0x27` remains in the standard and most production ECUs | Partially supported; needs coexistence and migration calibration |
| UNECE R156 A/B rollback within one power cycle | R156 mandates previous-version restoration **or** safe state, sufficient power including recovery, and user information; 01 series (in force 2026-06-04) additionally mandates dedicated RXSWIN per approval as an update precondition | Gap; RXSWIN per approval and 2028/2030 transition must be added |
| DoIP TLS and firewall assumed enabled | ISO 13400-2:2025 marks TLS (port 3496) and DoIP entity firewall as optional; AUTOSAR DoIP R24-11 provides `DoIPTesterSA` allowlist and `0xE0` secured routing activation | Assumption; must be explicitly configured and tested |
| Central `ECU-SY-SEC` IDS/IPS ECU | AUTOSAR IDS is distributed (sensors, IdsM, Sem, IdsR) and production IDPS uses CAN/Ethernet sensors plus IDS manager/reporter to VSOC | Refine architecture; central role is correlation and reporting |
| ASIL-B(D) on diagnostic and update controls | ISO 26262-9 Table 1 decomposes safety requirements only, not safety goals; independence and DFA must be evidenced | Refine notation and add HARA/DFA prerequisite |
| HSM, secure boot, PKI, MACsec, SecOC, EDR and safety island present in production silicon | Confirmed by public AURIX HSM/TC4x CSRM and S32G3 HSE documentation plus AUTOSAR specifications | Supported with vendor-neutral functional claims |

No forbidden proprietary organisation or vendor token is used; citations are to standards bodies, public regulations and silicon / middleware technical documentation only. All unsourced numeric envelopes are explicitly marked *(illustrative)* or *(assumption)*.

---

## References

1. ISO 26262-9:2018 — Road vehicles, functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Table 1 ASIL decomposition) — <https://www.iso.org/standard/68391.html> — accessed 2026-12-26.
2. ASIL decomposition table summary (ISO 26262-9:2018 Table 1) — <https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405> — accessed 2026-12-26.
3. ISO 26262-9:2018 Table 1 decomposition reference (technical whitepaper) — <https://ti.com/lit/wp/sway028/sway028.pdf> — accessed 2026-12-26.
4. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — <https://www.iso.org/standard/70918.html> — accessed 2026-12-26.
5. UN Regulation No. 155 consolidated [2025/5] (Supplement 3, in force 10 January 2025, scope and Annex 5) — <https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng> — accessed 2026-12-26.
6. UN Regulation No. 155 [2025/5] official PDF — <https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AL_202500005> — accessed 2026-12-26.
7. UN Regulation No. 156 — Software update and software update management system (original version PDF) — <https://unece.org/sites/default/files/2024-03/R156e%20%282%29.pdf> — accessed 2026-12-26.
8. ECE/TRANS/WP.29/2025/142 — Proposal for a new 01 series of amendments to UN Regulation No. 156 (paragraphs 7.1.1.3, 7.1.4, 7.2.1.2, 13.1-13.6, Annexes 1-2) — <https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf> — accessed 2026-12-26.
9. ECE/TRANS/WP.29/GRVA/2025/28 — Justification for mandatory RXSWIN in UN R156 01 series — <https://unece.org/sites/default/files/2025-05/ECE-TRANS-WP.29-GRVA-2025-28e.pdf> — accessed 2026-12-26.
10. UN R156 01 series entry-into-force and transitional provisions analysis — <https://diadrom.com/insights/un-r156-01-series-rxswin> — accessed 2026-12-26.
11. ISO 24089:2023 — Road vehicles, software update engineering — <https://www.iso.org/standard/77796.html> — accessed 2026-12-26.
12. ISO 14229-1:2026 — Unified diagnostic services, Part 1: Application layer (Edition 4) — <https://www.iso.org/standard/87962.html> — accessed 2026-12-26.
13. UDS SecurityAccess (0x27) vs Authentication (0x29), ISO 14229-1:2020/2026 — <https://simmasoftware.com/uds-security-access-authentication> — accessed 2026-12-26.
14. Securing the diagnostic channel with UDS 0x29 and ISO/SAE 21434 — <https://diadrom.com/insights/securing-the-diagnostic-channel> — accessed 2026-12-26.
15. ISO 14229-1:2026 edition change analysis — <https://diadrom.com/insights/iso-14229-1-2026-what-changed> — accessed 2026-12-26.
16. UDS timing fundamentals (P2, P2*, S3 defaults) — <https://udssimulator.com/docs/learn/fundamentals> — accessed 2026-12-26.
17. ISO 13400-2:2025 — Diagnostic communication over Internet Protocol (DoIP), Part 2 — <https://www.iso.org/standard/13400-2> — accessed 2026-12-26.
18. DoIP ISO 13400 explained (ports, routing activation, TLS) — <https://diadrom.com/insights/doip-iso-13400> — accessed 2026-12-26.
19. AUTOSAR CP SWS Diagnostic over IP R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticOverIP.pdf> — accessed 2026-12-26.
20. AUTOSAR AP SWS Update and Configuration Management R25-11 — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_SWS_UpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
21. AUTOSAR AP EXP Platform Design R25-11 (UCM A/B activation and rollback) — <https://www.autosar.org/fileadmin/standards/R25-11/AP/AUTOSAR_AP_EXP_PlatformDesign.pdf> — accessed 2026-12-26.
22. AUTOSAR AP SWS Vehicle Update and Configuration Management R26-11 — <https://www.autosar.org/fileadmin/standards/R26-11/AP/AUTOSAR_AP_SWS_VehicleUpdateAndConfigurationManagement.pdf> — accessed 2026-12-26.
23. AUTOSAR CP SWS Diagnostic Event Manager R25-11 — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf> — accessed 2026-12-26.
24. AUTOSAR CP SWS Firewall R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_Firewall.pdf> — accessed 2026-12-26.
25. AUTOSAR FO RS MACsec R25-11 — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_MACsec.pdf> — accessed 2026-12-26.
26. AUTOSAR CP SWS Secure Onboard Communication R24-11 — <https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf> — accessed 2026-12-26.
27. AUTOSAR FO RS Intrusion Detection System R25-11 — <https://www.autosar.org/fileadmin/standards/R25-11/FO/AUTOSAR_FO_RS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
28. AUTOSAR CP SWS Intrusion Detection System Manager R25-11 — <https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_IntrusionDetectionSystemManager.pdf> — accessed 2026-12-26.
29. AUTOSAR FO PRS Intrusion Detection System R23-11 — <https://www.autosar.org/fileadmin/standards/R23-11/FO/AUTOSAR_FO_PRS_IntrusionDetectionSystem.pdf> — accessed 2026-12-26.
30. Infineon AURIX Hardware Security Module training (AES CMAC, TRNG, bridge firewall) — <https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf> — accessed 2026-12-26.
31. Infineon AURIX HSM quick training (SHA-224/SHA-256, public-key curves) — <https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf> — accessed 2026-12-26.
32. Infineon AURIX TC4x Cyber Security Real-time Module training V1.0 — <https://www.infineon.com/dgdl/Infineon-AURIX_TC4x_Cyber_Security_Real-time_Module_V1.0.pdf-Training-v01_00-EN.pdf?fileId=8ac78c8c97a5967c0197a8eed9672a62> — accessed 2026-12-26.
33. NXP AN13456 S32G3 Boot Process Application Note — <https://www.nxp.com/docs/en/application-note/AN13456.pdf> — accessed 2026-12-26.
34. NXP S32G3 Processors Fact Sheet (HSE, stateful firewall, ASIL D) — <https://www.nxp.com/docs/en/fact-sheet/S32G3VNPFS.pdf> — accessed 2026-12-26.
35. NXP S32G3 Product Brief (XRDC, eFuse, FCCU, watchdogs) — <https://www.nxp.com/docs/en/product-brief/PBS32G3V2.pdf> — accessed 2026-12-26.
36. Embedded in-vehicle IDS for CAN and Ethernet (production IDS manager and reporter architecture) — <https://www.etas.com/en/products-services/cybersecurity-products/escrypt-cycurids> — accessed 2026-12-26.
37. Automotive key management and PKI provisioning documentation — <https://etas.com/en/products-services/cybersecurity-products/cycur-kms> — accessed 2026-12-26.
38. ISO/SAE 21434 cryptography and PKI lifecycle guidance (Clauses 10 and 12) — <https://www.keyfactor.com/blog/iso-sae-21434-how-cryptography-and-pki-keep-connected-vehicles-road-legal/> — accessed 2026-12-26.
39. ITU-T X.1375 (10/2020) — Guidelines for an intrusion detection system for in-vehicle networks — <https://www.itu.int/epublications/en/publication/itu-t-x-1375-2020-10-guidelines-for-an-intrusion-detection-system-for-in-vehicle-networks/en> — accessed 2026-12-26.
40. ITU-T X.1378 (08/2026) — Evaluation methodology for in-vehicle intrusion detection systems — <https://www.itu.int/epublications/en/publication/itu-t-x-1378-2026-08-evaluation-methodology-for-in-vehicle-intrusion-detection-systems> — accessed 2026-12-26.
41. ITU-T X.1380 (03/2023) — Security guidelines for cloud-based event data recorders in automotive environments — <https://www.itu.int/epublications/zh/publication/itu-t-x-1380-2023-03-security-guidelines-for-cloud-based-event-data-recorders-in-automotive-environments/en> — accessed 2026-12-26.
42. ITU-T X.1381 (03/2023) — Security guidelines for Ethernet-based in-vehicle networks — <https://www.itu.int/rec/dologin_pub.asp?id=T-REC-X.1381-202303-I!!PDF-E&type=items> — accessed 2026-12-26.
43. VehicleSec 2025 research on EDR tampering and forensic limitations — <https://usenix.org/system/files/vehiclesec25-setiadji.pdf> — accessed 2026-12-26.
44. Repository baseline (read-only): [08-safety-cyber-ota-diagnostics.md](../../01c-sdv-zonal-architecture/domains/08-safety-cyber-ota-diagnostics.md), [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) — accessed 2026-12-26.
