// Main entry point for GT Beyond Career.
import { on } from "gtts:events";
import type {
  FramePayload,
  LapPayload,
  MenuOpenPayload,
  RaceEndPayload,
  RaceFinishPayload,
  RaceGridPayload,
  RacePausePayload,
  TilePressPayload,
} from "gtts:events";
import { telemetry } from "gtts:physics";
import type { CarTelemetry } from "gtts:physics";
import { formatCredits } from "gtts:time";
import { notify, registerMenuTile, text } from "gtts:ui";
import { FRESH_START_CREDITS } from "./constants";
import {
  clearEndurance,
  enduranceOnLap,
  isEnduranceArmed,
  isEnduranceNeeded,
  pauseEnduranceForReplay,
  startEnduranceOnGrid,
  tickEnduranceFrame,
} from "./endurance";
import { enterTrack, garageChanged, handOverOwedCars, leaveTrack, rememberCar, tickOdometer, upgradeSave } from "./garage";
import { checkAndAwardLicenceBonuses } from "./licences";
import {
  activeLaunchCarId,
  applySceneForActiveRace,
  checkAndOpenPendingPostRaceUi,
  clearSceneAfterRace,
  handleVanillaRaceNerf,
  modLaunchActive,
} from "./runner";
import { bootstrapFreshStartIfNeeded, careerState, consumePendingTicker, loadAllState, setPendingTicker } from "./state";
import { clearTelemetryHud, tickTelemetryHud } from "./telemetry_hud";
import { clearRaceTuning, hideTuningHudForReplay, onRaceGoTuning, prepareRaceTuning, tickNitrousFrame } from "./tuning";
import { openProfilePage } from "./profile_page";
import { openTuningShopPage } from "./tuning_page";
import { openActiveChampPage, openLastHall, openMapPage, openSettingsPage } from "./ui";
import { openUsedCarsPage } from "./used_page";
import { checkWantedArrivalNotice, refreshUsedLotIfNeeded } from "./used_cars";

let raceLive: boolean = false;
let racePaused: boolean = false;

export function main(): void {
  // Register our 4 dedicated Main Menu Tiles
  registerMenuTile({ id: "career", title: text("tileCareer"), picture: "tile_career" });
  registerMenuTile({ id: "used_cars", title: text("tileUsed"), subtitle: text("tileUsedSub"), picture: "tile_used" });
  registerMenuTile({ id: "tuning_shop", title: text("tileTuning"), subtitle: text("tileTuningSub"), picture: "tile_tuning" });
  registerMenuTile({ id: "profile", title: text("tileProfile"), subtitle: text("tileProfileSub"), picture: "tile_profile" });

  on("career_ready", (): void => {
    loadAllState();
    upgradeSave();
    const fresh: boolean = bootstrapFreshStartIfNeeded();
    if (fresh) {
      setPendingTicker(text("freshStart", [formatCredits(FRESH_START_CREDITS)]));
    }
    refreshUsedLotIfNeeded();
    checkWantedArrivalNotice();
    checkAndAwardLicenceBonuses();
  });

  on("day_change", (): void => {
    refreshUsedLotIfNeeded();
    checkWantedArrivalNotice();
  });

  on("car_change", (): void => rememberCar());

  on("menu_open", (ev: MenuOpenPayload): void => {
    garageChanged();
    rememberCar();
    if (ev.menuId == "GTTopRoot") {
      const msg = consumePendingTicker();
      if (msg != "") {
        notify(msg);
      }
      const come = handOverOwedCars();
      if (come.length > 0) {
        notify(text("prizeCame", [come.join(", ")]));
      }
      checkAndOpenPendingPostRaceUi((): void => openLastHall(), (): void => openActiveChampPage());
    }
  });

  on("tile_press", (press: TilePressPayload): void => {
    if (press.tileId == "career") {
      openMapPage();
    } else if (press.tileId == "used_cars") {
      openUsedCarsPage();
    } else if (press.tileId == "tuning_shop") {
      openTuningShopPage();
    } else if (press.tileId == "profile") {
      openProfilePage();
    }
  });

  on("settings_open", (): void => {
    openSettingsPage();
  });

  on("race_grid", (ev: RaceGridPayload): void => {
    raceLive = false;
    racePaused = false;
    clearTelemetryHud();
    if (ev.replay) {
      pauseEnduranceForReplay();
      hideTuningHudForReplay();
      return;
    }
    leaveTrack(); // a race begun again
    applySceneForActiveRace();
    prepareRaceTuning(modLaunchActive ? activeLaunchCarId : "", isEnduranceArmed());
    startEnduranceOnGrid();
  });

  on("race_go", (ev): void => {
    if (!ev.replay) {
      raceLive = true;
      racePaused = false;
      enterTrack(modLaunchActive && activeLaunchCarId == "");
      onRaceGoTuning();
    }
  });

  on("race_pause", (ev: RacePausePayload): void => {
    racePaused = ev.paused;
  });

  on("race_finish", (ev: RaceFinishPayload): void => {
    if (!ev.replay && ev.car == 0) {
      raceLive = false;
    }
  });

  on("lap", (ev: LapPayload): void => {
    enduranceOnLap(ev.car, ev.lap, ev.replay);
  });

  on("race_end", (ev: RaceEndPayload): void => {
    raceLive = false;
    racePaused = false;
    leaveTrack();
    clearEndurance();
    clearTelemetryHud();
    clearRaceTuning();
    clearSceneAfterRace();
    if (!ev.owner && ev.finished && ev.prize > 0) {
      handleVanillaRaceNerf(ev.prize);
    }
    checkAndAwardLicenceBonuses();
  });

  on("frame", (ev: FramePayload): void => {
    if (ev.place == "race" && raceLive && !racePaused) {
      tickOdometer(ev.deltaMs);
      tickNitrousFrame(ev.deltaMs);
      const needEnd: boolean = isEnduranceNeeded();
      const needTel: boolean = careerState.settings.showTelemetryHud;
      if (needEnd || needTel) {
        const res = telemetry(0);
        const tel: CarTelemetry | nil = res.ok ? res.value : null;
        if (needEnd) {
          tickEnduranceFrame(ev.deltaMs, tel);
        }
        if (needTel) {
          tickTelemetryHud(ev.deltaMs, tel);
        }
      }
    } else if (ev.place == "replay" && careerState.settings.showTelemetryHud) {
      const res = telemetry(0);
      tickTelemetryHud(ev.deltaMs, res.ok ? res.value : null);
    }
  });
}
