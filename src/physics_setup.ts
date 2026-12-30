// Pure mechanical physics composer for GT Beyond 0.7.0 (GTTS 1.8.0): tyres, Pacejka Magic Formula, suspension, and differentials.
import type {
  CarPhysics,
  CentreNumbers,
  DifferentialNumbers,
  Differentials,
  GroundCurves,
  SuspensionAxles,
  SuspensionNumbers,
  TyreAxles,
  TyreModel,
  TyreNumbers,
} from "gtts:physics";
import type { CarPerfSummary } from "./pp";
import type { CarTuneState, TireGrade } from "./types";

function clampPhys(v: float, lo: float, hi: float): float {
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

function finiteOr(v: float | nil, fallback: float): float {
  if (v == null || v != v || v < -1.0e9 || v > 1.0e9) {
    return fallback;
  }
  return v;
}

// Pacejka Magic Formula preset scaled by equipped tire compound (strictly inside GTTS 1.8.0 bounds).
export function buildMagicTyreModel(tire: TireGrade): TyreModel {
  let bLat: float = 9.5;
  let dPeak: float = 1.02;
  let cShape: float = 1.38;
  let eCurv: float = 0.05;
  switch (tire) {
    case "N1":
      bLat = 7.5;
      dPeak = 0.96;
      cShape = 1.35;
      eCurv = 0.15;
      break;
    case "N2":
      bLat = 8.2;
      dPeak = 0.98;
      cShape = 1.36;
      eCurv = 0.12;
      break;
    case "N3":
      bLat = 9.0;
      dPeak = 1.0;
      cShape = 1.38;
      eCurv = 0.1;
      break;
    case "S1":
      bLat = 9.5;
      dPeak = 1.02;
      cShape = 1.38;
      eCurv = 0.05;
      break;
    case "S2":
      bLat = 10.5;
      dPeak = 1.04;
      cShape = 1.4;
      eCurv = 0.02;
      break;
    case "S3":
      bLat = 11.5;
      dPeak = 1.06;
      cShape = 1.42;
      eCurv = 0.0;
      break;
    case "R1":
      bLat = 12.0;
      dPeak = 1.08;
      cShape = 1.42;
      eCurv = 0.1;
      break;
    case "R2":
      bLat = 13.5;
      dPeak = 1.11;
      cShape = 1.44;
      eCurv = 0.18;
      break;
    case "R3":
      bLat = 15.0;
      dPeak = 1.14;
      cShape = 1.45;
      eCurv = 0.25;
      break;
  }
  const bLong: float = clampPhys(bLat * 1.25, 0.1, 100.0);
  return {
    kind: "magic",
    long: { b: bLong, c: cShape, d: dPeak, e: clampPhys(eCurv + 0.05, -10.0, 1.0) },
    lat: { b: clampPhys(bLat, 0.1, 100.0), c: cShape, d: dPeak, e: clampPhys(eCurv, -10.0, 1.0) },
    loadSensitivity: 0.12,
    ellipse: 0.92,
    relaxationLong: 0.15,
    relaxationLat: 0.35,
  };
}

// Smooth post-peak road grip curves that remove the harsh cliff while staying inside 2..32 points.
export function buildSmoothRoadCurves(): GroundCurves {
  return {
    limit: [
      [0.0, 1.0],
      [0.22, 1.06],
      [0.55, 1.03],
      [1.0, 0.96],
      [2.5, 0.9],
      [10.0, 0.88],
    ],
    slipLat: [
      [0.0, 0.0],
      [4.0, 0.72],
      [9.0, 1.02],
      [16.0, 1.0],
      [30.0, 0.93],
      [90.0, 0.86],
    ],
  };
}

function buildAxleSuspension(
  level: int,
  baseAxle: SuspensionNumbers | nil,
  springMult: float,
  dampingRatio: float,
  rideHeightMm: float,
  camber: float,
  toe: float
): SuspensionNumbers | nil {
  if (level < 1 || baseAxle == null) {
    return null;
  }
  const presetSpring: float = level == 1 ? 1.15 : 1.3;
  const presetRoll: float = level == 1 ? 1.15 : 1.3;
  const presetHeightMm: float = level == 1 ? -10.0 : -20.0;

  let hasAny: boolean = false;
  let springVal: float | nil = null;
  let antiRollVal: float | nil = null;
  let dampVal: float | nil = null;
  let rideVal: float | nil = null;
  let travelBumpVal: float | nil = null;
  let camberVal: float | nil = null;
  let toeVal: float | nil = null;

  const totalSpringMult: float = clampPhys(presetSpring * finiteOr(springMult, 1.0), 0.5, 3.0);
  if (baseAxle.spring != null) {
    springVal = clampPhys(finiteOr(baseAxle.spring, 20000.0) * totalSpringMult, 1000.0, 1000000.0);
    hasAny = true;
  }
  if (baseAxle.antiRoll != null && baseAxle.antiRoll > 0.0) {
    antiRollVal = clampPhys(finiteOr(baseAxle.antiRoll, 0.0) * presetRoll, 0.0, 1000000.0);
    hasAny = true;
  }
  // Never emit damperBump/Rebound together with dampingRatio; only dampingRatio is sent here.
  if (level >= 2 && dampingRatio > 0.05) {
    dampVal = clampPhys(finiteOr(dampingRatio, 0.7), 0.1, 3.0);
    hasAny = true;
  }
  if (baseAxle.rideHeight != null) {
    const totalDeltaM: float = (presetHeightMm + clampPhys(finiteOr(rideHeightMm, 0.0), -40.0, 40.0)) / 1000.0;
    rideVal = clampPhys(finiteOr(baseAxle.rideHeight, 0.12) + totalDeltaM, 0.03, 0.5);
    if (baseAxle.travelBump != null && rideVal < baseAxle.travelBump) {
      travelBumpVal = Math.max(0.005, rideVal - 0.005);
    }
    hasAny = true;
  }
  if (camber < -0.05) {
    camberVal = clampPhys(finiteOr(camber, 0.0), -10.0, 0.0);
    hasAny = true;
  }
  if (level >= 2 && Math.abs(toe) > 0.02) {
    toeVal = clampPhys(finiteOr(toe, 0.0), -2.0, 2.0);
    hasAny = true;
  }

  if (!hasAny) {
    return null;
  }
  const out: SuspensionNumbers = {};
  if (springVal != null) {
    out.spring = springVal;
  }
  if (antiRollVal != null) {
    out.antiRoll = antiRollVal;
  }
  if (dampVal != null) {
    out.dampingRatio = dampVal;
  }
  if (rideVal != null) {
    out.rideHeight = rideVal;
  }
  if (travelBumpVal != null) {
    out.travelBump = travelBumpVal;
  }
  if (camberVal != null) {
    out.camber = camberVal;
  }
  if (toeVal != null) {
    out.toe = toeVal;
  }
  return out;
}

function buildSmoothRoadFor(baseTyre: TyreNumbers | nil): GroundCurves | nil {
  const full = buildSmoothRoadCurves();
  if (baseTyre == null || baseTyre.road == null) {
    return full;
  }
  let anyCurve: boolean = false;
  const out: GroundCurves = {};
  if (baseTyre.road.limit != null) {
    out.limit = full.limit;
    anyCurve = true;
  }
  if (baseTyre.road.slipLat != null) {
    out.slipLat = full.slipLat;
    anyCurve = true;
  }
  return anyCurve ? out : null;
}

function buildAxleTyre(
  baseTyre: TyreNumbers | nil,
  tireGrade: TireGrade,
  mode: string,
  gripScale: float,
  forceGrip: boolean
): TyreNumbers | nil {
  const scaleOk: boolean = forceGrip || Math.abs(gripScale - 1.0) > 0.003;
  const smoothRoad: GroundCurves | nil = mode == "smooth" ? buildSmoothRoadFor(baseTyre) : null;
  const hasModel: boolean = mode == "magic";
  if (!scaleOk && smoothRoad == null && !hasModel) {
    return null;
  }
  const out: TyreNumbers = {};
  if (scaleOk) {
    const baseGrip: float = baseTyre != null && baseTyre.grip != null ? finiteOr(baseTyre.grip, 1.0) : 1.0;
    out.grip = clampPhys(baseGrip * clampPhys(finiteOr(gripScale, 1.0), 0.1, 10.0), 0.05, 10.0);
  }
  if (smoothRoad != null) {
    out.road = smoothRoad;
  } else if (hasModel) {
    out.model = buildMagicTyreModel(tireGrade);
  }
  return out;
}

function buildLsdNumbers(preload: float, accelPct: float, decelPct: float): DifferentialNumbers {
  return {
    preload: clampPhys(finiteOr(preload, 0.0), 0.0, 10000.0),
    accel: clampPhys(finiteOr(accelPct, 0.0) / 100.0, 0.0, 1.0),
    decel: clampPhys(finiteOr(decelPct, 0.0) / 100.0, 0.0, 1.0),
  };
}

// Composes tuning factors, real mechanical suspension/differential/tyre settings, and dynamic endurance modifiers.
// Returns null when nothing differs from stock so callers can skip setPhysics().
// Set forceDynamicFields when updating live endurance modifiers so omitted fields never stay stuck at prior values.
export function composeCarPhysics(
  perf: CarPerfSummary,
  tune: CarTuneState,
  base: CarPhysics | nil,
  dynPowerScale: float,
  dynFrontGrip: float,
  dynRearGrip: float,
  forceDynamicFields: boolean = false
): CarPhysics | nil {
  const pro = tune.proSetup;
  const tyreMode: string = pro != null ? pro.tyreModel : "game";
  const pScale: float = clampPhys(finiteOr(dynPowerScale, 1.0), 0.05, 2.0);
  const fGrip: float = clampPhys(finiteOr(dynFrontGrip, 1.0), 0.1, 2.0);
  const rGrip: float = clampPhys(finiteOr(dynRearGrip, 1.0), 0.1, 2.0);

  const powerMult: float = clampPhys(perf.powerMult * pScale, 0.1, 4.0);
  const weightMult: float = clampPhys(perf.weightMult, 0.65, 1.5);
  const avgDynGrip: float = (fGrip + rGrip) * 0.5;
  const baseGripMult: float = base != null ? perf.gripMult : perf.gripMult * avgDynGrip;
  const gripMult: float = clampPhys(baseGripMult, 0.1, 2.5);
  const brakeMult: float = clampPhys(perf.brakeMult, 0.7, 2.5);
  const downforceMult: float = clampPhys(perf.downforceMult, 0.7, 3.0);

  const hasPower: boolean = forceDynamicFields || Math.abs(powerMult - 1.0) > 0.005;
  const hasWeight: boolean = Math.abs(weightMult - 1.0) > 0.005;
  const hasGrip: boolean = (forceDynamicFields && base == null) || Math.abs(gripMult - 1.0) > 0.005;
  const hasBrakes: boolean = Math.abs(brakeMult - 1.0) > 0.005;
  const hasDownforce: boolean = Math.abs(downforceMult - 1.0) > 0.005;

  let tyresOut: TyreAxles | nil = null;
  let suspOut: SuspensionAxles | nil = null;
  let diffOut: Differentials | nil = null;

  if (base != null) {
    const tf = buildAxleTyre(base.tyres?.front, tune.tire, tyreMode, fGrip, forceDynamicFields);
    const tr = buildAxleTyre(base.tyres?.rear, tune.tire, tyreMode, rGrip, forceDynamicFields);
    if (tf != null || tr != null) {
      tyresOut = {};
      if (tf != null) {
        tyresOut.front = tf;
      }
      if (tr != null) {
        tyresOut.rear = tr;
      }
    }

    if (tune.suspension >= 1) {
      const fSpring: float = pro != null ? pro.frontSpringMult : 1.0;
      const rSpring: float = pro != null ? pro.rearSpringMult : 1.0;
      const fDamp: float = pro != null ? pro.frontDampingRatio : 0.0;
      const rDamp: float = pro != null ? pro.rearDampingRatio : 0.0;
      const fRide: float = pro != null ? pro.frontRideHeightMm : 0.0;
      const rRide: float = pro != null ? pro.rearRideHeightMm : 0.0;
      const fCamber: float = pro != null ? pro.frontCamber : 0.0;
      const rCamber: float = pro != null ? pro.rearCamber : 0.0;
      const fToe: float = pro != null ? pro.frontToe : 0.0;
      const rToe: float = pro != null ? pro.rearToe : 0.0;

      const sf = buildAxleSuspension(tune.suspension, base.suspension?.front, fSpring, fDamp, fRide, fCamber, fToe);
      const sr = buildAxleSuspension(tune.suspension, base.suspension?.rear, rSpring, rDamp, rRide, rCamber, rToe);
      if (sf != null || sr != null) {
        suspOut = {};
        if (sf != null) {
          suspOut.front = sf;
        }
        if (sr != null) {
          suspOut.rear = sr;
        }
      }
    }

    if (tune.suspension >= 2 && pro != null) {
      const wantsLsd: boolean = pro.lsdPreload > 0.5 || pro.lsdAccel > 0.5 || pro.lsdDecel > 0.5;
      const wantsSplit: boolean = pro.centreTorqueSplit >= 5.0;
      const baseDiff = base.differential;
      let anyDiff: boolean = false;
      const nextDiff: Differentials = {};
      if (wantsLsd && baseDiff != null) {
        if (baseDiff.front != null) {
          nextDiff.front = buildLsdNumbers(pro.lsdPreload, pro.lsdAccel, pro.lsdDecel);
          anyDiff = true;
        }
        if (baseDiff.rear != null) {
          nextDiff.rear = buildLsdNumbers(pro.lsdPreload, pro.lsdAccel, pro.lsdDecel);
          anyDiff = true;
        }
      }
      // Only emit torqueSplit on AWD cars that expose it (never on viscous coupling cars).
      if (wantsSplit && baseDiff?.centre?.torqueSplit != null) {
        const centre: CentreNumbers = {
          torqueSplit: clampPhys(finiteOr(pro.centreTorqueSplit, 35.0) / 100.0, 0.0, 0.9),
        };
        nextDiff.centre = centre;
        anyDiff = true;
      }
      if (anyDiff) {
        diffOut = nextDiff;
      }
    }
  }

  if (!hasPower && !hasWeight && !hasGrip && !hasBrakes && !hasDownforce && tyresOut == null && suspOut == null && diffOut == null) {
    return null;
  }

  return {
    car: 0,
    power: hasPower ? powerMult : undefined,
    weight: hasWeight ? weightMult : undefined,
    grip: hasGrip ? gripMult : undefined,
    brakes: hasBrakes ? brakeMult : undefined,
    downforce: hasDownforce ? downforceMult : undefined,
    tyres: tyresOut ?? undefined,
    suspension: suspOut ?? undefined,
    differential: diffOut ?? undefined,
  };
}
