# Controlled tag list

Rules: lowercase, kebab-case, hierarchy with `/`. Check this list before adding a tag; never create a near-duplicate (`can-bus` vs `can`). A new tag is added here with a one-line definition first. Each document uses 3-8 tags and exactly one layer.

## Layers (exactly one per document, used as `layer:`)

| Layer | Definition |
|---|---|
| hardware | Silicon, ECU hardware, sensors, actuators, board-level topics. |
| mcu-mcal | Microcontroller, MCAL drivers and low-level peripheral configuration. |
| bootloader-flash | Boot software, flash programming, memory layout and update entry. |
| os-scheduling | Operating system, tasks, scheduling, timing and partitioning. |
| bsw-services | Classic BSW services such as EcuM, BswM, NvM, watchdog and mode management. |
| bsw-comm | Communication stack: CanIf, PduR, Com, Ethernet stack, SOME/IP binding. |
| bsw-diagnostics | Diagnostic stack: Dcm, Dem, FiM, transport and DTC handling. |
| rte | Runtime Environment, ports, runnables and SWC-to-BSW coupling. |
| swc-application | Application software components and functional logic. |
| adaptive-platform | AUTOSAR Adaptive Platform, POSIX services, UCM and manifests. |
| safety | Functional safety, SOTIF, ASIL and safety argumentation. |
| cybersecurity | Security engineering, threat analysis, crypto and secure communication. |
| build-toolchain | Compilers, build systems, CI/CD, generators and tool qualification. |
| config-arxml | ARXML, ECU configuration, variants and engineering data. |
| test-validation | MIL/SIL/PIL/HIL/vehicle testing, fault injection and verification. |
| process-tooling | Requirements, traceability, release, supplier and organisational process. |
| open-platform | Open-source automotive software platforms, stacks and tooling for next-generation E/E. |

## Topic tags

### Next-generation open automotive software

| Tag | Definition |
|---|---|
| next-gen/overview | Next-generation open automotive software research area and methodology. |
| next-gen/openbsw | Eclipse OpenBSW open-source Classic-automotive basic software platform. |
| next-gen/score | Eclipse S-CORE open-source safety-oriented vehicle software core. |
| next-gen/autosar | Current AUTOSAR Classic/Adaptive status relevant to open stacks. |
| next-gen/automotive-linux | Automotive Linux distributions, kernel and real-time work. |
| next-gen/open-toolchain | Open-source automotive engineering tools and stack components. |
| next-gen/architecture | Synthesis of a next-generation open automotive software architecture. |
| next-gen/gaps | Research gaps and questions for next-generation open stacks. |

### AUTOSAR

| Tag | Definition |
|---|---|
| autosar/classic | AUTOSAR Classic Platform: BSW, RTE, SWC and ECU configuration. |
| autosar/classic/bootloader | Classic bootloader and flash programming, outside the AUTOSAR application scope. |
| autosar/classic/com | Classic communication stack: CanIf, PduR, Com, IpduM. |
| autosar/classic/diagnostics | Classic diagnostic stack: Dcm, Dem and FiM. |
| autosar/classic/memory | NvM and flash memory services. |
| autosar/classic/os | AUTOSAR OS, tasks, alarms and scheduling. |
| autosar/classic/rte | Runtime Environment and SWC-to-BSW ports. |
| autosar/adaptive | AUTOSAR Adaptive Platform: POSIX, services, UCM and manifests. |
| autosar/arxml | ARXML configuration and model data. |

### Communication

| Tag | Definition |
|---|---|
| can | Controller Area Network (Classic CAN). |
| can-fd | CAN with Flexible Data-Rate. |
| lin | Local Interconnect Network. |
| flexray | FlexRay deterministic bus. |
| ethernet | Automotive Ethernet, including TSN. |
| some-ip | SOME/IP service-oriented middleware. |
| doip | Diagnostics over IP (ISO 13400). |

### Diagnostics

