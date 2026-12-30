#!/usr/bin/env node
// Runs the bundled mod (scripts/main.ts) against a stand-in for the game: prize cars, roulettes, and the parts and wear
// of each car, with new saves and those of 0.2.0. Run node tools/bundle.mjs first, then: node tools/test_career.mjs
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const LANGUAGES = ['en', 'fr', 'es', 'de', 'it', 'nl', 'pt', 'ru'];
const textsOf = (language) => JSON.parse(readFileSync(join(root, `texts/${language}.json`), 'utf8'));
const texts = textsOf('en');
const bytes = (value, most, where) => assert.ok(value === undefined || value === null || Buffer.byteLength(value) <= most, `${where}: ${Buffer.byteLength(value ?? '')} bytes, at most ${most}: ${value}`);

// What GT Beyond would refuse of a page (runtime/mod/page_model.cpp).
function checkPage(page) {
  const picture = (name) => assert.ok(name === 'menu' || existsSync(join(root, 'pictures', name + '.png')), `no picture ${name}`);
  const shapes = (list, most, where) => {
    assert.ok(list.length <= most, `${where}: ${list.length} shapes, at most ${most}`);
    for (const shape of list) {
      assert.ok(Number.isFinite(shape.x) && Number.isFinite(shape.y), `${where}: ${JSON.stringify(shape)}`);
      if (shape.shape === 'text') {
        assert.equal(typeof shape.text, 'string', where);
        assert.ok(Buffer.byteLength(shape.text) <= 256 && Number.isInteger(shape.size) && shape.size >= 6, `${where}: ${JSON.stringify(shape)}`);
        assert.ok(shape.width === undefined || (shape.width > 0 && shape.width <= 480), `${where}: ${JSON.stringify(shape)}`);
      } else {
        assert.ok(shape.width > 0 && shape.height > 0 && shape.width <= 480 && shape.height <= 480, `${where}: ${JSON.stringify(shape)}`);
        if (shape.shape === 'picture') picture(shape.picture);
      }
    }
  };
  bytes(page.title, 64, 'title');
  bytes(page.subtitle, 64, 'subtitle');
  bytes(page.help, 256, 'help');
  bytes(page.car?.text, 64, 'the text of the car');
  if (page.background && page.background !== 'dark') picture(page.background);
  if (page.car) assert.ok(page.car.carId && Number.isInteger(page.car.colour), JSON.stringify(page.car));
  for (const item of page.items ?? []) {
    bytes(item.text, item.kind === 'label' ? 1000 : 256, item.id);
    for (const words of [item.value, item.help, ...(item.options ?? []), ...(item.head ?? []), ...(item.rows ?? []).flat()]) if (typeof words === 'string') bytes(words, 256, item.id);
    for (const card of item.cards ?? []) { bytes(card.title, 64, card.id); bytes(card.help, 256, card.id); }
    for (const place of item.places ?? []) { bytes(place.label, 64, place.id); bytes(place.help, 256, place.id); }
    if (item.kind === 'slider') {
      assert.ok(Number.isFinite(item.min) && Number.isFinite(item.max) && item.min < item.max, `${item.id}: bad min/max`);
      const parts = (item.max - item.min) / item.step;
      assert.ok(Number.isFinite(item.step) && item.step > 0 && parts >= 1 && parts <= 10000, `${item.id}: bad step ${item.step}`);
      assert.ok(item.value >= item.min && item.value <= item.max, `${item.id}: value ${item.value} outside [${item.min}, ${item.max}]`);
      bytes(item.unit, 16, `${item.id}.unit`);
    }
    if (item.kind !== 'map') continue;
    picture(item.picture);
    shapes(item.draw ?? [], 64, page.title);
    assert.ok(item.places.length >= 1 && item.places.length <= 32);
    assert.equal(new Set(item.places.map((place) => place.id)).size, item.places.length, 'places have ids of their own');
    if (item.chosen !== undefined) assert.ok(item.places.some((place) => place.id === item.chosen), `${page.title}: no place ${item.chosen}`);
    for (const place of item.places) {
      for (const side of ['x', 'y', 'width', 'height']) assert.ok(Number.isInteger(place[side]), `${place.id}: ${side} ${place[side]}`);
      assert.ok(place.x >= 0 && place.y >= 0 && place.x + place.width <= 480 && place.y + place.height <= 272, `${place.id} is off the screen`);
      shapes(place.draw ?? [], 16, place.id);
      if (place.picture) picture(place.picture);
    }
  }
}

function mergeDeep(dst, src) {
  for (const [key, value] of Object.entries(src)) {
    if (value === undefined) continue;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      if (dst[key] === null || typeof dst[key] !== 'object' || Array.isArray(dst[key])) dst[key] = {};
      mergeDeep(dst[key], value);
    } else {
      dst[key] = copy(value);
    }
  }
}

