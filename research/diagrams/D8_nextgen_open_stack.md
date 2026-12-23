---
id: D8_nextgen_open_stack
title: "D8 — Next-Generation Open Automotive Software Stack Flow"
type: reference
summary: "Mermaid views of the open stack layers, component boundaries, and NG6 feature use-case flows."
layer: open-platform
tags: [documentation, next-gen/architecture, next-gen/openbsw, next-gen/score, next-gen/automotive-linux, autosar/adaptive]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D8 — Next-Generation Open Automotive Software Stack Flow

This diagram set summarizes the evidence-bound next-generation open-stack synthesis from NG0/NG6. It shows **candidate placement and decision flows**, not a shipped integration, not a certified product, and not a production-readiness claim. Every major block is grounded in NG1–NG6; gaps remain visible rather than filled.

## Reading rule

- A block/edge summarizes an existing NG record; it is not new evidence.
- "Evidence gate / human approval" marks checks the architecture requires (NG6). It does not mean the gate is automated or passed today.
- "Production-claim-not-allowed" is the default outcome when required evidence is missing (NG0, NG2, NG3, NG4, NG5, NG6).

## 1) Layered open stack (candidate placement)

```mermaid
flowchart TB
    subgraph APP["Application & update layer (NG3, NG4, NG6)"]
        A1["SDV apps / HMI / vehicle services"]
        A2["OTA campaign control\neligibility -> safe-state activation -> rollback\n(NG3 UCM/V-UCM semantics; NG4/NG5 image update tools)"]
        A3["Software identity / dependency graph\n(G5/NG6 gap: project-owned evidence)"]
    end

    subgraph MID["Communication & middleware layer (NG1-NG3, NG5, NG6)"]
        M1["Classic/CP signal services\nCom/PduR/CanIf; DoCAN/DoIP/UDS\n(NG1 OpenBSW primitives; NG3 CP role)"]
        M2["Signal <-> service gateway seam\nmanual/error-prone; timing check required\n(NG3, NG6, W2-002/016)"]
        M3["Adaptive/service middleware\nara::com concepts, SOME/IP + DDS bindings\n(NG3 AP; not a turnkey open stack)"]
        M4["S-CORE IPC/services candidate\nscore::mw::com, shared memory, message passing\n(NG2; not AP/CP conformant)"]
        M5["Open middleware candidates\nvSomeIP, Cyclone DDS, Fast DDS, iceoryx\n(NG5 inventory; qualify before use)"]
    end

    subgraph OS["OS & virtualization / runtime layer (NG1, NG4, NG6)"]
        O1["MCU/RTOS runtime rung\nFreeRTOS/ThreadX/Zephyr candidates\n(NG1, NG5)"]
        O2["Automotive Linux guest rung\nAGL UCB / AutoSD / Yocto images\n(NG4)"]
        O3["PREEMPT_RT kernel\nmainline config; lower latency/jitter goal,\nno target WCET guarantee (NG4)"]
        O4["Hypervisor / containers / QM partition\nXen/KVM/QEMU; isolation != timing proof\n(NG4, NG6)"]
        O5["POSIX PSE51 / ResourceGroups / scheduling\nmechanisms only; ASIL not assigned by presence\n(NG3, NG6)"]
    end

    subgraph HW["MCU / SoC / hardware boundary (NG1, NG6)"]
        H1["MCU/SoC + BSP/drivers\nOpenBSW scope: BSP/drivers/lifecycle,\nNOT AUTOSAR MCAL/RTE/BSW/NvM/Dcm/Dem/FiM (NG1)"]
        H2["ASIL-relevant integration still needed\nMCAL, config, safety artefacts, evidence\n(NG1 gaps, NG6)"]
    end

    subgraph TOOL["Toolchain & evidence plane - cross-cutting (NG5, NG6)"]
        T1["Requirements/architecture/config-as-code\nStrictDoc/TRLC, Capella/SysON, autosar-data/ARForge\n(NG5)"]
        T2["Build/CI/SBOM\nCMake/Bazel/Yocto/GitLab CI, syft/SPDX/CycloneDX\n(NG5; hosted services not open components)"]
        T3["Analysis/test/SIL/HIL\nCppcheck/clang-tidy/Frama-C, GoogleTest/Robot,\nesmini/SUMO/CARLA, QEMU/labgrid (NG5)"]
        T4["Conformance/process evidence inputs\nS-CORE reports/SBOM/Verified, EFFSP/TSF route\n(NG2, NG5; not product certificate)"]
    end

    A1 --> A2
    A2 --> A3
    A3 -. "campaign/identity check" .-> M2
    M1 --> M2
    M2 --> M3
    M3 --> M4
    M4 --> M5
    M5 -. "FFI/timing/release-triple checks\n(NG3, NG6)" .-> O5
    O1 --> H1
    O2 --> O3
    O3 --> O4
    O4 --> O5
    O5 --> H1
    H1 --> H2

    TOOL --- APP
    TOOL --- MID
    TOOL --- OS
    TOOL --- HW
```

