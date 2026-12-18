/**
 * HUD — informasi balapan di dalam kanvas:
 * lap, waktu total, lap terakhir, lap terbaik, petunjuk kontrol, dan panel finis.
 */

import { FONTS, GAME } from '../config/gameConfig.js';
import { formatTime } from '../utils/MathUtils.js';

const LABEL_STYLE = {
  fontFamily: `"${FONTS.body}", sans-serif`,
  fontSize: '12px',
  fontStyle: '600',
  color: 'rgba(139,176,197,0.95)',
};

const VALUE_STYLE = {
  fontFamily: `"${FONTS.display}", sans-serif`,
  fontSize: '21px',
  fontStyle: '700',
  color: '#eaf7ff',
};

export default class HUD {
  constructor(scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(120);
    this.values = {};
    this.lastText = {};
    this.hintVisible = true;

    this.buildInfoPanel();
    this.buildTrackTag();
    this.buildHint();
    this.buildLapFlash();
    this.buildNotice();
    this.buildFinishPanel();
  }

  panel(g, x, y, w, h, radius = 12) {
    g.fillStyle(0x04060f, 0.52);
    g.fillRoundedRect(x, y, w, h, radius);
    g.lineStyle(1, 0x35e3ff, 0.22);
    g.strokeRoundedRect(x, y, w, h, radius);
  }

  buildInfoPanel() {
    const g = this.scene.add.graphics();
    this.panel(g, 24, 22, 498, 84);
    this.root.add(g);

    const columns = [
      { key: 'lap', x: 44, w: 70, label: 'LAP', value: '1/3' },
      { key: 'time', x: 128, w: 120, label: 'WAKTU', value: '00:00.00' },
      { key: 'last', x: 262, w: 120, label: 'LAP AKHIR', value: '--:--.--' },
      { key: 'best', x: 396, w: 120, label: 'TERBAIK', value: '--:--.--' },
    ];

    for (const column of columns) {
      const label = this.scene.add.text(column.x, 38, column.label, LABEL_STYLE);
      const value = this.scene.add.text(column.x, 56, column.value, VALUE_STYLE);
      this.root.add([label, value]);
      this.values[column.key] = value;
      this.lastText[column.key] = column.value;
    }
  }

  buildTrackTag() {
    const g = this.scene.add.graphics();
    const w = 214;
    const x = GAME.width - w - 24;
    this.panel(g, x, 22, w, 52);
    this.root.add(g);

    const name = this.scene.add
      .text(x + w - 16, 34, 'SKY ISLAND', {
        fontFamily: `"${FONTS.display}", sans-serif`,
        fontSize: '15px',
        fontStyle: '700',
        color: '#35e3ff',
      })
      .setOrigin(1, 0);

    const sub = this.scene.add
      .text(x + w - 16, 54, 'TIME ATTACK', {
        ...LABEL_STYLE,
        fontSize: '11px',
      })
      .setOrigin(1, 0);

    this.root.add([name, sub]);
  }

  buildHint() {
    this.hint = this.scene.add
      .text(
      GAME.width / 2,
      GAME.height - 34,
      'W / ↑ GAS    S / ↓ REM    A D / ← → BELOK    SPASI NITRO    SHIFT DRIFT',
      {
        fontFamily: `"${FONTS.body}", sans-serif`,
        fontSize: '17px',
        fontStyle: '600',
        color: 'rgba(234,247,255,0.85)',
        backgroundColor: 'rgba(5,7,15,0.45)',
        padding: { x: 14, y: 6 },
      },
    )
      .setOrigin(0.5);
    this.root.add(this.hint);
  }

