# 🛒 Parking Lot Curling

> The world's dumbest precision sport. Tune your cart, take one shot, and bring
> glory to your nation in the World Cart Curling Championship.

A daily community physics game for Reddit, built for **Reddit's Games with a
Hook Hackathon 2026** with Devvit Web + Phaser 4.

## The game

Every day there's a match in a 7-day knockout World Cup (4 quarterfinals, 2
semifinals, 1 grand final — then a new season starts). You pick a side, get
**one shot per day**: drag back to aim, release, and your shopping cart slides
across a frozen parking lot / mopped supermarket aisle / cursed loading dock
toward a curling house. Closest to the center scores the most; your points feed
your team's average, and the best team advances in the bracket.

After your shot, you **vote tomorrow's chaos**: a community modifier (locked
left wheel, aisle-wide yogurt spill, the "excuse me" lady…) that gets applied
to the next day's track for everyone.

- Deterministic physics: same seed → same shot, verifiable server-side.
- Carts with personality (cursed wheels, three melons, plastic-bag parachutes).
- Absurd sports-broadcast narration for every result.
- Fixture fallback: the game runs even with no server (demo mode).

## Stack

- [Devvit Web](https://developers.reddit.com/) — Reddit interactive posts
- [Phaser 4](https://phaser.io/) — rendering, all assets drawn procedurally
- [Hono](https://hono.dev/) — server routes, Redis persistence
- [Vitest](https://vitest.dev/) — physics/scoring/tournament tests

## Layout

- `src/shared/game/` — deterministic simulation: physics, scoring, carts,
  tracks, modifiers, teams, tournament schedule, narration. UI-free and fully
  tested (`npm test`).
- `src/client/` — Phaser scenes (Match, Shot, Result, Bracket) + splash.
- `src/server/` — Hono API: `/api/init`, `/api/shot`, `/api/vote`. Redis keys
  are scoped per post + absolute day.
- `visual-qa/` — screenshot-review reports from automated playtests.

## Commands

- `npm run dev` — devvit playtest (requires `devvit login`)
- `npm run build` / `npm run type-check` / `npm run lint` / `npm test`
- `npm run deploy` — upload a new version to Reddit

## Credits

- Built on the official [Devvit Phaser template](https://github.com/reddit/devvit-template-phaser).
- Impact/UI sound effects: [Kenney — Impact Sounds](https://kenney.nl/assets/impact-sounds) (CC0).
- Crowd cheering: ["Free Crowd Cheering Sounds" by Gregor Quendel](https://opengameart.org/content/free-crowd-cheering-sounds) (CC-BY 4.0).
- All graphics drawn procedurally with Phaser.
