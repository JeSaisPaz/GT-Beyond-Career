// Pro Setup sub-page using GT Beyond 0.7.0 (GTTS 1.8.0) real suspension, differential, and tyre sliders.
import { carSpec } from "gtts:cars";
import { playSound } from "gtts:sound";
import { closePage, openPage, text } from "gtts:ui";
import type { PageItem, SliderEvent } from "gtts:ui";
import { drivenColour, getCarTune } from "./garage";
import { careerState, defaultProSetup, ensureProSetup, saveTunes } from "./state";
import type { TyreModelMode } from "./types";

const TYRE_MODES: TyreModelMode[] = ["game", "smooth", "magic"];

let proPageId: string = "";

function clampSlider(v: float, lo: float, hi: float): float {
  if (v != v) {
    return lo;
  }
  if (v < lo) {
    return lo;
  }
  if (v > hi) {
    return hi;
  }
  return v;
}

function proSlider(
  id: string,
  label: string,
  help: string,
  min: float,
  max: float,
  step: float,
  value: float,
  unit: string,
  disabled: boolean,
  apply: (v: float) => void
): PageItem {
  return {
    kind: "slider",
    id,
    text: label,
    help,
    min,
    max,
    step,
    value: clampSlider(value, min, max),
    unit,
    disabled,
    onChange: (ev: SliderEvent): void => {
      apply(ev.value);
      saveTunes();
    },
  };
}

function trimUtf8Bytes(s: string, maxBytes: int): string {
  let bytes: int = 0;
  let i: int = 0;
  while (i < s.length) {
    const code: int = s.charCodeAt(i);
    let stepBytes: int = 1;
    let stepChars: int = 1;
    if (code >= 55296 && code <= 56319 && i + 1 < s.length) {
      stepBytes = 4;
      stepChars = 2;
    } else if (code >= 2048) {
      stepBytes = 3;
    } else if (code >= 128) {
      stepBytes = 2;
    }
    if (bytes + stepBytes > maxBytes) {
      return s.slice(0, i);
    }
    bytes = bytes + stepBytes;
    i = i + stepChars;
  }
  return s;
}

