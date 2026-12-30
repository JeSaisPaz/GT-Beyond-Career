// GT Mode: the world map, the halls and a running championship; and the mod's settings.
import { credits, day } from "gtts:career";
import { carSpec } from "gtts:cars";
import { formatCredits } from "gtts:time";
import { ask, closePage, openPage, text, updatePage } from "gtts:ui";
import type { AnswerEvent, MapEvent, MapPlace, PageSpec, RowCard, RowCardEvent } from "gtts:ui";
import { findEventById, getAllStaticEvents, getEventsForHall, getWeeklyBounties } from "./catalog";
import { HALLS } from "./constants";
import { checkCarEligibility, evaluateCarPerf, hasCarFor } from "./pp";
import type { CarPerfSummary } from "./pp";
import { abandonActiveChampionship, launchNextChampionshipRound, roundText } from "./runner";
import { activeChamp, careerState, eventPlace, saveCareer } from "./state";
import type { EventDef, HallMeta } from "./types";
import { openEventPage } from "./event_page";
import { drivenCar } from "./garage";

function moneyText(): string {
  const c = credits();
  return formatCredits(c.ok ? c.value : 0);
}

function dayText(): string {
  const d = day();
  return text("day", [`${d.ok ? d.value : 1}`]);
}

// =========================================================================
// TILE 1: GT MODE, THE WORLD MAP AND THE HALLS
// =========================================================================
const TROPHIES: string[] = ["trophy_gold", "trophy_silver", "trophy_bronze"];

// Where the player was last, for coming back from a race or the main menu.
let lastHall: string = "";
const lastCards: { [hall: string]: string } = {};
let openPages: string[] = []; // the map, the hall and the event over each other

export function openGtPage(page: PageSpec): string {
  const opened = openPage(page);
  if (!opened.ok) {
    return "";
  }
  openPages.push(opened.value);
  return opened.value;
}

export function openMapPage(): void {
  const running = activeChamp != null ? findEventById(activeChamp.eventId) : null;
  const won: { [hall: string]: int } = {};
  const total: { [hall: string]: int } = {};
  for (const ev of getAllStaticEvents().concat(getWeeklyBounties())) {
    if (hasCarFor(ev.rules)) {
      total[ev.hall] = (total[ev.hall] ?? 0) + 1;
      if (eventPlace(ev) == 1) {
        won[ev.hall] = (won[ev.hall] ?? 0) + 1;
      }
    }
  }
  const places: MapPlace[] = [];
  for (const hall of HALLS) {
    places.push({
      id: hall.id,
      label: text(`place_${hall.id}`),
      x: hall.x,
      y: hall.y,
      width: hall.width,
      height: hall.height,
      picture: `hall_${hall.id}`,
      help: running != null && running.hall == hall.id
        ? text("champRuns", [running.name])
        : text("mapHelp", [text(`hall_${hall.id}`), text(`about_${hall.id}`), `${won[hall.id] ?? 0}`, `${total[hall.id] ?? 0}`]),
    });
  }
  let chosen: string = lastHall;
  if (chosen == "") {
    chosen = running != null ? running.hall : "beginner";
  }
  openPages = [];
  openGtPage({
    title: text("tileCareer"),
    subtitle: `${dayText()} | ${moneyText()}`,
    items: [
      {
        kind: "map",
        id: "world",
        picture: "map",
        places,
        chosen,
        onPress: (ev: MapEvent): void => openHallPage(ev.place),
      },
    ],
  });
}

// The map with the last hall over it, as before the race.
export function openLastHall(): void {
  openMapPage();
  if (lastHall != "") {
    openHallPage(lastHall);
  }
}

