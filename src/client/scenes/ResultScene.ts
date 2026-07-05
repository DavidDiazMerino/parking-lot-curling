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

    if (session.practice) {
      this.createPracticeSheet(shot);
      return;
    }

    const sheetH = 512;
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
          { ...titleStyle(24), stroke: '#000000', strokeThickness: 4 }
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
        .text(VIEW_W / 2, 276, "🗳️ VOTE TOMORROW'S CHAOS — SABOTAGE THE TRACK", titleStyle(14))
        .setOrigin(0.5)
    );
    const dayPick = init.absoluteDay % init.modifiers.length;
    const options = [0, 1, 2].map(
      (i) => init.modifiers[(dayPick + i) % init.modifiers.length]!
    );
    const alreadyVoted = Boolean(init.votes.yourVote);
    const VOTE_FILLS = [0x50436b, 0x3a5a4d, 0x64513a];
    const voteButtons = options.map((mod, i) => {
      const btn = makeButton(
        this,
        VIEW_W / 2,
        322 + i * 56,
        VIEW_W - 56,
        50,
        this.voteLabel(mod, init.votes.counts[mod.id] ?? 0, init.votes.yourVote === mod.id),
        () => {
          void this.castVote(mod.id, voteButtons);
        },
        { fill: VOTE_FILLS[i % VOTE_FILLS.length] ?? 0x39415a, textSize: 13, textColor: '#f4efe2' }
      );
      btn.container.setData('modId', mod.id);
      if (alreadyVoted) btn.setEnabled(false);
      sheet.add(btn.container);
      return btn;
    });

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

  /** Compact bottom sheet for exhibition throws. */
  private createPracticeSheet(shot: NonNullable<ReturnType<typeof getSession>['lastShot']>) {
    const sheetH = 190;
    const sheet = this.add.container(0, VIEW_H);
    sheet.add(
      this.add
        .rectangle(VIEW_W / 2, sheetH / 2, VIEW_W, sheetH, COLORS.panel, 0.97)
        .setStrokeStyle(2, COLORS.panelLine)
    );
    sheet.add(
      this.add
        .text(
          VIEW_W / 2,
          38,
          `🏋️ PRACTICE: ${shot.result.score} pts • ${Math.round(shot.result.distanceToTarget)} cm out`,
          titleStyle(18)
        )
        .setOrigin(0.5)
    );
    sheet.add(
      this.add
        .text(VIEW_W / 2, 68, "Doesn't count. Nobody saw it. Probably.", bodyStyle(13, COLORS.textDim))
        .setOrigin(0.5)
    );
    const again = makeButton(this, VIEW_W / 2 - 105, 128, 190, 54, '🔁 Throw again', () => {
      const shotScene = this.scene.get('Shot');
      this.scene.stop();
      shotScene.scene.restart();
    });
    const back = makeButton(
      this,
      VIEW_W / 2 + 105,
      128,
      190,
      54,
      '← Back to match',
      () => {
        this.scene.stop('Shot');
        this.scene.stop();
        this.scene.start('Match');
      },
      { fill: 0x4a5568, textSize: 16 }
    );
    sheet.add(again.container);
    sheet.add(back.container);
    this.tweens.add({ targets: sheet, y: VIEW_H - sheetH, duration: 380, ease: 'Cubic.easeOut' });
  }

  private voteLabel(
    mod: { emoji: string; name: string; description: string },
    count: number,
    chosen: boolean
  ): string {
    const desc =
      mod.description.length > 52 ? `${mod.description.slice(0, 51)}…` : mod.description;
    return `${mod.emoji} ${mod.name} — ${count} vote${count === 1 ? '' : 's'}${chosen ? ' ✓' : ''}\n${desc}`;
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
        b.setLabel(this.voteLabel(mod, res.votes.counts[id] ?? 0, res.votes.yourVote === id));
      }
    }
  }
}
