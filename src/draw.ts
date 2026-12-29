// What the mod's own pages are drawn with: words, pictures and blocks anywhere on the 480x272 screen. Pictures hold no
// words, so that all words can be in the player's language.
import { formatCredits } from "gtts:time";
import type { MapItem, Shape } from "gtts:ui";

export const INK: string = "#b4d2e1";
export const WHITE: string = "#ffffff";
export const DIM: string = "#7f8b99";
export const GOLD: string = "#ffd35a";
export const PALE: string = "#e4e8ec";
export const SOFT: string = "#9aa0a6";
export const BLACK: string = "#000000";
export const PEN: string = "#4b4b4b"; // on the notebook's paper
export const PENCIL: string = "#6d6d6d";

// A page all of its own: a map without its bars, found again by its id.
export interface FreePage extends MapItem {
  readonly id: string;
}

// The number in a place's id, such as 12 in "r12".
export function numberIn(id: string): int {
  let n: int = 0;
  for (let i = 0; i < id.length; i++) {
    const digit: int = id.charCodeAt(i) - 48;
    if (digit >= 0 && digit <= 9) {
      n = n * 10 + digit;
    }
  }
  return n;
}

export type Align = "left" | "centre" | "right";

// Words standing on the line y. With a width they are narrowed to it.
export function words(what: string, x: float, y: float, size: int, colour: string, align: Align = "left", width: float = 0.0): Shape {
  const top: float = y - 14.3 * size.toFloat() / 16.0;
  if (width <= 0.0) {
    return { shape: "text", text: what, x, y: top, size, colour, align };
  }
  return { shape: "text", text: what, x, y: top, size, colour, align, width };
}

export function image(picture: string, x: float, y: float, width: float, height: float): Shape {
  return { shape: "picture", picture, x, y, width, height };
}

export function block(x: float, y: float, width: float, height: float, colour: string): Shape {
  return { shape: "rect", x, y, width, height, colour };
}

// The bottom line, as the game's pages have it.
export function helpLine(what: string, colour: string = INK): Shape {
  return words(what, 240.0, 262.0, 15, colour, "centre", 440.0);
}

// Tenths of a dot a letter of the game's menus is wide at size 16, from the space on; all others are taken as 98.
const WIDTHS: int[] = [
  49, 38, 51, 86, 98, 117, 107, 36, 51, 51, 62, 83, 39, 59, 39, 61, 101, 101, 101, 101, 101, 101, 101, 101, 101,
  101, 43, 43, 78, 88, 78, 99, 111, 104, 99, 106, 106, 94, 93, 107, 107, 42, 94, 97, 92, 121, 106, 109, 101, 108,
  102, 99, 98, 107, 103, 126, 102, 101, 95, 52, 55, 52, 68, 66, 44, 86, 90, 87, 90, 88, 60, 89, 89, 41, 49, 82,
  41, 121, 88, 89, 90, 90, 67, 82, 65, 89, 84, 110, 83, 82, 78, 44, 37, 44, 68,
];

export function wide(what: string, size: int): float {
  let tenths: int = 0;
  for (let i = 0; i < what.length; i++) {
    const at: int = what.charCodeAt(i) - 32;
    tenths = tenths + (at >= 0 && at < WIDTHS.length ? WIDTHS[at] : 98);
  }
  return tenths.toFloat() * size.toFloat() / 160.0;
}

// The white bubble with a name; its point is at x, y.
export function bubble(what: string, x: float, y: float): Shape[] {
  const w: float = wide(what, 14) + 13.0;
  let left: float = x - w / 2.0;
  if (left + w > 476.0) {
    left = 476.0 - w;
  }
  return [
    image("tip", left - 2.0, y - 29.0, w + 4.0, 28.0),
    image("tip_point", x - 5.0, y - 5.3, 10.0, 5.0),
    words(what, left + w / 2.0, y - 12.3, 14, "#111111", "centre", w - 6.0),
  ];
}

// 12,345 as the game writes it in the player's language, without its word for credits.
export function plainCredits(amount: int): string {
  return formatCredits(amount).replace("Cr.", "").replace("Cr", "").trim();
}
