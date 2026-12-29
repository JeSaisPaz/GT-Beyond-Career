#!/usr/bin/env node
// Runs the bundled mod (scripts/main.ts) against a stand-in for the game: prize cars, roulettes, and the parts and wear
// of each car, with new saves and those of 0.2.0. Run node tools/bundle.mjs first, then: node tools/test_career.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '../..');
Object.defineProperties(Number.prototype, {
  toFloat: { value() { return Number(this); } }, toInt: { value() { return Math.trunc(this); } }, toDouble: { value() { return Number(this); } },
});
const ok = (value = null) => ({ ok: true, value });
const no = (code) => ({ ok: false, code, message: code });
const copy = (value) => JSON.parse(JSON.stringify(value));

// A game with a garage of "model:colour" entries, at most `room` cars and two of a kind.
function newGame({ garage = ['integra_r_98:0'], save = {}, km = 1000, room = 100, current = '' } = {}) {
  const game = {
    garage: [...garage], save: copy(save), km, room, current, day: 5, money: 1e6, pages: [], notes: [], handlers: {}, race: null, track: null, setups: [], physics: null, random: (from) => from,
    has: (id, colour) => game.garage.includes(`${id}:${colour}`),
    fire: (name, payload = {}) => game.handlers[name]?.(payload),
    menu: () => game.fire('menu_open', { menuId: 'GTTopRoot' }),
    page: () => game.pages.at(-1),
    item: (id) => game.page().items.find((each) => each.id === id),
    // One race launched by the mod, from the grid to its end, `distance` km long.
    drive(result, distance = 0, carId = game.race.playerCarId || game.race.carId || game.current) {
      const { onEnd } = game.race;
      game.track = carId;
      game.clock = 0;
      game.fire('race_grid', { replay: false });
      game.fire('race_go', { replay: false });
      for (let i = 0; i < 100; i++) { // at 100 km/h
        game.speed = 100;
        game.clock += game.paused ? 0 : distance * 360;
        game.fire('frame', { place: 'race', deltaMs: distance * 360 });
      }
      game.fire('race_end', { owner: true, finished: result.finished, prize: 0 });
      onEnd({ order: [0, 1, 2, 3], position: 1, ...result });
      game.track = null;
      game.current = '';
      game.menu();
    },
  };
  const add = (id, colour = 0) => {
    if (game.garage.length >= game.room || game.garage.filter((each) => each === `${id}:${colour}`).length >= 2) return no('garage_full');
    game.garage.push(`${id}:${colour}`);
    return ok();
  };
  const close = (id) => {
    const at = id == null ? game.pages.length - 1 : game.pages.findIndex((page) => page.id === id);
    if (at < 0) return no('unknown_page');
    const [page] = game.pages.splice(at, 1);
    page.onClose?.({});
    return ok();
  };
  let count = 0;
  const spec = (carId) => ok({ carId, name: `Car ${carId}`, price: 20000, sellPrice: 5000, year: 1998, countryCode: game.country?.(carId) ?? 'JP', makerLabel: 'honda',
    tunerLabel: 'honda', category: 0, powerPs: 200, massKg: 1080, lengthMm: 4380, drivetrain: 'FF' });
  game.gtts = {
    'gtts:career': { addCredits: (n) => { game.money += n; return ok(); }, credits: () => ok(game.money), day: () => ok(game.day), setCredits: (n) => { game.money = n; return ok(); },
      statistics: () => ok({ kilometres: game.km, wins: 3 }), challenges: () => no('unavailable'), challenge: () => no('unavailable') },
    'gtts:cars': { carSpec: spec, cars: () => ok(game.catalogue ?? ['integra_r_98', 's2000_99', 'civic_r_97']), colours: () => ok([0, 1, 2].map((index) => ({ index, name: `Colour ${index}` }))),
      makers: () => ok([]), giveCar: add, buyCar: add, sellCar: (id, colour) => {
        const at = game.garage.indexOf(`${id}:${colour}`);
        if (at < 0) return no('car_not_in_garage');
        game.garage.splice(at, 1);
        return ok();
      },
      currentCar: () => ok({ carId: game.current, name: game.current }), setup: (id, colour) => (game.has(id, colour) ? ok({}) : no('car_not_in_garage')),
      selectCar: (id) => { if (!game.garage.some((each) => each.startsWith(id + ':'))) return no('car_not_in_garage'); game.current = id; return ok(); },
      setSetup: (id, colour, values) => { game.setups.push([id, colour, values]); return game.has(id, colour) ? ok() : no('car_not_in_garage'); } },
    'gtts:gameplay': { car: () => (game.track ? ok({ carId: game.track, speedKmh: game.speed ?? 0 }) : no('not_in_race')), courses: () => ok([]), race: () => ok({ phase: 'racing', timeMs: game.clock }),
      launchRace: (race) => { game.race = race; return ok(); }, launchChallenge: (race) => { game.race = race; return ok(); } },
    'gtts:save': { getObject: (key) => (game.save[key] ? ok(copy(game.save[key])) : no('not_found')), setObject: (key, value) => { game.save[key] = copy(value); return ok(); } },
    'gtts:ui': { openPage: (page) => { page.id = 'page' + ++count; game.pages.push(page); return ok(page.id); }, closePage: close,
      updatePage: (id, changes) => { Object.assign(game.pages.find((page) => page.id === id) ?? {}, { help: changes.help }); return ok(); },
      ask: (question) => { game.question = question; return ok(); }, notify: (words) => { game.notes.push(words); return ok(); }, text: (key, values = []) => [key, ...values].join('|'), registerMenuTile: () => ok() },
    'gtts:events': { on: (name, handler) => { game.handlers[name] = handler; } },
    'gtts:physics': { push: () => ok(), resetPhysics: () => ok(), setPhysics: (spec) => { game.physics = spec; return ok(); } },
    'gtts:time': { formatCredits: (n) => `${n} Cr`, random: (from, to) => game.random(from, to), randomSeed: () => {} },
  };
  return game;
}

