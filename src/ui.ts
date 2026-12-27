// Native GT Beyond v0.3.0 UI pages for all 4 Main Menu Tiles and Mod Settings.
import { credits, day } from "gtts:career";
import { carSpec, currentCar } from "gtts:cars";
import { playSound } from "gtts:sound";
import { formatCredits } from "gtts:time";
import { ask, closePage, openPage, text, updatePage } from "gtts:ui";
import type { AnswerEvent, CarEvent, PageItem, RowEvent } from "gtts:ui";
import { findEventById, getAllStaticEvents, getEventsForHall, getWeeklyBounties } from "./catalog";
import {
  CHASSIS_REFRESH_COST,
  HALLS,
  OIL_CHANGE_COST,
  TIRE_LABELS,
  TIRE_SHORT,
  TUNING_PARTS,
  WANTED_FINDER_FEE,
} from "./constants";
import { checkAndAwardLicenceBonuses, getLicencePayoutBonusPct, licenceDisplayName, scanLicenceStatus } from "./licences";
import { checkCarEligibility, computeStockPP, evaluateCarPerf } from "./pp";
import {
  abandonActiveChampionship,
  launchNextChampionshipRound,
  launchSingleRound,
  scaledPrizes,
  startChampionshipSeries,
} from "./runner";
import {
  activeChamp,
  bestPositionForRound,
  careerState,
  getCarTune,
  isEventGolded,
  saveCareer,
  saveTunes,
  usedLotState,
  wantedState,
} from "./state";
import {
  buyOrTogglePart,
  partEquipped,
  partOwned,
  performChassisRefresh,
  performOilChange,
  syncNativeGarageSetup,
} from "./tuning";
import {
  WANTED_PRESETS,
  buyUsedListing,
  claimWantedCar,
  placeWantedRequest,
  refreshUsedLotIfNeeded,
  sellCurrentCarWithValue,
} from "./used_cars";
import type { EventDef, HallId, HallMeta, TuningPartDef } from "./types";

function moneyText(): string {
  const c = credits();
  return c.ok ? formatCredits(c.value) : "0 Cr";
}

function dayText(): string {
  const d = day();
  return d.ok ? `Day ${d.value}` : "Day 1";
}

function currentCarBanner(): string {
  const cur = currentCar();
  if (!cur.ok || cur.value.carId == "") {
    return "No car selected (choose one in Single Player / Garage)";
  }
  const perf = evaluateCarPerf(cur.value.carId);
  if (perf == null) {
    return cur.value.name;
  }
  const tShort = TIRE_SHORT[perf.tire] ?? perf.tire;
  return `${perf.name} | ${perf.pp} PP | ${perf.effectivePs} PS | ${tShort}`;
}

function countGoldInHall(hall: HallId): int {
  const list = getEventsForHall(hall);
  let gold: int = 0;
  for (const ev of list) {
    const rids: string[] = [];
    for (const rd of ev.rounds) {
      rids.push(rd.id);
    }
    if (isEventGolded(ev.id, rids)) {
      gold++;
    }
  }
  return gold;
}

// =========================================================================
// TILE 1: CAREER MODE HUB & EVENT BROWSER
// =========================================================================
export function openCareerHubPage(): void {
  const bonusPct: int = getLicencePayoutBonusPct();
  const items: PageItem[] = [];

  if (activeChamp != null) {
    const ev = findEventById(activeChamp.eventId);
    const title = ev != null ? ev.name : activeChamp.eventId;
    const total = ev != null ? ev.rounds.length : 1;
    items.push({ kind: "heading", text: "Active Championship Series" });
    items.push({
      kind: "button",
      id: "resume_champ",
      text: `Resume: ${title}`,
      value: `Rd ${activeChamp.roundIndex + 1}/${total} (${activeChamp.playerPoints} pts)`,
      picture: "trophy_gold",
      help: "Continue your in-progress championship series.",
      onPress: (): void => openActiveChampPage(),
    });
  }

  items.push({ kind: "heading", text: `Current Car: ${currentCarBanner()}` });
  if (bonusPct > 0) {
    items.push({ kind: "label", text: `Licence Payout Bonus Active: +${bonusPct}% Cr on all career events!` });
  }

  items.push({ kind: "heading", text: "Main Progression Leagues & Halls" });
  for (const hall of HALLS) {
    const list = getEventsForHall(hall.id);
    const gold = countGoldInHall(hall.id);
    items.push({
      kind: "button",
      id: `hall_${hall.id}`,
      text: hall.name,
      value: `${gold}/${list.length} Gold`,
      picture: hall.picture,
      help: hall.subtitle,
      onPress: (): void => {
        if (hall.id == "onemake") {
          openOneMakeRegionPage();
        } else {
          openHallEventsPage(hall);
        }
      },
    });
  }

  openPage({
    title: "GT Beyond Career Mode",
    subtitle: `${dayText()} | ${moneyText()}`,
    background: "menu",
    help: "Choose a League, Regional Hall, One-Make Cup, Endurance, Special Event or Bounty.",
    items,
  });
}

