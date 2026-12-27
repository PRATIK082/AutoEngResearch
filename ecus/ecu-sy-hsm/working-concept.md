# ECU-SY-HSM Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-sy-hsm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-sy-hsm.md).

## 1. ECU Working Concept, Placement and Envelope

`ECU-SY-HSM` is the canonical **hardware trust anchor and key-management function** shared by `HPC-CENTRAL` and every `ZCU-*`. It is implemented in an isolated HSM subsystem (dedicated crypto CPU, TRNG, symmetric and public-key accelerators, protected key NVM and a bus access firewall) or a discrete secure element where the host SoC has no integrated HSM. It provides five internal services over a PKCS#11-like non-exportable handle API: (1) authenticated boot measurement and signature verification for `ECU-SY-BOOT` and `ECU-SY-UCM`; (2) signature generation/verification and certificate-bound key derivation for `ECU-SY-PKI`, `ECU-SY-SOC` and `ECU-SY-DCM` (`0x29` APCE/ACR and hardened `0x27` fallback); (3) SecOC MAC and freshness counter support plus MACsec SAK handling for `ECU-SY-SEC`; (4) monotonic anti-rollback counters for A/B slot activation and key generation; and (5) device attestation for CSMS/SUMS evidence. This realises the key-protection and anti-rollback treatments of ISO/SAE 21434:2021 Clause 10/12 and UN R155 [2025/5] Annex 5 threats 12.4 (software-provider key compromise), 19.3 (key extraction) and 26.1 (short keys with long validity).

**Central design invariant (freedom from interference):** `ECU-SY-HSM` has **no actuator path, no direct safety-state write and no authority to release or inhibit the safety island**. Its bus bridge blocks non-HSM masters from reading key NVM and monotonic counters; a fault or denial-of-service on the HSM API must leave `ECU-SY-SAFE` and `ECU-SY-EDR` operating on their independent supply and clock. Conversely, an HSM reset or counter exhaustion must never cause an unauthenticated downgrade of an active software slot: `ECU-SY-BOOT` and `ECU-SY-UCM` select the last known-good signed slot or a safe state. This maps to ISO 26262-9:2018 Clause 7 dependent failure analysis and `REQ-SY-SAFE-004`.

### 1.1 Placement Gates G1-G5

| Gate | Baseline meaning | `ECU-SY-HSM` relation | Allowed interaction |
|---|---|---|---|
| `G1` | Safety-critical edge / island | **Not hosted here**; `ECU-SY-SAFE` / `ECU-SY-EDR` own hard-wired safe state | Read-only boot measurement and attestation digest; HSM never asserts safe-state I/O |
| `G2` | Zone-local edge | **Instantiated per `ZCU-*` host** for local SecOC, CAN FD diagnostics and boot verification | Handle-only crypto service to ZCU SWCs; no plaintext key export |
| `G3` | Central HPC | **Primary instance on `HPC-CENTRAL`** for V-UCM campaign signature, PKI, DoIP `0x29` and MACsec | HSM-backed sign/verify and counter increment over internal authenticated channel |
| `G4` | Shared trust / safety link | **G4 anchor** for `ECU-SY-BOOT`, `ECU-SY-PKI`, `ECU-SY-DCM`, `ECU-SY-SEC`, `ECU-SY-OTA`, `ECU-SY-UCM` | Monotonic counters, key handles, measurement register, sealing |
| `G5` | External / cloud interface | **Indirect only** through `ECU-SY-PKI` / `ECU-SY-SOC` | Attestation evidence and CSMS-signed rotation orders; never a direct external socket |

```mermaid
flowchart LR
  subgraph G2["G2 zone local HSM instances"]
    ZHS["ZCU HSM or secure element"]
    ZSEC["ZCU SecOC and DCM clients"]
    ZBOOT["ZCU signed boot"]
  end
  subgraph G3["G3 central HPC HSM instance"]
    CHS["HPC-CENTRAL HSM subsystem"]
    CRYPTO["SWC-HSM-CRYPTO"]
    KEYMGR["SWC-HSM-KEYMGR"]
    MONO["SWC-HSM-MONOTONIC"]
    ATTEST["SWC-HSM-ATTEST"]
  end
  subgraph G4["G4 shared trust clients"]
    PKI["ECU-SY-PKI"]
    DCM["ECU-SY-DCM"]
    SEC["ECU-SY-SEC"]
    OTA["ECU-SY-OTA and UCM"]
    BOOT["ECU-SY-BOOT"]
  end
  subgraph G5["G5 external CSMS and PKI"]
    CSMS["CSMS SUMS and CA backend"]
  end
  subgraph G1["G1 independent safety island"]
    SAFE["ECU-SY-SAFE"]
  end
  ZBOOT --> ZHS
  ZSEC --> ZHS
  BOOT --> CHS
  PKI --> CHS
  DCM --> CHS
  SEC --> CHS
  OTA --> CHS
  CHS --> CRYPTO
  CHS --> KEYMGR
  CHS --> MONO
  CHS --> ATTEST
  KEYMGR -. "rotation order only" .-> CSMS
  ATTEST -. "evidence via ECU-SY-SOC" .-> CSMS
  CHS -. "read only measurement" .-> SAFE
```

