// Draft illustrative SysML v2 textual model; not tool-validated.
// Package: BodyUseCases
// Scope: Body domain use cases, actor definitions and requirement trace links.
// Owning domain: Body (book/02-domains/body/)
// Refines: diagrams/README.md; book/02-domains/body/03-functions/ (function pages owned by domain authors)
// Notes: Requirement IDs follow the allocation blocks in docs/SPEC_KIT_V_MODEL_PLAYBOOK.md section 3.1.
//        Ranges such as REQ-BODY-WIN-001..010 refer to the whole allocated block for that function area.
//        Actor definitions are modelled as part definitions referenced through actor usages, per SysML v2 usage.

package BodyUseCases {
    private import ScalarValues::*;

    // ------------------------------------------------------------------
    // Actor definitions
    // ------------------------------------------------------------------

    part def Vehicle;
    part def Driver;
    part def Passenger;
    part def Technician;
    part def ZoneController;
    part def DiagnosticTester;

    // ------------------------------------------------------------------
    // Trace metadata used on each use case
    // ------------------------------------------------------------------

    metadata def RequirementTrace {
        attribute requirementIds : String;
    }

    // ------------------------------------------------------------------
    // Use case definitions
    // ------------------------------------------------------------------

    use case def UnlockVehicle {
        doc /* Requirement trace: REQ-BODY-DOOR-011..030, REQ-BODY-ACC-001..010, REQ-BODY-SYS-017.
             * Driver or passenger requests unlock; the body domain authenticates the key or phone-as-a-key
             * credential and unlocks the doors. Scenario context: SCN-BODY-DOOR-021..030, SCN-BODY-ACC-001..005. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor passenger : Passenger;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-DOOR-011..030, REQ-BODY-ACC-001..010, REQ-BODY-SYS-017";
        }
    }

    use case def WalkAwayLock {
        doc /* Requirement trace: REQ-BODY-DOOR-014, REQ-BODY-SYS-017, REQ-BODY-SYS-020.
             * All key fobs leave the interior detection zone with all doors closed; the BCM locks all doors
             * within the required time (2 s is the Task.md example). Scenario context: SCN-BODY-DOOR-021, SCN-BODY-DOOR-022. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor passenger : Passenger;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-DOOR-014, REQ-BODY-SYS-017, REQ-BODY-SYS-020";
        }
    }

    use case def OpenCloseWindowWithAntiPinch {
        doc /* Requirement trace: REQ-BODY-WIN-001..010, REQ-BODY-SYS-021, REQ-BODY-SYS-027.
             * Driver or passenger opens or closes a window; the door module drives the window motor and
             * stops plus reverses motion when anti-pinch detects an obstruction. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor passenger : Passenger;
        @RequirementTrace {
            requirementIds = "REQ-BODY-WIN-001..010, REQ-BODY-SYS-021, REQ-BODY-SYS-027";
        }
    }

    use case def AdjustSeatWithMemoryRecall {
        doc /* Requirement trace: REQ-BODY-SEAT-004, REQ-BODY-SEAT-005, REQ-BODY-SEAT-012, REQ-BODY-SEAT-013,
             * REQ-BODY-SEAT-014, REQ-BODY-SEAT-016, REQ-BODY-SEAT-023.
             * Driver recalls a stored seat profile; the seat module moves the axes and stops on obstruction,
             * inhibit condition or cancellation. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor passenger : Passenger;
        @RequirementTrace {
            requirementIds = "REQ-BODY-SEAT-004, REQ-BODY-SEAT-005, REQ-BODY-SEAT-012, REQ-BODY-SEAT-013, REQ-BODY-SEAT-014, REQ-BODY-SEAT-016, REQ-BODY-SEAT-023";
        }
    }

    use case def ActivateExteriorLightingAutomatically {
        doc /* Requirement trace: REQ-BODY-EXT-011, REQ-BODY-EXT-031..045, REQ-BODY-SYS-020, REQ-BODY-SYS-027.
             * Rain/light sensor reports darkness; the BCM requests low beam from the lighting driver within
             * the timing target and monitors lamp faults. Scenario context: SCN-BODY-EXT-012, SCN-BODY-EXT-021..030. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-EXT-011, REQ-BODY-EXT-031..045, REQ-BODY-SYS-020, REQ-BODY-SYS-027";
        }
    }

    use case def ClimatePreconditioning {
        doc /* Requirement trace: REQ-BODY-CLI-001..010, REQ-BODY-SYS-003, REQ-BODY-SYS-020.
             * Driver requests cabin pre-conditioning before departure; the HVAC panel runs bounded
             * pre-conditioning while respecting wake, power and safety constraints. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-CLI-001..010, REQ-BODY-SYS-003, REQ-BODY-SYS-020";
        }
    }

    use case def WiperAutoMode {
        doc /* Requirement trace: REQ-BODY-WIP-001..010, REQ-BODY-SYS-020, REQ-BODY-SYS-022.
             * Driver selects AUTO; the BCM wiper SWC uses the rain/light sensor, supervises the LIN link and
             * selects wipe speed, falling back to a safe mode on sensor loss. Scenario context: SCN-BODY-WIP-001..005. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-WIP-001..010, REQ-BODY-SYS-020, REQ-BODY-SYS-022";
        }
    }

    use case def AlarmArmDisarm {
        doc /* Requirement trace: REQ-BODY-DOOR-011..030, REQ-BODY-ACC-001..010, REQ-BODY-SYS-017.
             * Driver arms or disarms the theft alarm; state changes are authenticated and intrusion events
             * raise alerts through the body domain. */
        subject vehicle : Vehicle;
        actor driver : Driver;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-DOOR-011..030, REQ-BODY-ACC-001..010, REQ-BODY-SYS-017";
        }
    }

    use case def OtaUpdateDoorModule {
        doc /* Requirement trace: REQ-BODY-SYS-030, REQ-BODY-SYS-018, REQ-BODY-SYS-019, REQ-BODY-SYS-029.
             * Zone controller coordinates an authenticated, rollback-capable software update for the door
             * module while the vehicle is in a safe update state. Standards context: UNECE R156, ISO 24089. */
        subject vehicle : Vehicle;
        actor technician : Technician;
        actor zoneController : ZoneController;
        actor diagnosticTester : DiagnosticTester;
        @RequirementTrace {
            requirementIds = "REQ-BODY-SYS-030, REQ-BODY-SYS-018, REQ-BODY-SYS-019, REQ-BODY-SYS-029";
        }
    }

    use case def RunBodyDiagnostics {
        doc /* Requirement trace: REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014, REQ-BODY-SYS-015, REQ-BODY-SYS-017.
             * Technician connects a diagnostic tester; UDS sessions read DTCs, snapshot data and run secured
             * actuator tests on body ECUs. */
        subject vehicle : Vehicle;
        actor technician : Technician;
        actor diagnosticTester : DiagnosticTester;
        actor zoneController : ZoneController;
        @RequirementTrace {
            requirementIds = "REQ-BODY-SYS-012, REQ-BODY-SYS-013, REQ-BODY-SYS-014, REQ-BODY-SYS-015, REQ-BODY-SYS-017";
        }
    }
}
