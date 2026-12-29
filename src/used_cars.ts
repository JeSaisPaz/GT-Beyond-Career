// Page 2 Used Car Dealership: deterministic 28-car daily rotating lot (40-70% off) + Wanted/Request slot.
import { addCredits, credits, day } from "gtts:career";
import { buyCar, carSpec, cars, colours, sellCar } from "gtts:cars";
import { playSound } from "gtts:sound";
import { formatCredits, random, randomSeed } from "gtts:time";
import { text } from "gtts:ui";
import { USED_LOT_SIZE, WANTED_FINDER_FEE } from "./constants";
import { drivenColour, garageChanged, handOverOwedCars } from "./garage";
import { computeStockPP } from "./pp";
import {
  careerState,
  saveCareer,
  saveUsedLot,
  saveWanted,
  setPendingTicker,
  usedLotState,
  wantedState,
} from "./state";
import type { UsedCarListing } from "./types";

let cachedRoadPool: string[] = [];

export function getAllRoadCars(): string[] {
  if (cachedRoadPool.length > 0) {
    return cachedRoadPool;
  }
  const all = cars();
  if (!all.ok) {
    return [];
  }
  const pool: string[] = [];
  for (const id of all.value) {
    const sp = carSpec(id);
    if (!sp.ok) {
      continue;
    }
    const price: int = sp.value.price;
    if (price >= 4000 && price <= 450000 && sp.value.category < 2) {
      pool.push(id);
    }
  }
  if (pool.length == 0) {
    cachedRoadPool = all.value;
  } else {
    cachedRoadPool = pool;
  }
  return cachedRoadPool;
}

export function refreshUsedLotIfNeeded(): void {
  const d = day();
  const today: int = d.ok ? d.value : 1;
  if (usedLotState.day == today && usedLotState.listings.length > 0) {
    return;
  }

  const pool = getAllRoadCars();
  if (pool.length == 0) {
    return;
  }

  randomSeed(today * 7919 + 42131);
  const picked: UsedCarListing[] = [];
  const chosenIds: { [id: string]: boolean } = {};

  // Guarantee at least 6 starter-friendly affordable cars (under 17,000 Cr used!) on every day
  const starterPool: string[] = [];
  for (const id of pool) {
    const sp = carSpec(id);
    if (sp.ok && sp.value.price <= 34000) {
      starterPool.push(id);
    }
  }

  const targetStarters: int = starterPool.length < 6 ? starterPool.length : 6;
  let tries: int = 0;
  while (picked.length < targetStarters && tries < 80) {
    tries++;
    const idx: int = random(0, starterPool.length - 1);
    const id = starterPool[idx];
    if (chosenIds[id] == true) {
      continue;
    }
    const listing = makeUsedListing(id);
    if (listing != null) {
      chosenIds[id] = true;
      picked.push(listing);
    }
  }

  tries = 0;
  while (picked.length < USED_LOT_SIZE && tries < 220) {
    tries++;
    const idx: int = random(0, pool.length - 1);
    const id = pool[idx];
    if (chosenIds[id] == true) {
      continue;
    }
    const listing = makeUsedListing(id);
    if (listing != null) {
      chosenIds[id] = true;
      picked.push(listing);
    }
  }

  picked.sort((a: UsedCarListing, b: UsedCarListing): int => a.price - b.price);
  usedLotState.day = today;
  usedLotState.listings = picked;
  saveUsedLot();
}

