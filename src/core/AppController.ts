import { RaidScene } from '../scenes/RaidScene';
import { ResultScene } from '../scenes/ResultScene';
import { TitleScene } from '../scenes/TitleScene';
import { TokyoMapScene } from '../scenes/TokyoMapScene';
import { TOKYO_AREAS } from '../shared/areas';
import type { AreaDefinition, RaidResultSummary } from '../shared/types';

interface ActiveScene {
  element: HTMLElement;
  destroy: () => void;
}

export class AppController {
  private current: ActiveScene | null = null;
  private lastArea: AreaDefinition = TOKYO_AREAS[0];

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
    this.swap(new TitleScene(() => this.showTokyoMap()));
  }

  showTokyoMap(): void {
    this.swap(
      new TokyoMapScene(
        (area) => this.startRaid(area),
        () => this.showTitle()
      )
    );
  }

  startRaid(area: AreaDefinition): void {
    this.lastArea = area;
    this.swap(
      new RaidScene(area, this.stageRoot, (summary) => {
        this.showResult(summary);
      })
    );
  }

  showResult(summary: RaidResultSummary): void {
    this.swap(
      new ResultScene(
        summary,
        () => this.showTokyoMap(),
        () => this.startRaid(this.lastArea)
      )
    );
  }
}
