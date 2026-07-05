# 🛒 Parking Lot Curling

> The world's dumbest precision sport. Tune your cart, take ONE shot a day, and
> bring glory to your nation in the World Cart Curling Championship.

A daily community physics game for Reddit, built for **Reddit's Games with a
Hook Hackathon 2026** with Devvit Web + Phaser 4.

- **Play it:** [r/ParkingLotCurling](https://www.reddit.com/r/ParkingLotCurling/)
- **App listing:** [developers.reddit.com/apps/parking-lot-curling](https://developers.reddit.com/apps/parking-lot-curling)

## How to play

1. **Open today's match post.** Every day is one round of a 7-day knockout World
   Cup between 8 absurd national teams (4 quarterfinals → 2 semifinals → THE
   GRAND FINAL, then a new season starts automatically).
2. **Pick your side.** Each team pushes a cart with personality: Spain rolls
   the Three-Melon Special, France fields The Possessed Wheel, Australia brings
   a suspiciously stable kids cart.
3. **Take THE shot — you only get one per day.** Touch anywhere, drag back like
   a slingshot (the further you pull, the more power; the direction sets the
   angle) and release. Your cart slides across a frozen parking lot, a freshly
   mopped aisle or a cursed loading dock, rattling, drifting and bouncing off
   traffic cones on its way to a curling house painted on the asphalt.
4. **Score.** The closer to the bullseye, the more points (up to 1000+, with
   bonuses for landing in the house and surviving chaos). Your score feeds your
   team's average — the best team advances in the bracket.
5. **Vote tomorrow's chaos.** After your shot, vote a community modifier for
   the next round: a locked left wheel, an aisle-wide yogurt spill, the
   dreaded "Excuse Me" Lady…
6. **Come back tomorrow.** New track, new match, and your 🔥 streak grows.
   Every shot is auto-commented on the post so the trash talk writes itself.

Missed your moment? **Practice throws** are unlimited after your daily shot —
they don't count, and nobody saw them. Probably.

## Why it hooks

- **One shot per day** — scarcity makes each throw matter, streaks reward
  loyalty, and the bracket gives every day a stake.
- **Community stakes** — your points are your team's points; the daily
  modifier vote lets the community sabotage tomorrow's track together.
- **Every shot becomes content** — results are auto-commented with absurd
  sports-broadcast narration ("The left wheel has betrayed its nation!").

## Tech

- [Devvit Web](https://developers.reddit.com/) — Reddit interactive posts,
  Redis persistence, scheduled daily posts.
- [Phaser 4](https://phaser.io/) — rendering, physics playback, juice.
- Deterministic simulation in `src/shared/game/` (physics, scoring, carts,
  tracks, tournament): the same seed always produces the same shot, so the
  server verifies every score by re-simulating. Fully unit-tested with Vitest.
- Fixture fallback: the whole game runs on local fixture data if the server is
  unreachable — the demo never breaks.
- Art: style-anchored AI-assisted sprites (cart, props, stadium) curated by
  hand; all UI and tracks drawn procedurally with Phaser graphics.

## Layout

- `src/shared/game/` — deterministic simulation. UI-free, tested (`npm test`).
- `src/client/` — Phaser scenes (Match, Shot, Result, Bracket) + feed splash.
- `src/server/` — Hono API: `/api/init`, `/api/shot`, `/api/vote`; scheduler
  and install triggers; Redis keys scoped per post + absolute day.
- `visual-qa/` — screenshot-review reports from automated playtests.

## Commands

- `npm run dev` — devvit playtest (requires `devvit login`)
- `npm run build` / `npm run type-check` / `npm run lint` / `npm test`
- `npm run deploy` — upload a new version to Reddit

## Credits

- Built on the official [Devvit Phaser template](https://github.com/reddit/devvit-template-phaser).
- Impact/UI sound effects: [Kenney — Impact Sounds](https://kenney.nl/assets/impact-sounds) (CC0).
- Crowd cheering: ["Free Crowd Cheering Sounds" by Gregor Quendel](https://opengameart.org/content/free-crowd-cheering-sounds) (CC-BY 4.0).
- Inspired by Einkaufswagen-Curling, the noble art of shopping cart curling.