export function openProSetupPage(carId: string, onDone?: () => void): void {
  const tune = getCarTune(carId);
  const pro = ensureProSetup(tune);
  const spec = carSpec(carId);
  const hasSportsSusp: boolean = tune.suspension >= 1;
  const hasCustomSusp: boolean = tune.suspension >= 2;
  const isAwd: boolean = spec.ok && spec.value.drivetrain == "4WD";
  const modelIdx: int = pro.tyreModel == "magic" ? 2 : pro.tyreModel == "smooth" ? 1 : 0;
  let reopening: boolean = false;

  const items: PageItem[] = [
    { kind: "heading", text: text("proHeadTyres") },
    {
      kind: "choice",
      id: "pro_tyre_model",
      text: text("proTyreModel"),
      help: careerState.settings.replaySafeMode ? text("proReplaySafeWarn") : text("proTyreModelHelp"),
      options: [text("tyreModelGame"), text("tyreModelSmooth"), text("tyreModelMagic")],
      index: modelIdx,
      onChange: (ev): void => {
        pro.tyreModel = ev.index >= 0 && ev.index < TYRE_MODES.length ? TYRE_MODES[ev.index] : "game";
        saveTunes();
      },
    },
    { kind: "heading", text: text("proHeadSusp") },
    proSlider("pro_spring_f", text("proSpringF"), text(hasSportsSusp ? "proSpringHelp" : "proNeedSports"), 0.6, 2.0, 0.05, pro.frontSpringMult, " x", !hasSportsSusp, (v: float): void => {
      pro.frontSpringMult = v;
    }),
    proSlider("pro_spring_r", text("proSpringR"), text(hasSportsSusp ? "proSpringHelp" : "proNeedSports"), 0.6, 2.0, 0.05, pro.rearSpringMult, " x", !hasSportsSusp, (v: float): void => {
      pro.rearSpringMult = v;
    }),
    proSlider("pro_height_f", text("proHeightF"), text(hasSportsSusp ? "proHeightHelp" : "proNeedSports"), -40.0, 40.0, 5.0, pro.frontRideHeightMm, " mm", !hasSportsSusp, (v: float): void => {
      pro.frontRideHeightMm = v;
    }),
    proSlider("pro_height_r", text("proHeightR"), text(hasSportsSusp ? "proHeightHelp" : "proNeedSports"), -40.0, 40.0, 5.0, pro.rearRideHeightMm, " mm", !hasSportsSusp, (v: float): void => {
      pro.rearRideHeightMm = v;
    }),
    proSlider("pro_camber_f", text("proCamberF"), text(hasSportsSusp ? "proCamberHelp" : "proNeedSports"), -6.0, 0.0, 0.5, pro.frontCamber, " deg", !hasSportsSusp, (v: float): void => {
      pro.frontCamber = v;
    }),
    proSlider("pro_camber_r", text("proCamberR"), text(hasSportsSusp ? "proCamberHelp" : "proNeedSports"), -6.0, 0.0, 0.5, pro.rearCamber, " deg", !hasSportsSusp, (v: float): void => {
      pro.rearCamber = v;
    }),
    proSlider("pro_damp_f", text("proDampF"), text(hasCustomSusp ? "proDampHelp" : "proNeedCustom"), 0.0, 1.8, 0.1, pro.frontDampingRatio, "", !hasCustomSusp, (v: float): void => {
      pro.frontDampingRatio = v;
    }),
    proSlider("pro_damp_r", text("proDampR"), text(hasCustomSusp ? "proDampHelp" : "proNeedCustom"), 0.0, 1.8, 0.1, pro.rearDampingRatio, "", !hasCustomSusp, (v: float): void => {
      pro.rearDampingRatio = v;
    }),
    proSlider("pro_toe_f", text("proToeF"), text(hasCustomSusp ? "proToeHelp" : "proNeedCustom"), -1.0, 1.0, 0.1, pro.frontToe, " deg", !hasCustomSusp, (v: float): void => {
      pro.frontToe = v;
    }),
    proSlider("pro_toe_r", text("proToeR"), text(hasCustomSusp ? "proToeHelp" : "proNeedCustom"), -1.0, 1.0, 0.1, pro.rearToe, " deg", !hasCustomSusp, (v: float): void => {
      pro.rearToe = v;
    }),
    { kind: "heading", text: text("proHeadDiff") },
    proSlider("pro_lsd_preload", text("proLsdPreload"), text(hasCustomSusp ? "proLsdHelp" : "proNeedCustom"), 0.0, 200.0, 10.0, pro.lsdPreload, " Nm", !hasCustomSusp, (v: float): void => {
      pro.lsdPreload = v;
    }),
    proSlider("pro_lsd_accel", text("proLsdAccel"), text(hasCustomSusp ? "proLsdHelp" : "proNeedCustom"), 0.0, 100.0, 5.0, pro.lsdAccel, " %", !hasCustomSusp, (v: float): void => {
      pro.lsdAccel = v;
    }),
    proSlider("pro_lsd_decel", text("proLsdDecel"), text(hasCustomSusp ? "proLsdHelp" : "proNeedCustom"), 0.0, 100.0, 5.0, pro.lsdDecel, " %", !hasCustomSusp, (v: float): void => {
      pro.lsdDecel = v;
    }),
  ];

  if (isAwd) {
    items.push(
      proSlider("pro_centre_split", text("proCentreSplit"), text(hasCustomSusp ? "proCentreHelp" : "proNeedCustom"), 0.0, 80.0, 5.0, pro.centreTorqueSplit, " %", !hasCustomSusp, (v: float): void => {
        pro.centreTorqueSplit = v;
      })
    );
  }

  items.push({
    kind: "button",
    id: "pro_reset",
    text: text("proReset"),
    help: text("proResetHelp"),
    onPress: (): void => {
      tune.proSetup = defaultProSetup();
      saveTunes();
      playSound("ok", 0.7);
      reopening = true;
      if (proPageId != "") {
        closePage(proPageId);
        proPageId = "";
      }
      openProSetupPage(carId, onDone);
    },
  });

  const sub: string = spec.ok ? `${spec.value.name} (${tune.tire})` : carId;
  const opened = openPage({
    title: text("proTitle"),
    subtitle: trimUtf8Bytes(sub, 64),
    background: "menu",
    help: careerState.settings.replaySafeMode ? text("proReplaySafeWarn") : text("proHelp"),
    car: { carId, colour: drivenColour(carId) },
    items,
    onClose: (): void => {
      if (!reopening && onDone != null) {
        onDone();
      }
    },
  });
  if (opened.ok) {
    proPageId = opened.value;
  }
}