export function openHallPage(hallId: string): void {
  const hall = HALLS.find((h: HallMeta): boolean => h.id == hallId);
  if (hall == null) {
    return;
  }
  lastHall = hallId;
  const events = getEventsForHall(hall.id);
  const cur = drivenCar();
  const car = cur.ok && cur.value.carId != "" ? evaluateCarPerf(cur.value.carId) : null;
  const cards: RowCard[] = [];
  for (const ev of events) {
    const place = eventPlace(ev);
    cards.push({
      id: ev.id,
      picture: ev.hall == "bounty" ? ev.id.split("_w")[0] : ev.id,
      title: ev.name,
      help: cardHelp(ev, car),
      badge: place >= 1 && place <= 3 ? TROPHIES[place - 1] : undefined,
      disabled: !hasCarFor(ev.rules),
    });
  }
  const last = lastCards[hallId];
  openGtPage({
    title: text(`hall_${hall.id}`),
    subtitle: `${dayText()} | ${moneyText()}`,
    background: "menu",
    items: [
      {
        kind: "cards",
        id: "events",
        cards,
        chosen: last != null && events.some((ev: EventDef): boolean => ev.id == last) ? last : events[0].id,
        onPress: (press: RowCardEvent): void => {
          const ev = findEventById(press.card);
          if (ev != null) {
            lastCards[hallId] = ev.id;
            openEventPage(ev);
          }
        },
      },
    ],
  });
}

function cardHelp(ev: EventDef, car: CarPerfSummary | nil): string {
  if (!hasCarFor(ev.rules)) {
    return text("cardLocked");
  }
  if (activeChamp != null && activeChamp.eventId == ev.id) {
    return text("cardRuns", [`${activeChamp.roundIndex + 1}`, `${ev.rounds.length}`]);
  }
  if (ev.loanerCar != null && ev.loanerCar != "") {
    return text("evLentReady");
  }
  if (car == null) {
    return text("whyNoCar");
  }
  const check = checkCarEligibility(car.carId, ev.rules, car);
  return check.eligible ? text("cardReady", [car.name]) : text("cardRefused", [check.reasons[0]]);
}

export function openActiveChampPage(): void {
  if (activeChamp == null) {
    return;
  }
  const ev = findEventById(activeChamp.eventId);
  if (ev == null) {
    abandonActiveChampionship();
    return;
  }
  let pageId: string = "";

  const rows: string[][] = [[text("you"), `${activeChamp.playerPoints}`]];
  for (let i = 0; i < activeChamp.aiCars.length && i < 3; i++) {
    const sp = carSpec(activeChamp.aiCars[i]);
    const label = sp.ok ? sp.value.name : activeChamp.aiCars[i];
    rows.push([label, `${activeChamp.aiPoints[i]}`]);
  }

  const nextRd = ev.rounds[activeChamp.roundIndex];
  const opened = openPage({
    title: ev.name,
    subtitle: text("champRace", [`${activeChamp.roundIndex + 1}`, `${ev.rounds.length}`]),
    background: "menu",
    help: text("champHelp"),
    items: [
      { kind: "heading", text: text("champTable") },
      { kind: "table", id: "standings", head: [text("champDriver"), text("champPoints")], rows, marked: 0 },
      {
        kind: "button",
        id: "next_round",
        text: text("champNext", [roundText(nextRd)]),
        value: text("wayStart"),
        picture: "trophy_gold",
        onPress: (): void =>
          launchNextChampionshipRound((msg: string): void => {
            if (pageId != "") {
              updatePage(pageId, { help: msg });
            }
            ask({ title: text("evRefused"), text: msg });
          }),
      },
      {
        kind: "button",
        id: "abandon",
        text: text("champQuit"),
        value: "",
        onPress: (): void => {
          ask({
            title: text("champQuit"),
            text: text("champQuitAsk"),
            buttons: [text("yes"), text("no")],
            onAnswer: (a: AnswerEvent): void => {
              if (a.button == 0) {
                abandonActiveChampionship();
                closePage(pageId);
                for (const page of openPages) {
                  closePage(page); // they still show the series
                }
                openLastHall();
              }
            },
          });
        },
      },
    ],
  });
  if (opened.ok) {
    pageId = opened.value;
  }
}

