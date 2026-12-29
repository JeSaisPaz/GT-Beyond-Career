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
import { activeChamp, careerState, drivenCar, eventPlace, saveCareer } from "./state";
import type { EventDef, HallMeta } from "./types";
import { openEventPage } from "./event_page";
import { drivenCar } from "./garage";

function moneyText(): string {
  const c = credits();
  return c.ok ? formatCredits(c.value) : "0 Cr";
}

function dayText(): string {
  const d = day();
  return d.ok ? `Day ${d.value}` : "Day 1";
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
      label: hall.label,
      x: hall.x,
      y: hall.y,
      width: hall.width,
      height: hall.height,
      picture: `hall_${hall.id}`,
      help: running != null && running.hall == hall.id
        ? `Championship under way: ${running.name}`
        : `${hall.name}: ${hall.about}. ${won[hall.id] ?? 0} of ${total[hall.id] ?? 0} won`,
    });
  }
  let chosen: string = lastHall;
  if (chosen == "") {
    chosen = running != null ? running.hall : "beginner";
  }
  openPages = [];
  openGtPage({
    title: "GT MODE",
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
    title: hall.name.toUpperCase(),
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
    return "Locked: the game has no car of this brand. A mod can add one.";
  }
  if (activeChamp != null && activeChamp.eventId == ev.id) {
    return `Championship under way: round ${activeChamp.roundIndex + 1} of ${ev.rounds.length} is next`;
  }
  if (ev.loanerCar != null && ev.loanerCar != "") {
    return "You drive a loan car.";
  }
  if (car == null) {
    return "Choose a car in Single Player first.";
  }
  const check = checkCarEligibility(car.carId, ev.rules, car);
  return check.eligible ? `You can enter with your ${car.name}` : `Your car cannot enter: ${check.reasons[0]}`;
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

  const rows: string[][] = [["You", `${activeChamp.playerPoints} pts`]];
  for (let i = 0; i < activeChamp.aiCars.length && i < 3; i++) {
    const sp = carSpec(activeChamp.aiCars[i]);
    const label = sp.ok ? sp.value.name : activeChamp.aiCars[i];
    rows.push([`AI ${i + 1}: ${label}`, `${activeChamp.aiPoints[i]} pts`]);
  }

  const nextRd = ev.rounds[activeChamp.roundIndex];
  const opened = openPage({
    title: ev.name,
    subtitle: `Round ${activeChamp.roundIndex + 1} of ${ev.rounds.length}`,
    background: "menu",
    help: "Continue the championship or abandon it to race other events.",
    items: [
      { kind: "heading", text: "Championship Standings" },
      { kind: "table", id: "standings", head: ["Driver", "Points"], rows, marked: 0 },
      {
        kind: "button",
        id: "next_round",
        text: `Start Round ${activeChamp.roundIndex + 1}: ${roundText(nextRd)}`,
        value: "Race!",
        picture: "trophy_gold",
        onPress: (): void =>
          launchNextChampionshipRound((msg: string): void => {
            if (pageId != "") {
              updatePage(pageId, { help: msg });
            }
            ask({ title: "Cannot Launch Round", text: msg });
          }),
      },
      {
        kind: "button",
        id: "abandon",
        text: "Abandon Championship Series",
        value: "Quit",
        onPress: (): void => {
          ask({
            title: "Abandon Championship?",
            text: "You will forfeit championship points for this run. Individual round trophies are kept.",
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
  openPage({
    title: text("settingsTitle"),
    subtitle: "GT Beyond Career v0.2.0",
    background: "menu",
    help: text("settingsHelp"),
    items: [
      { kind: "heading", text: "Economy & Progression" },
      {
        kind: "toggle",
        id: "set_nerf",
        text: "Rebalance Vanilla Single Race Payouts (-85%)",
        help: "Scales down native Single Race payouts to pocket change so career progression stays tight.",
        on: s.nerfVanillaPayouts,
        onChange: (ev): void => {
          s.nerfVanillaPayouts = ev.on;
          saveCareer();
        },
      },
      { kind: "heading", text: "Nitrous Oxide (NOS) & Race Atmosphere" },
      {
        kind: "choice",
        id: "set_nos_btn",
        text: "Nitrous Trigger Button (or PC Key N / Left Shift)",
        options: ["SELECT", "TRIANGLE", "L", "R"],
        index: s.nosButton,
        onChange: (ev): void => {
          s.nosButton = ev.index;
          saveCareer();
        },
      },
      {
        kind: "toggle",
        id: "set_nos_hud",
        text: "Show Live NOS Bottle HUD Gauge",
        on: s.showNosHud,
        onChange: (ev): void => {
          s.showNosHud = ev.on;
          saveCareer();
        },
      },
      {
        kind: "toggle",
        id: "set_scene",
        text: "Dynamic Twilight / Night / Fog Lighting",
        help: "Applies gtts:scene atmosphere to Endurance & Special Events.",
        on: s.enableAtmosphere,
        onChange: (ev): void => {
          s.enableAtmosphere = ev.on;
          saveCareer();
        },
      },
    ],
  });
}
