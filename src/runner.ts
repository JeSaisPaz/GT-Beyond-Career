// Career Race, Dual-Entry Championship, Driving Mission, Dynamic AI Grid, Scene Atmosphere, and GT3 Prize Roulette runner.
import { addCredits } from "gtts:career";
import { carSpec, cars, colours, selectCar } from "gtts:cars";
import type { CarSpec } from "gtts:cars";
import { courses, launchChallenge, launchRace } from "gtts:gameplay";
import type { CourseInfo, OpponentSpec, RaceResult } from "gtts:gameplay";
import { resetScene, setScene } from "gtts:scene";
import { playSound } from "gtts:sound";
import { formatCredits, random } from "gtts:time";
import { ask, closePage, notify, openPage, text, updatePage } from "gtts:ui";
import type { PageFrame } from "gtts:ui";
import { findEventById } from "./catalog";
import { SCENE_MOODS, VANILLA_NERF_KEEP_PCT } from "./constants";
import { armEnduranceForRace, clearEndurance } from "./endurance";
import { awardCar, drivenCar, drivenColour } from "./garage";
import { checkAndAwardLicenceBonuses, getLicencePayoutBonusPct } from "./licences";
import { checkCarEligibility, computeStockPP, isMaker } from "./pp";
import {
  activeChamp,
  careerState,
  recordRoundFinish,
  recordSeriesFinish,
  saveActiveChamp,
  saveCareer,
  setActiveChamp,
  setPendingTicker,
} from "./state";
import { buildPlayerPhysicsForCar, buildPlayerSetupForCar, clearRaceTuning, noteLaunchPhysicsSent } from "./tuning";
import type { EntryRules, EventDef, RoundDef, SceneMood, WonRoulette } from "./types";

// courses() of GTTS 1.3.0 gives this one with a broken "ô".
const courseNames: { [courseId: string]: string } = { montecarlo_ps2: "Côte d'Azur" };
let courseCache: CourseInfo[] | nil = null;

function allCourses(): CourseInfo[] {
  if (courseCache == null) {
    const res = courses();
    courseCache = res.ok ? res.value : [];
  }
  return courseCache;
}

export function resetCourseCache(): void {
  courseCache = null;
}

// Resolves optional custom .gttrack (futureCourse) and timeOfDay against loaded courses().
export function resolveRoundCourse(round: RoundDef): { courseId: string; timeOfDay?: string } {
  const list = allCourses();
  let chosen: CourseInfo | nil = null;
  if (round.futureCourse != null && round.futureCourse != "") {
    chosen = list.find((each) => each.courseId == round.futureCourse) ?? null;
  }
  const courseId: string = chosen != null ? chosen.courseId : round.course;
  if (chosen == null) {
    chosen = list.find((each) => each.courseId == courseId) ?? null;
  }
  let timeOfDay: string | undefined = undefined;
  if (round.timeOfDay != null && round.timeOfDay != "" && chosen != null && chosen.timesOfDay != null) {
    const match = chosen.timesOfDay.find((t) => t.id == round.timeOfDay);
    if (match != null) {
      timeOfDay = match.id;
    }
  }
  return { courseId, timeOfDay };
}

export function courseName(round: RoundDef): string {
  const resolved = resolveRoundCourse(round);
  if (courseNames[resolved.courseId] == null) {
    const course = allCourses().find((each) => each.courseId == resolved.courseId) ?? null;
    courseNames[resolved.courseId] = course == null ? resolved.courseId : course.reverse ? text("courseReverse", [course.name]) : course.name;
  }
  return courseNames[resolved.courseId];
}

export function lapsText(round: RoundDef): string {
  return round.laps == 1 ? text("lap") : text("laps", [`${round.laps}`]);
}

// Such as "High Speed Ring, 2 laps".
export function roundText(round: RoundDef): string {
  return `${courseName(round)}, ${lapsText(round)}`;
}

// What a mission or a bounty is about, in the player's language.
export function noteText(ev: EventDef): string {
  const given = ev.rounds[0].goalValue;
  const goal: int = given == null ? 0 : Math.round(given);
  return text(ev.note ?? "", [`${goal}`, `${ev.rules.maxPP}`, `${ev.rules.maxPP + 50}`, formatCredits(scaledPrizes(ev.basePrize)[0])]);
}