// A game with a garage of "model:colour" entries, at most `room` cars and two of a kind.
function newGame({ garage = ['integra_r_98:0'], save = {}, km = 1000, room = 100, current = '', language = '' } = {}) {
  const game = {
    garage: [...garage], save: copy(save), km, room, current, day: 5, money: 1e6, pages: [], notes: [], messages: [], handlers: {},
    race: null, track: null, setups: [], physics: null, appliedPhysics: null, physicsCalls: [], resetPhysicsCalls: 0, pushCalls: [],
    hud: {}, inRace: false, hudReady: false, coursesList: [], carSetupValue: null, telemetryValue: null,
    heldButtons: new Set(), keys: new Set(), throttle: 0, paint: 0, random: (from) => from,
    has: (id, colour) => game.garage.includes(`${id}:${colour}`),
    fire: (name, payload = {}) => {
      if (name === 'race_grid') {
        game.inRace = true;
        game.hudReady = false;
      } else if (name === 'race_go') {
        game.hudReady = true;
      } else if (name === 'race_end') {
        game.inRace = false;
        game.hudReady = false;
      }
      return game.handlers[name]?.(payload);
    },
    menu: () => game.fire('menu_open', { menuId: 'GTTopRoot' }),
    page: () => game.pages.at(-1),
    item: (id) => game.page().items.find((each) => each.id === id),
    map: () => game.page().items.find((each) => each.kind === 'map'),
    press: (place) => { const item = game.map(); assert.ok(item.places.some((each) => each.id === place), `no place ${place} to press`); item.onPress({ id: item.id, place }); },
    choose: (place) => { const item = game.map(); assert.ok(item.places.some((each) => each.id === place), `no place ${place} to choose`); item.chosen = place; item.onChoose?.({ id: item.id, place }); },
    words: () => JSON.stringify([game.page(), game.page().items]),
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
  const mergePhysics = (spec) => {
    if (!spec) return;
    if (!game.appliedPhysics) game.appliedPhysics = {};
    for (const [key, value] of Object.entries(spec)) {
      if (value === undefined) continue;
      if (key === 'cars' && Array.isArray(value)) {
        if (!game.appliedPhysics.cars) game.appliedPhysics.cars = [];
        for (const carSpec of value) {
          const idx = carSpec.car ?? 0;
          let entry = game.appliedPhysics.cars.find((each) => (each.car ?? 0) === idx);
          if (!entry) {
            entry = { car: idx };
            game.appliedPhysics.cars.push(entry);
          }
          mergeDeep(entry, carSpec);
        }
      } else {
        game.appliedPhysics[key] = copy(value);
      }
    }
    game.physics = game.appliedPhysics;
  };
  const isMockPaved = (courseId) => {
    const found = game.coursesList.find((each) => each.courseId === courseId);
    if (found) return found.surface === 'tarmac';
    const low = String(courseId ?? '').toLowerCase();
    return !['grandcanyon', 'tahiti_maze', 'nursnow', 'yosemite_dirt', 'smtsouth', 'icerace', '_dirt', '_snow'].some((tok) => low.includes(tok));
  };
  const acceptLaunch = (race) => {
    const paved = isMockPaved(race.courseId);
    const hasTyres = (setup) => setup != null && (setup.tyresFront != null || setup.tyresRear != null);
    if (!paved && hasTyres(race.playerSetup)) return no('invalid_setup');
    if (!paved && (race.opponents ?? []).some((opp) => hasTyres(opp.setup))) return no('invalid_setup');
    game.race = race;
    if (race.physics != null) mergePhysics(race.physics);
    return ok();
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
  const spec = (carId) => ok({ carId, name: language ? "Mitsubishi LANCER EVOLUTION IX GSR Rally Raid Car '05" : `Car ${carId}`, price: 20000, sellPrice: 5000, year: 1998, countryCode: game.country?.(carId) ?? 'JP', makerLabel: 'honda',
    tunerLabel: 'honda', category: 0, powerPs: 200, massKg: 1080, lengthMm: 4380, drivetrain: game.drivetrain?.(carId) ?? 'FF' });
  const checkHudBudget = () => {
    const total = Object.values(game.hud).reduce((sum, list) => sum + list.length, 0);
    assert.ok(total <= 32, `HUD shapes ${total} exceeds limit 32: ${JSON.stringify(Object.keys(game.hud))}`);
  };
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
      currentCar: () => ok({ carId: game.current, name: game.current, colour: game.current ? game.paint : 0 }), setup: (id, colour) => (game.has(id, colour) ? ok({}) : no('car_not_in_garage')),
      selectCar: (id, colour) => {
        const one = game.garage.find((each) => (colour == null ? each.startsWith(id + ':') : each === `${id}:${colour}`));
        if (!one) return no('car_not_in_garage');
        if (colour != null || game.current !== id) game.paint = Number(one.split(':')[1]);
        game.current = id;
        return ok();
      },
      setSetup: (id, colour, values) => { game.setups.push([id, colour, values]); return game.has(id, colour) ? ok() : no('car_not_in_garage'); } },
    'gtts:gameplay': { car: () => (game.track ? ok({ carId: game.track, speedKmh: game.speed ?? 0 }) : no('not_in_race')), courses: () => ok(game.coursesList), race: () => ok({ phase: 'racing', timeMs: game.clock, laps: game.race?.laps ?? 0 }),
      launchRace: acceptLaunch, launchChallenge: acceptLaunch },
    'gtts:hud': {
      show: (id, shapes) => { game.hud[id] = shapes; checkHudBudget(); return ok(); },
      hide: (id) => { delete game.hud[id]; return ok(); },
      message: (text) => {
        if (game.inRace && !game.hudReady) return no('unavailable');
        game.messages.push(text);
        return ok();
      },
    },
    'gtts:input': { held: (btn) => game.heldButtons.has(btn), key: (k) => game.keys.has(k), axis: (name) => (name === 'throttle' ? game.throttle : 0), vibrate: () => ok() },
    'gtts:save': { getObject: (key) => (game.save[key] ? ok(copy(game.save[key])) : no('not_found')), setObject: (key, value) => { game.save[key] = copy(value); return ok(); } },
    'gtts:ui': { openPage: (page) => { checkPage(page); page.id = 'page' + ++count; game.pages.push(page); return ok(page.id); }, closePage: close,
      updatePage: (id, changes) => {
        const page = game.pages.find((each) => each.id === id);
        if (!page) return no('unknown_page');
        const { items = [], ...rest } = changes;
        Object.assign(page, rest);
        for (const item of items) Object.assign(page.items.find((each) => each.id === item.id) ?? assert.fail(`no item ${item.id}`), item);
        checkPage(page);
        return ok();
      },
      ask: (question) => { bytes(question.title, 64, 'question'); bytes(question.text, 256, 'question'); game.question = question; return ok(); }, notify: (words) => { bytes(words, 256, 'note'); game.notes.push(words); return ok(); },
      text: (key, values = []) => {
        assert.ok(texts[key] !== undefined, `no text ${key}`);
        return language ? textsOf(language)[key].replace(/\{(\d)\}/g, (all, n) => values[n - 1] ?? all) : [key, ...values].join('|');
      }, registerMenuTile: () => ok() },
    'gtts:events': { on: (name, handler) => { game.handlers[name] = handler; } },
    'gtts:physics': {
      push: (...args) => { game.pushCalls.push(args); return ok(); },
      resetPhysics: () => { game.appliedPhysics = null; game.physics = null; game.resetPhysicsCalls += 1; return ok(); },
      setPhysics: (spec) => { mergePhysics(spec); game.physicsCalls.push(copy(spec)); return ok(); },
      carSetup: (carIndex = 0) => {
        if (!game.carSetupValue) return no('unavailable');
        const out = copy(game.carSetupValue);
        const applied = game.appliedPhysics?.cars?.find((each) => (each.car ?? 0) === carIndex);
        if (applied) {
          for (const axle of ['front', 'rear']) {
            if (out.tyres?.[axle]) {
              const baseG = applied.tyres?.[axle]?.grip ?? out.tyres[axle].grip ?? 1.0;
              out.tyres[axle].grip = baseG * (applied.grip ?? 1.0);
            }
            if (out.suspension?.[axle] && applied.suspension?.[axle]) {
              for (const k of ['spring', 'rideHeight', 'antiRoll', 'dampingRatio', 'camber', 'toe', 'travelBump']) {
                if (applied.suspension[axle][k] !== undefined) out.suspension[axle][k] = applied.suspension[axle][k];
              }
            }
          }
        }
        return ok(out);
      },
      telemetry: () => (game.telemetryValue ? ok(copy(game.telemetryValue)) : no('unavailable')),
    },
    'gtts:time': { formatCredits: (n) => `${n} Cr`, random: (from, to) => game.random(from, to), randomSeed: () => {} },
  };
  return game;
}

