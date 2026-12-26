# Body Control Module Requirements Trace (ECU-BODY-BCM)

**ECU ID:** `ECU-BODY-BCM` | **Status:** Draft, 2026-12-25  
**Related:** [BCM README](README.md) - [Architecture](architecture.md) - [Working concept](working-concept.md) - [ECU catalogue](../README.md) - Body [traceability](../../book/02-domains/body/04-requirements/traceability.md) - Central [traceability matrix](../../book/04-requirements/traceability-matrix.md)

## 1. Purpose and Conventions

This page is the BCM-level traceability chain required by the playbook: **SWC requirement -> body requirement -> body scenario -> SWC scenario -> verification**. It covers all 47 SWC requirements, 30 SWC scenarios, 33 interfaces and 5 SWCs on `ECU-BODY-BCM`.

- **Requirement IDs** follow `REQ-BCM-<SWC>-NNN` and are defined once in the SWC pages under [`swcs/`](swcs/). They are referenced here, not redefined.
- **Body requirement and scenario IDs** follow `REQ-BODY-*` and `SCN-BODY-*` and are owned by the body domain pages. The canonical body examples are `REQ-BODY-DOOR-014` (`SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022`) and `REQ-BODY-EXT-011` (`SCN-BODY-EXT-012`), reproduced in the [body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md).
- **SWC scenarios** follow `SCN-BCM-<SWC>-NNN`; **use cases** follow `UC-BCM-<SWC>-NNN`; **interfaces** follow `IF-BCM-<SWC>-NNN`.
- **Test IDs** are planning identifiers for this handbook (`UTP-*` unit test procedure, `ITP-*` integration test procedure, `HIL-*` hardware-in-the-loop, `BENCH-*`, `VEH-*`, `SEC-*`). They are not yet formal V-Model artifacts; feature-level tests live under `specs/NNN-feature/v-model/`.
- **Status of all SWC requirements:** Draft. **ASIL:** as defined per requirement; tags marked "(illustrative)" require confirmation by the body HARA (`REQ-BODY-SYS-024`).

## 2. Upstream Body Requirements Covered

