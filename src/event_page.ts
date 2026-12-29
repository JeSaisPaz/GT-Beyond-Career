// The page of an event: its photo, what it asks and pays, its courses to choose from, and the ways to enter.
import { carSpec } from "gtts:cars";
import { playSound } from "gtts:sound";
import { formatCredits } from "gtts:time";
import { ask, closePage, openPage, text, updatePage } from "gtts:ui";
import type { MapEvent, MapPlace, Shape } from "gtts:ui";
import { openCarPage } from "./car_page";
import { BLACK, DIM, GOLD, INK, WHITE, block, helpLine, image, numberIn, words } from "./draw";
import type { FreePage } from "./draw";
import { carName, drivenCar } from "./garage";
import { checkCarEligibility, countriesText, makersText, modelsText } from "./pp";
import { courseName, lapsText, launchSingleRound, noteText, roundText, scaledPrizes, startChampionshipSeries } from "./runner";
import { activeChamp, bestPositionForRound, careerState } from "./state";
import type { EntryRules, EventDef } from "./types";
import { openActiveChampPage, openGtPage } from "./ui";

const TILE: float = 111.5; // from one course to the next
const SHOWN: int = 4;
const CUPS: string[] = ["cup_gold", "cup_silver", "cup_bronze"];

interface Tile {
  readonly outline: string; // a picture, or "" without one
  readonly best: int;
  readonly name: string;
  readonly laps: string;
  readonly help: string;
}

interface Way {
  readonly id: string;
  readonly label: string;
  readonly help: string;
}

function isLent(ev: EventDef): boolean {
  return ev.loanerCar != null && ev.loanerCar != "";
}

// A course's name for its small tile.
function tileName(name: string): string {
  return name.replace("Circuit de la Comunitat Valenciana ", "").replace("Twin Ring ", "").replace(" Circuit East Course", " East").replace(" Short Course", " Short").replace(" Course", "").replace(" trail", "");
}

// Which cars may enter, in a few words.
function carsText(rules: EntryRules): string {
  const parts: string[] = [];
  if (rules.nameContains != null && rules.nameContains.length > 0) {
    parts.push(modelsText(rules.nameContains));
  } else if (rules.makers != null && rules.makers.length > 0) {
    parts.push(makersText(rules.makers));
  } else if (rules.countries != null && rules.countries.length > 0) {
    parts.push(countriesText(rules.countries));
  }
  if (rules.drivetrain != null && rules.drivetrain.length > 0) {
    parts.push(rules.drivetrain.join("/"));
  }
  if (rules.yearMin != null && rules.yearMax != null) {
    parts.push(`${rules.yearMin}-${rules.yearMax}`);
  } else if (rules.yearMax != null) {
    parts.push(text("carsUpTo", [`${rules.yearMax}`]));
  } else if (rules.yearMin != null) {
    parts.push(text("carsFrom", [`${rules.yearMin}`]));
  }
  if (rules.stockOnly == true) {
    parts.push(text(parts.length == 0 ? "carsOnlyStock" : "carsStock"));
  } else if (rules.raceOnly == true) {
    parts.push(text("carsRace"));
  } else if (rules.roadOnly == true && parts.length == 0) {
    parts.push(text("carsRoad"));
  }
  return parts.length == 0 ? text("carsAny") : parts.join(", ");
}

function factsOf(ev: EventDef): string[][] {
  const money: int = scaledPrizes(ev.basePrize)[0];
  const single: boolean = ev.rounds.length == 1;
  const rows: string[][] = [];
  if (isLent(ev)) {
    rows.push(["", carName(ev.loanerCar ?? ""), WHITE]); // over the whole width: the line below says it is lent
  } else {
    rows.push([text("evLimit"), ev.rules.maxPP >= 900 ? text("evNoLimit") : `${ev.rules.maxPP} PP`, WHITE]);
    rows.push([text("evCars"), carsText(ev.rules), WHITE]);
  }
  if (ev.rules.rallySurface != null) {
    rows.push([text("evSurface"), text(`surface_${ev.rules.rallySurface}`), WHITE]);
  } else {
    rows.push([text("evTyres"), text(`tyre_${ev.rules.maxTire}`), WHITE]);
  }
  rows.push([text(single ? "evWinner" : "evRace"), formatCredits(money), GOLD]);
  if (ev.champBonus > 0) {
    rows.push([text("evSeries"), formatCredits(scaledPrizes(ev.champBonus)[0]), GOLD]);
  }
  return rows;
}

function prizeText(ev: EventDef): string {
  if (ev.prizeMode == "roulette" && ev.roulette != null) {
    return " " + text("winSpins", [`${ev.roulette.length}`]);
  }
  return ev.prizeCar != null && ev.prizeCar != "" ? " " + text("winCar", [carName(ev.prizeCar)]) : "";
}

