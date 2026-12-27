// Main entry point for GT Beyond Career (Unified GT3-GT6 Career Overhaul for GT Beyond v0.3.0).
import { on } from "gtts:events";
import type { FramePayload, MenuOpenPayload, RaceEndPayload, RaceGridPayload, TilePressPayload } from "gtts:events";
import { notify, registerMenuTile, text } from "gtts:ui";
import { checkAndAwardLicenceBonuses } from "./licences";
import {
  activeLaunchCarId,
  applySceneForActiveRace,
  checkAndOpenPendingPostRaceUi,
  clearSceneAfterRace,
  handleVanillaRaceNerf,
  modLaunchActive,
} from "./runner";
import { bootstrapFreshStartIfNeeded, consumePendingTicker, loadAllState, setPendingTicker } from "./state";
import { clearRaceTuning, prepareRaceTuning, tickNitrousFrame } from "./tuning";
import {
  openActiveChampPage,
  openCareerHubPage,
  openProfilePage,
  openSettingsPage,
  openTuningShopPage,
  openUsedCarsPage,
} from "./ui";
import { checkWantedArrivalNotice, refreshUsedLotIfNeeded } from "./used_cars";

let raceLive: boolean = false;

export function main(): void {
  // Register our 4 dedicated Main Menu Tiles
  registerMenuTile({ id: "career", title: text("tileCareer"), subtitle: text("tileCareerSub"), picture: "tile_career" });
  registerMenuTile({ id: "used_cars", title: text("tileUsed"), subtitle: text("tileUsedSub"), picture: "tile_used" });
  registerMenuTile({ id: "tuning_shop", title: text("tileTuning"), subtitle: text("tileTuningSub"), picture: "tile_tuning" });
  registerMenuTile({ id: "profile", title: text("tileProfile"), subtitle: text("tileProfileSub"), picture: "tile_profile" });

  on("career_ready", (): void => {
    loadAllState();
    const fresh: boolean = bootstrapFreshStartIfNeeded();
    if (fresh) {
      setPendingTicker(text("freshStart"));
    }
    refreshUsedLotIfNeeded();
    checkWantedArrivalNotice();
    checkAndAwardLicenceBonuses();
  });

  on("day_change", (): void => {
    refreshUsedLotIfNeeded();
    checkWantedArrivalNotice();
  });

  on("menu_open", (ev: MenuOpenPayload): void => {
    if (ev.menuId == "GTTopRoot") {
      const msg = consumePendingTicker();
      if (msg != "") {
        notify(msg);
      }
      checkAndOpenPendingPostRaceUi((): void => openActiveChampPage());
    }
  });

  on("tile_press", (press: TilePressPayload): void => {
    if (press.tileId == "career") {
      openCareerHubPage();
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
    if (ev.replay) {
      return;
    }
    applySceneForActiveRace();
    prepareRaceTuning(modLaunchActive ? activeLaunchCarId : "");
  });

  on("race_go", (ev): void => {
    if (!ev.replay) {
      raceLive = true;
    }
  });

  on("race_end", (ev: RaceEndPayload): void => {
    raceLive = false;
    clearRaceTuning();
    clearSceneAfterRace();
    if (!ev.owner && ev.finished && ev.prize > 0) {
      handleVanillaRaceNerf(ev.prize);
    }
    checkAndAwardLicenceBonuses();
  });

  on("frame", (ev: FramePayload): void => {
    if (ev.place == "race" && raceLive) {
      tickNitrousFrame(ev.deltaMs);
    }
  });
}
