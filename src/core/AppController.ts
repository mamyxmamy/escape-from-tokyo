import { profileStore } from './ProfileStore';
import { BaseScene } from '../scenes/BaseScene';
import { RaidScene } from '../scenes/RaidScene';
import { ResultScene } from '../scenes/ResultScene';
import { TitleScene } from '../scenes/TitleScene';
import { TokyoMapScene } from '../scenes/TokyoMapScene';
import type { AreaDefinition, RaidResultSummary } from '../shared/types';

interface ActiveScene {
  element: HTMLElement;
  destroy: () => void;
}

export class AppController {
  private current: ActiveScene | null = null;

  constructor(private readonly stageRoot: HTMLElement) {}

  start(): void {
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
    this.swap(
      new TokyoMapScene(
        (area) => this.startRaid(area),
        () => this.showBase()
      )
    );
  }

  startRaid(area: AreaDefinition): void {
    const loadoutStats = profileStore.getComputedStats();
    this.swap(
      new RaidScene(area, this.stageRoot, loadoutStats, (summary) => {
        this.showResult(summary);
      })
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
