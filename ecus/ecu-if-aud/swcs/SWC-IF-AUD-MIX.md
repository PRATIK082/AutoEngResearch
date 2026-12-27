# SWC-IF-AUD-MIX

**Parent ECU:** `ECU-IF-AUD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-if-aud.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-if-aud.md).

### 5.1 `SWC-IF-AUD-MIX` — Multi-Source PCM Mixer and Zone Router

**Block architecture (Diagram D1).** Traces `REQ-IF-AUD-F01`, `REQ-IF-AUD-F04`, `REQ-IF-AUD-P01`. Media sources (navigation prompts, voice assistant, Media sessions, ISO 15118 charging confirmation chimes [R17]) are decoded into a common 48 kHz PCM domain; `R_ZoneMix` applies per-zone gain before handing the stream to `SWC-IF-AUD-DUCK`. No media stream can bypass the ducking gate.

```mermaid
flowchart LR
  MED["Media sessions via ECU-IF-MFM"] --> DEC["R_SrcDecode to 48 kHz PCM"]
  NAV["Navigation prompt via ECU-IF-NAV"] --> DEC
  ISO["ISO 15118 status chime via HPC-CENTRAL"] --> DEC
  DEC --> ZM["R_ZoneMix front rear and cab"]
  ZM --> GS["R_GainStage with thermal limit"]
  GS --> DUCK["SWC-IF-AUD-DUCK"]
  GS --> DIAG["SWC-IF-AUD-DIAG B2573"]
```

**Decision flowchart with fail-safe branch (Diagram D2).** Traces `UC-IF-AUD-04`, `REQ-IF-AUD-F04`, ISO 15008 [R8].

```mermaid
flowchart TD
  SRC["Source stream request"] --> TOK{"audio_focus_token matches source"}
  TOK -- "No" --> MUTE["Fail-safe mute non-owner source"]
  TOK -- "Yes" --> RATE{"Sample rate convertible to 48 kHz"}
  RATE -- "No" --> DROP["Drop stream and latch B2573"]
  RATE -- "Yes" --> THERM{"Thermal or supply derate active"}
  THERM -- "Yes" --> DERATE["Reduce media gain and keep warning headroom"]
  THERM -- "No" --> MIX["Mix into zone buffer"]
  MUTE --> DUCK["Forward ducking gate"]
  DROP --> DUCK
  DERATE --> DUCK
  MIX --> DUCK
```

**Sequence diagram (Diagram D3).** Focus handover between voice prompt and media (traces `REQ-IF-AUD-F04`, `UC-IF-AUD-04`).

```mermaid
sequenceDiagram
  participant MFM as "ECU-IF-MFM"
  participant MIX as "SWC-IF-AUD-MIX"
  participant DUCK as "SWC-IF-AUD-DUCK"
  participant VISS as "SWC-IF-AUD-DIAG"
  participant ICU as "ECU-IF-ICU"
  MFM->>MIX: Grant audio_focus_token to voice assistant
  MIX->>MIX: R_SrcDecode and R_ZoneMix with media muted
  MIX->>DUCK: Forward voice PCM with focus claim
  DUCK->>VISS: Publish audio_focus_state via VSS VISS
  VISS->>ICU: authorised focus indication
  Note over MIX,ICU: "Visual indicator meets ISO 15008 legibility and glance budget"
  MFM->>MIX: Revoke token and restore media session
```

**Inputs / outputs.**

| Port | Direction | Signal / service | Unit / format | Cycle | E2E / protection |
|---|---|---|---|---|---|
| `CH_MediaSrc` | In | SOME/IP media stream and `media_session` | PCM / struct | Event | MACsec + allowlist |
| `CH_FocusTok` | In | `audio_focus_token` from `ECU-IF-MFM` | Enum + token | Event | Monotonic counter + auth |
| `CH_IsoChime` | In | Read-only ISO 15118-20 session-status chime trigger [R17] | Enum | Event | TLS 1.3 via `HPC-CENTRAL` |
| `CH_MixPcm` | Out | 48 kHz zone PCM to `DUCK` | PCM frame | 1 ms *(illustrative)* | Internal CRC + deadline |

**Scheduling and calibration.** 2 ms *(illustrative)* or 48 kHz frame driven, ≤ 1 ms WCET *(illustrative)*. Calibration: DSP/ducking buffer < 10 ms *(illustrative; distinct from A2B transport < 50 µs [R15])*, zone gain ceiling *(assumption)*, thermal media derate start 85 degC *(illustrative)*.

**Failure modes and DTC / UDS.**

| Failure mode | Detection | Safe reaction | DTC *(illustrative)* | UDS handling |
|---|---|---|---|---|
| Unsupported sample rate or decoder fault | `R_SrcDecode` format check | Drop source; retain warning headroom | `B2573` | `0x22` DID `F195`; `0x31` audio-loop routine |
| Focus token collision | Token arbiter in `DUCK` | Mute non-owner source | `U2101` | `0x19` snapshot with focus state |
| Thermal gain overrun | On-die sensor | Media derate before amplifier shutdown | `B1342` | `0x2E` gain coding under `0x29` auth |
