// Deterministic GT5/GT6-style Performance Points (PP) calculator and event eligibility validator.
import { carSpec, makers } from "gtts:cars";
import type { CarSpec } from "gtts:cars";
import { text } from "gtts:ui";
import { TIRE_LABELS, TUNING_PARTS, tireRank } from "./constants";
import { getCarTune } from "./garage";
import type { CarTuneState, EntryRules, TireGrade } from "./types";

export interface CarPerfSummary {
  readonly carId: string;
  readonly name: string;
  readonly basePs: int;
  readonly effectivePs: int;
  readonly baseKg: int;
  readonly effectiveKg: int;
  readonly powerMult: float;
  readonly weightMult: float;
  readonly gripMult: float;
  readonly brakeMult: float;
  readonly downforceMult: float;
  readonly oilStatus: string;
  readonly oilFactor: float;
  readonly chassisStatus: string;
  readonly chassisFactor: float;
  readonly tire: TireGrade;
  readonly pp: int;
  readonly isRaceCar: boolean;
  readonly isStock: boolean;
}

export interface EligibilityResult {
  readonly eligible: boolean;
  readonly reasons: string[];
  readonly perf: CarPerfSummary | nil;
}

export function inferBasePower(spec: CarSpec): int {
  if (spec.powerPs > 0) {
    return spec.powerPs;
  }
  if (spec.price >= 3500000) {
    return 860;
  }
  if (spec.price >= 1800000) {
    return 760;
  }
  if (spec.price >= 800000) {
    return 560;
  }
  if (spec.price >= 300000) {
    return 460;
  }
  if (spec.category >= 2) {
    return 380;
  }
  return 180;
}

export function inferBaseMass(spec: CarSpec): int {
  if (spec.massKg > 0) {
    return spec.massKg;
  }
  if (spec.price >= 3500000) {
    return 580;
  }
  if (spec.price >= 1500000) {
    return 900;
  }
  if (spec.category >= 2) {
    return 1080;
  }
  return 1250;
}

export function oilFactorFor(tune: CarTuneState): float {
  const since: float = tune.km - tune.oilFreshKm;
  if (since < 0.0) {
    return 1.05;
  }
  if (since <= 300.0) {
    return 1.05;
  }
  if (since <= 800.0) {
    return 1.0;
  }
  if (since <= 1500.0) {
    return 0.97;
  }
  return 0.94;
}

export function oilStatusText(factor: float): string {
  if (factor > 1.02) {
    return "Fresh (+5% HP)";
  }
  if (factor >= 0.99) {
    return "Clean (Normal)";
  }
  if (factor >= 0.96) {
    return "Aging (-3% HP)";
  }
  return "Worn (-6% HP)";
}

export function chassisFactorFor(tune: CarTuneState): float {
  const since: float = tune.km - tune.chassisKm;
  if (since <= 1200.0) {
    return 1.0;
  }
  if (since <= 2500.0) {
    return 0.97;
  }
  return 0.94;
}

export function chassisStatusText(factor: float): string {
  if (factor >= 0.99) {
    return "Rigid (100%)";
  }
  if (factor >= 0.96) {
    return "Flexing (-3% Grip)";
  }
  return "Fatigued (-6% Grip)";
}

export function isTuneStock(tune: CarTuneState): boolean {
  return (
    !tune.ecu &&
    tune.exhaust == 0 &&
    tune.intake == 0 &&
    tune.engineStage == 0 &&
    tune.forcedInd == 0 &&
    tune.weightStage == 0 &&
    tune.brakes == 0 &&
    !tune.aero &&
    tune.suspension == 0 &&
    !tune.nos
  );
}

export function computeStockPP(spec: CarSpec): int {
  const basePs: int = inferBasePower(spec);
  const baseKg: int = inferBaseMass(spec);
  const denomKg: float = baseKg > 400 ? baseKg.toFloat() : 400.0;
  const pw: float = basePs.toFloat() / denomKg;
  let pp: float = 150.0 + 205.0 * Math.sqrt(pw * 10.0);

  if (spec.drivetrain == "FF") {
    pp = pp - 6.0;
  } else if (spec.drivetrain == "4WD" || spec.drivetrain == "MR") {
    pp = pp + 6.0;
  }

  const isRace: boolean = spec.category >= 2 || spec.name.toLowerCase().includes("race car") || spec.name.toLowerCase().includes("formula");
  if (isRace) {
    pp = pp + 26.0;
  }
  if (spec.name.toLowerCase().includes("formula") || spec.price >= 3500000) {
    if (pp < 890.0) {
      pp = 890.0;
    }
  }
  if (pp < 220.0) {
    pp = 220.0;
  }
  if (pp > 920.0) {
    pp = 920.0;
  }
  return Math.round(pp);
}

