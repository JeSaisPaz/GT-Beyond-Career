# GT Beyond Career

A new career for **[GT Beyond](https://github.com/JeSaisPaz/GT-PSP-Decomp)**, the PC version of Gran Turismo PSP (`UCES01245 v2.00`), with the events of GT3 to GT6. It needs GT Beyond 0.7.0 (GTTS 1.8). It is in the eight languages of the game; the event cards are in English.

## What is in it

The mod puts four tiles on the main menu.

- **GT Mode** opens a map of the world with 13 halls. Choose a hall and its events stand side by side as cards; press the middle card to see the event and start it.
  You drive the car you last sat in under Single Player; some missions lend you one.
  - Leagues: Beginner (12 events), Amateur (12), Professional (12), Extreme (11), Endurance (12)
  - Regions: Japan (6), Europe (7), America (5)
  - Rally & Special Conditions (10), GT Beyond Spotlight (5), One-Make Cups (45), Special Events (10)
  - Weekly Bounties: a time attack and an underdog race, new every week of the game's calendar. The rewards are vouchers for a wanted car and a tuning part.
  - Endurance Hall simulates 4-wheel tyre wear and temperature, a virtual fuel tank with limp mode, and manual start/finish pit stops.
- **Used Cars** has 28 cars that change every day, 40 to 70 % off, and takes orders for a kind of car.
- **Tuning Shop** shows your car in 3D and sells engine, turbo, weight, brake, suspension, wing and tyre parts, oil changes, nitrous, and a **Pro Setup** sub-page with real suspension, differential, and smooth or Pacejka Magic Formula tyre models. Every part changes how the car drives and its performance points (PP). Each car has its own parts and wear, also two of one model in different colours.
- **Career Profile** shows how far you are, your prize cars and the optional licences, which pay a bonus.

A cup can be driven as a whole championship for points or one round at a time. Some championships give one of four prize cars by roulette.

### Cards and trophies

A card says what the event asks for and pays: the PP limit, the tyres, the circuits, the laps and the prizes. The line at the bottom says whether your car can enter.

The trophy on a card is your best result: gold for first, silver for second, bronze for third. In a cup it is the final place of the championship. If you drove all rounds one by one instead, the weakest of them counts.

A career begun with an earlier version goes on: all results stay, and prize cars that 0.2.0 lost are handed over.

### A new career and settings

A new career starts with 18,500 Cr, and the game's own single races pay 85 % less. That can be switched off under **Mods → Settings**, alongside **Replay-Safe Mode**, **1x/2x/4x physics sub-stepping**, **Endurance simulation**, **live Telemetry HUD**, and button bindings for pit requests and nitrous.

## Building

You need GT Beyond's `gtmod` and Node 22.6 or newer.

```sh
node tools/bundle.mjs                                      # src/*.ts into scripts/main.ts
node --experimental-strip-types tools/check_cards.mjs      # do the cards still say what the events are?
gtmod build .
gtmod check .
gtmod pack .                                               # makes the .gtmod file; remove it before the next check
```

The cards are pictures with the rules written on them. `tools/cards.json` holds what they say. After a change in `src/catalog.ts` the check names every card that has to be drawn again.

## Files

```text
src/catalog.ts        the 149 events
src/constants.ts      halls and their places on the map, tuning parts, licences, light
src/ui.ts             the map, the halls, the championship page and the settings
src/event_page.ts, profile_page.ts, used_page.ts, tuning_page.ts, pro_setup_page.ts, car_page.ts   the other pages
src/draw.ts           what those pages are drawn with
src/garage.ts         the cars of the garage, one by one
src/runner.ts         races, championships, prizes
src/state.ts          what is saved
src/pp.ts             performance points and who may enter
src/licences.ts       licences and their bonuses
src/physics_setup.ts  tyre models, suspension and differential physics composition
src/tuning.ts         tuning parts, wear, live physics sync and nitrous
src/endurance.ts      endurance tyre wear, fuel tank and pit stop simulation
src/telemetry_hud.ts  optional live telemetry HUD overlay
src/used_cars.ts      used cars and orders
src/main.ts           tiles and events of the game
pictures/             <event>.png the cards, map.png and hall_<hall>.png the map, tiles, icons, trophies
texts/                the texts in eight languages
tools/                bundler, card check and tests (node tools/test_career.mjs)
```

## Licence

MITNC-1.0, see [LICENSE.txt](LICENSE.txt).
