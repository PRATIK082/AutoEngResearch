# SWC-NW-HCPM-PART

**Parent ECU:** `ECU-NW-HCPM`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-nw-hcpm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-nw-hcpm.md).

### 6.1 `SWC-NW-HCPM-PART` — Partition Policy and Measured Boot

**Responsibility:** verify the signed static partition manifest via `ECU-SY-HSM`, program core pinning, memory regions, interrupts and IOMMU/S2TT DMA domains, and send the launch digest to `SWC-NW-HCPM-ISL` before any guest executes. **Partitioning:** AP platform service on the hypervisor host with CP boot handshake on the safety island. **Contract:** consumes `Manifest_Verified`, `VariantBinding`; produces `PartitionReady`, `LaunchDigest`, `BootAbort`.

#### Block architecture

```mermaid
flowchart LR
    HSM["ECU-SY-HSM key store and signature engine"]
    MAN["Signed static partition manifest"]
    VAR["Variant and type approval dataset"]
    VER["Manifest signature and anti rollback check"]
    CFG["Core pinning and memory region setup"]
    IOM["IOMMU S2TT and interrupt ownership setup"]
    DIG["Launch digest computation"]
    ISL["SWC-NW-HCPM-ISL handshake"]
    HSM --> VER
    MAN --> VER
    VAR --> VER
    VER -->|"Verified"| CFG
    CFG --> IOM
    IOM --> DIG
    DIG -->|"Digest before guest launch"| ISL
    VER -->|"Failure"| ISL
```

#### Decision flowchart with explicit fail-safe branch

```mermaid
flowchart TD
    START["Boot entry"] --> SIG["Verify HSM signature and monotonic counter"]
    SIG -->|"Invalid or rollback"| FAIL["Abort guest launch and assert island safe handshake"]
    SIG -->|"Valid"| VAR["Match variant and approval dataset"]
    VAR -->|"Mismatch"| FAIL
    VAR -->|"Match"| PIN["Program static core pinning and memory regions"]
    PIN --> DMA["Program IOMMU S2TT and DMA firewall"]
    DMA --> CHECK["Verify register readback"]
    CHECK -->|"Mismatch"| FAIL
    CHECK -->|"Match"| DIG["Compute launch digest and release guests"]
    FAIL --> HALT["Hold host in reset and log Dem BootPartitionFault"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant SBC as "System Basis Chip"
    participant HSM as "HSM Key Store"
    participant HV as "Hypervisor Host PART"
    participant ISL as "Safety Island ISL"
    participant SAF as "ECU-SY-SAFE"
    SBC->>HV: "Release main application rail after power good"
    HV->>HSM: "Request manifest signature verification"
    HSM-->>HV: "Signature valid and counter monotonic"
    HV->>HV: "Program core pinning memory and IOMMU S2TT"
    HV->>HV: "Read back partition configuration"
    HV->>ISL: "Launch digest and partition ready"
    alt Digest accepted
        ISL->>HV: "Arm heartbeat and permit guest launch"
        ISL->>SAF: "Partition attestation ok"
    else Digest mismatch or boot abort
        ISL->>SAF: "Safe state request on independent channel"
        ISL->>HV: "Hold host in reset"
    end
```

#### State view

```mermaid
stateDiagram-v2
    state "RESET HOLD" as RESET
    state "VERIFY MANIFEST" as VERIFY
    state "PROGRAM PARTITIONS" as PROGRAM
    state "GUESTS LAUNCHED" as RUN
    state "BOOT ABORT SAFE" as ABORT
    RESET --> VERIFY : Power good and SBC release
    VERIFY --> PROGRAM : Signature and variant match
    VERIFY --> ABORT : Signature invalid or rollback
    PROGRAM --> RUN : Register readback and digest accepted
    PROGRAM --> ABORT : Readback mismatch
    ABORT --> RESET : Safe shutdown
```
