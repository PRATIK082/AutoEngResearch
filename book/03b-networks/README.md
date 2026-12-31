# Vehicle Network and Communication Architecture

**Status:** Architecture index and authoring contract. A complete topology catalogue, per-variant network records and allocated signal/service mappings remain future content until their records are committed and reviewed.

## Purpose

Describe how ECUs, sensors, actuators, domain/zonal controllers and central compute communicate. Network architecture must connect physical media, data-link/network transport, service/API semantics, routing, diagnostics, security and timing budgets.

## Network layers to distinguish

| Concern | Examples | Required design records |
|---|---|---|
| Local peripheral | GPIO, SPI, I²C, UART, ADC, PWM, SENT, PSI5 | Electrical limits, driver, timing, diagnostics and pin mapping |
| Vehicle bus | CAN, CAN FD, LIN, Automotive Ethernet, FlexRay where applicable | Topology, frame/message, schedule, bus load, addressing and gateway |
| Service communication | SOME/IP, DDS, ara::com, uProtocol, IPC/shared memory | Service contract, discovery, events/methods, QoS, timeout and compatibility |
| Diagnostics | UDS, DoIP, OBD, SOVD | Diagnostic addressing, sessions, security access, timing and routing |
| Backend/off-board | HTTPS/TLS, HTTP/REST, MQTT, WebSocket, gRPC | API schema, identity, privacy, availability and trust boundary |
| Time synchronisation | PTP/gPTP and system time services | Clock domains, sync accuracy, timestamps, drift and recovery |

A protocol name is not a network design. Every interface must define its layer, topology, producer/consumer, payload semantics, timing and fault behaviour.

## Required architecture views

1. Physical network topology and ECU attachment.
2. Logical signal/service communication graph.
3. Gateway routing and firewall/security-zone rules.
4. Signal-to-service/message/frame mapping.
5. Bandwidth, latency, jitter, scheduling and burst budgets.
6. Time synchronisation and timestamp semantics.
7. Power-mode, wake-up and network-management behaviour.
8. Diagnostic communication paths and addressing.
9. Fault containment, bus-off, link loss and degraded operation.
10. Variant-specific network applicability and verification.

## Network record contract

Each topology/interface record should include stable ID, purpose, applicable variants, physical medium, protocol/profile/version, nodes, endpoints, producer/consumer, payload/schema, units, cycle/event timing, bandwidth/QoS, addressing, routing path, time base, security controls, fault handling, source and verification evidence.

## Engineering rules

- Separate wire/media, network/transport, middleware/service and application semantics.
- Avoid assuming CAN, LIN, Ethernet and service APIs provide equivalent properties.
- Record network load and worst-case constraints; average bandwidth alone is insufficient.
- Specify gateway routing and access policy explicitly.
- Link every signal/service to owning ECU/SWC, requirement and verification evidence.
- Mark example values as illustrative until measured or sourced.
- Record vehicle variant and software-version applicability.

## Technology references

See the [platform and technology landscape](../../docs/AUTOMOTIVE-PLATFORM-AND-TECHNOLOGY-LANDSCAPE.md) for a source-backed overview of protocol and platform families. Use applicable official specifications and licensed standard documents for detailed engineering; this repository does not reproduce normative standards text.

## Integration points

- [Vehicle variants](../01b-vehicle-variants/README.md)
- [Vehicle E/E architecture](../01-vehicle-ee-architecture/README.md)
- [Requirements traceability](../04-requirements/traceability-matrix.md)
- [Engineering Atlas](../../docs/ENGINEERING-ATLAS.md)
- [ECU/SWC catalogue](../../ecus/README.md)
