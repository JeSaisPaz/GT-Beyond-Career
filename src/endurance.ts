// Scripted Endurance Hall simulation for vanilla GT Beyond 0.7.0 (GTTS 1.8.0):
// 4-wheel tyre wear & temp driven by live telemetry(0), virtual fuel tank, and manual S/F pit stops.
import { carSpec } from "gtts:cars";
import { car, race } from "gtts:gameplay";
import { hide, message, show } from "gtts:hud";
import type { RectShape, TextShape } from "gtts:hud";
import { held, key } from "gtts:input";
import type { Button } from "gtts:input";
import type { CarTelemetry } from "gtts:physics";
import { playSound } from "gtts:sound";
import { text } from "gtts:ui";
import { getCarTune } from "./garage";
import { careerState } from "./state";
import { applyDynamicRaceModifiers } from "./tuning";
import type { RoundDef, TireGrade } from "./types";

const ENDURANCE_HUD_ID: string = "gtbc_endurance";
const PIT_BUTTONS: Button[] = ["select", "triangle", "l", "r"];
const PIT_BTN_LABELS: string[] = ["SEL", "TRI", "L", "R"];

let endArmed: boolean = false;
let endActive: boolean = false;
let endWearRate: float = 1.0;
let endFuelRate: float = 1.0;
let endTire: TireGrade = "R1";
let endIsRaceCar: boolean = false;

let endPitPhase: string = "racing"; // "racing" | "requested" | "servicing"
let endWear: float[] = [100.0, 100.0, 100.0, 100.0];
let endTemp: float[] = [55.0, 55.0, 55.0, 55.0];
let endFuelL: float = 65.0;
let endFuelCapL: float = 65.0;
let endFuelSeeded: boolean = false;
let endPitTimerSec: float = 0.0;
let endPitDurationSec: float = 8.0;
let endPitStartFuel: float = 0.0;
let endPitStartWear: float[] = [100.0, 100.0, 100.0, 100.0];
let endPitBtnDown: boolean = false;
let endFuelAtLapStart: float = 65.0;
let endFuelPerLap: float = 0.0;
let endLapCount: int = 0;
let endElapsedMs: float = 0.0;
let endLastHudMs: float = -1000.0;
let endLastHudSig: string = "";
let endLowFuelWarned: boolean = false;
let endOutFlashSec: float = 0.0;

// Pre-allocated HUD (10 shapes total).
const endHudBg: RectShape = { shape: "rect", x: 372.0, y: 158.0, width: 98.0, height: 66.0, colour: "#00000090" };
const endTyreBars: RectShape[] = [
  { shape: "rect", x: 378.0, y: 172.0, width: 6.0, height: 24.0, colour: "#40c040" },
  { shape: "rect", x: 386.0, y: 172.0, width: 6.0, height: 24.0, colour: "#40c040" },
  { shape: "rect", x: 394.0, y: 172.0, width: 6.0, height: 24.0, colour: "#40c040" },
  { shape: "rect", x: 402.0, y: 172.0, width: 6.0, height: 24.0, colour: "#40c040" },
];
const endFuelBg: RectShape = { shape: "rect", x: 416.0, y: 173.0, width: 48.0, height: 7.0, colour: "#1a2838" };
const endFuelFill: RectShape = { shape: "rect", x: 416.0, y: 173.0, width: 48.0, height: 7.0, colour: "#40c040" };
const endHeadText: TextShape = { shape: "text", x: 378.0, y: 161.0, text: "TYRES", size: 8, colour: "#c6d8e8", align: "left" };
const endFuelText: TextShape = { shape: "text", x: 416.0, y: 184.0, text: "F 65L", size: 8, colour: "#e8f2ff", align: "left" };
const endStatusText: TextShape = { shape: "text", x: 378.0, y: 204.0, text: "PIT: TRI", size: 8, colour: "#c6d8e8", align: "left" };
const endHudShapes: (RectShape | TextShape)[] = [
  endHudBg,
  endTyreBars[0],
  endTyreBars[1],
  endTyreBars[2],
  endTyreBars[3],
  endFuelBg,
  endFuelFill,
  endHeadText,
  endFuelText,
  endStatusText,
];

function endClamp(v: float, lo: float, hi: float): float {
  if (v != v) {
    return lo;
  }
  if (v < lo) {
    return lo;
  }
  if (v > hi) {
    return hi;
  }
  return v;
}

function compoundWearMult(tire: TireGrade): float {
  switch (tire) {
    case "N1":
      return 0.65;
    case "N2":
      return 0.72;
    case "N3":
      return 0.8;
    case "S1":
      return 0.9;
    case "S2":
      return 1.02;
    case "S3":
      return 1.15;
    case "R1":
      return 1.15;
    case "R2":
      return 1.35;
    case "R3":
      return 1.55;
  }
  return 1.0;
}

