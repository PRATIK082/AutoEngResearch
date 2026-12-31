# Vehicle Variants and Configuration Architecture

**Status:** Architecture index and authoring contract. Vehicle-specific records and configuration matrices must be added and verified before this layer is treated as a completed variant catalogue.

## Purpose

Define how a vehicle product line is decomposed into managed variants and how variant choices affect features, functions, requirements, ECUs, hardware, software, networks, calibration and verification.

A variant is not only a trim name. It may be the combination of market, model year, body style, powertrain, electrical architecture, option package, regulatory configuration, ECU hardware, software baseline and calibration.

## Required records

| Record | Purpose |
|---|---|
| Variant catalogue | Stable identity, model year, market, body, powertrain, trim/options and lifecycle |
| Variant feature matrix | Feature availability, constraints and dependencies by variant |
| Variant-to-domain allocation | Which domains and functions apply to each variant |
| Variant-to-ECU allocation | ECU presence, hardware variant, software variant and network attachment |
| Variant requirements | Requirements that differ by product configuration or market |
| Variant-to-network view | Topology, bus load, addressing, routing and gateway differences |
| Variant verification | Test configurations and evidence proving each configuration |

## Variant data contract

Every variant record should include:
- Stable variant ID and display name.
- Product family, model year, market/region and regulatory applicability.
- Body style, wheelbase/vehicle class and powertrain/energy configuration.
- Feature/package options, dependencies, exclusions and default states.
- E/E architecture generation, domain/zonal/HPC deployment profile.
- ECU inventory with hardware, software, calibration and bootloader baselines.
- Network topology and interface compatibility.
- Applicable system requirements, scenarios and verification configurations.
- Source, owner, validity period, status and approved baseline.

## Configuration relationships

Use explicit typed relationships:
- `variant_includes_feature`
- `variant_excludes_feature`
- `variant_uses_ecu`
- `variant_uses_hardware`
- `variant_uses_software_baseline`
- `variant_uses_network_topology`
- `variant_applicability`
- `verified_by_configuration`

Avoid hidden applicability in prose. If a requirement applies only to selected variants, record the applicability and verification configuration explicitly.

## Authoring sequence

1. Define product family and architecture boundary.
2. Establish the variant ID block and configuration dimensions.
3. Create the variant catalogue and feature matrix.
4. Allocate functions and requirements.
5. Allocate ECU, hardware and software baselines.
6. Capture network, diagnostic and cybersecurity differences.
7. Define test configurations and variant coverage.
8. Review consistency and impact when a variant changes.

## Integration points

- [Engineering Atlas](../../docs/ENGINEERING-ATLAS.md)
- [Requirements traceability](../04-requirements/traceability-matrix.md)
- [Network architecture](../03b-networks/README.md)
- [ECU catalogue](../../ecus/README.md)
- [Lifecycle and traceability](../../docs/END-TO-END-LIFECYCLE-AND-TRACEABILITY.md)

Do not treat illustrative variant examples as production vehicle configurations. Every real-world claim requires a source or an explicit assumption label.