// The bundle with its library calls going to `game`; `more` names functions of it to hand out as well.
async function start(game) {
  let source = readFileSync(join(root, 'scripts/main.ts'), 'utf8').replace(/^import type .*$/gm, '')
    .replace(/^import \{([^}]*)\} from "(gtts:\w+)";$/gm, (all, names, mod) => names.split(',').map((name) => name.trim())
      .map((name) => `const ${name} = globalThis.game.gtts["${mod}"]?.${name} ?? (() => ({ ok: true, value: null }));`).join(' '));
  source += '\nexport { startChampionshipSeries, launchNextChampionshipRound, launchSingleRound, findEventById, getAllStaticEvents, openTuningShopPage, openProSetupPage, composeCarPhysics, getCarTune, evaluateCarPerf, performOilChange, buyOrTogglePart, sellCurrentCarWithValue, chooseColour, openEventPage, openProfilePage, openUsedCarsPage, openHallPage, openMapPage, openSettingsPage, openActiveChampPage, getWeeklyBounties, placeWantedRequest, resolveRoundCourse, resetCourseCache, isCoursePaved, enduranceWearGrip, enduranceSnapshot, telemOneDec, defaultProSetup, WANTED_PRESETS, TUNING_PARTS };\nexport const state = () => careerState;\nexport const wanted = () => wantedState;\n';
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
  assert.match(game.page().title, /^rouletteTitle/);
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
  assert.match(next.page().title, /^rouletteTitle/);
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
  assert.deepEqual([game.page().car.carId, game.page().car.colour], ['integra_r_98', 2]);
  game.press('which');
  assert.match(game.words(), /Colour 0.*Colour 2/);
  game.press('c0');
  assert.deepEqual([game.page().car.colour, game.paint, game.save.career_v1.colourDriven.integra_r_98], [0, 0, 0]);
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

test('every event has a page that GT Beyond takes, however many races it has', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  for (const ev of mod.getAllStaticEvents().concat(mod.getWeeklyBounties())) {
    mod.openEventPage(ev);
    if (ev.rounds.length > 1) game.press('single');
    for (let i = 0; i < ev.rounds.length; i++) game.choose(`r${i}`);
    for (let i = ev.rounds.length - 1; i >= 0; i--) game.choose(`r${i}`);
    if (game.map().places.some((place) => place.id === 'prize')) {
      game.press('prize');
      if (ev.prizeMode === 'roulette') { game.page().items[0].onPress({ carId: ev.roulette[0] }); game.press('back'); game.gtts['gtts:ui'].closePage(); } else { game.press('info'); game.gtts['gtts:ui'].closePage(); game.press('back'); }
    }
    game.press('exit');
    assert.equal(game.pages.length, 0, ev.id);
  }
});

test('a race is started from its course, a championship from its button', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  const ev = easy(mod, prizeEvent(mod));
  mod.openEventPage(ev);
  game.press('r1');
  assert.equal(game.race.courseId, ev.rounds[1].course);
  game.drive({ finished: true, position: 2 });
  mod.openEventPage(ev);
  assert.match(JSON.stringify(game.map().draw), /cup_silver/);
  game.press('series');
  assert.equal(game.race.courseId, ev.rounds[0].course);
  game.drive({ finished: true });
  mod.openEventPage(ev);
  assert.ok(game.map().places.some((place) => place.id === 'resume'));
});

test('a car that may not enter is told why, and no race starts', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  mod.openEventPage(mod.getAllStaticEvents().find((ev) => ev.id === 'beg_kei'));
  game.press('r0');
  assert.equal(game.race, null);
  assert.equal(game.question.title, 'evRefused');
});

test('the notebook shows what is won, and its halls scroll to the last and back', async () => {
  const probe = await start(newGame());
  const [first] = probe.getAllStaticEvents();
  const game = newGame({ save: { career_v1: oldCareer({ eventWins: { [first.id]: 1 }, prizeVault: ['s2000_99'] }) } });
  const mod = await start(game);
  mod.openProfilePage();
  assert.match(game.words(), /"1\/\d+"/);
  game.press('halls');
  const seen = new Set();
  for (let i = 0; i < 20; i++) { // down, one hall at a time
    const halls = game.map().places.filter((place) => place.id !== 'exit').map((place) => place.id);
    halls.forEach((hall) => seen.add(hall));
    game.choose(halls[Math.min(halls.indexOf(game.map().chosen) + 1, halls.length - 1)]);
  }
  assert.equal(seen.size, 13);
  assert.equal(game.map().chosen, game.map().places.at(-1).id);
  for (let i = 0; i < 20; i++) {
    const halls = game.map().places.filter((place) => place.id !== 'exit').map((place) => place.id);
    game.choose(halls[Math.max(halls.indexOf(game.map().chosen) - 1, 0)]);
  }
  assert.equal(game.map().chosen, 'beginner');
  game.press('beginner');
  assert.equal(game.page().items[0].kind, 'cards');
  game.gtts['gtts:ui'].closePage();
  game.press('exit');
  game.press('cars');
  game.page().items[0].onPress({ carId: 's2000_99' });
  assert.equal(game.page().car.carId, 's2000_99');
});

