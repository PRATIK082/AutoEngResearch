# Glossary

Single canonical glossary for the Technical Doc Hub. One `###` heading per term; the heading slug is the anchor.

Source: `research/artefacts/glossary.md` - the full table recovered from commit `7eff336` (the current file is truncated and its footer count is stale), plus newer terms still readable in the current file. The source file is left untouched.

`TODO(author)`: expand entries beyond the one-line source definition and assign canonical docs.

### A/B (dual-bank) update
**One-liner (max 25 words, used as tooltip):** Firmware update scheme keeping two copies (active/standby) for safe rollback; doubles flash usage.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ADAS (Advanced Driver Assistance Systems)
**One-liner (max 25 words, used as tooltip):** Electronic systems that assist the driver with driving and parking functions; software-intensive and safety-relevant.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ADAS scenario validation
**One-liner (max 25 words, used as tooltip):** Validating driver assistance scenarios.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ADS (Automated Driving System)
**One-liner (max 25 words, used as tooltip):** System capable of performing the entire dynamic driving task within an operational design domain; includes perception, planning and control.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Agentic AI
**One-liner (max 25 words, used as tooltip):** AI systems that plan and execute multi-step tasks with tools.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### AI governance
**One-liner (max 25 words, used as tooltip):** Policies and controls for responsible AI use in engineering.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ALM (Application Lifecycle Management)
**One-liner (max 25 words, used as tooltip):** Tools and processes managing requirements, design, code, test and release artifacts across the engineering lifecycle.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Anti-rollback
**One-liner (max 25 words, used as tooltip):** Mechanism preventing downgrade to older (potentially vulnerable) firmware via monotonic counters/fuses.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Architecture consistency
**One-liner (max 25 words, used as tooltip):** Alignment of architecture across teams/suppliers.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ARXML (AUTOSAR XML)
**One-liner (max 25 words, used as tooltip):** XML-based standardized format for describing AUTOSAR systems, ECUs, software components, interfaces and configuration.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ASAM (Association for Standardization of Automation and Measuring Systems)
**One-liner (max 25 words, used as tooltip):** Industry body defining standards for test and measurement (OpenSCENARIO, OpenDRIVE, XCP, etc.).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ASIL (Automotive Safety Integrity Level)
**One-liner (max 25 words, used as tooltip):** Risk classification in ISO 26262 from A (lowest) to D (highest); QM for non-safety-relevant items.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ASIL decomposition
**One-liner (max 25 words, used as tooltip):** TODO(author): shorten - source definition is 27 words.
**Details:** Allocating a higher ASIL requirement to redundant independent lower-ASIL or QM elements whose combination satisfies the original ASIL, subject to justification of independence and freedom from interference.
**Canonical doc:** TODO(author).

