import * as Phaser from 'phaser';
import { getTeam } from '../../shared/game';
import type { MatchResult, ScheduledMatch } from '../../shared/game';
import { getSession } from '../state';
import { COLORS, FONT, VIEW_H, VIEW_W, bodyStyle, makeButton, makePanel, titleStyle } from '../ui';

export class BracketScene extends Phaser.Scene {
  constructor() {
    super('Bracket');
  }

  create() {
    const session = getSession();
    const { init } = session;
    const bracket = init.bracket;
    this.cameras.main.setBackgroundColor(COLORS.asphalt);

    this.add
      .text(VIEW_W / 2, 40, '🏆 WORLD CART CURLING\nCHAMPIONSHIP', { ...titleStyle(20), align: 'center' })
      .setOrigin(0.5);
    this.add
      .text(VIEW_W / 2, 84, `SEASON ${bracket.season + 1} • DAY ${bracket.dayIndex + 1} OF 7`, {
        ...titleStyle(14),
        color: COLORS.accent,
      })
      .setOrigin(0.5);

    makePanel(this, VIEW_W / 2, 300, VIEW_W - 30, 380);

    let y = 136;
    const line = (m: ScheduledMatch, result?: MatchResult, live = false) => {
      const a = getTeam(m.teamAId);
      const b = getTeam(m.teamBId);
      let left: string;
      let right: string;
      let color: string = COLORS.textMain;
      if (result) {
        const avgA = result.scoreA.shots ? Math.round(result.scoreA.totalScore / result.scoreA.shots) : 0;
        const avgB = result.scoreB.shots ? Math.round(result.scoreB.totalScore / result.scoreB.shots) : 0;
        const winA = result.winnerId === m.teamAId;
        left = `${a.flag} ${a.name} ${avgA}${winA ? ' ✓' : ''}`;
        right = `${avgB}${!winA ? ' ✓ ' : ' '}${b.name} ${b.flag}`;
      } else if (live) {
        left = `${a.flag} ${a.name}`;
        right = `${b.name} ${b.flag}`;
        color = COLORS.accent;
      } else if (m.phase !== 'quarterfinal') {
        // Future semis/final depend on undecided winners — don't leak seeds.
        left = '❓ TBD';
        right = 'TBD ❓';
        color = COLORS.textDim;
      } else {
        left = `${a.flag} ${a.name}`;
        right = `${b.name} ${b.flag}`;
        color = COLORS.textDim;
      }
      this.add
        .text(30, y, m.label + (live ? '  ● LIVE' : '') + (result?.simulated ? '  (sim)' : ''), {
          fontFamily: FONT,
          fontSize: '11px',
          color: live ? COLORS.accent : COLORS.textDim,
        })
        .setOrigin(0, 0.5);
      y += 20;
      this.add
        .text(30, y, left, { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color })
        .setOrigin(0, 0.5);
      this.add
        .text(VIEW_W - 30, y, right, { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color })
        .setOrigin(1, 0.5);
      y += 30;
    };

    for (const r of bracket.past) line(r.match, r);
    line(bracket.today, undefined, true);
    for (const m of bracket.upcoming) line(m);

    // Champion line
    if (bracket.today.phase === 'final') {
      this.add
        .text(VIEW_W / 2, y + 6, '👑 Champion decided at the end of today!', bodyStyle(13, COLORS.accent))
        .setOrigin(0.5);
    }

    // Today's top shooters
    const lb = session.leaderboard ?? init.leaderboard;
    this.add.text(VIEW_W / 2, 520, "TODAY'S TOP SHOOTERS", titleStyle(15)).setOrigin(0.5);
    makePanel(this, VIEW_W / 2, 620, VIEW_W - 30, 168);
    let ly = 556;
    if (lb.length === 0) {
      this.add
        .text(VIEW_W / 2, 620, 'No shots yet today.\nBe the first cart hero.', bodyStyle(14, COLORS.textDim))
        .setOrigin(0.5);
    }
    lb.slice(0, 5).forEach((e, i) => {
      const team = getTeam(e.teamId);
      const isYou = e.username === init.username;
      this.add
        .text(34, ly, `${i + 1}. ${team.flag} u/${e.username}${isYou ? ' (you)' : ''}`, {
          fontFamily: FONT,
          fontSize: '15px',
          color: isYou ? COLORS.accent : COLORS.textMain,
          fontStyle: isYou ? 'bold' : 'normal',
        })
        .setOrigin(0, 0.5);
      this.add
        .text(VIEW_W - 34, ly, `${e.score} pts`, {
          fontFamily: FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: isYou ? COLORS.accent : COLORS.textMain,
        })
        .setOrigin(1, 0.5);
      ly += 30;
    });

    makeButton(this, VIEW_W / 2, VIEW_H - 60, 220, 50, '← Back to the match', () =>
      this.scene.start('Match')
    );
  }
}
