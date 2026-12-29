// Persistent gtts:save storage, fresh-start economy bootstrap, and per-car tune store.
import { credits, day, setCredits, statistics } from "gtts:career";
import { carSpec, currentCar, selectCar } from "gtts:cars";
import type { CarsResult, CarView } from "gtts:cars";
import { getObject, setObject } from "gtts:save";
import { FRESH_START_CREDITS } from "./constants";
import type {
  ActiveChampState,
  CarTuneState,
  CareerSave,
  EventDef,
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
export let tuneStore: { [carId: string]: CarTuneState } = {};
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
    vouchersWanted: 0,
    vouchersTuning: 0,
    totalCareerRaces: 0,
    totalCareerWins: 0,
    totalCareerEarned: 0,
    settings: {
      nerfVanillaPayouts: true,
      nosButton: 0, // 0 = select
      enableAtmosphere: true,
      showNosHud: true,
    },
  };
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
  const stats = statistics();
  const kmNow: float = stats.ok ? stats.value.kilometres : 0.0;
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
    oilFreshKm: kmNow - 350.0, // starts stock (not fresh +5% until first oil change)
    chassisKm: kmNow,
    rideHeight: 0,
    downforceAdd: 0,
    traction: 1,
  };
}

export function getCarTune(carId: string): CarTuneState {
  const existing = tuneStore[carId];
  if (existing != null) {
    return existing;
  }
  const fresh = defaultTuneForCar(carId);
  tuneStore[carId] = fresh;
  return fresh;
}

// The car the player drives. The game knows it only inside Single Player; outside, it is the one he drove there last.
export function drivenCar(): CarsResult<CarView> {
  const now = currentCar();
  if (careerState.lastCar == "" || (now.ok && now.value.carId != "") || !selectCar(careerState.lastCar).ok) {
    return now;
  }
  return currentCar();
}

export function rememberCar(): void {
  const now = currentCar();
  if (now.ok && now.value.carId != "" && now.value.carId != careerState.lastCar) {
    careerState.lastCar = now.value.carId;
    saveCareer();
  }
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
    if (careerState.settings == null) {
      careerState.settings = {
        nerfVanillaPayouts: true,
        nosButton: 0,
        enableAtmosphere: true,
        showNosHud: true,
      };
    }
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
    tuneStore = savedTunes.value as { [carId: string]: CarTuneState };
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
