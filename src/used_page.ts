// The used car dealer: the day's cars by price, orders for a kind of car, and the way to sell one's own.
import { credits, day } from "gtts:career";
import { carSpec } from "gtts:cars";
import { formatCredits } from "gtts:time";
import { ask, closePage, openPage, text } from "gtts:ui";
import type { AnswerEvent, PageItem } from "gtts:ui";
import { openCarPage } from "./car_page";
import { WANTED_FINDER_FEE } from "./constants";
import { carName, colourName, drivenCar, drivenColour, ownedColours } from "./garage";
import { careerState, usedLotState, wantedState } from "./state";
import type { UsedCarListing } from "./types";
import { WANTED_PRESETS, buyUsedListing, claimWantedCar, placeWantedRequest, refreshUsedLotIfNeeded, sellCurrentCarWithValue } from "./used_cars";
import type { WantedPreset } from "./used_cars";

const PRICE_STEPS: int[] = [10000, 20000, 40000, 80000];

let usedPage: string = "";

function moneyNow(): string {
  const money = credits();
  return formatCredits(money.ok ? money.value : 0);
}

function today(): int {
  const now = day();
  return now.ok ? now.value : 1;
}

function askYesNo(title: string, what: string, yes: () => void): void {
  ask({
    title,
    text: what,
    buttons: [text("yes"), text("no")],
    onAnswer: (answer: AnswerEvent): void => {
      if (answer.button == 0) {
        yes();
      }
    },
  });
}

// The page anew, after a car came or went.
function reopenUsedCars(told: string): void {
  closePage(usedPage);
  openUsedCarsPage();
  ask({ title: text("tileUsed"), text: told });
}

function priceGroup(step: int): string {
  if (step == 0) {
    return text("priceUnder", [formatCredits(PRICE_STEPS[0])]);
  }
  if (step == PRICE_STEPS.length) {
    return text("priceOver", [formatCredits(PRICE_STEPS[step - 1])]);
  }
  return text("priceFromTo", [formatCredits(PRICE_STEPS[step - 1]), formatCredits(PRICE_STEPS[step])]);
}

export function openUsedCarsPage(): void {
  refreshUsedLotIfNeeded();
  const items: PageItem[] = [];
  if (wantedState.active) {
    items.push(wantedItem());
  }
  for (let step = 0; step <= PRICE_STEPS.length; step++) {
    const least: int = step == 0 ? 0 : PRICE_STEPS[step - 1];
    const most: int = step == PRICE_STEPS.length ? 999999999 : PRICE_STEPS[step];
    const group = usedLotState.listings.filter((one: UsedCarListing): boolean => !one.sold && one.price >= least && one.price < most);
    if (group.length > 0) {
      items.push({
        kind: "cars",
        id: `price${step}`,
        text: priceGroup(step),
        cars: group.map((one: UsedCarListing): string => one.carId),
        onPress: (press): void => openUsedCar(press.carId),
      });
    }
  }
  items.push({ kind: "heading", text: text("usedMore") });
  if (!wantedState.active) {
    items.push({
      kind: "button",
      id: "order",
      text: text("order"),
      value: careerState.vouchersWanted > 0 ? text("free") : formatCredits(WANTED_FINDER_FEE),
      help: text("orderHelp"),
      onPress: (): void => openOrderPage(),
    });
  }
  const cur = drivenCar();
  if (cur.ok && cur.value.carId != "") {
    const { carId, name } = cur.value;
    const spec = carSpec(carId);
    const value: string = formatCredits(spec.ok && spec.value.sellPrice > 0 ? spec.value.sellPrice : 2500);
    const paint: string = ownedColours(carId).length > 1 ? ` (${colourName(carId, drivenColour(carId))})` : "";
    items.push({
      kind: "button",
      id: "sell",
      text: text("sell", [name + paint]),
      value,
      help: text("sellHelp"),
      onPress: (): void => askYesNo(text("sellTitle"), text("sellAsk", [name + paint, value]), (): void => reopenUsedCars(sellCurrentCarWithValue(carId))),
    });
  }
  const opened = openPage({
    title: text("tileUsed"),
    subtitle: `${text("day", [`${today()}`])}   ${moneyNow()}`,
    background: "page_dealer",
    items,
  });
  if (opened.ok) {
    usedPage = opened.value;
  }
}

function openUsedCar(carId: string): void {
  const at: int = usedLotState.listings.findIndex((one: UsedCarListing): boolean => one.carId == carId && !one.sold);
  if (at < 0) {
    return;
  }
  const one = usedLotState.listings[at];
  const price: string = formatCredits(one.price);
  let page: string = "";
  page = openCarPage({
    carId,
    colour: one.colour,
    subtitle: price,
    rows: [
      [text("figKm"), `${formatKm(one.mileageKm)} km`],
      [text("figUsed"), `${price} (-${one.discountPct}%)`],
    ],
    buyHelp: text("buyHelp", [formatKm(one.mileageKm), moneyNow()]),
    onBuy: (): void => askYesNo(text("buyTitle"), text("buyAsk", [carName(carId), price]), (): void => {
      const told: string = buyUsedListing(at);
      closePage(page);
      reopenUsedCars(told);
    }),
    backHelp: text("backToUsed"),
  });
}

function formatKm(km: int): string {
  return `${Math.floor(km.toFloat() / 1000.0)},${`${km % 1000}`.padStart(3, "0")}`;
}

// ---- orders

function wantedItem(): PageItem {
  const ready: boolean = today() >= wantedState.readyDay;
  return {
    kind: "button",
    id: "wanted",
    text: ready ? text("orderReady", [carName(wantedState.carId)]) : text("orderWaits", [wantedState.categoryLabel]),
    value: ready ? formatCredits(wantedState.price) : text("day", [`${wantedState.readyDay}`]),
    help: text(ready ? "orderReadyHelp" : "orderWaitsHelp"),
    onPress: (): void => {
      if (!ready) {
        ask({ title: text("order"), text: text("orderComes", [`${wantedState.readyDay}`]) });
        return;
      }
      const { carId, colour, price } = wantedState;
      let page: string = "";
      page = openCarPage({
        carId,
        colour,
        subtitle: formatCredits(price),
        buyHelp: text("orderReadyHelp"),
        onBuy: (): void => askYesNo(text("buyTitle"), text("buyAsk", [carName(carId), formatCredits(price)]), (): void => {
          const told: string = claimWantedCar();
          closePage(page);
          reopenUsedCars(told);
        }),
        backHelp: text("backToUsed"),
      });
    },
  };
}

function openOrderPage(): void {
  const free: boolean = careerState.vouchersWanted > 0;
  const fee: string = free ? text("free") : formatCredits(WANTED_FINDER_FEE);
  let page: string = "";
  const opened = openPage({
    title: text("order"),
    subtitle: moneyNow(),
    background: "page_dealer",
    help: text("orderHelp"),
    items: WANTED_PRESETS.map((preset: WantedPreset): PageItem => ({
      kind: "button",
      id: preset.id,
      text: preset.label,
      value: fee,
      onPress: (): void => {
        const told: string = placeWantedRequest(preset, free);
        closePage(page);
        reopenUsedCars(told);
      },
    })),
  });
  if (opened.ok) {
    page = opened.value;
  }
}
