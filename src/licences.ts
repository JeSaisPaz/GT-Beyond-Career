// Optional Driving Challenge Licences (Blocks A-Q) with one-time credit bonuses and career payout multiplier.
import { addCredits, challenge } from "gtts:career";
import { formatCredits } from "gtts:time";
import { text } from "gtts:ui";
import { LICENCE_BLOCKS } from "./constants";
import { careerState, saveCareer, setPendingTicker } from "./state";
import type { LicenceBlockDef, LicenceTier } from "./types";

export interface LicenceTierStatus {
  readonly def: LicenceBlockDef;
  readonly total: int;
  readonly blocksDone: int; // blocks with a medal in all their tests
  readonly bronzeCount: int;
  readonly silverCount: int;
  readonly goldCount: int;
  readonly achieved: "none" | "bronze" | "silver" | "gold";
}

function medalLevel(m: string): int {
  if (m == "gold") {
    return 3;
  }
  if (m == "silver") {
    return 2;
  }
  if (m == "bronze") {
    return 1;
  }
  return 0;
}

export function scanLicenceStatus(): LicenceTierStatus[] {
  const out: LicenceTierStatus[] = [];
  for (const def of LICENCE_BLOCKS) {
    let total: int = 0;
    let bronze: int = 0;
    let silver: int = 0;
    let gold: int = 0;
    let blocksDone: int = 0;
    for (const block of def.blocks) {
      const before: int = bronze;
      for (let num = 1; num <= 6; num++) {
        total++;
        const rec = challenge(`${block}-${num}`);
        if (rec.ok) {
          const lvl = medalLevel(rec.value.medal);
          if (lvl >= 1) {
            bronze++;
          }
          if (lvl >= 2) {
            silver++;
          }
          if (lvl >= 3) {
            gold++;
          }
        }
      }
      if (bronze - before == 6) {
        blocksDone++;
      }
    }
    let achieved: "none" | "bronze" | "silver" | "gold" = "none";
    if (gold >= total && total > 0) {
      achieved = "gold";
    } else if (silver >= total && total > 0) {
      achieved = "silver";
    } else if (bronze >= total && total > 0) {
      achieved = "bronze";
    }
    out.push({ def, total, blocksDone, bronzeCount: bronze, silverCount: silver, goldCount: gold, achieved });
  }
  return out;
}

export function getLicencePayoutBonusPct(): int {
  const statuses = scanLicenceStatus();
  let bestPct: int = 0;
  for (const s of statuses) {
    if (s.achieved != "none" && s.def.payoutPct > bestPct) {
      bestPct = s.def.payoutPct;
    }
  }
  return bestPct;
}

export function highestLicenceTier(): LicenceTier {
  const statuses = scanLicenceStatus();
  let best: LicenceTier = "none";
  for (const s of statuses) {
    if (s.achieved != "none") {
      best = s.def.tier;
    }
  }
  return best;
}

// Automatically awards newly earned Bronze / Silver / Gold licence credit bonuses.
export function checkAndAwardLicenceBonuses(): int {
  const statuses = scanLicenceStatus();
  let totalAwarded: int = 0;
  let lastNotice: string = "";

  for (const s of statuses) {
    const lvl = medalLevel(s.achieved);
    if (lvl >= 1) {
      const k = `${s.def.tier}:bronze`;
      if (careerState.licenceClaimed[k] != true) {
        careerState.licenceClaimed[k] = true;
        addCredits(s.def.bronzeBonus);
        totalAwarded = totalAwarded + s.def.bronzeBonus;
        lastNotice = text("licenceAward", [s.def.name, "Bronze", formatCredits(s.def.bronzeBonus), `${s.def.payoutPct}`]);
      }
    }
    if (lvl >= 2) {
      const k = `${s.def.tier}:silver`;
      if (careerState.licenceClaimed[k] != true) {
        careerState.licenceClaimed[k] = true;
        addCredits(s.def.silverBonus);
        totalAwarded = totalAwarded + s.def.silverBonus;
        lastNotice = text("licenceAward", [s.def.name, "Silver", formatCredits(s.def.silverBonus), `${s.def.payoutPct}`]);
      }
    }
    if (lvl >= 3) {
      const k = `${s.def.tier}:gold`;
      if (careerState.licenceClaimed[k] != true) {
        careerState.licenceClaimed[k] = true;
        addCredits(s.def.goldBonus);
        totalAwarded = totalAwarded + s.def.goldBonus;
        lastNotice = text("licenceAward", [s.def.name, "Gold", formatCredits(s.def.goldBonus), `${s.def.payoutPct}`]);
      }
    }
  }

  if (totalAwarded > 0) {
    careerState.totalCareerEarned = careerState.totalCareerEarned + totalAwarded;
    saveCareer();
    if (lastNotice != "") {
      setPendingTicker(lastNotice);
    }
  }
  return totalAwarded;
}

export function licenceDisplayName(tier: LicenceTier): string {
  switch (tier) {
    case "nat_b":
      return "National B";
    case "nat_a":
      return "National A";
    case "int_b":
      return "International B";
    case "int_a":
      return "International A";
    case "super":
      return "Super (S)";
    default:
      return "Open";
  }
}