  buildLapFlash() {
    this.lapFlash = this.scene.add
      .text(GAME.width / 2, 150, '', {
        fontFamily: `"${FONTS.display}", sans-serif`,
        fontSize: '26px',
        fontStyle: '700',
        color: '#35e3ff',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.root.add(this.lapFlash);
  }

  buildNotice() {
    this.notice = this.scene.add
      .text(GAME.width / 2, 208, '', {
        fontFamily: `"${FONTS.body}", sans-serif`,
        fontSize: '20px',
        fontStyle: '700',
        color: '#35e3ff',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.root.add(this.notice);
  }

  /** Pesan singkat di tengah atas (checkpoint, tabrakan, dsb). */
  flashNotice(text, color = '#35e3ff') {
    this.notice.setText(text);
    this.notice.setColor(color);
    this.notice.setAlpha(1);
    this.scene.tweens.killTweensOf(this.notice);
    this.scene.tweens.add({
      targets: this.notice,
      alpha: 0,
      delay: 1100,
      duration: 600,
      ease: 'Sine.easeIn',
    });
  }

  buildFinishPanel() {
    const w = 520;
    const h = 250;
    const x = (GAME.width - w) / 2;
    const y = (GAME.height - h) / 2 - 20;

    this.finish = this.scene.add.container(0, 0).setDepth(130).setVisible(false).setAlpha(0);

    const g = this.scene.add.graphics();
    g.fillStyle(0x04060f, 0.86);
    g.fillRoundedRect(x, y, w, h, 18);
    g.lineStyle(1.5, 0x35e3ff, 0.45);
    g.strokeRoundedRect(x, y, w, h, 18);

    const title = this.scene.add
      .text(GAME.width / 2, y + 34, 'RACE SELESAI', {
        fontFamily: `"${FONTS.display}", sans-serif`,
        fontSize: '30px',
        fontStyle: '700',
        color: '#eaf7ff',
      })
      .setOrigin(0.5);

    const totalLabel = this.scene.add
      .text(GAME.width / 2, y + 92, 'TOTAL WAKTU', LABEL_STYLE)
      .setOrigin(0.5);
    this.finishTotal = this.scene.add
      .text(GAME.width / 2, y + 126, '00:00.00', {
        fontFamily: `"${FONTS.display}", sans-serif`,
        fontSize: '38px',
        fontStyle: '700',
        color: '#35e3ff',
      })
      .setOrigin(0.5);

    this.finishBest = this.scene.add
      .text(GAME.width / 2, y + 176, 'LAP TERBAIK --:--.--', {
        fontFamily: `"${FONTS.body}", sans-serif`,
        fontSize: '16px',
        fontStyle: '600',
        color: 'rgba(234,247,255,0.82)',
      })
      .setOrigin(0.5);

    const restart = this.scene.add
      .text(GAME.width / 2, y + 212, 'TEKAN  R  UNTUK MENGULANG', {
        fontFamily: `"${FONTS.body}", sans-serif`,
        fontSize: '14px',
        fontStyle: '600',
        color: '#ff3f96',
      })
      .setOrigin(0.5);

    this.finish.add([g, title, totalLabel, this.finishTotal, this.finishBest, restart]);
  }

  set(key, value) {
    if (this.lastText[key] === value) return;
    this.lastText[key] = value;
    this.values[key].setText(value);
  }

  update({ lap, laps, time, lastLap, bestLap }) {
    this.set('lap', `${lap}/${laps}`);
    this.set('time', formatTime(time));
    this.set('last', lastLap === null ? '--:--.--' : formatTime(lastLap));
    this.set('best', bestLap === null ? '--:--.--' : formatTime(bestLap));
  }

  hideHint() {
    if (!this.hintVisible) return;
    this.hintVisible = false;
    this.scene.tweens.add({
      targets: this.hint,
      alpha: 0,
      duration: 600,
      ease: 'Sine.easeIn',
    });
  }

  flashLap(lapNumber, lapTime, isBest) {
    this.lapFlash.setText(`LAP ${lapNumber}  ${formatTime(lapTime)}${isBest ? '  ★ REKOR' : ''}`);
    this.lapFlash.setColor(isBest ? '#ffd166' : '#35e3ff');
    this.lapFlash.setAlpha(1);
    this.scene.tweens.killTweensOf(this.lapFlash);
    this.scene.tweens.add({
      targets: this.lapFlash,
      alpha: 0,
      delay: 1400,
      duration: 700,
      ease: 'Sine.easeIn',
    });
  }

  showFinish({ totalTime, bestLap }) {
    this.finishTotal.setText(formatTime(totalTime));
    this.finishBest.setText(
      bestLap === null ? 'LAP TERBAIK --:--.--' : `LAP TERBAIK ${formatTime(bestLap)}`,
    );
    this.finish.setVisible(true);
    this.scene.tweens.add({ targets: this.finish, alpha: 1, duration: 450 });
  }

  hideFinish() {
    this.finish.setVisible(false).setAlpha(0);
  }
}