// The bundle with its library calls going to `game`; `more` names functions of it to hand out as well.
async function start(game) {
  let source = readFileSync(join(root, 'scripts/main.ts'), 'utf8').replace(/^import type .*$/gm, '')
    .replace(/^import \{([^}]*)\} from "(gtts:\w+)";$/gm, (all, names, mod) => names.split(',').map((name) => name.trim())
      .map((name) => `const ${name} = globalThis.game.gtts["${mod}"]?.${name} ?? (() => ({ ok: true, value: null }));`).join(' '));
  source += '\nexport { startChampionshipSeries, launchNextChampionshipRound, launchSingleRound, findEventById, getAllStaticEvents, openTuningShopPage, getCarTune, evaluateCarPerf, performOilChange, buyOrTogglePart, sellCurrentCarWithValue, chooseColour, placeWantedRequest, WANTED_PRESETS, TUNING_PARTS };\nexport const state = () => careerState;\nexport const wanted = () => wantedState;\n';
  const folder = mkdtempSync(join(tmpdir(), 'career-'));
  globalThis.game = game;
  try {
    const file = join(folder, 'main.mjs');
    writeFileSync(file, stripTypeScriptTypes(source));
    const mod = await import(pathToFileURL(file));
    mod.main();
    game.fire('career_ready');
    return mod;
  } finally {
    rmSync(folder, { recursive: true });
  }
}
const failed = (words) => assert.fail(words);
// Wins the event's whole championship, or its one round.
function win(game, mod, ev, distance = 0) {
  if (ev.rounds.length === 1) {
    mod.launchSingleRound(ev, 0, failed);
    return game.drive({ finished: true }, distance);
  }
  mod.startChampionshipSeries(ev, failed);
  game.drive({ finished: true }, distance);
  for (let i = 1; i < ev.rounds.length; i++) {
    mod.launchNextChampionshipRound(failed);
    game.drive({ finished: true }, distance);
  }
}
const spin = (game) => { for (let i = 0; i < 100; i++) game.page().onFrame({ deltaMs: 1000 }); };
const prizeEvent = (mod) => mod.getAllStaticEvents().find((ev) => ev.prizeCar && ev.prizeMode !== 'roulette' && ev.rounds.length > 1 && !ev.loanerCar);
const rouletteEvent = (mod) => mod.getAllStaticEvents().find((ev) => ev.prizeMode === 'roulette' && ev.rounds.length > 1);
const km = (mod) => Math.round(mod.getCarTune('integra_r_98').km);
// Any car may enter.
const easy = (mod, ev) => { ev.rules.maxPP = 999; ev.rules.maxTire = 'R3'; for (const key of ['makers', 'countries', 'drivetrain', 'nameContains', 'raceOnly', 'roadOnly', 'stockOnly', 'yearMin', 'yearMax', 'maxLengthMm', 'maxMassKg', 'minPowerPs']) delete ev.rules[key]; return ev; };
// The part of 0.2.0 that a test needs.
const oldTune = (more = {}) => ({ owned: ['tire_S1', 'exhaust_1'], ecu: false, exhaust: 1, intake: 0, engineStage: 0, forcedInd: 0, weightStage: 0, brakes: 0, aero: false, suspension: 0, nos: false, tire: 'S1',
  oilFreshKm: 900, chassisKm: 500, rideHeight: 0, downforceAdd: 0, traction: 1, ...more });
