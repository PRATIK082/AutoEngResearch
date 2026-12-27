# SWC-PT-EGR-OBD-RELAY

**Parent ECU:** `ECU-PT-EGR`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-egr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-egr.md).

### 6.3 `SWC-PT-EGR-OBD-RELAY` — G-03 / G-12 Legal Ownership Firewall and OBM Evidence Relay

**ASIL:** QM *(illustrative)* · **Function:** package raw EGR evidence for `ECU-PT-ECM` OBD/OBM/IUPR maturity and prohibit local regulatory output.

#### Block architecture

```mermaid
flowchart LR
    RAW["Raw flow valve and duty evidence"] --> AGG["Per trip evidence aggregator"]
    AGG --> OWN["Ownership gate no MIL no IUPR"]
    OWN --> E2E["E2E P4 evidence PDU"]
    E2E --> ECM["ECU PT ECM"]
    OWN --> DEM["Local zonal Dem only"]
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ObdEvidence_Run 100 ms"] --> OWN["Request is local Dem or raw evidence"]
    OWN -->|"MIL or IUPR or OBD DTC request"| DENY["Reject and log ownership violation"]
    OWN -->|raw evidence| AGG["Aggregate time resolved EGR evidence"]
    AGG --> CHECK["E2E and SecOC context valid"]
    CHECK -->|no| DROP["Drop frame and local Dem event"]
    CHECK -->|yes| SEND["Publish raw evidence to ECM"]
    DENY --> DEM["Local security and compliance event"]
    DROP --> DEM
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant EST as "SWC PT EGR FLOW EST"
    participant RELAY as "SWC PT EGR OBD RELAY"
    participant ECM as "ECU PT ECM"
    participant TEST as "Workshop or authority tester"
    EST->>RELAY: "EgrFlowDeviation_Raw and time resolved valve duty"
    RELAY->>ECM: "CAN FD E2E raw evidence PDU"
    ECM->>ECM: "Mature P0401 P0402 IUPR and UN R180 OBM status"
    TEST->>ECM: "UDS 0x19 or OBD Classic or SAE J1979-2 OBDonUDS"
    ECM-->>TEST: "Unencrypted OBD OBM and IUPR data"
    Note over RELAY: "ECU PT EGR never answers regulatory OBD service"
```

#### State / timing view

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> AGGREGATE : tick_100ms
    AGGREGATE --> PUBLISH : evidence_buffered
    AGGREGATE --> VIOLATION : regulatory_output_requested
    PUBLISH --> IDLE : e2e_protected
    VIOLATION --> IDLE : rejection_logged
```

| Aspect | Specification |
|---|---|
| Inputs | `EgrFlowDeviation_Raw`, `EGR_ValveDuty_Pct`, `EgrActuatorFault`, `EgrSensorInvalid` |
| Outputs | `EgrEvidence_PDU` to `ECU-PT-ECM` only; no MIL, no IUPR, no OBD port publication |
| Scheduling | 100 ms aggregation *(illustrative)*; event-driven on fault edge; QM partition with FFI from ASIL-B path |
| Calibration | `EvidenceWindow_ms` *(illustrative 100 ms)*, `FlowDeviation_MaturityCounter` — owned by `ECU-PT-ECM` homologation dataset |
| Failure modes | Evidence PDU loss, timestamp mismatch, duplicate counter, unauthorised diagnostic write attempting to set MIL |
| DTC / UDS | No OBD DTC in this SWC; local `ComplianceOwnershipViolation` event; OBD/OBM/UDS responses served exclusively by `ECU-PT-ECM` |