## 2) NG6 feature use-case flows (illustrative, evidence-gated)

```mermaid
flowchart LR
    subgraph UC1["UC A: Classic signal ECU + OTA (NG1, NG3, NG5, NG6)"]
        direction LR
        AStart["Sensor/ECU input"] --> AOpen["OpenBSW lifecycle/transport\nDoCAN/DoIP/UDS primitives\n(NG1; no RTE/BSW/MCAL claim)"]
        AOpen --> AGw["Zone gateway / vehicle Ethernet"]
        AGw --> ADiag["UDS/DoIP diagnostics session\n(NG1 demo evidence)"]
        ADiag --> ABuild["Signed update package / A-B image candidate\n(RAUC/OSTree/MCUboot candidates, NG5)"]
        ABuild --> AGate{"Evidence gate + human approval\nsafe state? rollback path?\ncompatibility/budget checked? (NG6)"}
        AGate -->|"approved + checks pass"| AAct["Activate in defined safe state\nmonitor / rollback on failure"]
        AGate -->|"missing evidence / no approval"| AHold["Hold: prototype/pilot only\nno production/campaign claim"]
    end

    subgraph UC2["UC B: Adaptive service on HPC with SOME/IP and safety partition (NG2, NG3, NG4, NG5, NG6)"]
        direction LR
        BStart["HPC service request"] --> BDisc["SOME/IP-SD discovery / ara::com concept\n(S-CORE/vSomeIP candidates; NG2/NG3/NG5)"]
        BDisc --> BPart["Safety/QM partition boundary\nhypervisor/ResourceGroups/PSE51 mechanisms\n(NG3, NG4)"]
        BPart --> BIPC["S-CORE IPC/shared memory path\n(NG2; not AP conformant)"]
        BIPC --> BGate{"Evidence gate + human approval\nFFI on production VM mix?\ntiming/jitter measured?\nrelease-triple/conformance checked? (NG6)"}
        BGate -->|"approved + checks pass"| BRun["Run bounded service deployment\nwith monitoring and rollback plan"]
        BGate -->|"missing evidence / no approval"| BHold["Hold: no ASIL/certification claim\nexperimental integration only"]
    end

    subgraph UC3["UC C: Linux HMI container with update independence (NG2, NG4, NG5, NG6)"]
        direction LR
        CStart["HMI/container app request"] --> CRun["AGL/AutoSD Linux guest + QM partition\ncontainerized HMI workload (NG4)"]
        CRun --> CData["Vehicle data via service client/gateway\nSOME/IP or S-CORE IPC candidate (NG2/NG5)"]
        CData --> CUpdate["Image update candidate\nOSTree/RAUC/Uptane-aktualizr (NG4/NG5)"]
        CUpdate --> CGate{"Evidence gate + human approval\natomicity/rollback proven?\nFFI from safety display path?\nR156/campaign evidence owned? (NG6)"}
        CGate -->|"approved + checks pass"| CAct["Activate independent HMI update\nper compatibility matrix"]
        CGate -->|"missing evidence / no approval"| CHold["Hold: no production safety/campaign claim"]
    end
```