test('a used car is looked at and bought, and is gone from the lot', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  mod.openUsedCarsPage();
  const group = game.page().items.find((item) => item.kind === 'cars');
  const bought = group.cars[0];
  const before = game.garage.length;
  group.onPress({ carId: bought });
  assert.equal(game.page().car.carId, bought);
  game.press('info');
  game.gtts['gtts:ui'].closePage();
  game.press('buy');
  assert.equal(game.garage.length, before);
  game.question.onAnswer({ button: 0 });
  assert.equal(game.garage.length, before + 1);
  assert.equal(game.pages.length, 1);
  assert.ok(!game.page().items.some((item) => item.kind === 'cars' && item.cars.includes(bought)));
  game.item('order').onPress();
  game.page().items[0].onPress();
  assert.ok(game.item('order') ?? game.item('wanted'));
  const left = game.garage.length;
  game.item('sell').onPress();
  game.question.onAnswer({ button: 0 });
  assert.equal(game.garage.length, left - 1);
});

test('the Tuning Shop: every field opens, a part is asked for before it is paid, back closes the list first', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  mod.openTuningShopPage();
  const seen = new Set();
  for (let i = 0; i < 16; i++) {
    game.choose(`f${i}`);
    seen.add(`f${i}`);
    game.press(`f${i}`);
    assert.ok(game.map().places.length >= 1 && game.map().places.every((place) => /^c\d+$/.test(place.id)));
    game.page().onBack();
    assert.equal(game.map().chosen, `f${i}`);
  }
  assert.equal(seen.size, 16);
  for (let i = 15; i >= 0; i--) if (game.map().places.some((place) => place.id === `f${i}`)) game.choose(`f${i}`);
  game.press('f1');
  const money = game.money;
  game.press('c1');
  assert.equal(game.money, money, 'asked first');
  game.question.onAnswer({ button: 0 });
  assert.ok(game.money < money);
  assert.equal(mod.getCarTune('integra_r_98').exhaust, 1);
  const paid = game.money;
  game.press('f1');
  game.press('c0');
  assert.deepEqual([mod.getCarTune('integra_r_98').exhaust, game.money], [0, paid]);
  game.press('f1');
  game.press('c1');
  assert.deepEqual([mod.getCarTune('integra_r_98').exhaust, game.money], [1, paid], 'an owned part goes on free');
  game.page().onBack();
  assert.equal(game.pages.length, 0);
});

test('all eight languages have every text, with the same values in it', () => {
  const values = (words) => (words.match(/\{\d\}/g) ?? []).sort().join();
  for (const language of LANGUAGES) {
    const own = textsOf(language);
    assert.deepEqual(Object.keys(own), Object.keys(texts), language);
    for (const [key, words] of Object.entries(own)) assert.equal(values(words), values(texts[key]), `${language}: ${key}`);
  }
});

for (const language of LANGUAGES) {
  test(`every page keeps to the limits of GT Beyond: ${language}`, async () => {
    const game = newGame({ language, garage: ['integra_r_98:0', 'integra_r_98:2'], save: { career_v1: oldCareer({ vouchersWanted: 0 }) }, current: 'integra_r_98' });
    const mod = await start(game);
    const close = () => { while (game.pages.length > 0) game.gtts['gtts:ui'].closePage(); };
    mod.openMapPage();
    for (const place of game.map().places) { mod.openHallPage(place.id); game.gtts['gtts:ui'].closePage(); }
    close();
    for (const ev of mod.getAllStaticEvents().concat(mod.getWeeklyBounties())) {
      mod.openEventPage(ev);
      if (game.map().places.some((place) => place.id === 'start')) game.press('start'); else game.press('r0');
      game.race = null;
      close();
      mod.openEventPage(ev);
      if (game.map().places.some((place) => place.id === 'prize')) game.press('prize');
      close();
    }
    mod.openProfilePage();
    game.press('halls');
    close();
    mod.openSettingsPage();
    close();
    mod.openUsedCarsPage();
    game.item('sell').onPress();
    game.item('order').onPress();
    for (const item of [...game.page().items]) assert.ok(item.text);
    game.page().items[0].onPress();
    game.page().items.find((item) => item.kind === 'cars').onPress({ carId: game.page().items.find((item) => item.kind === 'cars').cars[0] });
    game.press('buy');
    game.press('info');
    close();
    mod.openTuningShopPage();
    for (let i = 0; i < 16; i++) {
      game.choose(game.map().places.some((place) => place.id === `f${i}`) ? `f${i}` : game.map().places[0].id);
      if (!game.map().places.some((place) => place.id === `f${i}`)) continue;
      game.press(`f${i}`);
      game.press('c' + (game.map().places.filter((place) => place.id.startsWith('c')).length - 1));
      game.question?.onAnswer?.({ button: 0 });
      game.question = null;
      if (game.map().places.some((place) => place.id === 'c0')) game.page().onBack();
    }
    close();
    mod.openProSetupPage('integra_r_98');
    close();
    const cup = easy(mod, prizeEvent(mod));
    mod.startChampionshipSeries(cup, failed);
    game.drive({ finished: true });
    mod.openActiveChampPage();
    game.item('abandon').onPress();
    close();
    win(game, mod, easy(mod, rouletteEvent(mod)));
    spin(game);
  });
}

// =========================================================================
// 0.4.0 TESTS (GT Beyond 0.7.0 / GTTS 1.8.0)
// =========================================================================

const sampleTelemetry = (more = {}) => ({
  step: 10, stepSeconds: 0.016683, velocity: [0, 0, -40], speed: 40, yawRate: 0, roll: 0, pitch: 0,
  gLong: 0.4, gLat: -0.6, gUp: 0, throttle: 0.9, brake: 0, handBrake: 0, steering: 2.5, gear: 4,
  rpm: 6800, engineTorque: 240, clutch: 1, fuel: 60, mass: 1180,
  wheels: Array.from({ length: 4 }, () => ({
    slipRatio: 0.08, slipAngle: 5.5, wheelLoad: 3800, forceLong: 900, forceLat: 1100,
    grip: 4200, used: 0.82, spin: 120, driveTorque: 120, brakeTorque: 0,
    compression: 0.02, compressionSpeed: 0, springForce: 1500, damperForce: 100,
    camber: -1.5, steering: 2.0, dirt: 0, surface: 'tarmac', onGround: true,
  })),
  diffRear: { locked: false, lockTorque: 0, left: 60, right: 60 },
  ...more,
});

