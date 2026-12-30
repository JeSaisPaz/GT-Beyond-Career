// The Tuning Shop: the car turning on the left, its figures on the right, and below a field for each kind of part. The
// fields open like the game's pull-down lists.
import { credits } from "gtts:career";
import { carSpec } from "gtts:cars";
import { playSound } from "gtts:sound";
import { formatCredits } from "gtts:time";
import { ask, closePage, openPage, text, updatePage } from "gtts:ui";
import type { AnswerEvent, MapEvent, MapPlace, PageCar, Shape } from "gtts:ui";
import { CHASSIS_REFRESH_COST, OIL_CHANGE_COST, TUNING_PARTS } from "./constants";
import { BLACK, INK, PALE, SOFT, block, helpLine, image, numberIn, plainCredits, words } from "./draw";
import type { FreePage } from "./draw";
import { chooseColour, colourName, drivenCar, drivenColour, getCarTune, ownedColours } from "./garage";
import { evaluateCarPerf } from "./pp";
import { openProSetupPage } from "./pro_setup_page";
import { careerState, defaultProSetup, ensureProSetup, hasCustomProSetup, saveTunes } from "./state";
import { buyOrTogglePart, partEquipped, partGains, partName, partOwned, performChassisRefresh, performOilChange, setPartEquipped, syncNativeGarageSetup } from "./tuning";
import type { CarTuneState, TuningPartDef } from "./types";

interface Choice {
  readonly label: string;
  readonly help: string;
  readonly pick: () => void;
}

interface Field {
  readonly label: string;
  readonly value: string;
  readonly help: string;
  readonly choices: Choice[];
}

const COLUMN: float = 149.33;
const FIELD_ROWS: int = 2; // in view
// The kinds of parts, in the order of the fields.
const PART_FIELDS: string[] = ["tire", "exhaust", "forcedInd", "engineStage", "weightStage", "suspension", "brakes", "intake", "ecu", "aero", "nos"];

let tuningPage: string = "";
let tuningCar: string = "";
let fields: Field[] = [];
let shopHead: Shape[] = [];
let firstRow: int = 0;
let openField: int = -1; // the one whose list is open, -2 for the car's colours

function refreshTuning(chosen: string): void {
  fields = fieldsOf(tuningCar);
  shopHead = headOfShop();
  updatePage(tuningPage, { car: tuningCarOf(), items: [tuningItem(chosen)] });
}

function afterWork(told: string): void {
  const at: string = `f${openField}`;
  openField = -1;
  refreshTuning(at);
  if (told != "") {
    ask({ title: text("tileTuning"), text: told });
  }
}

function pay(title: string, cost: string, work: () => string): void {
  ask({
    title,
    text: text("payAsk", [title, cost]),
    buttons: [text("yes"), text("no")],
    onAnswer: (answer: AnswerEvent): void => {
      if (answer.button == 0) {
        afterWork(work());
      }
    },
  });
}

function partChoices(carId: string, tune: CarTuneState, field: string): Choice[] {
  const free: boolean = careerState.vouchersTuning > 0;
  const parts = TUNING_PARTS.filter((part: TuningPartDef): boolean => part.field == field);
  const out: Choice[] = [];
  if (field != "tire") {
    out.push({
      label: text("partStock"),
      help: text("partStockHelp"),
      pick: (): void => {
        for (const part of parts) {
          if (partEquipped(tune, part)) {
            setPartEquipped(tune, part, false);
          }
        }
        saveTunes();
        syncNativeGarageSetup(carId);
        playSound("ok", 0.7);
        afterWork("");
      },
    });
  }
  for (const part of parts) {
    const owned: boolean = partOwned(tune, part.id);
    const cost: string = free ? text("free") : formatCredits(part.cost);
    out.push({
      label: owned ? text(`part_${part.id}`) : `${text(`part_${part.id}`)}, ${cost}`,
      help: partGains(part),
      pick: (): void => {
        if (!owned) {
          pay(partName(part), cost, (): string => buyOrTogglePart(carId, part, free));
        } else if (partEquipped(tune, part)) {
          afterWork("");
        } else {
          buyOrTogglePart(carId, part, false);
          afterWork("");
        }
      },
    });
  }
  return out;
}