// Piecewise linear grip curve matching the GT Beyond endurance spec, with cold/overheat tyre temp scaling.
export function enduranceWearGrip(wearPct: float, tempC: float): float {
  const w: float = endClamp(wearPct, 0.0, 100.0);
  let grip: float = 1.0;
  if (w >= 70.0) {
    grip = 1.0;
  } else if (w >= 30.0) {
    grip = 0.84 + ((w - 30.0) / 40.0) * 0.16;
  } else {
    grip = 0.58 + (w / 30.0) * 0.26;
  }
  let tempMod: float = 1.0;
  if (tempC < 65.0) {
    tempMod = 0.95 + (endClamp(tempC, 25.0, 65.0) - 25.0) / 40.0 * 0.05;
  } else if (tempC > 112.0) {
    tempMod = 1.0 - (endClamp(tempC, 112.0, 150.0) - 112.0) / 38.0 * 0.07;
  }
  return grip * tempMod;
}

function wearColour(pct: float): string {
  if (pct >= 70.0) {
    return "#40c040";
  }
  if (pct >= 40.0) {
    return "#e8c820";
  }
  if (pct >= 20.0) {
    return "#ff8420";
  }
  return "#e83830";
}

function resetEnduranceRuntime(): void {
  endActive = false;
  endPitPhase = "racing";
  endWear = [100.0, 100.0, 100.0, 100.0];
  endTemp = [55.0, 55.0, 55.0, 55.0];
  endFuelCapL = endIsRaceCar ? 100.0 : 65.0;
  endFuelL = endFuelCapL;
  endFuelSeeded = false;
  endPitTimerSec = 0.0;
  endPitDurationSec = 8.0;
  endPitStartFuel = endFuelCapL;
  endPitStartWear = [100.0, 100.0, 100.0, 100.0];
  endPitBtnDown = false;
  endFuelAtLapStart = endFuelCapL;
  endFuelPerLap = 0.0;
  endLapCount = 0;
  endElapsedMs = 0.0;
  endLastHudMs = -1000.0;
  endLastHudSig = "";
  endLowFuelWarned = false;
  endOutFlashSec = 0.0;
}

export function armEnduranceForRace(round: RoundDef, isEnduranceHall: boolean, carId: string): void {
  const wants: boolean = round.endurance == true || isEnduranceHall;
  endArmed = wants;
  endWearRate = round.wearRate != null ? round.wearRate : 1.0;
  endFuelRate = round.fuelRate != null ? round.fuelRate : 1.0;
  const spec = carId != "" ? carSpec(carId) : null;
  endIsRaceCar = spec != null && spec.ok && spec.value.category >= 2;
  if (carId != "") {
    endTire = getCarTune(carId).tire;
  } else {
    endTire = "R1";
  }
}

export function isEnduranceArmed(): boolean {
  return endArmed && careerState.settings.enableEnduranceSim;
}

export function isEnduranceNeeded(): boolean {
  return endActive && careerState.settings.enableEnduranceSim && !careerState.settings.replaySafeMode;
}

export function startEnduranceOnGrid(): void {
  resetEnduranceRuntime();
  if (!endArmed || !careerState.settings.enableEnduranceSim || careerState.settings.replaySafeMode) {
    return;
  }
  endActive = true;
  endHeadText.text = text("endHudTyres");
  drawEnduranceHud(true);
}

export function pauseEnduranceForReplay(): void {
  resetEnduranceRuntime();
  hide(ENDURANCE_HUD_ID);
}

export function clearEndurance(): void {
  endArmed = false;
  resetEnduranceRuntime();
  hide(ENDURANCE_HUD_ID);
}

export function enduranceSnapshot(): {
  active: boolean;
  pitPhase: string;
  wear: float[];
  tempC: float[];
  fuelL: float;
  fuelCapL: float;
  lapsLeft: float;
} {
  const lapsLeft: float = endFuelPerLap > 0.2 ? endFuelL / endFuelPerLap : 99.0;
  return {
    active: endActive,
    pitPhase: endPitPhase,
    wear: endWear.slice(),
    tempC: endTemp.slice(),
    fuelL: endFuelL,
    fuelCapL: endFuelCapL,
    lapsLeft,
  };
}

