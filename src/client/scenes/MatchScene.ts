import * as Phaser from 'phaser';
import { getSession } from '../state';
import { isLocalMode } from '../net';
import { getTeam, getTrack } from '../../shared/game';
import { COLORS, VIEW_H, VIEW_W, bodyStyle, fmtAvg, makeButton, makePanel, titleStyle } from '../ui';

export class MatchScene extends Phaser.Scene {
  constructor() {
    super('Match');
  }

  create() {
    const { init } = getSession();
    const cam = this.cameras.main;
    cam.setBackgroundColor(COLORS.asphalt);
    if (this.textures.exists('stadium')) {
      const bg = this.add.image(VIEW_W / 2, VIEW_H / 2, 'stadium');
      const scale = Math.max(VIEW_W / bg.width, VIEW_H / bg.height);
      bg.setScale(scale);
      this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x14161c, 0.42);
    } else {
      this.drawBackdrop();
    }

    const teamA = getTeam(init.bracket.today.teamAId);
    const teamB = getTeam(init.bracket.today.teamBId);
    const played = Boolean(init.yourShot);

    this.add.text(VIEW_W / 2, 48, '🛒 PARKING LOT CURLING', titleStyle(26)).setOrigin(0.5);
    const champion = init.reigningChampionId ? getTeam(init.reigningChampionId) : undefined;
    this.add
      .text(
        VIEW_W / 2,
        84,
        (champion
          ? `👑 Reigning champions: ${champion.flag} ${champion.name}`
          : `The world's dumbest precision sport${isLocalMode() ? ' • exhibition mode' : ''}`) +
          (init.streak > 1 ? `  •  🔥 ${init.streak}-day streak` : ''),
        bodyStyle(14, champion ? COLORS.accent : COLORS.textDim)
      )
      .setOrigin(0.5);

    const isFinal = init.bracket.today.phase === 'final';
    this.add
      .text(
        VIEW_W / 2,
        126,
        `${isFinal ? '👑 ' : ''}SEASON ${init.bracket.season + 1} • ${init.bracket.today.label.toUpperCase()}${isFinal ? ' 👑' : ''}`,
        { ...titleStyle(17), color: COLORS.accent }
      )
      .setOrigin(0.5);