function openOneMakeRegionPage(): void {
  const all = getEventsForHall("onemake");
  const countRegion = (prefix: string): string => {
    let total: int = 0;
    let gold: int = 0;
    for (const ev of all) {
      if (ev.subGroup != null && ev.subGroup.startsWith(prefix)) {
        total++;
        const rids: string[] = ev.rounds.map((rd) => rd.id);
        if (isEventGolded(ev.id, rids)) {
          gold++;
        }
      }
    }
    return `${gold}/${total} Gold`;
  };

  openPage({
    title: "Manufacturer / One-Make Hall",
    subtitle: "45 Brand Cups",
    background: "menu",
    help: "Select a region to browse brand-specific One-Make championships.",
    items: [
      { kind: "heading", text: "Country & Brand Directory" },
      {
        kind: "button", id: "om_jp", text: "Japanese Manufacturers (18 Cups)", value: countRegion("Japan"),
        picture: "hall_japan", help: "Daihatsu, Honda, Mazda, Mitsubishi, Nissan, Subaru, Suzuki, Toyota & Boutique.",
        onPress: (): void => openFilteredOneMakePage("Japan", "Japanese One-Make Cups"),
      },
      {
        kind: "button", id: "om_eu", text: "European Manufacturers (20 Cups)", value: countRegion("Europe"),
        picture: "hall_europe", help: "Alfa, Alpine, Aston, Audi, BMW, Citroen, Ferrari, Lotus, Mercedes, MINI, Peugeot, Renault, Opel, VW, TVR & RUF.",
        onPress: (): void => openFilteredOneMakePage("Europe", "European One-Make Cups"),
      },
      {
        kind: "button", id: "om_us", text: "American Manufacturers (7 Cups)", value: countRegion("USA"),
        picture: "hall_america", help: "Chevrolet, Dodge/Chrysler, Ford, Shelby, Saleen & Classic Underground.",
        onPress: (): void => openFilteredOneMakePage("USA", "American One-Make Cups"),
      },
    ],
  });
}

function openFilteredOneMakePage(regionPrefix: string, title: string): void {
  const all = getEventsForHall("onemake");
  const filtered: EventDef[] = [];
  for (const ev of all) {
    if (ev.subGroup != null && ev.subGroup.startsWith(regionPrefix)) {
      filtered.push(ev);
    }
  }
  openEventListPage(title, `${filtered.length} Cups`, filtered);
}

function openHallEventsPage(hall: HallMeta): void {
  const events = getEventsForHall(hall.id);
  openEventListPage(hall.name, hall.subtitle, events);
}

