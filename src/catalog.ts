// Complete 149-Event Unified GT3-GT6 Master Catalog mapped to GT PSP's 45 verified circuits & 837 SpecDB cars.
import { day } from "gtts:career";
import type {
  EntryRules,
  EventDef,
  EventKind,
  HallId,
  LicenceTier,
  PrizeMode,
  RoundDef,
  SceneMood,
} from "./types";

function r(course: string, laps: int, mood?: SceneMood, aiSkill?: int): RoundDef {
  return { id: `${course}_${laps}`, course, laps, mood, aiSkill };
}

function rId(id: string, course: string, laps: int, mood?: SceneMood, aiSkill?: int): RoundDef {
  return { id, course, laps, mood, aiSkill };
}

function makeEvent(
  num: int,
  id: string,
  name: string,
  origin: string,
  hall: HallId,
  recommendedLicence: LicenceTier,
  rules: EntryRules,
  basePrize: int,
  champBonus: int,
  prizeMode: PrizeMode,
  rounds: RoundDef[],
  prizeCar?: string,
  roulette?: string[],
  subGroup?: string,
  kind: EventKind = "cup",
  loanerCar?: string,
  rivals?: string[],
  note?: string
): EventDef {
  return {
    id, num, name, origin, hall, subGroup, kind, recommendedLicence, rules,
    basePrize, champBonus, prizeMode, prizeCar, roulette, loanerCar, rivals, rounds, note,
  };
}

let cachedEvents: EventDef[] = [];

