# Material para la submission de Devpost

## Project name
Parking Lot Curling

## Elevator pitch (tagline)
The world's dumbest precision sport: shopping cart curling. One shot a day,
a 7-day World Cup between nations, and a community that votes tomorrow's chaos.

## Text description — formato plantilla Devpost (pegar en "About the project")

### Inspiration

It started with the World Shopping Cart Returning Championship — yes, a real
competition about returning shopping carts, arguably humanity's purest test of
character. I loved the idea of taking something that absurd completely
seriously, but returning a cart isn't much of a game… so I gave it a twist:
what if you *threw* the cart, curling-style, sliding it across a parking lot
toward a target? That mash-up deserved a World Cup. On Reddit. With national
teams, sabotage votes, and a commentator who takes it far too seriously.

### What it does

Parking Lot Curling is a daily community physics game. Every day is one round
of a 7-day knockout World Cup between 8 national teams, each pushing a cart
with personality (Spain's Three-Melon Special, France's Possessed Wheel…).

You pick a side and take **one shot per day**: drag back anywhere like a
slingshot, release, and your cart rattles across a frozen parking lot toward a
curling house painted on the asphalt — drifting with its cursed wheel,
bouncing off traffic cones, splashing through mop water while the crowd holds
its breath in dramatic slow-mo. Closest to the bullseye scores most; your
points feed your team's average, and the winning team advances the bracket.

The hook is the ritual: one shot a day makes every throw matter, streaks
reward coming back, and the bracket gives each day a stake ("Quarterfinal 3:
USA vs Spain"). After your shot you vote tomorrow's chaos — a community
modifier (locked left wheel, aisle-wide yogurt spill, the "Excuse Me" Lady)
that changes the track for everyone the next day. Every result is
auto-commented on the post with absurd sports-broadcast narration, so the
comment section becomes the stadium.

### How I built it

Devvit Web + Phaser 4 + Redis + TypeScript. The simulation is fully
deterministic (seeded per user/day): the client animates the exact trajectory
the server verifies by re-simulating, so scores can't be spoofed. A Devvit
scheduler posts each day's round automatically at 07:00 UTC and pins a live
standings comment. The daily track, modifiers, tournament schedule and
narration are all derived deterministically from the date, with real community
scores layered over fixture data — the bracket always renders, even on day
one. Phaser renders the night parking-lot stadium: trajectory playback with
floating chaos events, slow-mo camera drama, particles, skid marks, and
procedural textures with AI-assisted, style-anchored sprites on top.

### Challenges I ran into

- **Trust without a physics server.** I wanted juicy client-side animation
  but tamper-proof scores. Solution: a seeded, fully deterministic simulation
  that the server re-runs from the same inputs — if the replayed result
  doesn't match, the score is rejected.
- **Making one post feel like a season.** A single interactive post is
  ephemeral; a World Cup needs continuity. I derive the whole tournament
  state from the date + Redis, so any post from any day renders the correct
  round, bracket and reigning champion.
- **Demo resilience.** Hackathon demos die in the worst moment, so the whole
  game also runs on local fixture data if the server is unreachable — the
  bracket, teams and narration never break.
- **Physics that's funny, not realistic.** Tuning drift, friction and chaos
  events until a shopping cart felt like a curling stone with a drinking
  problem took more iterations than any other feature.

### Accomplishments that I'm proud of

- A complete daily loop live on Reddit: scheduled posts, one-shot-a-day play,
  streaks, community sabotage votes, auto-commented results and a 7-day
  tournament that restarts itself.
- Deterministic replay verification — smooth 60fps Phaser animation on the
  client, zero-trust scoring on the server.
- Seven visually distinct tracks, cart "personalities", a scouting report
  before each shot, and a commentator voice I'd hire in real life.
- It's genuinely funny. Playtesters came back the next day without being
  asked — the streak did its job.

### What I learned

- Devvit Web is at its best when you lean into Reddit's rhythms: daily posts,
  comments as the stadium, votes as game input.
- Determinism is a superpower for community games: it gives you cheap
  anti-cheat, reliable demos and reproducible bugs, all from one design
  decision.
- Absurd humor needs serious polish — the joke only lands if the slow-mo,
  particles and narration are timed like a real sports broadcast.
- One constrained shot per day beats unlimited throws: scarcity is the
  retention mechanic.

### What's next for Parking Lot Curling

Real subreddit-vs-subreddit leagues, seasonal trophies in user flair, and
community-submitted modifiers (the yogurt was only the beginning).

---

## Text description (versión original en prosa, por si acaso)

**Inspiration.** Somewhere in Germany, someone once organized real shopping
cart curling in a supermarket parking lot. We watched that and thought: this
deserves a World Cup. On Reddit. With national teams, sabotage votes, and a
commentator who takes it far too seriously.

**What it is.** Parking Lot Curling is a daily community physics game. Every
day is one round of a 7-day knockout World Cup between 8 national teams, each
pushing a cart with personality (Spain's Three-Melon Special, France's
Possessed Wheel…). You pick a side and take ONE shot: drag back anywhere like
a slingshot, release, and your cart rattles across a frozen parking lot toward
a curling house painted on the asphalt — drifting with its cursed wheel,
bouncing off traffic cones, splashing through mop water while the crowd holds
its breath in dramatic slow-mo. Closest to the bullseye scores most; your
points feed your team's average, and the winning team advances the bracket.

**The hook.** One shot per day makes every throw matter. Streaks reward coming
back. The bracket gives each day a stake ("Semifinal 2: Brazil vs Germany").
And after your shot you vote tomorrow's chaos — a community modifier (locked
left wheel, aisle-wide yogurt spill, the "Excuse Me" Lady) that changes the
track for everyone the next day. Every result is auto-commented on the post
with absurd sports-broadcast narration, so the comment section becomes the
stadium.

