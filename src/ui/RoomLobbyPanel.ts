import { soundManager } from '../audio/SoundManager';
import { CoopClient } from '../net/CoopClient';
import { TOKYO_AREAS } from '../shared/areas';
import {
  MAX_COOP_PLAYERS,
  SQUAD_SLOT_CSS,
  normalizeRoomCode,
  type CoopRoomState,
} from '../shared/coopTypes';
import type { AreaDefinition } from '../shared/types';

export type LobbyMode = 'solo' | 'create' | 'join';

export interface RoomLobbyCallbacks {
  getSelectedArea: () => AreaDefinition;
  getMaxHp: () => number;
  onSyncArea: (area: AreaDefinition) => void;
  onDeploySolo: (area: AreaDefinition) => void;
  onDeployCoop: (area: AreaDefinition, client: CoopClient) => void;
}

export class RoomLobbyPanel {
  readonly element: HTMLDivElement;
  private mode: LobbyMode = 'solo';
  private client: CoopClient | null = null;
  private unsub: (() => void) | null = null;
  private errorText = '';
  private statusText = '';
  private joinCodeDraft = '';
  private busy = false;
  private copyFeedback = '';
  private launched = false;

  constructor(
    private readonly cb: RoomLobbyCallbacks,
    initialJoinCode?: string | null
  ) {
    this.element = document.createElement('div');
    this.element.className = 'coop-lobby-panel';
    if (initialJoinCode) {
      this.mode = 'join';
      this.joinCodeDraft = normalizeRoomCode(initialJoinCode);
      queueMicrotask(() => {
        void this.joinWithCode(this.joinCodeDraft);
      });
    }
    this.render();
  }

  getClient(): CoopClient | null {
    return this.client;
  }

  isInRoom(): boolean {
    return Boolean(this.client?.isConnected());
  }

  notifySelectedAreaChanged(area: AreaDefinition, syncRoom = true): void {
    if (syncRoom && this.client?.isConnected() && this.client.isHost()) {
      this.client.selectArea(area.id);
    }
    this.render();
  }

  private ensureClient(): CoopClient {
    if (this.client) return this.client;
    const c = new CoopClient();
    this.unsub = c.subscribe({
      onRoomState: (room) => {
        this.errorText = '';
        this.busy = false;
        this.syncAreaFromRoom(room);
        this.render();
      },
      onError: (msg) => {
        this.busy = false;
        this.errorText = msg;
        this.render();
      },
      onRaidStarted: (room, areaId) => {
        if (this.launched) return;
        this.launched = true;
        const target =
          TOKYO_AREAS.find((a) => a.id === areaId && a.unlocked) ?? this.cb.getSelectedArea();
        this.syncAreaFromRoom(room);
        this.cb.onDeployCoop(target, c);
      },
      onDisconnect: (reason) => {
        this.statusText = '';
        this.errorText = reason;
        this.render();
      },
    });
    this.client = c;
    return c;
  }

  private syncAreaFromRoom(room: CoopRoomState): void {
    const area = TOKYO_AREAS.find((a) => a.id === room.areaId && a.unlocked);
    if (area && area.id !== this.cb.getSelectedArea().id) {
      this.cb.onSyncArea(area);
    }
  }

  private async handleCreateRoom(): Promise<void> {
    this.errorText = '';
    this.statusText = '部屋を作成中...';
    this.busy = true;
    this.mode = 'create';
    this.render();
    try {
      const client = this.ensureClient();
      const area = this.cb.getSelectedArea();
      const code = await client.createRoom(area.id, this.cb.getMaxHp());
      const modeLabel =
        client.getMode() === 'websocket' ? 'LIVE WS' : '同一ブラウザテスト(2〜4タブ)';
      this.statusText = `部屋 ${code} を作成済み（${modeLabel}）`;
    } catch (err) {
      this.busy = false;
      this.statusText = '';
      this.errorText = err instanceof Error ? err.message : '部屋作成に失敗しました';
    }
    this.render();
  }

