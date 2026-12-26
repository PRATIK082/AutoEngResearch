# Requirement Template

<!-- templates/requirement-template.md - one record per requirement. -->

```
ID: REQ-BODY-<FUNC>-NNN
Title: <Short imperative title>
Requirement: The <subject> shall <observable, testable behaviour> within <timing / condition>.
Rationale: <why the requirement exists; customer, safety, regulatory, or architectural reason>
ASIL: <QM | A | B | C | D>
Source: <StR-... | standard clause | hazard | assumption>
Verification: <Test | Inspection | Analysis | Demonstration> - <method: HIL, bench, vehicle, SIL, fault injection>
Scenarios: SCN-BODY-<FUNC>-NNN, ...
Status: <Draft | In review | Approved | Deprecated>
```

## Field Rules

| Field | Rule |
|---|---|
| ID | Unique, immutable. Pattern `REQ-<DOMAIN>-<FUNC>-NNN` for the handbook layer; `REQ-NNN` / `REQ-<CAT>-NNN` inside `specs/*/v-model/requirements.md`. Never reuse an ID. |
| Title | Short noun phrase; no full stop. |
| Requirement | One testable behaviour per record. Use **shall** for mandatory, **should** for recommended. Avoid unquantified "robust", "fast", "user-friendly". Quantify thresholds or cite the source that defines them. |
| Rationale | Links to stakeholder need, safety goal, regulation, or architecture decision. |
| ASIL | Assigned per ISO 26262 HARA; `QM` if no safety goal is affected. Explain non-obvious assignments in the function page. |
| Source | Stakeholder need ID, hazard ID, standard clause, or `Assumption`. |
| Verification | One or more ISO/IEC/IEEE 15288 verification methods plus concrete test means. |
| Scenarios | At least one scenario ID per requirement. |
| Status | Draft until reviewed; Approved only after verification planning exists. |

## Requirement Types to Cover

- Functional (what the system does)
- Performance / timing (latency, cycle time, capacity)
- Safety (ASIL, safe state, fault reaction)
- Security (authentication, integrity, access control)
- Diagnostics (DTC, UDS services, logging)
- Configuration / calibration
- Interface (signals, protocols, timeouts)
- Environmental / EMC / quality (temperature, voltage range) where relevant
