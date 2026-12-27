# SWC-CH-CRASH-IF

**Parent ECU:** `ECU-CH-CRASH`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-crash.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-crash.md).

### 5.4 `SWC-CH-CRASH-IF` — E2E, SecOC, Post-Crash Interface and Diagnostics

Implements E2E Profile 5 check/protect (CRC-16 `0x1021`, 8-bit counter, 16-bit Data ID, 3-byte header) for ACU status, post-crash brake-hold and HV-isolation request PDUs [R2]; SecOC MAC/freshness verification over big-endian `DataToAuthenticator` [R2]. Diagnostics supports `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31`, `0x3E` over CAN FD/DoIP. UDS `0x27` SecurityAccess and `0x29` Authentication are distinct services per ISO 14229-1:2026; pyro diagnostic routines and EDR retrieval require `0x29` Authentication and remain locked until an authenticated service reset [R11]. Firing logic never depends on a bus command.

Failure modes: E2E timeout/CRC error on status PDU → `U0121` *(canonical)* and conservative post-crash hold; SecOC failure → drop PDU, security event `0x19 0x30` *(illustrative)*, valid crash deployment unaffected.
