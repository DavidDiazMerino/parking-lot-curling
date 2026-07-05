import * as Phaser from 'phaser';
import { getTeam } from '../../shared/game';
import { sendVote } from '../net';
import { getSession } from '../state';
import { COLORS, VIEW_H, VIEW_W, bodyStyle, fmtAvg, makeButton, titleStyle } from '../ui';

/** Bottom-sheet overlay on top of the finished shot. */
export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create() {
    const session = getSession();
    const { init } = session;
    const shot = session.lastShot!;
    const team = getTeam(shot.teamId);
    const totals = session.teamTotals ?? init.teamTotals;

    const sheetH = 470;
    const top = VIEW_H - sheetH;

    const scrim = this.add.rectangle(VIEW_W / 2, top / 2, VIEW_W, top, 0x000000, 0.001);
    scrim.setInteractive(); // swallow taps above the sheet

    const sheet = this.add.container(0, VIEW_H);
    const bg = this.add
      .rectangle(VIEW_W / 2, sheetH / 2, VIEW_W, sheetH, COLORS.panel, 0.97)
      .setStrokeStyle(2, COLORS.panelLine);
    sheet.add(bg);

    const headline = shot.result.bullseye
      ? '🎯 BULLSEYE!'
      : shot.result.inHouse
        ? '🏠 IN THE HOUSE!'
        : '🛒 CART PARKED';
    sheet.add(
      this.add
        .text(VIEW_W / 2, 36, headline, { ...titleStyle(24), color: COLORS.accent })
        .setOrigin(0.5)
    );
    sheet.add(
      this.add
        .text(
          VIEW_W / 2,
          78,
          `${shot.result.score} POINTS for ${team.flag} ${team.name}`,
          titleStyle(20)
        )
        .setOrigin(0.5)
    );
    const streak = session.streak ?? 0;
    sheet.add(
      this.add
        .text(
          VIEW_W / 2,
          108,
          `${Math.round(shot.result.distanceToTarget)} cm from dead center` +
            (streak > 1 ? `  •  🔥 ${streak}-day streak` : ''),
          bodyStyle(14, COLORS.textDim)
        )
        .setOrigin(0.5)
    );
    sheet.add(
      this.add.text(VIEW_W / 2, 152, shot.narrative, bodyStyle(14)).setOrigin(0.5)
    );

    // Team duel bar
    const teamA = getTeam(totals.a.teamId);
    const teamB = getTeam(totals.b.teamId);
    sheet.add(
      this.add
        .text(
          VIEW_W / 2,
          208,
          `${teamA.flag} avg ${fmtAvg(totals.a.average)} (${totals.a.shots})   •   ${teamB.flag} avg ${fmtAvg(totals.b.average)} (${totals.b.shots})`,
          bodyStyle(15)
        )
        .setOrigin(0.5)
    );
    const lead =
      totals.a.average === totals.b.average
        ? 'Dead level. The tension is unbearable and also ridiculous.'
        : `${(totals.a.average > totals.b.average ? teamA : teamB).name} leads the round!`;
    sheet.add(this.add.text(VIEW_W / 2, 234, lead, bodyStyle(13, COLORS.textDim)).setOrigin(0.5));

    // Vote for tomorrow's chaos
    sheet.add(
      this.add
        .text(VIEW_W / 2, 278, "🗳️ VOTE TOMORROW'S CHAOS", titleStyle(15))
        .setOrigin(0.5)
    );
    const dayPick = init.absoluteDay % init.modifiers.length;
    const options = [0, 1, 2].map(
      (i) => init.modifiers[(dayPick + i) % init.modifiers.length]!
    );
    const alreadyVoted = Boolean(init.votes.yourVote);
    const voteButtons = options.map((mod, i) => {
      const btn = makeButton(
        this,
        VIEW_W / 2,
        318 + i * 46,
        VIEW_W - 70,
        40,
        `${mod.emoji} ${mod.name}  (${init.votes.counts[mod.id] ?? 0})`,
        () => {
          void this.castVote(mod.id, voteButtons);
        },
        { fill: 0x39415a, textSize: 14 }
      );
      btn.container.setData('modId', mod.id);
      if (alreadyVoted) btn.setEnabled(false);
      sheet.add(btn.container);
      return btn;
    });
    if (alreadyVoted) {
      const voted = init.modifiers.find((m) => m.id === init.votes.yourVote);
      sheet.add(
        this.add
          .text(VIEW_W / 2, 262, `You voted: ${voted?.emoji ?? ''} ${voted?.name ?? ''}`, bodyStyle(12, COLORS.good))
          .setOrigin(0.5)
      );
    }

    const bracketBtn = makeButton(
      this,
      VIEW_W / 2,
      sheetH - 22,
      VIEW_W - 70,
      44,
      '🏆 Standings & bracket',
      () => {
        this.scene.stop('Shot');
        this.scene.stop();
        this.scene.start('Bracket');
      },
      { textSize: 16 }
    );
    sheet.add(bracketBtn.container);

    this.tweens.add({
      targets: sheet,
      y: VIEW_H - sheetH,
      duration: 450,
      ease: 'Cubic.easeOut',
    });
  }

  private async castVote(
    modifierId: string,
    buttons: { setEnabled: (on: boolean) => void; setLabel: (l: string) => void; container: Phaser.GameObjects.Container }[]
  ) {
    const session = getSession();
    if (session.init.votes.yourVote) return;
    const res = await sendVote({ modifierId }, session.init);
    session.init.votes = res.votes;
    for (const b of buttons) {
      b.setEnabled(false);
      const id = b.container.getData('modId') as string;
      const mod = session.init.modifiers.find((m) => m.id === id);
      if (mod) {
        b.setLabel(
          `${mod.emoji} ${mod.name}  (${res.votes.counts[id] ?? 0})${res.votes.yourVote === id ? ' ✓' : ''}`
        );
      }
    }
  }
}
