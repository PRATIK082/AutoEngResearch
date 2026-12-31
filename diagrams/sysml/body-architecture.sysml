// Draft illustrative SysML v2 textual model; not tool-validated.
// Package: BodyArchitecture
// Scope: Body domain logical architecture - ECUs, sensors, actuators, ports, interfaces and signal flows.
// Owning domain: Body (book/02-domains/body/)
// Refines: diagrams/README.md (diagram catalogue); book/01-vehicle-ee-architecture/README.md (vehicle context)
// Notes: Signal names are engineering-draft abstractions, not AUTOSAR ARXML, DBC or LDF definitions.
//        Direction convention: OutPort sends, InPort receives. Fault status flows from devices to Bcm and from Bcm to ZoneController.

package BodyArchitecture {
    private import ScalarValues::*;

    // ------------------------------------------------------------------
    // Enumerations used by body commands
    // ------------------------------------------------------------------

    enum def LightingMode {
        enum off;
        enum position;
        enum lowBeam;
        enum highBeam;
        enum auto;
    }

    enum def DoorLockState {
        enum locked;
        enum unlocked;
        enum doubleLocked;
    }

    enum def ClimateMode {
        enum off;
        enum auto;
        enum defrost;
        enum precondition;
    }

    // ------------------------------------------------------------------
    // Item definitions: signals exchanged across body interfaces
    // ------------------------------------------------------------------

    item def LightingCommand {
        attribute commandId : String;
        attribute mode : LightingMode;
        attribute source : String;
        attribute requestTimeMs : Integer;
    }

    item def DoorCommand {
        attribute commandId : String;
        attribute lockState : DoorLockState;
        attribute doorId : Integer;
        attribute source : String;
        attribute requestTimeMs : Integer;
    }

    item def WindowCommand {
        attribute commandId : String;
        attribute targetPositionPercent : Real;
        attribute antiPinchEnabled : Boolean;
        attribute source : String;
    }

    item def SeatCommand {
        attribute commandId : String;
        attribute profileId : Integer;
        attribute targetPositionPercent : Real;
        attribute source : String;
    }

    item def ClimateCommand {
        attribute commandId : String;
        attribute mode : ClimateMode;
        attribute targetTempC : Real;
        attribute source : String;
    }

    item def VehicleState {
        attribute powerMode : String;
        attribute vehicleSpeedKph : Real;
        attribute ambientTempC : Real;
        attribute crashDetected : Boolean;
    }

    item def FaultStatus {
        attribute faultCode : String;
        attribute severity : String;
        attribute active : Boolean;
        attribute source : String;
    }

    // Additional signals needed to connect mirror and rain/light sensor components
    item def MirrorCommand {
        attribute commandId : String;
        attribute mirrorId : Integer;
        attribute axis : String;
        attribute targetPositionPercent : Real;
        attribute foldRequested : Boolean;
        attribute source : String;
    }

    item def RainLightReport {
        attribute ambientLightLux : Real;
        attribute rainIntensity : String;
        attribute sensorValid : Boolean;
    }

    // ------------------------------------------------------------------
    // Port definitions
    // ------------------------------------------------------------------

    port def VehicleStateOutPort {
        out item vehicleState : VehicleState;
    }

    port def VehicleStateInPort {
        in item vehicleState : VehicleState;
    }

    port def FaultStatusOutPort {
        out item faultStatus : FaultStatus;
    }

    port def FaultStatusInPort {
        in item faultStatus : FaultStatus;
    }

    port def LightingCommandOutPort {
        out item lightingCommand : LightingCommand;
    }

    port def LightingCommandInPort {
        in item lightingCommand : LightingCommand;
    }

    port def DoorCommandOutPort {
        out item doorCommand : DoorCommand;
    }

    port def DoorCommandInPort {
        in item doorCommand : DoorCommand;
    }

    port def WindowCommandOutPort {
        out item windowCommand : WindowCommand;
    }

    port def WindowCommandInPort {
        in item windowCommand : WindowCommand;
    }

    port def SeatCommandOutPort {
        out item seatCommand : SeatCommand;
    }

    port def SeatCommandInPort {
        in item seatCommand : SeatCommand;
    }

    port def ClimateCommandOutPort {
        out item climateCommand : ClimateCommand;
    }

    port def ClimateCommandInPort {
        in item climateCommand : ClimateCommand;
    }

    port def MirrorCommandOutPort {
        out item mirrorCommand : MirrorCommand;
    }

    port def MirrorCommandInPort {
        in item mirrorCommand : MirrorCommand;
    }

    port def RainLightReportOutPort {
        out item rainLightReport : RainLightReport;
    }

    port def RainLightReportInPort {
        in item rainLightReport : RainLightReport;
    }

    // ------------------------------------------------------------------
    // Interface definitions
    // ------------------------------------------------------------------

    interface def VehicleStateInterface {
        end providerPort : VehicleStateOutPort;
        end consumerPort : VehicleStateInPort;
        flow providerPort.vehicleState to consumerPort.vehicleState;
    }

    interface def FaultStatusInterface {
        end providerPort : FaultStatusOutPort;
        end consumerPort : FaultStatusInPort;
        flow providerPort.faultStatus to consumerPort.faultStatus;
    }

    interface def LightingControlInterface {
        end providerPort : LightingCommandOutPort;
        end consumerPort : LightingCommandInPort;
        flow providerPort.lightingCommand to consumerPort.lightingCommand;
    }

    interface def DoorControlInterface {
        end providerPort : DoorCommandOutPort;
        end consumerPort : DoorCommandInPort;
        flow providerPort.doorCommand to consumerPort.doorCommand;
    }

    interface def WindowControlInterface {
        end providerPort : WindowCommandOutPort;
        end consumerPort : WindowCommandInPort;
        flow providerPort.windowCommand to consumerPort.windowCommand;
    }

    interface def SeatControlInterface {
        end providerPort : SeatCommandOutPort;
        end consumerPort : SeatCommandInPort;
        flow providerPort.seatCommand to consumerPort.seatCommand;
    }

    interface def ClimateControlInterface {
        end providerPort : ClimateCommandOutPort;
        end consumerPort : ClimateCommandInPort;
        flow providerPort.climateCommand to consumerPort.climateCommand;
    }

    interface def MirrorControlInterface {
        end providerPort : MirrorCommandOutPort;
        end consumerPort : MirrorCommandInPort;
        flow providerPort.mirrorCommand to consumerPort.mirrorCommand;
    }

    interface def RainLightSensingInterface {
        end providerPort : RainLightReportOutPort;
        end consumerPort : RainLightReportInPort;
        flow providerPort.rainLightReport to consumerPort.rainLightReport;
    }

    // ------------------------------------------------------------------
    // Part definitions: ECUs, sensors and actuators
    // ------------------------------------------------------------------

    part def ZoneController {
        doc /* Zone controller: supplies vehicle state to the body domain and collects body fault status. */
        port vehicleStateOut : VehicleStateOutPort;
        port faultIn : FaultStatusInPort;
    }

    part def Bcm {
        doc /* Body control module: central body coordinator and gateway to the zone controller. */
        port vehicleStateIn : VehicleStateInPort;
        port rainLightReportIn : RainLightReportInPort;
        port lightingCmdOut : LightingCommandOutPort;
        port doorCmdOut : DoorCommandOutPort;
        port windowCmdOut : WindowCommandOutPort;
        port seatCmdOut : SeatCommandOutPort;
        port climateCmdOut : ClimateCommandOutPort;
        port faultIn : FaultStatusInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def LightingDriver {
        doc /* Lighting driver: executes exterior lighting commands and reports lamp faults. */
        port lightingCmdIn : LightingCommandInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def RainLightSensor {
        doc /* Rain and light sensor: reports ambient light and rain intensity to the Bcm. */
        port rainLightReportOut : RainLightReportOutPort;
        port faultOut : FaultStatusOutPort;
    }

    part def DoorModule {
        doc /* Door module: door lock, window and mirror control local to a door or door pair. */
        port doorCmdIn : DoorCommandInPort;
        port latchReportIn : DoorCommandInPort;
        port windowCmdIn : WindowCommandInPort;
        port windowCmdOut : WindowCommandOutPort;
        port mirrorCmdOut : MirrorCommandOutPort;
        port windowFaultIn : FaultStatusInPort;
        port mirrorFaultIn : FaultStatusInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def WindowMotor {
        doc /* Window motor: driven by the door module; reports stall or position faults. */
        port windowCmdIn : WindowCommandInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def MirrorMotor {
        doc /* Mirror motor: driven by the door module for mirror adjustment and folding. */
        port mirrorCmdIn : MirrorCommandInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def SeatModule {
        doc /* Seat module: seat position, memory, comfort and occupant detection coordinator. */
        port seatCmdIn : SeatCommandInPort;
        port seatMotorCmdOut : SeatCommandOutPort;
        port motorFaultIn : FaultStatusInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def SeatMotor {
        doc /* Seat motor: drives seat axes; reports stall or position faults to the seat module. */
        port seatCmdIn : SeatCommandInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def HvacPanel {
        doc /* HVAC panel: cabin climate actuator controller. */
        port climateCmdIn : ClimateCommandInPort;
        port faultOut : FaultStatusOutPort;
    }

    part def LatchSwitch {
        doc /* Latch switch: reports door latch state to the door module. */
        port latchReportOut : DoorCommandOutPort;
    }

    // ------------------------------------------------------------------
    // Part usage tree: body domain composition and connections
    // ------------------------------------------------------------------

    part def BodyDomain {
        part zoneController : ZoneController;
        part bcm : Bcm;
        part lightingDriver : LightingDriver;
        part rainLightSensor : RainLightSensor;
        part doorModule : DoorModule;
        part windowMotor : WindowMotor;
        part mirrorMotor : MirrorMotor;
        part seatModule : SeatModule;
        part seatMotor : SeatMotor;
        part hvacPanel : HvacPanel;
        part latchSwitch : LatchSwitch;

        // Command and state flows

        interface vehicleStateConnection : VehicleStateInterface connect
            providerPort ::> zoneController.vehicleStateOut to
            consumerPort ::> bcm.vehicleStateIn;

        interface rainLightSensingConnection : RainLightSensingInterface connect
            providerPort ::> rainLightSensor.rainLightReportOut to
            consumerPort ::> bcm.rainLightReportIn;

        interface lightingControlConnection : LightingControlInterface connect
            providerPort ::> bcm.lightingCmdOut to
            consumerPort ::> lightingDriver.lightingCmdIn;

        interface doorControlConnection : DoorControlInterface connect
            providerPort ::> bcm.doorCmdOut to
            consumerPort ::> doorModule.doorCmdIn;

        interface windowControlConnection : WindowControlInterface connect
            providerPort ::> bcm.windowCmdOut to
            consumerPort ::> doorModule.windowCmdIn;

        interface windowActuationConnection : WindowControlInterface connect
            providerPort ::> doorModule.windowCmdOut to
            consumerPort ::> windowMotor.windowCmdIn;

        interface mirrorControlConnection : MirrorControlInterface connect
            providerPort ::> doorModule.mirrorCmdOut to
            consumerPort ::> mirrorMotor.mirrorCmdIn;

        interface seatControlConnection : SeatControlInterface connect
            providerPort ::> bcm.seatCmdOut to
            consumerPort ::> seatModule.seatCmdIn;

        interface seatActuationConnection : SeatControlInterface connect
            providerPort ::> seatModule.seatMotorCmdOut to
            consumerPort ::> seatMotor.seatCmdIn;

        interface climateControlConnection : ClimateControlInterface connect
            providerPort ::> bcm.climateCmdOut to
            consumerPort ::> hvacPanel.climateCmdIn;

        interface latchReportingConnection : DoorControlInterface connect
            providerPort ::> latchSwitch.latchReportOut to
            consumerPort ::> doorModule.latchReportIn;

        // Fault reporting flows

        interface faultLighting : FaultStatusInterface connect
            providerPort ::> lightingDriver.faultOut to
            consumerPort ::> bcm.faultIn;

        interface faultRainLight : FaultStatusInterface connect
            providerPort ::> rainLightSensor.faultOut to
            consumerPort ::> bcm.faultIn;

        interface faultDoorModule : FaultStatusInterface connect
            providerPort ::> doorModule.faultOut to
            consumerPort ::> bcm.faultIn;

        interface faultSeatModule : FaultStatusInterface connect
            providerPort ::> seatModule.faultOut to
            consumerPort ::> bcm.faultIn;

        interface faultHvac : FaultStatusInterface connect
            providerPort ::> hvacPanel.faultOut to
            consumerPort ::> bcm.faultIn;

        interface faultWindowMotor : FaultStatusInterface connect
            providerPort ::> windowMotor.faultOut to
            consumerPort ::> doorModule.windowFaultIn;

        interface faultMirrorMotor : FaultStatusInterface connect
            providerPort ::> mirrorMotor.faultOut to
            consumerPort ::> doorModule.mirrorFaultIn;

        interface faultSeatMotor : FaultStatusInterface connect
            providerPort ::> seatMotor.faultOut to
            consumerPort ::> seatModule.motorFaultIn;

        interface faultToZoneController : FaultStatusInterface connect
            providerPort ::> bcm.faultOut to
            consumerPort ::> zoneController.faultIn;
    }

    // Top-level usage of the body domain architecture
    part bodyDomain : BodyDomain;
}
