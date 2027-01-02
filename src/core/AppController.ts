import { profileStore } from './ProfileStore';
import type { CoopClient } from '../net/CoopClient';
import { BaseScene } from '../scenes/BaseScene';
import { RaidScene } from '../scenes/RaidScene';
import { ResultScene } from '../scenes/ResultScene';
import { TitleScene } from '../scenes/TitleScene';
import { TokyoMapScene } from '../scenes/TokyoMapScene';
import { readRoomCodeFromUrl } from '../shared/coopTypes';
import type { AreaDefinition, RaidResultSummary } from '../shared/types';

interface ActiveScene {
  element: HTMLElement;
  destroy: () => void;
}

export class AppController {
  private current: ActiveScene | null = null;
  private pendingRoomCode: string | null = null;

  constructor(private readonly stageRoot: HTMLElement) {}

  start(): void {
    const urlRoom = readRoomCodeFromUrl();
    if (urlRoom) {
      this.pendingRoomCode = urlRoom;
      this.showTokyoMap();
      return;
    }
    this.showTitle();
  }

  private swap(scene: ActiveScene): void {
    if (this.current) {
      this.current.destroy();
      this.current = null;
    }
    this.current = scene;
    this.stageRoot.appendChild(scene.element);
  }

  showTitle(): void {
    this.swap(new TitleScene(() => this.showBase()));
  }

  showBase(): void {
    this.swap(
      new BaseScene(
        () => this.showTokyoMap(),
        () => this.showTitle()
      )
    );
  }

  showTokyoMap(): void {
    const joinCode = this.pendingRoomCode;
    this.pendingRoomCode = null;
    this.swap(
      new TokyoMapScene(
        (area, coopClient) => this.startRaid(area, coopClient),
        () => this.showBase(),
        joinCode
      )
    );
  }

  startRaid(area: AreaDefinition, coopClient?: CoopClient | null): void {
    const loadoutStats = profileStore.getComputedStats();
    this.swap(
      new RaidScene(
        area,
        this.stageRoot,
        loadoutStats,
        (summary) => {
          this.showResult(summary);
        },
        coopClient ?? null
      )
    );
  }

  showResult(summary: RaidResultSummary): void {
    profileStore.applyRaidResult(summary);
    this.swap(
      new ResultScene(
        summary,
        () => this.showBase(),
        () => this.showTokyoMap()
      )
    );
  }
}
