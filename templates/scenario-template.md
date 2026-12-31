# Scenario Template

<!-- templates/scenario-template.md - one record per scenario. -->

```
Scenario ID: SCN-BODY-<FUNC>-NNN
Title: <Short scenario title>
Preconditions: <Vehicle state, power mode, switch position, environmental conditions>
Trigger: <Event or signal change that starts the scenario>
Expected Behavior: <Observable, measurable outcome including timing and telltales>
Fault Injection: <None | injected fault description>
Recovery: <Expected recovery behaviour and DTC / limp-home>
Linked Requirements: REQ-BODY-<FUNC>-NNN, ...
```

## Given / When / Then Form

```
Given <preconditions>
When <trigger>
Then <expected behaviour>
```

Use `Given` / `When` / `Then` bullets for every scenario inside function pages, and keep the explicit `Fault Injection` and `Recovery` fields from the record above.

## Scenario Categories to Cover

| Category | Example |
|---|---|
| Normal operation | Nominal request and response |
| Boundary condition | Threshold edge, rapid repeat request, minimum/maximum temperature or voltage |
| Sensor failure | Stuck, out-of-range, missing message, implausible combination |
| Actuator failure | Open load, short to ground/battery, mechanically blocked |
| Network loss | Bus-off, timeout, gateway loss, partial networking wake |
| Low voltage | Brown-out, cold crank, undervoltage shutdown |
| Sleep / wake | Power mode transition, wake source, quiescent current |
| Diagnostics | DTC set / heal, service 0x22/0x2E/0x31 behaviour |
| Misuse / abuse | User or attacker behaviour outside normal operation |

## Rules

- Scenario IDs are unique and immutable.
- Every scenario links at least one requirement; every requirement links at least one scenario.
- Quantitative expectations need a source or an `(illustrative)` marker.
- Keep each scenario independently executable on bench/HIL/vehicle where possible.
