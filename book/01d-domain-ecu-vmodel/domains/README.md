# Domain V-Model Specifications — D1..D8

Each domain document decomposes its canonical ECU inventory from the [153-entry ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) into use cases, the 8 mandatory requirement types, an ASPICE / ISO 26262 / Spec Kit + v-model v0.7.2 chain (`DOM` → `SYS.1` → `SYS.2` → `HWE` → `SWE.1`–`SWE.4` with paired `ATP`/`STP`/`ITP`/`UTP` and `**Status**: Approved` gates), block/flow/sequence/state diagrams, and a reality cross-check against the matching [web evidence report](../web-evidence/README.md).

| Domain | Canonical IDs | Domain V-Model document | Use cases |
|---|---|---|---|
| D1 Powertrain & propulsion | 20 `ECU-PT-*` | [01-powertrain-propulsion.md](./01-powertrain-propulsion.md) | `UC-PT-*` |
| D2 Chassis, braking & dynamics | 22 `ECU-CH-*` | [02-chassis-braking-dynamics.md](./02-chassis-braking-dynamics.md) | `UC-CH-*` |
| D3 ADAS & autonomous driving | 22 `ECU-AD-*` | [03-adas-autonomous-driving.md](./03-adas-autonomous-driving.md) | `UC-AD-*` |
| D4 Body, comfort & lighting | 29 `ECU-BD-*` | [04-body-comfort-lighting.md](./04-body-comfort-lighting.md) | `UC-BD-*` |
| D5 Infotainment, connectivity & HMI | 18 `ECU-IF-*` | [05-infotainment-connectivity-hmi.md](./05-infotainment-connectivity-hmi.md) | `UC-IF-*` |
| D6 Energy, charging & thermal | 16 `ECU-EN-*` | [06-energy-charging-thermal.md](./06-energy-charging-thermal.md) | `UC-EN-*` |
| D7 Zonal gateways & HPC | 6 `ECU-NW-*` + `ECU-ZC-REF` + 4 `ZCU-*` + 3 `HPC-*` | [07-zonal-gateways-and-hpc.md](./07-zonal-gateways-and-hpc.md) | `UC-NW-*` |
| D8 Safety, cyber, OTA & diagnostics | 12 `ECU-SY-*` | [08-safety-cyber-ota-diagnostics.md](./08-safety-cyber-ota-diagnostics.md) | `UC-SY-*` |

## Reading order

1. [Web evidence](../web-evidence/README.md) — primary-source reality check and calibration gaps.
2. Domain V-Model document — stakeholder/domain requirements, use cases, functional and non-functional chains, HWE/SWE decomposition.
3. [ECU dossiers](../ecus/README.md) — per-ECU working concept, multiple SWC designs, DTC/UDS, state machines, and V-Model chains.
4. [Flagship spec sets](../specs/README.md) — cross-domain Spec Kit + v-model feature specifications.

See also: [../README.md](../README.md), [../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md).