function fieldsOf(carId: string): Field[] {
  const tune = getCarTune(carId);
  const perf = evaluateCarPerf(carId);
  const out: Field[] = [];
  for (const field of PART_FIELDS) {
    const on = TUNING_PARTS.find((part: TuningPartDef): boolean => part.field == field && partEquipped(tune, part));
    out.push({
      label: text(`field_${field}`),
      value: on == null ? text("partStock") : text(`part_${on.id}`),
      help: on == null ? text("fieldHelp") : partGains(on),
      choices: partChoices(carId, tune, field),
    });
  }
  const oil: string = formatCredits(OIL_CHANGE_COST);
  out.push({
    label: text("field_oil"),
    value: text(`oil_${perf == null ? 1 : perf.oilFactor > 1.02 ? 0 : perf.oilFactor >= 0.99 ? 1 : perf.oilFactor >= 0.96 ? 2 : 3}`),
    help: text("oilHelp"),
    choices: [{ label: `${text("oilChange")}, ${oil}`, help: text("oilHelp"), pick: (): void => pay(text("oilChange"), oil, (): string => performOilChange(carId)) }],
  });
  const body: string = formatCredits(CHASSIS_REFRESH_COST);
  out.push({
    label: text("field_chassis"),
    value: text(`body_${perf == null || perf.chassisFactor >= 0.99 ? 0 : perf.chassisFactor >= 0.96 ? 1 : 2}`),
    help: text("bodyHelp"),
    choices: [{ label: `${text("bodyWork")}, ${body}`, help: text("bodyHelp"), pick: (): void => pay(text("bodyWork"), body, (): string => performChassisRefresh(carId)) }],
  });
  const steps: Choice[] = [];
  for (let level = 0; level <= 10; level++) {
    steps.push({
      label: level == 0 ? text("off") : `${level}`,
      help: text("tractionHelp"),
      pick: (): void => {
        tune.traction = level;
        saveTunes();
        syncNativeGarageSetup(carId);
        afterWork("");
      },
    });
  }
  out.push({ label: text("field_traction"), value: tune.traction == 0 ? text("off") : `${tune.traction}`, help: text("tractionHelp"), choices: steps });
  out.push({
    label: text("field_all"),
    value: text(perf != null && perf.isStock ? "partStock" : "partsTuned"),
    help: text("allHelp"),
    choices: [{
      label: text("allStock"),
      help: text("allHelp"),
      pick: (): void => {
        for (const part of TUNING_PARTS) {
          if (part.field != "tire" && partEquipped(tune, part)) {
            setPartEquipped(tune, part, false);
          }
        }
        tune.proSetup = defaultProSetup();
        saveTunes();
        playSound("ok", 0.7);
        afterWork("");
      },
    }],
  });
  const pro = ensureProSetup(tune);
  const proValue: string =
    pro.tyreModel == "magic"
      ? text("tyreModelMagic")
      : pro.tyreModel == "smooth"
        ? text("tyreModelSmooth")
        : hasCustomProSetup(pro)
          ? text("partsTuned")
          : text("partStock");
  out.push({
    label: text("field_pro"),
    value: proValue,
    help: careerState.settings.replaySafeMode ? text("proReplaySafeWarn") : text("proFieldHelp"),
    choices: [
      {
        label: text("proOpen"),
        help: text("proFieldHelp"),
        pick: (): void => {
          openField = -1;
          refreshTuning("f15");
          openProSetupPage(carId, (): void => refreshTuning("f15"));
        },
      },
      {
        label: text("proReset"),
        help: text("proResetHelp"),
        pick: (): void => {
          tune.proSetup = defaultProSetup();
          saveTunes();
          playSound("ok", 0.7);
          afterWork("");
        },
      },
    ],
  });
  return out;
}