// Returns true if the course surface is tarmac so tyre setup fields are accepted by gtts:setup.
export function isCoursePaved(courseId: string, rules: EntryRules): boolean {
  const info = allCourses().find((each) => each.courseId == courseId) ?? null;
  if (info != null) {
    return info.surface == "tarmac";
  }
  const low: string = courseId.toLowerCase();
  if (
    low.includes("grandcanyon") ||
    low.includes("tahiti_maze") ||
    low.includes("nursnow") ||
    low.includes("yosemite_dirt") ||
    low.includes("smtsouth") ||
    low.includes("icerace") ||
    low.includes("_dirt") ||
    low.includes("_snow")
  ) {
    return false;
  }
  if (rules.rallySurface != null) {
    return low.includes("capri");
  }
  return true;
}

const CHAMP_POINTS: int[] = [10, 6, 4, 3];

export let activeLaunchMood: SceneMood = "day";
export let activeLaunchCarId: string = "";
export let modLaunchActive: boolean = false;
let backFromRace: boolean = false; // the next visit to the main menu returns to the hall

let pendingOpenChampMenu: boolean = false;

// Build 3 balanced, authentic AI opponents for an event using live SpecDB filtering.
export function buildOpponentsForEvent(ev: EventDef, round: RoundDef, fixedAiCars?: string[]): OpponentSpec[] {
  const skillBase: int = round.aiSkill ?? defaultSkillForHall(ev.hall);
  const chosen: string[] = [];

  if (fixedAiCars != null && fixedAiCars.length > 0) {
    for (const c of fixedAiCars) {
      chosen.push(c);
    }
  } else if (ev.rivals != null && ev.rivals.length > 0) {
    for (const c of ev.rivals) {
      chosen.push(c);
    }
  } else {
    const all = cars();
    let pool: string[] = [];
    const sameModel: string[] = []; // of the pool, the cars a one-model or small-car event asks for
    const targetPP: int = ev.kind == "bounty" && ev.id.includes("bounty_ud") ? ev.rules.maxPP + 50 : ev.rules.maxPP;
    const minPP: int = targetPP - 65 > 220 ? targetPP - 65 : 220;
    const maxPP: int = targetPP + 15;

    if (all.ok) {
      for (const id of all.value) {
        const sp = carSpec(id);
        if (!sp.ok) {
          continue;
        }
        const pp = computeStockPP(sp.value);
        if (pp < minPP || pp > maxPP) {
          continue;
        }
        if (ev.rules.drivetrain != null && ev.rules.drivetrain.length > 0 && !ev.rules.drivetrain.includes(sp.value.drivetrain)) {
          continue;
        }
        if (ev.rules.countries != null && ev.rules.countries.length > 0 && !ev.rules.countries.includes(sp.value.countryCode)) {
          continue;
        }
        if (ev.rules.makers != null && ev.rules.makers.length > 0) {
          let okMk = false;
          for (const w of ev.rules.makers) {
            if (isMaker(sp.value.makerLabel, w) || isMaker(sp.value.tunerLabel, w)) {
              okMk = true;
            }
          }
          if (!okMk) {
            continue;
          }
        }
        if (ev.rules.yearMin != null && sp.value.year > 0 && sp.value.year < ev.rules.yearMin) {
          continue;
        }
        if (ev.rules.yearMax != null && sp.value.year > 0 && sp.value.year > ev.rules.yearMax) {
          continue;
        }
        if (ev.rules.roadOnly == true && sp.value.category >= 2) {
          continue;
        }
        if (ev.rules.raceOnly == true && sp.value.category < 2) {
          continue;
        }
        pool.push(id);
        if (fitsModelRules(ev.rules, id, sp.value)) {
          sameModel.push(id);
        }
      }
      if (sameModel.length > 0) {
        pool = sameModel;
      }
    }

    // Fallback to relaxed PP pool if strict filter returned fewer than 3 cars
    if (pool.length < 3 && sameModel.length == 0 && all.ok) {
      for (const id of all.value) {
        const sp = carSpec(id);
        if (!sp.ok) {
          continue;
        }
        const pp = computeStockPP(sp.value);
        if (pp >= minPP - 40 && pp <= maxPP + 40) {
          pool.push(id);
        }
        if (pool.length >= 24) {
          break;
        }
      }
    }

    const fallback: string[] = ["civic_r_97", "s2000_99", "rx7_rs_00"];
    for (let i = 0; i < 3; i++) {
      if (pool.length > 0) {
        const idx: int = random(0, pool.length - 1);
        chosen.push(pool[idx]);
      } else {
        chosen.push(fallback[i]);
      }
    }
  }

  const resolved = resolveRoundCourse(round);
  const paved: boolean = isCoursePaved(resolved.courseId, ev.rules);
  const out: OpponentSpec[] = [];
  const delays = round.opponentDelays ?? [];
  for (let i = 0; i < chosen.length && i < 3; i++) {
    let skill: int = skillBase + (2 - i) * 3;
    if (skill < 30) {
      skill = 30;
    }
    if (skill > 100) {
      skill = 100;
    }
    const delaySec: int = i < delays.length ? delays[i] : 0;
    const paints = colours(chosen[i]);
    out.push({
      carId: chosen[i],
      aiSkill: skill,
      startDelaySeconds: delaySec > 0 ? delaySec : undefined,
      colour: paints.ok && paints.value.length > 0 ? paints.value[i % paints.value.length].index : 0,
      setup: paved ? { tyresFront: ev.rules.maxTire, tyresRear: ev.rules.maxTire } : undefined,
    });
  }
  return out;
}