| Body requirement | Title (short) | Allocated SWC(s) | BCM requirements |
|---|---|---|---|
| `REQ-BODY-EXT-011` | Automatic low beam activation | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-001`, `-002`, `-004` |
| `SCN-BODY-EXT-012` | Automatic low beam control scenario | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-001`, `-002`, `-004` |
| `REQ-BODY-EXT-012` | Manual light switch selection and override | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-003` |
| `REQ-BODY-EXT-014` | DRL, position and registration plate lamp control | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-008` |
| `REQ-BODY-EXT-016`, `REQ-BODY-EXT-017` | Turn indicator flashing and failure detection; hazard warning signal | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-005`, `-006` |
| `REQ-BODY-EXT-021` | Rear fog lamp interlocks and latching | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-008` |
| `REQ-BODY-EXT-022`, `-023`, `-030` | Bulb/LED failure detection, driver communication loss, tell-tale consistency | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-006` |
| `REQ-BODY-EXT-024`, `-025`, `-027` | Welcome/goodbye lighting; sleep/wake; network-loss fail-safe | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-004`, `-006`, `-007` |
| `REQ-BODY-EXT-028`, `-029` | Diagnostic services and DTC healing; security of lighting commands | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-009` |
| `REQ-BODY-INT-001`, `-007`, `-010` | Courtesy lighting; LIN lighting supervision; secured interior diagnostics | `SWC-BCM-LIGHT` | `REQ-BCM-LIGHT-006`, `-007`, `-009` |
| `REQ-BODY-DOOR-014` | Walk-away locking (ASIL QM, `StR-BODY-ACCESS-003`) | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-002`, `-003`, `-005` |
| `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | Walk-away locking normal / boundary | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-002`, `-003`, `-008` |
| `REQ-BODY-DOOR-001`, `-002` | Central locking execution and feedback; remote and passive keyless lock/unlock | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-001`, `-004`, `-005` |
| `REQ-BODY-DOOR-003` | Rear child lock | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-006` |
| `REQ-BODY-DOOR-007` | Door-ajar detection and warning | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-008` |
| `REQ-BODY-DOOR-009`, `-010` | Safe state on actuator/supply/communication fault; security of door commands | `SWC-BCM-DOOR` | `REQ-BCM-DOOR-001`, `-005`, `-007`, `-008`, `-009` |
| `REQ-BODY-WIP-001` to `REQ-BODY-WIP-010` | Wipers and washers block | `SWC-BCM-WIPER` | `REQ-BCM-WIPER-001` to `-010` (1:1 mapping) |
| `REQ-BODY-SYS-001` to `REQ-BODY-SYS-008` | Body power modes, sleep/wake, supply, cold crank | `SWC-BCM-PWR` | `REQ-BCM-PWR-001` to `-010` |
| `REQ-BODY-SYS-012` to `REQ-BODY-SYS-015` | UDS services, DTC storage, access control, timing | `SWC-BCM-DIAG` | `REQ-BCM-DIAG-001` to `-005`, `-007`, `-008` |
| `REQ-BODY-SYS-016` to `REQ-BODY-SYS-019` | Cybersecurity, authentication, secure boot, key lifecycle | `SWC-BCM-DOOR`, `SWC-BCM-DIAG`, `SWC-BCM-PWR` | `REQ-BCM-DOOR-001`, `-004`, `-007`; `REQ-BCM-DIAG-004`, `-006` |
| `REQ-BODY-SYS-020` to `REQ-BODY-SYS-023` | Timeouts, E2E, bus-off, network management | All SWCs | `REQ-BCM-LIGHT-004`, `-006`; `REQ-BCM-DOOR-005`, `-008`; `REQ-BCM-WIPER-006`, `-010`; `REQ-BCM-PWR-004`, `-008`; `REQ-BCM-DIAG-007`, `-008` |
| `REQ-BODY-SYS-026`, `REQ-BODY-SYS-027` | Freedom from interference, safe state on actuator fault | All SWCs (architecture-level), `SWC-BCM-LIGHT`, `SWC-BCM-DOOR`, `SWC-BCM-WIPER`, `SWC-BCM-DIAG` | `REQ-BCM-LIGHT-006`; `REQ-BCM-DOOR-005`, `-009`; `REQ-BCM-WIPER-005`; `REQ-BCM-DIAG-005`; `REQ-BCM-PWR-007`, `-010` |
| `REQ-BODY-SYS-028` | Telltale and driver notification management | `SWC-BCM-LIGHT`, `SWC-BCM-DOOR` | `REQ-BCM-LIGHT-005`, `-006`, `-008`; `REQ-BCM-DOOR-008`, `-009` |
| `REQ-BODY-SYS-029` | Variant coding and configuration integrity | `SWC-BCM-PWR`, `SWC-BCM-DIAG`, others (safe default) | `REQ-BCM-PWR-009`; `REQ-BCM-DIAG-009`; `REQ-BCM-LIGHT-007` |
| `REQ-BODY-SYS-030` | OTA software update coordination | `SWC-BCM-DIAG` | `REQ-BCM-DIAG-006` |

**Note on body requirements owned by other pages:** `REQ-BODY-EXT-*`, `REQ-BODY-INT-*` and `REQ-BODY-DOOR-001..010` are defined on the body function pages [exterior lighting](../../book/02-domains/body/03-functions/exterior-lighting.md), [interior lighting](../../book/02-domains/body/03-functions/interior-lighting.md) and [door control](../../book/02-domains/body/03-functions/door-control.md); they are referenced here, not redefined. The access-and-security page ([access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md), blocks `REQ-BODY-DOOR-011..030`, `REQ-BODY-ACC-001..010`) is now published; some alarm and keyless rows still reference those blocks by range and should be refined to exact IDs in a follow-up review. The window, mirror, seat and climate blocks belong to other ECUs (`ECU-BODY-DDM`, `ECU-BODY-SEAT`, etc.) and are not allocated to a BCM SWC requirement here.

## 3. SWC Requirement Trace

### 3.1 SWC-BCM-LIGHT

| SWC requirement | Body requirement | Body scenario | SWC scenario | Verification |
|---|---|---|---|---|
| `REQ-BCM-LIGHT-001` | `REQ-BODY-EXT-011` | `SCN-BODY-EXT-012` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` | `UTP-BCM-LIGHT-001`, `HIL-BCM-LIGHT-001`, `BENCH-BCM-LIGHT-001`, `VEH-BCM-LIGHT-001` |
| `REQ-BCM-LIGHT-002` | `REQ-BODY-EXT-011` | `SCN-BODY-EXT-012` | `SCN-BCM-LIGHT-001` | `UTP-BCM-LIGHT-001`, `HIL-BCM-LIGHT-001`, `BENCH-BCM-LIGHT-001` |
| `REQ-BCM-LIGHT-003` | `REQ-BODY-EXT-012`; `REQ-BODY-SYS-001` | `SCN-BODY-EXT-011..020` block; `SCN-BODY-SYS-001` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-004` | `UTP-BCM-LIGHT-002`, `HIL-BCM-LIGHT-001`, `HIL-BCM-LIGHT-004` |
| `REQ-BCM-LIGHT-004` | `REQ-BODY-EXT-011`; `REQ-BODY-EXT-027`; `REQ-BODY-SYS-020` | `SCN-BODY-EXT-012` (fault injection/recovery); `SCN-BODY-EXT-011..020` block | `SCN-BCM-LIGHT-002` | `UTP-BCM-LIGHT-003`, `HIL-BCM-LIGHT-002` |
| `REQ-BCM-LIGHT-005` | `REQ-BODY-EXT-016`; `REQ-BODY-EXT-017`; `REQ-BODY-SYS-028` | `SCN-BODY-EXT-011..020` block; `SCN-BODY-SYS-028` | `SCN-BCM-LIGHT-003` | `UTP-BCM-LIGHT-004`, `HIL-BCM-LIGHT-003` |
| `REQ-BCM-LIGHT-006` | `REQ-BODY-EXT-022`; `REQ-BODY-EXT-023`; `REQ-BODY-EXT-030`; `REQ-BODY-INT-007`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-027`; `REQ-BODY-SYS-028` | `SCN-BODY-EXT-011..020` block; `SCN-BODY-SYS-020`, `-027`, `-028` | `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-004` | `UTP-BCM-LIGHT-004`, `HIL-BCM-LIGHT-003`, `HIL-BCM-LIGHT-004` |
| `REQ-BCM-LIGHT-007` | `REQ-BODY-EXT-024`; `REQ-BODY-EXT-025`; `REQ-BODY-INT-001`; `REQ-BODY-SYS-028`; `REQ-BODY-SYS-029`; `StR-BODY-EXT-002` | `SCN-BODY-EXT-011..020` block; `SCN-BODY-INT-001..005` block; `SCN-BODY-SYS-003`, `-005`, `-029` | `SCN-BCM-LIGHT-004` | `UTP-BCM-LIGHT-005`, `HIL-BCM-LIGHT-004`, `VEH-BCM-LIGHT-001` |
| `REQ-BCM-LIGHT-008` | `REQ-BODY-EXT-014`; `REQ-BODY-EXT-021`; `REQ-BODY-SYS-028` | `SCN-BODY-EXT-011..020` block; `SCN-BODY-SYS-028` | `SCN-BCM-LIGHT-005` | `UTP-BCM-LIGHT-005`, `HIL-BCM-LIGHT-005` |
| `REQ-BCM-LIGHT-009` | `REQ-BODY-EXT-028`; `REQ-BODY-EXT-029`; `REQ-BODY-INT-010`; `REQ-BODY-SYS-014`; `REQ-BODY-SYS-015` | `SCN-BODY-EXT-011..020` block; `SCN-BODY-INT-001..005` block; `SCN-BODY-SYS-014`, `-015` | `SCN-BCM-LIGHT-005` | `ITP-BCM-LIGHT-001`, `SEC-BCM-LIGHT-001` |

### 3.2 SWC-BCM-DOOR