function openEventListPage(title: string, subtitle: string, events: EventDef[]): void {
  const items: PageItem[] = [
    { kind: "label", text: `Current Car: ${currentCarBanner()}` },
  ];

  const rows: string[][] = [];
  for (const ev of events) {
    const rids = ev.rounds.map((rd) => rd.id);
    const gold: boolean = isEventGolded(ev.id, rids);
    const tShort = TIRE_SHORT[ev.rules.maxTire] ?? ev.rules.maxTire;
    const cap = ev.loanerCar != null ? "Loaner" : `${ev.rules.maxPP}PP/${tShort}`;
    const status = gold ? "GOLD" : `${ev.rounds.length}R`;
    rows.push([`#${ev.num}`, ev.name, cap, ev.origin, status]);
  }

  items.push({
    kind: "table",
    id: "events_tbl",
    head: ["#", "Event", "Cap", "Era", "Status"],
    rows,
    help: "Press an event to view rules, prize cars, and Dual Entry launch options.",
    onPress: (evRow: RowEvent): void => {
      if (evRow.row >= 0 && evRow.row < events.length) {
        openEventDetailPage(events[evRow.row]);
      }
    },
  });

  openPage({
    title,
    subtitle,
    background: "menu",
    help: "Select any event to inspect entry rules and launch.",
    items,
  });
}

function openEventDetailPage(ev: EventDef): void {
  const prizes = scaledPrizes(ev.basePrize);
  const champBonus = ev.champBonus > 0 ? scaledPrizes(ev.champBonus)[0] : 0;
  const cur = currentCar();
  const curId: string = cur.ok ? cur.value.carId : "";
  const isLoaner: boolean = ev.loanerCar != null && ev.loanerCar != "";
  const check = isLoaner ? null : checkCarEligibility(curId, ev.rules);
  let detailPageId: string = "";

  const items: PageItem[] = [];
  items.push({ kind: "heading", text: `#${ev.num} ${ev.name} (${ev.origin})` });
  if (ev.note != null && ev.note != "") {
    items.push({ kind: "label", text: ev.note });
  }

  const maxTireLabel = TIRE_LABELS[ev.rules.maxTire] ?? ev.rules.maxTire;
  const specRows: string[][] = [
    ["Entry Cap", isLoaner ? "Event Loaner Car Provided" : `Max ${ev.rules.maxPP} PP | Max ${maxTireLabel}`],
    ["Suggested Tier", `${licenceDisplayName(ev.recommendedLicence)} (Optional - Licences give +Cr bonuses)`],
    ["1st Place Prize", `${formatCredits(prizes[0])} per round`],
  ];
  if (champBonus > 0) {
    specRows.push(["Series Bonus", `${formatCredits(champBonus)} (Full Championship 1st)`]);
  }
  if (ev.prizeMode == "roulette" && ev.roulette != null) {
    specRows.push(["Prize Car", "GT3 4-Car Prize Roulette!"]);
  } else if (ev.prizeCar != null) {
    const sp = carSpec(ev.prizeCar);
    const claimed = careerState.prizesClaimed[ev.id] == true ? " (Claimed)" : " (Once-Only)";
    specRows.push(["Prize Car", `${sp.ok ? sp.value.name : ev.prizeCar}${claimed}`]);
  }
  items.push({ kind: "table", id: "event_info", rows: specRows });

  if (!isLoaner && check != null) {
    if (check.eligible) {
      items.push({ kind: "label", text: `ELIGIBLE: ${currentCarBanner()}` });
    } else {
      items.push({ kind: "label", text: `INELIGIBLE: ${check.reasons.join(" | ")}` });
    }
  }

  const showErr = (msg: string): void => {
    playSound("cancel", 0.75);
    if (detailPageId != "") {
      updatePage(detailPageId, { help: msg });
    }
    ask({ title: "Cannot Enter Event", text: msg });
  };

  if (ev.rounds.length > 1 && ev.kind == "cup") {
    items.push({ kind: "heading", text: "Dual Entry: Full Championship Series" });
    items.push({
      kind: "button",
      id: "enter_champ",
      text: `Enter Full ${ev.rounds.length}-Round Championship`,
      value: champBonus > 0 ? `+${formatCredits(champBonus)}` : "Prize Car",
      picture: "trophy_gold",
      help: "Run all rounds in sequence for points, Series Bonus Cr, and the Prize Car.",
      onPress: (): void => startChampionshipSeries(ev, showErr),
    });
  }

  items.push({ kind: "heading", text: ev.rounds.length > 1 ? "Dual Entry: Individual Rounds" : "Start Event" });
  for (let i = 0; i < ev.rounds.length; i++) {
    const rd = ev.rounds[i];
    const best = bestPositionForRound(ev.id, rd.id);
    const medal = best == 1 ? "GOLD" : best == 2 ? "SILVER" : best == 3 ? "BRONZE" : "New";
    const moodTag = rd.mood != null && rd.mood != "day" ? ` [${rd.mood}]` : "";
    items.push({
      kind: "button",
      id: `rd_${i}`,
      text: `R${i + 1}: ${rd.course} (${rd.laps}L)${moodTag}`,
      value: medal,
      help: `Launch Round ${i + 1} standalone.`,
      onPress: (): void => launchSingleRound(ev, i, showErr),
    });
  }

  if (ev.prizeMode == "roulette" && ev.roulette != null) {
    items.push({ kind: "heading", text: "4-Car Roulette Pool" });
    items.push({ kind: "cars", id: "roulette_pool", cars: ev.roulette, onPress: (): void => {} });
  } else if (ev.prizeCar != null) {
    items.push({ kind: "heading", text: "Milestone Prize Car" });
    items.push({ kind: "cars", id: "prize_preview", cars: [ev.prizeCar], onPress: (): void => {} });
  }

  const opened = openPage({
    title: ev.name,
    subtitle: `${ev.rounds.length} Round(s) | ${moneyText()}`,
    background: "menu",
    help: "Launch a single round or the full championship series.",
    items,
  });
  if (opened.ok) {
    detailPageId = opened.value;
  }
}

