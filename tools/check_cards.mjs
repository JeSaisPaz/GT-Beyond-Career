#!/usr/bin/env node
// Every event card must be true: tools/cards.json holds what is lettered on the pictures (limits, courses, laps,
// prizes), written when they were drawn. Run with: node --experimental-strip-types tools/check_cards.mjs
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = resolve(fileURLToPath(import.meta.url), '../..');
const cards = JSON.parse(readFileSync(join(root, 'tools/cards.json'), 'utf8'));

// The catalogue without the game: its only import is the career's day.
const source = readFileSync(join(root, 'src/catalog.ts'), 'utf8')
  .replace('import { day } from "gtts:career";', 'const day = () => ({ ok: true, value: 1 });');
const folder = mkdtempSync(join(tmpdir(), 'cards-'));
let catalog;
try {
  writeFileSync(join(folder, 'catalog.mts'), source);
  catalog = await import(pathToFileURL(join(folder, 'catalog.mts')));
} finally {
  rmSync(folder, { recursive: true });
}

const faults = [];
const events = catalog.getAllStaticEvents();
for (const event of events) {
  const card = cards[event.id];
  if (!existsSync(join(root, 'pictures', `${event.id}.png`))) faults.push(`${event.id}: no picture`);
  if (!card) {
    faults.push(`${event.id}: not in tools/cards.json`);
    continue;
  }
  const lettered = {
    rules: event.rules,
    rounds: event.rounds.map((round) => `${round.course} ${round.laps}`),
    basePrize: event.basePrize,
    champBonus: event.champBonus,
    prizeMode: event.prizeMode,
    prizeCar: event.prizeCar,
    loanerCar: event.loanerCar,
    roulette: event.roulette?.length,
  };
  for (const [key, value] of Object.entries(lettered)) {
    if (!isDeepStrictEqual(value, card[key])) {
      faults.push(`${event.id}: ${key} is ${JSON.stringify(value)}, the card says ${JSON.stringify(card[key])}`);
    }
  }
}
for (const id of Object.keys(cards)) {
  if (!events.some((event) => event.id === id)) faults.push(`${id}: a card without an event`);
}
console.log(faults.length ? faults.join('\n') : `${events.length} cards agree with the catalogue.`);
process.exitCode = faults.length ? 1 : 0;