| SWC requirement | Body requirement | Body scenario | SWC scenario | Verification |
|---|---|---|---|---|
| `REQ-BCM-DOOR-001` | `REQ-BODY-DOOR-002`; `REQ-BODY-DOOR-010`; `REQ-BODY-SYS-017`; `REQ-BODY-SYS-019` | `SCN-BODY-DOOR-001..010` block; `SCN-BODY-SYS-017`, `SCN-BODY-SYS-019` | `SCN-BCM-DOOR-001`, `SCN-BCM-DOOR-004` | `UTP-BCM-DOOR-001`, `HIL-BCM-DOOR-001`, `SEC-BCM-DOOR-001` |
| `REQ-BCM-DOOR-002` | `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003` | `UTP-BCM-DOOR-002`, `HIL-BCM-DOOR-002`, `HIL-BCM-DOOR-003`, `VEH-BCM-DOOR-001` |
| `REQ-BCM-DOOR-003` | `REQ-BODY-DOOR-014` | `SCN-BODY-DOOR-022` | `SCN-BCM-DOOR-003` | `UTP-BCM-DOOR-002`, `HIL-BCM-DOOR-003`, `VEH-BCM-DOOR-001` |
| `REQ-BCM-DOOR-004` | `REQ-BODY-DOOR-002`; `REQ-BODY-SYS-017`; `REQ-BODY-SYS-019` | `SCN-BODY-DOOR-001..010` block; `SCN-BODY-SYS-017`, `SCN-BODY-SYS-019` | `SCN-BCM-DOOR-005` | `UTP-BCM-DOOR-003`, `HIL-BCM-DOOR-005`, `SEC-BCM-DOOR-001` |
| `REQ-BCM-DOOR-005` | `REQ-BODY-DOOR-001`; `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-027` | `SCN-BODY-DOOR-001..010` block; `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021`, `SCN-BODY-SYS-027` | `SCN-BCM-DOOR-006` | `UTP-BCM-DOOR-004`, `HIL-BCM-DOOR-006`, `ITP-BCM-DOOR-001` |
| `REQ-BCM-DOOR-006` | `REQ-BODY-DOOR-003`; `StR-BODY-DOOR-001` | `SCN-BODY-DOOR-001..010` block | `SCN-BCM-DOOR-007` | `UTP-BCM-DOOR-005`, `HIL-BCM-DOOR-007`, `VEH-BCM-DOOR-003` |
| `REQ-BCM-DOOR-007` | `REQ-BODY-DOOR-010`; `REQ-BODY-SYS-016`; `REQ-BODY-SYS-017` | `SCN-BODY-DOOR-001..010` block; `SCN-BODY-SYS-016`, `SCN-BODY-SYS-017` | `SCN-BCM-DOOR-004`, `SCN-BCM-DOOR-006` | `UTP-BCM-DOOR-006`, `HIL-BCM-DOOR-006`, `SEC-BCM-DOOR-001` |
| `REQ-BCM-DOOR-008` | `REQ-BODY-DOOR-007`; `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-028` | `SCN-BODY-DOOR-001..010` block; `SCN-BODY-SYS-020`, `SCN-BODY-SYS-028` | `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-007` | `UTP-BCM-DOOR-007`, `HIL-BCM-DOOR-007`, `VEH-BCM-DOOR-003` |
| `REQ-BCM-DOOR-009` | `REQ-BODY-DOOR-009`; `REQ-BODY-SYS-027`; `REQ-BODY-SYS-028` | `SCN-BODY-DOOR-001..010` block; `SCN-BODY-SYS-027`, `SCN-BODY-SYS-028` | `SCN-BCM-DOOR-006` | `UTP-BCM-DOOR-008`, `HIL-BCM-DOOR-006`, `VEH-BCM-DOOR-002` |

### 3.3 SWC-BCM-WIPER

| SWC requirement | Body requirement | Body scenario | SWC scenario | Verification |
|---|---|---|---|---|
| `REQ-BCM-WIPER-001` | `REQ-BODY-WIP-001` | `SCN-BODY-WIP-001` | `SCN-BCM-WIPER-001` | `UTP-BCM-WIPER-001`, `HIL-BCM-WIPER-001` |
| `REQ-BCM-WIPER-002` | `REQ-BODY-WIP-002` | `SCN-BODY-WIP-002` | `SCN-BCM-WIPER-002` | `UTP-BCM-WIPER-002`, `HIL-BCM-WIPER-002`, `BENCH-BCM-WIPER-001` |
| `REQ-BCM-WIPER-003` | `REQ-BODY-WIP-003` | `SCN-BODY-WIP-001`, `SCN-BODY-WIP-002`, `SCN-BODY-WIP-004` | `SCN-BCM-WIPER-001`, `SCN-BCM-WIPER-003` | `UTP-BCM-WIPER-003`, `BENCH-BCM-WIPER-001` |
| `REQ-BCM-WIPER-004` | `REQ-BODY-WIP-004` | `SCN-BODY-WIP-005` | `SCN-BCM-WIPER-004`, `SCN-BCM-WIPER-006` | `UTP-BCM-WIPER-004`, `HIL-BCM-WIPER-004`, `BENCH-BCM-WIPER-002` |
| `REQ-BCM-WIPER-005` | `REQ-BODY-WIP-005`; `REQ-BODY-SYS-027` | `SCN-BODY-WIP-004`, `SCN-BODY-SYS-027` | `SCN-BCM-WIPER-003`, `SCN-BCM-WIPER-006` | `UTP-BCM-WIPER-005`, `HIL-BCM-WIPER-003`, `VEH-BCM-WIPER-001` |
| `REQ-BCM-WIPER-006` | `REQ-BODY-WIP-006`; `REQ-BODY-SYS-020` | `SCN-BODY-WIP-003` | `SCN-BCM-WIPER-002`, `SCN-BCM-WIPER-006` | `UTP-BCM-WIPER-006`, `HIL-BCM-WIPER-002`, `ITP-BCM-WIPER-001` |
| `REQ-BCM-WIPER-007` | `REQ-BODY-WIP-007` | `SCN-BODY-WIP-005` | `SCN-BCM-WIPER-004` | `UTP-BCM-WIPER-004`, `HIL-BCM-WIPER-004` |
| `REQ-BCM-WIPER-008` | `REQ-BODY-WIP-008` | `SCN-BODY-WIP-004`, `SCN-BODY-WIP-005` | `SCN-BCM-WIPER-005` | `UTP-BCM-WIPER-007`, `HIL-BCM-WIPER-005`, `VEH-BCM-WIPER-001` |
| `REQ-BCM-WIPER-009` | `REQ-BODY-WIP-009` | `SCN-BODY-WIP-005` | `SCN-BCM-WIPER-004` | `UTP-BCM-WIPER-006`, `HIL-BCM-WIPER-004` |
| `REQ-BCM-WIPER-010` | `REQ-BODY-WIP-010`; `REQ-BODY-SYS-014`; `REQ-BODY-SYS-020` | `SCN-BODY-WIP-005`, `SCN-BODY-SYS-014` | `SCN-BCM-WIPER-005`, `SCN-BCM-WIPER-006` | `ITP-BCM-WIPER-001`, `SEC-BCM-WIPER-001` |

### 3.4 SWC-BCM-PWR

