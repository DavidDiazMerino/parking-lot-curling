import * as Phaser from 'phaser';
import type { PlayerShotRecord } from '../../shared/api';
import {
  LANE_LENGTH,
  LANE_WIDTH,
  applyModifier,
  createRng,
  getCart,
  getTeam,
  getTrack,
  simulateShot,
} from '../../shared/game';
import type { Rng, ShotEvent, Track, TrackTheme, TrajectoryPoint } from '../../shared/game';
import { eventSfx, sfx } from '../audio';
import { sendShot } from '../net';
import { getSession } from '../state';
import { COLORS, FONT, VIEW_H, VIEW_W, bodyStyle, makeButton, titleStyle } from '../ui';

/** cm → screen px */
const S = VIEW_W / LANE_WIDTH; // 0.8
const WORLD_H = LANE_LENGTH * S; // 1600
const PLAYBACK_SPEED = 1.2;

export class ShotScene extends Phaser.Scene {
  private cart!: Phaser.GameObjects.Image;
  private aimArrow!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Container;
  private hudHint!: Phaser.GameObjects.Text;
  private hudReadout!: Phaser.GameObjects.Text;
  private powerFill!: Phaser.GameObjects.Rectangle;

  private aiming = false;
  private aimStart = new Phaser.Math.Vector2();
  private angleDeg = 0;
  private power = 0;
  private locked = false;

  private elapsedSim = 0;
  private playing = false;
  private playScale = 1;
  private slowMoFired = false;
  private trajectory: TrajectoryPoint[] = [];
  private trajIdx = 0;
  private eventQueue: ShotEvent[] = [];
  private floatCount = 0;
  private lastRattle = 0;
  private lastSkid = 0;
  private skidG!: Phaser.GameObjects.Graphics;
  private aimAnchorG!: Phaser.GameObjects.Graphics;
  private cartShadow!: Phaser.GameObjects.Ellipse;

  constructor() {
    super('Shot');
  }

  create() {
    const { init, replay, lastShot } = getSession();
    this.aiming = false;
    this.locked = false;
    this.playing = false;
    this.trajIdx = 0;
    this.floatCount = 0;

    const cam = this.cameras.main;
    cam.setBackgroundColor(COLORS.asphalt);
    cam.setBounds(0, 0, VIEW_W, WORLD_H);
    cam.setZoom(1);
    cam.scrollY = WORLD_H - VIEW_H;

    const track = applyModifier(getTrack(init.trackId), init.activeModifier);
    this.drawLane(track);

    const launch = this.cmToPx(LANE_WIDTH / 2, LANE_LENGTH - 120);
    this.skidG = this.add.graphics().setDepth(5);
    this.cartShadow = this.add
      .ellipse(launch.x + 4, launch.y + 10, 58, 78, 0x000000, 0.3)
      .setDepth(8);
    const cartKey = this.textures.exists('cart_img') ? 'cart_img' : 'cart';
    this.cart = this.add.image(launch.x, launch.y, cartKey).setDepth(10);
    if (cartKey === 'cart_img') this.cart.setDisplaySize(78, 92);
    this.aimArrow = this.add.graphics().setDepth(9);
    this.aimAnchorG = this.add.graphics().setScrollFactor(0).setDepth(29);

    this.buildHud();

    if (replay && lastShot) {
      this.locked = true;
      this.hudHint.setText('REPLAY — your shot of the day');
      this.time.delayedCall(700, () => this.animate(lastShot));
    } else {
      if (getSession().practice) {
        this.hudHint.setText('🏋️ PRACTICE — drag back anywhere, throws don’t count');
        this.enableAiming();
        this.maybeShowTutorial();
      } else {
        this.enableAiming();
        if (!this.maybeShowTutorial()) this.showScoutingReport(track);
      }
    }
  }