export function evaluateCarPerf(carId: string): CarPerfSummary | nil {
  const res = carSpec(carId);
  if (!res.ok) {
    return null;
  }
  const spec = res.value;
  const tune = getCarTune(carId);

  let powerBonusPct: int = 0;
  let weightDeltaPct: int = 0;
  let gripBonusPct: int = 0;
  let brakeBonusPct: int = 0;
  let aeroBonusPct: int = 0;

  for (const part of TUNING_PARTS) {
    let active: boolean = false;
    if (part.field == "ecu" && tune.ecu) {
      active = true;
    } else if (part.field == "exhaust" && tune.exhaust == part.level) {
      active = true;
    } else if (part.field == "intake" && tune.intake == part.level) {
      active = true;
    } else if (part.field == "engineStage" && tune.engineStage == part.level) {
      active = true;
    } else if (part.field == "forcedInd" && tune.forcedInd == part.level) {
      active = true;
    } else if (part.field == "weightStage" && tune.weightStage == part.level) {
      active = true;
    } else if (part.field == "brakes" && tune.brakes == part.level) {
      active = true;
    } else if (part.field == "aero" && tune.aero) {
      active = true;
    } else if (part.field == "suspension" && tune.suspension == part.level) {
      active = true;
    }
    if (active) {
      powerBonusPct = powerBonusPct + part.powerBonusPct;
      weightDeltaPct = weightDeltaPct + part.weightDeltaPct;
      gripBonusPct = gripBonusPct + part.gripBonusPct;
      brakeBonusPct = brakeBonusPct + part.brakeBonusPct;
      aeroBonusPct = aeroBonusPct + part.aeroBonusPct;
    }
  }

  const oilFactor: float = oilFactorFor(tune);
  const chassisFactor: float = chassisFactorFor(tune);

  const powerMult: float = (1.0 + powerBonusPct.toFloat() / 100.0) * oilFactor;
  let weightMult: float = 1.0 + weightDeltaPct.toFloat() / 100.0;
  if (weightMult < 0.72) {
    weightMult = 0.72;
  }
  const gripMult: float = (1.0 + gripBonusPct.toFloat() / 100.0) * chassisFactor;
  const brakeMult: float = 1.0 + brakeBonusPct.toFloat() / 100.0;
  const downforceMult: float = 1.0 + (aeroBonusPct + tune.downforceAdd).toFloat() / 100.0;

  const basePs: int = inferBasePower(spec);
  const baseKg: int = inferBaseMass(spec);
  const effectivePs: int = Math.round(basePs.toFloat() * powerMult);
  const effectiveKg: int = Math.round(baseKg.toFloat() * weightMult);

  const effDenomKg: float = effectiveKg > 400 ? effectiveKg.toFloat() : 400.0;
  const pw: float = effectivePs.toFloat() / effDenomKg;
  let pp: float = 150.0 + 205.0 * Math.sqrt(pw * 10.0);

  if (spec.drivetrain == "FF") {
    pp = pp - 6.0;
  } else if (spec.drivetrain == "4WD" || spec.drivetrain == "MR") {
    pp = pp + 6.0;
  }

  const isRace: boolean =
    spec.category >= 2 ||
    spec.name.toLowerCase().includes("race car") ||
    spec.name.toLowerCase().includes("touring car") ||
    spec.name.toLowerCase().includes("rally car") ||
    spec.name.toLowerCase().includes("formula");
  if (isRace) {
    pp = pp + 24.0;
  }
  if (tune.aero) {
    pp = pp + 14.0;
  }
  if (tune.suspension == 1) {
    pp = pp + 6.0;
  } else if (tune.suspension == 2) {
    pp = pp + 12.0;
  }
  if (tune.brakes == 1) {
    pp = pp + 4.0;
  } else if (tune.brakes == 2) {
    pp = pp + 8.0;
  }
  if (tune.nos) {
    pp = pp + 12.0;
  }

  // Tire grade PP contribution relative to S1 baseline
  const tRank: int = tireRank(tune.tire);
  pp = pp + (tRank - 3).toFloat() * 7.0;

  if (spec.name.toLowerCase().includes("formula") || spec.price >= 3500000) {
    if (pp < 890.0) {
      pp = 890.0;
    }
  }
  if (pp < 220.0) {
    pp = 220.0;
  }
  if (pp > 950.0) {
    pp = 950.0;
  }

  return {
    carId,
    name: spec.name,
    basePs,
    effectivePs,
    baseKg,
    effectiveKg,
    powerMult,
    weightMult,
    gripMult,
    brakeMult,
    downforceMult,
    oilStatus: oilStatusText(oilFactor),
    oilFactor,
    chassisStatus: chassisStatusText(chassisFactor),
    chassisFactor,
    tire: tune.tire,
    pp: Math.round(pp),
    isRaceCar: isRace,
    isStock: isTuneStock(tune),
  };
}

let brands: string[] = [];

// Whether a brand of the game is the one a rule asks for: "alfa" is alfaromeo too, but the short "ac" only ac, not acura.
export function isMaker(label: string, want: string): boolean {
  const brand = label.toLowerCase();
  return brand == want || (want.length > 2 && brand.includes(want));
}