  private async joinWithCode(rawCode: string): Promise<void> {
    const code = normalizeRoomCode(rawCode);
    this.joinCodeDraft = code;
    if (code.length !== 6) {
      this.errorText = '6桁の英数字コードを入力してください';
      this.render();
      return;
    }
    this.errorText = '';
    this.statusText = `部屋 ${code} に接続中...`;
    this.busy = true;
    this.mode = 'join';
    this.render();
    try {
      const client = this.ensureClient();
      await client.joinRoom(code, this.cb.getMaxHp());
    } catch (err) {
      this.busy = false;
      this.statusText = '';
      this.errorText = err instanceof Error ? err.message : '参加に失敗しました';
    }
    this.render();
  }

  private handleLeaveRoom(): void {
    this.unsub?.();
    this.unsub = null;
    this.client?.destroy();
    this.client = null;
    this.busy = false;
    this.errorText = '';
    this.statusText = '';
    this.copyFeedback = '';
    this.render();
  }

  private async handleCopyInvite(): Promise<void> {
    const client = this.client;
    if (!client?.isConnected()) return;
    const url = client.getInviteUrl();
    const roomCode = client.getRoom()?.roomCode ?? '';

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'ESCAPE FROM TOKYO Co-op',
          text: `部屋コード ${roomCode} で合流しよう（最大4人・BOTなし）`,
          url,
        });
        this.copyFeedback = '招待リンクを共有しました';
        this.render();
        return;
      }
    } catch {
      // User cancelled share or unsupported — fallback to clipboard
    }

    try {
      await navigator.clipboard.writeText(url);
      this.copyFeedback = '招待URLをコピーしました';
    } catch {
      this.copyFeedback = url;
    }
    this.render();
    setTimeout(() => {
      if (this.copyFeedback === '招待URLをコピーしました' || this.copyFeedback === '招待リンクを共有しました') {
        this.copyFeedback = '';
        this.render();
      }
    }, 2400);
  }

  private render(): void {
    const room = this.client?.getRoom() ?? null;
    const isHost = Boolean(this.client?.isHost());
    const currentArea = this.cb.getSelectedArea();
    const modeTag =
      this.client?.getMode() === 'websocket' ? 'LIVE WS' : 'LOCAL TABS';

    if (room) {
      const slotsHtml = Array.from({ length: MAX_COOP_PLAYERS }, (_, idx) => {
        const slot = idx + 1;
        const m = room.members.find((x) => x.slotIndex === slot && x.connected);
        if (!m) {
          return `<div class="coop-slot is-empty">P${slot} 待機中（空枠）</div>`;
        }
        const css = SQUAD_SLOT_CSS[(slot - 1) % SQUAD_SLOT_CSS.length];
        return `
          <div class="coop-slot is-occupied" style="border-left-color:${css}">
            <span class="coop-slot-tag" style="color:${css}">${m.label}</span>
            <span class="coop-slot-role">${m.id === this.client?.playerId ? 'YOU' : 'ALLY'}${m.isHost ? ' / HOST' : ''}</span>
          </div>
        `;
      }).join('');

      this.element.innerHTML = `
        <div class="coop-room-card">
          <div class="coop-room-head">
            <span class="coop-room-badge">CO-OP // ${modeTag}</span>
            <button id="btn-coop-leave" class="coop-leave-btn" type="button">退出</button>
          </div>
          <div class="coop-code-box">
            <span class="coop-code-label">ROOM CODE（最大4人・BOTなし）</span>
            <strong class="coop-code-val">${room.roomCode}</strong>
          </div>
          <button id="btn-coop-copy" class="coop-copy-btn" type="button">
            招待URLをコピー（?room=${room.roomCode}）
          </button>
          ${this.copyFeedback ? `<div class="coop-feedback">${this.copyFeedback}</div>` : ''}
          <div class="coop-slots-grid">${slotsHtml}</div>
          ${this.errorText ? `<div class="coop-error">${this.errorText}</div>` : ''}
          ${
            isHost
              ? `<button id="btn-coop-deploy" class="tactical-btn tactical-btn--primary briefing-deploy-btn" type="button" data-area-id="${currentArea.id}">
                   ${currentArea.shortName}へ全員で出撃（${room.members.filter((m) => m.connected).length}/4）
                 </button>`
              : `<div class="coop-waiting-note">出撃先: ${currentArea.shortName} — ホストの出撃開始を待機中…</div>`
          }
        </div>
      `;

      this.element.querySelector('#btn-coop-leave')?.addEventListener('click', () => {
        soundManager.playUiClick();
        this.handleLeaveRoom();
      });
      this.element.querySelector('#btn-coop-copy')?.addEventListener('click', () => {
        soundManager.playUiClick();
        void this.handleCopyInvite();
      });
      this.element.querySelector('#btn-coop-deploy')?.addEventListener('click', () => {
        soundManager.unlock();
        soundManager.playUiClick();
        const liveArea = this.cb.getSelectedArea();
        this.client?.startRaid(liveArea.id);
      });
      return;
    }

    this.element.innerHTML = `
      <div class="coop-mode-tabs" role="tablist" aria-label="出撃モード">
        <button class="coop-tab ${this.mode === 'solo' ? 'is-active' : ''}" data-mode="solo" type="button">SOLO出撃</button>
        <button class="coop-tab ${this.mode === 'create' ? 'is-active' : ''}" data-mode="create" type="button">部屋を作成</button>
        <button class="coop-tab ${this.mode === 'join' ? 'is-active' : ''}" data-mode="join" type="button">コードで参加</button>
      </div>
      ${
        this.mode === 'solo'
          ? `
        <button id="btn-start-raid" class="tactical-btn tactical-btn--primary briefing-deploy-btn" type="button" data-area-id="${currentArea.id}">
          ${currentArea.shortName}へ出撃（SOLO）
        </button>
      `
          : this.mode === 'create'
            ? `
        <button id="btn-coop-create" class="tactical-btn tactical-btn--primary briefing-deploy-btn" type="button" data-area-id="${currentArea.id}" ${this.busy ? 'disabled' : ''}>
          ${this.busy ? '作成中...' : `${currentArea.shortName}で部屋を作成（6桁コード）`}
        </button>
      `
            : `
        <div class="coop-join-row">
          <input id="input-coop-code" class="coop-code-input" type="text" maxlength="6" placeholder="K7M4P9" value="${this.joinCodeDraft}" autocomplete="off" />
          <button id="btn-coop-join" class="tactical-btn tactical-btn--primary coop-join-btn" type="button" ${this.busy ? 'disabled' : ''}>
            ${this.busy ? '接続中' : '参加'}
          </button>
        </div>
      `
      }
      ${this.statusText && !this.errorText ? `<div class="coop-feedback">${this.statusText}</div>` : ''}
      ${this.errorText ? `<div class="coop-error">${this.errorText}</div>` : ''}
    `;

    this.element.querySelectorAll<HTMLButtonElement>('.coop-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundManager.playUiClick();
        this.mode = btn.dataset.mode as LobbyMode;
        this.errorText = '';
        this.statusText = '';
        this.render();
      });
    });

    this.element.querySelector('#btn-start-raid')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      const liveArea = this.cb.getSelectedArea();
      this.cb.onDeploySolo(liveArea);
    });

    this.element.querySelector('#btn-coop-create')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      void this.handleCreateRoom();
    });

    const codeInput = this.element.querySelector('#input-coop-code') as HTMLInputElement | null;
    codeInput?.addEventListener('input', () => {
      const cleaned = normalizeRoomCode(codeInput.value);
      if (codeInput.value !== cleaned) codeInput.value = cleaned;
      this.joinCodeDraft = cleaned;
    });
    codeInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        void this.joinWithCode(codeInput.value);
      }
    });

    this.element.querySelector('#btn-coop-join')?.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      void this.joinWithCode(codeInput?.value ?? this.joinCodeDraft);
    });
  }

  /** Called when leaving TokyoMapScene. If launched into raid, keep CoopClient alive! */
  destroy(): void {
    this.unsub?.();
    this.unsub = null;
    if (!this.launched && this.client) {
      this.client.destroy();
      this.client = null;
    }
  }
}