| SWC requirement | Body requirement | Body scenario | SWC scenario | Verification |
|---|---|---|---|---|
| `REQ-BCM-PWR-001` | `REQ-BODY-SYS-001` | `SCN-BODY-SYS-001` | `SCN-BCM-PWR-001` | `UTP-BCM-PWR-001`, `HIL-BCM-PWR-001` |
| `REQ-BCM-PWR-002` | `REQ-BODY-SYS-002` | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005` | `SCN-BCM-PWR-002` | `UTP-BCM-PWR-002`, `HIL-BCM-PWR-002`, `BENCH-BCM-PWR-001` |
| `REQ-BCM-PWR-003` | `REQ-BODY-SYS-003` | `SCN-BODY-SYS-003` | `SCN-BCM-PWR-003` | `UTP-BCM-PWR-003`, `HIL-BCM-PWR-003`, `VEH-BCM-PWR-001` |
| `REQ-BCM-PWR-004` | `REQ-BODY-SYS-004` | `SCN-BODY-SYS-004` | `SCN-BCM-PWR-003`, `SCN-BCM-PWR-005` | `UTP-BCM-PWR-003`, `HIL-BCM-PWR-005` |
| `REQ-BCM-PWR-005` | `REQ-BODY-SYS-005` | `SCN-BODY-SYS-005` | `SCN-BCM-PWR-002` | `UTP-BCM-PWR-002`, `BENCH-BCM-PWR-001`, `VEH-BCM-PWR-001` |
| `REQ-BCM-PWR-006` | `REQ-BODY-SYS-006`; `REQ-BODY-SYS-007` | `SCN-BODY-SYS-006`, `SCN-BODY-SYS-007` | `SCN-BCM-PWR-004` | `UTP-BCM-PWR-004`, `HIL-BCM-PWR-004` |
| `REQ-BCM-PWR-007` | `REQ-BODY-SYS-008` | `SCN-BODY-SYS-008` | `SCN-BCM-PWR-004` | `UTP-BCM-PWR-005`, `HIL-BCM-PWR-004` |
| `REQ-BCM-PWR-008` | `REQ-BODY-SYS-022`; `REQ-BODY-SYS-023` | `SCN-BODY-SYS-022`, `SCN-BODY-SYS-023` | `SCN-BCM-PWR-002`, `SCN-BCM-PWR-005` | `UTP-BCM-PWR-006`, `HIL-BCM-PWR-005` |
| `REQ-BCM-PWR-009` | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-029` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-029` | `SCN-BCM-PWR-006` | `UTP-BCM-PWR-007`, `ITP-BCM-PWR-002`, `SEC-BCM-PWR-001` |
| `REQ-BCM-PWR-010` | `REQ-BODY-SYS-007`; `REQ-BODY-SYS-027` | `SCN-BODY-SYS-007`, `SCN-BODY-SYS-027` | `SCN-BCM-PWR-004`, `SCN-BCM-PWR-006` | `UTP-BCM-PWR-008`, `HIL-BCM-PWR-004`, `HIL-BCM-PWR-006` |

### 3.5 SWC-BCM-DIAG

| SWC requirement | Body requirement | Body scenario | SWC scenario | Verification |
|---|---|---|---|---|
| `REQ-BCM-DIAG-001` | `REQ-BODY-SYS-012` | `SCN-BODY-SYS-012` | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-003` | `UTP-BCM-DIAG-001`, `ITP-BCM-DIAG-001`, `HIL-BCM-DIAG-001` |
| `REQ-BCM-DIAG-002` | `REQ-BODY-SYS-013` | `SCN-BODY-SYS-013` | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-002` | `UTP-BCM-DIAG-002`, `HIL-BCM-DIAG-002`, `ITP-BCM-DIAG-002` |
| `REQ-BCM-DIAG-003` | `REQ-BODY-SYS-015` | `SCN-BODY-SYS-015` | `SCN-BCM-DIAG-003`, `SCN-BCM-DIAG-005`, `SCN-BCM-DIAG-006` | `UTP-BCM-DIAG-003`, `HIL-BCM-DIAG-004` |
| `REQ-BCM-DIAG-004` | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-018` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-018` | `SCN-BCM-DIAG-002`, `SCN-BCM-DIAG-003` | `UTP-BCM-DIAG-004`, `SEC-BCM-DIAG-001`, `HIL-BCM-DIAG-003` |
| `REQ-BCM-DIAG-005` | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-027` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-027` | `SCN-BCM-DIAG-003` | `UTP-BCM-DIAG-005`, `HIL-BCM-DIAG-003`, `SEC-BCM-DIAG-001` |
| `REQ-BCM-DIAG-006` | `REQ-BODY-SYS-030` | `SCN-BODY-SYS-030` | `SCN-BCM-DIAG-004` | `UTP-BCM-DIAG-006`, `HIL-BCM-DIAG-007` |
| `REQ-BCM-DIAG-007` | `REQ-BODY-SYS-013`; `REQ-BODY-SYS-020`; `REQ-BODY-SYS-021`; `REQ-BODY-SYS-022` | `SCN-BODY-SYS-013`, `SCN-BODY-SYS-020`, `SCN-BODY-SYS-021`, `SCN-BODY-SYS-022` | `SCN-BCM-DIAG-001`, `SCN-BCM-DIAG-006` | `UTP-BCM-DIAG-007`, `HIL-BCM-DIAG-006` |
| `REQ-BCM-DIAG-008` | `REQ-BODY-SYS-015`; `REQ-BODY-SYS-023` | `SCN-BODY-SYS-015`, `SCN-BODY-SYS-023` | `SCN-BCM-DIAG-005` | `UTP-BCM-DIAG-008`, `HIL-BCM-DIAG-005`, `VEH-BCM-DIAG-001` |
| `REQ-BCM-DIAG-009` | `REQ-BODY-SYS-014`; `REQ-BODY-SYS-029` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-029` | `SCN-BCM-DIAG-002` | `UTP-BCM-DIAG-008`, `HIL-BCM-DIAG-002` |

## 4. Scenario Trace