export function getAllStaticEvents(): EventDef[] {
  if (cachedEvents.length > 0) {
    return cachedEvents;
  }
  const e: EventDef[] = [];

  // =========================================================================
  // 1. BEGINNER LEAGUE (12 Events)
  // =========================================================================
  e.push(makeEvent(1, "beg_sunday", "Sunday Cup", "GT3-6", "beginner", "none",
    { maxPP: 360, maxTire: "N3", roadOnly: true }, 1500, 5000, "fixed",
    [r("mini_ps2", 2), r("highspeedring_ps2", 2), r("20r60r_ps2", 3), r("tsukuba_ps2", 2)],
    "punto_hgt_abarth_00"));
  e.push(makeEvent(2, "beg_clubman", "Clubman Cup", "GT3-6", "beginner", "none",
    { maxPP: 420, maxTire: "S1", roadOnly: true }, 2500, 8000, "fixed",
    [r("autumn_ps2", 3), r("apricot_ps2", 3), r("deepforest_ps2", 3), r("trialmt_ps2", 3)],
    "atenza_5hb_01"));
  e.push(makeEvent(3, "beg_ff", "FF Challenge", "GT3-6", "beginner", "none",
    { maxPP: 400, maxTire: "S1", drivetrain: ["FF"], roadOnly: true }, 2200, 7500, "fixed",
    [r("tsukuba_ps2", 3), r("suzuka_east_ps2", 3), r("midfield_ps2", 3), r("motegi_west_ps2", 3)],
    "civic_r_97"));
  e.push(makeEvent(4, "beg_fr", "FR Challenge", "GT3-6", "beginner", "nat_b",
    { maxPP: 430, maxTire: "S1", drivetrain: ["FR"], roadOnly: true }, 2600, 9000, "fixed",
    [r("trialmt_ps2", 3), r("deepforest_ps2", 3), r("laguna_ps2", 3), r("seattle_ps2", 3)],
    "s14_ks_aero_96"));
  e.push(makeEvent(5, "beg_4wd", "4WD Challenge", "GT3-6", "beginner", "nat_b",
    { maxPP: 450, maxTire: "S1", drivetrain: ["4WD"], roadOnly: true }, 2800, 10000, "fixed",
    [r("grandvalley_east_ps2", 3), r("apricot_ps2", 3), r("autumn_ps2", 3), r("fisco_ps2", 3)],
    "lancer_evo4_96"));
  e.push(makeEvent(6, "beg_mr", "MR Challenge", "GT3-6", "beginner", "nat_b",
    { maxPP: 450, maxTire: "S1", drivetrain: ["MR"], roadOnly: true }, 2800, 10000, "fixed",
    [r("midfield_ps2", 3), r("infineon_ps2", 3), r("capri_ps2", 2), r("paris_tarmac_ps2", 3)],
    "mr2_gts_97"));
  e.push(makeEvent(7, "beg_kei", "Lightweight K-Car Cup", "GT4-6", "beginner", "none",
    { maxPP: 340, maxTire: "N3", maxLengthMm: 3400, roadOnly: true }, 1800, 6000, "fixed",
    [r("kashiwa_ps2", 4), r("20r60r_ps2", 4), r("mini_ps2", 3)],
    "cappuccino_95"));
  e.push(makeEvent(8, "beg_spider", "Spider & Roadster Cup", "GT3-5", "beginner", "nat_b",
    { maxPP: 420, maxTire: "S1", roadOnly: true, nameContains: ["roadster", "mx-5", "miata", "s2000", "elise", "spider", "mr-s", "barchetta", "copen", "cappuccino", "z4", "slk", "convertible", "tt"] },
    2600, 8500, "fixed",
    [r("trialmt_ps2", 3), r("motegi_east_ps2", 3), r("capri_ps2", 2)],
    "elise2000_00"));
  e.push(makeEvent(9, "beg_truck", "Sport Truck Race", "GT4-5", "beginner", "nat_b",
    { maxPP: 460, maxTire: "S1", nameContains: ["silverado", "ram", "lightning", "tacoma", "midget", "sst", "f-150"] },
    3000, 10000, "fixed",
    [r("laguna_ps2", 3), r("fisco_ps2", 3), r("seattle_ps2", 3)],
    "silverado_sst_02"));
  e.push(makeEvent(10, "beg_vitz", "Vitz / Yaris Pink Cup", "GT3-5", "beginner", "none",
    { maxPP: 370, maxTire: "N3", nameContains: ["vitz", "yaris"] }, 2000, 7000, "fixed",
    [r("tsukuba_ps2", 3), r("mini_ps2", 3), r("suzuka_east_ps2", 3), r("kashiwa_ps2", 4)],
    "vitz_rs_turbo_02"));
  e.push(makeEvent(11, "beg_compact", "World Compact Car Race", "GT4-6", "beginner", "nat_b",
    { maxPP: 410, maxTire: "S1", maxLengthMm: 4000, roadOnly: true }, 2400, 8500, "fixed",
    [r("autumn_ps2", 3), r("paris_tarmac_ps2", 3), r("tsukuba_ps2", 3), r("seattle_ps2", 3)],
    "clio_sport_v6_00"));
  e.push(makeEvent(12, "beg_finale", "Beginner Grand Finale", "GT5-6", "beginner", "nat_b",
    { maxPP: 440, maxTire: "S1", roadOnly: true }, 3500, 15000, "roulette",
    [r("highspeedring_ps2", 4), r("deepforest_ps2", 4), r("grandvalley_ps2", 4)],
    undefined, ["civic_r_01", "integra_r_98", "rx8_types_03", "golf_r32_3d_03"]));

  // =========================================================================
  // 2. AMATEUR LEAGUE (12 Events)
  // =========================================================================
  e.push(makeEvent(13, "ama_classic", "World Classic Car Series", "GT4-6", "amateur", "nat_a",
    { maxPP: 430, maxTire: "N3", yearMax: 1970, roadOnly: true }, 5000, 20000, "fixed",
    [r("montecarlo_ps2", 3), r("fisco_ps2", 4), r("laguna_ps2", 3), r("yosemite_ps2", 3), r("nurburgring_ps2", 1)],
    "_300sl_coupe_54"));
  e.push(makeEvent(14, "ama_na", "NA Sports Tune Championship", "GT3-4", "amateur", "nat_a",
    { maxPP: 500, maxTire: "S2", roadOnly: true }, 6500, 25000, "fixed",
    [r("apricot_ps2", 4), r("trialmt_ps2", 4), r("grandvalley_ps2", 4), r("suzuka_ps2", 4), r("infineon_ps2", 4)],
    "nsx_r_02"));
  e.push(makeEvent(15, "ama_turbo", "Turbo Sports Championship", "GT3-5", "amateur", "nat_a",
    { maxPP: 520, maxTire: "S2", roadOnly: true }, 7000, 28000, "fixed",
    [r("highspeedring_ps2", 5), r("midfield_ps2", 5), r("new_fisco_ps2", 4), r("akasaka_ps2", 4), r("seattle_ps2", 4)],
    "rx7_spiritr_a_02"));
  e.push(makeEvent(16, "ama_boxer", "Boxer Spirit", "GT3-5", "amateur", "nat_a",
    { maxPP: 500, maxTire: "S2", makers: ["subaru", "ruf"] }, 6500, 22000, "fixed",
    [r("infineon_ps2", 4), r("deepforest_ps2", 4), r("midfield_ps2", 4)],
    "_3400s_00"));
  e.push(makeEvent(17, "ama_hothatch", "Hot Hatch Trophy", "GT6", "amateur", "nat_a",
    { maxPP: 470, maxTire: "S2", maxLengthMm: 4300, drivetrain: ["FF", "4WD"], roadOnly: true }, 5500, 18000, "fixed",
    [r("tsukuba_ps2", 4), r("autumn_ps2", 4), r("paris_tarmac_ps2", 4), r("suzuka_west_ps2", 4)],
    "focus_rs_02"));
  e.push(makeEvent(18, "ama_classic_muscle", "Classic Muscle Car Championship", "GT4-6", "amateur", "nat_a",
    { maxPP: 500, maxTire: "S1", countries: ["US"], yearMax: 1979, roadOnly: true }, 6500, 24000, "fixed",
    [r("seattle_ps2", 4), r("newyork_ps2", 4), r("laguna_ps2", 4), r("infineon_ps2", 4)],
    "ac_427_sc_66"));
  e.push(makeEvent(19, "ama_modern_muscle", "Modern Muscle Car Championship", "GT4-5", "amateur", "nat_a",
    { maxPP: 540, maxTire: "S2", countries: ["US"], yearMin: 1980, roadOnly: true }, 7500, 28000, "fixed",
    [r("newyork_ps2", 4), r("yosemite_ps2", 4), r("laguna_ps2", 4), r("motegi_ps2", 4)],
    "viper_gts_99"));
  e.push(makeEvent(20, "ama_nostalgia", "Supercar Nostalgia Cup", "GT5-6", "amateur", "nat_a",
    { maxPP: 530, maxTire: "S2", yearMax: 1979 }, 8000, 30000, "fixed",
    [r("montecarlo_ps2", 4), r("laguna_ps2", 4), r("trialmt_ps2", 4), r("grandvalley_ps2", 4)],
    "countach_lp400_74"));
  e.push(makeEvent(21, "ama_clubsport", "Touring Car / Clubsport Cup", "GT3-6", "amateur", "nat_a",
    { maxPP: 520, maxTire: "S3", roadOnly: true }, 7000, 26000, "fixed",
    [r("midfield_ps2", 4), r("grandvalley_ps2", 4), r("new_fisco_ps2", 4), r("akasaka_ps2", 4)],
    "m3_csl_03"));
  e.push(makeEvent(22, "ama_italia", "Festival Italia", "GT5-6", "amateur", "nat_a",
    { maxPP: 530, maxTire: "S2", countries: ["IT"] }, 7500, 28000, "fixed",
    [r("capri_ps2", 3), r("assisi_ps2", 3), r("montecarlo_ps2", 4), r("autumn_ps2", 4)],
    "alfa_gt_32_v6_24v_04"));
  e.push(makeEvent(23, "ama_tuner_gp", "Tuning Car Grand Prix", "GT4-5", "amateur", "nat_a",
    { maxPP: 560, maxTire: "S3" }, 8500, 35000, "roulette",
    [r("tsukuba_ps2", 5), r("apricot_ps2", 5), r("akasaka_ps2", 5), r("fisco_ps2", 5), r("yosemite_ps2", 5)],
    undefined, ["amuse_s2000_gt1_04", "mines_r34_00", "spoon_s2000_race_00", "nismo400r_96"]));
  e.push(makeEvent(24, "ama_champ", "Amateur Championship", "GT3", "amateur", "nat_a",
    { maxPP: 550, maxTire: "S3", roadOnly: true }, 9000, 40000, "roulette",
    [r("trialmt_ps2", 5), r("apricot_ps2", 5), r("laguna_ps2", 5), r("akasaka_ps2", 5), r("grandvalley_ps2", 5)],
    undefined, ["r34_gtr_v2_nur_02", "nsx_r_02", "cerbera_speed6_97", "corvette_z06_00"]));

  // =========================================================================
  // 3. PROFESSIONAL LEAGUE (12 Events)
  // =========================================================================
  e.push(makeEvent(25, "pro_supercar", "Supercar Festival", "GT4-6", "pro", "int_b",
    { maxPP: 600, maxTire: "S3", minPowerPs: 450, roadOnly: true }, 14000, 55000, "fixed",
    [r("newyork_ps2", 5), r("midfield_ps2", 5), r("seoul_ps2", 5), r("infineon_ps2", 5), r("new_fisco_ps2", 5)],
    "cizeta_v16t_94"));
  e.push(makeEvent(26, "pro_cavallino", "La Festa Cavallino", "GT5", "pro", "int_b",
    { maxPP: 620, maxTire: "S3", countries: ["IT"] }, 16000, 65000, "fixed",
    [r("montecarlo_ps2", 5), r("laguna_ps2", 5), r("sarthe_ps2", 2), r("trialmt_ps2", 5)],
    "enzo_ferrari_02_psp"));
  e.push(makeEvent(27, "pro_schwarz_b", "Schwarzwald Liga B", "GT4-5", "pro", "int_b",
    { maxPP: 580, maxTire: "S3", countries: ["DE"] }, 14000, 50000, "fixed",
    [r("nurburgring_ps2", 2), r("new_fisco_ps2", 5), r("suzuka_ps2", 5), r("deepforest_ps2", 5)],
    "clk_race_00"));
  e.push(makeEvent(28, "pro_british_gt", "British GT Series", "GT4-6", "pro", "int_b",
    { maxPP: 570, maxTire: "S3", countries: ["GB"] }, 13000, 48000, "fixed",
    [r("grandvalley_ps2", 5), r("apricot_ps2", 5), r("laguna_ps2", 5), r("yosemite_ps2", 5)],
    "xj220_gt_road_92"));
  e.push(makeEvent(29, "pro_jgtc", "Super GT / All-Japan GT (JGTC)", "GT3-5", "pro", "int_b",
    { maxPP: 630, maxTire: "R1", raceOnly: true }, 18000, 85000, "roulette",
    [r("akasaka_ps2", 6), r("suzuka_ps2", 6), r("new_fisco_ps2", 6), r("motegi_ps2", 6), r("tsukuba_ps2", 8), r("seoul_ps2", 6), r("laguna_ps2", 6)],
    undefined, ["castrol_supra_00", "calsonic_gtr_00", "arta_nsx_00", "loctite_nsx_01"]));
  e.push(makeEvent(30, "pro_dtm", "Deutsche Tourenwagen (DTM)", "GT4-5", "pro", "int_b",
    { maxPP: 620, maxTire: "R1", raceOnly: true }, 18000, 80000, "roulette",
    [r("nurburgring_ps2", 2), r("paris_tarmac_ps2", 6), r("new_fisco_ps2", 6), r("highspeedring_ps2", 7), r("infineon_ps2", 6)],
    undefined, ["a4_dtm_04", "opel_astra_race_00", "_155_v6ti_dtm_93", "_190e_evo2_dtm_92"]));
  e.push(makeEvent(31, "pro_pd_cup", "Polyphony Digital Cup", "GT3-5", "pro", "int_b",
    { maxPP: 550, maxTire: "S2", roadOnly: true, stockOnly: true }, 15000, 90000, "fixed",
    [r("motegi_ps2", 5), r("seattle_ps2", 5), r("apricot_ps2", 5), r("trialmt_ps2", 5), r("grandvalley_ps2", 5), r("deepforest_ps2", 5), r("midfield_ps2", 5), r("suzuka_ps2", 5), r("akasaka_ps2", 5), r("yosemite_ps2", 5)],
    "opera_s2000_04"));
  e.push(makeEvent(32, "pro_historic", "Historic Racing Car Cup", "GT5-6", "pro", "int_b",
    { maxPP: 630, maxTire: "R1", yearMax: 1979 }, 18000, 75000, "fixed",
    [r("montecarlo_ps2", 6), r("deepforest_ps2", 6), r("sarthe_old_ps2", 3), r("laguna_ps2", 6)],
    "chaparral_2d_race_67"));
  e.push(makeEvent(33, "pro_allstars_gt5", "Gran Turismo All-Stars (GT5)", "GT5", "pro", "int_b",
    { maxPP: 660, maxTire: "R2" }, 20000, 95000, "fixed",
    [r("trialmt_ps2", 6), r("grandvalley_ps2", 6), r("akasaka_ps2", 6), r("nurburgring_ps2", 2), r("highspeedring_ps2", 7)],
    "amuse_carbonr_04"));
  e.push(makeEvent(34, "pro_gt3_lms", "GT3 / LMS Cup", "GT6", "pro", "int_b",
    { maxPP: 640, maxTire: "R1", raceOnly: true }, 19000, 85000, "fixed",
    [r("suzuka_ps2", 6), r("infineon_ps2", 6), r("laguna_ps2", 6), r("valencia_ps2", 6), r("sarthe_ps2", 3)],
    "r8_lms_09"));
  e.push(makeEvent(35, "pro_1000miles", "1000 Miles! Classic Rally", "GT4", "pro", "int_b",
    { maxPP: 450, maxTire: "S1", yearMax: 1970, roadOnly: true }, 22000, 100000, "fixed",
    [r("nurburgring_ps2", 3, "overcast"), r("paris_tarmac_ps2", 10, "sunset"), r("montecarlo_ps2", 10), r("sarthe_old_ps2", 4, "sunset")],
    "giulia_sprint_gta_65"));
  e.push(makeEvent(36, "pro_gtwc", "Gran Turismo World Championship", "GT3-6", "pro", "int_b",
    { maxPP: 680, maxTire: "R2" }, 25000, 150000, "fixed",
    [r("akasaka_ps2", 7), r("oval_ps2", 12), r("seoul_ps2", 7), r("yosemite_ps2", 7), r("newyork_ps2", 7), r("paris_tarmac_ps2", 7), r("sarthe_ps2", 3), r("suzuka_ps2", 7), r("grandvalley_ps2", 7), r("midfield_ps2", 7)],
    "ford_gt_lm_sp2_04"));

  // =========================================================================
  // 4. EXTREME LEAGUE (11 Events)
  // =========================================================================
  e.push(makeEvent(37, "ext_allstars_gt4", "Gran Turismo All-Stars (GT4)", "GT4", "extreme", "int_a",
    { maxPP: 730, maxTire: "R3" }, 30000, 200000, "fixed",
    [r("highspeedring_ps2", 8), r("fisco_ps2", 8), r("laguna_ps2", 8), r("autumn_ps2", 8), r("testcourse_ps2", 5), r("grandvalley_ps2", 8), r("suzuka_ps2", 8), r("infineon_ps2", 8), r("sarthe_ps2", 4), r("nurburgring_ps2", 2)],
    "mclaren_f1_gtr_long_97"));
  e.push(makeEvent(38, "ext_dreamcar", "Dream Car Championship", "GT3-6", "extreme", "int_a",
    { maxPP: 700, maxTire: "R3" }, 28000, 180000, "roulette",
    [r("paris_tarmac_ps2", 8), r("akasaka_ps2", 8), r("deepforest_ps2", 8), r("seoul_ps2", 8), r("testcourse_ps2", 5), r("montecarlo_ps2", 8), r("sarthe_ps2", 4), r("yosemite_ps2", 8), r("suzuka_ps2", 8)],
    undefined, ["ford_gt_lm_sp2_04", "gtr_concept_lm_01", "rx8_lm_01", "camaro_race_00"]));
  e.push(makeEvent(39, "ext_likewind", "Like the Wind", "GT3-6", "extreme", "int_a",
    { maxPP: 800, maxTire: "R3" }, 35000, 150000, "fixed",
    [r("testcourse_ps2", 5, "sunset"), r("sarthe_old_ps2", 3, "twilight"), r("oval_ps2", 15)],
    "w12_tmv_01"));
  e.push(makeEvent(40, "ext_realcircuit", "Real Circuit Tours", "GT4", "extreme", "int_a",
    { maxPP: 720, maxTire: "R3" }, 30000, 180000, "fixed",
    [r("tsukuba_ps2", 10), r("new_fisco_ps2", 8), r("infineon_ps2", 8), r("laguna_ps2", 8), r("motegi_ps2", 8), r("suzuka_ps2", 8), r("sarthe_ps2", 4), r("nurburgring_ps2", 2)],
    "r34_gtr_v_gtcolor_01"));
  e.push(makeEvent(41, "ext_premium", "Premium Sports Lounge", "GT4", "extreme", "int_a",
    { maxPP: 640, maxTire: "S3", roadOnly: true }, 26000, 120000, "fixed",
    [r("montecarlo_ps2", 7), r("highspeedring_ps2", 8), r("newyork_ps2", 7), r("paris_tarmac_ps2", 7), r("sarthe_ps2", 3)],
    "ford_gt_05"));
  e.push(makeEvent(42, "ext_groupc", "Group C / Le Mans Prototypes", "GT4-6", "extreme", "int_a",
    { maxPP: 780, maxTire: "R3", raceOnly: true }, 40000, 220000, "roulette",
    [r("sarthe_old_ps2", 4, "sunset"), r("sarthe_ps2", 4, "twilight"), r("fisco_ps2", 9), r("suzuka_ps2", 8), r("laguna_ps2", 8)],
    undefined, ["sauber_mercedes_c9_89", "_787b_91", "r92cp_92", "xjr9_race_88"]));
  e.push(makeEvent(43, "ext_hypercar", "Hypercar & Concept Masters", "GT5-6", "extreme", "int_a",
    { maxPP: 700, maxTire: "R3" }, 32000, 160000, "fixed",
    [r("akasaka_ps2", 7), r("sarthe_ps2", 3), r("nurburgring_ps2", 2), r("yosemite_ps2", 7), r("highspeedring_ps2", 9)],
    "gt_by_citroen_08_psp"));
  e.push(makeEvent(44, "ext_rally", "Extreme Rally / Pikes Peak", "GT3-4", "extreme", "int_a",
    { maxPP: 720, maxTire: "R3", rallySurface: "any" }, 30000, 150000, "fixed",
    [r("grandcanyon_ps2", 5), r("tahiti_maze_ps2", 5), r("nursnow_ps2", 5), r("yosemite_dirt_ps2", 5)],
    "escudo_pikespeak_98"));
  e.push(makeEvent(45, "ext_pd_super", "Polyphony Super Cup", "GT6", "extreme", "int_a",
    { maxPP: 680, maxTire: "R3" }, 30000, 160000, "fixed",
    [r("apricot_ps2", 8), r("trialmt_ps2", 8), r("grandvalley_ps2", 8), r("suzuka_ps2", 8), r("nurburgring_ps2", 2)],
    "zonda_race_00"));
  e.push(makeEvent(46, "ext_fgt", "Formula GT World Championship", "GT3-5", "extreme", "int_a",
    { maxPP: 920, maxTire: "R3", nameContains: ["formula", "f2007"] }, 50000, 400000, "fixed",
    [r("akasaka_ps2", 10), r("oval_ps2", 20), r("newyork_ps2", 10), r("highspeedring_ps2", 12), r("grandvalley_ps2", 10), r("sarthe_ps2", 4), r("montecarlo_ps2", 10), r("new_fisco_ps2", 10), r("infineon_ps2", 10), r("laguna_ps2", 10), r("motegi_ps2", 10), r("nurburgring_ps2", 3), r("yosemite_ps2", 10), r("seattle_ps2", 10), r("suzuka_ps2", 10)],
    "sauber_mercedes_c9_89"));
  e.push(makeEvent(47, "ext_wtc", "World Touring Car Finale", "GT3-5", "extreme", "int_a",
    { maxPP: 650, maxTire: "R2", raceOnly: true }, 28000, 140000, "fixed",
    [r("midfield_ps2", 8), r("deepforest_ps2", 8), r("valencia_ps2", 8), r("akasaka_ps2", 8), r("nurburgring_ps2", 2)],
    "m3_gtr_alms_01"));

  // =========================================================================
  // 5. ENDURANCE HALL (12 Events - Scaled v1 + Scene Atmosphere)
  // =========================================================================
  e.push(makeEvent(48, "end_gv300", "Grand Valley 300km", "GT3-5", "endurance", "super",
    { maxPP: 620, maxTire: "R1" }, 150000, 0, "fixed", [r("grandvalley_ps2", 20, "sunset")], "sauber_mercedes_c9_89", undefined, undefined, "endurance"));
  e.push(makeEvent(49, "end_laguna200", "Laguna Seca 200 Miles", "GT3-5", "endurance", "super",
    { maxPP: 600, maxTire: "S3", roadOnly: true }, 160000, 0, "fixed", [r("laguna_ps2", 25, "sunset")], "gt40_race_69", undefined, undefined, "endurance"));
  e.push(makeEvent(50, "end_roadster", "Roadster Endurance (Tsukuba)", "GT3-5", "endurance", "super",
    { maxPP: 430, maxTire: "S1", nameContains: ["mx-5", "roadster", "miata"] }, 120000, 0, "fixed", [r("tsukuba_ps2", 25, "overcast")], "rx7_lm_race_00", undefined, undefined, "endurance"));
  e.push(makeEvent(51, "end_tokyo300", "Tokyo R246 300km", "GT3-4", "endurance", "super",
    { maxPP: 640, maxTire: "R1" }, 175000, 0, "fixed", [r("akasaka_ps2", 20, "twilight")], "fto_lm_race_00", undefined, undefined, "endurance"));
  e.push(makeEvent(52, "end_speedway150", "Super Speedway 150 Miles", "GT3-4", "endurance", "super",
    { maxPP: 720, maxTire: "R2" }, 180000, 0, "fixed", [r("oval_ps2", 35, "sunset")], "nsx_r_02", undefined, undefined, "endurance"));
  e.push(makeEvent(53, "end_elcap200", "El Capitan 200 Miles", "GT4", "endurance", "super",
    { maxPP: 610, maxTire: "S3", roadOnly: true }, 200000, 0, "fixed", [r("yosemite_ps2", 22, "sunset")], "minolta_toyota_88cv_89", undefined, undefined, "endurance"));
  e.push(makeEvent(54, "end_ny200", "New York 200 Miles", "GT4", "endurance", "super",
    { maxPP: 590, maxTire: "S3", roadOnly: true }, 185000, 0, "fixed", [r("newyork_ps2", 22, "twilight")], "charger_superbee_426_hemi_71", undefined, undefined, "endurance"));
  e.push(makeEvent(55, "end_infineon", "Infineon World Sports Car", "GT4", "endurance", "super",
    { maxPP: 750, maxTire: "R3" }, 220000, 0, "fixed", [r("infineon_ps2", 22, "sunset")], "ford_gt_concept_gulf_02", undefined, undefined, "endurance"));
  e.push(makeEvent(56, "end_suzuka1000", "Suzuka 1000km", "GT4-5", "endurance", "super",
    { maxPP: 650, maxTire: "R1" }, 240000, 0, "fixed", [r("suzuka_ps2", 20, "twilight")], "storm_v12_race_99", undefined, undefined, "endurance"));
  e.push(makeEvent(57, "end_motegi8h", "Motegi 8 Hours Endurance", "GT4", "endurance", "super",
    { maxPP: 620, maxTire: "R1" }, 210000, 0, "fixed", [r("motegi_ps2", 22, "sunset")], "nsx_r_01", undefined, undefined, "endurance"));
  e.push(makeEvent(58, "end_nurb24h", "Nurburgring 24 Hours", "GT4-6", "endurance", "super",
    { maxPP: 700, maxTire: "R2" }, 400000, 0, "fixed", [r("nurburgring_ps2", 6, "night")], "formula_gran_turismo_04", undefined, undefined, "endurance"));
  e.push(makeEvent(59, "end_lemans24h", "24 Hours of Le Mans", "GT4-6", "endurance", "super",
    { maxPP: 800, maxTire: "R3" }, 500000, 0, "roulette", [r("sarthe_ps2", 10, "night")], undefined,
    ["r8_race_01", "exp_speed8_03", "pescarolo_c60_05", "gt_one_race_exxon_99"], undefined, "endurance"));

  // =========================================================================
  // 6. REGIONAL HALLS (18 Events: Japan 6, Europe 7, America 5)
  // =========================================================================
  e.push(makeEvent(60, "jp_70s", "Japanese 70's Classics", "GT4-5", "japan", "nat_b",
    { maxPP: 400, maxTire: "N3", countries: ["JP"], yearMax: 1979 }, 3500, 12000, "fixed",
    [r("tsukuba_ps2", 3), r("fisco_ps2", 3), r("suzuka_east_ps2", 4)], "kpgc110_skyline_gtr_73"));
  e.push(makeEvent(61, "jp_80s", "Japanese 80's Festival", "GT4-5", "japan", "nat_b",
    { maxPP: 450, maxTire: "S1", countries: ["JP"], yearMin: 1980, yearMax: 1989 }, 4500, 16000, "fixed",
    [r("fisco_ps2", 4), r("tsukuba_ps2", 4), r("akasaka_ps2", 3), r("suzuka_west_ps2", 4)], "galant_vr4_89"));
  e.push(makeEvent(62, "jp_90s", "Japanese 90's Challenge", "GT4-5", "japan", "nat_a",
    { maxPP: 520, maxTire: "S2", countries: ["JP"], yearMin: 1990, yearMax: 1999 }, 6500, 24000, "fixed",
    [r("akasaka_ps2", 4), r("tsukuba_ps2", 5), r("motegi_ps2", 4), r("suzuka_ps2", 4)], "nismo400r_96"));
  e.push(makeEvent(63, "jp_compact", "Japanese Compact Cup", "GT4", "japan", "none",
    { maxPP: 380, maxTire: "N3", countries: ["JP"], maxLengthMm: 4000 }, 2500, 9000, "fixed",
    [r("tsukuba_ps2", 3), r("suzuka_east_ps2", 3), r("mini_ps2", 4), r("motegi_west_ps2", 4)], "life_step_van_72"));
  e.push(makeEvent(64, "jp_champ", "Japanese Championship", "GT3-5", "japan", "int_b",
    { maxPP: 580, maxTire: "S3", countries: ["JP"] }, 12000, 50000, "fixed",
    [r("new_fisco_ps2", 5), r("akasaka_ps2", 5), r("suzuka_ps2", 5), r("motegi_ps2", 5), r("tsukuba_ps2", 6)], "_350z_lm_us_02"));
  e.push(makeEvent(65, "jp_touge", "All-Japan Kei & Touge Masters", "Beyond", "japan", "nat_a",
    { maxPP: 460, maxTire: "S2", countries: ["JP"], maxMassKg: 1100 }, 5500, 20000, "fixed",
    [r("deepforest_ps2", 4, "sunset"), r("trialmt_ps2", 4), r("autumn_ps2", 4), r("tsukuba_ps2", 5)], "spoon_civic_00"));

  e.push(makeEvent(66, "eu_classic", "European Classic Championship", "GT4-5", "europe", "nat_a",
    { maxPP: 440, maxTire: "N3", countries: ["DE", "FR", "GB", "IT", "SE", "ES", "NL", "BE"], yearMax: 1979 }, 5500, 22000, "fixed",
    [r("montecarlo_ps2", 4), r("paris_tarmac_ps2", 4), r("capri_ps2", 3), r("nurburgring_ps2", 1)], "alpine_a110_16s_73"));
  e.push(makeEvent(67, "eu_hothatch", "European Hot Hatch Champ.", "GT4-5", "europe", "nat_b",
    { maxPP: 460, maxTire: "S1", countries: ["DE", "FR", "GB", "IT", "SE", "ES", "NL", "BE"], maxLengthMm: 4300 }, 4500, 16000, "fixed",
    [r("paris_tarmac_ps2", 4), r("autumn_ps2", 4), r("montecarlo_ps2", 4), r("deepforest_ps2", 4)], "_240_glt_estate_88"));
  e.push(makeEvent(68, "eu_british_lw", "British Lightweights", "GT4-5", "europe", "nat_a",
    { maxPP: 480, maxTire: "S2", countries: ["GB"], maxMassKg: 1100 }, 5500, 20000, "fixed",
    [r("deepforest_ps2", 4), r("autumn_ps2", 4), r("apricot_ps2", 4)], "elan_s1_62"));
  e.push(makeEvent(69, "eu_schwarz_a", "Schwarzwald Liga A", "GT4-5", "europe", "nat_a",
    { maxPP: 520, maxTire: "S2", countries: ["DE"], roadOnly: true }, 7500, 26000, "fixed",
    [r("nurburgring_ps2", 1), r("midfield_ps2", 4), r("highspeedring_ps2", 5)], "m3_gtr_str_03"));
  e.push(makeEvent(70, "eu_france", "Tous France Championnat", "GT4-5", "europe", "nat_b",
    { maxPP: 470, maxTire: "S1", countries: ["FR"] }, 5000, 18000, "fixed",
    [r("paris_tarmac_ps2", 4), r("montecarlo_ps2", 4), r("sarthe_ps2", 2), r("autumn_ps2", 4)], "_2cv_typea_54"));
  e.push(makeEvent(71, "eu_paneuro", "Pan-Euro Championship", "GT4-5", "europe", "int_b",
    { maxPP: 600, maxTire: "S3", countries: ["DE", "FR", "GB", "IT", "SE", "ES", "NL", "BE"] }, 14000, 58000, "fixed",
    [r("montecarlo_ps2", 5), r("sarthe_ps2", 3), r("nurburgring_ps2", 2), r("paris_tarmac_ps2", 5), r("valencia_ps2", 5)], "xj220_gt_race_92"));
  e.push(makeEvent(72, "eu_1000km", "1000km of Europe", "GT6", "europe", "int_b",
    { maxPP: 560, maxTire: "S3", countries: ["DE", "FR", "GB", "IT", "SE", "ES", "NL", "BE"] }, 15000, 60000, "fixed",
    [r("nurburgring_ps2", 2, "overcast"), r("sarthe_ps2", 3, "sunset"), r("capri_ps2", 4), r("valencia_ps2", 5)], "m3_csl_03"));

  e.push(makeEvent(73, "us_stars", "Stars & Stripes", "GT3-5", "america", "nat_a",
    { maxPP: 540, maxTire: "S2", countries: ["US"], roadOnly: true }, 7500, 28000, "fixed",
    [r("laguna_ps2", 4), r("infineon_ps2", 4), r("seattle_ps2", 4), r("newyork_ps2", 4)], "camaro_race_00"));
  e.push(makeEvent(74, "us_old_muscle", "Old Muscle Car Competition", "GT4", "america", "nat_a",
    { maxPP: 480, maxTire: "S1", countries: ["US"], yearMax: 1974 }, 6000, 22000, "fixed",
    [r("seattle_ps2", 4), r("newyork_ps2", 4), r("yosemite_ps2", 4)], "chevelle_ss_454_ls6_70"));
  e.push(makeEvent(75, "us_champ", "American Championship", "GT5-6", "america", "int_b",
    { maxPP: 650, maxTire: "R1", countries: ["US"] }, 18000, 75000, "fixed",
    [r("laguna_ps2", 6), r("infineon_ps2", 6), r("oval_ps2", 12), r("yosemite_ps2", 6)], "corvette_zr1_09"));
  e.push(makeEvent(76, "us_pony", "Trans-Am / Pony Car Wars", "GT4/6", "america", "nat_a",
    { maxPP: 510, maxTire: "S2", countries: ["US"], nameContains: ["camaro", "mustang", "challenger", "cuda", "cougar", "firebird", "charger", "gt350"] },
    7000, 26000, "fixed",
    [r("laguna_ps2", 5), r("infineon_ps2", 5), r("seattle_ps2", 5), r("midfield_ps2", 5)], "gt350_r_65"));
  e.push(makeEvent(77, "us_enduro_sprint", "All-American Endurance Sprint", "GT3/5", "america", "int_a",
    { maxPP: 720, maxTire: "R3", countries: ["US"] }, 28000, 120000, "fixed",
    [r("laguna_ps2", 8, "sunset"), r("infineon_ps2", 8), r("newyork_ps2", 8, "twilight"), r("sarthe_ps2", 3)], "panoz_esperante_race_98"));

  // =========================================================================
  // 7. RALLY & SPECIAL CONDITIONS HALL (10 Events)
  // =========================================================================
  e.push(makeEvent(78, "ral_tarmac", "Tarmac Rally Tour (Umbria/Capri)", "GT4", "rally", "nat_b",
    { maxPP: 470, maxTire: "S2" }, 6000, 22000, "fixed",
    [r("capri_ps2", 3), r("r_capri_ps2", 3), r("assisi_ps2", 3), r("r_assisi_ps2", 3)], "rsc_tmv_lm_01"));
  e.push(makeEvent(79, "ral_gravel", "Gravel Rally Tour", "GT3-4", "rally", "nat_a",
    { maxPP: 530, maxTire: "R3", rallySurface: "dirt" }, 8000, 30000, "fixed",
    [r("smtsouth_ps2", 3), r("tahiti_maze_ps2", 3), r("grandcanyon_ps2", 3), r("yosemite_dirt_ps2", 3)], "impreza_wrc_99"));
  e.push(makeEvent(80, "ral_snow", "Snow & Ice Championship", "GT4-5", "rally", "nat_a",
    { maxPP: 530, maxTire: "R3", rallySurface: "snow" }, 8500, 32000, "fixed",
    [r("icerace_ps2", 4), r("r_icerace_ps2", 4), r("nursnow_ps2", 3, "fog"), r("r_nursnow_ps2", 3, "overcast")], "evo6_wrc_99"));
  e.push(makeEvent(81, "ral_wrc", "WRC Modern Rally Championship", "GT3-5", "rally", "int_b",
    { maxPP: 580, maxTire: "R3", rallySurface: "any", drivetrain: ["4WD"] }, 14000, 60000, "roulette",
    [r("tahiti_maze_ps2", 4), r("smtsouth_ps2", 4), r("grandcanyon_ps2", 4), r("nursnow_ps2", 4), r("yosemite_dirt_short_ps2", 4)],
    undefined, ["focus_wrc_99", "xsara_wrc_99", "_206_wrc_exxon_99", "impreza_wrc_03"]));
  e.push(makeEvent(82, "ral_groupb", "Group B Rally Legends", "GT4-6", "rally", "int_a",
    { maxPP: 630, maxTire: "R3", rallySurface: "any" }, 18000, 80000, "fixed",
    [r("grandcanyon_ps2", 4), r("tahiti_maze_ps2", 4), r("nursnow_ps2", 4, "fog"), r("yosemite_dirt_ps2", 4)], "delta_s4_wrc_85"));
  e.push(makeEvent(83, "ral_70s", "Historic 70's Rally Trophy", "GT4-5", "rally", "nat_a",
    { maxPP: 470, maxTire: "R3", rallySurface: "dirt", yearMax: 1979 }, 7500, 26000, "fixed",
    [r("smtsouth_ps2", 3), r("yosemite_dirt_short_ps2", 3), r("capri_ps2", 3)], "stratos_wrc_77"));
  e.push(makeEvent(84, "ral_cathedral", "Cathedral Rocks Triple Crown", "Beyond", "rally", "int_b",
    { maxPP: 580, maxTire: "R3", rallySurface: "dirt" }, 12000, 45000, "fixed",
    [r("yosemite_dirt_ps2", 4), r("yosemite_dirt_short_ps2", 4), r("yosemite_dirt_mini_ps2", 4)], "pajero_evo_sp_03"));
  e.push(makeEvent(85, "ral_capri_1v1", "Special Condition: Capri 1v1", "GT4", "rally", "nat_a",
    { maxPP: 520, maxTire: "S2", roadOnly: true }, 9000, 25000, "fixed",
    [r("capri_ps2", 2, "sunset"), r("r_capri_ps2", 2, "sunset")], "delta_hf_integrale_evo_91", undefined, undefined, "cup", undefined, ["delta_hf_integrale_evo_91"]));
  e.push(makeEvent(86, "ral_tsukuba_wet", "Tsukuba Wet / Slippery Tribute", "GT4-5", "rally", "nat_a",
    { maxPP: 480, maxTire: "N1" }, 7500, 24000, "fixed",
    [r("tsukuba_ps2", 5, "fog"), r("suzuka_east_ps2", 5, "overcast"), r("kashiwa_ps2", 6, "fog")], "atenza_sd_mps_05"));
  e.push(makeEvent(87, "ral_dakar", "Rally Raid & Dakar Showdown", "GT4", "rally", "int_b",
    { maxPP: 550, maxTire: "R3", rallySurface: "dirt" }, 12000, 42000, "fixed",
    [r("grandcanyon_ps2", 4, "sunset"), r("yosemite_dirt_mini_ps2", 4), r("smtsouth_ps2", 4)], "pajero_parisdakar_rally_85"));

  // =========================================================================
  // 8. GT BEYOND SPOTLIGHT HALL (5 Events)
  // =========================================================================
  e.push(makeEvent(88, "byd_valencia_tour", "Valencia Touring Trophy", "Beyond", "beyond", "nat_a",
    { maxPP: 540, maxTire: "S2" }, 9000, 30000, "fixed",
    [r("valencia_ps2", 5), rId("valencia_sunset", "valencia_ps2", 5, "sunset")], "ibiza_cupra_r_04"));
  e.push(makeEvent(89, "byd_valencia_gp", "Gran Premio de Valencia", "Beyond", "beyond", "int_b",
    { maxPP: 660, maxTire: "R1", raceOnly: true }, 30000, 60000, "fixed",
    [r("valencia_ps2", 10, "sunset")], "pescarolo_c60_03"));
  e.push(makeEvent(90, "byd_lost_cities", "Lost Cities Grand Tour", "Beyond", "beyond", "int_b",
    { maxPP: 560, maxTire: "S3", roadOnly: true }, 14000, 55000, "fixed",
    [r("seattle_ps2", 4), r("newyork_ps2", 4, "twilight"), r("paris_tarmac_ps2", 4, "sunset"), r("seoul_ps2", 4), r("assisi_ps2", 3), r("capri_ps2", 3)], "cien_dmv_02"));
  e.push(makeEvent(91, "byd_originals", "Original Circuits World Cup", "Beyond", "beyond", "int_a",
    { maxPP: 650, maxTire: "R2" }, 20000, 100000, "fixed",
    [r("trialmt_ps2", 5), r("deepforest_ps2", 5), r("grandvalley_ps2", 5), r("apricot_ps2", 5), r("midfield_ps2", 5), r("autumn_ps2", 5), r("highspeedring_ps2", 6), r("yosemite_ps2", 5)], "r34_gtr_v_gtcolor_01"));
  e.push(makeEvent(92, "byd_cover", "GT PSP Cover Car Challenge", "Beyond", "beyond", "int_b",
    { maxPP: 620, maxTire: "S3" }, 20000, 75000, "fixed",
    [r("valencia_ps2", 5), r("yosemite_ps2", 5), r("nurburgring_ps2", 2), r("sarthe_ps2", 2, "sunset")], "corvette_zr1_09_sp_color",
    undefined, undefined, "cup", undefined, ["corvette_zr1_09", "enzo_ferrari_02_psp", "ford_gt_05"]));

  // =========================================================================
  // 9. MANUFACTURER / ONE-MAKE HALL (45 Events: JP 18, EU 20, US 7)
  // =========================================================================
  // Japan (18)
  e.push(makeEvent(93, "om_daihatsu_copen", "Daihatsu Copen Race", "GT4", "onemake", "none",
    { maxPP: 340, maxTire: "N3", makers: ["daihatsu"], nameContains: ["copen"] }, 2000, 7500, "fixed",
    [r("mini_ps2", 3), r("kashiwa_ps2", 4), r("tsukuba_ps2", 3)], "midget2_d_type_98", undefined, "Japan - Daihatsu"));
  e.push(makeEvent(94, "om_daihatsu_midget", "Daihatsu Midget II Race", "GT4", "onemake", "none",
    { maxPP: 300, maxTire: "N3", makers: ["daihatsu"], nameContains: ["midget"] }, 1800, 6500, "fixed",
    [r("kashiwa_ps2", 3), r("20r60r_ps2", 3)], "copen_activetop_02", undefined, "Japan - Daihatsu"));
  e.push(makeEvent(95, "om_honda_typer", "Honda Type R Meeting", "GT3-4", "onemake", "nat_b",
    { maxPP: 470, maxTire: "S1", makers: ["honda", "acura"], nameContains: ["type r", "_r_", "nsx", "integra", "civic"] }, 4500, 18000, "fixed",
    [r("suzuka_ps2", 3), r("motegi_ps2", 3), r("tsukuba_ps2", 4), r("akasaka_ps2", 3)], "acura_hsc_04", undefined, "Japan - Honda"));
  e.push(makeEvent(96, "om_honda_civic", "Honda Civic Race", "GT4", "onemake", "none",
    { maxPP: 420, maxTire: "S1", makers: ["honda"], nameContains: ["civic"] }, 3000, 12000, "fixed",
    [r("tsukuba_ps2", 3), r("suzuka_east_ps2", 3), r("motegi_west_ps2", 4)], "mugen_motul_civic_87", undefined, "Japan - Honda"));
  e.push(makeEvent(97, "om_honda_s2000", "Honda S2000 & Beat Cup", "GT4", "onemake", "nat_b",
    { maxPP: 450, maxTire: "S1", makers: ["honda"], nameContains: ["s2000", "beat"] }, 4000, 15000, "fixed",
    [r("autumn_ps2", 3), r("deepforest_ps2", 3), r("motegi_east_ps2", 3)], "mugen_s2000_00", undefined, "Japan - Honda"));
  e.push(makeEvent(98, "om_mazda_re", "Mazda Club \"RE\" (Rotary)", "GT4", "onemake", "nat_a",
    { maxPP: 520, maxTire: "S2", makers: ["mazda"], nameContains: ["rx-7", "rx7", "rx-8", "rx8", "110s", "cosmo", "787"] }, 6000, 22000, "fixed",
    [r("tsukuba_ps2", 4), r("midfield_ps2", 4), r("trialmt_ps2", 4), r("fisco_ps2", 4)], "rx8_concept_01", undefined, "Japan - Mazda"));
  e.push(makeEvent(99, "om_mazda_roadster", "Mazda NR-A Roadster Cup", "GT4-5", "onemake", "none",
    { maxPP: 400, maxTire: "S1", makers: ["mazda"], nameContains: ["mx-5", "miata", "roadster"] }, 3000, 12000, "fixed",
    [r("tsukuba_ps2", 3), r("autumn_ps2", 3), r("laguna_ps2", 3), r("apricot_ps2", 3)], "mx5_1800_rs_04", undefined, "Japan - Mazda"));
  e.push(makeEvent(100, "om_mitsu_evo", "Mitsubishi Evolution Meeting", "GT3-5", "onemake", "nat_a",
    { maxPP: 510, maxTire: "S2", makers: ["mitsubishi"], nameContains: ["evo", "lancer"] }, 6000, 22000, "fixed",
    [r("tsukuba_ps2", 4), r("deepforest_ps2", 4), r("new_fisco_ps2", 4), r("smtsouth_ps2", 3)], "lancer_evo4_wrc_97", undefined, "Japan - Mitsubishi"));
  e.push(makeEvent(101, "om_mitsu_mirage", "Mitsubishi Mirage Cup", "GT4", "onemake", "none",
    { maxPP: 390, maxTire: "N3", makers: ["mitsubishi"], nameContains: ["mirage", "colt", "fto"] }, 2800, 10000, "fixed",
    [r("mini_ps2", 3), r("tsukuba_ps2", 3), r("suzuka_east_ps2", 3)], "mirage_cyborg_zr_97", undefined, "Japan - Mitsubishi"));
  e.push(makeEvent(102, "om_nissan_gtr", "Race of the Red Emblem (GT-R)", "GT3-5", "onemake", "int_b",
    { maxPP: 580, maxTire: "S3", makers: ["nissan", "nismo"], nameContains: ["gt-r", "gtr", "skyline"] }, 11000, 42000, "fixed",
    [r("new_fisco_ps2", 5), r("suzuka_ps2", 5), r("akasaka_ps2", 5), r("nurburgring_ps2", 1)], "r34_gtr_rtune_99", undefined, "Japan - Nissan"));
  e.push(makeEvent(103, "om_nissan_silvia", "Nissan Silvia Sisters", "GT4", "onemake", "nat_b",
    { maxPP: 460, maxTire: "S1", makers: ["nissan"], nameContains: ["silvia", "180sx", "200sx", "240sx", "sileighty"] }, 4200, 15000, "fixed",
    [r("tsukuba_ps2", 3), r("deepforest_ps2", 3), r("grandvalley_east_ps2", 3)], "sileighty_xx", undefined, "Japan - Nissan"));
  e.push(makeEvent(104, "om_nissan_z", "Nissan Club \"Z\"", "GT4", "onemake", "nat_a",
    { maxPP: 510, maxTire: "S2", makers: ["nissan", "nismo"], nameContains: ["fairlady", "350z", "300zx", "240z", "280z"] }, 6000, 22000, "fixed",
    [r("midfield_ps2", 4), r("akasaka_ps2", 4), r("laguna_ps2", 4), r("apricot_ps2", 4)], "_240zg_71", undefined, "Japan - Nissan"));
  e.push(makeEvent(105, "om_nissan_march", "Nissan Micra / March Brothers", "GT4", "onemake", "none",
    { maxPP: 360, maxTire: "N3", makers: ["nissan"], nameContains: ["march", "micra", "mm-r"] }, 2200, 8500, "fixed",
    [r("20r60r_ps2", 3), r("mini_ps2", 3), r("kashiwa_ps2", 4)], "mm_r_tmv_01", undefined, "Japan - Nissan"));
  e.push(makeEvent(106, "om_subaru", "Subaru Impreza & Legacy Cup", "GT4", "onemake", "nat_a",
    { maxPP: 500, maxTire: "S2", makers: ["subaru"] }, 5800, 22000, "fixed",
    [r("fisco_ps2", 4), r("trialmt_ps2", 4), r("grandcanyon_ps2", 3)], "impreza_lm_race_00", undefined, "Japan - Subaru"));
  e.push(makeEvent(107, "om_suzuki", "Suzuki K-Car & Swift Cup", "GT4-5", "onemake", "none",
    { maxPP: 370, maxTire: "N3", makers: ["suzuki"] }, 2400, 9000, "fixed",
    [r("kashiwa_ps2", 4), r("tsukuba_ps2", 3), r("suzuka_east_ps2", 3)], "gsx_r_4_tmv_01", undefined, "Japan - Suzuki"));
  e.push(makeEvent(108, "om_toyota_altezza", "Toyota Altezza Race", "GT3-4", "onemake", "nat_b",
    { maxPP: 450, maxTire: "S1", makers: ["toyota", "lexus"], nameContains: ["altezza", "is200", "is300"] }, 4200, 16000, "fixed",
    [r("midfield_ps2", 3), r("tsukuba_ps2", 4), r("akasaka_ps2", 3), r("deepforest_ps2", 3)], "altezza_lm_race_00", undefined, "Japan - Toyota"));
  e.push(makeEvent(109, "om_toyota_86", "AE86 & Celica Heritage", "GT4/6", "onemake", "nat_b",
    { maxPP: 440, maxTire: "S1", makers: ["toyota"], nameContains: ["trueno", "levin", "celica", "sprinter"] }, 4000, 15000, "fixed",
    [r("autumn_ps2", 3), r("trialmt_ps2", 3), r("tsukuba_ps2", 4)], "trueno_gt_apex_shigeno_00", undefined, "Japan - Toyota"));
  e.push(makeEvent(110, "om_jp_boutique", "Japanese Boutique Makers Cup", "GT4", "onemake", "nat_a",
    { maxPP: 520, maxTire: "S2", makers: ["isuzu", "tommykaira", "dome", "asl", "amuse", "spoon", "opera"] }, 6500, 24000, "fixed",
    [r("deepforest_ps2", 4), r("apricot_ps2", 4), r("tsukuba_ps2", 4)], "zz2_00", undefined, "Japan - Boutique"));

  // Europe (20: splitting Opel, VW, TVR, RUF into individual brand cups!)
  e.push(makeEvent(111, "om_alfa_gta", "Alfa Romeo GTA Cup", "GT4", "onemake", "nat_b",
    { maxPP: 450, maxTire: "S1", makers: ["alfa"] }, 4500, 16000, "fixed",
    [r("capri_ps2", 3), r("assisi_ps2", 3), r("montecarlo_ps2", 3)], "_155_v6ti_dtm_93", undefined, "Europe - Alfa Romeo"));
  e.push(makeEvent(112, "om_alpine", "Alpine Cup", "GT4", "onemake", "nat_b",
    { maxPP: 430, maxTire: "S1", makers: ["alpine"] }, 4200, 15000, "fixed",
    [r("paris_tarmac_ps2", 3), r("montecarlo_ps2", 3), r("capri_ps2", 3)], "a310_1600ve_73", undefined, "Europe - Alpine"));
  e.push(makeEvent(113, "om_aston", "British Marques Cup", "GT4", "onemake", "int_b",
    { maxPP: 560, maxTire: "S3", makers: ["jaguar", "lotus", "tvr"] }, 10000, 36000, "fixed",
    [r("sarthe_ps2", 2), r("montecarlo_ps2", 4), r("grandvalley_ps2", 4)], "xj220_gt_road_92", undefined, "Europe - British Marques"));
  e.push(makeEvent(114, "om_audi_tt", "Audi Tourist Trophy (TT Cup)", "GT3-4", "onemake", "nat_a",
    { maxPP: 480, maxTire: "S2", makers: ["audi"], nameContains: ["tt"] }, 5500, 20000, "fixed",
    [r("deepforest_ps2", 4), r("infineon_ps2", 4), r("valencia_ps2", 4)], "r8_lms_09", undefined, "Europe - Audi"));
  e.push(makeEvent(115, "om_audi_quattro", "Audi Quattro Challenge", "GT4", "onemake", "nat_a",
    { maxPP: 500, maxTire: "S2", makers: ["audi"], drivetrain: ["4WD"] }, 6000, 22000, "fixed",
    [r("nurburgring_ps2", 1), r("nursnow_ps2", 3), r("paris_tarmac_ps2", 4)], "a4_dtm_04", undefined, "Europe - Audi"));
  e.push(makeEvent(116, "om_bmw_m", "BMW Club \"M\"", "GT4-5", "onemake", "int_b",
    { maxPP: 550, maxTire: "S2", makers: ["bmw"] }, 9500, 35000, "fixed",
    [r("nurburgring_ps2", 2), r("suzuka_ps2", 4), r("midfield_ps2", 4), r("laguna_ps2", 4)], "m3_gtr_str_03", undefined, "Europe - BMW"));
  e.push(makeEvent(117, "om_bmw_1", "BMW 1 Series Trophy", "GT4", "onemake", "nat_b",
    { maxPP: 440, maxTire: "S1", makers: ["bmw"], nameContains: ["120", "2002"] }, 4200, 15000, "fixed",
    [r("autumn_ps2", 3), r("tsukuba_ps2", 4), r("paris_tarmac_ps2", 3)], "_2002_turbo_73", undefined, "Europe - BMW"));
  e.push(makeEvent(118, "om_citroen", "Citroen 2CV & Classics Cup", "GT4", "onemake", "none",
    { maxPP: 380, maxTire: "N3", makers: ["citroen"] }, 2600, 9500, "fixed",
    [r("paris_tarmac_ps2", 3), r("mini_ps2", 3), r("assisi_ps2", 2)], "xsara_wrc_99", undefined, "Europe - Citroen"));
  e.push(makeEvent(119, "om_ferrari", "Prancing Horse Trophy", "GT5-6", "onemake", "int_b",
    { maxPP: 650, maxTire: "S3", makers: ["ferrari"] }, 18000, 70000, "fixed",
    [r("montecarlo_ps2", 5), r("valencia_ps2", 5), r("sarthe_ps2", 2), r("nurburgring_ps2", 1)], "enzo_ferrari_02_sp_color", undefined, "Europe - Ferrari"));
  e.push(makeEvent(120, "om_lotus_elise", "Lotus Elise Trophy", "GT3-5", "onemake", "nat_a",
    { maxPP: 490, maxTire: "S2", makers: ["lotus"], nameContains: ["elise"] }, 5800, 22000, "fixed",
    [r("deepforest_ps2", 4), r("autumn_ps2", 4), r("laguna_ps2", 4), r("valencia_ps2", 4)], "motersport_elise_99", undefined, "Europe - Lotus"));
  e.push(makeEvent(121, "om_lotus_classic", "Lotus Classics (Esprit & Elan)", "GT4", "onemake", "nat_a",
    { maxPP: 520, maxTire: "S2", makers: ["lotus"] }, 6200, 24000, "fixed",
    [r("trialmt_ps2", 4), r("apricot_ps2", 4), r("grandvalley_ps2", 4)], "carlton_90", undefined, "Europe - Lotus"));
  e.push(makeEvent(122, "om_merc_silver", "Legends of the Silver Arrow", "GT3-4", "onemake", "int_b",
    { maxPP: 570, maxTire: "S3", makers: ["mercedes"] }, 12000, 48000, "fixed",
    [r("nurburgring_ps2", 2), r("new_fisco_ps2", 4), r("montecarlo_ps2", 4)], "clk_gtr_race_98", undefined, "Europe - Mercedes"));
  e.push(makeEvent(123, "om_merc_sl", "Mercedes SL Challenge", "GT4", "onemake", "nat_a",
    { maxPP: 520, maxTire: "S2", makers: ["mercedes"], nameContains: ["sl", "slk", "slr"] }, 6800, 26000, "fixed",
    [r("paris_tarmac_ps2", 4), r("highspeedring_ps2", 5), r("newyork_ps2", 4)], "slr_mclaren_03", undefined, "Europe - Mercedes"));
  e.push(makeEvent(124, "om_mini", "MINI MINI Sports Meeting", "GT4-5", "onemake", "none",
    { maxPP: 410, maxTire: "S1", makers: ["mini"] }, 3200, 12000, "fixed",
    [r("mini_ps2", 4), r("paris_tarmac_ps2", 4), r("suzuka_east_ps2", 4)], "mini_marcos_gt_70", undefined, "Europe - MINI"));
  e.push(makeEvent(125, "om_peugeot", "Peugeot 206 Cup", "GT4", "onemake", "none",
    { maxPP: 420, maxTire: "S1", makers: ["peugeot"] }, 3400, 12500, "fixed",
    [r("paris_tarmac_ps2", 3), r("capri_ps2", 3), r("autumn_ps2", 3)], "_205_t16_85", undefined, "Europe - Peugeot"));
  e.push(makeEvent(126, "om_renault_clio", "Renault Clio Trophy", "GT3-5", "onemake", "nat_a",
    { maxPP: 480, maxTire: "S2", makers: ["renault"] }, 5600, 21000, "fixed",
    [r("montecarlo_ps2", 4), r("paris_tarmac_ps2", 4), r("valencia_ps2", 4), r("deepforest_ps2", 4)], "clio_sport_race_00", undefined, "Europe - Renault"));
  e.push(makeEvent(127, "om_opel", "Opel Speedster Trophy", "GT4", "onemake", "nat_a",
    { maxPP: 470, maxTire: "S2", makers: ["opel", "vauxhall"] }, 5400, 20000, "fixed",
    [r("nurburgring_ps2", 1), r("infineon_ps2", 4), r("valencia_ps2", 4)], "opel_calibra_race_94", undefined, "Europe - Opel"));
  e.push(makeEvent(128, "om_vw", "VW Lupo, Beetle & GTI Cup", "GT3-4", "onemake", "nat_b",
    { maxPP: 440, maxTire: "S1", makers: ["volkswagen"] }, 4200, 16000, "fixed",
    [r("autumn_ps2", 4), r("paris_tarmac_ps2", 4), r("tsukuba_ps2", 4)], "lupo_gti_cup_03", undefined, "Europe - VW"));
  e.push(makeEvent(129, "om_tvr", "TVR Black Pool Racers", "GT3-4", "onemake", "int_b",
    { maxPP: 570, maxTire: "S3", makers: ["tvr"] }, 11000, 42000, "fixed",
    [r("grandvalley_ps2", 4), r("apricot_ps2", 4), r("laguna_ps2", 4)], "cerbera_speed12_00", undefined, "Europe - TVR"));
  e.push(makeEvent(130, "om_ruf", "RUF Boxer Supercup", "GT4", "onemake", "int_b",
    { maxPP: 580, maxTire: "S3", makers: ["ruf"] }, 12000, 45000, "fixed",
    [r("nurburgring_ps2", 2), r("deepforest_ps2", 5), r("montecarlo_ps2", 5)], "ctr_87", undefined, "Europe - RUF"));

  // USA (7)
  e.push(makeEvent(131, "om_corvette", "Chevrolet Corvette Festival", "GT4-5", "onemake", "int_b",
    { maxPP: 570, maxTire: "S3", makers: ["chevrolet"], nameContains: ["corvette"] }, 11000, 42000, "fixed",
    [r("laguna_ps2", 4), r("infineon_ps2", 4), r("newyork_ps2", 4), r("sarthe_ps2", 2)], "corvette_cr5_00", undefined, "USA - Chevrolet"));
  e.push(makeEvent(132, "om_camaro", "Chevrolet Camaro Meeting", "GT4", "onemake", "nat_a",
    { maxPP: 500, maxTire: "S2", makers: ["chevrolet"], nameContains: ["camaro"] }, 5800, 21000, "fixed",
    [r("seattle_ps2", 4), r("newyork_ps2", 4), r("yosemite_ps2", 4)], "camaro_irocz_88", undefined, "USA - Chevrolet"));
  e.push(makeEvent(133, "om_viper", "Dodge Viper & Chrysler Trophy", "GT4", "onemake", "int_b",
    { maxPP: 580, maxTire: "S3", makers: ["dodge", "chrysler"] }, 11500, 45000, "fixed",
    [r("laguna_ps2", 5), r("infineon_ps2", 5), r("yosemite_ps2", 5)], "dodge_viper_gtsr_oreca_00", undefined, "USA - Dodge"));
  e.push(makeEvent(134, "om_ford", "Ford Mustang & GT40 Heritage", "GT4-6", "onemake", "int_b",
    { maxPP: 580, maxTire: "S3", makers: ["ford"] }, 11000, 42000, "fixed",
    [r("laguna_ps2", 4), r("seattle_ps2", 4), r("sarthe_old_ps2", 2)], "ford_gt_concept_dmv_02", undefined, "USA - Ford"));
  e.push(makeEvent(135, "om_shelby", "Shelby Cobra Cup", "GT4", "onemake", "nat_a",
    { maxPP: 540, maxTire: "S2", makers: ["shelby", "ac"] }, 8000, 30000, "fixed",
    [r("laguna_ps2", 4), r("infineon_ps2", 4), r("yosemite_ps2", 4)], "cobra_67", undefined, "USA - Shelby"));
  e.push(makeEvent(136, "om_saleen", "Saleen & American Exotics", "GT4", "onemake", "int_b",
    { maxPP: 600, maxTire: "S3", makers: ["saleen", "callaway", "cadillac", "panoz"] }, 13000, 50000, "fixed",
    [r("newyork_ps2", 4), r("highspeedring_ps2", 5), r("sarthe_ps2", 2)], "saleen_s7_02", undefined, "USA - Exotics"));
  e.push(makeEvent(137, "om_us_underground", "American Underground Classics", "GT4", "onemake", "nat_a",
    { maxPP: 500, maxTire: "S2", makers: ["buick", "pontiac", "plymouth", "mercury", "ac"] }, 6500, 24000, "fixed",
    [r("seattle_ps2", 4), r("newyork_ps2", 4), r("trialmt_ps2", 4)], "buick_special_62", undefined, "USA - Classics"));

  // =========================================================================
  // 10. SPECIAL EVENTS & DRIVING MISSIONS (10 Events)
  // =========================================================================
  e.push(makeEvent(138, "sp_pass_tsukuba", "Mission: The Pass (Tsukuba)", "GT4", "special", "none",
    { maxPP: 950, maxTire: "R3" }, 25000, 0, "fixed",
    [{ id: "m1_tsukuba", course: "tsukuba_ps2", laps: 3, startType: "delayed", playerDelaySec: 8, opponentDelays: [0, 2, 4], aiSkill: 65 }],
    undefined, undefined, "Driving Missions", "mission", "rx8_types_03", ["civic_r_97", "s2000_99", "integra_r_98"],
    "Loaner RX-8 Type S: overcome an 8-second staggered deficit in 3 laps of Tsukuba!"));
  e.push(makeEvent(139, "sp_slipstream", "Mission: Slipstream Battle", "GT4", "special", "nat_a",
    { maxPP: 950, maxTire: "R3" }, 50000, 0, "fixed",
    [{ id: "m2_testcourse", course: "testcourse_ps2", laps: 3, startType: "rolling", mood: "sunset", aiSkill: 82 }],
    "r89c_89", undefined, "Driving Missions", "mission", "r34_gtr_v2_nur_02", ["r34_gtr_v_99", "r34_gtr_v2_00", "r34_gtr_m_01"],
    "Loaner R34 GT-R V-Spec II Nur: draft the 3-car pack on Test Course to steal 1st at the line!"));
  e.push(makeEvent(140, "sp_mission34", "Mission 34: One-Lap Magic (Nurb)", "GT4", "special", "int_b",
    { maxPP: 950, maxTire: "R3" }, 100000, 0, "fixed",
    [{ id: "m34_nurb", course: "nurburgring_ps2", laps: 1, startType: "delayed", playerDelaySec: 65, opponentDelays: [0, 14, 28], mood: "overcast", aiSkill: 72 }],
    "_190e_evo2_91", undefined, "Driving Missions", "mission", "slr_mclaren_03", ["_300sl_coupe_54", "_190e_evo2_91", "clk55_00"],
    "Legendary GT4 Mission 34 tribute! Wait 65s in the SLR McLaren, then hunt down the 300 SL on Nordschleife."));
  e.push(makeEvent(141, "sp_lemans_magic", "Mission: One-Lap Magic (Sarthe)", "GT4", "special", "int_a",
    { maxPP: 950, maxTire: "R3" }, 100000, 0, "fixed",
    [{ id: "m_sarthe", course: "sarthe_old_ps2", laps: 1, startType: "delayed", playerDelaySec: 25, opponentDelays: [0, 6, 12], mood: "twilight", aiSkill: 80 }],
    "exp_speed8_03", undefined, "Driving Missions", "mission", "sauber_mercedes_c9_89", ["xjr9_race_88", "r92cp_92", "_787b_91"],
    "Group C twilight showdown: catch the Le Mans legends down the Mulsanne Straight in 1 lap!"));
  e.push(makeEvent(142, "sp_amg_academy", "AMG Driving Academy (Nordschleife)", "GT5", "special", "nat_a",
    { maxPP: 950, maxTire: "R3" }, 60000, 0, "fixed",
    [{ id: "amg_nurb", course: "nurburgring_ps2", laps: 1, goalKind: "time", goalValue: 465.0, mood: "overcast" }],
    "clk_gtr_race_98", undefined, "Special Showdowns", "time_attack", "slr_mclaren_03", undefined,
    "Beat 7:45.000 in a full Nordschleife hotlap in the Mercedes-Benz SLR McLaren!"));
  e.push(makeEvent(143, "sp_grand_tour", "Grand Tour: Italian Riviera", "GT5", "special", "nat_a",
    { maxPP: 950, maxTire: "R3" }, 75000, 0, "fixed",
    [{ id: "gt_capri", course: "capri_ps2", laps: 2, mood: "sunset", aiSkill: 78 }, { id: "gt_monaco", course: "montecarlo_ps2", laps: 4, mood: "sunset", aiSkill: 82 }],
    "enzo_ferrari_02_psp", undefined, "Special Showdowns", "mission", "countach_25th_88", ["alfa_gt_32_v6_24v_04", "countach_lp400_74", "cizeta_v16t_94"],
    "Scenic Italian-Riviera sunset tour from Costa di Amalfi to Cote d'Azur!"));
  e.push(makeEvent(144, "sp_veyron_400", "Bugatti Veyron 400 km/h Trial", "GT5-6", "special", "int_b",
    { maxPP: 950, maxTire: "R3" }, 150000, 0, "fixed",
    [{ id: "veyron_speed", course: "testcourse_ps2", laps: 1, goalKind: "speed", goalValue: 400.0, mood: "sunset" }],
    undefined, undefined, "Special Showdowns", "speed_trial", "veyron_16_4_09_psp", undefined,
    "Break the 400 km/h barrier in the Bugatti Veyron 16.4 at Test Course!"));
  e.push(makeEvent(145, "sp_riviera_duel", "Ferrari vs Lamborghini Duel", "GT5-6", "special", "int_b",
    { maxPP: 950, maxTire: "R3" }, 100000, 0, "fixed",
    [{ id: "duel_monaco", course: "montecarlo_ps2", laps: 3, mood: "sunset", aiSkill: 86 }, { id: "duel_capri", course: "capri_ps2", laps: 2, mood: "sunset", aiSkill: 86 }],
    "countach_lp400_74_sp_color", undefined, "Special Showdowns", "mission", "enzo_ferrari_02_psp", ["countach_25th_88"],
    "Poster-car 1v1 showdown along the Mediterranean coast!"));
  e.push(makeEvent(146, "sp_loeb_rally", "Classic Rally Time Trials (Loeb)", "GT5", "special", "int_b",
    { maxPP: 950, maxTire: "R3", rallySurface: "any" }, 80000, 0, "fixed",
    [{ id: "loeb_chamonix", course: "nursnow_ps2", laps: 1, goalKind: "time", goalValue: 132.0, mood: "fog" }],
    "gt_by_citroen_08_sp_color", undefined, "Special Showdowns", "time_attack", "xsara_wrc_99", undefined,
    "Beat 2:12.000 through snowy Chamonix in the Citroen Xsara Rally Car!"));
  e.push(makeEvent(147, "sp_senna_monaco", "Senna Monaco Formula Tribute", "GT6", "special", "super",
    { maxPP: 950, maxTire: "R3" }, 200000, 0, "fixed",
    [{ id: "senna_monaco", course: "montecarlo_ps2", laps: 1, goalKind: "time", goalValue: 82.0, mood: "overcast" }],
    "f2007_07", undefined, "Special Showdowns", "time_attack", "formula_gran_turismo_04", undefined,
    "Set a blistering 1:22.000 pole lap around Cote d'Azur to win the Ferrari F2007!"));

  cachedEvents = e;
  return cachedEvents;
}

