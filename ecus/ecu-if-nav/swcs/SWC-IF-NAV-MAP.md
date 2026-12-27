# SWC-IF-NAV-MAP

**Parent ECU:** `ECU-IF-NAV`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-nav.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-nav.md).

### 5.1 `SWC-IF-NAV-MAP` — Map Tile, Integrity and Staleness Manager

**Block architecture (Diagram D1).** Traces `REQ-IF-NAV-S01`, `REQ-IF-NAV-V01`, `REQ-IF-NAV-V03`. The tile store is read-only at runtime; updates stage into an inactive A/B bank and are activated only after hash verification and UCM authenticity check [R3]. `R_StalenessAge` compares the signed compile date of each regional tile set with the gPTP-synchronised vehicle clock and publishes `map_age_days` plus an `is_stale` flag.

```mermaid
flowchart LR
  BANK["Dual-bank signed NDS tile store"] --> TV["R_TileVerify CRC and hash check"]
  UCM["ECU-SY-UCM staged map bundle"] --> TV
  CLK["gPTP synchronised vehicle clock"] --> SA["R_StalenessAge signed compile date"]
  TV --> SA
  SA --> PF["R_PoiFilter charging POI attributes"]
  SA --> ROUTE["SWC-IF-NAV-ROUTE stale flag"]
  SA --> DEM["ECU-SY-DEM B1342 snapshot"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-NAV-04`, `REQ-IF-NAV-S01`. Map compilation latency of three to six months [R17] makes staleness a normal operating condition rather than an exceptional fault; the conservative branch is therefore mandatory.

```mermaid
flowchart TD
  EV["Tile access or map bundle event"] --> CRC{"Tile CRC and signature valid"}
  CRC -- "No" --> HOLD["R_TileVerify inhibit tile bank and latch B1342"]
  CRC -- "Yes" --> AGE{"map_age_days above 180 assumption"}
  AGE -- "Yes" --> STALE["Set is_stale and publish verify-signage mode"]
  AGE -- "No" --> OK["Publish tiles with confidence metadata"]
  HOLD --> FB["Fail-safe route pause and HMI warning request"]
  STALE --> FB
  FB --> DEM["Store gPTP snapshot and notify ADAS map consumer"]
  OK --> ROUTE["Route planner active"]
```

**Sequence diagram (Diagram D3).** Stale-map detection and ADAS map-consumer inhibition (traces `REQ-IF-NAV-S01`, `REQ-IF-NAV-D01`).

```mermaid
sequenceDiagram
  participant UCM as "ECU-SY-UCM"
  participant MAP as "SWC-IF-NAV-MAP"
  participant ROUTE as "SWC-IF-NAV-ROUTE"
  participant ICU as "ECU-IF-ICU"
  participant ADAS as "HPC-ADAS map consumer"
  participant DEM as "ECU-SY-DEM"
  UCM->>MAP: Activate signed tile bundle with compile date
  MAP->>MAP: R_TileVerify CRC and hash check
  MAP->>MAP: R_StalenessAge compares gPTP clock to compile date
  MAP-->>ROUTE: is_stale true and map_age_days 240 illustrative
  ROUTE->>ICU: Request verify-signage degradation banner
  ROUTE->>ADAS: Inhibit ADAS map-confidence flag
  MAP->>DEM: Latch B1342 with map_age_days snapshot
  Note over MAP,ADAS: "Outdated map data is treated as incorrect data and not used for safety functions"
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_TileBank` | In | Signed NDS tile bundle and compile date | Blob + date | Event | Hash + UCM signature |
| `CH_VehClock` | In | gPTP synchronised time | IEEE 1588 timestamp | 1 s *(illustrative)* | Time-sync supervision |
| `CH_MapMeta` | Out | `map_version`, `map_age_days`, `is_stale` | String, days, bool | 100 ms | CRC + monotonic counter |
| `CH_PoiList` | Out | ISO 15118 compatible charging POIs | Struct array | Event | MACsec + allowlist |
| `CH_MapFault` | Out | `tile_integrity_fault` to `ROUTE` and `DEM` | Enum | Event | Internal ASIL-B(B) containment |

**Scheduling and calibration.** 100 ms cyclic *(illustrative)*, ≤ 4 ms WCET *(illustrative)*; hash verification runs on update only outside drive-active state *(assumption)*. Calibration: staleness limit 180 days *(assumption; OEM/NCAP quarterly update target for ISA map use is a separate published benchmark [R17])*, tile CRC-32 plus SHA-256 manifest *(assumption)*, A/B bank switch only in `PARK` *(assumption)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Stale map database | `map_age_days` above limit | "Verify signage" mode; inhibit ADAS map use | `B1342`, `U2101` | `0x22` map-version DID; `0x19` snapshot |
| Tile CRC or signature failure | `R_TileVerify` | Roll back to verified bank; pause route guidance | `B1342`, `U3000` | `0x31` map-integrity routine; `0x29` auth first |
| Corrupted POI / charging metadata | Schema and range check | Drop POI list; keep base route | `B2573` | `0x22` DID `F195`; security event log |
