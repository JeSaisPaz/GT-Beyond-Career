// Persistent gtts:save storage, fresh-start economy bootstrap, and per-car tune store.
import { credits, day, setCredits, statistics } from "gtts:career";
import { carSpec } from "gtts:cars";
import { getObject, setObject } from "gtts:save";
import { FRESH_START_CREDITS } from "./constants";
import type {
  ActiveChampState,
  CareerSave,
  CareerSettings,
  CarTuneState,
  EventDef,
  ProSetupState,
  TireGrade,
  UsedLotState,
  WantedState,
} from "./types";

const KEY_CAREER: string = "career_v1";
const KEY_TUNES: string = "tunes_v1";
const KEY_USED_LOT: string = "used_lot_v1";
const KEY_WANTED: string = "wanted_v1";
const KEY_CHAMP: string = "active_champ_v1";

export let careerState: CareerSave = defaultCareerSave();
export let tuneStore: { [key: string]: CarTuneState } = {}; // by model and colour, "s2000_99:3" (garage.ts)
export let usedLotState: UsedLotState = { day: 0, listings: [] };
export let wantedState: WantedState = {
  active: false,
  carId: "",
  colour: 0,
  price: 0,
  readyDay: 0,
  categoryLabel: "",
};
export let activeChamp: ActiveChampState | nil = null;
export let pendingTickerMsg: string = "";

export function defaultCareerSave(): CareerSave {
  return {
    bootstrapped: false,
    freshStartDay: 1,
    roundBest: {},
    eventWins: {},
    eventBest: {},
    lastCar: "",
    prizesClaimed: {},
    licenceClaimed: {},
    bountyClaimed: {},
    prizeVault: [],
    owedCars: [],
    roulettes: [],
    colourDriven: {},
    vouchersWanted: 0,
    vouchersTuning: 0,
    totalCareerRaces: 0,
    totalCareerWins: 0,
    totalCareerEarned: 0,
    settings: defaultCareerSettings(),
  };
}

export function defaultCareerSettings(): CareerSettings {
  return {
    nerfVanillaPayouts: true,
    nosButton: 0, // 0 = select
    enableAtmosphere: true,
    showNosHud: true,
    replaySafeMode: false,
    physicsSteps: 1,
    showTelemetryHud: false,
    enableEnduranceSim: true,
    pitButton: 1, // 1 = triangle (avoids colliding with default SELECT NOS button)
  };
}

export function ensureCareerSettings(save: CareerSave): boolean {
  let changed: boolean = false;
  if (save.settings == null) {
    save.settings = defaultCareerSettings();
    return true;
  }
  const s = save.settings;
  if (s.replaySafeMode == null) {
    s.replaySafeMode = false;
    changed = true;
  }
  if (s.physicsSteps == null || (s.physicsSteps != 1 && s.physicsSteps != 2 && s.physicsSteps != 4)) {
    s.physicsSteps = 1;
    changed = true;
  }
  if (s.showTelemetryHud == null) {
    s.showTelemetryHud = false;
    changed = true;
  }
  if (s.enableEnduranceSim == null) {
    s.enableEnduranceSim = true;
    changed = true;
  }
  if (s.pitButton == null || s.pitButton < 0 || s.pitButton > 3) {
    s.pitButton = 1;
    changed = true;
  }
  return changed;
}

export function defaultProSetup(): ProSetupState {
  return {
    tyreModel: "game",
    frontSpringMult: 1.0,
    rearSpringMult: 1.0,
    frontDampingRatio: 0.0,
    rearDampingRatio: 0.0,
    frontRideHeightMm: 0.0,
    rearRideHeightMm: 0.0,
    frontCamber: 0.0,
    rearCamber: 0.0,
    frontToe: 0.0,
    rearToe: 0.0,
    lsdPreload: 0.0,
    lsdAccel: 0.0,
    lsdDecel: 0.0,
    centreTorqueSplit: 0.0,
  };
}

