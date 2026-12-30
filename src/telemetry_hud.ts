// Toggleable read-only race telemetry HUD powered by GT Beyond 0.7.0 telemetry(0).
// Works in races, Replay-Safe Mode, and replays (9 shapes max).
import { hide, show } from "gtts:hud";
import type { RectShape, TextShape } from "gtts:hud";
import type { CarTelemetry } from "gtts:physics";
import { text } from "gtts:ui";
import { careerState } from "./state";

const TELEM_HUD_ID: string = "gtbc_telemetry";

let telemElapsedMs: float = 0.0;
let telemLastDrawMs: float = -1000.0;
let telemLastSig: string = "";

const telemBg: RectShape = { shape: "rect", x: 10.0, y: 136.0, width: 112.0, height: 50.0, colour: "#00000088" };
const telemBars: RectShape[] = [
  { shape: "rect", x: 14.0, y: 140.0, width: 4.0, height: 22.0, colour: "#40c040" },
  { shape: "rect", x: 20.0, y: 140.0, width: 4.0, height: 22.0, colour: "#40c040" },
  { shape: "rect", x: 26.0, y: 140.0, width: 4.0, height: 22.0, colour: "#40c040" },
  { shape: "rect", x: 32.0, y: 140.0, width: 4.0, height: 22.0, colour: "#40c040" },
];
const telemPowerText: TextShape = { shape: "text", x: 42.0, y: 139.0, text: "", size: 8, colour: "#ffffff", align: "left" };
const telemGText: TextShape = { shape: "text", x: 42.0, y: 150.0, text: "", size: 8, colour: "#c8d8e8", align: "left" };
const telemFuelText: TextShape = { shape: "text", x: 42.0, y: 161.0, text: "", size: 8, colour: "#c8f0c8", align: "left" };
const telemStatusText: TextShape = { shape: "text", x: 14.0, y: 172.0, text: "", size: 8, colour: "#ffe070", align: "left" };
const telemShapes: (RectShape | TextShape)[] = [
  telemBg,
  telemBars[0],
  telemBars[1],
  telemBars[2],
  telemBars[3],
  telemPowerText,
  telemGText,
  telemFuelText,
  telemStatusText,
];

function telemUsedColour(used: float): string {
  if (used < 0.8) {
    return "#40c040";
  }
  if (used < 1.0) {
    return "#e0c020";
  }
  return "#e04030";
}

export function telemOneDec(v: float): string {
  if (v != v) {
    return "0.0";
  }
  const n: int = Math.round(v * 10.0);
  const sign: string = n < 0 ? "-" : "";
  const abs: int = n < 0 ? -n : n;
  const whole: int = Math.floor(abs.toFloat() / 10.0);
  const frac: int = abs - whole * 10;
  return `${sign}${whole}.${frac}`;
}

export function clearTelemetryHud(): void {
  telemElapsedMs = 0.0;
  telemLastDrawMs = -1000.0;
  telemLastSig = "";
  hide(TELEM_HUD_ID);
}

export function tickTelemetryHud(deltaMs: float, tel: CarTelemetry | nil): void {
  if (!careerState.settings.showTelemetryHud) {
    if (telemLastSig != "") {
      clearTelemetryHud();
    }
    return;
  }
  if (tel == null) {
    return;
  }
  telemElapsedMs = telemElapsedMs + Math.max(deltaMs, 0.0);
  if (telemElapsedMs - telemLastDrawMs < 90.0) {
    return;
  }

  const nm: int = Math.round(tel.engineTorque);
  const ps: int = Math.round(Math.max(0.0, (tel.engineTorque * tel.rpm) / 7023.5));
  const gearStr: string = tel.gear == 0 ? "R" : `${tel.gear}`;
  const line1: string = `${ps}PS ${nm}Nm G${gearStr}`;
  const line2: string = `${telemOneDec(tel.gLat)}G ${telemOneDec(tel.gLong)}G`;
  const line3: string = `F:${Math.round(tel.fuel)}L ${Math.round(tel.mass)}kg`;

  let maxUsed: float = 0.0;
  let maxDirt: float = 0.0;
  for (let i = 0; i < 4; i++) {
    const w = tel.wheels[i];
    if (w.used > maxUsed) {
      maxUsed = w.used;
    }
    if (w.dirt > maxDirt) {
      maxDirt = w.dirt;
    }
  }
  const locked: boolean = (tel.diffRear != null && tel.diffRear.locked) || (tel.diffFront != null && tel.diffFront.locked);
  let line4: string = `${text("telGrip")} ${Math.round(Math.min(maxUsed, 1.5) * 100.0)}%`;
  let col4: string = "#c8d8e8";
  if (locked) {
    line4 = text("telDiffLock");
    col4 = "#ffe070";
  } else if (maxDirt > 0.25) {
    line4 = text("telDirt");
    col4 = "#ff9944";
  }

  const sig: string = `${line1}|${line2}|${line3}|${line4}`;
  if (sig == telemLastSig) {
    return;
  }
  telemLastSig = sig;
  telemLastDrawMs = telemElapsedMs;

  for (let i = 0; i < 4; i++) {
    const used: float = Math.max(tel.wheels[i].used, 0.0);
    const frac: float = Math.min(used, 1.0);
    const h: float = Math.max(1.0, frac * 22.0);
    telemBars[i].height = h;
    telemBars[i].y = 162.0 - h;
    telemBars[i].colour = telemUsedColour(used);
  }
  telemPowerText.text = line1;
  telemGText.text = line2;
  telemFuelText.text = line3;
  telemStatusText.text = line4;
  telemStatusText.colour = col4;
  show(TELEM_HUD_ID, telemShapes);
}