function fitsModelRules(rules: EntryRules, carId: string, spec: CarSpec): boolean {
  if (rules.maxLengthMm != null && spec.lengthMm > rules.maxLengthMm) {
    return false;
  }
  const names = rules.nameContains;
  if (names == null || names.length == 0) {
    return true;
  }
  const label: string = `${spec.name} ${carId}`.toLowerCase();
  return names.some((name: string): boolean => label.includes(name));
}

function defaultSkillForHall(hall: string): int {
  switch (hall) {
    case "beginner":
      return 48;
    case "amateur":
      return 64;
    case "pro":
      return 78;
    case "extreme":
      return 88;
    case "endurance":
      return 82;
    case "rally":
      return 74;
    default:
      return 70;
  }
}

export function scaledPrizes(basePrize: int): int[] {
  const bonusPct: int = getLicencePayoutBonusPct();
  const mult: float = (100 + bonusPct).toFloat() / 100.0;
  const p1: int = Math.round(basePrize.toFloat() * mult);
  const p2: int = Math.round(p1.toFloat() * 0.6);
  const p3: int = Math.round(p1.toFloat() * 0.35);
  const p4: int = Math.round(p1.toFloat() * 0.15);
  return [p1, p2, p3, p4];
}

export function applySceneForActiveRace(): void {
  if (!careerState.settings.enableAtmosphere || activeLaunchMood == "day") {
    return;
  }
  const preset = SCENE_MOODS[activeLaunchMood];
  if (preset != null) {
    setScene(preset);
  }
}

export function clearSceneAfterRace(): void {
  activeLaunchMood = "day";
  resetScene();
}

export function handleVanillaRaceNerf(prize: int): void {
  if (!careerState.settings.nerfVanillaPayouts || prize <= 0) {
    return;
  }
  const scaled: int = Math.round(prize.toFloat() * VANILLA_NERF_KEEP_PCT.toFloat() / 100.0);
  const keep: int = scaled > 100 ? scaled : 100;
  const deduct: int = prize - keep;
  if (deduct > 0) {
    addCredits(-deduct);
    setPendingTicker(text("nerfNotice"));
  }
}

