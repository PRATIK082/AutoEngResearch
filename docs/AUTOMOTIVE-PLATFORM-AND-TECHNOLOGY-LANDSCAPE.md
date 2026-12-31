# Automotive Platform and Technology Landscape

**Baseline date:** 31 December 2026. This is a source-backed orientation map, not a supplier ranking or a universal reference stack.

## 1. Platform selection is deployment-specific

![Automotive compute and platform landscape](../assets/vehicle-platform-landscape.svg)

Modern vehicles may combine low-end MCUs, RTOS-based ECUs, zonal controllers, domain controllers and centralized HPC. Linux, safety-oriented RTOSs, AUTOSAR platforms and shared open-source middleware solve different problems. They are not interchangeable and are frequently combined through partitioning, hypervisors, gateways and defined interfaces.

## 2. Representative software platform families

| Family | Examples | Typical role / selection questions |
|---|---|---|
| AUTOSAR Classic | Classic Platform, MCAL, ECU abstraction, BSW, RTE, application SWCs | Resource-constrained MCU ECUs, deterministic embedded control, standardized BSW/RTE architecture |
| AUTOSAR Adaptive | Adaptive Platform, ara::com and platform functional clusters | High-performance compute, service-oriented applications, POSIX-based runtime, managed execution |
| Open automotive middleware | Eclipse S-CORE, Eclipse SDV projects, Eclipse OpenBSW | Shared software foundations and composable automotive middleware; verify actual module scope and integration status |
| Embedded Linux | Yocto-based distributions, Automotive Grade Linux and vendor distributions | Cockpit, connectivity, HPC and zonal compute; kernel configuration, update, isolation and lifecycle matter |
| Commercial RTOS / hypervisor | QNX SDP/Hypervisor, Green Hills INTEGRITY/Multivisor | Safety/security-oriented real-time and mixed-criticality platforms; confirm product variant, license and certification evidence |
| Open RTOS | Zephyr and other MCU-focused RTOSs | Small embedded devices and connected controllers; target and safety assurance need project-specific assessment |
| Cloud-native automotive | SOAFEE and OCI/container-based development approaches | Reproducible cloud-to-edge development and deployment; real-time and safety constraints still apply |
| Vehicle data models | COVESA Vehicle Signal Specification (VSS) | Normalized names and semantics for vehicle data; map to actual ECU signals and interface contracts |

## 3. Technology and interface families

Keep these categories distinct in the catalogue:

- **MCU/peripheral:** GPIO, SPI, I²C, UART, ADC, PWM, SENT, PSI5, PCIe and USB.
- **In-vehicle networks:** CAN, CAN FD, LIN, Automotive Ethernet and FlexRay where relevant.
- **Service/middleware:** SOME/IP, DDS, ara::com, uProtocol, IPC and shared-memory transport.
- **Diagnostics:** UDS (ISO 14229), DoIP (ISO 13400), OBD/OBD-II and SOVD.
- **Calibration/measurement:** XCP, ASAM MCD-2 MC/A2L, MDF and related ASAM formats.
- **Backend and off-board API:** HTTPS/TLS, HTTP/REST, MQTT, WebSocket, gRPC and event-streaming systems.
- **Security and update:** secure boot, HSM, key management, SecOC, TLS/IPsec, signed software, OTA campaign and rollback.
- **Time synchronisation:** PTP/gPTP, ECU time bases, timestamp and clock-domain management.

A protocol name alone is not an interface specification. Define the payload/schema, units, producer/consumer, addressing, timing, QoS, error semantics, authentication, integrity, compatibility and variant applicability.

## 4. Current source-backed release notes

| Topic | Published baseline / fact | Engineering implication |
|---|---|---|
| AUTOSAR Classic and Adaptive | AUTOSAR announced Release R26-11 on 1 December 2026 | Keep release/version fields in platform records; inspect the relevant platform and specification package rather than assuming one release applies identically to all modules |
| Automotive SPICE | VDA QMC lists Automotive SPICE 4.1, August 2026 | Update process references from older editions only through a reviewed versioned mapping; preserve historical assessment baselines |
| Eclipse S-CORE | Eclipse announced S-CORE 1.0 on 15 December 2026 | Track it as a significant open middleware foundation for high-performance automotive ECUs; assess module scope, target compatibility and project qualification separately |
| COVESA VSS | COVESA lists VSS v4.1 and MPL-2.0 | Use as a vehicle signal data-model reference; record mapping to actual ECU/network signals |
| QNX | QNX describes SDP 8.0 and its automotive software platform | Record exact SDP/Hypervisor/product version, target hardware, safety-related product variant and licensing |
| Green Hills | INTEGRITY and related automotive platforms are published product families | Treat certification statements as product/variant-specific vendor claims requiring scope and certificate evidence |

## 5. Selection scorecard

For each platform candidate, assess:
1. Target hardware/SoC/MCU and supported peripheral/network drivers.
2. Real-time behaviour, execution model and scheduling.
3. Safety concept, certification/qualification evidence and scope.
4. Cybersecurity architecture, vulnerability response and update policy.
5. Middleware/API compatibility and interoperability.
6. Resource, boot, power, thermal and performance constraints.
7. Toolchain, debugging, profiling and CI integration.
8. Licensing, IPR, redistribution and commercial terms.
9. Maintenance, release cadence, community/vendor support and longevity.
10. Integration effort, portability, supplier lock-in and evidence quality.

No single score should hide hard constraints. A licensing incompatibility, unsupported target or missing safety evidence may disqualify a candidate irrespective of feature count.

## 6. Authoritative starting references

- AUTOSAR Release R26-11: https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available
- AUTOSAR Classic Platform: https://www.autosar.org/standards/classic-platform
- AUTOSAR Adaptive Platform: https://www.autosar.org/standards/adaptive-platform
- Automotive SPICE publications (VDA QMC): https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/
- Eclipse S-CORE: https://eclipse.dev/score/
- Eclipse S-CORE 1.0 announcement: https://newsroom.eclipse.org/news/announcements/automotive-industry-delivers-landmark-open-source-software-platform-eclipse-s
- COVESA Vehicle Signal Specification: https://covesa.global/project/vehicle-signal-specification/
- ASAM standards: https://www.asam.net/standards
- QNX automotive: https://qnx.software/en/industries/automotive
- QNX SDP 8.0: https://qnx.software/en/software/products-and-solutions/qnx-software-development-platform
- Green Hills INTEGRITY: https://ghs.com/products/rtos/integrity.html
- SOAFEE: https://www.soafee.io/about-soafee/

**Source discipline:** web pages can change. Each catalogue entry should store the access date, product/standard edition and exact source used. Vendor certification statements must be scoped to the specific product/version and must not be generalized to a vehicle system.
