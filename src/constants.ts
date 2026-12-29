// Constants, Tuning Parts catalog, Tire ordering, Licence definitions, and Scene atmospheres.
import type { HallMeta, LicenceBlockDef, ScenePresetMap, TireGrade, TuningPartDef } from "./types";

export const FRESH_START_CREDITS: int = 18500;
export const VANILLA_NERF_KEEP_PCT: int = 15; // keep 15% of vanilla Single Race payouts (-85%)
export const USED_LOT_SIZE: int = 28;
export const OIL_CHANGE_COST: int = 250;
export const CHASSIS_REFRESH_COST: int = 15000;
export const WANTED_FINDER_FEE: int = 1500;

export const TIRE_ORDER: TireGrade[] = ["N1", "N2", "N3", "S1", "S2", "S3", "R1", "R2", "R3"];

export const TIRE_LABELS: { [key: string]: string } = {
  N1: "Comfort Hard (N1)",
  N2: "Comfort Medium (N2)",
  N3: "Comfort Soft (N3)",
  S1: "Sports Hard (S1)",
  S2: "Sports Medium (S2)",
  S3: "Sports Soft (S3)",
  R1: "Racing Hard (R1)",
  R2: "Racing Medium (R2)",
  R3: "Racing Soft (R3)",
};

export const TIRE_SHORT: { [key: string]: string } = {
  N1: "CH",
  N2: "CM",
  N3: "CS",
  S1: "SH",
  S2: "SM",
  S3: "SS",
  R1: "RH",
  R2: "RM",
  R3: "RS",
};

export const HALLS: HallMeta[] = [
  { id: "beginner", name: "Beginner League", about: "small road cars, short races", label: "Beginner", x: 0, y: 124, width: 69, height: 71 },
  { id: "amateur", name: "Amateur League", about: "sports cars, muscle and tuners", label: "Amateur", x: 59, y: 141, width: 71, height: 72 },
  { id: "pro", name: "Professional League", about: "supercars, JGTC and DTM", label: "Professional", x: 178, y: 130, width: 67, height: 78 },
  { id: "extreme", name: "Extreme League", about: "prototypes and Formula", label: "Extreme", x: 254, y: 145, width: 67, height: 60 },
  { id: "endurance", name: "Endurance Hall", about: "the long races", label: "Endurance", x: 322, y: 134, width: 69, height: 64 },
  { id: "japan", name: "Japanese Hall", about: "from the 70s to touge", label: "Japan", x: 405, y: 69, width: 50, height: 65 },
  { id: "europe", name: "European Hall", about: "classics, hatches and GT", label: "Europe", x: 229, y: 51, width: 48, height: 64 },
  { id: "america", name: "American Hall", about: "muscle and V8s", label: "America", x: 75, y: 55, width: 67, height: 73 },
  { id: "rally", name: "Rally & Special Conditions", about: "dirt, snow and tarmac", label: "Rally", x: 124, y: 123, width: 67, height: 60 },
  { id: "beyond", name: "GT Beyond Spotlight", about: "Valencia and PSP icons", label: "GT Beyond", x: 3, y: 79, width: 68, height: 46 },
  { id: "onemake", name: "One-Make Cups", about: "one brand on the grid", label: "One-Make", x: 312, y: 72, width: 64, height: 43 },
  { id: "special", name: "Special Events", about: "missions and trials", label: "Special", x: 153, y: 54, width: 64, height: 73 },
  { id: "bounty", name: "Weekly Bounties", about: "two new events every week", label: "Bounty", x: 397, y: 150, width: 72, height: 54 },
];