// Launch a single round (Dual Entry: Single Race, Mission, Time Attack, Speed Trial, or Bounty).
export function launchSingleRound(ev: EventDef, roundIndex: int, onError: (msg: string) => void): void {
  if (roundIndex < 0 || roundIndex >= ev.rounds.length) {
    return;
  }
  const round = ev.rounds[roundIndex];

  let playerCar: string = "";
  if (ev.loanerCar != null && ev.loanerCar != "") {
    playerCar = ev.loanerCar;
  } else {
    const cur = drivenCar();
    if (!cur.ok || cur.value.carId == "") {
      onError(text("whyNoCar"));
      return;
    }
    playerCar = cur.value.carId;
    const check = checkCarEligibility(playerCar, ev.rules);
    if (!check.eligible) {
      onError(check.reasons.join(". "));
      return;
    }
  }

  activeLaunchMood = round.mood ?? "day";
  activeLaunchCarId = ev.loanerCar != null ? "" : playerCar;
  modLaunchActive = true;

  const isLoaner: boolean = ev.loanerCar != null && ev.loanerCar != "";
  const resolved = resolveRoundCourse(round);
  const paved: boolean = isCoursePaved(resolved.courseId, ev.rules);
  const playerSetup = isLoaner ? undefined : buildPlayerSetupForCar(playerCar, paved);
  const playerPhysics = isLoaner ? undefined : buildPlayerPhysicsForCar(playerCar);
  armEnduranceForRace(round, ev.hall == "endurance", isLoaner ? "" : playerCar);

  // Challenge-based Special Events & Bounties (Time Attack / Speed Trial)
  if (round.goalKind != null && round.goalValue != null) {
    const res = launchChallenge({
      courseId: resolved.courseId,
      timeOfDay: resolved.timeOfDay,
      carId: isLoaner ? ev.loanerCar : undefined,
      goal: { kind: round.goalKind, value: round.goalValue },
      laps: round.laps,
      text: ev.note == null ? ev.name : noteText(ev),
      playerSetup,
      physics: playerPhysics ?? undefined,
      onEnd: (result: RaceResult): void => onSingleFinished(ev, round, result, true),
    });
    if (!res.ok) {
      modLaunchActive = false;
      clearEndurance();
      onError(res.message);
      return;
    }
    noteLaunchPhysicsSent(playerPhysics != null);
    backFromRace = true;
    closePage();
    return;
  }

  // Standard or Mission Race
  const opponents = buildOpponentsForEvent(ev, round);
  const prizes = scaledPrizes(ev.basePrize);
  const res = launchRace({
    courseId: resolved.courseId,
    timeOfDay: resolved.timeOfDay,
    laps: round.laps,
    opponents,
    prizes,
    playerCarId: isLoaner ? ev.loanerCar : undefined,
    startType: round.startType ?? "grid",
    playerStartDelaySeconds: round.playerDelaySec,
    playerSetup,
    physics: playerPhysics ?? undefined,
    onEnd: (result: RaceResult): void => onSingleFinished(ev, round, result, false),
  });
  if (!res.ok) {
    modLaunchActive = false;
    clearEndurance();
    onError(res.message);
    return;
  }
  noteLaunchPhysicsSent(playerPhysics != null);
  backFromRace = true;
  closePage();
}

function onSingleFinished(ev: EventDef, round: RoundDef, result: RaceResult, manualPayout: boolean): void {
  modLaunchActive = false;
  clearEndurance();
  clearRaceTuning();
  clearSceneAfterRace();

  careerState.totalCareerRaces = careerState.totalCareerRaces + 1;
  const won: boolean = manualPayout ? result.finished : (result.finished && result.position == 1);

  if (result.finished) {
    const pos: int = manualPayout ? 1 : result.position;
    recordRoundFinish(ev.id, round.id, pos);
    if (manualPayout) {
      const prizes = scaledPrizes(ev.basePrize);
      addCredits(prizes[0]);
      careerState.totalCareerEarned = careerState.totalCareerEarned + prizes[0];
    } else if (pos >= 1 && pos <= 4) {
      const prizes = scaledPrizes(ev.basePrize);
      careerState.totalCareerEarned = careerState.totalCareerEarned + prizes[pos - 1];
    }
  }

  if (won) {
    careerState.totalCareerWins = careerState.totalCareerWins + 1;

    // Weekly Bounties grant bonus Vouchers!
    if (ev.hall == "bounty") {
      if (careerState.bountyClaimed[ev.id] != true) {
        careerState.bountyClaimed[ev.id] = true;
        if (ev.id.includes("bounty_ta")) {
          careerState.vouchersWanted = careerState.vouchersWanted + 1;
          setPendingTicker(text("wonVoucherCar"));
        } else {
          careerState.vouchersTuning = careerState.vouchersTuning + 1;
          setPendingTicker(text("wonVoucherPart"));
        }
      }
    }

    // Single-round events (Endurance, Missions, Time Attacks, Valencia GP) award their event prize immediately
    if (ev.rounds.length == 1) {
      awardEventCompletionPrize(ev);
    } else {
      setPendingTicker(text("wonRace", [ev.name, roundText(round)]));
    }
  }

  saveCareer();
  checkAndAwardLicenceBonuses();
}