| SWC scenario | Title | Requirement(s) | Body scenario(s) | Primary test |
|---|---|---|---|---|
| `SCN-BCM-LIGHT-001` | Automatic low-beam activation and hysteresis | `REQ-BCM-LIGHT-001`, `-002`, `-003` | `SCN-BODY-EXT-012`, `SCN-BODY-SYS-001` | `HIL-BCM-LIGHT-001` |
| `SCN-BCM-LIGHT-002` | Light sensor invalid value or LIN timeout | `REQ-BCM-LIGHT-001`, `-004` | `SCN-BODY-EXT-012` (fault injection/recovery) | `HIL-BCM-LIGHT-002` |
| `SCN-BCM-LIGHT-003` | Turn indicator lamp failure during hazard warning | `REQ-BCM-LIGHT-005`, `-006` | `SCN-BODY-SYS-028`, `SCN-BODY-SYS-027` | `HIL-BCM-LIGHT-003` |
| `SCN-BCM-LIGHT-004` | Sleep/wake with welcome lighting and LIN driver no-response | `REQ-BCM-LIGHT-006`, `-007` | `SCN-BODY-SYS-003`, `SCN-BODY-SYS-005`, `SCN-BODY-SYS-020` | `HIL-BCM-LIGHT-004` |
| `SCN-BCM-LIGHT-005` | Secured lamp test routine and fog lamp interlock | `REQ-BCM-LIGHT-008`, `-009` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-015`, `SCN-BODY-SYS-029` | `HIL-BCM-LIGHT-005` |
| `SCN-BCM-DOOR-001` | Remote keyless lock and unlock | `REQ-BCM-DOOR-001`, `-005` | `SCN-BODY-SYS-017`, `SCN-BODY-SYS-019` | `HIL-BCM-DOOR-001` |
| `SCN-BCM-DOOR-002` | Walk-away locking, normal flow | `REQ-BCM-DOOR-002`, `-005` | `SCN-BODY-DOOR-021` | `HIL-BCM-DOOR-002` |
| `SCN-BCM-DOOR-003` | Walk-away canceled: key fob in cabin or door ajar | `REQ-BCM-DOOR-002`, `-003`, `-008` | `SCN-BODY-DOOR-022` | `HIL-BCM-DOOR-003` |
| `SCN-BCM-DOOR-004` | Replay or invalid RKE command rejected | `REQ-BCM-DOOR-001`, `-007` | `SCN-BODY-SYS-017`, `SCN-BODY-SYS-018` | `SEC-BCM-DOOR-001` |
| `SCN-BCM-DOOR-005` | Keyless permissive unlock and start with key-zone loss | `REQ-BCM-DOOR-004` | `SCN-BODY-SYS-017`, `SCN-BODY-SYS-019` | `HIL-BCM-DOOR-005` |
| `SCN-BCM-DOOR-006` | Door module feedback timeout, E2E failure and crash unlock | `REQ-BCM-DOOR-005`, `-008`, `-009` | `SCN-BODY-SYS-020`, `-021`, `-022`, `-027` | `HIL-BCM-DOOR-006` |
| `SCN-BCM-DOOR-007` | Sleep/wake with door ajar, alarm trigger and child lock | `REQ-BCM-DOOR-006`, `-007`, `-008` | `SCN-BODY-SYS-003`, `SCN-BODY-SYS-005`, `SCN-BODY-SYS-028`, `SCN-BODY-SYS-029` | `HIL-BCM-DOOR-007` |
| `SCN-BCM-WIPER-001` | Manual wiping, park and sleep/wake | `REQ-BCM-WIPER-001`, `-003` | `SCN-BODY-WIP-001` | `HIL-BCM-WIPER-001` |
| `SCN-BCM-WIPER-002` | Rain-sensor auto wiping and LIN timeout fallback | `REQ-BCM-WIPER-002`, `-006` | `SCN-BODY-WIP-002`, `SCN-BODY-WIP-003` | `HIL-BCM-WIPER-002` |
| `SCN-BCM-WIPER-003` | Snow-block stall protection and safe state | `REQ-BCM-WIPER-005`, `-010` (fault branch), `-003` | `SCN-BODY-WIP-004` | `HIL-BCM-WIPER-003` |
| `SCN-BCM-WIPER-004` | Washer cycle with low fluid and headlamp washer | `REQ-BCM-WIPER-004`, `-007`, `-009` | `SCN-BODY-WIP-005` | `HIL-BCM-WIPER-004` |
| `SCN-BCM-WIPER-005` | Secured diagnostic wiper routine and service position | `REQ-BCM-WIPER-008`, `-010` | `SCN-BODY-WIP-004`, `SCN-BODY-WIP-005` | `HIL-BCM-WIPER-005` |
| `SCN-BCM-WIPER-006` | Low-voltage inhibit and pump overcurrent | `REQ-BCM-WIPER-004`, `-005`, `-006`, `-010` | `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008` | `HIL-BCM-WIPER-006` |
| `SCN-BCM-PWR-001` | Normal power mode progression | `REQ-BCM-PWR-001`, `-003` | `SCN-BODY-SYS-001` | `HIL-BCM-PWR-001` |
| `SCN-BCM-PWR-002` | Deterministic sleep entry and quiescent current | `REQ-BCM-PWR-002`, `-005`, `-008` | `SCN-BODY-SYS-002`, `SCN-BODY-SYS-005` | `HIL-BCM-PWR-002` |
| `SCN-BCM-PWR-003` | Wake from door handle or RKE with network restoration | `REQ-BCM-PWR-003`, `-004`, `-005` | `SCN-BODY-SYS-003`, `SCN-BODY-SYS-004` | `HIL-BCM-PWR-003` |
| `SCN-BCM-PWR-004` | Undervoltage, cold crank and load shedding | `REQ-BCM-PWR-006`, `-007`, `-010` | `SCN-BODY-SYS-007`, `SCN-BODY-SYS-008` | `HIL-BCM-PWR-004` |
| `SCN-BCM-PWR-005` | Partial networking, bus-off and coordinated sleep | `REQ-BCM-PWR-004`, `-008` | `SCN-BODY-SYS-004`, `SCN-BODY-SYS-022`, `SCN-BODY-SYS-023` | `HIL-BCM-PWR-005` |
| `SCN-BCM-PWR-006` | Transport mode via secured diagnostics and low-voltage inhibit | `REQ-BCM-PWR-009`, `-010` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-029` | `HIL-BCM-PWR-006` |
| `SCN-BCM-DIAG-001` | Read DTCs with snapshot after a lamp and sensor fault | `REQ-BCM-DIAG-001`, `-002`, `-007` | `SCN-BODY-SYS-012`, `SCN-BODY-SYS-013` | `HIL-BCM-DIAG-001` |
| `SCN-BCM-DIAG-002` | Clear DTCs, healing and coding write with checksum fallback | `REQ-BCM-DIAG-002`, `-004`, `-009` | `SCN-BODY-SYS-013`, `SCN-BODY-SYS-014`, `SCN-BODY-SYS-029` | `HIL-BCM-DIAG-002` |
| `SCN-BCM-DIAG-003` | Secured routine control and actuator override rejected or aborted | `REQ-BCM-DIAG-001`, `-004`, `-005` | `SCN-BODY-SYS-014`, `SCN-BODY-SYS-015`, `SCN-BODY-SYS-027` | `HIL-BCM-DIAG-003` |
| `SCN-BCM-DIAG-004` | Software update coordination, power loss and rollback | `REQ-BCM-DIAG-006` | `SCN-BODY-SYS-030` | `HIL-BCM-DIAG-007` |
| `SCN-BCM-DIAG-005` | Session timeout, keep-awake and return to sleep | `REQ-BCM-DIAG-003`, `-008` | `SCN-BODY-SYS-015`, `SCN-BODY-SYS-023` | `HIL-BCM-DIAG-005` |
| `SCN-BCM-DIAG-006` | UDS timing, response pending and bus-off DTC | `REQ-BCM-DIAG-003`, `-007` | `SCN-BODY-SYS-015`, `SCN-BODY-SYS-022` | `HIL-BCM-DIAG-006` |