function waysOf(ev: EventDef): Way[] {
  const ways: Way[] = [];
  if (activeChamp != null && activeChamp.eventId == ev.id) {
    ways.push({
      id: "resume",
      label: text("wayResume"),
      help: text("wayResumeHelp", [`${activeChamp.roundIndex + 1}`, `${ev.rounds.length}`, `${activeChamp.playerPoints}`]),
    });
  } else if (ev.rounds.length > 1 && ev.kind == "cup") {
    ways.push({ id: "series", label: text("evSeries"), help: text("waySeriesHelp", [`${ev.rounds.length}`]) + prizeText(ev) });
  }
  if (ev.rounds.length > 1) {
    ways.push({ id: "single", label: text("waySingle"), help: text("waySingleHelp") });
  } else {
    ways.push({ id: "start", label: text("wayStart"), help: ev.note != null ? noteText(ev) : roundText(ev.rounds[0]) + "." + prizeText(ev) });
  }
  if (ev.roulette != null || (ev.prizeCar != null && ev.prizeCar != "")) {
    ways.push({ id: "prize", label: text("wayPrize"), help: text(careerState.prizesClaimed[ev.id] == true ? "wayPrizeHad" : "wayPrizeHelp") });
  }
  return ways;
}

// What does not change while the player looks at an event.
let eventPage: string = "";
let eventWays: Way[] = [];
let eventFacts: string[][] = [];
let eventReady: string = "";
let eventFits: boolean = true;
let firstTile: int = 0; // the course at the left
// Worked out once for the page: a held key goes through the courses fast.
let eventHead: Shape[] = [];
let eventTiles: Tile[] = [];
let wayPlaces: MapPlace[] = [];

function tilesOf(ev: EventDef): Tile[] {
  return ev.rounds.map((round): Tile => {
    const best: int = bestPositionForRound(ev.id, round.id);
    const course = round.course.replace("_ps2", "").replace("r_", "");
    return {
      outline: course == "yosemite_dirt_short" ? "" : `track_${course}`,
      best,
      name: tileName(courseName(round)),
      laps: lapsText(round),
      help: roundText(round) + ". " + (best >= 1 && best <= 4 ? text(`best_${best}`) + " " : "") + (ev.rounds.length > 1 ? text("tileHelp") : ""),
    };
  });
}

// All that stands still when the courses move, in eventHead and wayPlaces.
function layOut(ev: EventDef): void {
  const draw: Shape[] = [
    words(ev.name, 22.0, 27.5, 20, INK, "left", 250.0),
    words(text(`hall_${ev.hall}`), 432.0, 27.0, 16, INK, "right", 150.0),
    image(ev.hall == "bounty" ? `photo_${ev.id.split("_w")[0]}` : `photo_${ev.id}`, 20.0, 44.0, 224.0, 104.0),
    block(250.0, 128.0, 210.0, 20.0, eventFits ? "#1d3a28" : "#3a2020"),
    block(250.0, 128.0, 3.0, 20.0, eventFits ? "#6fdc8c" : "#ff7b6b"),
    words(eventReady, 259.0, 142.0, 13, eventFits ? "#6fdc8c" : "#ff9d90", "left", 194.0),
  ];
  for (let i = 0; i < eventFacts.length; i++) {
    const y: float = 59.5 + i.toFloat() * 16.2;
    draw.push(words(eventFacts[i][0], 259.0, y, 14, DIM, "left", 84.0));
    draw.push(words(eventFacts[i][1], 451.0, y, 14, eventFacts[i][2], "right", eventFacts[i][0] == "" ? 192.0 : 106.0));
  }
  wayPlaces = [];
  for (let i = 0; i < eventWays.length; i++) {
    const x: float = 20.0 + i.toFloat() * 149.33;
    draw.push(image("button", x, 218.0, 141.33, 24.0));
    draw.push(words(eventWays[i].label, x + 11.0, 235.0, 16, INK, "left", 120.0));
    wayPlaces.push({
      id: eventWays[i].id, x: Math.round(x), y: 218, width: 141, height: 24,
      draw: [
        image("button_on", x, 218.0, 141.33, 24.0),
        words(eventWays[i].label, x + 11.0, 235.0, 16, BLACK, "left", 120.0),
        helpLine(eventWays[i].help),
      ],
    });
  }
  eventHead = draw;
  eventTiles = tilesOf(ev);
}

