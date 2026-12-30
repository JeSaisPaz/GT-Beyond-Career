// Shared data types for GT Beyond Career.
import type { TyreName } from "gtts:gameplay";
import type { SceneChange } from "gtts:scene";

export type HallId =
  | "beginner"
  | "amateur"
  | "pro"
  | "extreme"
  | "endurance"
  | "japan"
  | "europe"
  | "america"
  | "rally"
  | "beyond"
  | "onemake"
  | "special"
  | "bounty";

export type LicenceTier = "none" | "nat_b" | "nat_a" | "int_b" | "int_a" | "super";

export type SceneMood = "day" | "sunset" | "twilight" | "night" | "fog" | "overcast";

export type TireGrade = TyreName;

export type PrizeMode = "fixed" | "roulette";

export type EventKind = "cup" | "endurance" | "mission" | "time_attack" | "speed_trial" | "bounty";

export interface EntryRules {
  readonly maxPP: int;
  readonly maxTire: TireGrade;
  readonly drivetrain?: string[];
  readonly countries?: string[];
  readonly makers?: string[];
  readonly yearMin?: int;
  readonly yearMax?: int;
  readonly maxLengthMm?: int;
  readonly maxMassKg?: int;
  readonly minPowerPs?: int;
  readonly roadOnly?: boolean;
  readonly raceOnly?: boolean;
  readonly stockOnly?: boolean;
  readonly rallySurface?: "dirt" | "snow" | "any";
  readonly nameContains?: string[];
}

export type TyreModelMode = "game" | "smooth" | "magic";

export interface ProSetupState {
  tyreModel: TyreModelMode;
  frontSpringMult: float;
  rearSpringMult: float;
  frontDampingRatio: float;
  rearDampingRatio: float;
  frontRideHeightMm: float;
  rearRideHeightMm: float;
  frontCamber: float;
  rearCamber: float;
  frontToe: float;
  rearToe: float;
  lsdPreload: float;
  lsdAccel: float;
  lsdDecel: float;
  centreTorqueSplit: float;
}

export interface RoundDef {
  readonly id: string;
  readonly course: string;
  readonly laps: int;
  readonly futureCourse?: string;
  readonly timeOfDay?: string;
  readonly endurance?: boolean;
  readonly wearRate?: float;
  readonly fuelRate?: float;
  readonly mood?: SceneMood;
  readonly aiSkill?: int;
  readonly startType?: "grid" | "rolling" | "delayed";
  readonly playerDelaySec?: int;
  readonly opponentDelays?: int[];
  readonly goalKind?: "time" | "position" | "speed" | "stop_in_zone" | "drift_points" | "overtakes";
  readonly goalValue?: double;
  readonly startAt?: double;
  readonly finishAt?: double;
  readonly startSpeedKmh?: int;
  readonly failOn?: ("off_track" | "wall" | "car" | "spin")[];
}

export interface EventDef {
  readonly id: string;
  readonly num: int;
  readonly name: string;
  readonly origin: string;
  readonly hall: HallId;
  readonly subGroup?: string;
  readonly kind: EventKind;
  readonly recommendedLicence: LicenceTier;
  readonly rules: EntryRules;
  readonly basePrize: int;
  readonly champBonus: int;
  readonly prizeMode: PrizeMode;
  readonly prizeCar?: string;
  readonly roulette?: string[];
  readonly loanerCar?: string;
  readonly rivals?: string[];
  readonly rounds: RoundDef[];
  readonly note?: string;
}

export interface CarTuneState {
  // Owned flags & equipped levels of one car
  owned: string[];
  ecu: boolean;
  exhaust: int;      // 0..3 (Stock, Sports, Semi-Racing, Racing)
  intake: int;       // 0..2 (Stock, Sports, Racing)
  engineStage: int;  // 0..3 (NA/Turbo Stage 1..3)
  forcedInd: int;    // 0 = none, 1 = Turbo 1, 2 = Turbo 2, 3 = Turbo 3, 4 = Supercharger
  weightStage: int;  // 0..3
  brakes: int;       // 0..2 (Stock, Sports, Racing)
  aero: boolean;     // Rear Wing / Aero kit
  suspension: int;   // 0..2 (Stock, Sports, Full Custom)
  nos: boolean;      // Nitrous kit equipped
  tire: TireGrade;   // Equipped compound
  // GT Auto maintenance tracked by km driven
  km: float;         // how far this car has gone (since 0.3.0; before, the whole career's kilometres counted)
  oilFreshKm: float; // km at last oil change; fresh = +5% power for 300km, degrades past 800km
  chassisKm: float;  // km at last rigidity refresh; wears past 1200km
  // Fine setup tweaks
  rideHeight: int;
  downforceAdd: int;
  traction: int;
  proSetup?: ProSetupState; // since 0.4.0
}

