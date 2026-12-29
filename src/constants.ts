// Constants, Tuning Parts catalog, Tire ordering, Licence definitions, and Scene atmospheres.
import type { HallMeta, LicenceBlockDef, ScenePresetMap, TireGrade, TuningPartDef } from "./types";

export const FRESH_START_CREDITS: int = 18500;
export const VANILLA_NERF_KEEP_PCT: int = 15; // keep 15% of vanilla Single Race payouts (-85%)
export const USED_LOT_SIZE: int = 28;
export const OIL_CHANGE_COST: int = 250;
export const CHASSIS_REFRESH_COST: int = 15000;
export const WANTED_FINDER_FEE: int = 1500;

export const TIRE_ORDER: TireGrade[] = ["N1", "N2", "N3", "S1", "S2", "S3", "R1", "R2", "R3"];

export const HALLS: HallMeta[] = [
  { id: "beginner", x: 0, y: 124, width: 69, height: 71 },
  { id: "amateur", x: 59, y: 141, width: 71, height: 72 },
  { id: "pro", x: 178, y: 130, width: 67, height: 78 },
  { id: "extreme", x: 254, y: 145, width: 67, height: 60 },
  { id: "endurance", x: 322, y: 134, width: 69, height: 64 },
  { id: "japan", x: 405, y: 69, width: 50, height: 65 },
  { id: "europe", x: 229, y: 51, width: 48, height: 64 },
  { id: "america", x: 75, y: 55, width: 67, height: 73 },
  { id: "rally", x: 124, y: 123, width: 67, height: 60 },
  { id: "beyond", x: 3, y: 79, width: 68, height: 46 },
  { id: "onemake", x: 312, y: 72, width: 64, height: 43 },
  { id: "special", x: 153, y: 54, width: 64, height: 73 },
  { id: "bounty", x: 397, y: 150, width: 72, height: 54 },
];

export const LICENCE_BLOCKS: LicenceBlockDef[] = [
  {
    tier: "nat_b",
    blocks: ["A", "B", "C"],
    bronzeBonus: 7500,
    silverBonus: 15000,
    goldBonus: 30000,
    payoutPct: 5,
  },
  {
    tier: "nat_a",
    blocks: ["D", "E", "F"],
    bronzeBonus: 15000,
    silverBonus: 30000,
    goldBonus: 60000,
    payoutPct: 10,
  },
  {
    tier: "int_b",
    blocks: ["G", "H", "I"],
    bronzeBonus: 30000,
    silverBonus: 60000,
    goldBonus: 120000,
    payoutPct: 15,
  },
  {
    tier: "int_a",
    blocks: ["J", "K", "L", "M"],
    bronzeBonus: 50000,
    silverBonus: 100000,
    goldBonus: 200000,
    payoutPct: 20,
  },
  {
    tier: "super",
    blocks: ["N", "O", "P", "Q"],
    bronzeBonus: 100000,
    silverBonus: 200000,
    goldBonus: 400000,
    payoutPct: 25,
  },
];

export const SCENE_MOODS: ScenePresetMap = {
  sunset: {
    sun: "#ffb068",
    ambient: "#6e4e58",
    fog: "#d88a5a",
    fogStart: 120.0,
    fogEnd: 1100.0,
    sky: "#ffaa72",
  },
  twilight: {
    sun: "#9890d8",
    ambient: "#383c66",
    fog: "#484c7a",
    fogStart: 90.0,
    fogEnd: 850.0,
    sky: "#525894",
  },
  night: {
    sun: "#586890",
    ambient: "#1c2238",
    fog: "#161a2b",
    fogStart: 40.0,
    fogEnd: 480.0,
    sky: "#222944",
  },
  fog: {
    sun: "#cfd6dc",
    ambient: "#7a848e",
    fog: "#b8c2cc",
    fogStart: 25.0,
    fogEnd: 340.0,
    sky: "#a8b2bc",
  },
  overcast: {
    sun: "#c2cad2",
    ambient: "#6a7480",
    fog: "#9aa4ae",
    fogStart: 160.0,
    fogEnd: 1400.0,
    sky: "#8e9aa6",
  },
};

