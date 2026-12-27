# ECU-EN-PYRO Architecture

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-pyro.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-pyro.md).

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph MAIN["Main MCU ASIL D Partition"]
        ARM["SWC-EN-PYRO-ARM crash plausibility and dual inverted enable"]
    end
    subgraph SAFE["Independent Safety MCU ASIL D Partition"]
        SAFE_SW["SWC-EN-PYRO-SAFE safing sensor and cross check"]
    end
    subgraph SHARED["ASIL D Firing Supervision"]
        SQUIB["SWC-EN-PYRO-SQUIB loop diagnostics and firing driver"]
    end
    subgraph GATEWAY["QM Diagnostic and Status Partition"]
        DIAG["SWC-EN-PYRO-DIAG Dem UDS config and auth"]
    end
    subgraph RTE["AUTOSAR CP RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer P05"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD stack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS Applications"]
        SPI["SPI Driver and squib ASIC Driver"]
        NVM["NvM signed calibration and RXSWIN"]
        CSM["Csm and HSM secure boot"]
    end
    ARM --> PORTS
    SAFE_SW --> PORTS
    SQUIB --> PORTS
    DIAG --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    SQUIB --> SPI
    SQUIB --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    DIAG --> CSM
    ARM --> CSM
    OS --> ARM
    OS --> SAFE_SW
    OS --> SQUIB
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate hardwired crash and weld assertions"] --> SIG{"Dual inverted enable pair complementary"}
    SIG -->|"no"| SAFE["Fail safe: firing FETs closed and no pulse"]
    SIG -->|"yes"| CROSS{"Safety MCU and safing sensor agree"}
    CROSS -->|"no"| SAFE
    CROSS -->|"yes"| CAP{"Capacitor charge and ESR within window"}
    CAP -->|"no"| SAFE
    CAP -->|"yes"| LOOP{"Squib resistance within window"}
    LOOP -->|"no"| SAFE
    LOOP -->|"yes"| AUTH{"No active service safing interlock"}
    AUTH -->|"no"| SAFE
    AUTH -->|"yes"| FIRE["Release discrete AND gate and deliver capacitor pulse"]
    FIRE --> VERIFY{"Post pulse loop open confirmed"}
    VERIFY -->|"no"| SAFE
    VERIFY -->|"yes"| LOCK["Latch FIRED_LOCKOUT and report Dem evidence"]
    SAFE --> LATCH["Latch firing inhibited and report DTC freeze frame"]
```

```mermaid
sequenceDiagram
    participant SRS as "ECU-CH-SRS"
    participant HVJB as "ECU-PT-HV-JB"
    participant ARM as "SWC-EN-PYRO-ARM"
    participant SAFE as "SWC-EN-PYRO-SAFE"
    participant SQUIB as "SWC-EN-PYRO-SQUIB"
    participant GATE as "Hardware AND gate and safing FET"
    participant DIAG as "SWC-EN-PYRO-DIAG"
    SRS->>ARM: "Hardwired dual inverted crash assertion"
    HVJB->>ARM: "Hardwired weld or isolation escalation"
    SAFE->>SAFE: "Sample independent safing sensor window"
    ARM->>SAFE: "Cross check crash plausibility over isolated link"
    alt "Both MCUs and safing sensor agree and capacitor healthy"
        SAFE->>GATE: "SafeFire high and SafingOK high"
        ARM->>GATE: "Enable_A high and Enable_B low"
        GATE->>SQUIB: "Safing FETs closed"
        SQUIB->>SQUIB: "Deliver capacitor firing pulse to pyrofuse"
        SQUIB-->>DIAG: "Loop open confirmed and pulse waveform captured"
        DIAG->>HVJB: "PyroFired and HV_Isolated E2E P05 status"
    else "Any disagreement or capacitor or loop fault"
        SAFE->>GATE: "Hold safing FETs open"
        ARM->>DIAG: "Fire inhibited with fault source"
        DIAG->>HVJB: "PyroLoopFault E2E P05 status"
    end
    Note over SQUIB,DIAG: "Post event lockout blocks all subsequent firing outputs"
```

---
