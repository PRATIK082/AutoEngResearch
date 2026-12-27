# SWC-CH-PEDP-PYRO

**Parent ECU:** `ECU-CH-PED-PROT`  
> Canonical package generated from 01d dossier. Source of truth: [ecu-ch-ped-prot.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-ch-ped-prot.md).

### 5.2 `SWC-CH-PEDP-PYRO` — Dual-µC AND Hood Pyro Gate Inside ACU

**Architecture & responsibility.** Executes inside the `SAFETY-ISLAND` dual-µC ACU, sharing the certified safing sensors, two isolated 18 V deployment voltage regulators and 100–200 ms fire-energy capacitors with airbag and belt-tensioner loops [R6]. `R_SafingCheck` verifies independent safing sensor agreement and hood-loop resistance; `R_AndGate` requires main-µC deployment verdict AND safety-µC safing confirmation AND `CH_PEDP_ImpactConf` authenticated AND dual-inverted enable flags; `R_CapMon` supervises capacitor charge and deployment rail.

```mermaid
flowchart TD
  A["Authenticated CH_PEDP_ImpactConf E2E P05 SecOC"] --> B["R_AndGate dual-uC AND"]
  C["Main ACU uC pedestrian verdict"] --> B
  D["Safety uC safing sensor confirmation"] --> B
  E["Dual-inverted enable flags"] --> B
  F["Fire capacitor and 18 V rail"] --> G["R_CapMon"]
  G --> B
  B -- "No" --> H["Safing FETs closed off and B0005 illustrative"]
  B -- "Yes" --> I["External safing FETs open inside ACU"]
  I --> J["Active hood pyro actuator"]
  J --> K["EDR deployment-time capture"]
```

**State machine (hood firing loop supervision).**

```mermaid
stateDiagram-v2
  state "ARMED" as ARMED
  state "LOCKOUT_FAULT" as LOCKOUT_FAULT
  state "CONFIRMING" as CONFIRMING
  state "FIRE_ENABLED" as FIRE_ENABLED
  state "DEPLOYED" as DEPLOYED
  state "SERVICE_RESET" as SERVICE_RESET
  [*] --> ARMED
  ARMED --> CONFIRMING: Authenticated impact confidence above threshold
  ARMED --> LOCKOUT_FAULT: Capacitor squib loop or safing fault
  CONFIRMING --> FIRE_ENABLED: Dual-uC AND and inverted enable valid
  CONFIRMING --> ARMED: Non-pedestrian rejection
  FIRE_ENABLED --> DEPLOYED: External safing FETs open
  DEPLOYED --> SERVICE_RESET: EDR sealed and pyro lockout
  LOCKOUT_FAULT --> SERVICE_RESET: Fault stored and lockout latched
  SERVICE_RESET --> ARMED: Authenticated UDS 0x29 reset and 0x14 clear
```

**Failure modes / DTC / UDS:** capacitor charge fail → `B0002` *(illustrative)*; hood pyro short/open or resistance out of range → `B0001` *(illustrative)*; safing disagreement or inverted-flag correlation → `B0005` *(illustrative)*; market-disabled hood command → `B0010` *(illustrative)*. All pyro diagnostic routines abort if vehicle speed `> 0` or safing not verified [R2].