export const TUNING_PARTS: TuningPartDef[] = [
  // Engine & Intake / Exhaust
  {
    id: "ecu", category: "engine", cost: 1500,
    powerBonusPct: 5, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 12,
    field: "ecu", level: 1,
  },
  {
    id: "intake_1", category: "engine", cost: 450,
    powerBonusPct: 3, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 7,
    field: "intake", level: 1,
  },
  {
    id: "intake_2", category: "engine", cost: 2500,
    powerBonusPct: 7, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 16,
    field: "intake", level: 2,
  },
  {
    id: "exhaust_1", category: "engine", cost: 1600,
    powerBonusPct: 4, weightDeltaPct: -1, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 10,
    field: "exhaust", level: 1,
  },
  {
    id: "exhaust_2", category: "engine", cost: 2900,
    powerBonusPct: 8, weightDeltaPct: -2, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 19,
    field: "exhaust", level: 2,
  },
  {
    id: "exhaust_3", category: "engine", cost: 4800,
    powerBonusPct: 12, weightDeltaPct: -3, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 28,
    field: "exhaust", level: 3,
  },
  {
    id: "eng_1", category: "engine", cost: 4500,
    powerBonusPct: 10, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 22,
    field: "engineStage", level: 1,
  },
  {
    id: "eng_2", category: "engine", cost: 12500,
    powerBonusPct: 20, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 42,
    field: "engineStage", level: 2,
  },
  {
    id: "eng_3", category: "engine", cost: 32000,
    powerBonusPct: 32, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 65,
    field: "engineStage", level: 3,
  },

  // Forced Induction
  {
    id: "turbo_1", category: "forced", cost: 4800,
    powerBonusPct: 15, weightDeltaPct: 1, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 30,
    field: "forcedInd", level: 1,
  },
  {
    id: "turbo_2", category: "forced", cost: 13500,
    powerBonusPct: 28, weightDeltaPct: 1, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 55,
    field: "forcedInd", level: 2,
  },
  {
    id: "turbo_3", category: "forced", cost: 42000,
    powerBonusPct: 45, weightDeltaPct: 2, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 85,
    field: "forcedInd", level: 3,
  },
  {
    id: "supercharger", category: "forced", cost: 14500,
    powerBonusPct: 24, weightDeltaPct: 2, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 48,
    field: "forcedInd", level: 4,
  },

  // Weight & Aero
  {
    id: "weight_1", category: "chassis", cost: 1200,
    powerBonusPct: 0, weightDeltaPct: -6, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 15,
    field: "weightStage", level: 1,
  },
  {
    id: "weight_2", category: "chassis", cost: 5500,
    powerBonusPct: 0, weightDeltaPct: -12, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 32,
    field: "weightStage", level: 2,
  },
  {
    id: "weight_3", category: "chassis", cost: 22000,
    powerBonusPct: 0, weightDeltaPct: -18, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 50,
    field: "weightStage", level: 3,
  },
  {
    id: "aero_wing", category: "chassis", cost: 3500,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 4, brakeBonusPct: 0, aeroBonusPct: 25, ppDelta: 18,
    field: "aero", level: 1,
  },

  // Handling & Brakes
  {
    id: "brakes_1", category: "handling", cost: 2200,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 14, aeroBonusPct: 0, ppDelta: 8,
    field: "brakes", level: 1,
  },
  {
    id: "brakes_2", category: "handling", cost: 6800,
    powerBonusPct: 0, weightDeltaPct: -1, gripBonusPct: 0, brakeBonusPct: 28, aeroBonusPct: 0, ppDelta: 16,
    field: "brakes", level: 2,
  },
  {
    id: "susp_1", category: "handling", cost: 3200,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 5, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 10,
    field: "suspension", level: 1,
  },
  {
    id: "susp_2", category: "handling", cost: 16000,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 10, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 22,
    field: "suspension", level: 2,
  },

  // Tires
  {
    id: "tire_N1", category: "tires", cost: 800,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 0,
    tireValue: "N1", field: "tire", level: 0,
  },
  {
    id: "tire_N2", category: "tires", cost: 1200,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 5,
    tireValue: "N2", field: "tire", level: 1,
  },
  {
    id: "tire_N3", category: "tires", cost: 1800,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 10,
    tireValue: "N3", field: "tire", level: 2,
  },
  {
    id: "tire_S1", category: "tires", cost: 3500,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 18,
    tireValue: "S1", field: "tire", level: 3,
  },
  {
    id: "tire_S2", category: "tires", cost: 5500,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 26,
    tireValue: "S2", field: "tire", level: 4,
  },
  {
    id: "tire_S3", category: "tires", cost: 8500,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 35,
    tireValue: "S3", field: "tire", level: 5,
  },
  {
    id: "tire_R1", category: "tires", cost: 15000,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 48,
    tireValue: "R1", field: "tire", level: 6,
  },
  {
    id: "tire_R2", category: "tires", cost: 24000,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 60,
    tireValue: "R2", field: "tire", level: 7,
  },
  {
    id: "tire_R3", category: "tires", cost: 36000,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 74,
    tireValue: "R3", field: "tire", level: 8,
  },

  // Nitrous
  {
    id: "nos_kit", category: "nitrous", cost: 5000,
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 15,
    field: "nos", level: 1,
  },
];

export function tireRank(tire: TireGrade): int {
  for (let i = 0; i < TIRE_ORDER.length; i++) {
    if (TIRE_ORDER[i] == tire) {
      return i;
    }
  }
  return 3;
}
