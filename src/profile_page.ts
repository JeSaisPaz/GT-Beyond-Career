// The career's notebook: what is won so far, the halls one by one, and the prize cars.
import { credits, day } from "gtts:career";
import { formatCredits } from "gtts:time";
import { closePage, openPage, text, updatePage } from "gtts:ui";
import type { MapEvent, MapPlace, PageItem, Shape } from "gtts:ui";
import { openCarPage } from "./car_page";
import { getAllStaticEvents, getEventsForHall, getWeeklyBounties } from "./catalog";
import { HALLS } from "./constants";
import { PENCIL, PEN, block, bubble, image, plainCredits, wide, words } from "./draw";
import type { FreePage } from "./draw";
import { checkAndAwardLicenceBonuses, getLicencePayoutBonusPct, scanLicenceStatus } from "./licences";
import { hasCarFor } from "./pp";
import { careerState, eventPlace } from "./state";
import type { EventDef, HallMeta } from "./types";
import { openHallPage } from "./ui";

const HALL_ROWS: int = 5; // halls in view
const HALL_ROW: float = 43.0;

// The title of the notebook, the day and the money, up to `right`.
function headOf(title: string, right: float): Shape[] {
  const money = credits();
  const today = day();
  const amount: string = plainCredits(money.ok ? money.value : 0);
  const date: string = text("day", [`${today.ok ? today.value : 1}`]);
  const coin: float = right - wide(amount, 15) - 23.0;
  return [
    words(title, 29.0, 28.0, 20, PEN, "left", 190.0),
    words(amount, right, 27.5, 15, PEN, "right"),
    image("opt_credit", coin, 13.0, 20.0, 16.0),
    words(date, coin - 6.0, 27.5, 15, PEN, "right"),
    image("opt_date", coin - 29.0 - wide(date, 15), 13.5, 20.0, 16.0),
  ];
}

let profilePage: string = "";

export function openProfilePage(): void {
  checkAndAwardLicenceBonuses();
  const events = getAllStaticEvents().concat(getWeeklyBounties()).filter((ev: EventDef): boolean => hasCarFor(ev.rules));
  const cups: int[] = [0, 0, 0];
  let series: int = 0;
  let singles: int = 0;
  for (const ev of events) {
    const place: int = eventPlace(ev);
    if (place >= 1 && place <= 3) {
      cups[place - 1] = cups[place - 1] + 1;
    }
    const wins: int = careerState.eventWins[ev.id] ?? 0;
    if (ev.rounds.length > 1) {
      series = series + wins;
    } else {
      singles = singles + wins;
    }
  }
  const all: string = `${events.length}`;
  const vouchers: int = careerState.vouchersWanted + careerState.vouchersTuning;
  const draw: Shape[] = headOf(text("tileProfile"), 418.0).concat([
    words(text("pfEvents"), 40.0, 57.0, 14, PEN, "left", 130.0),
    words(`${cups[0]}/${all}`, 232.0, 57.0, 15, PEN, "right"),
    words(text("pfRaces"), 245.0, 57.0, 14, PEN, "left", 130.0),
    words(`${careerState.totalCareerWins}/${careerState.totalCareerRaces}`, 450.0, 57.0, 15, PEN, "right"),
    words(`${text("pfMoney")} ${formatCredits(careerState.totalCareerEarned)}`, 40.0, 81.0, 14, PEN, "left", 290.0),
    words(`${text("pfVouchers")} ${vouchers}`, 450.0, 81.0, 14, PEN, "right", 110.0),
    words(text("pfVictories"), 40.0, 105.5, 14, PEN, "left", 400.0),
    words(text("evSeries"), 71.0, 130.0, 14, PEN, "left", 90.0),
    words(`${series}`, 234.0, 130.3, 15, PEN, "right"),
    words(text("pfSingles"), 283.0, 130.0, 14, PEN, "left", 90.0),
    words(`${singles}`, 445.0, 130.3, 15, PEN, "right"),
    words(`${text("pfTrophies")} ${cups[0] + cups[1] + cups[2]}/${all}`, 40.0, 161.0, 14, PEN, "left", 340.0),
    words(text("pfLicences", [`${getLicencePayoutBonusPct()}`]), 40.0, 217.5, 14, PEN, "left", 334.0),
  ]);
  for (let i = 0; i < 3; i++) {
    draw.push(words(`${cups[i]}`, 140.0 + 112.0 * i.toFloat(), 186.2, 15, PEN, "right"));
  }
  const licences = scanLicenceStatus();
  for (let i = 0; i < licences.length && i < 5; i++) {
    const one = licences[licences.length - 1 - i]; // the highest first
    draw.push(words(`${one.blocksDone}/${one.def.blocks.length}`, 89.0 + 69.0 * i.toFloat(), 242.2, 15, PEN, "right", 28.0));
  }
  const waiting: int = careerState.owedCars.length;
  const opened = openPage({
    title: text("tileProfile"),
    items: [
      {
        kind: "map",
        id: "profile",
        picture: "page_profile",
        frame: false,
        draw,
        chosen: "cars",
        places: [
          { id: "exit", x: 426, y: 11, width: 38, height: 20 },
          { id: "cars", x: 391, y: 148, width: 68, height: 68, draw: bubble(waiting > 0 ? text("pfCarsWait", [`${waiting}`]) : text("pfCars"), 424.0, 160.0) },
          { id: "halls", x: 402, y: 220, width: 48, height: 40, draw: bubble(text("pfHalls"), 426.0, 224.0) },
        ],
        onPress: (press: MapEvent): void => {
          if (press.place == "exit") {
            closePage(profilePage);
          } else if (press.place == "cars") {
            openPrizeCars();
          } else {
            openHallsPage();
          }
        },
      },
    ],
  });
  if (opened.ok) {
    profilePage = opened.value;
  }
}