test('0.4.0 save migration backfills new settings defaults without erasing old values', async () => {
  const game = newGame({ save: { career_v1: oldCareer({ settings: { nerfVanillaPayouts: false, nosButton: 2, enableAtmosphere: false, showNosHud: false } }) } });
  const mod = await start(game);
  const s = mod.state().settings;
  assert.deepEqual(
    [s.nerfVanillaPayouts, s.nosButton, s.enableAtmosphere, s.showNosHud, s.replaySafeMode, s.physicsSteps, s.showTelemetryHud, s.enableEnduranceSim, s.pitButton],
    [false, 2, false, false, false, 1, false, true, 1]
  );
  assert.equal(game.save.career_v1.settings.pitButton, 1);
});

test('0.4.0 composeCarPhysics guards driven axles, viscous centre diff, spring/dampingRatio, travelBump, curves, and Magic Formula', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  const tune = mod.getCarTune('integra_r_98');
  tune.suspension = 2;
  tune.tire = 'R2';
  tune.proSetup = {
    ...mod.defaultProSetup(),
    tyreModel: 'magic',
    frontSpringMult: 1.5,
    rearSpringMult: 1.2,
    frontDampingRatio: 0.8,
    rearDampingRatio: 0.75,
    frontRideHeightMm: -40,
    rearRideHeightMm: -10,
    frontCamber: -3.5,
    rearCamber: -2.0,
    frontToe: 0.2,
    rearToe: -0.1,
    lsdPreload: 60,
    lsdAccel: 45,
    lsdDecel: 25,
    centreTorqueSplit: 35,
  };
  const perf = mod.evaluateCarPerf('integra_r_98');
  // FWD car with viscous centre absent: only front diff emitted, never rear or centre torqueSplit!
  const fwdBase = {
    car: 0,
    tyres: { front: { grip: 1.0 }, rear: { grip: 1.0 } },
    suspension: {
      front: { spring: 25000, antiRoll: 12000, rideHeight: 0.08, travelBump: 0.05 },
      rear: { spring: 20000, antiRoll: 8000, rideHeight: 0.11, travelBump: 0.05 },
    },
    differential: { front: { preload: 0, accel: 0, decel: 0 }, centre: { coupling: 200 } },
  };
  const out = mod.composeCarPhysics(perf, tune, fwdBase, 1.0, 0.9, 0.95);
  assert.ok(out != null);
  assert.ok(out.tyres.front.model.kind === 'magic');
  assert.ok(out.tyres.front.grip < out.tyres.rear.grip);
  assert.ok(out.tyres.front.model.lat.b >= 0.1 && out.tyres.front.model.lat.d <= 5.0);
  // Never sends both spring and frequency or dampers and dampingRatio
  assert.equal(out.suspension.front.frequency, undefined);
  assert.equal(out.suspension.front.damperBump, undefined);
  assert.equal(out.suspension.front.dampingRatio, 0.8);
  // rideHeight clamped >= 0.03 and travelBump clamped < rideHeight
  assert.ok(out.suspension.front.rideHeight >= 0.03);
  assert.ok(out.suspension.front.travelBump < out.suspension.front.rideHeight);
  // FWD gets front LSD only, no rear LSD, no torqueSplit on viscous centre diff
  assert.ok(out.differential.front != null);
  assert.equal(out.differential.rear, undefined);
  assert.equal(out.differential.centre, undefined);

  // Smooth curve bounds check
  tune.proSetup.tyreModel = 'smooth';
  const rwdBase = {
    car: 0,
    tyres: { front: { grip: 1.0 }, rear: { grip: 1.0 } },
    differential: { rear: { preload: 0, accel: 0, decel: 0 }, centre: { torqueSplit: 0.4 } },
  };
  const out2 = mod.composeCarPhysics(perf, tune, rwdBase, 1.0, 1.0, 1.0);
  assert.ok(out2.tyres.front.road.limit.length >= 2 && out2.tyres.front.road.limit.length <= 32);
  assert.equal(out2.differential.front, undefined);
  assert.ok(out2.differential.rear != null);
  assert.equal(out2.differential.centre.torqueSplit, 0.35);
});

test('0.4.0 replaySafeMode skips all setPhysics() calls while telemetry HUD still renders', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  game.telemetryValue = sampleTelemetry();
  const mod = await start(game);
  mod.state().settings.replaySafeMode = true;
  mod.state().settings.showTelemetryHud = true;
  const tune = mod.getCarTune('integra_r_98');
  tune.exhaust = 3;
  tune.nos = true;
  const ev = easy(mod, mod.findEventById('end_gv300'));
  mod.launchSingleRound(ev, 0, failed);
  assert.equal(game.race.physics, undefined, 'launchRace receives no physics in replaySafeMode');
  game.track = 'integra_r_98';
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  game.fire('frame', { place: 'race', deltaMs: 120 });
  assert.equal(game.physicsCalls.length, 0, 'zero setPhysics calls in replaySafeMode');
  assert.equal(mod.enduranceSnapshot().active, false, 'endurance sim skipped in replaySafeMode');
  assert.ok(game.hud.gtbc_telemetry != null && game.hud.gtbc_telemetry.length === 9, 'telemetry HUD still works');
  assert.ok(game.messages.some((m) => m.includes('replaySafeMsg')));
});