## 5. Interface Trace

| Interface ID | SWC | Content | Related requirements | Related scenarios |
|---|---|---|---|---|
| `IF-BCM-LIGHT-001` | `SWC-BCM-LIGHT` | LIN exterior lamp requests to lighting driver | `REQ-BCM-LIGHT-001`, `-002`, `-003`, `-005`, `-006`, `-007`, `-008` | `SCN-BCM-LIGHT-001` to `-005` |
| `IF-BCM-LIGHT-002` | `SWC-BCM-LIGHT` | LIN lighting driver lamp status and failure feedback | `REQ-BCM-LIGHT-006` | `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-004` |
| `IF-BCM-LIGHT-003` | `SWC-BCM-LIGHT` | LIN rain/light sensor ambient light frame | `REQ-BCM-LIGHT-001`, `-002`, `-004` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002` |
| `IF-BCM-LIGHT-004` | `SWC-BCM-LIGHT` | CAN FD telltale and indicator request | `REQ-BCM-LIGHT-005`, `-006`, `-008` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-003` |
| `IF-BCM-LIGHT-005` | `SWC-BCM-LIGHT` | CAN FD interior lighting request | `REQ-BCM-LIGHT-007` | `SCN-BCM-LIGHT-004` |
| `IF-BCM-LIGHT-006` | `SWC-BCM-LIGHT` | Hardwired light/turn/fog/hazard switch inputs | `REQ-BCM-LIGHT-003`, `-005`, `-008` | `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-003`, `SCN-BCM-LIGHT-005` |
| `IF-BCM-LIGHT-007` | `SWC-BCM-LIGHT` | CAN FD vehicle speed input | `REQ-BCM-LIGHT-005` | `SCN-BCM-LIGHT-003` |
| `IF-BCM-DOOR-001` | `SWC-BCM-DOOR` | CAN FD lock/unlock/child-lock commands to door modules | `REQ-BCM-DOOR-002`, `-005`, `-006`, `-009` | `SCN-BCM-DOOR-001`, `-002`, `-006`, `-007` |
| `IF-BCM-DOOR-002` | `SWC-BCM-DOOR` | CAN FD door status (ajar, latch, lock, child lock) | `REQ-BCM-DOOR-005`, `-008` | `SCN-BCM-DOOR-001`, `SCN-BCM-DOOR-006` |
| `IF-BCM-DOOR-003` | `SWC-BCM-DOOR` | LIN/CAN RKE commands from RF receiver | `REQ-BCM-DOOR-001` | `SCN-BCM-DOOR-001`, `SCN-BCM-DOOR-004` |
| `IF-BCM-DOOR-004` | `SWC-BCM-DOOR` | CAN FD key zone/presence frame | `REQ-BCM-DOOR-002`, `-003`, `-004` | `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-005` |
| `IF-BCM-DOOR-005` | `SWC-BCM-DOOR` | CAN FD door ajar/lock/alarm status to cockpit and gateway | `REQ-BCM-DOOR-006`, `-007`, `-008` | `SCN-BCM-DOOR-007` |
| `IF-BCM-DOOR-006` | `SWC-BCM-DOOR` | CAN FD permissive unlock/start authorization to VCU | `REQ-BCM-DOOR-004` | `SCN-BCM-DOOR-005` |
| `IF-BCM-DOOR-007` | `SWC-BCM-DOOR` | Hardwired lock/child-lock/handle wake and hood/boot ajar inputs | `REQ-BCM-DOOR-006`, `-008` | `SCN-BCM-DOOR-003`, `SCN-BCM-DOOR-007` |
| `IF-BCM-WIPER-001` | `SWC-BCM-WIPER` | LIN wiper command to wiper motor control ECU | `REQ-BCM-WIPER-001` to `-005`, `-008`, `-010` | `SCN-BCM-WIPER-001` to `-005` |
| `IF-BCM-WIPER-002` | `SWC-BCM-WIPER` | LIN wiper feedback (current, Hall, park) | `REQ-BCM-WIPER-003`, `-005`, `-010` | `SCN-BCM-WIPER-001`, `-003`, `-006` |
| `IF-BCM-WIPER-003` | `SWC-BCM-WIPER` | LIN rain sensor frame | `REQ-BCM-WIPER-002`, `-006` | `SCN-BCM-WIPER-002`, `-006` |
| `IF-BCM-WIPER-004` | `SWC-BCM-WIPER` | CAN FD vehicle speed | `REQ-BCM-WIPER-002` | `SCN-BCM-WIPER-002` |
| `IF-BCM-WIPER-005` | `SWC-BCM-WIPER` | Hardwired wiper stalk and washer switch inputs | `REQ-BCM-WIPER-001`, `-004`, `-008` | `SCN-BCM-WIPER-001`, `-004`, `-005` |
| `IF-BCM-WIPER-006` | `SWC-BCM-WIPER` | Hardwired washer pump outputs and level switch | `REQ-BCM-WIPER-004`, `-007`, `-009` | `SCN-BCM-WIPER-004`, `-006` |
| `IF-BCM-WIPER-007` | `SWC-BCM-WIPER` | CAN FD low washer fluid warning | `REQ-BCM-WIPER-009` | `SCN-BCM-WIPER-004` |
| `IF-BCM-PWR-001` | `SWC-BCM-PWR` | CAN FD body power mode distribution | `REQ-BCM-PWR-001`, `-009` | `SCN-BCM-PWR-001`, `-006` |
| `IF-BCM-PWR-002` | `SWC-BCM-PWR` | CAN FD vehicle power mode request from VCU | `REQ-BCM-PWR-001`, `-003` | `SCN-BCM-PWR-001`, `-003` |
| `IF-BCM-PWR-003` | `SWC-BCM-PWR` | Hardwired ignition and SBC wake inputs | `REQ-BCM-PWR-003`, `-004` | `SCN-BCM-PWR-003`, `-005` |
| `IF-BCM-PWR-004` | `SWC-BCM-PWR` | CAN NM network management PDUs | `REQ-BCM-PWR-002`, `-008` | `SCN-BCM-PWR-002`, `-005` |
| `IF-BCM-PWR-005` | `SWC-BCM-PWR` | LIN master sleep/wake commands | `REQ-BCM-PWR-002`, `-003`, `-004` | `SCN-BCM-PWR-002`, `-003` |
| `IF-BCM-PWR-006` | `SWC-BCM-PWR` | KL30 voltage sense and board temperature | `REQ-BCM-PWR-006`, `-007`, `-010` | `SCN-BCM-PWR-004` |
| `IF-BCM-DIAG-001` | `SWC-BCM-DIAG` | UDS request/response over CAN FD (ISO-TP) | `REQ-BCM-DIAG-001`, `-003` | `SCN-BCM-DIAG-001`, `-003`, `-005`, `-006` |
| `IF-BCM-DIAG-002` | `SWC-BCM-DIAG` | DEM event and DTC interface | `REQ-BCM-DIAG-002`, `-007` | `SCN-BCM-DIAG-001`, `-002` |
| `IF-BCM-DIAG-003` | `SWC-BCM-DIAG` | DCM routine/IO control ports to application SWCs | `REQ-BCM-DIAG-005` | `SCN-BCM-DIAG-003` |
| `IF-BCM-DIAG-004` | `SWC-BCM-DIAG` | UDSonLIN diagnostic forwarding to LIN slaves | `REQ-BCM-DIAG-001`, `-005` | `SCN-BCM-DIAG-003` |
| `IF-BCM-DIAG-005` | `SWC-BCM-DIAG` | Software update coordination with zone controller/UCM | `REQ-BCM-DIAG-006` | `SCN-BCM-DIAG-004` |
| `IF-BCM-DIAG-006` | `SWC-BCM-DIAG` | Diagnostic keep-awake request to `SWC-BCM-PWR` | `REQ-BCM-DIAG-008` | `SCN-BCM-DIAG-005` |