export const LICENCE_BLOCKS: LicenceBlockDef[] = [
  {
    tier: "nat_b",
    name: "National B Licence",
    blocks: ["A", "B", "C"],
    bronzeBonus: 7500,
    silverBonus: 15000,
    goldBonus: 30000,
    payoutPct: 5,
  },
  {
    tier: "nat_a",
    name: "National A Licence",
    blocks: ["D", "E", "F"],
    bronzeBonus: 15000,
    silverBonus: 30000,
    goldBonus: 60000,
    payoutPct: 10,
  },
  {
    tier: "int_b",
    name: "International B Licence",
    blocks: ["G", "H", "I"],
    bronzeBonus: 30000,
    silverBonus: 60000,
    goldBonus: 120000,
    payoutPct: 15,
  },
  {
    tier: "int_a",
    name: "International A Licence",
    blocks: ["J", "K", "L", "M"],
    bronzeBonus: 50000,
    silverBonus: 100000,
    goldBonus: 200000,
    payoutPct: 20,
  },
  {
    tier: "super",
    name: "Super (S) Licence",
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
    id: "ecu", category: "engine", name: "Sports ECU Chip", cost: 1500,
    desc: "+5% engine power across the rev band.",
    powerBonusPct: 5, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 12,
    field: "ecu", level: 1,
  },
  {
    id: "intake_1", category: "engine", name: "Sports Air Filter", cost: 450,
    desc: "+3% throttle response and top-end power.",
    powerBonusPct: 3, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 7,
    field: "intake", level: 1,
  },
  {
    id: "intake_2", category: "engine", name: "Racing Intake Manifold", cost: 2500,
    desc: "+7% high-RPM airflow and peak horsepower.",
    powerBonusPct: 7, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 16,
    field: "intake", level: 2,
  },
  {
    id: "exhaust_1", category: "engine", name: "Sports Exhaust", cost: 1600,
    desc: "+4% engine power and lighter muffler.",
    powerBonusPct: 4, weightDeltaPct: -1, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 10,
    field: "exhaust", level: 1,
  },
  {
    id: "exhaust_2", category: "engine", name: "Semi-Racing Exhaust", cost: 2900,
    desc: "+8% engine power and -2% mass.",
    powerBonusPct: 8, weightDeltaPct: -2, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 19,
    field: "exhaust", level: 2,
  },
  {
    id: "exhaust_3", category: "engine", name: "Titanium Racing Exhaust", cost: 4800,
    desc: "+12% engine power and -3% mass.",
    powerBonusPct: 12, weightDeltaPct: -3, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 28,
    field: "exhaust", level: 3,
  },
  {
    id: "eng_1", category: "engine", name: "Engine Tune Stage 1", cost: 4500,
    desc: "+10% power via polished ports & mild cams.",
    powerBonusPct: 10, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 22,
    field: "engineStage", level: 1,
  },
  {
    id: "eng_2", category: "engine", name: "Engine Tune Stage 2", cost: 12500,
    desc: "+20% power via balanced internals & high-lift cams.",
    powerBonusPct: 20, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 42,
    field: "engineStage", level: 2,
  },
  {
    id: "eng_3", category: "engine", name: "Engine Tune Stage 3", cost: 32000,
    desc: "+32% full race blueprint engine rebuild.",
    powerBonusPct: 32, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 65,
    field: "engineStage", level: 3,
  },

  // Forced Induction
  {
    id: "turbo_1", category: "forced", name: "Turbo Kit Stage 1 (Low RPM)", cost: 4800,
    desc: "+15% torque and mid-range punch.",
    powerBonusPct: 15, weightDeltaPct: 1, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 30,
    field: "forcedInd", level: 1,
  },
  {
    id: "turbo_2", category: "forced", name: "Turbo Kit Stage 2 (Mid RPM)", cost: 13500,
    desc: "+28% peak boost for sports and GT builds.",
    powerBonusPct: 28, weightDeltaPct: 1, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 55,
    field: "forcedInd", level: 2,
  },
  {
    id: "turbo_3", category: "forced", name: "Turbo Kit Stage 3 (High RPM)", cost: 42000,
    desc: "+45% monster boost for Extreme & Like the Wind.",
    powerBonusPct: 45, weightDeltaPct: 2, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 85,
    field: "forcedInd", level: 3,
  },
  {
    id: "supercharger", category: "forced", name: "Supercharger Kit", cost: 14500,
    desc: "+24% instant linear low-end torque.",
    powerBonusPct: 24, weightDeltaPct: 2, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 48,
    field: "forcedInd", level: 4,
  },

  // Weight & Aero
  {
    id: "weight_1", category: "chassis", name: "Weight Reduction Stage 1", cost: 1200,
    desc: "-6% vehicle mass (interior strip & spares).",
    powerBonusPct: 0, weightDeltaPct: -6, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 15,
    field: "weightStage", level: 1,
  },
  {
    id: "weight_2", category: "chassis", name: "Weight Reduction Stage 2", cost: 5500,
    desc: "-12% vehicle mass (polycarbonate & carbon panels).",
    powerBonusPct: 0, weightDeltaPct: -12, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 32,
    field: "weightStage", level: 2,
  },
  {
    id: "weight_3", category: "chassis", name: "Weight Reduction Stage 3", cost: 22000,
    desc: "-18% full race shell lightening.",
    powerBonusPct: 0, weightDeltaPct: -18, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 50,
    field: "weightStage", level: 3,
  },
  {
    id: "aero_wing", category: "chassis", name: "GT Rear Wing & Aero Kit", cost: 3500,
    desc: "+25% high-speed downforce and +4% cornering stability.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 4, brakeBonusPct: 0, aeroBonusPct: 25, ppDelta: 18,
    field: "aero", level: 1,
  },

  // Handling & Brakes
  {
    id: "brakes_1", category: "handling", name: "Sports Brake Kit", cost: 2200,
    desc: "+14% braking power and shorter stopping distances.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 14, aeroBonusPct: 0, ppDelta: 8,
    field: "brakes", level: 1,
  },
  {
    id: "brakes_2", category: "handling", name: "Racing Carbon Brakes", cost: 6800,
    desc: "+28% race-spec stopping power.",
    powerBonusPct: 0, weightDeltaPct: -1, gripBonusPct: 0, brakeBonusPct: 28, aeroBonusPct: 0, ppDelta: 16,
    field: "brakes", level: 2,
  },
  {
    id: "susp_1", category: "handling", name: "Sports Suspension", cost: 3200,
    desc: "+5% mechanical grip and sharper turn-in.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 5, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 10,
    field: "suspension", level: 1,
  },
  {
    id: "susp_2", category: "handling", name: "Full Custom Racing Suspension", cost: 16000,
    desc: "+10% mechanical grip and full ride height tuning.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 10, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 22,
    field: "suspension", level: 2,
  },

  // Tires
  {
    id: "tire_N1", category: "tires", name: "Comfort Hard (N1)", cost: 800,
    desc: "Entry economy compound for classic & wet challenges.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 0,
    tireValue: "N1", field: "tire", level: 0,
  },
  {
    id: "tire_N2", category: "tires", name: "Comfort Medium (N2)", cost: 1200,
    desc: "Balanced street comfort tire.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 5,
    tireValue: "N2", field: "tire", level: 1,
  },
  {
    id: "tire_N3", category: "tires", name: "Comfort Soft (N3)", cost: 1800,
    desc: "High-grip comfort tire for Beginner & Classic cups.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 10,
    tireValue: "N3", field: "tire", level: 2,
  },
  {
    id: "tire_S1", category: "tires", name: "Sports Hard (S1)", cost: 3500,
    desc: "Durable sport rubber for Clubman & Muscle events.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 18,
    tireValue: "S1", field: "tire", level: 3,
  },
  {
    id: "tire_S2", category: "tires", name: "Sports Medium (S2)", cost: 5500,
    desc: "Track-day sport compound for Amateur & Regional halls.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 26,
    tireValue: "S2", field: "tire", level: 4,
  },
  {
    id: "tire_S3", category: "tires", name: "Sports Soft (S3)", cost: 8500,
    desc: "Sticky street-legal semi-slick for Supercar events.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 35,
    tireValue: "S3", field: "tire", level: 5,
  },
  {
    id: "tire_R1", category: "tires", name: "Racing Hard (R1)", cost: 15000,
    desc: "Endurance slick compound for GT500, DTM & 300km races.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 48,
    tireValue: "R1", field: "tire", level: 6,
  },
  {
    id: "tire_R2", category: "tires", name: "Racing Medium (R2)", cost: 24000,
    desc: "High-grip racing slick for GT World & All-Stars.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 60,
    tireValue: "R2", field: "tire", level: 7,
  },
  {
    id: "tire_R3", category: "tires", name: "Racing Soft (R3)", cost: 36000,
    desc: "Maximum grip qualifying slick for Extreme & Le Mans.",
    powerBonusPct: 0, weightDeltaPct: 0, gripBonusPct: 0, brakeBonusPct: 0, aeroBonusPct: 0, ppDelta: 74,
    tireValue: "R3", field: "tire", level: 8,
  },

  // Nitrous
  {
    id: "nos_kit", category: "nitrous", name: "Nitrous Oxide (NOS) System", cost: 5000,
    desc: "Hold NOS button in-race for live thrust boost with HUD bottle bar.",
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