// =========================================================================
// DUAL-ENTRY FULL CHAMPIONSHIP RUNNER
// =========================================================================
export function startChampionshipSeries(ev: EventDef, onError: (msg: string) => void): void {
  let playerCar: string = "";
  if (ev.loanerCar != null && ev.loanerCar != "") {
    playerCar = ev.loanerCar;
  } else {
    const cur = drivenCar();
    if (!cur.ok || cur.value.carId == "") {
      onError(text("whyNoCar"));
      return;
    }
    playerCar = cur.value.carId;
    const check = checkCarEligibility(playerCar, ev.rules);
    if (!check.eligible) {
      onError(check.reasons.join(". "));
      return;
    }
  }

  const firstGrid = buildOpponentsForEvent(ev, ev.rounds[0]);
  const aiCars: string[] = [];
  for (const opp of firstGrid) {
    aiCars.push(opp.carId);
  }

  setActiveChamp({
    eventId: ev.id,
    carId: playerCar,
    colour: ev.loanerCar != null && ev.loanerCar != "" ? 0 : drivenColour(playerCar),
    roundIndex: 0,
    playerPoints: 0,
    aiPoints: [0, 0, 0],
    aiCars,
    finished: false,
  });
  saveActiveChamp();
  launchNextChampionshipRound((msg: string): void => {
    setActiveChamp(null); // it never began
    saveActiveChamp();
    onError(msg);
  });
}

export function launchNextChampionshipRound(onError: (msg: string) => void): void {
  if (activeChamp == null) {
    onError(text("champNone"));
    return;
  }
  const ev = findEventById(activeChamp.eventId);
  if (ev == null || activeChamp.roundIndex >= ev.rounds.length) {
    setActiveChamp(null);
    saveActiveChamp();
    onError(text("champNone"));
    return;
  }

  const round = ev.rounds[activeChamp.roundIndex];
  const isLoaner: boolean = ev.loanerCar != null && ev.loanerCar != "";
  if (!isLoaner) {
    // The series goes on in the car it was begun with, whatever the player has driven since.
    const taken = selectCar(activeChamp.carId, activeChamp.colour ?? drivenColour(activeChamp.carId));
    if (!taken.ok) {
      onError(taken.message);
      return;
    }
    const check = checkCarEligibility(activeChamp.carId, ev.rules);
    if (!check.eligible) {
      onError(check.reasons.join(". "));
      return;
    }
  }

  activeLaunchMood = round.mood ?? "day";
  activeLaunchCarId = isLoaner ? "" : activeChamp.carId;
  modLaunchActive = true;

  const opponents = buildOpponentsForEvent(ev, round, activeChamp.aiCars);
  const prizes = scaledPrizes(ev.basePrize);
  const resolved = resolveRoundCourse(round);
  const paved: boolean = isCoursePaved(resolved.courseId, ev.rules);
  const playerSetup = isLoaner ? undefined : buildPlayerSetupForCar(activeChamp.carId, paved);
  const playerPhysics = isLoaner ? undefined : buildPlayerPhysicsForCar(activeChamp.carId);
  armEnduranceForRace(round, ev.hall == "endurance", isLoaner ? "" : activeChamp.carId);

  const res = launchRace({
    courseId: resolved.courseId,
    timeOfDay: resolved.timeOfDay,
    laps: round.laps,
    opponents,
    prizes,
    playerCarId: isLoaner ? ev.loanerCar : undefined,
    startType: round.startType ?? "grid",
    playerStartDelaySeconds: round.playerDelaySec,
    playerSetup,
    physics: playerPhysics ?? undefined,
    onEnd: (result: RaceResult): void => onChampionshipRoundFinished(ev, round, result),
  });
  if (!res.ok) {
    modLaunchActive = false;
    clearEndurance();
    onError(res.message);
    return;
  }
  noteLaunchPhysicsSent(playerPhysics != null);
  backFromRace = true;
  closePage();
}