## 6. Feature Spec Alignment

| Feature spec (published) | Related BCM requirements | Related SWC / interface IDs | Notes |
|---|---|---|---|
| [`specs/001-walk-away-locking/`](../../specs/001-walk-away-locking/spec.md) (spec, plan, tasks and V-Model artifacts) | `REQ-BODY-DOOR-014` -> `REQ-BCM-DOOR-002`, `-003`, `-005` | `SWC-BCM-DOOR`, `SCN-BCM-DOOR-002`, `SCN-BCM-DOOR-003`, `IF-BCM-DOOR-001`, `-002`, `-004` | The feature spec's `REQ-*`/`SYS-*`/`ARCH-*`/`MOD-*` IDs are V-Model layer IDs and are independent of the handbook `REQ-BCM-*` IDs; this page provides the ECU/SWC allocation cross-reference |
| [`specs/002-auto-light-control/`](../../specs/002-auto-light-control/spec.md) (spec, plan, tasks and V-Model artifacts) | `REQ-BODY-EXT-011` -> `REQ-BCM-LIGHT-001`, `-002`, `-004` | `SWC-BCM-LIGHT`, `SCN-BCM-LIGHT-001`, `SCN-BCM-LIGHT-002`, `IF-BCM-LIGHT-001`, `-003` | Same note on V-Model layer IDs; the link points to the published V-Model requirements file |
| [`specs/003-anti-pinch-window/`](../../specs/003-anti-pinch-window/spec.md) (spec, plan, tasks and V-Model artifacts) | No direct BCM requirement; BCM sends lock/child-lock and power-mode signals only | `SWC-BCM-DOOR` (`IF-BCM-DOOR-001`, `IF-BCM-DOOR-007`), `SWC-BCM-PWR` (`IF-BCM-PWR-001`) | Window anti-pinch is allocated to `ECU-BODY-DDM` / `SWC-DDM-WIN`; listed here to show the boundary |

## 7. Coverage Summary and Gap Analysis

### 7.1 Coverage summary

| SWC | Requirements | Scenarios | Use cases | Interfaces | Body requirements explicitly mapped |
|---|---|---|---|---|---|
| `SWC-BCM-LIGHT` | 9 (`REQ-BCM-LIGHT-001` to `-009`) | 5 | 5 | 7 | `REQ-BODY-EXT-011`, `-012`, `-014`, `-016`, `-017`, `-021` to `-025`, `-027`, `-028`, `-030`; `REQ-BODY-INT-001`, `-007`, `-010`; `SCN-BODY-EXT-012`; `REQ-BODY-SYS-001`, `-014`, `-015`, `-020`, `-021`, `-027`, `-028`, `-029` |
| `SWC-BCM-DOOR` | 9 (`REQ-BCM-DOOR-001` to `-009`) | 7 | 6 | 7 | `REQ-BODY-DOOR-001`, `-002`, `-003`, `-007`, `-009`, `-010`, `-014`; `SCN-BODY-DOOR-021/022`; `REQ-BODY-SYS-016`, `-017`, `-019`, `-020`, `-021`, `-027`, `-028`, `-029` |
| `SWC-BCM-WIPER` | 10 (`REQ-BCM-WIPER-001` to `-010`) | 6 | 5 | 7 | `REQ-BODY-WIP-001` to `-010`; `SCN-BODY-WIP-001` to `-005`; `REQ-BODY-SYS-007`, `-008`, `-014`, `-020`, `-027` |
| `SWC-BCM-PWR` | 10 (`REQ-BCM-PWR-001` to `-010`) | 6 | 6 | 6 | `REQ-BODY-SYS-001` to `-008`, `-014`, `-022`, `-023`, `-027`, `-029` |
| `SWC-BCM-DIAG` | 9 (`REQ-BCM-DIAG-001` to `-009`) | 6 | 6 | 6 | `REQ-BODY-SYS-012` to `-015`, `-018`, `-020` to `-023`, `-027`, `-029`, `-030` |
| **Total BCM** | **47** | **30** | **28** | **33** | |

### 7.2 Coverage rules and known gaps