// ---- the halls

// What a hall's row says, worked out once for the page: a held key goes through the list fast.
interface HallRow {
  readonly won: string;
  readonly medals: string;
  readonly next: string;
}

let hallsPage: string = "";
let hallsHead: Shape[] = [];
let hallRows: HallRow[] = [];
let firstHall: int = 0;

function rowOf(hall: HallMeta): HallRow {
  const events = getEventsForHall(hall.id).filter((ev: EventDef): boolean => hasCarFor(ev.rules));
  const next = events.find((ev: EventDef): boolean => eventPlace(ev) != 1);
  return {
    won: `${events.filter((ev: EventDef): boolean => eventPlace(ev) == 1).length}/${events.length}`,
    medals: medalsText(events),
    next: next == null ? text("hallDone") : text("hallNext", [next.name]),
  };
}

function medalsText(events: EventDef[]): string {
  const cups: int[] = [0, 0, 0];
  for (const ev of events) {
    const place: int = eventPlace(ev);
    if (place >= 1 && place <= 3) {
      cups[place - 1] = cups[place - 1] + 1;
    }
  }
  const parts: string[] = [];
  for (let i = 0; i < 3; i++) {
    if (cups[i] > 0) {
      parts.push(text(`medal_${i + 1}`, [`${cups[i]}`]));
    }
  }
  return parts.length > 0 ? parts.join(", ") : text("medalNone");
}

function hallsOf(chosen: string): FreePage {
  const draw: Shape[] = hallsHead.slice();
  const places: MapPlace[] = [{ id: "exit", x: 444, y: 11, width: 20, height: 20 }];
  for (let i = firstHall; i < HALLS.length && i < firstHall + HALL_ROWS; i++) {
    const hall: HallMeta = HALLS[i];
    const y: float = 40.0 + (i - firstHall).toFloat() * HALL_ROW;
    const { won, medals, next } = hallRows[i];
    const dots: float = 27.0 + wide(won, 14);
    draw.push(words(won, 24.0, y + 15.0, 14, PEN));
    draw.push(words(". . . . .", dots, y + 13.0, 12, PENCIL, "left", 84.0 - dots));
    const across: float = 37.0 * hall.width.toFloat() / hall.height.toFloat();
    const high: float = across > 42.0 ? 37.0 * 42.0 / across : 37.0;
    const wideIcon: float = across > 42.0 ? 42.0 : across;
    draw.push(image(`hall_${hall.id}`, 109.0 - wideIcon / 2.0, y + 17.5 - high / 2.0, wideIcon, high));
    draw.push(words(text(`hall_${hall.id}`), 136.0, y + 15.0, 15, PEN, "left", 160.0));
    draw.push(words(medals, 136.0, y + 30.0, 13, PENCIL, "left", 310.0));
    draw.push(words(next, 452.0, y + 15.0, 13, PENCIL, "right", 150.0));
    draw.push(image("rule", 134.0, y + 35.5, 322.0, 3.4));
    places.push({ id: hall.id, x: 84, y: Math.round(y), width: 372, height: 40, draw: [block(130.0, y + 1.0, 2.0, 33.0, "#3da5d9")] });
  }
  const part: float = 212.0 / HALLS.length.toFloat();
  draw.push(block(465.0, 44.0, 4.0, 212.0, "#a9a9a9"));
  draw.push(block(465.0, 44.0 + part * firstHall.toFloat(), 4.0, part * HALL_ROWS.toFloat(), "#5b5b5b"));
  return {
    kind: "map", id: "halls", picture: "page_halls", frame: false, draw, places, chosen,
    onChoose: (move: MapEvent): void => {
      const at: int = HALLS.findIndex((hall: HallMeta): boolean => hall.id == move.place);
      if (at == firstHall + HALL_ROWS - 1 && at < HALLS.length - 1) {
        firstHall++;
      } else if (at == firstHall && firstHall > 0) {
        firstHall--;
      } else {
        return;
      }
      updatePage(hallsPage, { items: [hallsOf(move.place)] });
    },
    onPress: (press: MapEvent): void => {
      if (press.place == "exit") {
        closePage(hallsPage);
      } else {
        openHallPage(press.place);
      }
    },
  };
}

function openHallsPage(): void {
  firstHall = 0;
  hallsHead = headOf(text("pfHalls"), 436.0);
  hallRows = HALLS.map((hall: HallMeta): HallRow => rowOf(hall));
  const opened = openPage({ title: text("pfHalls"), items: [hallsOf(HALLS[0].id)] });
  if (opened.ok) {
    hallsPage = opened.value;
  }
}

// ---- the prize cars

function openPrizeCars(): void {
  const items: PageItem[] = [];
  const show = (carId: string): void => {
    openCarPage({ carId, colour: 0, subtitle: text("wayPrize"), backHelp: text("backToCars") });
  };
  if (careerState.owedCars.length > 0) {
    items.push({ kind: "cars", id: "owed", text: text("carsOwed"), cars: careerState.owedCars, onPress: (press): void => show(press.carId) });
  }
  if (careerState.prizeVault.length > 0) {
    const newest: string[] = careerState.prizeVault.slice(-200);
    newest.reverse();
    items.push({ kind: "cars", id: "vault", text: text("carsWon", [`${careerState.prizeVault.length}`]), cars: newest, onPress: (press): void => show(press.carId) });
  }
  if (items.length == 0) {
    items.push({ kind: "label", text: text("carsNone") });
  }
  openPage({ title: text("pfCars"), background: "page_dealer", items });
}