test('0.4.0 endurance wear/grip curve, virtual fuel limp mode, S/F pit stop, and 32-shape HUD budget', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  game.telemetryValue = sampleTelemetry();
  const mod = await start(game);
  mod.state().settings.showTelemetryHud = true;
  const tune = mod.getCarTune('integra_r_98');
  tune.nos = true;
  tune.tire = 'R3';

  // Verify piecewise grip curve
  assert.equal(mod.enduranceWearGrip(100, 85), 1.0);
  assert.equal(mod.enduranceWearGrip(70, 85), 1.0);
  assert.ok(Math.abs(mod.enduranceWearGrip(30, 85) - 0.84) < 0.001);
  assert.ok(Math.abs(mod.enduranceWearGrip(0, 85) - 0.58) < 0.001);

  const ev = easy(mod, mod.findEventById('end_nurb24h'));
  mod.launchSingleRound(ev, 0, failed);
  game.track = 'integra_r_98';
  game.clock = 0;
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  assert.equal(mod.enduranceSnapshot().active, true);

  // Run enough ticks (~220s at ~0.32 L/s) to wear tyres and burn through the 60L virtual tank (fuelRate=2.0).
  for (let i = 0; i < 2200; i++) {
    game.clock += 100;
    game.fire('frame', { place: 'race', deltaMs: 100 });
  }
  const mid = mod.enduranceSnapshot();
  assert.ok(mid.wear[0] < 95, `expected wear < 95, got ${mid.wear[0]}`);
  assert.equal(mid.fuelL, 0, 'tank should hit empty limp mode');
  assert.ok(game.messages.some((m) => m.includes('endLowFuelMsg')));
  assert.ok(game.physics.cars[0].power < 0.4, `expected limp mode power, got ${game.physics.cars[0].power}`);

  // All 3 HUDs active simultaneously must stay <= 32 shapes!
  const totalShapes = Object.values(game.hud).reduce((sum, list) => sum + list.length, 0);
  assert.ok(totalShapes > 0 && totalShapes <= 32, `total HUD shapes=${totalShapes}`);
  assert.ok(game.hud.gtbc_nos && game.hud.gtbc_endurance && game.hud.gtbc_telemetry);

  // Request pit stop via default TRIANGLE button, cross S/F via lap event, complete servicing.
  game.heldButtons.add('triangle');
  game.fire('frame', { place: 'race', deltaMs: 50 });
  game.heldButtons.delete('triangle');
  assert.equal(mod.enduranceSnapshot().pitPhase, 'requested');
  game.fire('lap', { car: 0, lap: 2, timeMs: 120000, best: false, valid: true, replay: false });
  assert.equal(mod.enduranceSnapshot().pitPhase, 'servicing');
  for (let i = 0; i < 120; i++) {
    game.fire('frame', { place: 'race', deltaMs: 100 });
    if (mod.enduranceSnapshot().pitPhase === 'racing') break;
  }
  const after = mod.enduranceSnapshot();
  assert.equal(after.pitPhase, 'racing');
  assert.equal(after.wear[0], 100);
  assert.equal(after.fuelL, after.fuelCapL);
  assert.ok(game.messages.some((m) => m.includes('pitDoneMsg')));
});

test('0.4.0 resolveRoundCourse supports custom .gttrack futureCourse and gates timeOfDay safely', async () => {
  const game = newGame({ save: { career_v1: oldCareer() } });
  game.coursesList = [
    { courseId: 'tsukuba_ps2', name: 'Tsukuba', reverse: false, lengthMetres: 2045, surface: 'tarmac', timesOfDay: [] },
    { courseId: 'mod_night_loop', name: 'Night Loop', reverse: false, lengthMetres: 4500, surface: 'tarmac', timesOfDay: [{ id: 'dusk', name: 'Dusk' }, { id: 'night', name: 'Night' }] },
  ];
  const mod = await start(game);
  mod.resetCourseCache();
  assert.deepEqual(mod.resolveRoundCourse({ id: 'a', course: 'tsukuba_ps2', laps: 3, timeOfDay: 'night' }), { courseId: 'tsukuba_ps2', timeOfDay: undefined });
  assert.deepEqual(mod.resolveRoundCourse({ id: 'b', course: 'tsukuba_ps2', futureCourse: 'missing_track', laps: 3, timeOfDay: 'night' }), { courseId: 'tsukuba_ps2', timeOfDay: undefined });
  assert.deepEqual(mod.resolveRoundCourse({ id: 'c', course: 'tsukuba_ps2', futureCourse: 'mod_night_loop', laps: 3, timeOfDay: 'night' }), { courseId: 'mod_night_loop', timeOfDay: 'night' });
  assert.deepEqual(mod.resolveRoundCourse({ id: 'd', course: 'tsukuba_ps2', futureCourse: 'mod_night_loop', laps: 3, timeOfDay: 'noon' }), { courseId: 'mod_night_loop', timeOfDay: undefined });
});

test('0.4.0 pit stop restores stock power and fresh tyre grip while preserving stepsPerFrame', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  game.carSetupValue = { car: 0, tyres: { front: { grip: 1.0 }, rear: { grip: 1.0 } } };
  game.telemetryValue = sampleTelemetry({ speed: 45, fuel: 40 });
  const mod = await start(game);
  mod.state().settings.physicsSteps = 2;
  const ev = easy(mod, mod.findEventById('end_nurb24h'));
  mod.launchSingleRound(ev, 0, failed);
  game.track = 'integra_r_98';
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  const resetsAfterGrid = game.resetPhysicsCalls;
  assert.equal(game.appliedPhysics.stepsPerFrame, 2);

  for (let i = 0; i < 1600; i++) {
    game.clock += 100;
    game.fire('frame', { place: 'race', deltaMs: 100 });
  }
  assert.equal(mod.enduranceSnapshot().fuelL, 0);
  assert.ok(game.appliedPhysics.cars[0].power < 0.35, `expected limp power, got ${game.appliedPhysics.cars[0].power}`);
  assert.ok(game.appliedPhysics.cars[0].tyres.front.grip < 0.99, `expected worn front grip, got ${game.appliedPhysics.cars[0].tyres.front.grip}`);

  game.heldButtons.add('triangle');
  game.fire('frame', { place: 'race', deltaMs: 50 });
  game.heldButtons.delete('triangle');
  game.fire('lap', { car: 0, lap: 2, timeMs: 120000, best: false, valid: true, replay: false });
  for (let i = 0; i < 120; i++) {
    game.fire('frame', { place: 'race', deltaMs: 100 });
    if (mod.enduranceSnapshot().pitPhase === 'racing') break;
  }
  assert.equal(mod.enduranceSnapshot().pitPhase, 'racing');
  assert.equal(game.appliedPhysics.cars[0].power, 1.0, 'stock power must return to 1.0 after pit stop');
  assert.ok(Math.abs(game.appliedPhysics.cars[0].tyres.front.grip - 1.0) < 0.06, 'front tyre grip must return to fresh baseline');
  assert.ok(Math.abs(game.appliedPhysics.cars[0].tyres.rear.grip - 1.0) < 0.06, 'rear tyre grip must return to fresh baseline');
  assert.equal(game.appliedPhysics.stepsPerFrame, 2, 'stepsPerFrame must stay intact mid-race');
  assert.equal(game.resetPhysicsCalls, resetsAfterGrid, 'must not call resetPhysics mid-race');
});

