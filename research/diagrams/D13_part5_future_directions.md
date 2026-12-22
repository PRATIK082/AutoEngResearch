---
id: D13_part5_future_directions
title: "D13 — Part V Future Directions Diagram"
type: reference
summary: "Evolution and gated human+AI workflows for future automotive engineering."
layer: cross-domain
tags: [documentation, architecture/sdv, next-gen/architecture]
platform: []
status: draft
confidence: needs-verification
related: []
last_reviewed: "2026-12-22"
---

# D13 — Part V Future Directions Diagram

This diagram set summarizes Part V future-direction evidence (Ch28–Ch34). It shows **directional evolution and required approval boundaries**, not proof that SDV, AI-native, or agentic workflows are production-complete. Gaps, human approvals, and unverified claims remain explicit.

## Reading rule

- Nodes/edges summarize chapter evidence; they are not new measurements or deployment claims.
- "Experimental/emerging" means evidence is limited, indicative, or vendor/platform-reported unless a chapter states otherwise.
- Human approval gates are mandatory where records require named human ownership (safety, security, release, certification, safety-related baselines).

## 1) SDV / zonal / AI-native / agentic evolution flow

```mermaid
flowchart TB
    subgraph LEG["Legacy baseline (Ch28, Ch29)"]
        L1["Domain ECU architecture\nfunction-owned ECU/schedule/flash path"]
        L2["Signal-based Classic integration\nmanual variant/config coupling"]
    end

    subgraph ZH["Zonal + centralized compute transition (Ch28, Ch29)"]
        Z1["Zone controllers + HPCs\nEthernet backbone, mixed-criticality consolidation"]
        Z2["Joint budgets/contracts\npin/power/thermal/bandwidth/timing/FFI"]
        Z3["Hybrid reality\ncentralized infotainment/ADAS;\ndistributed safety-critical ECUs remain"]
    end

    subgraph SDV["SDV operating model (Ch28, Ch29)"]
        S1["Service-oriented software\nClassic/Adaptive seam + gateways"]
        S2["OTA lifecycle as campaign\neligibility, safe-state activation,\nrollback, fleet observability"]
        S3["Software identity/configuration\nper-vehicle BOM, variant, compliance evidence"]
    end

    subgraph AIN["AI-native engineering (Ch30, Ch32)"]
        A1["AI-assisted engineering\nrequirements, code/config scripts,\ntests, docs, compliance Q&A\n(human-reviewed)"]
        A2["Physical AI in vehicle\nperception/prediction/planning/control\nSOTIF + timing + safety evidence gaps"]
        A3["Data/governance constraints\nIP/confidentiality, hallucination,\ndatasets, tool confidence"]
    end

    subgraph AG["Agentic / autonomous workflows (Ch31, Ch33)"]
        G1["Bounded agentic tasks\nplan + tool calls + iterate\n(experimental, no safety-critical deployment evidence)"]
        G2["Supervised pipeline automation\nbuild/test/triage orchestration\nwith provenance and gates"]
        G3["Conditional autonomy only for\nlow-impact reversible tasks\n(no lights-out safety lifecycle)"]
    end

    subgraph WF["Workforce & governance enablers (Ch30, Ch31, Ch33, Ch34)"]
        W1["Skills: systems, safety, cyber,\nembedded/RT, AI/ML, integration"]
        W2["Knowledge/provenance\naudit trail, traceability, rationale capture"]
        W3["Governance boundary\nassistive/supervised/conditional;\naccountability stays human"]
    end

    L1 --> L2 --> Z1 --> Z2 --> Z3 --> S1 --> S2 --> S3 --> A1 --> A2 --> G1 --> G2 --> G3
    S3 -. "identity/evidence prerequisite" .-> G2
    A3 -. "blocks unsafe autonomy" .-> G1
    Z2 -. "timing/FFI evidence required" .-> A2
    WF -. "enables / constrains every transition" .-> Z1
    WF -. "enables / constrains every transition" .-> S2
    WF -. "enables / constrains every transition" .-> A1
    WF -. "enables / constrains every transition" .-> G2

    classDef risk fill:#fff3cd,stroke:#b58900,color:#333;
    classDef gate fill:#f8d7da,stroke:#b02a37,color:#333;
    class Z2,A3,W3 gate;
    class Z3,G1,G3 risk;
```

