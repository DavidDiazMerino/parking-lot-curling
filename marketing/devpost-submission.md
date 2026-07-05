# Material para la submission de Devpost

## Project name
Parking Lot Curling

## Elevator pitch (tagline)
The world's dumbest precision sport: shopping cart curling. One shot a day,
a 7-day World Cup between nations, and a community that votes tomorrow's chaos.

## Text description (pegar en "About the project")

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
- Demo post (subreddit PÚBLICO): https://www.reddit.com/r/ParkingLotCurling/  ← enlazar el post del día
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