export interface UsedCarListing {
  carId: string;
  colour: int;
  price: int;
  retailPrice: int;
  discountPct: int;
  mileageKm: int;
  sold: boolean;
}

export interface UsedLotState {
  day: int;
  listings: UsedCarListing[];
}

export interface WantedState {
  active: boolean;
  carId: string;
  colour: int;
  price: int;
  readyDay: int;
  categoryLabel: string;
}

export interface ActiveChampState {
  eventId: string;
  carId: string;
  colour?: int; // since 0.3.0
  roundIndex: int;
  playerPoints: int;
  aiPoints: int[];
  aiCars: string[];
  finished: boolean;
}

export interface CareerSettings {
  nerfVanillaPayouts: boolean;
  nosButton: int; // 0 = select, 1 = triangle, 2 = l, 3 = r
  enableAtmosphere: boolean;
  showNosHud: boolean;
  replaySafeMode: boolean;     // since 0.4.0: skips setPhysics/push so replays stay saveable
  physicsSteps: int;           // since 0.4.0: 1, 2, or 4 stepsPerFrame
  showTelemetryHud: boolean;   // since 0.4.0
  enableEnduranceSim: boolean; // since 0.4.0
  pitButton: int;              // since 0.4.0: 0 = select, 1 = triangle, 2 = l, 3 = r
}

// A prize roulette that is won and not yet spun to its end. `win` is drawn when it is won.
export interface WonRoulette {
  eventId: string;
  win: int;
}

export interface CareerSave {
  bootstrapped: boolean;
  freshStartDay: int;
  roundBest: { [key: string]: int };      // "eventId:roundId" -> best position (1..4)
  eventWins: { [key: string]: int };      // eventId -> championship/event win count
  eventBest: { [key: string]: int };      // eventId -> best final place in its championship (since 0.2.0)
  lastCar: string;                        // the car last driven in Single Player (since 0.2.0)
  prizesClaimed: { [key: string]: boolean };
  licenceClaimed: { [key: string]: boolean }; // "nat_b:bronze", etc.
  bountyClaimed: { [key: string]: boolean };  // "week:kind" -> true
  prizeVault: string[];                   // the prize cars that have come into the garage
  owedCars: string[];                     // those that wait for room there (since 0.3.0)
  roulettes: WonRoulette[];               // since 0.3.0
  colourDriven: { [carId: string]: int }; // of a model owned in several colours, the one driven (since 0.3.0)
  vouchersWanted: int;
  vouchersTuning: int;
  totalCareerRaces: int;
  totalCareerWins: int;
  totalCareerEarned: int;
  settings: CareerSettings;
}

export interface TuningPartDef {
  readonly id: string;
  readonly category: "engine" | "forced" | "chassis" | "handling" | "tires" | "nitrous";
  readonly cost: int;
  readonly powerBonusPct: int;
  readonly weightDeltaPct: int;
  readonly gripBonusPct: int;
  readonly brakeBonusPct: int;
  readonly aeroBonusPct: int;
  readonly ppDelta: int;
  readonly tireValue?: TireGrade;
  readonly field: string;
  readonly level: int;
}

export interface LicenceBlockDef {
  readonly tier: LicenceTier;
  readonly blocks: string[];
  readonly bronzeBonus: int;
  readonly silverBonus: int;
  readonly goldBonus: int;
  readonly payoutPct: int;
}

export interface HallMeta {
  readonly id: HallId;
  readonly x: int; // where pictures/hall_<id>.png lies on pictures/map.png, in dots of the 480x272 screen
  readonly y: int;
  readonly width: int;
  readonly height: int;
}

export interface ScenePresetMap {
  readonly [key: string]: SceneChange;
}