function onChampionshipRoundFinished(ev: EventDef, round: RoundDef, result: RaceResult): void {
  modLaunchActive = false;
  clearEndurance();
  clearRaceTuning();
  clearSceneAfterRace();

  if (activeChamp == null || activeChamp.eventId != ev.id) {
    return;
  }
  if (!result.finished) {
    setPendingTicker(text("champRetired", [ev.name]));
    pendingOpenChampMenu = true;
    return;
  }

  careerState.totalCareerRaces = careerState.totalCareerRaces + 1;
  recordRoundFinish(ev.id, round.id, result.position);
  if (result.position == 1) {
    careerState.totalCareerWins = careerState.totalCareerWins + 1;
  }

  // Score points from result.order (0 = player, 1..3 = AI)
  for (let place = 0; place < result.order.length && place < CHAMP_POINTS.length; place++) {
    const slot: int = result.order[place];
    const pts: int = CHAMP_POINTS[place];
    if (slot == 0) {
      activeChamp.playerPoints = activeChamp.playerPoints + pts;
    } else if (slot >= 1 && slot <= 3) {
      activeChamp.aiPoints[slot - 1] = activeChamp.aiPoints[slot - 1] + pts;
    }
  }

  activeChamp.roundIndex = activeChamp.roundIndex + 1;
  if (activeChamp.roundIndex >= ev.rounds.length) {
    // Championship complete! Check if player finished 1st overall
    let bestAi: int = 0;
    let place: int = 1;
    for (const p of activeChamp.aiPoints) {
      if (p > bestAi) {
        bestAi = p;
      }
      if (p > activeChamp.playerPoints) {
        place++;
      }
    }
    recordSeriesFinish(ev.id, place);
    const wonChamp: boolean = place == 1;
    activeChamp.finished = true;
    if (wonChamp) {
      if (ev.champBonus > 0) {
        const bonus = scaledPrizes(ev.champBonus)[0];
        addCredits(bonus);
        careerState.totalCareerEarned = careerState.totalCareerEarned + bonus;
      }
      awardEventCompletionPrize(ev);
    } else {
      setPendingTicker(text("champLost", [ev.name, `${activeChamp.playerPoints}`, `${bestAi}`]));
    }
    setActiveChamp(null);
  } else {
    setPendingTicker(text("champGoesOn", [ev.name, `${activeChamp.roundIndex}`, `${ev.rounds.length}`, `${activeChamp.playerPoints}`]));
    pendingOpenChampMenu = true;
  }

  saveActiveChamp();
  saveCareer();
  checkAndAwardLicenceBonuses();
}

function awardEventCompletionPrize(ev: EventDef): void {
  careerState.eventWins[ev.id] = (careerState.eventWins[ev.id] ?? 0) + 1;

  if (ev.prizeMode == "roulette" && ev.roulette != null && ev.roulette.length >= 2) {
    careerState.roulettes.push({ eventId: ev.id, win: random(0, ev.roulette.length - 1) });
    setPendingTicker(text("wonSpin", [ev.name]));
    return;
  }

  if (ev.prizeCar != null && ev.prizeCar != "") {
    if (careerState.prizesClaimed[ev.id] != true) {
      careerState.prizesClaimed[ev.id] = true;
      const sp = carSpec(ev.prizeCar);
      const cname = sp.ok ? sp.value.name : ev.prizeCar;
      if (awardCar(ev.prizeCar)) {
        setPendingTicker(text("wonCar", [ev.name, cname]));
      } else {
        setPendingTicker(`${text("wonEvent", [ev.name])} ${text("prizeWaits", [cname])}`);
      }
    } else {
      setPendingTicker(text("wonAgain", [ev.name]));
    }
    return;
  }

  setPendingTicker(text("wonEvent", [ev.name]));
}

