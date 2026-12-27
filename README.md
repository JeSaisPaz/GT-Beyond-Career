# GT Beyond Career

A unified **GT3–GT6 Career Overhaul** mod for **[GT Beyond](https://github.com/JeSaisPaz/GT-PSP-Decomp)** (Gran Turismo PSP `UCES01245 v2.00` native PC port), built natively on **GTTS v1.2** (`GT Beyond v0.3.0+`).

## Highlights

- **149 Unified GT3–GT6 Events** across 13 Halls, mapped cleanly to GT PSP's 45 verified circuits (79 layouts with reverse) and 837 verified SpecDB cars:
  - **Core Leagues:** Beginner (12), Amateur (12), Professional (12), Extreme (11), Endurance Hall (12 scaled v1 classics)
  - **Regional Halls:** Japanese (6), European (7), American (5)
  - **Rally & Special Conditions (10)** & **GT Beyond Spotlight (5)**
  - **Manufacturer / One-Make Directory (45):** Japan (18), Europe (20), USA (7)
  - **Special Events & Missions (10):** GT4 Mission 34 One-Lap Magic (Nürburgring), Sarthe Prototypes One-Lap Magic, Slipstream Battle, AMG Driving Academy, Bugatti Veyron 400 km/h Trial, Senna Monaco Tribute, and more
  - **Dynamic Weekly Calendar Bounties (2):** Rotating Time Attack & Underdog (`-50 PP`) bounties awarding Free Wanted Car & Tuning Part Vouchers
- **4 Dedicated Main Menu Tiles** with a unified retraced GT-Beyond SVG icon suite (`pictures/*.svg`):
  1. **Career Mode** — Leagues, Halls, Dual Entry (Single Race or Full Championship), and **GT3-Style 4-Car Prize Roulette**
  2. **Used Car Dealership** — 28-car daily rotating discounted lot (40%–70% off retail) + **Wanted / Request Slot** (no RNG soft-locks) + Trade-In resale
  3. **GT Auto & Tuning Shop** — ECU, Intake, Exhaust, Engine Stages 1–3, Turbo 1–3, Supercharger, Weight Reduction 1–3, Brakes, Suspension, Rear Wing Aero, Tires (`N1`–`R3`), **Oil Change (+5% HP)** & **Chassis Rigidity** wear tracked by km, dynamic **PP Calculator**, and **working Nitrous (NOS)** with live HUD gauge
  4. **Career Profile & Trophies** — Completion %, Prize Car Vault, and **Optional Driving Challenge Licences (Blocks A–Q)** granting one-time credit bonuses (7,500–400,000 Cr) + permanent **+5% to +25%** career payout bonuses
- **Fresh-Start Economy & Atmosphere:**
  - Starts new careers at **18,500 Cr** with a toggleable **-85% vanilla Single Race payout rebalance** (configurable under **Mods → Settings**)
  - Dynamic **Sunset, Twilight, Night & Fog** lighting via `gtts:scene` on Endurance & Special Events

## Building & Installing

Requires **GT Beyond v0.3.0+** (`gtmod` + Node 22):

```sh
# 1. Bundle modular src/*.ts -> scripts/main.ts and verify all course/car IDs
node tools/bundle.mjs

# 2. (Optional) Regenerate the 20 retraced SVG icons in pictures/
node tools/generate_svgs.mjs

# 3. Compile scripts/main.ts, rasterize SVGs -> HD PNGs, and verify with gtmod
gtmod build .
gtmod check .

# 4. Pack a shareable .gtmod archive (install via GT Beyond Workshop)
gtmod pack .
```

## Project Layout

```text
src/
  types.ts        Shared career, tuning, dealership, and event interfaces
  constants.ts    Halls, optional licence tiers, scene moods, and GT4/GT5 parts catalog
  state.ts        Persistent gtts:save storage and 18,500 Cr fresh-start bootstrap
  pp.ts           Calibrated GT5/GT6 PP calculator and event eligibility validator
  licences.ts     Driving Challenge (A-1..Q-6) scanner and credit/payout bonuses
  tuning.ts       Tuning Shop, Oil/Rigidity maintenance, physics sync, and Nitrous runtime
  used_cars.ts    28-car daily rotating Used Car Dealership and Wanted/Request slot
  catalog.ts      Complete 149-event Unified GT3-GT6 Master Catalog
  runner.ts       Dual-entry race/championship runner, missions, atmosphere, and Prize Roulette
  ui.ts           Native GT Beyond v0.3.0 pages for all 4 tiles and Mod Settings
  main.ts         Mod entry point and event lifecycle wiring
pictures/         20 unified retraced GT-Beyond SVG icons
texts/en.json     Localized UI strings (ready for additional languages)
tools/            Zero-dependency modular bundler + SpecDB validator and SVG generator
```

## Licence

MITNC-1.0 — see [LICENSE.txt](LICENSE.txt).