function tuningCarOf(): PageCar {
  return { carId: tuningCar, colour: drivenColour(tuningCar), x: 20, y: 44, width: 216, height: 108 };
}

function colourChoices(): Choice[] {
  return ownedColours(tuningCar).map((colour: int): Choice => ({
    label: colourName(tuningCar, colour),
    help: text("whichCarHelp"),
    pick: (): void => {
      chooseColour(tuningCar, colour);
      openField = -1;
      refreshTuning("which");
    },
  }));
}

// The title and the car's figures: they change only with the car or its parts.
function headOfShop(): Shape[] {
  const perf = evaluateCarPerf(tuningCar);
  const spec = carSpec(tuningCar);
  const money = credits();
  const draw: Shape[] = [
    words(text("tileTuning"), 22.0, 27.5, 20, PALE, "left", 240.0),
    words(formatCredits(money.ok ? money.value : 0), 432.0, 27.0, 15, PALE, "right", 160.0),
  ];
  if (perf != null && spec.ok) {
    draw.push(words(`${perf.effectivePs} PS`, 234.0, 58.0, 16, PALE, "right"));
    draw.push(words(perf.name, 22.0, 150.0, 15, PALE, "left", 212.0));
    if (ownedColours(tuningCar).length > 1) {
      draw.push(words(colourName(tuningCar, drivenColour(tuningCar)), 22.0, 57.0, 13, SOFT, "left", 150.0));
    }
    const rows: string[][] = [
      [text("figPoints"), `${perf.pp} PP`],
      [text("figWeight"), `${plainCredits(perf.effectiveKg)} kg`],
      [text("figDrive"), spec.value.drivetrain == "" ? "-" : spec.value.drivetrain],
      [text("field_oil"), fields[PART_FIELDS.length].value],
      [text("field_chassis"), fields[PART_FIELDS.length + 1].value],
    ];
    for (let i = 0; i < rows.length; i++) {
      const y: float = 60.5 + i.toFloat() * 20.4;
      draw.push(words(rows[i][0], 254.0, y, 14, PALE, "left", 100.0));
      draw.push(words(rows[i][1], 451.0, y, 15, INK, "right", 92.0));
    }
  }
  return draw;
}

function tuningItem(chosen: string): FreePage {
  const several: boolean = ownedColours(tuningCar).length > 1;
  const draw: Shape[] = shopHead.slice();
  const places: MapPlace[] = [];
  const allRows: int = Math.floor((fields.length + 2).toFloat() / 3.0);
  for (let i = firstRow * 3; i < fields.length && i < (firstRow + FIELD_ROWS) * 3; i++) {
    const x: float = 20.0 + (i % 3).toFloat() * COLUMN;
    const y: float = 158.0 + (Math.floor(i.toFloat() / 3.0) - firstRow).toFloat() * 42.0;
    draw.push(words(fields[i].label, x + 8.0, y + 14.5, 13, PALE, "left", 125.0));
    draw.push(words(fields[i].value, x + 111.0, y + 33.0, 14, INK, "right", 98.0));
    if (openField == -1) {
      places.push({
        id: `f${i}`, x: Math.round(x), y: Math.round(y), width: 141, height: 40,
        draw: [image("field_on", x + 117.33, y + 19.0, 18.0, 18.0), helpLine(fields[i].help, PALE)],
      });
    }
  }
  draw.push(block(465.0, 44.0 + 198.0 * firstRow.toFloat() / allRows.toFloat(), 4.0, 198.0 * FIELD_ROWS.toFloat() / allRows.toFloat(), INK));
  if (openField == -1) {
    places.push({ id: "exit", x: 444, y: 11, width: 20, height: 20 });
    if (several) {
      places.push({ id: "which", x: 22, y: 62, width: 200, height: 76, draw: [helpLine(text("whichCarHelp"), PALE)] });
    }
  } else {
    drawList(draw, places);
  }
  return { kind: "map", id: "tuning", picture: "page_tuning", frame: false, draw, places, chosen, onPress: tuningPressed, onChoose: tuningMoved };
}