## 2) Human + AI workflow with approval gates

```mermaid
flowchart LR
    subgraph IN["Inputs / controlled context"]
        I1["Requirements / architecture /\ncode / config / tests / logs"]
        I2["Allowed data & tool access\n(IP/NDA, least privilege)"]
    end

    subgraph AI["AI-assisted or agentic execution (bounded)"]
        A10["Assistive draft/analysis\nsummarize, generate, triage, propose links"]
        A11["Agentic loop (optional)\nplan -> call tool -> observe -> iterate"]
        A12["Candidate outputs\npatch, config diff, test cases,\nimpact report, evidence draft"]
    end

    subgraph GATES["Mandatory human gates / controls"]
        G10{"Data & tool admission\nallowed? approved model/tool?"}
        G11{"Technical review\ncorrect? complete? hallucination checked?"}
        G12{"Deterministic checks\nbuild/tests/static/traceability pass?"}
        G13{"Safety/security impact?\nASIL/cyber relevant?"}
        G14{"Independent safety/security review\n+ named sign-off"}
        G15{"Release/certification authority\nhuman approval only"}
    end

    subgraph OUT["Outcomes"]
        O10["Promote to controlled baseline\nwith provenance record"]
        O11["Reject / revise / rerun\nno silent closure"]
        O12["Blocked: autonomous action prohibited\n(no self-approval, no auto-certification)"]
    end

    I1 --> G10
    I2 --> G10
    G10 -->|"approved"| A10
    G10 -->|"not approved"| O12
    A10 --> A11 --> A12 --> G11
    G11 -->|"issues found"| O11
    G11 -->|"reviewed"| G12
    G12 -->|"fails"| O11
    G12 -->|"passes"| G13
    G13 -->|"no safety/security impact"| G15
    G13 -->|"impact present"| G14
    G14 -->|"approved"| G15
    G14 -->|"rejected / insufficient evidence"| O11
    G15 -->|"approved by named human"| O10
    G15 -->|"not approved"| O11
    A12 -. "provenance required:\ninputs, tool/model, edits,\nreview, verification" .-> O10

    classDef gate fill:#f8d7da,stroke:#b02a37,color:#333;
    classDef block fill:#fff3cd,stroke:#b58900,color:#333;
    class G10,G11,G12,G13,G14,G15 gate;
    class O12 block;
```

## Source links (local)

- [Part V Ch28 — Software-Defined Vehicles](../book/part5_ch28_sdv.md)
- [Part V Ch29 — Zonal and Centralised Computing](../book/part5_ch29_zonal_centralised.md)
- [Part V Ch30 — AI-Native Automotive Engineering](../book/part5_ch30_ai_native.md)
- [Part V Ch31 — Agentic Engineering Systems](../book/part5_ch31_agentic_systems.md)
- [Part V Ch32 — Physical AI and Intelligent Vehicles](../book/part5_ch32_physical_ai.md)
- [Part V Ch33 — Autonomous Engineering Workflows](../book/part5_ch33_autonomous_workflows.md)
- [Part V Ch34 — Future Workforce and Engineering Skills](../book/part5_ch34_future_workforce.md)
- [Diagrams README](README.md)

## Notes

- Diagram 1 compresses Ch28–Ch34 into one evolution view; it omits chapter-internal detail (e.g., specific bus/security mechanisms) already covered by other Part V chapters.
- Diagram 2 reflects the repository's human-approval boundary: AI can assist or execute bounded steps, but named humans retain review, safety/security sign-off, release, and certification authority.
- Evidence limitations from source chapters apply: SDV/agentic maturity is partly unquantified or vendor-reported; no lights-out safety-critical autonomy is evidenced.