### ASPICE (Automotive SPICE)
**One-liner (max 25 words, used as tooltip):** Process assessment model for automotive software development processes (VDA/ISO 15504-derived).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Assumption-driven development
**One-liner (max 25 words, used as tooltip):** Developing based on unstated assumptions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### AUTOSAR (AUTomotive Open System ARchitecture)
**One-liner (max 25 words, used as tooltip):** Standardized automotive software architecture and methodology; Classic Platform for deeply embedded real-time ECUs, Adaptive Platform for HPC/SDV.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### AUTOSAR Adaptive Platform (AP)
**One-liner (max 25 words, used as tooltip):** Service-oriented, POSIX/C++-based platform targeting high-performance and zonal/central compute; still evolving.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### AUTOSAR Classic Platform (CP)
**One-liner (max 25 words, used as tooltip):** Signal-based, static-config, OSEK/VDX-based platform for deeply embedded, hard real-time ECUs; supports up to ASIL-D.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### BCM
**One-liner (max 25 words, used as tooltip):** Body Control Module - Electronic control unit managing body functions (lighting, windows, doors, security, comfort) in motor vehicles.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### BCM (Body Control Module)
**One-liner (max 25 words, used as tooltip):** Body-domain ECU handling lighting, locks, windows, wipers and load control; consolidation target in zonal architectures.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Binding time
**One-liner (max 25 words, used as tooltip):** Point in the lifecycle at which a variant or configuration decision is fixed (system design, code generation, pre-compile, link, post-build).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Board Support Package (BSP)
**One-liner (max 25 words, used as tooltip):** Software layer providing hardware abstraction and initialization for a specific board/SoC.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Bootloader
**One-liner (max 25 words, used as tooltip):** Software responsible for starting the ECU and (often) performing firmware updates; usually outside AUTOSAR scope.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Bootloader validation
**One-liner (max 25 words, used as tooltip):** Verifying bootloader functionality.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Boundary testing
**One-liner (max 25 words, used as tooltip):** Testing at input boundaries.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Brick / bricking
**One-liner (max 25 words, used as tooltip):** ECU rendered non-functional (unbootable) due to corrupt firmware or interrupted programming.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### BSW (Basic Software)
**One-liner (max 25 words, used as tooltip):** AUTOSAR layered software (services, ECU abstraction, MCAL) below the RTE.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Bus factor
**One-liner (max 25 words, used as tooltip):** Risk that critical knowledge is held by a single individual whose departure would block work.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### CAN (Controller Area Network)
**One-liner (max 25 words, used as tooltip):** Multi-master serial bus standard (ISO 11898) widely used in vehicles; CAN FD increases bandwidth.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### CAN FD
**One-liner (max 25 words, used as tooltip):** Flexible Data-rate variant of CAN with higher throughput.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### CAN-TP (ISO 15765-2)
**One-liner (max 25 words, used as tooltip):** Transport protocol for segmented messages over CAN.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Centralised computing
**One-liner (max 25 words, used as tooltip):** Vehicle architecture consolidating functions onto a few high-performance computers instead of many distributed ECUs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Change Control Board (CCB)
**One-liner (max 25 words, used as tooltip):** Governance body reviewing and approving engineering changes.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Change management
**One-liner (max 25 words, used as tooltip):** Controlling engineering changes.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Change-impact analysis
**One-liner (max 25 words, used as tooltip):** Determining effects of a change across artifacts.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### CI/CD (Continuous Integration/Continuous Deployment)
**One-liner (max 25 words, used as tooltip):** Automated build, test and (in automotive, limited) deployment pipelines.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Classic-to-Adaptive migration
**One-liner (max 25 words, used as tooltip):** Redesign of communication from signals to services and revalidation; not a simple recompile.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Climate chamber
**One-liner (max 25 words, used as tooltip):** Environmental testing facility.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Cloud-based HIL
**One-liner (max 25 words, used as tooltip):** HIL executed in cloud; latency/compliance challenges.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Code coverage
**One-liner (max 25 words, used as tooltip):** Measure of which code elements are exercised by tests (statement, branch, MC/DC).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Compliance overhead
**One-liner (max 25 words, used as tooltip):** Administrative effort for standards/regulation evidence beyond the underlying safety engineering.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Component testing
**One-liner (max 25 words, used as tooltip):** Testing integrated components.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Configuration baseline
**One-liner (max 25 words, used as tooltip):** Approved configuration state for release.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Configuration baselines
**One-liner (max 25 words, used as tooltip):** Approved configuration states.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Configuration drift
**One-liner (max 25 words, used as tooltip):** Divergence of configuration data (e.g., ARXML) between tools/teams over time.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Cybersecurity (ISO/SAE 21434)
**One-liner (max 25 words, used as tooltip):** Standard for automotive cybersecurity engineering; includes TARA and secure development.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### DDS (Data Distribution Service)
**One-liner (max 25 words, used as tooltip):** Data-centric publish/subscribe middleware with rich QoS; used in Adaptive and robotics.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Defect analysis
**One-liner (max 25 words, used as tooltip):** Analyzing defects to find root causes.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Dependent-failure analysis (DFA)
**One-liner (max 25 words, used as tooltip):** Analysis of cascading and common-cause failures that could defeat independence claims between redundant elements or partitions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Digital thread
**One-liner (max 25 words, used as tooltip):** End-to-end data connectivity.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Digital twin
**One-liner (max 25 words, used as tooltip):** Virtual representation of a physical system used for simulation, validation and monitoring.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### DoIP (Diagnostics over IP, ISO 13400)
**One-liner (max 25 words, used as tooltip):** Diagnostic communication over IP/Ethernet.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Domain controller
**One-liner (max 25 words, used as tooltip):** ECU consolidating functions of a vehicle domain (e.g., ADAS, body, powertrain).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Durability
**One-liner (max 25 words, used as tooltip):** Long-term reliability testing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Durability testing
**One-liner (max 25 words, used as tooltip):** Long-term wear and stress testing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### E/E architecture
**One-liner (max 25 words, used as tooltip):** Electrical/Electronic architecture - The overall computational and communication structure of the vehicle, including ECUs, networks, buses, and software domains.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ECU (Electronic Control Unit)
**One-liner (max 25 words, used as tooltip):** Embedded computer controlling a vehicle subsystem.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ECU flashing
**One-liner (max 25 words, used as tooltip):** Programming ECU software.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Edge AI
**One-liner (max 25 words, used as tooltip):** AI inference running on-vehicle on ECUs/SoCs rather than in cloud data centres.
**Details:** Running trained AI models (inference) directly on vehicle compute — ECUs, SoCs or HPC platforms in the vehicle — instead of sending data to cloud data centres, so perception, planning and control can run locally and in real time. Tier-1 silicon platforms such as Thor and Ride Pilot publish headline compute specifications, but those figures are vendor claims only; independent real-time, thermal and freedom-from-interference (FFI) evidence for sustained on-vehicle inference is absent from the research record, and mixed-criticality timing/thermal behaviour on shared accelerators remains an open problem.
**Canonical doc:** [part5_ch32_physical_ai.md](../book/part5_ch32_physical_ai.md).