    // ── Match card ──────────────────────────────────────────────
    makePanel(this, VIEW_W / 2, 240, VIEW_W - 40, 170);
    this.add.text(VIEW_W / 2 - 110, 210, teamA.flag, { fontSize: '58px' }).setOrigin(0.5);
    this.add.text(VIEW_W / 2 + 110, 210, teamB.flag, { fontSize: '58px' }).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 210, 'VS', titleStyle(30)).setOrigin(0.5);
    this.add.text(VIEW_W / 2 - 110, 258, teamA.name, titleStyle(17)).setOrigin(0.5);
    this.add.text(VIEW_W / 2 + 110, 258, teamB.name, titleStyle(17)).setOrigin(0.5);
    this.add
      .text(
        VIEW_W / 2 - 110,
        288,
        `avg ${fmtAvg(init.teamTotals.a.average)} • ${init.teamTotals.a.shots} shots`,
        bodyStyle(13, COLORS.textDim)
      )
      .setOrigin(0.5);
    this.add
      .text(
        VIEW_W / 2 + 110,
        288,
        `avg ${fmtAvg(init.teamTotals.b.average)} • ${init.teamTotals.b.shots} shots`,
        bodyStyle(13, COLORS.textDim)
      )
      .setOrigin(0.5);

    // ── Track card ──────────────────────────────────────────────
    const track = getTrack(init.trackId);
    makePanel(this, VIEW_W / 2, 392, VIEW_W - 40, 108);
    this.add.text(VIEW_W / 2, 366, `TODAY'S TRACK: ${track.name.toUpperCase()}`, titleStyle(15)).setOrigin(0.5);
    this.add.text(VIEW_W / 2, 394, track.tagline, bodyStyle(13, COLORS.textDim)).setOrigin(0.5);
    this.add
      .text(
        VIEW_W / 2,
        424,
        init.activeModifier
          ? `${init.activeModifier.emoji} Community modifier: ${init.activeModifier.name}`
          : '🗳️ No community modifier today. Vote after your shot!',
        bodyStyle(13, init.activeModifier ? COLORS.accent : COLORS.textDim)
      )
      .setOrigin(0.5);

    // ── Actions ─────────────────────────────────────────────────
    if (!played) {
      this.add.text(VIEW_W / 2, 486, 'PICK YOUR SIDE — ONE SHOT PER DAY', titleStyle(16)).setOrigin(0.5);
      makeButton(this, VIEW_W / 2 - 105, 560, 190, 78, `Shoot for\n${teamA.flag} ${teamA.name}`, () =>
        this.startShot(teamA.id)
      );
      makeButton(this, VIEW_W / 2 + 105, 560, 190, 78, `Shoot for\n${teamB.flag} ${teamB.name}`, () =>
        this.startShot(teamB.id)
      );
    } else {
      const shot = init.yourShot!;
      const team = getTeam(shot.teamId);
      makePanel(this, VIEW_W / 2, 540, VIEW_W - 40, 96);
      this.add
        .text(
          VIEW_W / 2,
          520,
          `You already shot for ${team.flag} ${team.name} today:`,
          bodyStyle(14, COLORS.textDim)
        )
        .setOrigin(0.5);
      this.add
        .text(
          VIEW_W / 2,
          552,
          `${shot.result.score} pts • ${Math.round(shot.result.distanceToTarget)} cm from the target`,
          { ...titleStyle(18), color: COLORS.accent }
        )
        .setOrigin(0.5);
      makeButton(this, VIEW_W / 2 - 105, 630, 200, 54, '📺 Watch your\nshot again', () => {
        const s = getSession();
        s.chosenTeamId = shot.teamId;
        s.lastShot = shot;
        s.replay = true;
        s.practice = false;
        this.scene.start('Shot');
      }, { textSize: 15 });
      makeButton(
        this,
        VIEW_W / 2 + 105,
        630,
        200,
        54,
        '🏋️ Practice throws\n(they don’t count)',
        () => {
          const s = getSession();
          s.chosenTeamId = shot.teamId;
          s.replay = false;
          s.practice = true;
          delete s.lastShot;
          this.scene.start('Shot');
        },
        { fill: 0x3a5a4d, textSize: 15, textColor: '#f4efe2' }
      );
    }

    makeButton(
      this,
      VIEW_W / 2,
      played ? 706 : 668,
      260,
      50,
      '🏆 World Championship bracket',
      () => this.scene.start('Bracket'),
      { fill: 0x4a5568, textSize: 17 }
    );

    this.add
      .text(
        VIEW_W / 2,
        VIEW_H - 64,
        played
          ? 'Come back tomorrow for the next round.\nYour nation needs you.'
          : 'Your shot counts toward your team average.\nChoose wisely. Push stupidly.',
        bodyStyle(14, COLORS.textDim)
      )
      .setOrigin(0.5);
  }

  private startShot(teamId: string) {
    const s = getSession();
    s.chosenTeamId = teamId;
    s.replay = false;
    s.practice = false;
    delete s.lastShot;
    this.scene.start('Shot');
  }

  private drawBackdrop() {
    const g = this.add.graphics();
    g.fillStyle(COLORS.asphaltLight, 1);
    for (let i = 0; i < 40; i++) {
      const x = (i * 137) % VIEW_W;
      const y = (i * 211) % VIEW_H;
      g.fillCircle(x, y, 1.5);
    }
    g.lineStyle(3, COLORS.line, 0.06);
    for (let y = 100; y < VIEW_H; y += 160) {
      g.lineBetween(0, y, VIEW_W, y);
    }
  }
}