// =========================================================================
// 11. DYNAMIC WEEKLY CALENDAR BOUNTIES (#148 & #149)
// =========================================================================
const BOUNTY_TRACKS: string[] = [
  "tsukuba_ps2", "autumn_ps2", "deepforest_ps2", "trialmt_ps2", "apricot_ps2",
  "midfield_ps2", "laguna_ps2", "suzuka_ps2", "akasaka_ps2", "grandvalley_ps2",
  "valencia_ps2", "yosemite_ps2", "infineon_ps2", "highspeedring_ps2",
];

const BOUNTY_TIMES_SEC: double[] = [
  66.0, 86.0, 84.0, 95.0, 92.0,
  78.0, 94.0, 134.0, 114.0, 122.0,
  104.0, 112.0, 102.0, 74.0,
];

export function currentBountyWeek(): int {
  const d = day();
  const today: int = d.ok ? d.value : 1;
  return Math.floor((today - 1).toFloat() / 7.0) + 1;
}

export function getWeeklyBounties(): EventDef[] {
  const week: int = currentBountyWeek();
  const idxA: int = (week * 5) % BOUNTY_TRACKS.length;
  const idxB: int = (week * 7 + 3) % BOUNTY_TRACKS.length;
  const trackA = BOUNTY_TRACKS[idxA];
  const targetA = BOUNTY_TIMES_SEC[idxA];
  const trackB = BOUNTY_TRACKS[idxB];
  const ppTier: int = 440 + ((week % 4) * 50); // 440, 490, 540, 590 PP

  return [
    makeEvent(148, `bounty_ta_w${week}`, `Week ${week} Time Attack Bounty`, "Beyond", "bounty", "none",
      { maxPP: ppTier, maxTire: "S2" }, 35000, 0, "fixed",
      [{ id: `w${week}_ta`, course: trackA, laps: 1, goalKind: "time", goalValue: targetA }],
      undefined, undefined, "Weekly Bounties", "bounty", undefined, undefined,
      `Beat ${Math.round(targetA)}s at <= ${ppTier} PP to win 35,000 Cr + 1 Free Wanted Car Voucher!`),
    makeEvent(149, `bounty_ud_w${week}`, `Week ${week} Underdog (-50 PP) Bounty`, "Beyond", "bounty", "none",
      { maxPP: ppTier - 50, maxTire: "S2" }, 45000, 0, "fixed",
      [rId(`w${week}_ud`, trackB, 4, "sunset", 84)],
      undefined, undefined, "Weekly Bounties", "bounty", undefined, undefined,
      `Win with a car <= ${ppTier - 50} PP against ${ppTier} PP rivals for 45,000 Cr + 1 Free Tuning Part Voucher!`),
  ];
}

export function getEventsForHall(hall: HallId): EventDef[] {
  if (hall == "bounty") {
    return getWeeklyBounties();
  }
  const all = getAllStaticEvents();
  const out: EventDef[] = [];
  for (const ev of all) {
    if (ev.hall == hall) {
      out.push(ev);
    }
  }
  return out;
}

export function findEventById(eventId: string): EventDef | nil {
  for (const ev of getAllStaticEvents()) {
    if (ev.id == eventId) {
      return ev;
    }
  }
  for (const ev of getWeeklyBounties()) {
    if (ev.id == eventId) {
      return ev;
    }
  }
  return null;
}