// The open list: over its field if it fits there, as the game's lists.
function drawList(draw: Shape[], places: MapPlace[]): void {
  const colours: boolean = openField == -2;
  const choices = colours ? colourChoices() : fields[openField].choices;
  const step: float = choices.length <= 8 ? 22.0 : 17.0;
  const tall: float = step * choices.length.toFloat();
  const x: float = colours ? 60.0 : 26.0 + (openField % 3).toFloat() * COLUMN;
  const field: float = colours ? 176.0 : 177.0 + (Math.floor(openField.toFloat() / 3.0) - firstRow).toFloat() * 42.0;
  const top: float = field - tall > 44.0 ? field - tall : 44.0;
  draw.push(block(x - 1.2, top - 1.2, 131.4, tall + 2.4, "#9b9b9b"));
  for (let i = 0; i < choices.length; i++) {
    const y: float = top + i.toFloat() * step;
    const base: float = y + step / 2.0 + 5.0;
    draw.push(block(x, y, 129.0, step, i % 2 == 0 ? "#1a1a1a" : "#0c0c0c"));
    draw.push(words(choices[i].label, x + 9.0, base, 14, PALE, "left", 113.0));
    places.push({
      id: `c${i}`, x: Math.round(x), y: Math.round(y), width: 129, height: step.toInt(),
      draw: [image("button_on", x, y, 129.0, step), words(choices[i].label, x + 9.0, base, 14, BLACK, "left", 113.0), helpLine(choices[i].help, PALE)],
    });
  }
}

function closeList(): void {
  const at: string = openField == -2 ? "which" : `f${openField}`;
  openField = -1;
  updatePage(tuningPage, { items: [tuningItem(at)] });
}

function tuningPressed(press: MapEvent): void {
  if (press.place == "exit") {
    closePage(tuningPage);
  } else if (press.place.startsWith("c")) {
    const at: int = numberIn(press.place);
    if (openField == -2) {
      colourChoices()[at].pick();
    } else {
      fields[openField].choices[at].pick();
    }
  } else {
    openField = press.place == "which" ? -2 : numberIn(press.place);
    updatePage(tuningPage, { items: [tuningItem("c0")] });
  }
}

// The next row of fields comes in when the last one in view is reached, and the same above.
function tuningMoved(move: MapEvent): void {
  if (openField != -1 || !move.place.startsWith("f")) {
    return;
  }
  const row: int = Math.floor(numberIn(move.place).toFloat() / 3.0);
  const rows: int = Math.floor((fields.length + 2).toFloat() / 3.0);
  if (row == firstRow + FIELD_ROWS - 1 && row < rows - 1) {
    firstRow++;
  } else if (row == firstRow && firstRow > 0) {
    firstRow--;
  } else {
    return;
  }
  updatePage(tuningPage, { items: [tuningItem(move.place)] });
}

export function openTuningShopPage(): void {
  const cur = drivenCar();
  if (!cur.ok || cur.value.carId == "") {
    ask({ title: text("tileTuning"), text: text("tuningNoCar") });
    return;
  }
  tuningCar = cur.value.carId;
  firstRow = 0;
  openField = -1;
  fields = fieldsOf(tuningCar);
  shopHead = headOfShop();
  const opened = openPage({
    title: text("tileTuning"),
    car: tuningCarOf(),
    items: [tuningItem("f0")],
    onBack: (): void => {
      if (openField != -1) {
        closeList();
      } else {
        closePage(tuningPage);
      }
    },
  });
  if (opened.ok) {
    tuningPage = opened.value;
  }
}