| Tag | Definition |
|---|---|
| diagnostics/uds | Unified Diagnostic Services (ISO 14229). |
| diagnostics/obd | On-board diagnostics and emissions. |
| diagnostics/dtc | Diagnostic trouble codes. |
| diagnostics/dem | Diagnostic Event Manager. |
| diagnostics/dcm | Diagnostic Communication Manager. |

### Boot, memory and updates

| Tag | Definition |
|---|---|
| bootloader | Boot software and application handover. |
| flash | Flash programming and memory operations. |
| nvm | Non-volatile memory management. |
| ota | Over-the-air updates. |

### Security

| Tag | Definition |
|---|---|
| security/hsm | Hardware Security Module. |
| security/secoc | Secure Onboard Communication. |
| security/secure-boot | Secure boot chain of trust. |

### Functional safety

| Tag | Definition |
|---|---|
| safety/iso26262 | Functional safety according to ISO 26262. |
| safety/asil | ASIL classification, decomposition and mixed-criticality. |
| safety/sotif | Safety of the intended functionality (ISO 21448). |

### Cybersecurity and automotive regulation

| Tag | Definition |
|---|---|
| cybersecurity/iso21434 | Automotive cybersecurity engineering (ISO/SAE 21434). |
| cybersecurity/unece-r155 | UNECE R155 cybersecurity management system. |
| standards/unece-r156 | UNECE R156 software update management system. |
| standards/iso24089 | Software update engineering (ISO 24089). |
| standards/iso8800 | AI safety for road vehicles (ISO 8800, emerging). |

### Standards and process frameworks

| Tag | Definition |
|---|---|
| aspice | Automotive SPICE process assessment. |

### AI governance

| Tag | Definition |
|---|---|
| ai/governance | AI governance, risk and accountability frameworks. |
| ai/agentic | Agentic and multi-agent engineering systems. |
| ai/automation | AI-assisted engineering automation. |
| ai/validation | AI model validation and verification. |
| regulation/eu-ai-act | EU Artificial Intelligence Act. |

### Copyright and IP

| Tag | Definition |
|---|---|
| ip/copyright | Copyright and reuse restrictions. |
| ip/licensing | Software and dataset licensing. |

### Testing and validation

| Tag | Definition |
|---|---|
| testing/mil | Model-in-the-loop. |
| testing/sil | Software-in-the-loop. |
| testing/pil | Processor-in-the-loop. |
| testing/hil | Hardware-in-the-loop. |
| testing/vehicle | Vehicle and proving-ground testing. |
| testing/fault-injection | Fault injection and negative testing. |

### Architecture

| Tag | Definition |
|---|---|
| architecture/zonal | Zonal E/E architecture. |
| architecture/sdv | Software-defined vehicle. |
| architecture/multicore | Multicore and partitioning. |
| architecture/mixed-criticality | Mixed-criticality and freedom from interference. |
| architecture/hpc | High-performance compute. |

### Vehicle domains

| Tag | Definition |
|---|---|
| domain/adas | ADAS and automated driving. |
| domain/powertrain | Powertrain and EV propulsion. |
| domain/body-comfort | Body and comfort electronics. |
| domain/infotainment | Infotainment, cockpit and IVI. |
| domain/energy-thermal | Energy management, charging and thermal management. |
| domain/cloud-fleet | Cloud, backend and fleet management. |

### Engineering process

| Tag | Definition |
|---|---|
| process/requirements | Requirements engineering. |
| process/traceability | Requirements-to-test traceability. |
| process/toolchain | Engineering toolchain and interoperability. |
| process/integration | Software integration. |
| process/release | Release, manufacturing and maintenance. |
| process/supplier | OEM/Tier-1/Tier-2 supply chain. |
| process/skills | Human skills and competency gaps. |

### Debug

| Tag | Definition |
|---|---|
| debugging | Debugging, tracing and root-cause analysis. |

### Documentation

| Tag | Definition |
|---|---|
| documentation | Index, reference and hub documentation pages. |