// Whether the game (with its mods) has a car of a brand the event asks for.
export function hasCarFor(rules: EntryRules): boolean {
  if (rules.makers == null || rules.makers.length == 0) {
    return true;
  }
  if (brands.length == 0) {
    const all = makers();
    if (!all.ok) {
      return true;
    }
    brands = all.value.map((maker): string => maker.makerId);
  }
  for (const want of rules.makers) {
    if (brands.some((brand: string): boolean => isMaker(brand, want))) {
      return true;
    }
  }
  return false;
}

function makerName(makerId: string): string {
  return makerId.length <= 3 ? makerId.toUpperCase() : makerId.charAt(0).toUpperCase() + makerId.slice(1);
}

export function makersText(wanted: string[]): string {
  return wanted.map((maker: string): string => makerName(maker)).join(", ");
}

export function countriesText(wanted: string[]): string {
  return wanted.length == 1 ? text(`from_${wanted[0]}`) : text("from_EU");
}

// The models a cup is for, such as "MX-5, Roadster, Miata"; no more than three of them.
export function modelsText(wanted: string[]): string {
  const names: string[] = [];
  for (const one of wanted) {
    if (one.startsWith("_") || names.length == 3) {
      continue;
    }
    names.push(one.length <= 3 || one.includes("-") || one.charCodeAt(1) < 58 ? one.toUpperCase() : one.charAt(0).toUpperCase() + one.slice(1));
  }
  return names.join(", ");
}

// known: what evaluateCarPerf(carId) gave, for a check against many events.
export function checkCarEligibility(carId: string, rules: EntryRules, known?: CarPerfSummary): EligibilityResult {
  const res = carSpec(carId);
  const perf = known ?? evaluateCarPerf(carId);
  if (!res.ok || perf == null) {
    return { eligible: false, reasons: [text("whyNoCar")], perf: null };
  }
  const spec = res.value;
  const reasons: string[] = [];

  if (perf.pp > rules.maxPP) {
    reasons.push(text("whyPoints", [`${perf.pp}`, `${rules.maxPP}`]));
  }
  if (rules.rallySurface == null && tireRank(perf.tire) > tireRank(rules.maxTire)) {
    reasons.push(text("whyTyres", [TIRE_LABELS[rules.maxTire] ?? rules.maxTire]));
  }
  if (rules.drivetrain != null && rules.drivetrain.length > 0) {
    if (!rules.drivetrain.includes(spec.drivetrain)) {
      reasons.push(text("whyDrive", [rules.drivetrain.join("/")]));
    }
  }
  if (rules.countries != null && rules.countries.length > 0) {
    if (!rules.countries.includes(spec.countryCode)) {
      reasons.push(text("whyCars", [countriesText(rules.countries)]));
    }
  }
  if (rules.makers != null && rules.makers.length > 0) {
    let matched: boolean = false;
    for (const want of rules.makers) {
      if (isMaker(spec.makerLabel, want) || isMaker(spec.tunerLabel, want)) {
        matched = true;
      }
    }
    if (!matched) {
      reasons.push(text("whyCars", [makersText(rules.makers)]));
    }
  }
  if (rules.yearMin != null && spec.year > 0 && spec.year < rules.yearMin) {
    reasons.push(text("whyFrom", [`${rules.yearMin}`]));
  }
  if (rules.yearMax != null && spec.year > 0 && spec.year > rules.yearMax) {
    reasons.push(text("whyUpTo", [`${rules.yearMax}`]));
  }
  if (rules.maxLengthMm != null && spec.lengthMm > 0 && spec.lengthMm > rules.maxLengthMm) {
    reasons.push(text("whyLong", [`${rules.maxLengthMm}`]));
  }
  if (rules.maxMassKg != null && perf.effectiveKg > rules.maxMassKg) {
    reasons.push(text("whyHeavy", [`${perf.effectiveKg}`, `${rules.maxMassKg}`]));
  }
  if (rules.minPowerPs != null && perf.effectivePs < rules.minPowerPs) {
    reasons.push(text("whyWeak", [`${perf.effectivePs}`, `${rules.minPowerPs}`]));
  }
  if (rules.roadOnly == true && perf.isRaceCar) {
    reasons.push(text("whyRoad"));
  }
  if (rules.raceOnly == true && !perf.isRaceCar) {
    reasons.push(text("whyRace"));
  }
  if (rules.stockOnly == true && !perf.isStock) {
    reasons.push(text("whyStock"));
  }
  if (rules.nameContains != null && rules.nameContains.length > 0) {
    const lowerName = spec.name.toLowerCase();
    const lowerId = carId.toLowerCase();
    let okName: boolean = false;
    for (const needle of rules.nameContains) {
      const n = needle.toLowerCase();
      if (lowerName.includes(n) || lowerId.includes(n)) {
        okName = true;
      }
    }
    if (!okName) {
      reasons.push(text("whyOnly", [modelsText(rules.nameContains)]));
    }
  }

  return { eligible: reasons.length == 0, reasons, perf };
}