test('0.4.0 first run avoids double grip and race restart does not compound springs, height, or wear', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  game.carSetupValue = {
    car: 0,
    tyres: { front: { grip: 1.0 }, rear: { grip: 1.0 } },
    suspension: {
      front: { spring: 20000, antiRoll: 10000, rideHeight: 0.12, travelBump: 0.05 },
      rear: { spring: 18000, antiRoll: 9000, rideHeight: 0.12, travelBump: 0.05 },
    },
  };
  game.telemetryValue = sampleTelemetry({ speed: 50, fuel: 60 });
  const mod = await start(game);
  const tune = mod.getCarTune('integra_r_98');
  tune.suspension = 2;
  const perf = mod.evaluateCarPerf('integra_r_98');
  assert.ok(perf.gripMult > 1.05, 'suspension=2 should boost gripMult');

  const ev = easy(mod, mod.findEventById('end_nurb24h'));
  mod.launchSingleRound(ev, 0, failed);
  game.track = 'integra_r_98';
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  const firstCar = copy(game.appliedPhysics.cars[0]);
  assert.ok(Math.abs(firstCar.suspension.front.spring - 26000) < 1, `expected 26000 spring, got ${firstCar.suspension.front.spring}`);
  assert.ok(Math.abs(firstCar.suspension.front.rideHeight - 0.10) < 0.001, `expected 0.10m rideHeight, got ${firstCar.suspension.front.rideHeight}`);

  // Drive to wear tyres and trigger dynamic update, checking effective grip is NOT perf.gripMult^2.
  for (let i = 0; i < 60; i++) {
    game.fire('frame', { place: 'race', deltaMs: 100 });
  }
  const dynCar = game.appliedPhysics.cars[0];
  assert.ok(dynCar.tyres.front.grip <= 1.01, `base tyre grip must not have perf.gripMult squared, got ${dynCar.tyres.front.grip}`);

  // Pause -> Restart fires race_grid again without race_end.
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  const restartCar = game.appliedPhysics.cars[0];
  assert.ok(Math.abs(restartCar.suspension.front.spring - firstCar.suspension.front.spring) < 1, 'spring must not compound on restart');
  assert.ok(Math.abs(restartCar.suspension.front.rideHeight - firstCar.suspension.front.rideHeight) < 0.001, 'rideHeight must not compound on restart');
  assert.ok(Math.abs(restartCar.suspension.front.antiRoll - firstCar.suspension.front.antiRoll) < 1, 'antiRoll must not compound on restart');
  assert.equal(restartCar.tyres?.front?.grip, undefined, 'worn tyre grip must be cleared on restart');
});

test('0.4.0 dirt and snow events omit tyre setup fields while tarmac rally keeps them', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  const cases = [
    ['ral_gravel', 0, false],
    ['ral_snow', 2, false],
    ['om_mitsu_evo', 3, false],
    ['om_subaru', 2, false],
    ['om_audi_quattro', 1, false],
    ['ral_70s', 2, true],
  ];
  for (const [id, roundIdx, expectPaved] of cases) {
    const ev = easy(mod, mod.findEventById(id));
    mod.launchSingleRound(ev, roundIdx, failed);
    if (expectPaved) {
      assert.ok(game.race.playerSetup.tyresFront != null, `${id} Rd ${roundIdx + 1} should send player tyres`);
      assert.ok(game.race.opponents.every((opp) => opp.setup?.tyresFront != null), `${id} Rd ${roundIdx + 1} should send opponent tyres`);
    } else {
      assert.equal(game.race.playerSetup.tyresFront, undefined, `${id} Rd ${roundIdx + 1} must omit player tyresFront`);
      assert.equal(game.race.playerSetup.tyresRear, undefined, `${id} Rd ${roundIdx + 1} must omit player tyresRear`);
      assert.ok(game.race.opponents.every((opp) => opp.setup === undefined), `${id} Rd ${roundIdx + 1} must omit opponent setup tyres`);
    }
  }
});

test('0.4.0 pause, post-finish cooldown, final-lap pit guard, and replay preserve endurance state cleanly', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  game.telemetryValue = sampleTelemetry({ speed: 45, fuel: 60 });
  const mod = await start(game);
  mod.getCarTune('integra_r_98').nos = true;
  const ev = easy(mod, mod.findEventById('end_nurb24h'));
  mod.launchSingleRound(ev, 0, failed);
  game.track = 'integra_r_98';
  game.speed = 120;
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  for (let i = 0; i < 20; i++) game.fire('frame', { place: 'race', deltaMs: 100 });
  const beforePause = mod.enduranceSnapshot();

  // Pause freezes endurance wear, fuel burn, pit button, and NOS push.
  game.fire('race_pause', { paused: true });
  game.heldButtons.add('triangle');
  game.heldButtons.add('select');
  game.throttle = 1.0;
  const pushesBefore = game.pushCalls.length;
  for (let i = 0; i < 30; i++) game.fire('frame', { place: 'race', deltaMs: 100 });
  const duringPause = mod.enduranceSnapshot();
  assert.equal(duringPause.fuelL, beforePause.fuelL, 'fuel must freeze while paused');
  assert.deepEqual(duringPause.wear, beforePause.wear, 'wear must freeze while paused');
  assert.equal(duringPause.pitPhase, 'racing', 'pit button ignored while paused');
  assert.equal(game.pushCalls.length, pushesBefore, 'NOS push ignored while paused');
  game.heldButtons.delete('triangle');
  game.heldButtons.delete('select');
  game.fire('race_pause', { paused: false });

  // Request pit, then cross S/F on final lap (lap 6 of 6): servicing must NOT start.
  game.heldButtons.add('triangle');
  game.fire('frame', { place: 'race', deltaMs: 50 });
  game.heldButtons.delete('triangle');
  assert.equal(mod.enduranceSnapshot().pitPhase, 'requested');
  game.fire('lap', { car: 0, lap: 6, timeMs: 360000, best: false, valid: true, replay: false });
  assert.equal(mod.enduranceSnapshot().pitPhase, 'requested', 'final lap must not trigger pit servicing');

  // Crossing finish line stops raceLive so cooldown lap does not drain fuel or fire NOS.
  game.fire('race_finish', { car: 0, position: 1, timeMs: 360000, replay: false });
  const atFinish = mod.enduranceSnapshot();
  game.heldButtons.add('select');
  for (let i = 0; i < 30; i++) game.fire('frame', { place: 'race', deltaMs: 100 });
  assert.equal(mod.enduranceSnapshot().fuelL, atFinish.fuelL, 'cooldown lap must not burn fuel');
  assert.equal(game.pushCalls.length, pushesBefore, 'cooldown lap must not fire NOS');
  game.heldButtons.delete('select');

  // Viewing a replay before restarting hides HUDs but keeps endurance armed for next race_grid.
  game.fire('race_grid', { replay: true });
  assert.equal(game.hud.gtbc_endurance, undefined, 'replay hides endurance HUD');
  assert.equal(game.hud.gtbc_nos, undefined, 'replay hides NOS HUD');
  assert.equal(mod.enduranceSnapshot().active, false);
  game.fire('race_grid', { replay: false });
  game.fire('race_go', { replay: false });
  assert.equal(mod.enduranceSnapshot().active, true, 'endurance must re-arm after replay -> restart');
});