export function copyProSetup(from?: ProSetupState): ProSetupState {
  if (from == null) {
    return defaultProSetup();
  }
  return {
    tyreModel: from.tyreModel,
    frontSpringMult: from.frontSpringMult,
    rearSpringMult: from.rearSpringMult,
    frontDampingRatio: from.frontDampingRatio,
    rearDampingRatio: from.rearDampingRatio,
    frontRideHeightMm: from.frontRideHeightMm,
    rearRideHeightMm: from.rearRideHeightMm,
    frontCamber: from.frontCamber,
    rearCamber: from.rearCamber,
    frontToe: from.frontToe,
    rearToe: from.rearToe,
    lsdPreload: from.lsdPreload,
    lsdAccel: from.lsdAccel,
    lsdDecel: from.lsdDecel,
    centreTorqueSplit: from.centreTorqueSplit,
  };
}

export function ensureProSetup(tune: CarTuneState): ProSetupState {
  if (tune.proSetup == null) {
    tune.proSetup = defaultProSetup();
  }
  return tune.proSetup;
}

export function hasCustomProSetup(pro?: ProSetupState): boolean {
  if (pro == null) {
    return false;
  }
  if (pro.tyreModel != "game") {
    return true;
  }
  return (
    Math.abs(pro.frontSpringMult - 1.0) > 0.01 ||
    Math.abs(pro.rearSpringMult - 1.0) > 0.01 ||
    pro.frontDampingRatio > 0.05 ||
    pro.rearDampingRatio > 0.05 ||
    Math.abs(pro.frontRideHeightMm) > 0.5 ||
    Math.abs(pro.rearRideHeightMm) > 0.5 ||
    pro.frontCamber < -0.05 ||
    pro.rearCamber < -0.05 ||
    Math.abs(pro.frontToe) > 0.02 ||
    Math.abs(pro.rearToe) > 0.02 ||
    pro.lsdPreload > 0.5 ||
    pro.lsdAccel > 0.5 ||
    pro.lsdDecel > 0.5 ||
    pro.centreTorqueSplit >= 5.0
  );
}

export function defaultTireForCategory(category: int, powerPs: int): TireGrade {
  if (category >= 2 || powerPs >= 550) {
    return "R1";
  }
  if (powerPs >= 260) {
    return "S1";
  }
  return "N3";
}

export function defaultTuneForCar(carId: string): CarTuneState {
  const spec = carSpec(carId);
  const baseTire: TireGrade = spec.ok
    ? defaultTireForCategory(spec.value.category, spec.value.powerPs)
    : "S1";
  return {
    owned: [`tire_${baseTire}`],
    ecu: false,
    exhaust: 0,
    intake: 0,
    engineStage: 0,
    forcedInd: 0,
    weightStage: 0,
    brakes: 0,
    aero: false,
    suspension: 0,
    nos: false,
    tire: baseTire,
    km: 0.0,
    oilFreshKm: -350.0, // starts stock (not fresh +5% until first oil change)
    chassisKm: 0.0,
    rideHeight: 0,
    downforceAdd: 0,
    traction: 1,
    proSetup: defaultProSetup(),
  };
}

export function setTuneStore(next: { [key: string]: CarTuneState }): void {
  tuneStore = next;
}

export function setActiveChamp(next: ActiveChampState | nil): void {
  activeChamp = next;
}

export function saveCareer(): void {
  setObject(KEY_CAREER, careerState);
}

export function saveTunes(): void {
  setObject(KEY_TUNES, tuneStore);
}

export function saveUsedLot(): void {
  setObject(KEY_USED_LOT, usedLotState);
}

export function saveWanted(): void {
  setObject(KEY_WANTED, wantedState);
}

export function saveActiveChamp(): void {
  if (activeChamp == null) {
    setObject(KEY_CHAMP, { empty: true });
  } else {
    setObject(KEY_CHAMP, activeChamp);
  }
}