### EEPROM/Flash/SRAM/DRAM
**One-liner (max 25 words, used as tooltip):** Non-volatile and volatile memory technologies used in ECUs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### EMC/EMI
**One-liner (max 25 words, used as tooltip):** Electromagnetic compatibility/interference.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### End-of-line testing
**One-liner (max 25 words, used as tooltip):** Manufacturing tests performed on assembled vehicles/ECUs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### End-to-end (E2E) protection
**One-liner (max 25 words, used as tooltip):** AUTOSAR library-based protection of data exchange (CRC, sequence counters) allowing the receiver to detect corruption, loss, repetition or delay.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Engineering data management
**One-liner (max 25 words, used as tooltip):** Management of configuration artifacts such as ARXML, DBC, system descriptions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Engineering knowledge graph
**One-liner (max 25 words, used as tooltip):** Graph representation of engineering entities and relationships.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Environmental validation
**One-liner (max 25 words, used as tooltip):** Testing under climate, vibration, EMC conditions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Explainability (XAI)
**One-liner (max 25 words, used as tooltip):** Ability to understand and justify AI outputs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Fault injection
**One-liner (max 25 words, used as tooltip):** Deliberately injecting faults to test robustness.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Field monitoring
**One-liner (max 25 words, used as tooltip):** Monitoring deployed vehicles.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Fine-tuning
**One-liner (max 25 words, used as tooltip):** Adapting a pre-trained model to a specific domain.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Flaky test
**One-liner (max 25 words, used as tooltip):** Test that passes/fails non-deterministically.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Flash endurance
**One-liner (max 25 words, used as tooltip):** Number of erase/write cycles a flash cell can sustain before failure.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Flash programming (UDS)
**One-liner (max 25 words, used as tooltip):** ECU reprogramming via ISO 14229 diagnostic services (0x34/0x36/0x37/0x31).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Fleet validation
**One-liner (max 25 words, used as tooltip):** Validation using vehicle fleets.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### FMEDA (Failure Modes, Effects and Diagnostic Analysis)
**One-liner (max 25 words, used as tooltip):** Quantitative hardware safety analysis under ISO 26262.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### FMI (Functional Mock-up Interface)
**One-liner (max 25 words, used as tooltip):** Standard for model exchange and co-simulation.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### FOTA (Firmware Over-The-Air)
**One-liner (max 25 words, used as tooltip):** Wireless update of ECU firmware.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Freedom from Interference (FFI)
**One-liner (max 25 words, used as tooltip):** ISO 26262 property ensuring faults in one component do not affect safety of another.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Functional safety
**One-liner (max 25 words, used as tooltip):** Absence of unreasonable risk due to hazards from malfunctioning E/E systems (ISO 26262).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### G6-11 wave taxonomy
**One-liner (max 25 words, used as tooltip):** G6–G11 wave-based classification - Wave-based problem classification across G6 (Semiconductor CDD→BCM/PMIC/Zonal), G7 (Zonal mixed-criticality), G8 (Middleware), G9 (Testing), G10 (Compliance), G11 (Lifecycle).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Gateway
**One-liner (max 25 words, used as tooltip):** ECU translating and routing messages between networks (e.g., CAN to Ethernet).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Glue work
**One-liner (max 25 words, used as tooltip):** Manual data transformation between tools (spreadsheets/scripts).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### gPTP (generalized Precision Time Protocol)
**One-liner (max 25 words, used as tooltip):** Time-synchronisation protocol (IEEE 802.1AS) distributing a common time base over Ethernet/TSN for deterministic communication, fusion timestamps and logging.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Hallucination
**One-liner (max 25 words, used as tooltip):** LLM generating plausible but incorrect content.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HARA (Hazard Analysis and Risk Assessment)
**One-liner (max 25 words, used as tooltip):** ISO 26262 process identifying hazards and deriving safety goals.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HIL (Hardware-in-the-Loop)
**One-liner (max 25 words, used as tooltip):** Testing real hardware against a simulated environment in real time.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HIL farm
**One-liner (max 25 words, used as tooltip):** Cluster of HIL benches for parallel testing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Homologation
**One-liner (max 25 words, used as tooltip):** Regulatory approval of a vehicle for sale in a market.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Homologation/regulatory compliance
**One-liner (max 25 words, used as tooltip):** Meeting legal requirements for vehicle sale.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HPC (High-Performance Computing)
**One-liner (max 25 words, used as tooltip):** Powerful vehicle computer for ADAS/infotainment/central compute.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HPC (High-Performance Computing) platform
**One-liner (max 25 words, used as tooltip):** Central vehicle computer consolidating functions of several domains on a shared SoC, typically using virtualization and service-oriented middleware.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HSM (Hardware Security Module)
**One-liner (max 25 words, used as tooltip):** Secure hardware for cryptographic keys and operations.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### HUD (Head-Up Display)
**One-liner (max 25 words, used as tooltip):** Display projecting information into the driver's field of view; treated as a safety actuator when consolidating cluster/HUD functions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Hypervisor
**One-liner (max 25 words, used as tooltip):** Software virtualizing hardware to run multiple OSs/ECUs on one SoC.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ICD (Interface Control Document)
**One-liner (max 25 words, used as tooltip):** Document defining interfaces between components/systems.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Integration testing
**One-liner (max 25 words, used as tooltip):** Combining components/ECUs and verifying their interaction.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Interface governance
**One-liner (max 25 words, used as tooltip):** Authority and process for interface definitions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Interoperability
**One-liner (max 25 words, used as tooltip):** Ability of tools/systems to exchange and use information.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### IP protection
**One-liner (max 25 words, used as tooltip):** Safeguarding intellectual property in AI/data workflows.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Jitter
**One-liner (max 25 words, used as tooltip):** Variation in latency or timing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Knowledge silo
**One-liner (max 25 words, used as tooltip):** Information held by a subset of people, limiting sharing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Latency
**One-liner (max 25 words, used as tooltip):** Time delay in communication or processing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### LLM (Large Language Model)
**One-liner (max 25 words, used as tooltip):** AI model generating/understanding text; used as engineering assistant.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Lockstep execution
**One-liner (max 25 words, used as tooltip):** Redundant dual-core execution with cycle-level comparison to detect random hardware faults; used in MCUs targeting ASIL-C/D.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Manufacturing end-of-line
**One-liner (max 25 words, used as tooltip):** Final tests during production.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### MBSE (Model-Based Systems Engineering)
**One-liner (max 25 words, used as tooltip):** Use of models as primary artifacts for system engineering.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### MC/DC (Modified Condition/Decision Coverage)
**One-liner (max 25 words, used as tooltip):** Structural coverage criterion required for high-ASIL software.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### MCAL (Microcontroller Abstraction Layer)
**One-liner (max 25 words, used as tooltip):** Lowest AUTOSAR software layer abstracting MCU hardware.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Middleware
**One-liner (max 25 words, used as tooltip):** Software layer between OS and applications handling communication/services.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### MIL (Model-in-the-Loop)
**One-liner (max 25 words, used as tooltip):** Testing control algorithms against plant models.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Mixed-criticality
**One-liner (max 25 words, used as tooltip):** Coexistence of functions with different safety/criticality levels on shared resources.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### MLOps
**One-liner (max 25 words, used as tooltip):** Practices for deploying and maintaining ML models.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Model-based development (MBD)
**One-liner (max 25 words, used as tooltip):** Development using executable models (e.g., Simulink) to generate code.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Multicore
**One-liner (max 25 words, used as tooltip):** Processor with multiple cores; requires partitioning and synchronization.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Mutation testing
**One-liner (max 25 words, used as tooltip):** Introducing faults to evaluate test effectiveness.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### NDA (Non-Disclosure Agreement)
**One-liner (max 25 words, used as tooltip):** Contract restricting information sharing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Negative testing
**One-liner (max 25 words, used as tooltip):** Testing invalid inputs and error conditions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Nondeterminism
**One-liner (max 25 words, used as tooltip):** Behavior varying between runs under same inputs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### ODD (Operational Design Domain)
**One-liner (max 25 words, used as tooltip):** Conditions under which an automated driving system is designed to operate.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Onboarding
**One-liner (max 25 words, used as tooltip):** Process of bringing new engineers to productivity.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Open-source AUTOSAR tooling
**One-liner (max 25 words, used as tooltip):** Community tools for AUTOSAR (often incomplete/unsupported).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### OS-Application (AUTOSAR OS-Application)
**One-liner (max 25 words, used as tooltip):** Classic AUTOSAR OS object grouping tasks, ISRs and alarms with memory-partitioning properties (trusted vs non-trusted) and defined restart behaviour.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### OSEK/VDX
**One-liner (max 25 words, used as tooltip):** Real-time operating system standard underlying AUTOSAR Classic OS.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### OSS (Open-Source Software)
**One-liner (max 25 words, used as tooltip):** Software with publicly available source code.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### OTA (Over-The-Air)
**One-liner (max 25 words, used as tooltip):** Wireless delivery of software updates to vehicles.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### OTA deployment
**One-liner (max 25 words, used as tooltip):** Delivering updates over the air.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Performance testing
**One-liner (max 25 words, used as tooltip):** Testing timing, throughput, resource usage.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Physical AI
**One-liner (max 25 words, used as tooltip):** AI interacting with physical world (robotics/vehicles).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### PIL (Processor-in-the-Loop)
**One-liner (max 25 words, used as tooltip):** Testing compiled code on target processor or emulator.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Platform debt
**One-liner (max 25 words, used as tooltip):** Accumulated cost/complexity from platform choices and extensions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### PLM (Product Lifecycle Management)
**One-liner (max 25 words, used as tooltip):** Management of product data across lifecycle (distinct from engineering semantics).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### PMIC
**One-liner (max 25 words, used as tooltip):** Power Management Integrated Circuit - Integrated circuit for power management, voltage regulation, power distribution, and power sequencing in automotive ECUs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Post-production maintenance
**One-liner (max 25 words, used as tooltip):** Ongoing software maintenance after release.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Production programming
**One-liner (max 25 words, used as tooltip):** Programming ECUs during manufacturing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Proving ground
**One-liner (max 25 words, used as tooltip):** Physical test track for vehicle validation.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### QoS (Quality of Service)
**One-liner (max 25 words, used as tooltip):** Communication performance guarantees (bandwidth, latency, reliability).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### RAG (Retrieval-Augmented Generation)
**One-liner (max 25 words, used as tooltip):** LLM technique grounding answers in retrieved documents.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Rapid HIL
**One-liner (max 25 words, used as tooltip):** Quickly deployable HIL solution (IPG).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Real-time
**One-liner (max 25 words, used as tooltip):** System must respond within defined time constraints.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Real-world scenario coverage
**One-liner (max 25 words, used as tooltip):** Coverage of actual driving scenarios.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Recall management
**One-liner (max 25 words, used as tooltip):** Managing safety recalls.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Recovery mode
**One-liner (max 25 words, used as tooltip):** Bootloader fallback path allowing re-flashing of a bricked ECU via debug/serial interface.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Regression testing
**One-liner (max 25 words, used as tooltip):** Re-running tests after changes to detect regressions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Release management
**One-liner (max 25 words, used as tooltip):** Process of approving and distributing software releases.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Requirements engineering
**One-liner (max 25 words, used as tooltip):** Elicitation, analysis, specification and management of requirements.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Requirements traceability
**One-liner (max 25 words, used as tooltip):** Links between requirements and downstream artifacts (design, code, tests).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Risk-based testing
**One-liner (max 25 words, used as tooltip):** Testing focused on highest-risk areas.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Road testing
**One-liner (max 25 words, used as tooltip):** On-road validation.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Robustness testing
**One-liner (max 25 words, used as tooltip):** Testing system behavior under stress/faults.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### RTE (Runtime Environment)
**One-liner (max 25 words, used as tooltip):** AUTOSAR middleware layer between application SWCs and BSW.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Safety case
**One-liner (max 25 words, used as tooltip):** Structured argument and evidence that a system is acceptably safe.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SBOM (Software Bill of Materials)
**One-liner (max 25 words, used as tooltip):** Inventory of software components and dependencies.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Scenario completeness
**One-liner (max 25 words, used as tooltip):** Degree to which test scenarios cover ODD and hazards.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Scenario-based testing
**One-liner (max 25 words, used as tooltip):** Testing against defined scenarios (OpenSCENARIO) for ADAS/ADS.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SDV (Software-Defined Vehicle)
**One-liner (max 25 words, used as tooltip):** Vehicle whose features are primarily defined and updated by software.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Secure boot
**One-liner (max 25 words, used as tooltip):** Boot process verifying cryptographic signatures of each software layer (ROM -> bootloader -> application).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Semiconductor CDD
**One-liner (max 25 words, used as tooltip):** Compact Design Structure/Description - The compact design structure specifying semiconductor functional blocks, I/O matrices, and integration boundaries for BCM/PMIC/Zonal integration.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Semiconductor roadmap
**One-liner (max 25 words, used as tooltip):** Semiconductor product evolution plan - Planned sequence of semiconductor product generations, process nodes, and feature roadmaps impacting vehicle E/E design.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SEooC (Safety Element out of Context)
**One-liner (max 25 words, used as tooltip):** Safety component developed for reuse in multiple systems.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Shift-left
**One-liner (max 25 words, used as tooltip):** Moving testing/validation earlier in the lifecycle.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SIL (Software-in-the-Loop)
**One-liner (max 25 words, used as tooltip):** Testing software (often host-compiled) against simulated environment.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Simulation nondeterminism
**One-liner (max 25 words, used as tooltip):** Variation in simulation results across runs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SoC (System on Chip)
**One-liner (max 25 words, used as tooltip):** Integrated circuit combining CPU/GPU/NPU and peripherals.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Software component (SWC)
**One-liner (max 25 words, used as tooltip):** AUTOSAR application-level software unit.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Software release approval
**One-liner (max 25 words, used as tooltip):** Approving software for release.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Software versioning
**One-liner (max 25 words, used as tooltip):** Tracking software versions.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SOME/IP
**One-liner (max 25 words, used as tooltip):** Automotive middleware protocol for service-oriented communication over IP.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SOME/IP (Scalable service-Oriented MiddlewarE over IP)
**One-liner (max 25 words, used as tooltip):** AUTOSAR service-oriented middleware protocol for discovery, subscription and data exchange over Ethernet.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SOME/IP-SD
**One-liner (max 25 words, used as tooltip):** Service discovery protocol for SOME/IP.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### SOTIF (Safety of the Intended Functionality, ISO 21448)
**One-liner (max 25 words, used as tooltip):** Safety of system behavior in absence of faults, including unknown unsafe scenarios.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Space partitioning
**One-liner (max 25 words, used as tooltip):** Memory isolation between partitions so that one partition cannot access or corrupt another partition's address space.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Spinlock
**One-liner (max 25 words, used as tooltip):** Multicore synchronisation primitive using busy-waiting; misordered acquisition across cores causes deadlock and timing interference.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Static analysis
**One-liner (max 25 words, used as tooltip):** Analyzing code without execution (MISRA/CERT checks).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Stress testing
**One-liner (max 25 words, used as tooltip):** Testing beyond normal operating limits.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Supplier tiers (Tier-1/Tier-2)
**One-liner (max 25 words, used as tooltip):** Supplier hierarchy in automotive supply chain.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### System engineering
**One-liner (max 25 words, used as tooltip):** Interdisciplinary engineering of systems over their life cycles.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### System testing
**One-liner (max 25 words, used as tooltip):** Testing complete system.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Systems visibility
**One-liner (max 25 words, used as tooltip):** Understanding system-level dependencies.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### TARA (Threat Analysis and Risk Assessment)
**One-liner (max 25 words, used as tooltip):** Cybersecurity process under ISO/SAE 21434.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Task (AUTOSAR OS)
**One-liner (max 25 words, used as tooltip):** Schedulable unit in OSEK-based OS.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### TC (Test case)
**One-liner (max 25 words, used as tooltip):** Set of inputs, execution conditions and expected results.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### TDM (Test Data Management)
**One-liner (max 25 words, used as tooltip):** Versioning and correlation of test data/artifacts across XiL levels.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Technical debt
**One-liner (max 25 words, used as tooltip):** Cost of rework caused by suboptimal design/implementation.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Telematics
**One-liner (max 25 words, used as tooltip):** Vehicle connectivity and data services.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Telltale
**One-liner (max 25 words, used as tooltip):** Safety-relevant dashboard indicator (e.g. brake, airbag, seat-belt per FMVSS 101 / UN R121 families) subject to ASIL-B display-integrity and rendering-deadline requirements.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Test fleet management
**One-liner (max 25 words, used as tooltip):** Managing vehicles used for validation campaigns.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Test oracle
**One-liner (max 25 words, used as tooltip):** Mechanism determining expected test outcomes.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Test prioritization
**One-liner (max 25 words, used as tooltip):** Selecting/ordering tests by risk/value.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Test track
**One-liner (max 25 words, used as tooltip):** Controlled environment testing.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Time partitioning
**One-liner (max 25 words, used as tooltip):** Guaranteeing each partition a bounded share of execution time (schedule slots, budgets) so that overrun in one partition cannot starve another.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Timing analysis
**One-liner (max 25 words, used as tooltip):** Determining whether software meets timing constraints (WCET, schedulability).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Toolchain
**One-liner (max 25 words, used as tooltip):** Set of tools used to develop, build, test and release software.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Torque monitoring
**One-liner (max 25 words, used as tooltip):** ASIL-C/D powertrain safety monitor comparing demanded versus actual torque and triggering safe states on deviation, interacting with OBD.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Traceability (vertical/horizontal)
**One-liner (max 25 words, used as tooltip):** Vertical: requirements to tests; horizontal: across XiL levels.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### TSN (Time-Sensitive Networking)
**One-liner (max 25 words, used as tooltip):** Ethernet standards providing deterministic, low-latency communication.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Type approval
**One-liner (max 25 words, used as tooltip):** Regulatory certification that a vehicle meets standards.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### UDS (Unified Diagnostic Services, ISO 14229)
**One-liner (max 25 words, used as tooltip):** Diagnostic protocol for ECUs.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### UNECE R155
**One-liner (max 25 words, used as tooltip):** Regulation on cybersecurity management systems (CSMS).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### UNECE R156
**One-liner (max 25 words, used as tooltip):** Regulation on software update management systems (SUMS).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Unit testing
**One-liner (max 25 words, used as tooltip):** Testing individual software units.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Variant explosion
**One-liner (max 25 words, used as tooltip):** Combinatorial growth of product variants.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Variant management
**One-liner (max 25 words, used as tooltip):** Handling product variants (hardware, software, region, regulation).
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### vCPU/pCPU pinning
**One-liner (max 25 words, used as tooltip):** Binding virtual CPUs to physical cores to bound interference and obtain analysable timing for mixed-criticality guests.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### vECU (virtual ECU)
**One-liner (max 25 words, used as tooltip):** Software emulation of an ECU for SIL testing; levels 0-4.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Vehicle testing
**One-liner (max 25 words, used as tooltip):** Testing on full vehicles.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Vehicle-in-the-Loop (VIL)
**One-liner (max 25 words, used as tooltip):** Testing with a real vehicle in a virtual environment.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Virtualization
**One-liner (max 25 words, used as tooltip):** Running multiple isolated environments on shared hardware.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### V-model
**One-liner (max 25 words, used as tooltip):** Development process with verification/validation paired to design stages.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Warranty management
**One-liner (max 25 words, used as tooltip):** Handling warranty claims.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Warranty/recall
**One-liner (max 25 words, used as tooltip):** Post-sale defect remediation.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### WCET (Worst-Case Execution Time)
**One-liner (max 25 words, used as tooltip):** Maximum time a task can take to execute.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### XiL (X-in-the-Loop)
**One-liner (max 25 words, used as tooltip):** Umbrella for MIL/SIL/PIL/HIL/VIL.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Zonal architecture
**One-liner (max 25 words, used as tooltip):** Vehicle architecture organized by physical zones with zonal controllers.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

### Zonal E/E architecture
**One-liner (max 25 words, used as tooltip):** Vehicle architecture grouping I/O, power distribution and compute into a few zonal controllers connected by high-speed backbone to central compute.
**Details:** TODO(author): expand beyond the source definition.
**Canonical doc:** TODO(author).

*Total terms: 214.*
