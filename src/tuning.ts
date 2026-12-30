// GT4/GT5 Tuning Shop, GT Auto Oil/Rigidity Maintenance, Live Physics Sync, and Working Nitrous (NOS).
import { addCredits, credits } from "gtts:career";
import { setSetup } from "gtts:cars";
import { car } from "gtts:gameplay";
import type { CarSetup } from "gtts:gameplay";
import { hide, message, show } from "gtts:hud";
import type { RectShape, TextShape } from "gtts:hud";
import { axis, held, key, vibrate } from "gtts:input";
import type { Button } from "gtts:input";
import { carSetup, push, resetPhysics, setPhysics } from "gtts:physics";
import type { CarPhysics, PhysicsSpec } from "gtts:physics";
import { playSound } from "gtts:sound";
import { formatCredits } from "gtts:time";
import { text } from "gtts:ui";
import { CHASSIS_REFRESH_COST, OIL_CHANGE_COST, TUNING_PARTS } from "./constants";
import { drivenCar, drivenColour, drivesOnTrack, getCarTune } from "./garage";
import { composeCarPhysics } from "./physics_setup";
import { evaluateCarPerf } from "./pp";
import { careerState, hasCustomProSetup, saveCareer, saveTunes } from "./state";
import type { CarTuneState, TuningPartDef } from "./types";

const NOS_HUD_ID: string = "gtbc_nos";
const NOS_BUTTONS: Button[] = ["select", "triangle", "l", "r"];

let nosActiveInRace: boolean = false;
let nosBottlePct: float = 0.0;
let nosFiringLast: boolean = false;
let nosHudFill: RectShape = { shape: "rect", x: 18.0, y: 204.0, width: 76.0, height: 7.0, colour: "#24bfff" };
let nosHudText: TextShape = { shape: "text", x: 18.0, y: 192.0, text: "NOS 100%", size: 9.0, colour: "#c6f2ff", align: "left" };
let nosHudShapes: (RectShape | TextShape)[] = [];
let lastDrawnPct: int = -1;

let activeRaceCarId: string = "";
let cachedBaseSetup: CarPhysics | nil = null;
let racePhysicsApplied: boolean = false;
let launchPhysicsSent: boolean = false;
let pendingReplaySafeNotice: boolean = false;
let lastDynPower: float = 1.0;
let lastDynFrontGrip: float = 1.0;
let lastDynRearGrip: float = 1.0;
let lastDynSyncMs: float = -1000.0;

export function partOwned(tune: CarTuneState, partId: string): boolean {
  return tune.owned.includes(partId);
}

export function partEquipped(tune: CarTuneState, part: TuningPartDef): boolean {
  if (part.field == "ecu") {
    return tune.ecu;
  }
  if (part.field == "exhaust") {
    return tune.exhaust == part.level;
  }
  if (part.field == "intake") {
    return tune.intake == part.level;
  }
  if (part.field == "engineStage") {
    return tune.engineStage == part.level;
  }
  if (part.field == "forcedInd") {
    return tune.forcedInd == part.level;
  }
  if (part.field == "weightStage") {
    return tune.weightStage == part.level;
  }
  if (part.field == "brakes") {
    return tune.brakes == part.level;
  }
  if (part.field == "aero") {
    return tune.aero;
  }
  if (part.field == "suspension") {
    return tune.suspension == part.level;
  }
  if (part.field == "nos") {
    return tune.nos;
  }
  if (part.field == "tire" && part.tireValue != null) {
    return tune.tire == part.tireValue;
  }
  return false;
}

export function setPartEquipped(tune: CarTuneState, part: TuningPartDef, equip: boolean): void {
  if (part.field == "ecu") {
    tune.ecu = equip;
  } else if (part.field == "exhaust") {
    tune.exhaust = equip ? part.level : 0;
  } else if (part.field == "intake") {
    tune.intake = equip ? part.level : 0;
  } else if (part.field == "engineStage") {
    tune.engineStage = equip ? part.level : 0;
  } else if (part.field == "forcedInd") {
    tune.forcedInd = equip ? part.level : 0;
  } else if (part.field == "weightStage") {
    tune.weightStage = equip ? part.level : 0;
  } else if (part.field == "brakes") {
    tune.brakes = equip ? part.level : 0;
  } else if (part.field == "aero") {
    tune.aero = equip;
  } else if (part.field == "suspension") {
    tune.suspension = equip ? part.level : 0;
  } else if (part.field == "nos") {
    tune.nos = equip;
  } else if (part.field == "tire" && part.tireValue != null && equip) {
    tune.tire = part.tireValue;
  }
}