export function openActiveChampPage(): void {
  if (activeChamp == null) {
    openCareerHubPage();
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
        text: `Start Round ${activeChamp.roundIndex + 1}: ${nextRd.course} (${nextRd.laps}L)`,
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
// TILE 2: PAGE 2 USED CAR DEALERSHIP
// =========================================================================
export function openUsedCarsPage(): void {
  refreshUsedLotIfNeeded();
  const d = day();
  const today: int = d.ok ? d.value : 1;
  const items: PageItem[] = [];

  // Wanted / Request Slot Banner
  items.push({ kind: "heading", text: "Wanted / Request Slot (No RNG Soft-Locks)" });
  if (wantedState.active) {
    const sp = carSpec(wantedState.carId);
    const wName = sp.ok ? sp.value.name : wantedState.carId;
    const ready: boolean = today >= wantedState.readyDay;
    items.push({
      kind: "button",
      id: "wanted_slot",
      text: ready ? `READY: ${wName}` : `Sourcing: ${wantedState.categoryLabel}`,
      value: ready ? formatCredits(wantedState.price) : `Arrives Day ${wantedState.readyDay}`,
      picture: "tile_used",
      help: ready ? "Press to purchase your requested car!" : "Advance 1 day or run a race for delivery.",
      onPress: (): void => {
        if (!ready) {
          ask({ title: "Wanted Order Pending", text: `Your dealer is sourcing your car. Check back on Day ${wantedState.readyDay}.` });
          return;
        }
        ask({
          title: wName,
          text: `Buy your Wanted car ${wName} for ${formatCredits(wantedState.price)}?`,
          buttons: [text("yes"), text("no")],
          onAnswer: (a: AnswerEvent): void => {
            if (a.button == 0) {
              const msg = claimWantedCar();
              ask({ title: "Used Car Dealership", text: msg });
              closePage();
              openUsedCarsPage();
            }
          },
        });
      },
    });
  } else {
    const feeLabel = careerState.vouchersWanted > 0 ? `FREE (${careerState.vouchersWanted} Voucher)` : formatCredits(WANTED_FINDER_FEE);
    items.push({
      kind: "button",
      id: "wanted_new",
      text: "Request a Specific Car Class (Wanted Slot)",
      value: feeLabel,
      picture: "tile_used",
      help: "Order a Kei car, Pickup, Muscle, FF/FR/4WD/MR car delivered tomorrow at 45% off.",
      onPress: (): void => openWantedRequestPage(),
    });
  }

  // Featured Car Thumbnail Strip (first 10 unsold cars)
  const previewCars: string[] = [];
  const previewMap: int[] = [];
  for (let i = 0; i < usedLotState.listings.length && previewCars.length < 10; i++) {
    if (!usedLotState.listings[i].sold) {
      previewCars.push(usedLotState.listings[i].carId);
      previewMap.push(i);
    }
  }
  if (previewCars.length > 0) {
    items.push({ kind: "heading", text: `Today's Featured Lot (${dayText()} - 40-70% Off Retail)` });
    items.push({
      kind: "cars",
      id: "used_thumbs",
      cars: previewCars,
      help: "Press a car thumbnail to inspect specs and buy.",
      onPress: (ev: CarEvent): void => {
        for (let i = 0; i < usedLotState.listings.length; i++) {
          if (usedLotState.listings[i].carId == ev.carId) {
            openUsedCarDetailPage(i);
            return;
          }
        }
      },
    });
  }

  // Full 28-Car Daily Rotating Lot Table
  items.push({ kind: "heading", text: `Full Daily Inventory (${usedLotState.listings.length} Cars)` });
  const rows: string[][] = [];
  for (const item of usedLotState.listings) {
    const sp = carSpec(item.carId);
    const name = sp.ok ? sp.value.name : item.carId;
    const pp = sp.ok ? `${computeStockPP(sp.value)}PP` : "-";
    const priceStr = item.sold ? "SOLD" : formatCredits(item.price);
    rows.push([name, pp, `-${item.discountPct}%`, `${item.mileageKm / 1000}k km`, priceStr]);
  }
  items.push({
    kind: "table",
    id: "used_table",
    head: ["Car", "PP", "Off", "Miles", "Price"],
    rows,
    help: "Press any car to inspect full SpecDB stats and purchase.",
    onPress: (ev: RowEvent): void => openUsedCarDetailPage(ev.row),
  });

  // Sell Current Car shortcut
  const cur = currentCar();
  if (cur.ok && cur.value.carId != "") {
    const curSpec = carSpec(cur.value.carId);
    const val: int = curSpec.ok && curSpec.value.sellPrice > 0 ? curSpec.value.sellPrice : 2500;
    items.push({ kind: "heading", text: "Trade-In / Sell Active Car" });
    items.push({
      kind: "button",
      id: "sell_cur",
      text: `Sell ${cur.value.name}`,
      value: formatCredits(val),
      onPress: (): void => {
        ask({
          title: "Sell Car?",
          text: `Sell ${cur.value.name} for ${formatCredits(val)}?`,
          buttons: [text("yes"), text("no")],
          onAnswer: (a: AnswerEvent): void => {
            if (a.button == 0) {
              const msg = sellCurrentCarWithValue(cur.value.carId);
              ask({ title: "Trade-In", text: msg });
              closePage();
              openUsedCarsPage();
            }
          },
        });
      },
    });
  }

  openPage({
    title: "Used Car Dealership",
    subtitle: `${dayText()} | ${moneyText()}`,
    background: "menu",
    help: "Daily rotating lot refreshes every in-game day. Discounts scale 40%-70% off new price.",
    items,
  });
}

function openUsedCarDetailPage(index: int): void {
  if (index < 0 || index >= usedLotState.listings.length) {
    return;
  }
  const item = usedLotState.listings[index];
  const sp = carSpec(item.carId);
  if (!sp.ok) {
    return;
  }
  const s = sp.value;
  const pp = computeStockPP(s);
  let pageId: string = "";

  const doBuy = (): void => {
    ask({
      title: s.name,
      text: `Purchase ${s.name} (${item.mileageKm} km) for ${formatCredits(item.price)}?`,
      buttons: [text("yes"), text("no")],
      onAnswer: (a: AnswerEvent): void => {
        if (a.button == 0) {
          const msg = buyUsedListing(index);
          ask({ title: "Used Car Dealership", text: msg });
          if (pageId != "") {
            closePage(pageId);
          }
          closePage();
          openUsedCarsPage();
        }
      },
    });
  };

  const opened = openPage({
    title: s.name,
    subtitle: `${moneyText()}`,
    background: "menu",
    help: "Inspect vehicle specs before purchasing.",
    items: [
      { kind: "cars", id: "car_img", cars: [item.carId], onPress: doBuy },
      {
        kind: "button",
        id: "buy_btn",
        text: item.sold ? "Sold Out Today" : `Buy Used (${item.discountPct}% Off Retail)`,
        value: formatCredits(item.price),
        disabled: item.sold,
        onPress: doBuy,
      },
      {
        kind: "table",
        id: "specs",
        rows: [
          ["Stock PP", `${pp} PP`],
          ["Power / Mass", `${s.powerPs > 0 ? s.powerPs + " PS" : "Race Spec"} / ${s.massKg > 0 ? s.massKg + " kg" : "-"}`],
          ["Drivetrain / Year", `${s.drivetrain || "?"} | ${s.year > 0 ? s.year : "-"} | ${s.countryCode || "?"}`],
          ["Odometer", `${item.mileageKm} km`],
          ["New Dealer Price", formatCredits(item.retailPrice)],
          ["Used Lot Price", formatCredits(item.price)],
        ],
      },
    ],
  });
  if (opened.ok) {
    pageId = opened.value;
  }
}

function openWantedRequestPage(): void {
  const hasVoucher: boolean = careerState.vouchersWanted > 0;
  const items: PageItem[] = [
    {
      kind: "label",
      text: hasVoucher
        ? `You have ${careerState.vouchersWanted} Free Wanted Voucher(s)! Select a car class for tomorrow's delivery.`
        : `Finder's fee: ${formatCredits(WANTED_FINDER_FEE)}. Your dealer will locate a discounted match ready on the next game day.`,
    },
  ];
  for (const preset of WANTED_PRESETS) {
    items.push({
      kind: "button",
      id: `wp_${preset.id}`,
      text: preset.label,
      value: hasVoucher ? "FREE" : formatCredits(WANTED_FINDER_FEE),
      onPress: (): void => {
        const msg = placeWantedRequest(preset, hasVoucher);
        ask({ title: "Wanted Car Request", text: msg });
        closePage();
        closePage();
        openUsedCarsPage();
      },
    });
  }
  openPage({
    title: "Wanted / Request Slot",
    subtitle: moneyText(),
    background: "menu",
    help: "Pick the car class you need for an upcoming Career cup.",
    items,
  });
}

// =========================================================================
// TILE 3: GT AUTO & TUNING SHOP
// =========================================================================
export function openTuningShopPage(): void {
  const cur = currentCar();
  if (!cur.ok || cur.value.carId == "") {
    ask({ title: "GT Auto & Tuning Shop", text: "Select a car in Single Player / Garage first before visiting the Tuning Shop." });
    return;
  }
  const carId = cur.value.carId;
  const perf = evaluateCarPerf(carId);
  const tune = getCarTune(carId);
  if (perf == null) {
    return;
  }

  const items: PageItem[] = [
    { kind: "heading", text: `${perf.name} (${perf.pp} PP)` },
    {
      kind: "table",
      id: "perf_tbl",
      rows: [
        ["Effective Power", `${perf.effectivePs} PS (Stock ${perf.basePs} PS)`],
        ["Effective Mass", `${perf.effectiveKg} kg (Stock ${perf.baseKg} kg)`],
        ["Equipped Tires", TIRE_LABELS[perf.tire] ?? perf.tire],
        ["Oil Condition", perf.oilStatus],
        ["Chassis Rigidity", perf.chassisStatus],
        ["Nitrous (NOS)", tune.nos ? "EQUIPPED (Hold NOS key in-race)" : "Not Installed"],
      ],
    },
    { kind: "heading", text: "GT Auto Maintenance" },
    {
      kind: "button",
      id: "oil_change",
      text: "Oil Change (+5% Power for 300 km)",
      value: formatCredits(OIL_CHANGE_COST),
      picture: "icon_oil",
      onPress: (): void => {
        const msg = performOilChange(carId);
        ask({ title: "GT Auto", text: msg });
        closePage();
        openTuningShopPage();
      },
    },
    {
      kind: "button",
      id: "chassis_refresh",
      text: "Restore Chassis Rigidity (100% Grip)",
      value: formatCredits(CHASSIS_REFRESH_COST),
      picture: "tile_tuning",
      onPress: (): void => {
        const msg = performChassisRefresh(carId);
        ask({ title: "GT Auto", text: msg });
        closePage();
        openTuningShopPage();
      },
    },
    { kind: "heading", text: `Performance Parts${careerState.vouchersTuning > 0 ? ` (${careerState.vouchersTuning} Free Voucher!)` : ""}` },
    { kind: "button", id: "cat_engine", text: "Engine, ECU, Intake & Exhaust", value: "9 Parts", picture: "tile_tuning", onPress: (): void => openTuningCategoryPage(carId, "engine", "Engine & Exhaust") },
    { kind: "button", id: "cat_forced", text: "Turbo Kits & Supercharger", value: "4 Parts", picture: "tile_tuning", onPress: (): void => openTuningCategoryPage(carId, "forced", "Forced Induction") },
    { kind: "button", id: "cat_chassis", text: "Weight Reduction & Rear Wing Aero", value: "4 Parts", picture: "tile_tuning", onPress: (): void => openTuningCategoryPage(carId, "chassis", "Weight & Aero") },
    { kind: "button", id: "cat_handling", text: "Brakes & Racing Suspension", value: "4 Parts", picture: "tile_tuning", onPress: (): void => openTuningCategoryPage(carId, "handling", "Brakes & Suspension") },
    { kind: "button", id: "cat_tires", text: "Tires (Comfort / Sports / Racing)", value: TIRE_SHORT[perf.tire] ?? perf.tire, picture: "tile_tuning", onPress: (): void => openTuningCategoryPage(carId, "tires", "Tire Shop") },
    { kind: "button", id: "cat_nos", text: "Nitrous Oxide (NOS) System", value: tune.nos ? "Installed" : "5,000 Cr", picture: "icon_nos", onPress: (): void => openTuningCategoryPage(carId, "nitrous", "Nitrous System") },
    { kind: "heading", text: "Fine Setup & Stock Restore" },
    {
      kind: "slider",
      id: "tcs_slider",
      text: "Traction Control (TCS)",
      min: 0.0,
      max: 10.0,
      step: 1.0,
      value: tune.traction.toFloat(),
      onChange: (ev): void => {
        tune.traction = Math.round(ev.value);
        saveTunes();
        syncNativeGarageSetup(carId);
      },
    },
    {
      kind: "button",
      id: "reset_stock",
      text: "Revert to Stock Parts (Keep Owned Parts)",
      value: "Stock",
      help: "Unequips all performance upgrades (required for Polyphony Digital Cup).",
      onPress: (): void => {
        tune.ecu = false;
        tune.exhaust = 0;
        tune.intake = 0;
        tune.engineStage = 0;
        tune.forcedInd = 0;
        tune.weightStage = 0;
        tune.brakes = 0;
        tune.aero = false;
        tune.suspension = 0;
        tune.nos = false;
        saveTunes();
        playSound("ok", 0.7);
        closePage();
        openTuningShopPage();
      },
    },
  ];

  openPage({
    title: "GT Auto & Tuning Shop",
    subtitle: `${perf.pp} PP | ${moneyText()}`,
    background: "menu",
    help: "Upgrades apply real physics (power, weight, grip, brakes, downforce) and recalculate PP.",
    items,
  });
}

function openTuningCategoryPage(carId: string, category: string, title: string): void {
  const tune = getCarTune(carId);
  const perf = evaluateCarPerf(carId);
  const parts: TuningPartDef[] = [];
  for (const p of TUNING_PARTS) {
    if (p.category == category) {
      parts.push(p);
    }
  }
  const hasVoucher: boolean = careerState.vouchersTuning > 0;
  const items: PageItem[] = [
    { kind: "label", text: `Active Car: ${perf != null ? `${perf.name} (${perf.pp} PP)` : carId}` },
  ];

  for (const part of parts) {
    const owned = partOwned(tune, part.id);
    const equipped = partEquipped(tune, part);
    const tag = equipped ? "EQUIPPED" : owned ? "Owned (Install)" : hasVoucher ? "FREE (Voucher)" : formatCredits(part.cost);
    items.push({
      kind: "button",
      id: `part_${part.id}`,
      text: part.name,
      value: tag,
      help: part.desc,
      onPress: (): void => {
        const msg = buyOrTogglePart(carId, part, hasVoucher);
        ask({ title: part.name, text: msg });
        closePage();
        closePage();
        openTuningShopPage();
      },
    });
  }

  openPage({
    title,
    subtitle: moneyText(),
    background: "menu",
    help: "Buy once per car, then toggle install/remove anytime to match event PP caps.",
    items,
  });
}

// =========================================================================
// TILE 4: CAREER PROFILE, OPTIONAL LICENCES & TROPHY ROOM
// =========================================================================
export function openProfilePage(): void {
  const newlyPaid = checkAndAwardLicenceBonuses();
  const staticEvents = getAllStaticEvents();
  const bounties = getWeeklyBounties();
  const totalEvents: int = staticEvents.length + bounties.length;
  let goldEvents: int = 0;
  for (const ev of staticEvents) {
    if (isEventGolded(ev.id, ev.rounds.map((rd) => rd.id))) {
      goldEvents++;
    }
  }
  for (const ev of bounties) {
    if (isEventGolded(ev.id, ev.rounds.map((rd) => rd.id))) {
      goldEvents++;
    }
  }

  const pct: float = totalEvents > 0 ? (goldEvents.toFloat() * 100.0) / totalEvents.toFloat() : 0.0;
  const licences = scanLicenceStatus();
  const payoutBonus = getLicencePayoutBonusPct();

  const licRows: string[][] = [];
  for (const s of licences) {
    const medalLabel = s.achieved == "none" ? "In Progress" : s.achieved.toUpperCase();
    licRows.push([
      s.def.name,
      `${s.bronzeCount}/${s.total}B ${s.goldCount}G`,
      medalLabel,
      `+${s.def.payoutPct}% Cr`,
    ]);
  }

  const items: PageItem[] = [
    { kind: "heading", text: "GT Beyond Career Progress" },
    { kind: "progress", id: "comp_bar", text: `Career Completion: ${goldEvents}/${totalEvents} (${pct.toFixed(1)}%)`, value: goldEvents.toFloat(), max: totalEvents.toFloat() },
    {
      kind: "table",
      id: "stats_tbl",
      rows: [
        ["Career Races / Wins", `${careerState.totalCareerRaces} races / ${careerState.totalCareerWins} wins`],
        ["Career Earnings", formatCredits(careerState.totalCareerEarned)],
        ["Licence Payout Bonus", `+${payoutBonus}% on all Career payouts`],
        ["Reward Vouchers", `${careerState.vouchersWanted} Wanted | ${careerState.vouchersTuning} Free Tuning`],
      ],
    },
    { kind: "heading", text: "Optional Driving Challenge Licences (Blocks A-Q)" },
    {
      kind: "label",
      text: "Licences are optional! Completing Driving Challenge blocks earns huge one-time credit bonuses (7.5k-400k Cr) plus permanent +5% to +25% career payouts.",
    },
    {
      kind: "table",
      id: "lic_tbl",
      head: ["Licence Tier", "Progress", "Rank", "Bonus"],
      rows: licRows,
    },
  ];

  if (newlyPaid > 0) {
    items.push({ kind: "label", text: `Just claimed ${formatCredits(newlyPaid)} in Licence Credit Bonuses!` });
  }

  items.push({ kind: "heading", text: `Prize Car Vault (${careerState.prizeVault.length} Won)` });
  if (careerState.prizeVault.length > 0) {
    items.push({ kind: "cars", id: "vault_cars", cars: careerState.prizeVault.slice(0, 20), onPress: (): void => {} });
  } else {
    items.push({ kind: "label", text: "Win Career Championships and Special Events to fill your Prize Car Vault!" });
  }

  openPage({
    title: "Career Profile & Trophies",
    subtitle: `${dayText()} | ${moneyText()}`,
    background: "menu",
    help: "Track career completion, optional Licence bonuses, and won Prize Cars.",
    items,
  });
}

// =========================================================================
// MOD SETTINGS PAGE (settings_open)
// =========================================================================
export function openSettingsPage(): void {
  const s = careerState.settings;
  openPage({
    title: text("settingsTitle"),
    subtitle: "GT Beyond Career v0.1.0",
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
