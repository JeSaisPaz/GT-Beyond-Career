// The cars of the garage, one by one: the parts and the wear of each, how far it has gone, and the prize cars that are
// still to come. The game counts a car by its model and its colour, so that is what a car is here too.
import { statistics } from "gtts:career";
import { carSpec, colours, currentCar, giveCar, selectCar, setup } from "gtts:cars";
import type { CarsResult, CarView } from "gtts:cars";
import { car, race } from "gtts:gameplay";
import { findEventById } from "./catalog";
import { careerState, copyProSetup, defaultTuneForCar, ensureCareerSettings, saveCareer, saveTunes, setTuneStore, tuneStore } from "./state";
import type { CarTuneState } from "./types";

// ---- which car

let ownedCache: { [carId: string]: int[] } = {};

// The garage may have changed: a car came or went, or the player was in the game's own menus.
export function garageChanged(): void {
  ownedCache = {};
}

// The colours of a model that stand in the garage. The library lists no garage, but it reads settings of owned cars only.
export function ownedColours(carId: string): int[] {
  const known = ownedCache[carId];
  if (known != null) {
    return known;
  }
  const out: int[] = [];
  const all = colours(carId);
  if (all.ok) {
    for (const paint of all.value) {
      if (setup(carId, paint.index).ok) {
        out.push(paint.index);
      }
    }
  }
  ownedCache[carId] = out;
  return out;
}

function tuneKey(carId: string, colour: int): string {
  return `${carId}:${colour}`;
}

// The car the player drives. The game knows it only inside Single Player; outside, it is the one he drove there last.
export function drivenCar(): CarsResult<CarView> {
  const now = currentCar();
  const last = careerState.lastCar;
  if (last == "" || (now.ok && now.value.carId != "") || !selectCar(last, colourKept(last)).ok) {
    return now;
  }
  return currentCar();
}

export function rememberCar(): void {
  const now = currentCar();
  if (!now.ok || now.value.carId == "") {
    return;
  }
  const { carId, colour } = now.value;
  if (carId != careerState.lastCar || careerState.colourDriven[carId] != colour) {
    careerState.lastCar = carId;
    careerState.colourDriven[carId] = colour;
    saveCareer();
  }
}

// Of a model owned in several colours, the one driven.
export function drivenColour(carId: string): int {
  const now = currentCar();
  return now.ok && now.value.carId == carId ? now.value.colour : colourKept(carId);
}

// While he drives another car it is the colour driven last, else the one that already has parts, else the first.
function colourKept(carId: string): int {
  const owned = ownedColours(carId);
  if (owned.length == 0) {
    return 0;
  }
  const chosen = careerState.colourDriven[carId];
  if (chosen != null && owned.includes(chosen)) {
    return chosen;
  }
  for (const colour of owned) {
    if (tuneStore[tuneKey(carId, colour)] != null) {
      return colour;
    }
  }
  return owned[0];
}

export function chooseColour(carId: string, colour: int): void {
  careerState.colourDriven[carId] = colour;
  selectCar(carId, colour);
  saveCareer();
}

export function colourName(carId: string, colour: int): string {
  const all = colours(carId);
  const found = all.ok ? all.value.find((paint) => paint.index == colour) : null;
  return found == null ? "" : found.name;
}

// ---- its parts

export function getCarTune(carId: string): CarTuneState {
  const key = tuneKey(carId, drivenColour(carId));
  const known = tuneStore[key];
  if (known != null) {
    return known;
  }
  const fresh = defaultTuneForCar(carId);
  tuneStore[key] = fresh;
  return fresh;
}

function copyOfTune(from: CarTuneState, km: float): CarTuneState {
  return {
    owned: from.owned.slice(),
    ecu: from.ecu,
    exhaust: from.exhaust,
    intake: from.intake,
    engineStage: from.engineStage,
    forcedInd: from.forcedInd,
    weightStage: from.weightStage,
    brakes: from.brakes,
    aero: from.aero,
    suspension: from.suspension,
    nos: from.nos,
    tire: from.tire,
    oilFreshKm: from.oilFreshKm,
    chassisKm: from.chassisKm,
    km,
    rideHeight: from.rideHeight,
    downforceAdd: from.downforceAdd,
    traction: from.traction,
    proSetup: copyProSetup(from.proSetup),
  };
}

// Up to 0.2.0 all cars of a model shared their parts, and wear followed the kilometres of the whole career. Each car
// owned now gets what they shared, in the condition it was in: its own count begins where the career's stands.
function splitSharedTunes(km: float): void {
  const next: { [key: string]: CarTuneState } = {};
  let shared: boolean = false;
  for (const key of Object.keys(tuneStore)) {
    if (key.includes(":")) {
      next[key] = tuneStore[key];
      continue;
    }
    shared = true;
    const owned = ownedColours(key);
    for (const colour of owned.length > 0 ? owned : [0]) {
      const own = copyOfTune(tuneStore[key], km);
      const at = tuneKey(key, colour);
      next[at] = own;
    }
  }
  if (shared) {
    setTuneStore(next);
    saveTunes();
  }
}