// =========================================================================
// GT3-STYLE 4-CAR PRIZE ROULETTE PAGE
// =========================================================================
export function checkAndOpenPendingPostRaceUi(openHallCallback: () => void, openChampCallback: () => void): void {
  if (backFromRace) {
    backFromRace = false;
    openHallCallback();
  }
  if (openNextRoulette()) {
    return;
  }
  if (pendingOpenChampMenu && activeChamp != null) {
    pendingOpenChampMenu = false;
    openChampCallback();
  }
}

// Opens the wheel of the roulette won first, if there is one. It stays in the save until its car is handed over.
function openNextRoulette(): boolean {
  while (careerState.roulettes.length > 0) {
    const won = careerState.roulettes[0];
    const ev = findEventById(won.eventId);
    if (ev != null && ev.roulette != null && ev.roulette.length > 0) {
      openPrizeRoulettePage(won, ev.name, ev.roulette);
      return true;
    }
    careerState.roulettes.shift(); // an event this version no longer has
    saveCareer();
  }
  return false;
}

// Hands over the car of the roulette won first, which is the one on the page. Whether it is in the garage now.
function settleRoulette(carId: string): boolean {
  careerState.roulettes.shift();
  const given: boolean = awardCar(carId);
  saveCareer();
  return given;
}

function openPrizeRoulettePage(won: WonRoulette, eventName: string, cars: string[]): void {
  const winIdx: int = won.win % cars.length;
  const totalSteps: int = 16 + winIdx;
  let step: int = 0;
  let elapsedMs: float = 0.0;
  let finished: boolean = false;
  let pageId: string = "";

  const carNames: string[] = [];
  for (const cid of cars) {
    const sp = carSpec(cid);
    carNames.push(sp.ok ? sp.value.name : cid);
  }

  const rowsFor = (highlight: int): string[][] => {
    const rows: string[][] = [];
    for (let i = 0; i < carNames.length; i++) {
      rows.push([`#${i + 1}`, carNames[i], i == highlight ? (finished ? text("prizeHad") : "<<<") : ""]);
    }
    return rows;
  };

  const opened = openPage({
    title: text("rouletteTitle"),
    subtitle: eventName,
    background: "menu",
    help: text("rouletteSpins"),
    items: [
      { kind: "heading", text: text("rouletteOne") },
      { kind: "cars", id: "cars_preview", cars: cars, onPress: (): void => {} },
      { kind: "table", id: "roulette_table", head: ["", text("wayPrize"), ""], rows: rowsFor(0), marked: 0 },
      {
        kind: "button",
        id: "claim",
        text: text("rouletteSpins"),
        value: "",
        disabled: true,
        onPress: (): void => {
          closePage(pageId);
        },
      },
    ],
    // Left before the wheel stood still: the car is the player's all the same.
    onClose: (): void => {
      if (!finished) {
        finished = true;
        const name = carNames[winIdx];
        notify(text(settleRoulette(cars[winIdx]) ? "rouletteWon" : "prizeWaits", [name]));
      }
      openNextRoulette();
    },
    onFrame: (frame: PageFrame): void => {
      if (finished) {
        return;
      }
      elapsedMs = elapsedMs + frame.deltaMs;
      const intervalMs: float = 85.0 + (step.toFloat() * 18.0);
      if (elapsedMs < intervalMs) {
        return;
      }
      elapsedMs = 0.0;
      step++;
      const cur: int = step % cars.length;
      if (step >= totalSteps) {
        finished = true;
        const wonId = cars[winIdx];
        const wonName = carNames[winIdx];
        const given: boolean = settleRoulette(wonId);
        playSound("coin", 0.95);
        updatePage(pageId, {
          help: given ? text("rouletteWon", [wonName]) : text("prizeWaits", [wonName]),
          items: [
            { id: "roulette_table", rows: rowsFor(winIdx), marked: winIdx },
            { id: "claim", text: text("goOn"), value: "", disabled: false },
          ],
        });
      } else {
        playSound("cursor", 0.65);
        updatePage(pageId, {
          items: [{ id: "roulette_table", rows: rowsFor(cur), marked: cur }],
        });
      }
    },
  });
  if (opened.ok) {
    pageId = opened.value;
  }
}

export function abandonActiveChampionship(): void {
  setActiveChamp(null);
  saveActiveChamp();
  ask({ title: text("evSeries"), text: text("champQuitDone") });
}