| Check | Status | Detail / follow-up |
|---|---|---|
| Every BCM requirement traces to at least one body requirement or explicit stakeholder need | Pass | `REQ-BCM-LIGHT-007` (welcome/goodbye and interior lighting) maps to `REQ-BODY-EXT-024`, `REQ-BODY-EXT-025` and `REQ-BODY-INT-001`; `StR-BODY-EXT-002` is cited as supporting rationale |
| Every BCM requirement has at least one SWC scenario | Pass | All 47 requirements appear in sections 3 and 4 tables |
| Every body example (`REQ-BODY-DOOR-014`, `REQ-BODY-EXT-011`, `SCN-BODY-EXT-012`) traces to a BCM SWC requirement and scenario | Pass | `REQ-BCM-DOOR-002/003/005`; `REQ-BCM-LIGHT-001/002/004`; see sections 3.1 and 3.2 |
| Every body `REQ-BODY-WIP-001..010` and `SCN-BODY-WIP-001..005` covered | Pass | 1:1 mapping to `REQ-BCM-WIPER-001..010`; scenarios covered in section 4 |
| Every body `REQ-BODY-SYS-001..030` allocated or marked cross-cutting | Partial | `-009`, `-010`, `-011`, `-016` (process), `-024`, `-025`, `-026` (architecture/HARA/process) are covered at ECU/architecture level rather than one-to-one SWC requirements; `-012` to `-015`, `-020` to `-023`, `-027` to `-030` are allocated to SWC requirements as listed above |
| Body function requirements owned by other pages | Partial | Lighting (`REQ-BODY-EXT-011..030`, `REQ-BODY-INT-001..010`) and door-control (`REQ-BODY-DOOR-001..010`) IDs are cited individually from the published exterior-lighting, interior-lighting and door-control pages. The access-and-security page (`REQ-BODY-DOOR-011..030`, `REQ-BODY-ACC-001..010`) is now published at [access-and-security.md](../../book/02-domains/body/03-functions/access-and-security.md); alarm/keyless rows still cite `REQ-BODY-DOOR-002`, `-010` and block ranges and should be refined to exact IDs in a follow-up review. Window/mirror/seat/climate requirements are allocated to other ECUs, not to BCM SWCs |
| Hardware safety requirements (watchdog, lockstep, MPU partitioning, FFI evidence) | Planned | Owned by `architecture.md` and the safety case; no separate `REQ-BCM-*` hardware requirements are defined in this handbook layer |
| ASIL confirmation | Open | Illustrative ASIL A/B tags on lighting, door and wiper requirements must be confirmed by the body HARA (`REQ-BODY-SYS-024`); no requirement above ASIL B is assumed for BCM SWCs |
| Formal V-Model pairing (ATP/STP/ITP/UTP with SCN pairing rules) | Outside handbook layer | The `UTP-*`/`ITP-*`/`HIL-*` IDs here are handbook planning IDs. Formal validators apply to `specs/NNN-feature/v-model/` and were not run for this BCM trace page |

## 8. Verification Map

| Test group | IDs | Level | What it proves |
|---|---|---|---|
| Lighting unit/integration | `UTP-BCM-LIGHT-001` to `-006`, `ITP-BCM-LIGHT-001` | Unit, SIL/RTE | Thresholds, hysteresis, state transitions, flash rate, LIN frame mapping, routine gating |
| Lighting HIL and vehicle | `HIL-BCM-LIGHT-001` to `-005`, `BENCH-BCM-LIGHT-001`, `VEH-BCM-LIGHT-001`, `SEC-BCM-LIGHT-001` | HIL, bench, vehicle, security | Automatic light timing, sensor faults, lamp open load, telltales, welcome/goodbye, secured routines |
| Door unit/integration | `UTP-BCM-DOOR-001` to `-008`, `ITP-BCM-DOOR-001` to `-002` | Unit, SIL/RTE | Locking state machine, walk-away timer, anti-lock-in, replay rejection, child lock, alarm |
| Door HIL, vehicle, security | `HIL-BCM-DOOR-001` to `-007`, `VEH-BCM-DOOR-001` to `-003`, `SEC-BCM-DOOR-001` | HIL, vehicle, security | RKE/keyless, walk-away normal/boundary, door timeouts, crash unlock, alarm, key-fob localization |
| Wiper unit/integration | `UTP-BCM-WIPER-001` to `-007`, `ITP-BCM-WIPER-001` | Unit, SIL/RTE | Mode state machine, dwell computation, stall detection, pump timers, fluid debounce, service sequence |
| Wiper HIL/bench/vehicle | `HIL-BCM-WIPER-001` to `-006`, `BENCH-BCM-WIPER-001` to `-002`, `VEH-BCM-WIPER-001`, `SEC-BCM-WIPER-001` | HIL, bench, vehicle, security | Auto wiping, RLS timeout, stall, wash-wipe, service position, low voltage, secured routines |
| Power unit/integration | `UTP-BCM-PWR-001` to `-008`, `ITP-BCM-PWR-001` to `-002` | Unit, SIL/RTE | Power state machine, debounce timers, load shed, crank timer, transport mode, NM handshake |
| Power HIL/bench/vehicle | `HIL-BCM-PWR-001` to `-006`, `BENCH-BCM-PWR-001` to `-002`, `VEH-BCM-PWR-001`, `SEC-BCM-PWR-001` | HIL, bench power, vehicle, security | Mode progression, deterministic sleep, wake latency, quiescent current, cold crank, partial networking, transport mode |
| Diag unit/integration | `UTP-BCM-DIAG-001` to `-008`, `ITP-BCM-DIAG-001` to `-002` | Unit, SIL/RTE | Service dispatch, NRCs, preconditions, routine timeout, coding checksum, keep-awake, update state machine |
| Diag HIL/vehicle/security/update | `HIL-BCM-DIAG-001` to `-007`, `SEC-BCM-DIAG-001`, `VEH-BCM-DIAG-001` | HIL, security, vehicle, update | UDS conformance and timing, DTC lifecycle, secure access, session keep-awake, OTA rollback |

## 9. References

- Spec Kit + V-Model playbook (`../../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only) (ID rules, requirement and scenario formats, traceability expectations).
- [Body requirements catalogue](../../book/02-domains/body/04-requirements/requirements-catalogue.md), [body traceability](../../book/02-domains/body/04-requirements/traceability.md), [central traceability matrix](../../book/04-requirements/traceability-matrix.md).
- [BCM README](README.md), [BCM architecture](architecture.md), [BCM working concept](working-concept.md).
- SWC pages: [SWC-BCM-LIGHT](swcs/SWC-BCM-LIGHT.md), [SWC-BCM-DOOR](swcs/SWC-BCM-DOOR.md), [SWC-BCM-WIPER](swcs/SWC-BCM-WIPER.md), [SWC-BCM-PWR](swcs/SWC-BCM-PWR.md), [SWC-BCM-DIAG](swcs/SWC-BCM-DIAG.md).
- Feature specs: [specs/001-walk-away-locking](../../specs/001-walk-away-locking/spec.md), [specs/002-auto-light-control requirements](../../specs/002-auto-light-control/v-model/requirements.md), [specs/003-anti-pinch-window requirements](../../specs/003-anti-pinch-window/v-model/requirements.md).