// Such as "Exhaust, Sports".
export function partName(part: TuningPartDef): string {
  return `${text(`field_${part.field}`)}, ${text(`part_${part.id}`)}`;
}

// What a part does, such as "+8% power, -2% weight".
export function partGains(part: TuningPartDef): string {
  if (part.field == "tire" || part.field == "nos") {
    return text(part.field == "tire" ? "tyreHelp" : "nosHelp");
  }
  const gains: string[] = [];
  const add = (key: string, pct: int): void => {
    if (pct != 0) {
      gains.push(text(key, [pct > 0 ? `+${pct}` : `${pct}`]));
    }
  };
  add("gainPower", part.powerBonusPct);
  add("gainWeight", part.weightDeltaPct);
  add("gainGrip", part.gripBonusPct);
  add("gainBrakes", part.brakeBonusPct);
  add("gainAero", part.aeroBonusPct);
  return gains.join(", ");
}

export function buyOrTogglePart(carId: string, part: TuningPartDef, useVoucher: boolean): string {
  const tune = getCarTune(carId);
  if (partOwned(tune, part.id)) {
    if (part.field == "tire") {
      setPartEquipped(tune, part, true);
      saveTunes();
      syncNativeGarageSetup(carId);
      playSound("ok", 0.7);
      return text("partOn", [partName(part)]);
    }
    const nowOn: boolean = !partEquipped(tune, part);
    setPartEquipped(tune, part, nowOn);
    saveTunes();
    syncNativeGarageSetup(carId);
    playSound("ok", 0.7);
    return text(nowOn ? "partOn" : "partOff", [partName(part)]);
  }

  let finalCost: int = part.cost;
  if (useVoucher && careerState.vouchersTuning > 0) {
    finalCost = 0;
  }
  const bal = credits();
  if (!bal.ok || bal.value < finalCost) {
    playSound("cancel", 0.7);
    return text("notEnough", [formatCredits(finalCost)]);
  }
  if (finalCost > 0) {
    const paid = addCredits(-finalCost);
    if (!paid.ok) {
      return paid.message;
    }
  } else {
    careerState.vouchersTuning = careerState.vouchersTuning - 1;
    saveCareer();
  }
  tune.owned.push(part.id);
  setPartEquipped(tune, part, true);
  saveTunes();
  syncNativeGarageSetup(carId);
  playSound("coin", 0.8);
  return text("partOn", [partName(part)]);
}

export function performOilChange(carId: string): string {
  const bal = credits();
  if (!bal.ok || bal.value < OIL_CHANGE_COST) {
    playSound("cancel", 0.7);
    return text("notEnough", [formatCredits(OIL_CHANGE_COST)]);
  }
  const paid = addCredits(-OIL_CHANGE_COST);
  if (!paid.ok) {
    return paid.message;
  }
  const tune = getCarTune(carId);
  tune.oilFreshKm = tune.km;
  saveTunes();
  playSound("coin", 0.8);
  return text("oilDone");
}

export function performChassisRefresh(carId: string): string {
  const bal = credits();
  if (!bal.ok || bal.value < CHASSIS_REFRESH_COST) {
    playSound("cancel", 0.7);
    return text("notEnough", [formatCredits(CHASSIS_REFRESH_COST)]);
  }
  const paid = addCredits(-CHASSIS_REFRESH_COST);
  if (!paid.ok) {
    return paid.message;
  }
  const tune = getCarTune(carId);
  tune.chassisKm = tune.km;
  saveTunes();
  playSound("coin", 0.8);
  return text("bodyDone");
}

export function buildPlayerSetupForCar(carId: string, paved: boolean = true): CarSetup {
  const tune = getCarTune(carId);
  if (!paved) {
    return {
      traction: tune.traction,
    };
  }
  const setup: CarSetup = {
    tyresFront: tune.tire,
    tyresRear: tune.tire,
    traction: tune.traction,
  };
  return setup;
}

export function currentPhysicsSteps(): int {
  const s = careerState.settings.physicsSteps;
  if (s == 2 || s == 4) {
    return s;
  }
  return 1;
}

export function buildPlayerPhysicsForCar(carId: string): PhysicsSpec | nil {
  if (careerState.settings.replaySafeMode) {
    return null;
  }
  const perf = evaluateCarPerf(carId);
  if (perf == null) {
    return null;
  }
  const steps: int = currentPhysicsSteps();
  const tune = getCarTune(carId);
  const carPhys = composeCarPhysics(perf, tune, null, 1.0, 1.0, 1.0, false);
  if (carPhys == null && steps <= 1) {
    return null;
  }
  return {
    stepsPerFrame: steps > 1 ? steps : undefined,
    cars: carPhys != null ? [carPhys] : undefined,
  };
}