function makeUsedListing(carId: string): UsedCarListing | nil {
  const sp = carSpec(carId);
  if (!sp.ok || sp.value.price <= 0) {
    return null;
  }
  const cols = colours(carId);
  const colCount: int = cols.ok && cols.value.length > 0 ? cols.value.length : 1;
  const colIdx: int = colCount > 1 ? random(0, colCount - 1) : 0;

  // Mileage 12,000 - 95,000 km -> discount 40% - 70% off retail
  const mileage: int = random(12000, 95000);
  const yearBonus: int = sp.value.year > 0 && sp.value.year < 1995 ? 8 : 0;
  let discountPct: int = 40 + Math.floor((mileage - 12000).toFloat() / 83000.0 * 24.0) + yearBonus;
  if (discountPct > 70) {
    discountPct = 70;
  }
  let usedPrice: int = Math.round(sp.value.price.toFloat() * (100 - discountPct).toFloat() / 100.0);
  usedPrice = (usedPrice / 50) * 50;
  if (usedPrice < 2500) {
    usedPrice = 2500;
  }

  return {
    carId,
    colour: colIdx,
    price: usedPrice,
    retailPrice: sp.value.price,
    discountPct,
    mileageKm: mileage,
    sold: false,
  };
}

export function buyUsedListing(index: int): string {
  if (index < 0 || index >= usedLotState.listings.length) {
    return "Invalid listing.";
  }
  const item = usedLotState.listings[index];
  if (item.sold) {
    return "This car has already been sold today.";
  }
  const res = buyCar(item.carId, item.colour, item.price);
  if (!res.ok) {
    playSound("cancel", 0.7);
    if (res.code == "not_enough_credits") {
      return `Not enough credits (need ${formatCredits(item.price)}).`;
    }
    if (res.code == "garage_full") {
      return "Your garage is full! Sell a car first.";
    }
    return res.message;
  }
  garageChanged();
  item.sold = true;
  saveUsedLot();
  playSound("coin", 0.85);
  const sp = carSpec(item.carId);
  const label = sp.ok ? sp.value.name : item.carId;
  return `Bought ${label} for ${formatCredits(item.price)}!`;
}

export interface WantedPreset {
  readonly id: string;
  readonly label: string;
  readonly drivetrain?: string;
  readonly countries?: string[];
  readonly maxPP: int;
  readonly minPP: int;
  readonly maxLengthMm?: int;
  readonly nameNeedles?: string[];
}

export const WANTED_PRESETS: WantedPreset[] = [
  { id: "kei", label: "Kei Car (<= 3400mm / <= 340 PP)", maxPP: 340, minPP: 220, maxLengthMm: 3400 },
  { id: "ff_starter", label: "FF Compact / Hot Hatch (<= 410 PP)", drivetrain: "FF", maxPP: 410, minPP: 280 },
  { id: "fr_sport", label: "FR Sports Coupe (380-460 PP)", drivetrain: "FR", maxPP: 460, minPP: 380 },
  { id: "awd_rally", label: "4WD / Turbo Street (420-520 PP)", drivetrain: "4WD", maxPP: 520, minPP: 420 },
  { id: "mr_exotic", label: "MR Sports / Roadster (400-520 PP)", drivetrain: "MR", maxPP: 520, minPP: 400 },
  { id: "us_muscle", label: "American Muscle (US, 400-540 PP)", countries: ["US"], maxPP: 540, minPP: 400 },
  { id: "euro_gt", label: "European GT / Classic (DE/IT/GB/FR)", countries: ["DE", "IT", "GB", "FR"], maxPP: 560, minPP: 400 },
  { id: "pickup", label: "Sport Truck / Pickup", maxPP: 500, minPP: 300, nameNeedles: ["ram", "silverado", "lightning", "tacoma", "midget", "sst"] },
];