**How we built it.** Devvit Web + Phaser 4 + Redis. The simulation is fully
deterministic (seeded per user/day): the client animates the exact trajectory
the server verifies by re-simulating, so scores can't be spoofed. A scheduler
posts each day's round automatically. The daily track, modifiers, tournament
schedule and narration are all deterministic from the date, with real
community scores layered over fixture data — the bracket always renders, even
on day one. The whole game also runs on local fixture data if the server is
unreachable: the demo never breaks.

**Retention mechanics** (sub-challenge): one shot per day, daily streaks,
7-day seasons that auto-restart, community modifier votes applied to the next
round, auto-commented results, scheduled daily posts.

**User contributions** (sub-challenge): the modifier vote is collective
sabotage — the community literally reshapes tomorrow's track; every player's
shot adds to their team's tournament run and becomes a comment in the thread.

**Built with Phaser** (sub-challenge): Phaser 4 renders the night parking-lot
stadium, deterministic trajectory playback with floating chaos events,
slow-mo camera drama, particles, skid marks and procedural textures with
AI-assisted, style-anchored sprites on top.

**What's next.** Real subreddit-vs-subreddit leagues, seasonal trophies in
user flair, and community-submitted modifiers (the yogurt was only the
beginning).

## Links para el formulario
- App listing: https://developers.reddit.com/apps/parking-lot-curling
- Demo post (13-jul, Quarterfinal 3 USA vs Spain): https://www.reddit.com/r/ParkingLotCurling/comments/1uv44a5/parking_lot_curling_quarterfinal_3_usa_vs_spain/
- Subreddit (listado completo de rondas): https://www.reddit.com/r/ParkingLotCurling/
- Video: (YouTube, <1 min — pendiente)
- Repo (opcional): (pendiente si se publica en GitHub)

## Guion del video (55 segundos, sin narración obligatoria — texto en pantalla)

| t | Plano | Texto en pantalla |
|---|---|---|
| 0-5s | Splash del feed de Reddit con el estadio + logo | "Somewhere, this is a real sport." |
| 5-12s | Pantalla de partido: SEASON 1 • QUARTERFINAL 2, 🥘 Spain vs 🦘 Australia | "A daily World Cup of shopping cart curling" |
| 12-25s | El tiro: drag → flecha → carrito deslizando, eventos flotantes ("The left wheel has betrayed its nation!"), rebote en cono | "One shot per day. Make it count." |
| 25-33s | Slow-mo "the crowd holds its breath…" → zoom a la diana → "90 cm" → IN THE HOUSE + confeti | (dejar que el juego hable) |
| 33-42s | Result sheet + votación del caos ("Yogurt Spill, Aisle-Wide") | "Then the community votes tomorrow's sabotage" |
| 42-50s | Bracket del mundial + comentarios automáticos en el post | "Your shot becomes your team's glory — and a comment" |
| 50-55s | Icono de la app + "Parking Lot Curling — play today's round" | "r/ParkingLotCurling" |

Grabación: móvil en vertical (o emulación), sin cortes bruscos; el material de
25-33s es el money shot — grabar una tirada buena de verdad (o en práctica).

## Checklist final de submission
- [ ] r/ParkingLotCurling en PÚBLICO
- [ ] Post del día enlazado (no borrar durante el Judging Period)
- [ ] README.md con "How to play" en el root ✅ (hecho)
- [ ] Video <1 min subido a YouTube como público/unlisted-público
- [ ] Texto de arriba pegado en Devpost
- [ ] Screenshots (subir 4-6: splash, match, tiro, slow-mo, result+voto, bracket)
- [ ] Encuesta de feedback de Devvit (premio extra $200)
- [ ] (Opcional) repo público + link
- [ ] Submit ANTES del 14 de julio para no jugárnosla el último día