export function syncNativeGarageSetup(carId: string): void {
  const tune = getCarTune(carId);
  // Best-effort sync to the car's favourite so native Single Player also uses chosen tires.
  setSetup(carId, drivenColour(carId), {
    tyresFront: tune.tire,
    tyresRear: tune.tire,
    traction: tune.traction,
  });
}

function clampFloat(v: float, lo: float, hi: float): float {
  if (v < lo) {
    return lo;
  }
  if (v > hi) {
    return hi;
  }
  return v;
}

// --- Live Race Physics & Nitrous (NOS) Runtime ---

export function noteLaunchPhysicsSent(sent: boolean): void {
  launchPhysicsSent = sent;
}

export function hideTuningHudForReplay(): void {
  hide(NOS_HUD_ID);
}

export function prepareRaceTuning(overrideCarId: string, enduranceArmed: boolean = false): void {
  let carId: string = overrideCarId;
  if (carId == "") {
    const cur = drivenCar();
    if (cur.ok) {
      carId = cur.value.carId;
    }
  }
  const hadPriorPhysics: boolean = launchPhysicsSent || racePhysicsApplied;
  launchPhysicsSent = false;
  pendingReplaySafeNotice = false;
  nosActiveInRace = false;
  nosBottlePct = 0.0;
  nosFiringLast = false;
  lastDrawnPct = -1;
  activeRaceCarId = "";
  cachedBaseSetup = null;
  racePhysicsApplied = false;
  lastDynPower = 1.0;
  lastDynFrontGrip = 1.0;
  lastDynRearGrip = 1.0;
  lastDynSyncMs = -1000.0;
  hide(NOS_HUD_ID);

  // Replay-safe mode skips resetPhysics(), setPhysics(), and NOS push() completely so replays stay saveable.
  if (careerState.settings.replaySafeMode) {
    if (carId != "" && drivesOnTrack(carId)) {
      activeRaceCarId = carId;
      const tune = getCarTune(carId);
      const perf = evaluateCarPerf(carId);
      if (
        (perf != null && !perf.isStock) ||
        tune.nos ||
        hasCustomProSetup(tune.proSetup) ||
        currentPhysicsSteps() > 1 ||
        enduranceArmed
      ) {
        pendingReplaySafeNotice = true;
      }
    }
    return;
  }

  // Clear any physics set by launchRace() or a previous run before reading carSetup(0) so values never compound.
  if (hadPriorPhysics) {
    resetPhysics();
  }

  // Nothing of the player's car goes onto one the game or an event lends.
  if (carId == "" || !drivesOnTrack(carId)) {
    return;
  }
  activeRaceCarId = carId;
  const tune = getCarTune(carId);
  const perf = evaluateCarPerf(carId);

  const base = carSetup(0);
  if (base.ok) {
    cachedBaseSetup = base.value;
  }

  const steps: int = currentPhysicsSteps();
  const carPhys = perf != null ? composeCarPhysics(perf, tune, cachedBaseSetup, 1.0, 1.0, 1.0, false) : null;
  if (carPhys != null || steps > 1) {
    const spec: PhysicsSpec = {
      stepsPerFrame: steps > 1 ? steps : undefined,
      cars: carPhys != null ? [carPhys] : undefined,
    };
    const applied = setPhysics(spec);
    if (applied.ok) {
      racePhysicsApplied = true;
    }
  }

  if (tune.nos) {
    nosActiveInRace = true;
    nosBottlePct = 100.0;
    buildNosHud();
    drawNosHud(false);
  }
}

export function onRaceGoTuning(): void {
  if (pendingReplaySafeNotice) {
    pendingReplaySafeNotice = false;
    message(text("replaySafeMsg"), 3.0);
  }
  if (!careerState.settings.replaySafeMode && activeRaceCarId != "" && cachedBaseSetup == null && !racePhysicsApplied && !launchPhysicsSent) {
    const base = carSetup(0);
    if (base.ok) {
      cachedBaseSetup = base.value;
    }
  }
}