const oldCareer = (more = {}) => ({ bootstrapped: true, freshStartDay: 1, roundBest: {}, eventWins: {}, eventBest: {}, lastCar: 'integra_r_98', prizesClaimed: {}, licenceClaimed: {}, bountyClaimed: {}, prizeVault: [],
  vouchersWanted: 0, vouchersTuning: 0, totalCareerRaces: 9, totalCareerWins: 4, totalCareerEarned: 5, settings: { nerfVanillaPayouts: true, nosButton: 0, enableAtmosphere: true, showNosHud: true }, ...more });

test('a prize car that does not fit waits, and comes once a car is sold', async () => {
  const game = newGame({ garage: ['integra_r_98:0', 's2000_99:0'], room: 2, save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const ev = easy(mod, prizeEvent(mod));
  win(game, mod, ev);
  assert.deepEqual([mod.state().owedCars, mod.state().prizeVault], [[ev.prizeCar], []]);
  assert.match(game.notes.join(), /prizeWaits/);
  assert.deepEqual(game.save.career_v1.owedCars, [ev.prizeCar], 'it is in the save');
  assert.match(mod.sellCurrentCarWithValue('s2000_99'), /prizeCame/);
  assert.ok(game.has(ev.prizeCar, 0));
  assert.deepEqual([game.save.career_v1.owedCars, game.save.career_v1.prizeVault], [[], [ev.prizeCar]]);
});

test('a car sold in the game\'s own garage makes room too, at the next visit to the menu', async () => {
  const game = newGame({ garage: ['integra_r_98:0', 's2000_99:0'], room: 2, save: { career_v1: { ...oldCareer(), owedCars: ['civic_r_97'], roulettes: [], colourDriven: {}, } } });
  await start(game);
  game.menu();
  assert.ok(!game.has('civic_r_97', 0));
  game.garage.pop();
  game.menu();
  assert.ok(game.has('civic_r_97', 0));
  assert.deepEqual(game.save.career_v1.owedCars, []);
  game.menu();
  assert.equal(game.garage.filter((each) => each === 'civic_r_97:0').length, 1, 'once');
});

test('two of one colour already there: the prize comes in another', async () => {
  const game = newGame({ save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const ev = easy(mod, prizeEvent(mod));
  game.garage.push(`${ev.prizeCar}:0`, `${ev.prizeCar}:0`);
  win(game, mod, ev);
  assert.ok(game.has(ev.prizeCar, 1));
});

test('prizes a save of 0.2.0 had lost are found, those that arrived are not given twice', async () => {
  const probe = await start(newGame());
  const [first, second, third] = probe.getAllStaticEvents().filter((ev) => ev.prizeCar && ev.prizeMode !== 'roulette');
  const game = newGame({ save: { career_v1: oldCareer({ prizesClaimed: { [first.id]: true, [second.id]: true, gone: true }, prizeVault: [first.prizeCar] }) } });
  const mod = await start(game);
  assert.deepEqual(mod.state().owedCars, [second.prizeCar]);
  assert.notEqual(third.id, second.id);
  game.menu();
  assert.ok(game.has(second.prizeCar, 0) && !game.has(first.prizeCar, 0));
  const again = newGame({ save: game.save, garage: game.garage });
  assert.deepEqual((await start(again)).state().owedCars, []);
});

test('a roulette is spun after the race, and gives one car', async () => {
  const game = newGame({ save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const ev = easy(mod, rouletteEvent(mod));
  win(game, mod, ev);
  assert.match(game.page().title, /Roulette/);
  spin(game);
  assert.deepEqual(mod.state().prizeVault, [ev.roulette[0]]);
  assert.ok(game.has(ev.roulette[0], 0));
  game.gtts['gtts:ui'].closePage(game.page().id);
  assert.deepEqual([mod.state().prizeVault.length, game.save.career_v1.roulettes], [1, []]);
});

test('a roulette won before the game was left is spun after the next start, with the same result', async () => {
  const game = newGame({ save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const ev = easy(mod, rouletteEvent(mod));
  game.random = (from, to) => to;
  game.menu = () => {}; // the game ends before the main menu
  win(game, mod, ev);
  assert.deepEqual(game.save.career_v1.roulettes, [{ eventId: ev.id, win: ev.roulette.length - 1 }]);
  const next = newGame({ save: game.save });
  const again = await start(next);
  next.menu();
  assert.match(next.page().title, /Roulette/);
  spin(next);
  assert.deepEqual(again.state().prizeVault, [ev.roulette.at(-1)]);
});

test('leaving the wheel while it spins still gives the car; a second roulette follows', async () => {
  const probe = await start(newGame());
  const [one, two] = probe.getAllStaticEvents().filter((ev) => ev.prizeMode === 'roulette');
  const game = newGame({ save: { career_v1: { ...oldCareer(), owedCars: [], colourDriven: {}, roulettes: [{ eventId: 'gone', win: 0 }, { eventId: one.id, win: 1 }, { eventId: two.id, win: 2 }] } } });
  const mod = await start(game);
  game.menu();
  game.page().onFrame({ deltaMs: 1000 });
  game.gtts['gtts:ui'].closePage(game.page().id);
  assert.deepEqual(mod.state().prizeVault, [one.roulette[1]]);
  assert.match(game.notes.join(), /rouletteWon/);
  assert.equal(game.page().subtitle, two.name);
  spin(game);
  assert.deepEqual([mod.state().prizeVault, mod.state().roulettes], [[one.roulette[1], two.roulette[2]], []]);
});

test('a car wears by its own kilometres, not by those of others', async () => {
  const game = newGame({ garage: ['integra_r_98:0', 's2000_99:0'], save: { career_v1: oldCareer() } });
  const mod = await start(game);
  mod.performOilChange('integra_r_98');
  mod.performOilChange('s2000_99');
  const ev = easy(mod, prizeEvent(mod));
  mod.launchSingleRound(ev, 0, failed);
  game.drive({ finished: true, position: 2 }, 400);
  assert.deepEqual([km(mod), mod.getCarTune('s2000_99').km], [400, 0]);
  assert.deepEqual(['integra_r_98', 's2000_99'].map((id) => mod.evaluateCarPerf(id).oilFactor), [1, 1.05]);
});

test('a race given up counts, a pause and a lent car do not', async () => {
  const game = newGame({ save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const ev = easy(mod, prizeEvent(mod));
  mod.launchSingleRound(ev, 0, failed);
  game.drive({ finished: false, position: 0 }, 30);
  assert.equal(km(mod), 30);
  game.paused = true;
  mod.launchSingleRound(ev, 0, failed);
  game.drive({ finished: true, position: 2 }, 30);
  assert.equal(km(mod), 30);
  game.paused = false;
  mod.launchSingleRound({ ...ev, loanerCar: 'civic_r_97' }, 0, failed);
  game.drive({ finished: true, position: 2 }, 50);
  game.current = 'integra_r_98'; // a challenge of the game's own, in a car it lends
  game.track = 'f1';
  game.physics = null;
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  game.clock = 3600000;
  game.fire('frame', { place: 'race', deltaMs: 3600000 });
  game.fire('race_end', { owner: false, finished: true, prize: 0 });
  assert.equal(km(mod), 30);
  assert.equal(game.physics, null, 'nor does it get the parts of the player\'s car');
});

test('two cars of one model have their own parts', async () => {
  const game = newGame({ garage: ['integra_r_98:0'], save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const part = mod.TUNING_PARTS.find((each) => each.field === 'exhaust' && each.level === 1);
  mod.buyOrTogglePart('integra_r_98', part, false);
  game.garage.push('integra_r_98:2');
  game.menu();
  assert.equal(mod.getCarTune('integra_r_98').exhaust, 1, 'the one with parts goes on being the one driven');
  mod.chooseColour('integra_r_98', 2);
  assert.equal(mod.getCarTune('integra_r_98').exhaust, 0);
  mod.buyOrTogglePart('integra_r_98', part, false);
  assert.deepEqual(game.setups.at(-1).slice(0, 2), ['integra_r_98', 2]);
  assert.deepEqual(Object.keys(game.save.tunes_v1).sort(), ['integra_r_98:0', 'integra_r_98:2']);
  game.current = 'integra_r_98';
  mod.openTuningShopPage();
  assert.deepEqual([game.item('which').options, game.item('which').index], [['Colour 0', 'Colour 2'], 1]);
  game.item('which').onChange({ index: 0 });
  assert.equal(game.save.career_v1.colourDriven.integra_r_98, 0);
  mod.sellCurrentCarWithValue('integra_r_98');
  assert.deepEqual(game.garage, ['integra_r_98:2'], 'the chosen one is sold');
});

test('a save of 0.2.0 keeps its parts and their condition, for each car it shared them with', async () => {
  const game = newGame({ garage: ['integra_r_98:0', 'integra_r_98:2'], km: 1000, save: { career_v1: oldCareer(), tunes_v1: { integra_r_98: oldTune(), sold_car: oldTune({ exhaust: 2 }) } } });
  const mod = await start(game);
  assert.deepEqual(Object.keys(game.save.tunes_v1).sort(), ['integra_r_98:0', 'integra_r_98:2', 'sold_car:0']);
  const perf = mod.evaluateCarPerf('integra_r_98');
  assert.deepEqual([perf.oilFactor, perf.chassisFactor, mod.getCarTune('integra_r_98').exhaust], [1.05, 1, 1], '100 km since the oil, 500 since the chassis');
  mod.getCarTune('integra_r_98').owned.push('x');
  mod.chooseColour('integra_r_98', 2);
  assert.ok(!mod.getCarTune('integra_r_98').owned.includes('x'), 'no longer shared');
  const again = newGame({ garage: game.garage, km: 5000, save: game.save });
  assert.equal((await start(again)).getCarTune('integra_r_98').km, 1000, 'only once');
});

test('a championship goes on in the car it was begun with', async () => {
  const game = newGame({ garage: ['integra_r_98:0', 's2000_99:0'], save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const ev = easy(mod, prizeEvent(mod));
  mod.startChampionshipSeries(ev, failed);
  game.drive({ finished: true });
  game.current = 's2000_99';
  mod.launchNextChampionshipRound(failed);
  assert.equal(game.current, 'integra_r_98');
});

test('an order for a European car brings one of four countries', async () => {
  const game = newGame({ garage: ['integra_r_98:0'], save: { career_v1: oldCareer() } });
  const mod = await start(game);
  const preset = mod.WANTED_PRESETS.find((each) => each.id === 'euro_gt');
  game.country = (id) => id.slice(0, 2).toUpperCase();
  const found = new Set();
  for (const country of ['jp', 'us', 'de', 'it', 'gb', 'fr']) {
    game.catalogue = [country + '_car'];
    mod.wanted().active = false;
    mod.placeWantedRequest({ ...preset, minPP: 0, maxPP: 999 }, false);
    if (mod.wanted().active) found.add(country);
  }
  assert.deepEqual([...found], ['de', 'it', 'gb', 'fr']);
});