function drawEnduranceHud(force: boolean): void {
  if (!endActive) {
    return;
  }
  if (!force && endElapsedMs - endLastHudMs < 190.0) {
    return;
  }
  const fuelPct: float = endFuelCapL > 0.0 ? endClamp(endFuelL / endFuelCapL, 0.0, 1.0) : 0.0;
  const pitIdx: int = careerState.settings.pitButton >= 0 && careerState.settings.pitButton < PIT_BTN_LABELS.length
    ? careerState.settings.pitButton
    : 1;
  const fuelInt: int = Math.round(endFuelL);
  let lapsNote: string = "";
  if (endFuelPerLap > 0.2) {
    const est: int = Math.floor(endFuelL / endFuelPerLap);
    lapsNote = ` ${est}L`;
  }
  const fLine: string = `${fuelInt}L${lapsNote}`;
  let sLine: string = "";
  let sCol: string = "#c6d8e8";
  if (endPitPhase == "servicing") {
    sLine = text("endPitSvc", [`${Math.ceil(endPitTimerSec)}`]);
    sCol = "#ffe070";
  } else if (endPitPhase == "requested") {
    sLine = text("endPitReq");
    sCol = "#ffbb33";
  } else if (endOutFlashSec > 0.0) {
    sLine = text("endPitOut");
    sCol = "#60f080";
  } else if (endFuelL <= 0.0) {
    sLine = text("endLowFuel");
    sCol = "#ff4840";
  } else {
    sLine = text("endPitHint", [PIT_BTN_LABELS[pitIdx]]);
  }

  const sig: string = `${Math.round(endWear[0])},${Math.round(endWear[1])},${Math.round(endWear[2])},${Math.round(endWear[3])}|${fLine}|${sLine}`;
  if (!force && sig == endLastHudSig) {
    return;
  }
  endLastHudSig = sig;
  endLastHudMs = endElapsedMs;

  for (let i = 0; i < 4; i++) {
    const h: float = Math.max(1.0, (endClamp(endWear[i], 0.0, 100.0) / 100.0) * 24.0);
    endTyreBars[i].height = h;
    endTyreBars[i].y = 196.0 - h;
    endTyreBars[i].colour = wearColour(endWear[i]);
  }
  endFuelFill.width = Math.max(1.0, fuelPct * 48.0);
  endFuelFill.colour = fuelPct <= 0.12 ? "#e83830" : fuelPct <= 0.25 ? "#ff9820" : "#40c040";
  endFuelText.text = fLine;
  endStatusText.text = sLine;
  endStatusText.colour = sCol;
  show(ENDURANCE_HUD_ID, endHudShapes);
}

export function enduranceOnLap(carIndex: int, lap: int, replay: boolean): void {
  if (!endActive || replay || carIndex != 0) {
    return;
  }
  endLapCount = endLapCount + 1;
  if (endPitPhase != "servicing" && endFuelAtLapStart > endFuelL) {
    const used: float = endFuelAtLapStart - endFuelL;
    if (used > 0.2) {
      endFuelPerLap = endFuelPerLap > 0.2 ? endFuelPerLap * 0.6 + used * 0.4 : used;
    }
  }
  endFuelAtLapStart = endFuelL;

  const st = race();
  const isFinalLap: boolean = st.ok && st.value.laps > 0 && lap >= st.value.laps;
  if (endPitPhase == "requested" && !isFinalLap) {
    const missingFrac: float = endFuelCapL > 0.0 ? endClamp(1.0 - endFuelL / endFuelCapL, 0.0, 1.0) : 0.0;
    endPitDurationSec = endClamp(6.0 + 3.0 * missingFrac, 6.0, 9.0);
    endPitTimerSec = endPitDurationSec;
    endPitStartFuel = endFuelL;
    endPitStartWear = endWear.slice();
    endPitPhase = "servicing";
    playSound("ok", 0.8);
    message(text("pitServicingMsg"), 3.0);
    const me = car(0);
    const lim: float = me.ok && me.value.speedKmh > 60.0 ? 0.1 : 0.3;
    applyDynamicRaceModifiers(lim, 1.0, 1.0, true, endElapsedMs);
    drawEnduranceHud(true);
  }
}