  /** Pre-shot intel card: know your cart, fear your track. Official shots only. */
  private showScoutingReport(track: Track) {
    const { init, chosenTeamId } = getSession();
    const team = getTeam(chosenTeamId ?? init.bracket.today.teamAId);
    const cart = getCart(team.cartId);

    const bar = (v: number) => '▮'.repeat(Math.max(1, Math.round(v * 5))) + '▯'.repeat(5 - Math.max(1, Math.round(v * 5)));
    const weightN = (cart.weight - 14) / (48 - 14);
    const driftN = (cart.drift - 0.02) / (0.55 - 0.02);
    const chaosN = cart.chaos;
    const grip = track.friction * cart.friction;
    const surface =
      grip < 0.75 ? 'slick as regret' : grip < 1 ? 'slippery' : grip < 1.15 ? 'honest asphalt' : 'grippy and rude';
    const windAbs = Math.abs(track.wind);
    const windTxt =
      windAbs < 10
        ? 'calm'
        : `${windAbs < 35 ? 'breeze' : 'STRONG'} pushing ${track.wind > 0 ? 'RIGHT →' : '← LEFT'}`;

    this.locked = true;
    const scrim = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x000000, 0.66)
      .setScrollFactor(0)
      .setDepth(40);
    const panel = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2 - 10, VIEW_W - 60, 360, COLORS.panel, 0.97)
      .setStrokeStyle(2, COLORS.panelLine)
      .setScrollFactor(0)
      .setDepth(41);
    const title = this.add
      .text(VIEW_W / 2, VIEW_H / 2 - 155, '📋 SCOUTING REPORT', titleStyle(20))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const cartLine = this.add
      .text(VIEW_W / 2, VIEW_H / 2 - 118, `${cart.emoji} ${cart.name}`, {
        ...titleStyle(15),
        color: COLORS.accent,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const stats = this.add
      .text(
        VIEW_W / 2,
        VIEW_H / 2 - 38,
        `Weight       ${bar(weightN)}  ${weightN > 0.6 ? 'tank' : weightN > 0.3 ? 'normal' : 'featherweight'}\n` +
          `Cursed wheel ${bar(driftN)}  ${driftN > 0.6 ? 'possessed' : driftN > 0.3 ? 'opinionated' : 'loyal'}\n` +
          `Chaos        ${bar(chaosN)}  ${chaosN > 0.5 ? 'anything can happen' : chaosN > 0.25 ? 'mildly unhinged' : 'professional'}`,
        { fontFamily: 'Consolas, Courier New, monospace', fontSize: '14px', color: COLORS.textMain, align: 'left' }
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const conditions = this.add
      .text(
        VIEW_W / 2,
        VIEW_H / 2 + 42,
        `🌬️ Wind: ${windTxt}\n🛣️ Surface: ${surface}\n🎲 Wheel's mood today: classified`,
        bodyStyle(14)
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const btn = makeButton(
      this,
      VIEW_W / 2,
      VIEW_H / 2 + 128,
      200,
      48,
      "Let's roll 🛒",
      () => {
        for (const o of [scrim, panel, title, cartLine, stats, conditions]) o.destroy();
        btn.container.destroy();
        this.locked = false;
      },
      { fixed: true }
    );
    btn.container.setScrollFactor(0).setDepth(42);
  }

  /** First-timer overlay: three steps, one tap to dismiss. Returns true if shown. */
  private maybeShowTutorial(): boolean {
    try {
      if (localStorage.getItem('plc-tut')) return false;
    } catch {
      return false;
    }
    this.locked = true;
    const scrim = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x000000, 0.72)
      .setScrollFactor(0)
      .setDepth(40);
    const panel = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2 - 20, VIEW_W - 70, 320, COLORS.panel, 0.97)
      .setStrokeStyle(2, COLORS.panelLine)
      .setScrollFactor(0)
      .setDepth(41);
    const title = this.add
      .text(VIEW_W / 2, VIEW_H / 2 - 140, '🛒 HOW TO SHOOT', titleStyle(22))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const steps = this.add
      .text(
        VIEW_W / 2,
        VIEW_H / 2 - 45,
        '① Put your finger ANYWHERE\n\n② Drag BACK — sets angle & power\n\n③ Release to launch the cart',
        bodyStyle(17)
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const goal = this.add
      .text(
        VIEW_W / 2,
        VIEW_H / 2 + 55,
        'Park it closest to the bullseye 🎯\nBeware: your cart has opinions.',
        bodyStyle(14, COLORS.textDim)
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(42);
    const btn = makeButton(
      this,
      VIEW_W / 2,
      VIEW_H / 2 + 115,
      180,
      46,
      'Got it!',
      () => {
        try {
          localStorage.setItem('plc-tut', '1');
        } catch {
          // no storage — they'll just see it again
        }
        for (const o of [scrim, panel, title, steps, goal]) o.destroy();
        btn.container.destroy();
        this.locked = false;
      },
      { fixed: true }
    );
    btn.container.setScrollFactor(0).setDepth(42);
    return true;
  }

  // ── Aiming ─────────────────────────────────────────────────────

  private enableAiming() {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.locked) return;
      this.aiming = true;
      this.aimStart.set(p.x, p.y);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.aiming || this.locked) return;
      this.updateAim(p);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.aiming || this.locked) return;
      this.aiming = false;
      this.updateAim(p);
      this.aimAnchorG.clear();
      if (this.power >= 5) {
        void this.fire();
      } else {
        this.aimArrow.clear();
        this.setReadout(0, 0);
      }
    });
  }

  private updateAim(p: Phaser.Input.Pointer) {
    // Pull-back slingshot: drag anywhere, vector from current pointer back to start.
    const pull = new Phaser.Math.Vector2(this.aimStart.x - p.x, this.aimStart.y - p.y);
    const len = pull.length();
    this.power = Phaser.Math.Clamp((len - 10) / 2.2, 0, 100);
    if (len > 4) {
      const deg = Phaser.Math.RadToDeg(Math.atan2(pull.x, -pull.y));
      this.angleDeg = Phaser.Math.Clamp(deg, -45, 45);
    }
    this.setReadout(this.angleDeg, this.power);
    this.drawAimAnchor(p);
    this.drawAimArrow();
  }

  /** Screen-space slingshot band: ring where the finger landed, line to it. */
  private drawAimAnchor(p: Phaser.Input.Pointer) {
    const g = this.aimAnchorG;
    g.clear();
    if (!this.aiming) return;
    g.lineStyle(2, 0xffffff, 0.35);
    g.strokeCircle(this.aimStart.x, this.aimStart.y, 22);
    g.fillStyle(0xffffff, 0.18);
    g.fillCircle(this.aimStart.x, this.aimStart.y, 22);
    g.lineStyle(3, 0xffffff, 0.3);
    g.lineBetween(this.aimStart.x, this.aimStart.y, p.x, p.y);
    g.fillStyle(0xffa62b, 0.9);
    g.fillCircle(p.x, p.y, 7);
  }

  private drawAimArrow() {
    const g = this.aimArrow;
    g.clear();
    if (this.power < 3) return;
    const rad = Phaser.Math.DegToRad(this.angleDeg);
    const dir = new Phaser.Math.Vector2(Math.sin(rad), -Math.cos(rad));
    const from = new Phaser.Math.Vector2(this.cart.x, this.cart.y - 40);
    const len = 50 + this.power * 2.4;
    const to = from.clone().add(dir.clone().scale(len));
    const color = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x7bd88f),
      Phaser.Display.Color.ValueToColor(0xff6b5e),
      100,
      this.power
    );
    const c = Phaser.Display.Color.GetColor(color.r, color.g, color.b);

    g.lineStyle(5, c, 0.9);
    const dashes = Math.floor(len / 18);
    for (let i = 0; i < dashes; i++) {
      const a = from.clone().add(dir.clone().scale(i * 18));
      const b = from.clone().add(dir.clone().scale(i * 18 + 10));
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
    // arrowhead
    const left = dir.clone().rotate(Phaser.Math.DegToRad(150)).scale(16);
    const right = dir.clone().rotate(Phaser.Math.DegToRad(-150)).scale(16);
    g.lineStyle(5, c, 1);
    g.lineBetween(to.x, to.y, to.x + left.x, to.y + left.y);
    g.lineBetween(to.x, to.y, to.x + right.x, to.y + right.y);

    this.cart.setRotation(rad);
  }

  private async fire() {
    this.locked = true;
    this.aimArrow.clear();
    this.hudHint.setText('The stadium falls silent…');
    sfx(this, 'launch', { volume: 0.7, detune: -200 });

    const session = getSession();
    const teamId = session.chosenTeamId ?? session.init.bracket.today.teamAId;

    if (session.practice) {
      // Exhibition throw: pure local simulation, fresh chaos every time.
      const team = getTeam(teamId);
      const result = simulateShot(
        {
          angleDeg: Math.round(this.angleDeg * 10) / 10,
          power: Math.round(this.power),
          cartId: team.cartId,
          seedKey: `practice:${Date.now()}`,
          ...(session.init.activeModifier ? { modifierId: session.init.activeModifier.id } : {}),
        },
        getTrack(session.init.trackId),
        getCart(team.cartId)
      );
      session.lastShot = {
        teamId,
        angleDeg: Math.round(this.angleDeg * 10) / 10,
        power: Math.round(this.power),
        result,
        narrative: '',
      };
      this.animate(session.lastShot);
      return;
    }

    try {
      const res = await sendShot(
        { angleDeg: Math.round(this.angleDeg * 10) / 10, power: Math.round(this.power), teamId },
        session.init
      );
      session.lastShot = res.shot;
      session.teamTotals = res.teamTotals;
      session.leaderboard = res.leaderboard;
      session.streak = res.streak;
      session.replay = res.alreadyPlayed;
      // Keep init coherent so the match screen reflects the played state.
      session.init = {
        ...session.init,
        yourShot: res.shot,
        teamTotals: res.teamTotals,
        leaderboard: res.leaderboard,
        streak: res.streak,
      };
      if (res.alreadyPlayed) {
        this.hudHint.setText('You had already shot today — replaying it.');
      }
      this.animate(res.shot);
    } catch {
      this.hudHint.setText('The referee lost the ball. Try reopening the post.');
      this.locked = false;
    }
  }

  // ── Playback ───────────────────────────────────────────────────

  private animate(shot: PlayerShotRecord) {
    this.trajectory = shot.result.trajectory;
    this.eventQueue = [...shot.result.events].sort((a, b) => a.t - b.t);
    this.trajIdx = 0;
    this.elapsedSim = 0;
    this.playScale = 1;
    this.slowMoFired = false;
    this.playing = true;
    this.hudReadout.setText(`angle ${shot.angleDeg > 0 ? '+' : ''}${Math.round(shot.angleDeg)}°  power ${Math.round(shot.power)}%`);
    this.powerFill.width = (Math.round(shot.power) / 100) * 156;
    this.cameras.main.startFollow(this.cart, true, 0.12, 0.12);
  }

  override update(_time: number, delta: number) {
    if (!this.playing || this.trajectory.length < 2) return;
    this.elapsedSim += (delta / 1000) * PLAYBACK_SPEED * this.playScale;
    const elapsed = this.elapsedSim;

    while (
      this.trajIdx < this.trajectory.length - 2 &&
      (this.trajectory[this.trajIdx + 1]?.t ?? Infinity) < elapsed
    ) {
      this.trajIdx++;
    }
    const a = this.trajectory[this.trajIdx]!;
    const b = this.trajectory[Math.min(this.trajIdx + 1, this.trajectory.length - 1)]!;
    const span = Math.max(1e-4, b.t - a.t);
    const f = Phaser.Math.Clamp((elapsed - a.t) / span, 0, 1);

    const pos = this.cmToPx(
      Phaser.Math.Linear(a.x, b.x, f),
      Phaser.Math.Linear(a.y, b.y, f)
    );
    this.cart.setPosition(pos.x, pos.y);
    const heading = Phaser.Math.Angle.RotateTo(
      this.cart.rotation,
      Phaser.Math.DegToRad(Phaser.Math.Linear(a.heading, b.heading, f)),
      0.2
    );
    this.cart.setRotation(heading);

    this.cartShadow.setPosition(pos.x + 4, pos.y + 10);
    this.cartShadow.setRotation(heading);

    const speed = Phaser.Math.Linear(a.speed, b.speed, f);

    // Drama: when the cart limps toward the house, the world slows down.
    if (!this.slowMoFired && speed > 0 && speed < 650) {
      const { init } = getSession();
      const cmX = Phaser.Math.Linear(a.x, b.x, f);
      const cmY = Phaser.Math.Linear(a.y, b.y, f);
      const distToTarget = Math.hypot(cmX - init.track.target.x, cmY - init.track.target.y);
      if (distToTarget < 420) {
        this.slowMoFired = true;
        this.playScale = 0.45;
        this.cameras.main.zoomTo(1.25, 600, 'Sine.easeInOut');
        sfx(this, 'crowd_soft', { volume: 0.25 });
        this.showEvent({
          t: elapsed,
          kind: 'chaos',
          text: 'The crowd holds its breath…',
          at: { x: cmX, y: cmY - 60 },
        });
      }
    }

    // Wheel rattle — a shopping cart is never silent.
    if (speed > 250 && this.time.now - this.lastRattle > 300) {
      this.lastRattle = this.time.now;
      this.floatCount++;
      sfx(this, `rattle_${this.floatCount % 2}`, {
        volume: Math.min(0.22, speed / 6000),
        detune: -600 + (this.floatCount % 5) * 150,
        rate: 1.3,
      });
    }
    // Skid marks under the rear wheels while the cart slides.
    if (speed > 150 && this.time.now - this.lastSkid > 40) {
      this.lastSkid = this.time.now;
      const sin = Math.sin(heading);
      const cos = Math.cos(heading);
      for (const side of [-11, 11]) {
        this.skidG.fillStyle(0x0c0d10, 0.28);
        this.skidG.fillCircle(pos.x + cos * side + sin * 26, pos.y + sin * side - cos * 26, 2.4);
      }
    }

    while (this.eventQueue.length > 0 && (this.eventQueue[0]?.t ?? Infinity) <= elapsed) {
      const ev = this.eventQueue.shift()!;
      if (ev.kind !== 'stop') this.showEvent(ev);
    }

    const last = this.trajectory[this.trajectory.length - 1]!;
    if (elapsed >= last.t + 0.15) {
      this.playing = false;
      const final = this.cmToPx(last.x, last.y);
      this.cart.setPosition(final.x, final.y);
      this.finish();
    }
  }

  private showEvent(ev: ShotEvent) {
    const at = this.cmToPx(ev.at.x, ev.at.y);
    this.floatCount++;
    const offset = this.floatCount % 2 === 0 ? 60 : -60;
    const txt = this.add
      .text(Phaser.Math.Clamp(at.x + offset, 110, VIEW_W - 110), at.y - 30, ev.text, {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: ev.kind === 'chaos' ? COLORS.accent : '#ffffff',
        align: 'center',
        wordWrap: { width: 200 },
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: txt,
      y: at.y - 95,
      alpha: 0,
      duration: 1600,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
    eventSfx(this, ev.kind, ev.text, this.floatCount);
    if (ev.kind === 'wall' || ev.kind === 'obstacle') {
      this.cameras.main.shake(120, 0.004);
      if (ev.kind === 'wall' || ev.text.startsWith('Bounces') || ev.text.startsWith('Rattles')) {
        this.burst(at.x, at.y, 'spark', 7, [0xffd27a, 0xffffff, 0xff9d5c]);
      }
      if (ev.text.startsWith('Splashes')) {
        this.burst(at.x, at.y, 'spark', 8, [0x4a7fb5, 0x77aad6, 0x2c5f8a]);
      }
    }
  }

  /** Tween-based particle burst — no emitter API, no surprises. */
  private burst(x: number, y: number, texture: string, count: number, tints: number[]) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.7;
      const dist = 24 + Math.random() * 42;
      const p = this.add
        .image(x, y, texture)
        .setDepth(18)
        .setTint(tints[i % tints.length]!)
        .setScale(0.6 + Math.random() * 0.7);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.1,
        angle: Math.random() * 360,
        duration: 380 + Math.random() * 240,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private finish() {
    const { init, lastShot } = getSession();
    const shot = lastShot!;
    const cam = this.cameras.main;
    cam.stopFollow();

    const target = this.cmToPx(init.track.target.x, init.track.target.y);
    const final = this.cmToPx(shot.result.finalX, shot.result.finalY);

    // Distance line
    const g = this.add.graphics().setDepth(15);
    g.lineStyle(3, 0xffffff, 0.85);
    const dir = new Phaser.Math.Vector2(target.x - final.x, target.y - final.y);
    const dist = dir.length();
    if (dist > 2) {
      dir.normalize();
      for (let d = 0; d < dist; d += 14) {
        const p1 = new Phaser.Math.Vector2(final.x, final.y).add(dir.clone().scale(d));
        const p2 = new Phaser.Math.Vector2(final.x, final.y).add(
          dir.clone().scale(Math.min(d + 7, dist))
        );
        g.lineBetween(p1.x, p1.y, p2.x, p2.y);
      }
    }
    const mid = new Phaser.Math.Vector2((final.x + target.x) / 2, (final.y + target.y) / 2);
    this.add
      .text(mid.x, mid.y - 24, `${Math.round(shot.result.distanceToTarget)} cm`, {
        fontFamily: FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(20);

    const zoom = Phaser.Math.Clamp(VIEW_H / (dist + 420), 1, 2);
    // The result sheet covers the bottom ~500px — aim the camera at the strip
    // that stays visible above it so the cart and house get breathing room.
    const focusY = mid.y - 245 / zoom;
    cam.pan(mid.x, focusY, 700, 'Cubic.easeInOut');
    cam.zoomTo(zoom, 700, 'Cubic.easeInOut');
    this.hud.setVisible(false);

    // The crowd always reacts. How kindly depends on the shot.
    if (shot.result.inHouse) {
      sfx(this, 'cheer', { volume: shot.result.bullseye ? 0.95 : 0.7 });
      if (shot.result.bullseye) sfx(this, 'bell', { volume: 0.8 });
      this.time.delayedCall(300, () => {
        this.burst(target.x, target.y, 'confetti', 16, [0xffa62b, 0x7bd88f, 0xd7402b, 0x2c5f8a, 0xece7da]);
      });
    } else if (shot.result.distanceToTarget < 280) {
      sfx(this, 'crowd_soft', { volume: 0.55 });
    } else {
      sfx(this, 'crowd_soft', { volume: 0.3, detune: -350, rate: 0.85 });
      sfx(this, 'hit_wood', { volume: 0.3, detune: -700, rate: 0.8 });
    }

    this.time.delayedCall(getSession().practice ? 1100 : 1400, () => {
      this.scene.launch('Result');
    });
  }

  // ── Drawing ────────────────────────────────────────────────────

  private cmToPx(x: number, y: number): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(x * S, y * S);
  }

  private drawLane(track: Track) {
    const { obstacles, target, theme } = track;
    const g = this.add.graphics().setDepth(0);
    const rng = createRng(`decor-${track.id}`);

    // Floor with speckle
    g.fillStyle(theme.floor, 1);
    g.fillRect(0, 0, VIEW_W, WORLD_H);
    g.fillStyle(theme.floorLight, 1);
    for (let i = 0; i < 260; i++) {
      const x = (i * 197 + 43) % VIEW_W;
      const y = (i * 331 + 91) % WORLD_H;
      g.fillCircle(x, y, 1.6);
    }

    if (theme.indoor) {
      // Supermarket tile grid
      g.lineStyle(2, theme.line, 0.35);
      for (let y = 0; y < WORLD_H; y += 100) g.lineBetween(13, y, VIEW_W - 13, y);
      for (let x = 63; x < VIEW_W - 13; x += 100) g.lineBetween(x, 0, x, WORLD_H);
      // Ceiling strip-light reflections
      for (let i = 0; i < 5; i++) {
        g.fillStyle(0xf2f7ff, 0.05);
        g.fillRect(VIEW_W / 2 - 60, 140 + i * 320, 120, 200);
      }
    } else {
      // Sodium lamp pools — night game at the superstore.
      for (let i = 0; i < 5; i++) {
        const ly = 220 + i * 330;
        const lx = i % 2 === 0 ? 90 : VIEW_W - 90;
        for (const [r, alpha] of [
          [170, 0.045],
          [110, 0.05],
          [60, 0.06],
        ] as const) {
          g.fillStyle(0xffb84d, alpha);
          g.fillCircle(lx, ly, r);
        }
        g.fillStyle(0xffe0a3, 0.5);
        g.fillCircle(lx, ly, 5);
      }
      // Parking stall lines on both sides
      g.lineStyle(4, theme.line, 0.22);
      for (let y = 80; y < WORLD_H - 200; y += 110) {
        g.lineBetween(16, y, 90, y);
        g.lineBetween(VIEW_W - 90, y, VIEW_W - 16, y);
      }
    }

    // Faint centre guide
    g.lineStyle(3, theme.line, 0.08);
    for (let y = 40; y < WORLD_H; y += 44) {
      g.lineBetween(VIEW_W / 2, y, VIEW_W / 2, y + 20);
    }

    // Edges: striped curbs outdoors, shelf/counter bands indoors
    const stripe = theme.indoor ? 90 : 44;
    for (let y = 0; y < WORLD_H; y += stripe) {
      const a = Math.floor(y / stripe) % 2 === 0;
      g.fillStyle(a ? theme.edgeA : theme.edgeB, 1);
      g.fillRect(0, y, 13, stripe);
      g.fillRect(VIEW_W - 13, y, 13, stripe);
    }

    this.drawDecor(g, theme, rng);

    // Start line
    const startY = (LANE_LENGTH - 60) * S;
    g.lineStyle(4, theme.line, 0.7);
    g.lineBetween(20, startY, VIEW_W - 20, startY);

    // The house (target rings)
    const t = this.cmToPx(target.x, target.y);
    const r = target.radius * S;
    // Stadium-light glow + drop shadow so the house pops from the asphalt.
    g.fillStyle(0xffe9c2, 0.07);
    g.fillCircle(t.x, t.y, r * 1.7);
    g.fillStyle(0xffe9c2, 0.09);
    g.fillCircle(t.x, t.y, r * 1.35);
    g.fillStyle(0x000000, 0.35);
    g.fillCircle(t.x + 5, t.y + 7, r * 1.02);
    g.fillStyle(COLORS.ringBlue, 0.9);
    g.fillCircle(t.x, t.y, r);
    g.fillStyle(COLORS.ringWhite, 0.95);
    g.fillCircle(t.x, t.y, r * 0.66);
    g.fillStyle(COLORS.ringRed, 0.95);
    g.fillCircle(t.x, t.y, r * 0.33);
    g.fillStyle(COLORS.ringWhite, 1);
    g.fillCircle(t.x, t.y, 5);
    g.lineStyle(2, COLORS.line, 0.5);
    g.strokeCircle(t.x, t.y, r);

    // Obstacles
    const PROP_TEX: Record<string, string> = {
      cone: 'prop_cone',
      magnet: 'prop_promo',
      bump: 'prop_pothole',
      puddle: 'prop_puddle',
      ice: 'prop_ice',
    };
    for (const ob of obstacles) {
      const p = this.cmToPx(ob.x, ob.y);
      const rr = ob.radius * S;
      const tex = PROP_TEX[ob.kind];
      if (tex && this.textures.exists(tex)) {
        const img = this.add.image(p.x, p.y, tex).setDepth(ob.kind === 'cone' ? 3 : 1);
        if (ob.kind === 'cone') img.setDisplaySize(rr * 2.3, rr * 2.3);
        else if (ob.kind === 'magnet') {
          img.setDisplaySize(88, 110);
          g.lineStyle(2, 0xffe9b0, 0.45);
          g.strokeCircle(p.x, p.y, rr);
        } else if (ob.kind === 'puddle') img.setDisplaySize(rr * 2, rr * 1.6);
        else img.setDisplaySize(rr * 1.9, rr * 1.9);
        this.add
          .text(p.x, p.y + Math.max(rr, 55) + 12, ob.label, {
            fontFamily: FONT,
            fontSize: '11px',
            color: COLORS.textDim,
          })
          .setOrigin(0.5)
          .setDepth(2);
        continue;
      }
      if (ob.kind === 'puddle') {
        g.fillStyle(0x24405e, 0.6);
        g.fillEllipse(p.x, p.y, rr * 2, rr * 1.4);
        g.lineStyle(2, 0x3f6ea5, 0.5);
        g.strokeEllipse(p.x, p.y, rr * 2, rr * 1.4);
        this.obstacleEmoji(p, '💦');
      } else if (ob.kind === 'ice') {
        g.fillStyle(0xcfe8ff, 0.28);
        g.fillCircle(p.x, p.y, rr);
        g.lineStyle(2, 0xffffff, 0.35);
        g.strokeCircle(p.x, p.y, rr);
        this.obstacleEmoji(p, '❄️');
      } else if (ob.kind === 'bump') {
        g.fillStyle(0x453a30, 0.85);
        g.fillCircle(p.x, p.y, rr);
        g.lineStyle(3, 0x5f5142, 0.9);
        g.strokeCircle(p.x, p.y, rr * 0.6);
        this.obstacleEmoji(p, '⚠️');
      } else if (ob.kind === 'magnet') {
        g.fillStyle(0xf2c14e, 0.9);
        g.fillRoundedRect(p.x - 30, p.y - 24, 60, 48, 8);
        this.add
          .text(p.x, p.y, '3×2', {
            fontFamily: FONT,
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#b0392a',
          })
          .setOrigin(0.5)
          .setDepth(2);
        g.lineStyle(2, 0xffe9b0, 0.6);
        g.strokeCircle(p.x, p.y, rr);
      } else if (ob.kind === 'cone') {
        g.fillStyle(0xff7f2a, 1);
        g.fillTriangle(p.x, p.y - rr, p.x - rr * 0.8, p.y + rr * 0.7, p.x + rr * 0.8, p.y + rr * 0.7);
        g.fillStyle(0xffffff, 0.9);
        g.fillRect(p.x - rr * 0.45, p.y - rr * 0.15, rr * 0.9, rr * 0.28);
      }
      // Obstacle label
      this.add
        .text(p.x, p.y + rr + 14, ob.label, {
          fontFamily: FONT,
          fontSize: '11px',
          color: COLORS.textDim,
        })
        .setOrigin(0.5)
        .setDepth(2);
    }
  }

  /** Per-track flavor scattered on the floor, deterministic per track id. */
  private drawDecor(g: Phaser.GameObjects.Graphics, theme: TrackTheme, rng: Rng) {
    switch (theme.decor) {
      case 'frost': {
        for (let i = 0; i < 14; i++) {
          g.fillStyle(0xdfeaf5, rng.range(0.04, 0.09));
          g.fillCircle(rng.range(40, VIEW_W - 40), rng.range(60, WORLD_H - 120), rng.range(30, 95));
        }
        for (let i = 0; i < 50; i++) {
          g.fillStyle(0xffffff, rng.range(0.15, 0.35));
          g.fillCircle(rng.range(20, VIEW_W - 20), rng.range(20, WORLD_H - 20), 1.2);
        }
        break;
      }
      case 'sheen': {
        for (let i = 0; i < 9; i++) {
          const y = rng.range(100, WORLD_H - 150);
          g.lineStyle(rng.range(6, 14), 0xffffff, 0.045);
          g.lineBetween(rng.range(30, 150), y + 80, rng.range(VIEW_W - 150, VIEW_W - 30), y - 80);
        }
        break;
      }
      case 'leaves': {
        g.lineStyle(2, 0xffffff, 0.05);
        for (let i = 0; i < 12; i++) {
          const y = rng.range(50, WORLD_H - 50);
          g.lineBetween(rng.range(20, 200), y, rng.range(240, VIEW_W - 20), y - rng.range(10, 30));
        }
        for (let i = 0; i < 22; i++) {
          g.fillStyle(rng.pick([0xb0682a, 0x8a5a24, 0x996633, 0x7a6a2a]), 0.85);
          g.fillEllipse(rng.range(25, VIEW_W - 25), rng.range(40, WORLD_H - 60), rng.range(7, 11), rng.range(3, 5));
        }
        break;
      }
      case 'grime': {
        for (let i = 0; i < 11; i++) {
          g.fillStyle(0x101116, rng.range(0.35, 0.55));
          g.fillEllipse(rng.range(40, VIEW_W - 40), rng.range(80, WORLD_H - 120), rng.range(40, 110), rng.range(25, 60));
        }
        g.lineStyle(2, 0x15161a, 0.85);
        for (let i = 0; i < 8; i++) {
          const x = rng.range(30, VIEW_W - 90);
          const y = rng.range(60, WORLD_H - 80);
          g.lineBetween(x, y, x + rng.range(20, 60), y + rng.range(-25, 25));
          g.lineBetween(x + rng.range(20, 60), y + rng.range(-25, 25), x + rng.range(50, 90), y + rng.range(-15, 15));
        }
        break;
      }
      case 'mallshine': {
        g.lineStyle(40, 0xffffff, 0.035);
        g.lineBetween(60, WORLD_H, VIEW_W - 60, 0);
        g.lineStyle(16, 0xffffff, 0.05);
        g.lineBetween(140, WORLD_H, VIEW_W - 10, 0);
        // planters along the edges
        for (let i = 0; i < 6; i++) {
          const y = 200 + i * 260;
          const x = i % 2 === 0 ? 38 : VIEW_W - 38;
          g.fillStyle(0x5a5348, 1);
          g.fillCircle(x, y, 13);
          g.fillStyle(0x2e5236, 1);
          g.fillCircle(x, y, 9);
          g.fillStyle(0x3c6b46, 1);
          g.fillCircle(x - 4, y - 4, 4);
          g.fillCircle(x + 4, y - 2, 4);
        }
        break;
      }
      case 'checkout': {
        // abandoned checkout counters along the sides
        for (let i = 0; i < 6; i++) {
          const y = 180 + i * 270;
          const x = i % 2 === 0 ? 52 : VIEW_W - 52;
          g.fillStyle(0x000000, 0.3);
          g.fillRect(x - 32, y - 12 + 5, 68, 30);
          g.fillStyle(0x46586b, 1);
          g.fillRect(x - 34, y - 15, 68, 30);
          g.fillStyle(0x2a3542, 1);
          g.fillRect(x - 28, y - 9, 56, 10); // belt
          g.fillStyle(0xd9a521, 1);
          g.fillRect(x - 34, y - 15, 8, 30); // closed-lane sign post
        }
        break;
      }
      case 'hail': {
        for (let i = 0; i < 3; i++) {
          g.fillStyle(0xe8f2fa, 0.1);
          g.fillEllipse(rng.range(60, VIEW_W - 60), rng.range(150, WORLD_H - 200), rng.range(90, 160), rng.range(50, 90));
        }
        for (let i = 0; i < 130; i++) {
          g.fillStyle(0xffffff, rng.range(0.2, 0.5));
          g.fillCircle(rng.range(16, VIEW_W - 16), rng.range(16, WORLD_H - 16), rng.range(1, 3));
        }
        break;
      }
    }
  }

  private obstacleEmoji(p: Phaser.Math.Vector2, emoji: string) {
    this.add.text(p.x, p.y, emoji, { fontSize: '24px' }).setOrigin(0.5).setDepth(2);
  }

  private buildHud() {
    const { init } = getSession();
    const teamA = getTeam(init.bracket.today.teamAId);
    const teamB = getTeam(init.bracket.today.teamBId);
    const you = getTeam(getSession().chosenTeamId ?? teamA.id);
    const track = getTrack(init.trackId);

    const top = this.add.rectangle(VIEW_W / 2, 44, VIEW_W, 88, COLORS.panel, 0.92);
    const l1 = this.add
      .text(
        VIEW_W / 2,
        26,
        `${init.bracket.today.label}: ${teamA.flag} ${teamA.name} vs ${teamB.flag} ${teamB.name}`,
        titleStyle(15)
      )
      .setOrigin(0.5);
    const l2 = this.add
      .text(
        VIEW_W / 2,
        52,
        `You shoot for ${you.flag} ${you.name} • ${track.name}` +
          (init.activeModifier ? ` • ${init.activeModifier.emoji} ${init.activeModifier.name}` : ''),
        bodyStyle(12, COLORS.textDim)
      )
      .setOrigin(0.5);

    // Readout + power bar live just under the header so they never cover the cart.
    this.hudReadout = this.add
      .text(VIEW_W / 2 - 60, 106, 'angle 0°  power 0%', bodyStyle(14, COLORS.textMain))
      .setOrigin(0.5);
    const barBg = this.add
      .rectangle(VIEW_W / 2 + 110, 106, 160, 16, 0x000000, 0.5)
      .setStrokeStyle(2, COLORS.panelLine);
    this.powerFill = this.add
      .rectangle(VIEW_W / 2 + 110 - 78, 106, 0, 10, 0xffa62b, 1)
      .setOrigin(0, 0.5);
    this.hudHint = this.add
      .text(
        VIEW_W / 2,
        VIEW_H - 28,
        '👆 Touch ANYWHERE, drag back like a slingshot, release!',
        bodyStyle(15)
      )
      .setOrigin(0.5);

    this.hud = this.add.container(0, 0, [top, l1, l2, barBg, this.powerFill, this.hudReadout, this.hudHint]);
    this.hud.setScrollFactor(0).setDepth(30);
  }

  private setReadout(angle: number, power: number) {
    this.hudReadout.setText(
      `angle ${angle > 0 ? '+' : ''}${Math.round(angle)}°  power ${Math.round(power)}%`
    );
    this.powerFill.width = (power / 100) * 156;
    this.powerFill.fillColor = power > 75 ? 0xff6b5e : power > 40 ? 0xffa62b : 0x7bd88f;
  }
}
