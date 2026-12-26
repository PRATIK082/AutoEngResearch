# Level-Chain Index

Every document below applies the [Requirement Decomposition Standard](../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and [level-chain template](../../templates/level-chain-template.md): 9 requirement groups, 4 level-chain tables (Functional/Algorithmic, Safety, Non-Functional/Interface, Hardware and Domain) spanning DOM, SYS.1, SYS.2, HWE and SWE.1-SWE.4, plus 7 diagram/design views from vehicle-to-stack context down to SWE.3 module contracts and SWE.4 MISRA C:2025 snippets.

Start with the [Electric Parking Brake exemplar](../../book/05-scenarios/chains/EPB_electric-parking-brake.md) for a complete ASIL D functional, safety and non-functional chain, then use [code-level safety patterns](code-level-safety-patterns.md) for reusable SWE.4 implementations and [standard notes](../../docs/reality-check/LEVEL_CHAIN_STANDARD_NOTES.md) for ASPICE 4.1 / ISO 26262 label mapping and review rules.

## Document directory

| Area | Document |
|---|---|
| Flagship use-case chains | [Electric Parking Brake (ASIL D exemplar)](../05-scenarios/chains/EPB_electric-parking-brake.md) |
| Vehicle and variant chains | [Vehicle variants](../01b-vehicle-variants/level-chain.md) |
| Network chains | [Network topology and communication](../03b-networks/level-chain.md) |
| Body function chains | [Body function: access-and-security](../02-domains/body/09-level-chains/access-and-security.md) |
| Body function chains | [Body function: climate-control](../02-domains/body/09-level-chains/climate-control.md) |
| Body function chains | [Body function: door-control](../02-domains/body/09-level-chains/door-control.md) |
| Body function chains | [Body function: exterior-lighting](../02-domains/body/09-level-chains/exterior-lighting.md) |
| Body function chains | [Body function: interior-lighting](../02-domains/body/09-level-chains/interior-lighting.md) |
| Body function chains | [Body function: mirror-control](../02-domains/body/09-level-chains/mirror-control.md) |
| Body function chains | [Body function: seat-comfort](../02-domains/body/09-level-chains/seat-comfort.md) |
| Body function chains | [Body function: window-control](../02-domains/body/09-level-chains/window-control.md) |
| Body function chains | [Body function: wiper-and-washer](../02-domains/body/09-level-chains/wiper-and-washer.md) |
| Body deep-dive chains | [Body deep dive: door-and-access](../02-domains/body/deep-dives/chains/door-and-access.md) |
| Body deep-dive chains | [Body deep dive: exterior-lighting](../02-domains/body/deep-dives/chains/exterior-lighting.md) |
| Body deep-dive chains | [Body deep dive: seat-and-comfort](../02-domains/body/deep-dives/chains/seat-and-comfort.md) |
| Domain chains | [Domain: adas](../02-domains/adas/level-chain.md) |
| Domain chains | [Domain: body](../02-domains/body/level-chain.md) |
| Domain chains | [Domain: chassis](../02-domains/chassis/level-chain.md) |
| Domain chains | [Domain: connectivity](../02-domains/connectivity/level-chain.md) |
| Domain chains | [Domain: infotainment](../02-domains/infotainment/level-chain.md) |
| Domain chains | [Domain: powertrain](../02-domains/powertrain/level-chain.md) |
| Vehicle E/E architecture chain | [Vehicle E/E architecture](../01-vehicle-ee-architecture/level-chain.md) |
| Platform chains | [Platform: diagnostics](../03-platform/diagnostics/level-chain.md) |
| Platform chains | [Platform: hpc](../03-platform/hpc/level-chain.md) |
| Platform chains | [Platform: middleware](../03-platform/middleware/level-chain.md) |
| Platform chains | [Platform: ota](../03-platform/ota/level-chain.md) |
| ECU chains | [ECU: adas-domain-controller](../../ecus/adas-domain-controller/level-chain.md) |
| ECU chains | [ECU: bcm](../../ecus/bcm/level-chain.md) |
| ECU chains | [ECU: cockpit-domain-controller](../../ecus/cockpit-domain-controller/level-chain.md) |
| ECU chains | [ECU: door-module](../../ecus/door-module/level-chain.md) |
| ECU chains | [ECU: headlamp-driver](../../ecus/headlamp-driver/level-chain.md) |
| ECU chains | [ECU: hvac-panel](../../ecus/hvac-panel/level-chain.md) |
| ECU chains | [ECU: latch-window-driver](../../ecus/latch-window-driver/level-chain.md) |
| ECU chains | [ECU: lighting-driver](../../ecus/lighting-driver/level-chain.md) |
| ECU chains | [ECU: rain-light-sensor](../../ecus/rain-light-sensor/level-chain.md) |
| ECU chains | [ECU: seat-module](../../ecus/seat-module/level-chain.md) |
| ECU chains | [ECU: vehicle-control-unit](../../ecus/vehicle-control-unit/level-chain.md) |
| ECU chains | [ECU: zone-controller](../../ecus/zone-controller/level-chain.md) |
| V-Model feature chains | [V-Model spec: 001-walk-away-locking](../../specs/001-walk-away-locking/level-chain.md) |
| V-Model feature chains | [V-Model spec: 002-auto-light-control](../../specs/002-auto-light-control/level-chain.md) |
| V-Model feature chains | [V-Model spec: 003-anti-pinch-window](../../specs/003-anti-pinch-window/level-chain.md) |

## Validation

```powershell
node scripts/validate-level-chains.mjs
node scripts/validate-mermaid.mjs
node scripts/check_repo.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-all.ps1 -Quiet
```

All numeric thresholds, ASIL/FTTI values, WCET and memory budgets not backed by a cited source are marked *(illustrative)* or *(assumption)* pending OEM HARA/TARA, timing analysis and calibration. Known cross-document calibration differences are tracked in [REALITY_CHECK_REPORT.md](../../docs/reality-check/REALITY_CHECK_REPORT.md).