// =========================================================================
// MOD SETTINGS PAGE (settings_open)
// =========================================================================
export function openSettingsPage(): void {
  const s = careerState.settings;
  const stepsIndex: int = s.physicsSteps == 4 ? 2 : s.physicsSteps == 2 ? 1 : 0;
  let settingsPageId: string = "";
  const syncPitHelp = (): void => {
    if (settingsPageId != "") {
      updatePage(settingsPageId, {
        items: [{ id: "set_pit_btn", help: text(s.pitButton == s.nosButton ? "setPitBtnClash" : "setPitBtnHelp") }],
      });
    }
  };
  const opened = openPage({
    title: text("settingsTitle"),
    subtitle: "GT Beyond Career v0.4.0",
    background: "menu",
    help: text("settingsHelp"),
    items: [
      { kind: "heading", text: text("setMoney") },
      {
        kind: "toggle",
        id: "set_nerf",
        text: text("setPay"),
        help: text("setPayHelp"),
        on: s.nerfVanillaPayouts,
        onChange: (ev): void => {
          s.nerfVanillaPayouts = ev.on;
          saveCareer();
        },
      },
      { kind: "heading", text: text("setRace") },
      {
        kind: "toggle",
        id: "set_replay_safe",
        text: text("setReplaySafe"),
        help: text("setReplaySafeHelp"),
        on: s.replaySafeMode,
        onChange: (ev): void => {
          s.replaySafeMode = ev.on;
          saveCareer();
        },
      },
      {
        kind: "choice",
        id: "set_steps",
        text: text("setSteps"),
        help: text("setStepsHelp"),
        options: ["1x", "2x", "4x"],
        index: stepsIndex,
        onChange: (ev): void => {
          s.physicsSteps = ev.index == 2 ? 4 : ev.index == 1 ? 2 : 1;
          saveCareer();
        },
      },
      {
        kind: "toggle",
        id: "set_endurance",
        text: text("setEndurance"),
        help: text("setEnduranceHelp"),
        on: s.enableEnduranceSim,
        onChange: (ev): void => {
          s.enableEnduranceSim = ev.on;
          saveCareer();
        },
      },
      {
        kind: "choice",
        id: "set_pit_btn",
        text: text("setPitBtn"),
        help: text(s.pitButton == s.nosButton ? "setPitBtnClash" : "setPitBtnHelp"),
        options: ["SELECT", text("triangle"), "L", "R"],
        index: s.pitButton,
        onChange: (ev): void => {
          s.pitButton = ev.index;
          saveCareer();
          syncPitHelp();
        },
      },
      {
        kind: "toggle",
        id: "set_telem_hud",
        text: text("setTelemHud"),
        help: text("setTelemHudHelp"),
        on: s.showTelemetryHud,
        onChange: (ev): void => {
          s.showTelemetryHud = ev.on;
          saveCareer();
        },
      },
      {
        kind: "choice",
        id: "set_nos_btn",
        text: text("setButton"),
        help: text("setButtonHelp"),
        options: ["SELECT", text("triangle"), "L", "R"],
        index: s.nosButton,
        onChange: (ev): void => {
          s.nosButton = ev.index;
          saveCareer();
          syncPitHelp();
        },
      },
      {
        kind: "toggle",
        id: "set_nos_hud",
        text: text("setGauge"),
        on: s.showNosHud,
        onChange: (ev): void => {
          s.showNosHud = ev.on;
          saveCareer();
        },
      },
      {
        kind: "toggle",
        id: "set_scene",
        text: text("setLight"),
        help: text("setLightHelp"),
        on: s.enableAtmosphere,
        onChange: (ev): void => {
          s.enableAtmosphere = ev.on;
          saveCareer();
        },
      },
    ],
  });
  if (opened.ok) {
    settingsPageId = opened.value;
  }
}