export function loadAllState(): void {
  const savedCareer = getObject(KEY_CAREER);
  if (savedCareer.ok) {
    careerState = savedCareer.value as CareerSave;
    ensureCareerSettings(careerState);
    if (careerState.eventBest == null) {
      careerState.eventBest = {}; // a save of 0.1.0
    }
    if (careerState.lastCar == null) {
      careerState.lastCar = "";
    }
  } else {
    careerState = defaultCareerSave();
  }

  const savedTunes = getObject(KEY_TUNES);
  if (savedTunes.ok) {
    tuneStore = savedTunes.value as { [key: string]: CarTuneState };
  } else {
    tuneStore = {};
  }

  const savedLot = getObject(KEY_USED_LOT);
  if (savedLot.ok) {
    usedLotState = savedLot.value as UsedLotState;
  } else {
    usedLotState = { day: 0, listings: [] };
  }

  const savedWanted = getObject(KEY_WANTED);
  if (savedWanted.ok) {
    wantedState = savedWanted.value as WantedState;
  } else {
    wantedState = { active: false, carId: "", colour: 0, price: 0, readyDay: 0, categoryLabel: "" };
  }

  const savedChamp = getObject(KEY_CHAMP);
  if (savedChamp.ok) {
    const raw = savedChamp.value as { empty?: boolean; eventId?: string };
    if (raw.empty == true || raw.eventId == null || raw.eventId == "") {
      activeChamp = null;
    } else {
      activeChamp = savedChamp.value as ActiveChampState;
    }
  } else {
    activeChamp = null;
  }
}

export function bootstrapFreshStartIfNeeded(): boolean {
  if (careerState.bootstrapped) {
    return false;
  }
  const today = day();
  const money = credits();
  const stats = statistics();
  careerState.bootstrapped = true;
  careerState.freshStartDay = today.ok ? today.value : 1;

  // Apply fresh-start 18,500 Cr balance on brand-new careers (Day <= 2 & 0 wins & ~100k default)
  const isFreshProfile: boolean =
    (!today.ok || today.value <= 2) &&
    (!stats.ok || stats.value.wins == 0) &&
    (!money.ok || money.value >= 90000);
  if (isFreshProfile) {
    setCredits(FRESH_START_CREDITS);
    saveCareer();
    return true;
  }
  saveCareer();
  return false;
}

export function setPendingTicker(msg: string): void {
  pendingTickerMsg = msg;
}

export function consumePendingTicker(): string {
  const out = pendingTickerMsg;
  pendingTickerMsg = "";
  return out;
}

export function roundKey(eventId: string, roundId: string): string {
  return `${eventId}:${roundId}`;
}

export function bestPositionForRound(eventId: string, roundId: string): int {
  const pos = careerState.roundBest[roundKey(eventId, roundId)];
  return pos != null ? pos : 0;
}

export function recordRoundFinish(eventId: string, roundId: string, position: int): void {
  if (position <= 0) {
    return;
  }
  const key = roundKey(eventId, roundId);
  const prev = careerState.roundBest[key];
  if (prev == null || prev == 0 || position < prev) {
    careerState.roundBest[key] = position;
  }
}

export function recordSeriesFinish(eventId: string, place: int): void {
  const prev = careerState.eventBest[eventId] ?? 0;
  if (prev == 0 || place < prev) {
    careerState.eventBest[eventId] = place;
  }
}

// The player's best place in an event, 0 for none: in its championship, or in all its rounds driven one by one
// (then the weakest of them counts).
export function eventPlace(ev: EventDef): int {
  if ((careerState.eventWins[ev.id] ?? 0) > 0) {
    return 1;
  }
  const series: int = careerState.eventBest[ev.id] ?? 0;
  let weakest: int = 0;
  for (const rd of ev.rounds) {
    const best = bestPositionForRound(ev.id, rd.id);
    if (best == 0) {
      return series;
    }
    if (best > weakest) {
      weakest = best;
    }
  }
  return series == 0 || weakest < series ? weakest : series;
}