### 1.2 Host, SoC Class, Stack and Envelope

| Attribute | Value | Basis / trace |
|---|---|---|
| Host | `HPC-CENTRAL` + `ZCU-*` | [Canonical catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), `ECU-SY-HSM` row |
| SoC class | HSM / Secure Element per host *(illustrative selection: AURIX HSM or S32G3 HSE class from web-evidence; exact silicon pending sourcing)* | [AURIX HSM training](https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf), [S32G3 AN13456](https://www.nxp.com/docs/en/application-note/AN13456.pdf), accessed 2026-12-26 |
| Stack | PKCS#11-like internal handle API, AUTOSAR CSM / Crypto Driver (`CryIf`, `Crypto`) on CP partitions, `ara::crypto`-class provider on AP partitions *(assumption: platform release dependent)*, secure boot measurement, SHE-compatible key slots for legacy ECUs | `REQ-SY-IF-004`, D8 domain Section 3.7 |
| Key hierarchy | Offline OEM root CA → vehicle/CSMS issuing CA → per-ECU X.509 identity (external PKI); **four-tier in-HSM key hierarchy** *(assumption)*: **Tier 0** hardware-unique immutable root / device key → **Tier 1** key-encryption key (KEK) sealing slot blobs → **Tier 2** domain/slot working keys (boot anchor, SecOC MAC and freshness, MACsec SAK, diagnostic auth, attestation) → **Tier 3** ephemeral per-session keys (TLS 1.3, `0x29` DHE / `0x84` SecuredDataTransmission), with monotonic anti-rollback counters per tier *(illustrative hierarchy; OEM CSMS to freeze)* | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html), [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng), accessed 2026-12-26 |
| Active power | 0.2-0.8 W per HSM instance *(illustrative)* | Allocation pending silicon selection and HPC/ZCU power measurement |
| Sleep / quiescent | <= 0.1 mW equivalent with key retention NVM retained *(illustrative)* | `REQ-SY-ENV-004`; key retention must survive power-loss |
| Ambient / junction | -40 to +85 C ambient, <= 105 C junction *(illustrative)* | ISO 16750 / LV 124 qualification class *(assumption)* |
| Crypto throughput | AES-128 CMAC >= 25 MBytes/s and ECDSA P-256 verify typically < 50 ms *(sourced from HSM training and quick-training figures; silicon dependent)* | [AURIX HSM training](https://assets.infineon.com/is/content/infineon/infineon/row/public/documents/10/56/Infineon-AURIX_Hardware_Security_Module-Training-EN.pdf), [TC3xx HSM quick training](https://www.infineon.com/assets/row/public/documents/10/56/infineon-aurix-tc3xx-hardware-security-module-quick-training-en.pdf), accessed 2026-12-26 |
| Counter width | 32 or 64-bit monotonic NVM counters *(assumption)* | D8 web-evidence Section 4 |
| Safety / security classification | SEC primary; ASIL-B(D) FFI context for boot and update integrity only *(assumption pending OEM HARA)* | `REQ-SY-SAFE-003`, ISO 26262-9 Table 1 |

### 1.3 Variant Applicability

| Variant | HSM instances | Key / counter profile | Diagnostic auth profile | Trace |
|---|---|---|---|---|
| `VAR-CEV-001` | `HPC-CENTRAL` + primary ZCUs *(assumption)* | Reduced SecOC key group set; single boot counter per slot *(assumption)* | Hardened `0x27` HMAC-SHA256 fallback with `0x29` where toolchain supports | D8 Section 8 ledger; `REQ-SY-CFG-001` |
| `VAR-PSUV-001` | All `HPC-CENTRAL` + `ZCU-*` hosts | Full key hierarchy, per-slot anti-rollback counters, MACsec SAK handles | `0x29` APCE over TLS DoIP preferred, `0x84` session key | `REQ-SY-SEC-001`, `ATP-SY-001` |
| `VAR-CVAN-001` | Full fleet-logging profile | Fleet attestation keys and shorter rotation interval *(assumption)* | `0x29` APCE + CRL refresh for workshop and fleet tools | `REQ-SY-SEC-003`, `REQ-SY-CFG-002` |

```mermaid
flowchart TD
  PWR["Power on reset"] --> BR["BootROM on HSM core"]
  BR --> HUK["Derive HUK and DUK from PUF or OTP"]
  HUK --> KEK["Unwrap KEK from protected NVM"]
  KEK --> SLOT["Load working key slots and monotonic counters"]
  SLOT --> CRC["CRC and slot policy check"]
  CRC -->|"Fail"| LKGOOD["Select last known good sealed key set"]
  CRC -->|"Pass"| REL["Release host core and announce ready"]
  LKGOOD --> DEG["Degraded service report to Dem"]
  REL --> SERVE["Serve handle API"]
  DEG --> SERVE
```

---