## 3) Decision flow: can this be claimed production-ready?

```mermaid
flowchart TB
    Q["Can this open-stack combination be claimed production-ready?\n(NG0 evidence rule)"] --> S1{"Specification exists and is selected?\nCP/AP/Foundation/Linux/API scope clear (NG3, NG4)"}
    S1 -->|"No"| R1["Prototype / research only\nDo not claim readiness"]
    S1 -->|"Yes"| S2{"Open implementation exists for required scope?\nMCAL/BSW/RTE/middleware/update gaps closed (NG1-5)"}
    S2 -->|"No"| R2["Prototype / partial integration\nDocument missing components"]
    S2 -->|"Yes"| S3{"Safety/cybersecurity evidence exists for the target?\nprocess != product certificate;\nadopter owns final case (NG2, NG4, NG6)"]
    S3 -->|"No"| R3["Pilot candidate at most\nNo certification/ASIL claim"]
    S3 -->|"Yes"| S4{"Timing/FFI/resource behavior measured on target?\nWCET/latency/interference/rollback proven (NG4, NG6)"}
    S4 -->|"No"| R4["Pilot with constraints\nNo determinism/FFI claim"]
    S4 -->|"Yes"| S5{"Toolchain qualified or usage justified?\nCI/build/analysis/test evidence reproducible (NG5, NG6)"}
    S5 -->|"No"| R5["Engineering pilot\nProduction-claim-not-allowed"]
    S5 -->|"Yes"| S6{"Independent assessment/certification and\nrelease/campaign evidence complete? (NG0, NG6)"}
    S6 -->|"No"| R6["Production-claim-not-allowed\nuntil evidence is complete"]
    S6 -->|"Yes"| R7["Possible production claim ONLY with explicit\nprimary-source evidence for that exact target/config"]

    classDef stop fill:#fff3f3,stroke:#c33,color:#111;
    classDef caution fill:#fffaf0,stroke:#c90,color:#111;
    classDef ok fill:#f3fff5,stroke:#2a7,color:#111;
    class R1,R2,R3,R6 stop;
    class R4,R5 caution;
    class R7 ok;
```

## Source basis (existing records)

- [NG0 — Scope, method and evidence rules](../next_generation/NG0_scope_method.md) — evidence rules; no certification claim from absence of evidence.
- [NG1 — Eclipse OpenBSW](../next_generation/NG1_openbsw.md) — MCU/Classic-adjacent scope, module inventory, and explicit gaps (no AUTOSAR BSW/RTE/MCAL/certification).
- [NG2 — Eclipse S-CORE](../next_generation/NG2_score.md) — HPC middleware candidate, v1.0 process-assessment status, and non-production caveats.
- [NG3 — AUTOSAR CP/AP current state](../next_generation/NG3_autosar_cp_ap.md) — CP/AP roles, release/stabilization context, CAPI/Rust status, UCM/SoftwareCluster semantics, safety/known deficiencies.
- [NG4 — Automotive Linux](../next_generation/NG4_automotive_linux.md) — AGL/AutoSD/PREEMPT_RT/hypervisor/container/OTA evidence and safety-evidence limits.
- [NG5 — Open toolchain inventory](../next_generation/NG5_open_toolchain.md) — tool candidates by lifecycle stage, qualification/ARXML/HIL/SBOM gaps.
- [NG6 — Target architecture synthesis](../next_generation/NG6_target_architecture.md) — layered candidate architecture, three illustrative use cases, and "what this stack does not solve."

## See also

- [Diagrams index](./README.md)
- [Next-generation research index](../next_generation/README.md)
- [D3 — AUTOSAR / SDV architecture flow](./D3_autosar_architecture.md)
- [D4 — Bootloader, OTA and update flow](./D4_ota_bootloader_update.md)
- [D5 — Toolchain and traceability flow](./D5_toolchain_traceability.md)

---
*End of D8.*
