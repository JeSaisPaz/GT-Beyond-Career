# GT Beyond Career

A new career for **[GT Beyond](https://github.com/JeSaisPaz/GT-PSP-Decomp)**, the PC version of Gran Turismo PSP (`UCES01245 v2.00`), with the events of GT3 to GT6. It needs a GT Beyond with GTTS 1.3 (0.4.0 or newer).

## What is in it

The mod puts four tiles on the main menu.

- **GT Mode** opens a map of the world with 13 halls. Choose a hall and its events stand side by side as cards; press the middle card to see the event and start it.
  You drive the car you last sat in under Single Player; some missions lend you one.
  - Leagues: Beginner (12 events), Amateur (12), Professional (12), Extreme (11), Endurance (12)
  - Regions: Japan (6), Europe (7), America (5)
  - Rally & Special Conditions (10), GT Beyond Spotlight (5), One-Make Cups (45), Special Events (10)
  - Weekly Bounties: a time attack and an underdog race, new every week of the game's calendar. The rewards are vouchers for a wanted car and a tuning part.
- **Used Cars** has 28 cars that change every day, 40 to 70 % off, and takes orders for a kind of car.
- **Tuning Shop** sells engine, turbo, weight, brake, suspension, wing and tyre parts, oil changes and nitrous. Every part changes how the car drives and its performance points (PP).
- **Career Profile** shows how far you are, your prize cars and the optional licences, which pay a bonus.

A cup can be driven as a whole championship for points or one round at a time. Some championships give one of four prize cars by roulette.

### Cards and trophies

A card says what the event asks for and pays: the PP limit, the tyres, the circuits, the laps and the prizes. The line at the bottom says whether your car can enter.

The trophy on a card is your best result: gold for first, silver for second, bronze for third. In a cup it is the final place of the championship. If you drove all rounds one by one instead, the weakest of them counts.

The Aston Martin Carnival is locked: the game has no Aston Martin. The cup opens when another mod adds one. Until then it does not count towards 100 %.

A career begun with version 0.1.0 goes on: all results stay.

### A new career

A new career starts with 18,500 Cr, and the game's own single races pay 85 % less. That can be switched off under **Mods → Settings**.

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
src/catalog.ts    the 149 events
src/constants.ts  halls and their places on the map, tuning parts, licences, light
src/ui.ts         all pages
src/runner.ts     races, championships, prizes
src/state.ts      what is saved
src/pp.ts         performance points and who may enter
src/licences.ts   licences and their bonuses
src/tuning.ts     tuning parts, wear and nitrous
src/used_cars.ts  used cars and orders
src/main.ts       tiles and events of the game
pictures/         <event>.png the cards, map.png and hall_<hall>.png the map, tiles, icons, trophies
texts/en.json     texts
tools/            bundler and card check
```

## Licence

MITNC-1.0, see [LICENSE.txt](LICENSE.txt).