export function tickEnduranceFrame(deltaMs: float, tel: CarTelemetry | nil): void {
  if (!endActive) {
    return;
  }
  if (!careerState.settings.enableEnduranceSim || careerState.settings.replaySafeMode) {
    clearEndurance();
    return;
  }
  const dtSec: float = endClamp(deltaMs / 1000.0, 0.0, 0.1);
  endElapsedMs = endElapsedMs + dtSec * 1000.0;
  if (endOutFlashSec > 0.0) {
    endOutFlashSec = Math.max(0.0, endOutFlashSec - dtSec);
  }

  // Edge-triggered pit request button (also keyboard "p").
  const btnIdx: int = careerState.settings.pitButton;
  const pitBtn: Button = btnIdx >= 0 && btnIdx < PIT_BUTTONS.length ? PIT_BUTTONS[btnIdx] : "triangle";
  const down: boolean = held(pitBtn) || key("p");
  if (down && !endPitBtnDown && endPitPhase != "servicing") {
    if (endPitPhase == "racing") {
      endPitPhase = "requested";
      playSound("ok", 0.75);
      message(text("pitRequestedMsg"), 2.5);
    } else {
      endPitPhase = "racing";
      playSound("cancel", 0.65);
      message(text("pitCanceledMsg"), 2.0);
    }
    drawEnduranceHud(true);
  }
  endPitBtnDown = down;

  // Seed virtual tank capacity from real telemetry once available.
  if (!endFuelSeeded && tel != null) {
    endFuelSeeded = true;
    if (tel.fuel > 10.0) {
      endFuelCapL = endClamp(tel.fuel, 40.0, 120.0);
    } else {
      endFuelCapL = endIsRaceCar ? 100.0 : 65.0;
    }
    endFuelL = endFuelCapL;
    endFuelAtLapStart = endFuelCapL;
  }

  let powerScale: float = 1.0;
  let frontGrip: float = 1.0;
  let rearGrip: float = 1.0;
  let phaseChanged: boolean = false;

  if (endPitPhase == "servicing") {
    endPitTimerSec = endPitTimerSec - dtSec;
    const progress: float = endClamp(1.0 - endPitTimerSec / endPitDurationSec, 0.0, 1.0);
    for (let i = 0; i < 4; i++) {
      endWear[i] = endPitStartWear[i] + (100.0 - endPitStartWear[i]) * progress;
      endTemp[i] = 75.0;
    }
    endFuelL = endPitStartFuel + (endFuelCapL - endPitStartFuel) * progress;
    const speedKmh: float = tel != null ? tel.speed * 3.6 : 0.0;
    powerScale = speedKmh > 60.0 ? 0.1 : 0.3;
    if (endPitTimerSec <= 0.0) {
      endPitPhase = "racing";
      endWear = [100.0, 100.0, 100.0, 100.0];
      endTemp = [75.0, 75.0, 75.0, 75.0];
      endFuelL = endFuelCapL;
      endFuelAtLapStart = endFuelCapL;
      endLowFuelWarned = false;
      endOutFlashSec = 2.5;
      powerScale = 1.0;
      phaseChanged = true;
      playSound("coin", 0.85);
      message(text("pitDoneMsg"), 2.5);
    }
  } else if (tel != null) {
    const cMult: float = compoundWearMult(endTire);
    const speedMs: float = Math.abs(tel.speed);
    if (speedMs > 1.0) {
      for (let i = 0; i < 4; i++) {
        const w = tel.wheels[i];
        const surfaceMult: float = w.surface == "tarmac" || w.surface == "kerb" ? 1.0 : 1.45;
        const loadN: float = endClamp(w.wheelLoad, 0.0, 18000.0);
        const stress: float = w.onGround
          ? Math.abs(w.slipAngle) / 10.0 + Math.abs(w.slipRatio) + Math.max(w.used, 0.0) * 0.5
          : 0.0;
        const wearDelta: float = (loadN / 4000.0) * (0.04 + stress * 0.12) * cMult * surfaceMult * endWearRate * dtSec;
        endWear[i] = Math.max(0.0, endWear[i] - wearDelta);
        const targetTemp: float = w.onGround ? endClamp(55.0 + stress * 32.0 + (speedMs / 60.0) * 18.0, 35.0, 145.0) : 45.0;
        endTemp[i] = endTemp[i] + (targetTemp - endTemp[i]) * Math.min(1.0, dtSec * 0.35);
      }
      // Virtual fuel burn scales with throttle, RPM, and event fuelRate.
      const rpmNorm: float = endClamp(tel.rpm / 6500.0, 0.25, 1.5);
      const thr: float = endClamp(tel.throttle, 0.0, 1.0);
      const massNorm: float = tel.mass > 400.0 ? endClamp(tel.mass / 1200.0, 0.6, 1.6) : 1.0;
      const burnLps: float = (0.025 + thr * 0.145 * rpmNorm) * massNorm * endFuelRate;
      endFuelL = Math.max(0.0, endFuelL - burnLps * dtSec);
    }

    if (endFuelL <= 0.0) {
      powerScale = 0.3;
      if (!endLowFuelWarned) {
        endLowFuelWarned = true;
        phaseChanged = true;
        message(text("endLowFuelMsg"), 3.5);
      }
    }

    frontGrip = (enduranceWearGrip(endWear[0], endTemp[0]) + enduranceWearGrip(endWear[1], endTemp[1])) * 0.5;
    rearGrip = (enduranceWearGrip(endWear[2], endTemp[2]) + enduranceWearGrip(endWear[3], endTemp[3])) * 0.5;
  }

  applyDynamicRaceModifiers(powerScale, frontGrip, rearGrip, phaseChanged, endElapsedMs);
  drawEnduranceHud(phaseChanged);
}