export function placeWantedRequest(preset: WantedPreset, useVoucher: boolean): string {
  const fee: int = useVoucher && careerState.vouchersWanted > 0 ? 0 : WANTED_FINDER_FEE;
  const bal = credits();
  if (!bal.ok || bal.value < fee) {
    playSound("cancel", 0.7);
    return `Need ${formatCredits(fee)} finder's fee.`;
  }

  const all = cars();
  if (!all.ok) {
    return "Car catalog unavailable.";
  }

  const matches: string[] = [];
  for (const id of all.value) {
    const sp = carSpec(id);
    if (!sp.ok || sp.value.price <= 0 || sp.value.category >= 2) {
      continue;
    }
    const pp = computeStockPP(sp.value);
    if (pp < preset.minPP || pp > preset.maxPP) {
      continue;
    }
    if (preset.drivetrain != null && sp.value.drivetrain != preset.drivetrain) {
      continue;
    }
    if (preset.countries != null && !preset.countries.includes(sp.value.countryCode)) {
      continue;
    }
    if (preset.maxLengthMm != null && (sp.value.lengthMm <= 0 || sp.value.lengthMm > preset.maxLengthMm)) {
      continue;
    }
    if (preset.nameNeedles != null && preset.nameNeedles.length > 0) {
      const low = (sp.value.name + " " + id).toLowerCase();
      let ok = false;
      for (const n of preset.nameNeedles) {
        if (low.includes(n)) {
          ok = true;
        }
      }
      if (!ok) {
        continue;
      }
    }
    matches.push(id);
  }

  if (matches.length == 0) {
    return "No matching cars found in catalog.";
  }

  if (fee > 0) {
    addCredits(-fee);
  } else {
    careerState.vouchersWanted = careerState.vouchersWanted - 1;
    saveCareer();
  }

  const d = day();
  const today: int = d.ok ? d.value : 1;
  const pickIdx: int = random(0, matches.length - 1);
  const carId = matches[pickIdx];
  const sp = carSpec(carId);
  const retail: int = sp.ok ? sp.value.price : 20000;
  let usedPrice: int = (Math.round(retail.toFloat() * 0.55) / 50) * 50;
  if (usedPrice < 3000) {
    usedPrice = 3000;
  }

  wantedState.active = true;
  wantedState.carId = carId;
  wantedState.colour = 0;
  wantedState.price = usedPrice;
  wantedState.readyDay = today + 1;
  wantedState.categoryLabel = preset.label;
  saveWanted();

  playSound("ok", 0.8);
  return `Wanted request placed! Your dealer will deliver on Day ${wantedState.readyDay}.`;
}

export function checkWantedArrivalNotice(): void {
  if (!wantedState.active) {
    return;
  }
  const d = day();
  const today: int = d.ok ? d.value : 1;
  if (today >= wantedState.readyDay) {
    const sp = carSpec(wantedState.carId);
    const name = sp.ok ? sp.value.name : wantedState.carId;
    setPendingTicker(text("wantedReady", [name, formatCredits(wantedState.price)]));
  }
}

export function claimWantedCar(): string {
  if (!wantedState.active) {
    return "No active Wanted request.";
  }
  const d = day();
  const today: int = d.ok ? d.value : 1;
  if (today < wantedState.readyDay) {
    return `Still sourcing your car! Arrives on Day ${wantedState.readyDay} (today is Day ${today}).`;
  }
  const res = buyCar(wantedState.carId, wantedState.colour, wantedState.price);
  if (!res.ok) {
    playSound("cancel", 0.7);
    if (res.code == "not_enough_credits") {
      return `Need ${formatCredits(wantedState.price)} to buy your Wanted car.`;
    }
    return res.message;
  }
  garageChanged();
  const sp = carSpec(wantedState.carId);
  const name = sp.ok ? sp.value.name : wantedState.carId;
  wantedState.active = false;
  wantedState.carId = "";
  saveWanted();
  playSound("coin", 0.85);
  return `Purchased Wanted car: ${name}!`;
}

export function sellCurrentCarWithValue(carId: string): string {
  const sp = carSpec(carId);
  const val: int = sp.ok && sp.value.sellPrice > 0 ? sp.value.sellPrice : 2500;
  const res = sellCar(carId, drivenColour(carId), val);
  if (!res.ok) {
    playSound("cancel", 0.7);
    if (res.code == "last_car") {
      return "You cannot sell the last car in your garage.";
    }
    return res.message;
  }
  garageChanged();
  playSound("coin", 0.85);
  const name = sp.ok ? sp.value.name : carId;
  const come = handOverOwedCars();
  const more: string = come.length > 0 ? " " + text("prizeCame", [come.join(", ")]) : "";
  return `Sold ${name} for ${formatCredits(val)}.${more}`;
}
