# Cross-Verification Audits — SDV Zonal ECU Layer

**Purpose:** Independent peer verification. One agent audits a *different* producer agent's deliverables, announces every missed use case, under-specified row, missing diagram or broken ID, and fixes those gaps directly in the audited files before the wave closes.  
**Protocol:** [docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md](../../../docs/SDV_ZONAL_ECU_RESEARCH_SCOPE.md) §5–§7  
**Parent:** [book/01c-sdv-zonal-architecture/README.md](../README.md)

---

## 1. Audit contract

Each `audits/<target>-verification.md` must contain:

1. **Target and producer** — exact files audited and wave/agent that authored them.
2. **Coverage check** — all assigned canonical IDs from [ecu-master-catalogue.md](../ecu-master-catalogue.md) accounted for in per-ECU tables.
3. **Use-case completeness** — cold start, power-mode transitions, drive/charge/thermal arbitration, fail-silent/limp-home, zone failover, OTA rollback, diagnostics routing, cyber incident, low-voltage recovery, sensor/actuator faults.
4. **Depth check** — components, stack, SoC class, placement gate G1–G5, trigger conditions, failure modes, DTC/UDS, quantitative or *(illustrative)* values; no placeholder text.
5. **Diagram and link check** — Mermaid count and parse status, relative link resolution, level-chain structure.
6. **Standards and guardrail check** — neutral public sources (AUTOSAR, ISO, UNECE), `## Reality Cross-Check`, `## References`, zero forbidden proprietary tokens.
7. **Findings and applied fixes** — table with `Finding | Severity | File | Fix applied` plus a short "what was added that was previously missed" note.

## 2. Audit matrix

| Audit file | Target producer | Scope | Status |
|---|---|---|---|
| [wave-a1-verification.md](./wave-a1-verification.md) | Wave A1 | `domains/01-powertrain-propulsion.md`, `domains/02-chassis-braking-dynamics.md`, `soc-and-compute-platforms.md` | PASS WITH NOTES (fixes applied; A1-F7 placement aligned in master catalogue) |
| [wave-a2-verification.md](./wave-a2-verification.md) | Wave A2 | `domains/03-adas-autonomous-driving.md`, `domains/04-body-comfort-lighting.md`, `protocol-and-stack-matrix.md` | PASS WITH NOTES (fixes applied) |
| [wave-a3-verification.md](./wave-a3-verification.md) | Wave A3 | `domains/05-infotainment-connectivity-hmi.md`, `domains/06-energy-charging-thermal.md`, `zonal-allocation-matrix.md` | PASS WITH NOTES (fixes applied) |
| [wave-a4-verification.md](./wave-a4-verification.md) | Wave A4 | `domains/07-zonal-gateways-and-hpc.md`, `domains/08-safety-cyber-ota-diagnostics.md`, `vehicle-flows-and-sequence-diagrams.md` | PASS WITH NOTES (fixes applied; global G-1..G-8 resolved or owned) |
| [wave-b1-verification.md](./wave-b1-verification.md) | Wave B1 | `modules/01-zone-io-and-actuation.md`, `modules/02-power-modes-and-energy-orchestration.md`, `modules/03-perception-fusion-and-localisation.md` | PASS WITH NOTES (fixes applied; backbone notes resolved) |
| [wave-b2-verification.md](./wave-b2-verification.md) | Wave B2 | `modules/04-adas-control-and-fail-operational.md`, `modules/05-hmi-and-cockpit-services.md`, `modules/06-connectivity-and-v2x.md` | PASS WITH NOTES (fixes applied incl. ADAS decomposition) |
| [wave-b3-verification.md](./wave-b3-verification.md) | Wave B3 | `modules/07-ota-and-software-lifecycle.md`, `modules/08-diagnostics-and-vehicle-health.md`, `modules/09-security-isolation-and-trust.md` | PASS WITH NOTES (fixes applied) |


## 2.1 Global gap disposition (Wave C5 / C4 reports)

| ID | Severity | Gap | Disposition |
|---|---|---|---|
| G-1 | High | `ALG-SDV-002` debounce 30 ms in `level-chain.md` and MOD-01/02 vs 60 ms (20 ms heartbeat x 3) in A4 files | **Resolved:** all occurrences aligned to 3 misses / 60 ms *(illustrative)*. |
| G-2 | Medium | Legacy `ECU-IVI-CDC` vs `ECU-INF-CDC` in `level-chain.md` Reality Cross-Check | **Resolved:** explicitly labelled as legacy pre-canonical identifiers; canonical SDV ID `ECU-IF-CDC` cited. |
| G-3 | High | `ECU-CH-BB-RED` in `sdv-architecture-overview.md` topology | **Resolved:** corrected to `ECU-CH-BBW-RED`. Also corrected ZCU-FR diagram role (steering belongs to `ECU-CH-EPS` on `SAFETY-ISLAND`). |
| G-4 | Medium | Active power envelopes disagreed between ZAM §3 and D7 §11 | **Resolved:** ZAM §3 aligned to D7 §11 (ZCU 6–10 W / 16 W inrush; HPC-CENTRAL 25–45 W / 65 W peak; HPC-ADAS 60–110 W / 160 W peak; HPC-COCKPIT 35–70 W / 95 W peak), all *(illustrative)*. |
| G-5 | Low | `sdv-architecture-overview.md` Mermaid labels used `<br/>` | **Resolved:** normalised to quoted ASCII labels with ` / ` separators. |
| G-6 | Medium | Non-canonical shorthand in `module-application-catalogue.md` | **Resolved:** mapped to `ECU-SY-VHM`, `ECU-IF-NAV`, `ECU-IF-TEL`, `ECU-AD-V2X`, `ECU-CH-SRS` and explicit `ECU-CH-*` canonical list. |
| G-7 | Low | `HPC-CE` / `HPC-AD` / `HPC-CK` abbreviations in ZAM | **Resolved:** expanded to full canonical host IDs. |
| G-8 | Medium | Legacy variant-family IDs in `book/01b-vehicle-variants/variant-matrix.md` | **Owned / deferred intentionally:** `01b` belongs to the earlier vehicle-variant PR series (#16); adding a crosswalk there is tracked in [docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md](../../../docs/BOOK_STRATEGY_AND_IMPROVEMENT_PLAN.md) P1 bridge work to avoid cross-PR conflicts. |
| G-9 | Resolved | Concurrent sibling audit placeholders | **Resolved:** all 7 audit files present; `check_repo.mjs` passes. |

## 3. Final global gate

After Wave C, the main agent runs `check_repo.mjs`, `validate-mermaid.mjs`, `validate-level-chains.mjs`, `ui/tests/validate-ui.mjs`, regenerates `ui/data/catalogue.json`, runs the forbidden-token scan and `scripts/verify-all.ps1 -Quiet`, then commits on `research/sdv-zonal-ecu-architecture`.

---
*Independent verification is mandatory; no self-audit counts as a Wave C sign-off.*
