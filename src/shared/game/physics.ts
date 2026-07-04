import { createRng } from './rng';
import { getCart } from './carts';
import { applyModifier, getModifier, getTrack } from './tracks';
import type { Cart, ShotEvent, ShotInput, ShotResult, Track, TrajectoryPoint } from './types';
import { scoreShot } from './scoring';

const DT = 1 / 120;
const RECORD_EVERY = 4; // ~30 trajectory points per second
const MAX_SIM_SECONDS = 14;
const STOP_SPEED = 15; // cm/s
const CART_RADIUS = 30; // cm
const WALL_MARGIN = 25;
const FRICTION_DECEL = 320; // cm/s^2 at friction factor 1.0
const WALL_BOUNCE = 0.5;

export const MIN_LAUNCH_SPEED = 150;
export const POWER_TO_SPEED = 11; // v0 = MIN + power * this

const CHAOS_TEXTS = [
  'The left wheel has betrayed its nation!',
  'A pigeon lands on the cart. It offers no guidance.',
  'The cart briefly remembers the freezer aisle and shivers.',
  'Someone shouts "TECHNIQUE!" from the crowd.',
  'The loose watermelon shifts. The balance of power shifts with it.',
  'A distant PA announces an offer on batteries. Focus wavers.',
];

export const simulateShot = (
  input: ShotInput,
  trackOverride?: Track,
  cartOverride?: Cart
): ShotResult => {
  const cart = cartOverride ?? getCart(input.cartId);
  const baseTrack = trackOverride ?? getTrack('frozen-parking');
  const modifier = getModifier(input.modifierId);
  const track = applyModifier(baseTrack, modifier);

  const rng = createRng(`${input.seedKey}|${input.cartId}|${input.modifierId ?? 'none'}`);

  // Pre-draw every random value up front so the simulation is deterministic
  // no matter which branches the trajectory takes.
  const wobblePhase = rng.range(0, Math.PI * 2);
  const wobbleFreq = rng.range(2.2, 3.4);
  const driftBias = rng.chance(0.5) ? 1 : -1;
  const obstacleDeflect = track.obstacles.map(() => ({
    sign: rng.chance(0.5) ? 1 : -1,
    amount: rng.range(0.5, 1),
  }));
  const chaos = Math.min(1, cart.chaos + (modifier?.effect.chaosAdd ?? 0));
  const chaosEvents = [0, 1]
    .filter(() => rng.chance(chaos * 0.55))
    .map(() => ({
      t: rng.range(0.4, 2.6),
      kickDeg: rng.range(3, 11) * (rng.chance(0.5) ? 1 : -1),
      text: rng.pick(CHAOS_TEXTS),
      fired: false,
    }));

  const angle = Math.max(-45, Math.min(45, input.angleDeg));
  const power = Math.max(0, Math.min(100, input.power));
  const weightFactor = Math.pow(30 / cart.weight, 0.35);
  const v0 = (MIN_LAUNCH_SPEED + power * POWER_TO_SPEED) * weightFactor;
  const rad = (angle * Math.PI) / 180;

  let x = track.width / 2;
  let y = track.length - 120;
  let vx = Math.sin(rad) * v0;
  let vy = -Math.cos(rad) * v0;

  const events: ShotEvent[] = [];
  const trajectory: TrajectoryPoint[] = [];
  const insideObstacle = track.obstacles.map(() => false);
  const obstacleFired = track.obstacles.map(() => false);

  const mu = track.friction * cart.friction;
  // Heavier carts resist drift a little.
  const driftStrength = (cart.drift + (modifier?.effect.driftAdd ?? 0)) * (30 / cart.weight);

  let t = 0;
  let tick = 0;
  const record = () => {
    trajectory.push({
      t: Number(t.toFixed(4)),
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      heading: Number(((Math.atan2(vx, -vy) * 180) / Math.PI).toFixed(1)),
      speed: Number(Math.hypot(vx, vy).toFixed(1)),
    });
  };
  record();

  while (t < MAX_SIM_SECONDS) {
    const speed = Math.hypot(vx, vy);
    if (speed < STOP_SPEED) break;

    let localMu = mu;
    let ax = 0;
    let ay = 0;

    // Wind pushes sideways, more when moving fast (rolling wheels catch it less when parked).
    ax += track.wind * Math.min(1, speed / 400);

    // Cursed-wheel drift: a wobbling lateral pull that scales with speed.
    const wobble = 0.65 * driftBias + 0.35 * Math.sin(t * wobbleFreq * Math.PI * 2 + wobblePhase);
    ax += driftStrength * speed * 0.15 * wobble;

    // Obstacles
    for (let i = 0; i < track.obstacles.length; i++) {
      const ob = track.obstacles[i]!;
      const d = Math.hypot(x - ob.x, y - ob.y);
      const inside = d < ob.radius + (ob.kind === 'cone' ? CART_RADIUS : 0);
      const deflect = obstacleDeflect[i]!;

      if (ob.kind === 'puddle' && inside) {
        localMu *= 1 + ob.power;
        if (!obstacleFired[i]) {
          obstacleFired[i] = true;
          events.push({ t, kind: 'obstacle', text: `Splashes through: ${ob.label}!`, at: { x, y } });
        }
      } else if (ob.kind === 'ice' && inside) {
        localMu *= Math.max(0.1, 1 - ob.power);
        if (!obstacleFired[i]) {
          obstacleFired[i] = true;
          events.push({ t, kind: 'obstacle', text: `Glides over: ${ob.label}!`, at: { x, y } });
        }
      } else if (ob.kind === 'bump' && inside && !insideObstacle[i]) {
        const kick = (ob.power * deflect.amount * deflect.sign * Math.PI) / 180;
        const cos = Math.cos(kick);
        const sin = Math.sin(kick);
        const nvx = vx * cos - vy * sin;
        const nvy = vx * sin + vy * cos;
        vx = nvx * 0.9;
        vy = nvy * 0.9;
        events.push({ t, kind: 'obstacle', text: `Rattles over: ${ob.label}!`, at: { x, y } });
      } else if (ob.kind === 'magnet' && d < ob.radius * 1.6) {
        const pull = ob.power * (1 - d / (ob.radius * 1.6));
        ax += ((ob.x - x) / (d || 1)) * pull;
        ay += ((ob.y - y) / (d || 1)) * pull;
        if (!obstacleFired[i] && d < ob.radius) {
          obstacleFired[i] = true;
          events.push({ t, kind: 'obstacle', text: `Feels the pull of: ${ob.label}!`, at: { x, y } });
        }
      } else if (ob.kind === 'cone' && inside && !insideObstacle[i]) {
        const nx = (x - ob.x) / (d || 1);
        const ny = (y - ob.y) / (d || 1);
        const dot = vx * nx + vy * ny;
        vx = (vx - 2 * dot * nx) * 0.55;
        vy = (vy - 2 * dot * ny) * 0.55;
        events.push({ t, kind: 'obstacle', text: `Bounces off: ${ob.label}!`, at: { x, y } });
      }
      insideObstacle[i] = inside;
    }

    // Chaos events
    for (const ce of chaosEvents) {
      if (!ce.fired && t >= ce.t) {
        ce.fired = true;
        const kick = (ce.kickDeg * Math.PI) / 180;
        const cos = Math.cos(kick);
        const sin = Math.sin(kick);
        const nvx = vx * cos - vy * sin;
        const nvy = vx * sin + vy * cos;
        vx = nvx;
        vy = nvy;
        events.push({ t, kind: 'chaos', text: ce.text, at: { x, y } });
      }
    }

    // Rolling friction opposes motion.
    const decel = FRICTION_DECEL * localMu;
    const s = Math.hypot(vx, vy);
    if (s > 0) {
      ax -= (vx / s) * decel;
      ay -= (vy / s) * decel;
    }

    vx += ax * DT;
    vy += ay * DT;
    x += vx * DT;
    y += vy * DT;

    // Curbs
    if (x < WALL_MARGIN) {
      x = WALL_MARGIN;
      vx = Math.abs(vx) * WALL_BOUNCE;
      events.push({ t, kind: 'wall', text: 'Kisses the left curb!', at: { x, y } });
    } else if (x > track.width - WALL_MARGIN) {
      x = track.width - WALL_MARGIN;
      vx = -Math.abs(vx) * WALL_BOUNCE;
      events.push({ t, kind: 'wall', text: 'Kisses the right curb!', at: { x, y } });
    }
    if (y < WALL_MARGIN) {
      y = WALL_MARGIN;
      vy = Math.abs(vy) * WALL_BOUNCE * 0.8;
      events.push({ t, kind: 'wall', text: 'Slams the far barrier!', at: { x, y } });
    } else if (y > track.length - WALL_MARGIN) {
      y = track.length - WALL_MARGIN;
      vy = -Math.abs(vy) * WALL_BOUNCE;
    }

    t += DT;
    tick++;
    if (tick % RECORD_EVERY === 0) record();
  }
  record();

  const distanceToTarget = Math.hypot(x - track.target.x, y - track.target.y);
  const { score, inHouse, bullseye } = scoreShot(distanceToTarget, track.target.radius, events);
  events.push({ t, kind: 'stop', text: 'The cart comes to rest.', at: { x, y } });

  return {
    finalX: Number(x.toFixed(1)),
    finalY: Number(y.toFixed(1)),
    distanceToTarget: Number(distanceToTarget.toFixed(1)),
    score,
    inHouse,
    bullseye,
    events,
    trajectory,
    durationSec: Number(t.toFixed(2)),
  };
};