// ---- how far it has gone

let onTrack: string = ""; // the key of the player's own car in the race, "" when it is lent
let trackKm: float = 0.0; // what it has gone since that was last written down
let sinceLook: float = 0.0;
let lastMs: int = 0; // the race's clock then, which stands still in a pause

// Whether the car on the course is this model: the game lends cars for its own challenges.
export function drivesOnTrack(carId: string): boolean {
  const me = car(0);
  return !me.ok || me.value.carId == carId;
}

// The race begins. lent: the event gives the player its car.
export function enterTrack(lent: boolean): void {
  leaveTrack();
  const mine = drivenCar();
  if (!lent && mine.ok && mine.value.carId != "" && drivesOnTrack(mine.value.carId)) {
    getCarTune(mine.value.carId);
    onTrack = tuneKey(mine.value.carId, drivenColour(mine.value.carId));
  }
}

// Each frame of a race. The game's own count leaves out a race that is given up, so the way is measured: four times a
// second is close enough.
export function tickOdometer(deltaMs: float): void {
  if (onTrack == "") {
    return;
  }
  sinceLook = sinceLook + deltaMs;
  if (sinceLook < 250.0) {
    return;
  }
  sinceLook = 0.0;
  const state = race();
  const me = car(0);
  if (me.ok && state.ok && state.value.phase == "racing") {
    if (state.value.timeMs > lastMs) {
      trackKm = trackKm + me.value.speedKmh * (state.value.timeMs - lastMs).toFloat() / 3600000.0;
    }
    lastMs = state.value.timeMs;
  }
}

// The race is over, given up or begun again: writes down how far the car has gone.
export function leaveTrack(): void {
  const tune = onTrack == "" ? null : tuneStore[onTrack];
  if (tune != null && trackKm > 0.0) {
    tune.km = tune.km + trackKm;
    saveTunes();
  }
  onTrack = "";
  trackKm = 0.0;
  sinceLook = 0.0;
  lastMs = 0;
}

// ---- prize cars

export function carName(carId: string): string {
  const spec = carSpec(carId);
  return spec.ok ? spec.value.name : carId;
}

// The garage takes a few of each model and colour, so another colour may still have room.
function putInGarage(carId: string): boolean {
  const all = colours(carId);
  const count: int = all.ok && all.value.length > 0 ? all.value.length : 1;
  for (let colour = 0; colour < count; colour++) {
    const given = giveCar(carId, colour);
    if (given.ok) {
      careerState.prizeVault.push(carId);
      garageChanged();
      return true;
    }
    if (given.code != "garage_full") {
      return false;
    }
  }
  return false;
}

// Gives a car the player has won, at once or as soon as the garage has room. Whether it is there now.
export function awardCar(carId: string): boolean {
  if (putInGarage(carId)) {
    return true;
  }
  careerState.owedCars.push(carId);
  return false;
}

// Hands over what now fits: the names of those cars.
export function handOverOwedCars(): string[] {
  const names: string[] = [];
  const left: string[] = [];
  for (const carId of careerState.owedCars) {
    if (putInGarage(carId)) {
      names.push(carName(carId));
    } else {
      left.push(carId);
    }
  }
  if (names.length > 0) {
    careerState.owedCars = left;
    saveCareer();
  }
  return names;
}

// Up to 0.2.0 a prize car was gone for good when the garage was full. The vault has all that did arrive.
function findLostPrizes(): string[] {
  const arrived: string[] = careerState.prizeVault.slice();
  const lost: string[] = [];
  for (const eventId of Object.keys(careerState.prizesClaimed)) {
    const ev = findEventById(eventId);
    if (ev == null || ev.prizeMode == "roulette" || ev.prizeCar == null || ev.prizeCar == "") {
      continue;
    }
    const at: int = arrived.indexOf(ev.prizeCar);
    if (at >= 0) {
      arrived.splice(at, 1);
    } else {
      lost.push(ev.prizeCar);
    }
  }
  return lost;
}

// Brings a save of 0.1.0 or 0.2.0 up to date, once its parts are read.
export function upgradeSave(): void {
  const settingsChanged: boolean = ensureCareerSettings(careerState);
  const old: boolean = careerState.owedCars == null || careerState.roulettes == null || careerState.colourDriven == null || settingsChanged;
  garageChanged();
  if (careerState.colourDriven == null) {
    careerState.colourDriven = {};
  }
  if (careerState.roulettes == null) {
    careerState.roulettes = [];
  }
  if (careerState.owedCars == null) {
    careerState.owedCars = findLostPrizes();
  }
  const stats = statistics();
  const km: float = stats.ok ? stats.value.kilometres : 0.0;
  splitSharedTunes(km);
  if (old) {
    saveCareer();
  }
}
