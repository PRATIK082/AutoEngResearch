# Level Chain — <Feature Name> (<Domain / ECU>)

**Status:** Draft (illustrative values labelled; confirm against OEM HARA and project-specific architecture)  
**Owner:** <Domain / ECU owner>  
**Level chain:** DOM → SYS.1 → SYS.2 → HWE → SWE.1 → SWE.2 → SWE.3 → SWE.4  
**Canonical anchors:** `REQ-BODY-XXX-NNN`, `REQ-<ECU>-<SWC>-NNN`  
**Normative basis:** `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` (ASPICE 4.1, ISO 26262:2018, ISO/SAE 21434, MISRA C:2025)

## 1. Feature scope and assumptions

<2–4 sentences: vehicle-level intent, operational states, ASIL assumption, cited standards, explicit non-goals. Mark all non-sourced thresholds `(illustrative)`.>

## 2. Requirement groups

> Table columns for every group: `ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios`

### Domain Requirements (DOM)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| DOM-XXX-001 | DOM | ... | ... | QM / High | ... | Inspection | ... |

### Functional and Algorithmic Requirements (FR / ALG)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| ALG-XXX-001 | SWE.1 / SWE.3 | ... | ... | ... | ... | Test / Inspection | ... |

### Non-Functional Requirements (NFR)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| NFR-XXX-001 | SYS.2 / SWE.3 | ... (FTTI, latency, WCET, RAM/ROM, quiescent current) | ... | ... | ... | Analysis / Test | ... |

### Interface Requirements (IF)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| IF-XXX-001 | SYS.2 / SWE.2 | ... (signals, E2E, timeout, UDS) | ... | ... | ... | Test / Inspection | ... |

### Safety Requirements (ISO 26262)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SF-XXX-001 | SYS.1 | Safety Goal / TSR / SSR / safety mechanism | ... | ASIL D | HARA, FMEA | Analysis / Fault injection | ... |

### Hardware Requirements (HWE)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| HWE-XXX-001 | HWE.1–HWE.3 | ... | ... | ... | ... | Inspection / Bench test | ... |

### System-Level Requirements (SYS.1 / SYS.2 / SYS.3)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SYS1-XXX-001 | SYS.1 | ... | ... | ... | ... | Inspection / Vehicle test | ... |
| SYS2-XXX-001 | SYS.2 | ... | ... | ... | ... | HIL / Analysis | ... |

### Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SWE1-XXX-001 | SWE.1 | ... | ... | ... | ... | SIL / Inspection | ... |
| SWE2-XXX-001 | SWE.2 | ... | ... | ... | ... | Integration test | ... |
| SWE3-XXX-001 | SWE.3 | ... | ... | ... | ... | Unit test | ... |
| SWE4-XXX-001 | SWE.4 | ... | ... | ... | ... | Static analysis / Unit test | ... |

### Security Requirements (ISO/SAE 21434)
| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| SEC-XXX-001 | SYS.2 / SWE.1 | ... | ... | ... | ... | Penetration / Inspection | ... |

## 3. Level chains

### Functional / Algorithmic Chain
| Level | ID | Requirement / design statement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | SYS1-XXX-001 | ... | ... | ... |
| SYS.2 | SYS2-XXX-001 | ... | ... | ... |
| SWE.1 | SWE1-XXX-001 | ... | ... | ... |
| SWE.3 | SWE3-XXX-001 | ... | ... | ... |
| SWE.4 | SWE4-XXX-001 | ... | ... | ... |

### Safety Chain (ISO 26262)
| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | SF-XXX-001 | Safety Goal | ... | ... | ... |
| SYS.2 | SF-XXX-002 | TSR / hardware-disable / redundancy | ... | ... | ... |
| SWE.1 | SF-XXX-003 | SSR / E2E / plausibility | ... | ... | ... |
| SWE.3 | SF-XXX-004 | Module safety mechanism | ... | ... | ... |
| SWE.4 | SF-XXX-005 | Defensive code guard | ... | ... | ... |

