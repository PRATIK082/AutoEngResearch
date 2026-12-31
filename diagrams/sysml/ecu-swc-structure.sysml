// Draft illustrative SysML v2 textual model; not tool-validated.
// Package: EcuSwcStructure
// Scope: ECU -> SWC allocation for the body domain and adjacent vehicle ECUs, with illustrative RTE/VFB (intra-ECU)
//        and SOME/IP-style (cross-ECU) port connections.
// Owning layer: ECU catalogue (ecus/) with body-domain context (book/02-domains/body/)
// Refines: diagrams/README.md; diagrams/sysml/README.md
// Notes: SWC IDs follow docs/SPEC_KIT_V_MODEL_PLAYBOOK.md section 3.1. Service IDs, payload fields and timing are
//        engineering-draft placeholders, not AUTOSAR ARXML, SOME/IP deployment or DBC/LDF definitions.

package EcuSwcStructure {
    private import ScalarValues::*;

    // ------------------------------------------------------------------
    // Communication item definitions (illustrative payloads)
    // ------------------------------------------------------------------

    item def RteSignal {
        doc /* Generic RTE sender/receiver signal exchanged between SWCs inside one ECU. */
        attribute signalId : String;
        attribute value : Real;
        attribute valid : Boolean;
    }

    item def SomeIpRequest {
        doc /* Generic SOME/IP-style service request payload. */
        attribute serviceId : String;
        attribute methodId : String;
        attribute payload : String;
    }

    item def SomeIpReply {
        doc /* Generic SOME/IP-style service reply payload. */
        attribute serviceId : String;
        attribute methodId : String;
        attribute resultCode : Integer;
        attribute payload : String;
    }

    // ------------------------------------------------------------------
    // Port and interface definitions
    // ------------------------------------------------------------------

    port def RteSenderPort {
        out item rteSignal : RteSignal;
    }

    port def RteReceiverPort {
        in item rteSignal : RteSignal;
    }

    port def SomeIpClientPort {
        out item serviceRequest : SomeIpRequest;
        in item serviceReply : SomeIpReply;
    }

    port def SomeIpServerPort {
        in item serviceRequest : SomeIpRequest;
        out item serviceReply : SomeIpReply;
    }

    interface def RteSenderReceiverInterface {
        doc /* Intra-ECU RTE / virtual function bus style connection. */
        end senderPort : RteSenderPort;
        end receiverPort : RteReceiverPort;
        flow senderPort.rteSignal to receiverPort.rteSignal;
    }

    interface def SomeIpServiceInterface {
        doc /* Cross-ECU SOME/IP-style request/reply service connection. */
        end clientPort : SomeIpClientPort;
        end serverPort : SomeIpServerPort;
        flow clientPort.serviceRequest to serverPort.serviceRequest;
        flow serverPort.serviceReply to clientPort.serviceReply;
    }

    // ------------------------------------------------------------------
    // BCM: ECU-BODY-BCM
    // ------------------------------------------------------------------

    part def SwcBcmLight {
        doc /* SWC-BCM-LIGHT - BCM lighting coordination SWC. */
        port doorAjarIn : RteReceiverPort;
        port wakeReqOut : RteSenderPort;
        port beamClient : SomeIpClientPort;
        port turnClient : SomeIpClientPort;
    }

    part def SwcBcmDoor {
        doc /* SWC-BCM-DOOR - BCM door and lock coordination SWC. */
        port interiorLightReqOut : RteSenderPort;
        port wakeReqOut : RteSenderPort;
        port diagStatusOut : RteSenderPort;
        port lockClient : SomeIpClientPort;
    }

    part def SwcBcmWiper {
        doc /* SWC-BCM-WIPER - BCM wiper and washer control SWC. */
        port wakeReqOut : RteSenderPort;
        port rainReportServer : SomeIpServerPort;
    }

    part def SwcBcmPwr {
        doc /* SWC-BCM-PWR - BCM power mode and wake management SWC. */
        port lightWakeIn : RteReceiverPort;
        port doorWakeIn : RteReceiverPort;
        port wiperWakeIn : RteReceiverPort;
        port powerModeOut : RteSenderPort;
        port powerClient : SomeIpClientPort;
    }

    part def SwcBcmDiag {
        doc /* SWC-BCM-DIAG - BCM diagnostics and DTC handling SWC. */
        port doorStatusIn : RteReceiverPort;
        port powerModeIn : RteReceiverPort;
        port diagServer : SomeIpServerPort;
    }

    part def BcmEcu {
        doc /* ECU-BODY-BCM - body control module hosting five body SWCs. */
        part swcLight : SwcBcmLight;
        part swcDoor : SwcBcmDoor;
        part swcWiper : SwcBcmWiper;
        part swcPwr : SwcBcmPwr;
        part swcDiag : SwcBcmDiag;

        interface doorToInteriorLight : RteSenderReceiverInterface connect
            senderPort ::> swcDoor.interiorLightReqOut to
            receiverPort ::> swcLight.doorAjarIn;
        interface lightWake : RteSenderReceiverInterface connect
            senderPort ::> swcLight.wakeReqOut to
            receiverPort ::> swcPwr.lightWakeIn;
        interface doorWake : RteSenderReceiverInterface connect
            senderPort ::> swcDoor.wakeReqOut to
            receiverPort ::> swcPwr.doorWakeIn;
        interface wiperWake : RteSenderReceiverInterface connect
            senderPort ::> swcWiper.wakeReqOut to
            receiverPort ::> swcPwr.wiperWakeIn;
        interface powerToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcPwr.powerModeOut to
            receiverPort ::> swcDiag.powerModeIn;
        interface doorToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcDoor.diagStatusOut to
            receiverPort ::> swcDiag.doorStatusIn;
    }

    // ------------------------------------------------------------------
    // Door module
    // ------------------------------------------------------------------

    part def SwcDdmLock {
        doc /* SWC-DDM-LOCK - door lock and latch control SWC. */
        port lockServer : SomeIpServerPort;
        port lockStateOut : RteSenderPort;
        port diagStatusOut : RteSenderPort;
    }

    part def SwcDdmWin {
        doc /* SWC-DDM-WIN - power window control SWC with anti-pinch. */
        port lockStateIn : RteReceiverPort;
        port diagStatusOut : RteSenderPort;
    }

    part def SwcDdmMir {
        doc /* SWC-DDM-MIR - exterior mirror control SWC. */
        port diagStatusOut : RteSenderPort;
    }

    part def SwcDdmDiag {
        doc /* SWC-DDM-DIAG - door module diagnostics and update agent SWC. */
        port lockStatusIn : RteReceiverPort;
        port winStatusIn : RteReceiverPort;
        port mirStatusIn : RteReceiverPort;
        port updateServer : SomeIpServerPort;
    }

    part def DoorModuleEcu {
        doc /* Door module ECU (ECU identifier is owned by the ECU catalogue). */
        part swcLock : SwcDdmLock;
        part swcWin : SwcDdmWin;
        part swcMir : SwcDdmMir;
        part swcDiag : SwcDdmDiag;

        interface lockToWindow : RteSenderReceiverInterface connect
            senderPort ::> swcLock.lockStateOut to
            receiverPort ::> swcWin.lockStateIn;
        interface lockToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcLock.diagStatusOut to
            receiverPort ::> swcDiag.lockStatusIn;
        interface windowToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcWin.diagStatusOut to
            receiverPort ::> swcDiag.winStatusIn;
        interface mirrorToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcMir.diagStatusOut to
            receiverPort ::> swcDiag.mirStatusIn;
    }

    // ------------------------------------------------------------------
    // Seat module
    // ------------------------------------------------------------------

    part def SwcSeatPos {
        doc /* SWC-SEAT-POS - seat position control and anti-pinch SWC. */
        port recallTargetIn : RteReceiverPort;
        port occupantIn : RteReceiverPort;
    }

    part def SwcSeatMem {
        doc /* SWC-SEAT-MEM - seat memory storage and recall SWC. */
        port recallTargetOut : RteSenderPort;
        port hmiRecallServer : SomeIpServerPort;
    }

    part def SwcSeatHvac {
        doc /* SWC-SEAT-HVAC - seat heating, ventilation and massage SWC. */
        port occupantIn : RteReceiverPort;
    }

    part def SwcSeatOcc {
        doc /* SWC-SEAT-OCC - occupant detection SWC. */
        port occupantOut : RteSenderPort;
    }

    part def SeatModuleEcu {
        doc /* Seat module ECU (ECU identifier is owned by the ECU catalogue). */
        part swcPos : SwcSeatPos;
        part swcMem : SwcSeatMem;
        part swcHvac : SwcSeatHvac;
        part swcOcc : SwcSeatOcc;

        interface memoryToPosition : RteSenderReceiverInterface connect
            senderPort ::> swcMem.recallTargetOut to
            receiverPort ::> swcPos.recallTargetIn;
        interface occupantToPosition : RteSenderReceiverInterface connect
            senderPort ::> swcOcc.occupantOut to
            receiverPort ::> swcPos.occupantIn;
        interface occupantToHvac : RteSenderReceiverInterface connect
            senderPort ::> swcOcc.occupantOut to
            receiverPort ::> swcHvac.occupantIn;
    }

    // ------------------------------------------------------------------
    // Lighting driver
    // ------------------------------------------------------------------

    part def SwcLightBeam {
        doc /* SWC-LIGHT-BEAM - low beam, high beam and DRL driver SWC. */
        port beamServer : SomeIpServerPort;
        port welcomeTriggerIn : RteReceiverPort;
        port diagStatusOut : RteSenderPort;
    }

    part def SwcLightTurn {
        doc /* SWC-LIGHT-TURN - turn indicator and hazard driver SWC. */
        port turnServer : SomeIpServerPort;
        port diagStatusOut : RteSenderPort;
    }

    part def SwcLightWelcome {
        doc /* SWC-LIGHT-WELCOME - welcome and goodbye lighting animation SWC. */
        port welcomeOut : RteSenderPort;
        port diagStatusOut : RteSenderPort;
    }

    part def SwcLightDiag {
        doc /* SWC-LIGHT-DIAG - lighting driver diagnostics and LED fault detection SWC. */
        port beamStatusIn : RteReceiverPort;
        port turnStatusIn : RteReceiverPort;
        port welcomeStatusIn : RteReceiverPort;
    }

    part def LightingDriverEcu {
        doc /* Lighting driver ECU (ECU identifier is owned by the ECU catalogue). */
        part swcBeam : SwcLightBeam;
        part swcTurn : SwcLightTurn;
        part swcWelcome : SwcLightWelcome;
        part swcDiag : SwcLightDiag;

        interface welcomeToBeam : RteSenderReceiverInterface connect
            senderPort ::> swcWelcome.welcomeOut to
            receiverPort ::> swcBeam.welcomeTriggerIn;
        interface beamToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcBeam.diagStatusOut to
            receiverPort ::> swcDiag.beamStatusIn;
        interface turnToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcTurn.diagStatusOut to
            receiverPort ::> swcDiag.turnStatusIn;
        interface welcomeToDiag : RteSenderReceiverInterface connect
            senderPort ::> swcWelcome.diagStatusOut to
            receiverPort ::> swcDiag.welcomeStatusIn;
    }

    // ------------------------------------------------------------------
    // Zone controller
    // ------------------------------------------------------------------

    part def SwcZcPower {
        doc /* SWC-ZC-POWER - zone power mode and load management SWC. */
        port powerServer : SomeIpServerPort;
        port powerStateOut : RteSenderPort;
        port vcuPowerClient : SomeIpClientPort;
    }

    part def SwcZcGateway {
        doc /* SWC-ZC-GATEWAY - zone gateway and service routing SWC. */
        port powerStateIn : RteReceiverPort;
        port ioStatusIn : RteReceiverPort;
        port updateReqOut : RteSenderPort;
        port diagClient : SomeIpClientPort;
    }

    part def SwcZcIo {
        doc /* SWC-ZC-IO - zone I/O aggregation for sensors and actuators SWC. */
        port ioStatusOut : RteSenderPort;
        port rainReportClient : SomeIpClientPort;
    }

    part def SwcZcUpdate {
        doc /* SWC-ZC-UPDATE - zone software update agent SWC. */
        port updateReqIn : RteReceiverPort;
        port otaClient : SomeIpClientPort;
    }

    part def ZoneControllerEcu {
        doc /* Zone controller ECU (ECU identifier is owned by the ECU catalogue). */
        part swcPower : SwcZcPower;
        part swcGateway : SwcZcGateway;
        part swcIo : SwcZcIo;
        part swcUpdate : SwcZcUpdate;

        interface powerToGateway : RteSenderReceiverInterface connect
            senderPort ::> swcPower.powerStateOut to
            receiverPort ::> swcGateway.powerStateIn;
        interface ioToGateway : RteSenderReceiverInterface connect
            senderPort ::> swcIo.ioStatusOut to
            receiverPort ::> swcGateway.ioStatusIn;
        interface gatewayToUpdate : RteSenderReceiverInterface connect
            senderPort ::> swcGateway.updateReqOut to
            receiverPort ::> swcUpdate.updateReqIn;
    }

    // ------------------------------------------------------------------
    // ADAS domain controller
    // ------------------------------------------------------------------

    part def SwcAdasPercept {
        doc /* SWC-ADAS-PERCEPT - perception fusion SWC. */
        port perceptOut : RteSenderPort;
    }

    part def SwcAdasPlan {
        doc /* SWC-ADAS-PLAN - planning and motion request SWC. */
        port perceptIn : RteReceiverPort;
        port dmsIn : RteReceiverPort;
        port vifIn : RteReceiverPort;
        port vcuTorqueClient : SomeIpClientPort;
    }

    part def SwcAdasVif {
        doc /* SWC-ADAS-VIF - vehicle interface and actuation arbitration SWC. */
        port vehicleInfoOut : RteSenderPort;
    }

    part def SwcAdasDms {
        doc /* SWC-ADAS-DMS - driver monitoring system SWC. */
        port drowsinessOut : RteSenderPort;
    }

    part def AdasDcEcu {
        doc /* ADAS domain controller (ECU identifier is owned by the ECU catalogue). */
        part swcPercept : SwcAdasPercept;
        part swcPlan : SwcAdasPlan;
        part swcVif : SwcAdasVif;
        part swcDms : SwcAdasDms;

        interface perceptToPlan : RteSenderReceiverInterface connect
            senderPort ::> swcPercept.perceptOut to
            receiverPort ::> swcPlan.perceptIn;
        interface dmsToPlan : RteSenderReceiverInterface connect
            senderPort ::> swcDms.drowsinessOut to
            receiverPort ::> swcPlan.dmsIn;
        interface vifToPlan : RteSenderReceiverInterface connect
            senderPort ::> swcVif.vehicleInfoOut to
            receiverPort ::> swcPlan.vifIn;
    }

    // ------------------------------------------------------------------
    // VCU (vehicle control unit)
    // ------------------------------------------------------------------

    part def SwcVcuTorque {
        doc /* SWC-VCU-TORQUE - torque coordination SWC. */
        port torqueRequestServer : SomeIpServerPort;
        port gearIn : RteReceiverPort;
        port energyLimitIn : RteReceiverPort;
        port derateReqOut : RteSenderPort;
    }

    part def SwcVcuEnergy {
        doc /* SWC-VCU-ENERGY - energy and power limit management SWC. */
        port powerLimitServer : SomeIpServerPort;
        port torqueLimitOut : RteSenderPort;
        port thermalStatusIn : RteReceiverPort;
    }

    part def SwcVcuGear {
        doc /* SWC-VCU-GEAR - gear selection and direction SWC. */
        port gearOut : RteSenderPort;
    }

    part def SwcVcuThermal {
        doc /* SWC-VCU-THERMAL - thermal management and derating SWC. */
        port derateReqIn : RteReceiverPort;
        port thermalStatusOut : RteSenderPort;
    }

    part def VcuEcu {
        doc /* VCU (ECU identifier is owned by the ECU catalogue). */
        part swcTorque : SwcVcuTorque;
        part swcEnergy : SwcVcuEnergy;
        part swcGear : SwcVcuGear;
        part swcThermal : SwcVcuThermal;

        interface gearToTorque : RteSenderReceiverInterface connect
            senderPort ::> swcGear.gearOut to
            receiverPort ::> swcTorque.gearIn;
        interface energyToTorque : RteSenderReceiverInterface connect
            senderPort ::> swcEnergy.torqueLimitOut to
            receiverPort ::> swcTorque.energyLimitIn;
        interface torqueToThermal : RteSenderReceiverInterface connect
            senderPort ::> swcTorque.derateReqOut to
            receiverPort ::> swcThermal.derateReqIn;
        interface thermalToEnergy : RteSenderReceiverInterface connect
            senderPort ::> swcThermal.thermalStatusOut to
            receiverPort ::> swcEnergy.thermalStatusIn;
    }

    // ------------------------------------------------------------------
    // Cockpit domain controller
    // ------------------------------------------------------------------

    part def SwcCdcHmi {
        doc /* SWC-CDC-HMI - cockpit human-machine interface SWC. */
        port navIn : RteReceiverPort;
        port stateIn : RteReceiverPort;
        port audioCmdOut : RteSenderPort;
        port seatRecallClient : SomeIpClientPort;
    }

    part def SwcCdcAudio {
        doc /* SWC-CDC-AUDIO - cockpit audio management SWC. */
        port audioCmdIn : RteReceiverPort;
    }

    part def SwcCdcNav {
        doc /* SWC-CDC-NAV - navigation SWC. */
        port navOut : RteSenderPort;
    }

    part def SwcCdcVstate {
        doc /* SWC-CDC-VSTATE - vehicle state and settings SWC. */
        port vehicleStateOut : RteSenderPort;
    }

    part def CockpitDcEcu {
        doc /* Cockpit domain controller (ECU identifier is owned by the ECU catalogue). */
        part swcHmi : SwcCdcHmi;
        part swcAudio : SwcCdcAudio;
        part swcNav : SwcCdcNav;
        part swcVstate : SwcCdcVstate;

        interface hmiToAudio : RteSenderReceiverInterface connect
            senderPort ::> swcHmi.audioCmdOut to
            receiverPort ::> swcAudio.audioCmdIn;
        interface navToHmi : RteSenderReceiverInterface connect
            senderPort ::> swcNav.navOut to
            receiverPort ::> swcHmi.navIn;
        interface vstateToHmi : RteSenderReceiverInterface connect
            senderPort ::> swcVstate.vehicleStateOut to
            receiverPort ::> swcHmi.stateIn;
    }

    // ------------------------------------------------------------------
    // Top-level vehicle E/E composition and cross-ECU SOME/IP services
    // ------------------------------------------------------------------

    part def VehicleEe {
        doc /* Vehicle E/E composition; cross-ECU services are illustrative SOME/IP-style connections. */
        part bcm : BcmEcu;
        part doorModule : DoorModuleEcu;
        part seatModule : SeatModuleEcu;
        part lightingDriver : LightingDriverEcu;
        part zoneController : ZoneControllerEcu;
        part adasDc : AdasDcEcu;
        part vcu : VcuEcu;
        part cockpitDc : CockpitDcEcu;

        // Body cross-ECU services
        interface lightingBeamService : SomeIpServiceInterface connect
            clientPort ::> bcm.swcLight.beamClient to
            serverPort ::> lightingDriver.swcBeam.beamServer;
        interface lightingTurnService : SomeIpServiceInterface connect
            clientPort ::> bcm.swcLight.turnClient to
            serverPort ::> lightingDriver.swcTurn.turnServer;
        interface doorLockService : SomeIpServiceInterface connect
            clientPort ::> bcm.swcDoor.lockClient to
            serverPort ::> doorModule.swcLock.lockServer;
        interface rainReportService : SomeIpServiceInterface connect
            clientPort ::> zoneController.swcIo.rainReportClient to
            serverPort ::> bcm.swcWiper.rainReportServer;
        interface powerModeService : SomeIpServiceInterface connect
            clientPort ::> bcm.swcPwr.powerClient to
            serverPort ::> zoneController.swcPower.powerServer;
        interface diagRoutingService : SomeIpServiceInterface connect
            clientPort ::> zoneController.swcGateway.diagClient to
            serverPort ::> bcm.swcDiag.diagServer;
        interface doorOtaService : SomeIpServiceInterface connect
            clientPort ::> zoneController.swcUpdate.otaClient to
            serverPort ::> doorModule.swcDiag.updateServer;
        interface seatRecallService : SomeIpServiceInterface connect
            clientPort ::> cockpitDc.swcHmi.seatRecallClient to
            serverPort ::> seatModule.swcMem.hmiRecallServer;

        // Cross-domain coordination services
        interface vcuPowerLimitService : SomeIpServiceInterface connect
            clientPort ::> zoneController.swcPower.vcuPowerClient to
            serverPort ::> vcu.swcEnergy.powerLimitServer;
        interface adasTorqueService : SomeIpServiceInterface connect
            clientPort ::> adasDc.swcPlan.vcuTorqueClient to
            serverPort ::> vcu.swcTorque.torqueRequestServer;
    }

    // Top-level usage of the vehicle E/E SWC allocation
    part vehicleEe : VehicleEe;
}