test('0.4.0 replaySafeMsg defers to race_go and fires for Pro Setup, stepsPerFrame, and armed endurance', async () => {
  const cases = [
    ['magic', (mod) => { mod.getCarTune('integra_r_98').proSetup.tyreModel = 'magic'; }, 'beg_sunday'],
    ['steps', (mod) => { mod.state().settings.physicsSteps = 2; }, 'beg_sunday'],
    ['endurance', () => {}, 'end_nurb24h'],
  ];
  for (const [label, setup, eventId] of cases) {
    const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
    const mod = await start(game);
    mod.state().settings.replaySafeMode = true;
    setup(mod);
    mod.launchSingleRound(easy(mod, mod.findEventById(eventId)), 0, failed);
    game.track = 'integra_r_98';
    game.fire('race_grid', { replay: false });
    assert.ok(!game.messages.some((m) => m.includes('replaySafeMsg')), `${label}: must not call message() on race_grid`);
    game.fire('race_go', { replay: false });
    assert.ok(game.messages.some((m) => m.includes('replaySafeMsg')), `${label}: must show replaySafeMsg on race_go`);
  }
});

test('0.4.0 telemOneDec formats cleanly without float noise and smooth curves guard missing car curves', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98' });
  const mod = await start(game);
  assert.equal(mod.telemOneDec(-1.24), '-1.2');
  assert.equal(mod.telemOneDec(1.0), '1.0');
  assert.equal(mod.telemOneDec(0.0), '0.0');
  assert.equal(mod.telemOneDec(-0.01), '0.0');
  assert.equal(mod.telemOneDec(Number.NaN), '0.0');

  // Smooth curve guards: only emit curves exposed by base.tyres.*.road when road is present.
  const tune = mod.getCarTune('integra_r_98');
  tune.suspension = 2;
  tune.proSetup.tyreModel = 'smooth';
  tune.proSetup.frontDampingRatio = 0.1;
  const perf = mod.evaluateCarPerf('integra_r_98');
  assert.equal(perf.isStock, false, 'custom Pro Setup must mark car non-stock');
  const partialBase = {
    car: 0,
    tyres: {
      front: { grip: 1.0, road: { limit: [[0, 1], [1, 1]] } },
      rear: { grip: 1.0, road: {} },
    },
    suspension: { front: { spring: 20000 } },
  };
  const out = mod.composeCarPhysics(perf, tune, partialBase, 1.0, 1.0, 1.0, false);
  assert.ok(out.tyres.front.road.limit != null);
  assert.equal(out.tyres.front.road.slipLat, undefined);
  assert.equal(out.tyres.rear, undefined);
  assert.equal(out.suspension.front.dampingRatio, 0.1);
});

test('0.4.0 Pro Setup refreshes Tuning Shop, truncates UTF-8 subtitle safely, and Settings clash updates live', async () => {
  const game = newGame({ save: { career_v1: oldCareer() }, current: 'integra_r_98', language: 'fr' });
  const mod = await start(game);
  mod.openTuningShopPage();
  // Test UTF-8 byte-safe subtitle trimming with a car name < 60 UTF-16 chars but > 64 UTF-8 bytes.
  const origSpec = game.gtts['gtts:cars'].carSpec;
  game.gtts['gtts:cars'].carSpec = (carId) => {
    const res = origSpec(carId);
    return { ...res, value: { ...res.value, name: "Élan Spéciale Coupé Modèle Compétition Série Édition '09" } };
  };
  mod.openProSetupPage('integra_r_98', () => {});
  assert.ok(Buffer.byteLength(game.page().subtitle) <= 64, 'UTF-8 subtitle must fit 64 bytes');
  game.gtts['gtts:ui'].closePage();
  game.gtts['gtts:cars'].carSpec = origSpec;

  const findField = (key) => {
    const draw = game.map().draw;
    const labelIdx = draw.findIndex((s) => s.shape === 'text' && s.text === textsOf('fr')[key]);
    return labelIdx >= 0 ? draw[labelIdx + 1]?.text : '';
  };

  // Scroll Tuning Shop rows down so f15 is in view, then open Pro Setup via f15.
  for (const place of ['f3', 'f6', 'f9', 'f12', 'f15']) game.choose(place);
  game.press('f15');
  game.press('c0');
  game.item('pro_tyre_model').onChange({ index: 2 });
  game.gtts['gtts:ui'].closePage();
  assert.equal(findField('field_pro'), textsOf('fr').tyreModelMagic, 'Tuning Shop f15 must refresh on Pro Setup close');
  assert.equal(findField('field_all'), textsOf('fr').partsTuned, 'Tuning Shop f14 must refresh on Pro Setup close');

  // Reset button keeps refresh callback wired when closed afterwards.
  game.press('f15');
  game.press('c0');
  game.item('pro_reset').onPress();
  game.gtts['gtts:ui'].closePage();
  assert.equal(findField('field_pro'), textsOf('fr').partStock, 'Tuning Shop f15 must refresh after pro_reset + close');
  assert.equal(findField('field_all'), textsOf('fr').partStock, 'Tuning Shop f14 must refresh after pro_reset + close');

  // Settings clash help text updates live when buttons match or differ.
  mod.openSettingsPage();
  assert.equal(game.item('set_pit_btn').help, textsOf('fr').setPitBtnHelp);
  game.item('set_pit_btn').onChange({ index: 0 });
  assert.equal(game.item('set_pit_btn').help, textsOf('fr').setPitBtnClash);
  game.item('set_nos_btn').onChange({ index: 2 });
  assert.equal(game.item('set_pit_btn').help, textsOf('fr').setPitBtnHelp);
});