function eventItem(ev: EventDef, chosen: string): FreePage {
  const count: int = eventTiles.length;
  const draw: Shape[] = eventHead.slice();
  const places: MapPlace[] = [{ id: "exit", x: 444, y: 11, width: 20, height: 20 }];
  for (let i = firstTile; i < count && i < firstTile + SHOWN; i++) {
    const tile = eventTiles[i];
    const x: float = 20.0 + (i - firstTile).toFloat() * TILE;
    draw.push(image("tile", x, 154.0, 105.5, 58.0));
    if (tile.outline != "") {
      draw.push(image(tile.outline, x + 3.0, 155.0, 46.0, 33.0));
    }
    if (tile.best >= 1 && tile.best <= 3) {
      draw.push(image(CUPS[tile.best - 1], x + 66.0, 157.0, 32.0, 29.0));
    }
    draw.push(words(tile.name, x + 6.0, 198.0, 11, WHITE, "left", 93.0));
    draw.push(words(tile.laps, x + 6.0, 208.5, 10, DIM, "left", 93.0));
    places.push({
      id: `r${i}`, x: Math.round(x), y: 154, width: 105, height: 58,
      draw: [
        block(x, 154.0, 105.5, 1.5, "#a9c9d8"), block(x, 210.5, 105.5, 1.5, "#a9c9d8"),
        block(x, 154.0, 1.5, 58.0, "#a9c9d8"), block(x + 104.0, 154.0, 1.5, 58.0, "#a9c9d8"),
        helpLine(tile.help),
      ],
    });
  }
  if (count > SHOWN) {
    const part: float = 440.0 / count.toFloat();
    draw.push(block(20.0, 214.0, 440.0, 1.5, "#26282b"));
    draw.push(block(20.0 + part * firstTile.toFloat(), 214.0, part * SHOWN.toFloat(), 1.5, INK));
  }
  for (const place of wayPlaces) {
    places.push(place);
  }
  return { kind: "map", id: "event", picture: "page_event", frame: false, draw, places, chosen, onPress: (press: MapEvent): void => eventPressed(ev, press), onChoose: (move: MapEvent): void => eventMoved(ev, move) };
}

function refuseEntry(why: string): void {
  playSound("cancel", 0.75);
  ask({ title: text("evRefused"), text: why });
}

function eventPressed(ev: EventDef, press: MapEvent): void {
  if (press.place == "exit") {
    closePage(eventPage);
  } else if (press.place == "resume") {
    openActiveChampPage();
  } else if (press.place == "series") {
    startChampionshipSeries(ev, refuseEntry);
  } else if (press.place == "single") {
    updatePage(eventPage, { items: [eventItem(ev, `r${firstTile}`)] });
  } else if (press.place == "start") {
    launchSingleRound(ev, 0, refuseEntry);
  } else if (press.place == "prize") {
    openPrizePage(ev);
  } else {
    launchSingleRound(ev, numberIn(press.place), refuseEntry);
  }
}

// At the last course in view the next one comes in, and the same on the left.
function eventMoved(ev: EventDef, move: MapEvent): void {
  const count: int = ev.rounds.length;
  if (count <= SHOWN || !move.place.startsWith("r") || move.place == "resume") {
    return;
  }
  const at: int = numberIn(move.place);
  if (at == firstTile + SHOWN - 1 && at < count - 1) {
    firstTile++;
  } else if (at == firstTile && firstTile > 0) {
    firstTile--;
  } else {
    return;
  }
  updatePage(eventPage, { items: [eventItem(ev, move.place)] });
}

export function openEventPage(ev: EventDef): void {
  eventWays = waysOf(ev);
  eventFacts = factsOf(ev);
  firstTile = 0;
  eventFits = true;
  eventReady = text("evLentReady");
  if (!isLent(ev)) {
    const cur = drivenCar();
    const check = checkCarEligibility(cur.ok ? cur.value.carId : "", ev.rules);
    eventFits = check.eligible;
    eventReady = check.eligible && check.perf != null ? text("evReady", [check.perf.name, `${check.perf.pp}`]) : check.reasons[0];
  }
  layOut(ev);
  eventPage = openGtPage({ title: ev.name, items: [eventItem(ev, eventWays[0].id)] });
}

function openPrizePage(ev: EventDef): void {
  const show = (carId: string): void => {
    openCarPage({
      carId,
      colour: 0,
      subtitle: text(careerState.prizesClaimed[ev.id] == true ? "prizeHad" : "wayPrize"),
      backHelp: text("backToEvent"),
    });
  };
  if (ev.prizeMode == "roulette" && ev.roulette != null) {
    openPage({
      title: text("rouletteTitle"),
      subtitle: ev.name,
      background: "page_dealer",
      items: [{ kind: "cars", id: "wheel", text: text("rouletteOne"), cars: ev.roulette, onPress: (press): void => show(press.carId) }],
    });
  } else if (ev.prizeCar != null) {
    show(ev.prizeCar);
  }
}