### Non-Functional / Interface Chain
| Level | ID | Timing/interface/resource requirement | Trace to existing ID | Verification |
|---|---|---|---|---|
| SYS.1 | NFR-XXX-001 | ... | ... | ... |
| SYS.2 | NFR-XXX-002 | ... | ... | ... |
| SWE.1 | NFR-XXX-003 | ... | ... | ... |
| SWE.3 | NFR-XXX-004 | ... | ... | ... |
| SWE.4 | NFR-XXX-005 | ... | ... | ... |

### Hardware and Domain Chain
| Level | ID | Statement | Trace | Verification |
|---|---|---|---|---|
| DOM | DOM-XXX-001 | ... | ... | ... |
| SYS.1 | SYS1-XXX-001 | ... | ... | ... |
| SYS.2 | SYS2-XXX-001 | ... | ... | ... |
| HWE.1 | HWE-XXX-001 | ... | ... | ... |
| HWE.2 | HWE-XXX-002 | ... | ... | ... |
| HWE.3 | HWE-XXX-003 | ... | ... | ... |

## 4. Vehicle-to-Stack Context Diagram
```mermaid
flowchart TD
    V[Vehicle / Driver] --> D[Domain]
    D --> E[ECU: sensors / actuators / power]
    E --> SWE[SWC / AUTOSAR RTE]
    SWE --> MOD[Module / Runnable]
    MOD --> CODE[SWE.4 code-level guards]
```

## 5. System Architecture Diagram
```mermaid
flowchart LR
    SEN[Sensors] --> ECU[ECU / HWE]
    ECU --> ACT[Actuators / H-bridge]
    ECU --> BUS[CAN FD / LIN / Ethernet]
    ECU --> SAFE[Safe-state path]
```

## 6. Functional and Algorithmic Flow Diagram
```mermaid
flowchart TD
    A[Input] --> B{Debounce / plausibility}
    B -->|valid| C[Command]
    B -->|invalid| D[Safe state + DTC]
```

## 7. Interaction Sequence Diagram
```mermaid
sequenceDiagram
    participant DRV as Driver / Vehicle
    participant ECU as ECU
    participant SWC as SWC
    participant DEM as Dem / Diag
    DRV->>ECU: Request / signal
    ECU->>SWC: RTE read + E2E check
    SWC-->>ECU: Command / safe state
    ECU-->>DEM: Report fault if invalid
```

## 8. SWC and Software Architecture Diagram
```mermaid
flowchart TD
    APP[Application SWC] --> RTE[AUTOSAR RTE / VFB]
    RTE --> BSW[BSW: Com / Dem / Dcm / EcuM]
    BSW --> MCAL[MCAL / Drivers]
```

## 9. State Flow and State Machine
```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ACTIVE: valid request
    ACTIVE --> SAFE_STATE: fault / timeout
    SAFE_STATE --> IDLE: recovery
```

## 10. Module Design and Code-Level Design

**SWE.3 module contract:** `Runnable`, task period, ports (`Rte_Read_*`, `Rte_Write_*`), internal data structures, error handling and return codes, WCET/RAM budget `(illustrative)`.

**SWE.4 code-level pattern (MISRA C:2025 / CERT C — illustrative):**
```c
/* Static allocation only; no malloc; E2E check before actuation */
if ((u8_DebounceCnt >= 5U) && (u16_VehSpd_kph < 300U))
{
    e_State = FEATURE_STATE_ACTIVE;
}
else
{
    e_State = FEATURE_STATE_SAFE;
    (void)Dem_SetEventStatus(EVENT_SPD_PLAUS, DEM_EVENT_STATUS_FAILED);
}
```

## 11. Reality Cross-Check
| Claim / value | Source (accessed 2026-12-25/26) | Status |
|---|---|---|
| ... | Source URL with access date | Verified / Standard / Vendor claim / (illustrative) |

## 12. References
1. [ASPICE 4.1](https://www.automotivespice.com/) — accessed 2026-12-25
2. [ISO 26262:2018](https://www.iso.org/standard/68383.html) — accessed 2026-12-25
3. <additional standard / datasheet / public documentation URLs>

---
*See also: [Decomposition standard](../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) | Playbook (`../docs/SPEC_KIT_V_MODEL_PLAYBOOK.md`, local-only)*
