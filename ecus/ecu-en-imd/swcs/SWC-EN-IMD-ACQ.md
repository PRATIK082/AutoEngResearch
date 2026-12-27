# SWC-EN-IMD-ACQ

**Parent ECU:** `ECU-EN-IMD`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-en-imd.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-imd.md).

### 6.1 `SWC-EN-IMD-ACQ` — Injection Source, Leakage Acquisition and Self-Test

**ASIL:** ASIL-B(D) *(illustrative)* · **Partition:** AUTOSAR CP R26-11 on `EDGE-LOCAL` IMD card · **Function:** generate the bounded, frequency-selected injection signal, synchronously demodulate the chassis leakage current and execute continuous injection/sense/chassis-bond self-test via a switched precision reference resistor.

#### Block architecture

```mermaid
flowchart LR
    CTRL["Signed injection frequency and amplitude"] --> DDS["Low energy injection source"]
    DDS --> SENSE["HV plus minus and chassis sense impedances"]
    REF["Switched precision reference resistor"] --> SENSE
    SENSE --> ADC["Isolated sigma delta ADC"]
    ADC --> DEMOD["Synchronous demodulation and filtering"]
    DEMOD --> GAIN["Gain offset and temperature compensation"]
    GAIN --> PUB["Leakage current and excitation vector"]
    GAIN -->|"out of range"| FAULT["ImdSelfTestFault and ImdSenseBondLost"]
    REF -->|"reference mismatch"| FAULT
```

#### Decision flowchart

```mermaid
flowchart TD
    START["ImdAcq_Run 100 ms"] --> SELF["Reference resistor and chassis bond self test ok"]
    SELF -->|no| SAFE["Set RisoValid false and assert hard wired inhibit"]
    SELF -->|yes| RANGE["ADC in range and no saturation"]
    RANGE -->|no| SAFE
    RANGE -->|yes| NOISE["Demodulation converged under inverter noise"]
    NOISE -->|no| SAFE
    NOISE -->|yes| LIMIT["Injection current below calibrated safety cap"]
    LIMIT -->|no| SAFE
    LIMIT -->|yes| OUT["Publish leakage current excitation voltage and confidence"]
    SAFE --> DEM["Log ImdSelfTestFault and notify GATE DIA"]
```

#### Interaction sequence

```mermaid
sequenceDiagram
    participant REF as "Switched precision reference"
    participant ACQ as "SWC EN IMD ACQ"
    participant ADC as "Isolated ADC and demodulator"
    participant EST as "SWC EN IMD EST"
    participant DIA as "SWC EN IMD DIA"
    ACQ->>REF: "Switch reference path for self test window"
    REF-->>ADC: "Known leakage response through sense impedance"
    ADC->>ACQ: "Raw leakage sample and excitation voltage"
    ACQ->>ACQ: "Check gain offset range and chassis bond continuity"
    alt Self test or ADC fault
        ACQ->>EST: "RisoValid false and fault reason"
        ACQ->>DIA: "ImdSelfTestFault Dem event with freeze frame"
    else Acquisition valid
        ACQ->>EST: "Leakage vector excitation voltage and confidence"
        EST-->>ACQ: "AcquisitionAck and next injection window"
    end
```

#### State / timing view (100 ms acquisition cage)

```mermaid
stateDiagram-v2
    [*] --> WAIT_WINDOW
    WAIT_WINDOW --> INJECT : injection_window_due
    INJECT --> SELF_TEST : reference_switch_requested
    SELF_TEST --> CONVERT : reference_ok
    SELF_TEST --> FAULT : reference_or_bond_fail
    CONVERT --> CONVERGED : adc_in_range_and_demod_locked
    CONVERT --> FAULT : adc_saturated_or_no_lock
    CONVERGED --> WAIT_WINDOW : vector_published
    FAULT --> WAIT_WINDOW : fault_logged_and_inhibit_asserted
```

| Aspect | Specification |
|---|---|
| Inputs | `InjectionFreq_Hz`, `InjectionAmplitude_mV` *(illustrative calibration)*, `ReferenceResistorStatus`, `ChassisBondStatus`, `Temperature_C`, `InverterNoiseIndicator` |
| Outputs | `I_Leak_uA`, `V_Excite_mV`, `AcqConfidence`, `RisoValid`, `ImdSelfTestFault`, `ImdSenseBondLost` |
| Scheduling | 100 ms periodic *(assumption)*; WCET 2.0 ms *(assumption)*; self-test reference window 10 ms every 1 s *(illustrative)* |
| Calibration | Injection frequency band, amplitude cap, demodulation filter order, gain/offset temperature table *(all illustrative pending supplier HV-architecture qualification)* |
| Failure modes | Injection source dead, reference resistor drift, sense lead open/short, lost chassis bond, ADC saturation, inverter common-mode swamping |
| DTC / UDS | Local Dem `ImdSelfTestFault`, `ImdSenseBondLost`; RID `0x0630` *(illustrative)* reference self-test at HV de-energised standstill with `0x29`/`0x27` |
