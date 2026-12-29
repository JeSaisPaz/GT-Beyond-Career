// One car on the dealership's stage: a used car to buy, or a prize to look at. The car itself is the game's, in 3D.
import { carSpec } from "gtts:cars";
import { formatCredits } from "gtts:time";
import { closePage, openPage, text } from "gtts:ui";
import type { MapEvent, MapPlace } from "gtts:ui";
import { carName, colourName } from "./garage";
import { computeStockPP, inferBaseMass, inferBasePower } from "./pp";

export interface CarPage {
  readonly carId: string;
  readonly colour: int;
  readonly subtitle: string;
  readonly rows?: string[][]; // more for its list of figures
  readonly buyHelp?: string;
  readonly onBuy?: () => void; // without it there is no key
  readonly backHelp: string;
}

export function thousands(n: int): string {
  return n < 1000 ? `${n}` : `${Math.floor(n.toFloat() / 1000.0)},${`${n % 1000}`.padStart(3, "0")}`;
}

// Such as "200 PS   FF   1,080 kg".
export function carFigures(carId: string): string {
  const spec = carSpec(carId);
  if (!spec.ok) {
    return "";
  }
  const drive: string = spec.value.drivetrain == "" ? "" : `   ${spec.value.drivetrain}`; // a few concept cars have none listed
  return `${thousands(inferBasePower(spec.value))} PS${drive}   ${thousands(inferBaseMass(spec.value))} kg`;
}

export function openCarPage(car: CarPage): string {
  const places: MapPlace[] = [];
  if (car.onBuy != null) {
    places.push({ id: "buy", x: 338, y: 194, width: 36, height: 36, picture: "round_buy", help: car.buyHelp ?? "" });
  }
  places.push({ id: "info", x: 383, y: 194, width: 36, height: 36, picture: "round_catalog", help: text("carInfo") });
  places.push({ id: "back", x: 428, y: 194, width: 36, height: 36, picture: "round_cancel", help: car.backHelp });
  let page: string = "";
  const opened = openPage({
    title: carName(car.carId),
    subtitle: car.subtitle,
    car: { carId: car.carId, colour: car.colour, text: carFigures(car.carId) },
    items: [
      {
        kind: "map",
        id: "car",
        picture: car.onBuy != null ? "page_car" : "page_car_only",
        places,
        onPress: (press: MapEvent): void => {
          if (press.place == "back") {
            closePage(page);
          } else if (press.place == "info") {
            openFigures(car);
          } else if (car.onBuy != null) {
            car.onBuy();
          }
        },
      },
    ],
  });
  if (opened.ok) {
    page = opened.value;
  }
  return page;
}

function openFigures(car: CarPage): void {
  const spec = carSpec(car.carId);
  if (!spec.ok) {
    return;
  }
  const s = spec.value;
  const rows: string[][] = [
    [text("figPoints"), `${computeStockPP(s)} PP`],
    [text("figPower"), `${thousands(inferBasePower(s))} PS`],
    [text("figWeight"), `${thousands(inferBaseMass(s))} kg`],
    [text("figDrive"), s.drivetrain == "" ? "-" : s.drivetrain],
    [text("figYear"), s.year > 0 ? `${s.year}` : "-"],
    [text("figColour"), colourName(car.carId, car.colour)],
    [text("figNew"), s.price > 0 ? formatCredits(s.price) : "-"],
  ];
  openPage({
    title: s.name,
    subtitle: car.subtitle,
    background: "page_dealer",
    items: [{ kind: "table", id: "figures", rows: rows.concat(car.rows ?? []) }],
  });
}
