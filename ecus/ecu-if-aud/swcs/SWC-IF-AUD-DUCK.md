# SWC-IF-AUD-DUCK

**Parent ECU:** `ECU-IF-AUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

### 5.2 `SWC-IF-AUD-DUCK` — Focus Arbitration and Protected Chime Injection

**Block architecture (Diagram D4).** Traces `REQ-IF-AUD-F02`, `REQ-IF-AUD-S01`, `REQ-IF-AUD-P02`. `R_FocusArb` assigns strict priority: safety chime > eCall/status audio > voice prompt > navigation prompt > media [R7]. `R_DuckEnv` applies a bounded attenuation ramp so that a media transient cannot mask a warning; on `chime_req` E2E timeout the protected gate emits a defined fail-safe chime cadence *(assumption)*.

```mermaid
flowchart LR
  CHIME["ECU-IF-IC and ECU-IF-HUD chime_req"] --> EE["E2E CRC counter deadline check"]
  MIX["SWC-IF-AUD-MIX PCM"] --> FA["R_FocusArb priority table"]
  EE --> FA
  FA --> EN["R_DuckEnv bounded attack release ramp"]
  EN --> INJ["R_ChimeInject protected gate"]
  INJ --> A2B["SWC-IF-AUD-A2BTX"]
  FA --> DIAG["SWC-IF-AUD-DIAG"]
```

**Decision flowchart with fail-safe branch (Diagram D5).** Traces `UC-IF-AUD-02`, `REQ-IF-AUD-S01`, ISO 15005 [R7].

```mermaid
flowchart TD
  REQ["Priority event or E2E timeout"] --> CHK{"Safety chime E2E valid"}
  CHK -- "No timeout" --> FS["Fail-safe chime cadence and latch B2573"]
  CHK -- "Yes" --> PRIO{"Safety chime active"}
  PRIO -- "Yes" --> DUCK["Ramp media down within 10 ms illustrative"]
  PRIO -- "No" --> VOICE{"Voice or navigation prompt active"}
  VOICE -- "Yes" --> DUCK2["Duck media to prompt headroom"]
  VOICE -- "No" --> REST["Restore media gain after debounce"]
  DUCK --> INJ["Inject priority chime on protected gate"]
  FS --> INJ
  DUCK2 --> INJ
  INJ --> A2B["A2B upstream frame emission"]
```

**Sequence diagram (Diagram D6).** Take-over chime pre-emption and E2E timeout fallback (traces `REQ-IF-AUD-P02`, `REQ-IF-AUD-S01`).

```mermaid
sequenceDiagram
  participant IC as "ECU-IF-IC safety island"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant MIX as "SWC-IF-AUD-MIX"
  participant A2B as "SWC-IF-AUD-A2BTX"
  participant AMP as "ECU-IF-AMP"
  participant DEM as "ECU-SY-DEM"
  IC->>DUCK: chime_req with CRC counter and deadline
  DUCK->>DUCK: E2E verify and ISO 15005 priority arbitration
  DUCK->>MIX: Duck media within 10 ms illustrative
  DUCK->>A2B: Inject priority chime within 10 ms illustrative
  A2B->>AMP: TDMA frame with 16-bit control CRC
  IC--xDUCK: E2E counter break on next chime_req
  DUCK->>A2B: Fail-safe chime cadence
  DUCK->>DEM: Latch B2573 with power_mode snapshot
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_ChimeReq` | In | `chime_req`, `chime_id`, `prio` | Enum + u8 | Event | CRC-8 / 4-bit counter / deadline *(illustrative)* |
| `CH_MixPcm` | In | 48 kHz zone PCM | PCM frame | 1 ms | Internal CRC |
| `CH_DuckCmd` | Out | Gain ramp target and hold time | dB, ms | Event | Dual-inverted gate |
| `CH_ChimePcm` | Out | Priority chime PCM to `A2BTX` | PCM frame | 1 ms | Protected channel + deadline |

**Scheduling and calibration.** 1 ms cyclic / event *(illustrative)*, ≤ 0.5 ms WCET *(illustrative)* on isolated DSP core. Calibration: duck attack < 10 ms *(illustrative)*, release debounce 300 ms *(assumption)*, fail-safe chime cadence and gain ceiling *(assumption)*, E2E timeout 50 ms *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| `chime_req` E2E loss | CRC/counter/deadline | Fail-safe chime cadence; mute media | `B2573`, `U0100` | `0x19` snapshot; `0x85` denied for chime faults |
| Focus starvation / token storm | `R_FocusArb` token-age monitor | Deny new tokens; hold safety chime priority | `U2101`, `U3000` | `0x22` DID `F195`; IdsM event |
| Ducking envelope violation | Output gain range monitor | Clamp gain and force media mute | `B1342` | `0x2E` parameter coding under `0x29` auth |