// Composes dynamic endurance wear, fuel limp mode, and pit speed-limiter on top of the tuned car setup.
export function applyDynamicRaceModifiers(
  powerScale: float,
  frontGripScale: float,
  rearGripScale: float,
  force: boolean,
  elapsedMs: float
): void {
  if (careerState.settings.replaySafeMode || activeRaceCarId == "") {
    return;
  }
  const pScale: float = clampFloat(powerScale, 0.05, 2.0);
  const fGrip: float = clampFloat(frontGripScale, 0.1, 2.0);
  const rGrip: float = clampFloat(rearGripScale, 0.1, 2.0);
  const delta: float =
    Math.abs(pScale - lastDynPower) +
    Math.abs(fGrip - lastDynFrontGrip) +
    Math.abs(rGrip - lastDynRearGrip);
  if (!force && (elapsedMs - lastDynSyncMs < 180.0 || delta < 0.004)) {
    return;
  }
  const perf = evaluateCarPerf(activeRaceCarId);
  if (perf == null) {
    return;
  }
  const tune = getCarTune(activeRaceCarId);
  const carPhys = composeCarPhysics(perf, tune, cachedBaseSetup, pScale, fGrip, rGrip, true);
  lastDynPower = pScale;
  lastDynFrontGrip = fGrip;
  lastDynRearGrip = rGrip;
  lastDynSyncMs = elapsedMs;
  if (carPhys != null) {
    const applied = setPhysics({ cars: [carPhys] });
    if (applied.ok) {
      racePhysicsApplied = true;
    }
  }
}

export function clearRaceTuning(): void {
  nosActiveInRace = false;
  nosBottlePct = 0.0;
  nosFiringLast = false;
  lastDrawnPct = -1;
  activeRaceCarId = "";
  cachedBaseSetup = null;
  launchPhysicsSent = false;
  pendingReplaySafeNotice = false;
  lastDynPower = 1.0;
  lastDynFrontGrip = 1.0;
  lastDynRearGrip = 1.0;
  lastDynSyncMs = -1000.0;
  hide(NOS_HUD_ID);
  if (racePhysicsApplied) {
    racePhysicsApplied = false;
    resetPhysics();
  }
}

function buildNosHud(): void {
  nosHudFill = { shape: "rect", x: 18.0, y: 204.0, width: 76.0, height: 7.0, colour: "#24bfff" };
  nosHudText = { shape: "text", x: 18.0, y: 192.0, text: "NOS 100%", size: 9.0, colour: "#c6f2ff", align: "left" };
  nosHudShapes = [
    { shape: "rect", x: 14.0, y: 189.0, width: 84.0, height: 26.0, colour: "#00000080" },
    { shape: "rect", x: 18.0, y: 204.0, width: 76.0, height: 7.0, colour: "#1a2838" },
    nosHudFill,
    nosHudText,
  ];
}

function drawNosHud(firing: boolean): void {
  if (!careerState.settings.showNosHud) {
    return;
  }
  const pctInt: int = Math.round(nosBottlePct);
  if (pctInt == lastDrawnPct && firing == nosFiringLast) {
    return;
  }
  lastDrawnPct = pctInt;
  const nextW: float = 76.0 * (nosBottlePct / 100.0);
  nosHudFill.width = nextW > 0.0 ? nextW : 0.0;
  nosHudFill.colour = firing ? "#ff6830" : pctInt > 20 ? "#24bfff" : "#ffaa22";
  nosHudText.text = firing ? `NOS BOOST ${pctInt}%` : `NOS ${pctInt}%`;
  nosHudText.colour = firing ? "#ffe070" : "#c6f2ff";
  show(NOS_HUD_ID, nosHudShapes);
}

export function tickNitrousFrame(deltaMs: float): void {
  if (!nosActiveInRace || nosBottlePct <= 0.0) {
    if (nosFiringLast) {
      nosFiringLast = false;
      drawNosHud(false);
    }
    return;
  }
  const btnIdx: int = careerState.settings.nosButton;
  const btn: Button = btnIdx >= 0 && btnIdx < NOS_BUTTONS.length ? NOS_BUTTONS[btnIdx] : "select";
  const triggerHeld: boolean = held(btn) || key("n") || key("left shift");
  const throttleVal: float = axis("throttle");
  const firing: boolean = triggerHeld && throttleVal > 0.25 && nosBottlePct > 0.0;

  if (firing) {
    const me = car(0);
    if (me.ok && me.value.speedKmh > 15.0) {
      const dtSec: float = clampFloat(deltaMs / 1000.0, 0.005, 0.08);
      // Forward vector from heading (docs: x = -sin(heading), z = -cos(heading))
      const boostAccel: float = 11.5 * dtSec;
      const fx: float = -Math.sin(me.value.heading) * boostAccel;
      const fz: float = -Math.cos(me.value.heading) * boostAccel;
      push(0, fx, 0.0, fz);
      vibrate(0.4, 70);
      const rem: float = nosBottlePct - 12.5 * dtSec;
      nosBottlePct = rem > 0.0 ? rem : 0.0;
    }
  }
  drawNosHud(firing);
  nosFiringLast = firing;
}
