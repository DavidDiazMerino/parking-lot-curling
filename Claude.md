# CLAUDE.md — Mundial de Carritos / Parking Lot Curling

## Resumen del proyecto

Construir un prototipo para hackathon de Reddit/Devvit: un juego diario y comunitario de precisión absurda inspirado en **shopping cart curling / Einkaufswagen-Curling**.

No es una carrera de carritos. La idea correcta es más cercana a **curling, petanca o bolos raros con carritos de la compra**: cada jugador/comunidad empuja un carrito por un parking/pasillo/superficie absurda intentando dejarlo lo más cerca posible de una diana.

Pitch corto:

> A daily community physics game where Redditors compete in the world’s dumbest precision sport: shopping cart curling. Every day, communities tune their cart, take one perfect shot, and climb the global bracket.

Nombre de trabajo preferido:

- **Parking Lot Curling**

Alternativas:

- Cart Curling Cup
- Trolley Curling World Cup
- Supermarket Curling
- Carrito Curling
- World Cart Curling Championship

## Contexto original de la idea

David/Epine tenía una idea previa llamada algo como **“Campeonato mundial de devolver carritos”**, pero en la conversación se aclaró que no era un juego de carreras ni de devolver carritos sin más, sino una competición tipo deporte absurdo real: lanzar/colocar carritos de supermercado como si fuera curling o petanca.

La referencia conceptual es **Einkaufswagen-Curling / Shopping Cart Curling**, una prueba de televisión/evento absurda, probablemente alemana, donde empujas un carrito y gana quien lo deja mejor colocado.

## Objetivo de hackathon

Crear un juego que encaje muy bien con Reddit porque:

- se entiende en segundos en móvil;
- cada post puede ser una tirada o ronda diaria;
- genera ganas de volver al día siguiente;
- permite piques entre comunidades/subreddits/equipos;
- produce resultados compartibles;
- admite comentarios/votos como mecánica de comunidad;
- evita parecer “AI slop” o clon genérico;
- puede usar Phaser para una simulación visual sencilla y graciosa.

Prioridad: **hook, claridad, personalidad y loop diario**, no complejidad técnica.

## Frase guía de diseño

> Un curling absurdo de carritos de supermercado donde cada comunidad compite en un Mundial de precisión, sabotajes suaves y física tontísima.

## Loop principal

Cada post interactivo representa una ronda/tirada del mundial.

1. El usuario ve una pista: parking, pasillo de súper, cuesta, suelo helado, zona de carga, etc.
2. Ajusta una tirada rápida:
   - ángulo;
   - fuerza;
   - tipo de carrito;
   - carga dentro del carrito;
   - estrategia o modificador.
3. Lanza el carrito.
4. El carrito se desliza/rebota/derrapa y queda cerca o lejos de la diana.
5. Se calcula puntuación según distancia al objetivo y bonus/malus.
6. El resultado alimenta ranking, bracket o eliminatoria.
7. La comunidad vota o comenta para influir en la siguiente ronda.

## Mecánicas candidatas

### Control de tirada

MVP:

- ángulo;
- potencia;
- quizá un único modificador elegido por votación.

No hacer un simulador complejo. Debe ser rápido, táctil y claro.

### Carritos con personalidad

Cada carrito puede tener stats simples:

- rueda torcida;
- peso;
- estabilidad;
- rebote;
- fricción;
- drift de supermercado;
- capacidad de carga.

Ejemplos de carritos:

- Carrito premium recién desinfectado.
- Carrito con una rueda poseída.
- Carrito oxidado de hipermercado de extrarradio.
- Mini carrito infantil pero sorprendentemente estable.
- Carrito con tres melones, detergente y una sandía suelta.

### Pistas diarias

- Parking helado.
- Pasillo de supermercado recién fregado.
- Cuesta de centro comercial.
- Zona de carga con baches.
- Parking con viento lateral.
- Suelo con charcos.
- Línea de cajas abandonada.
- Rampa mecánica rota.

### Modificadores absurdos

- Rueda izquierda bloqueada.
- Bolsa colgando de un lateral.
- Niño cruzando en patinete.
- Señora diciendo “perdona” en mitad de la pista.
- Charco de yogur.
- Oferta de 3x2 que atrae el carrito magnéticamente.
- Moneda de 1 euro atascada que da estabilidad mental.

### Comunidad / Reddit

Formas de integrar participación de Reddit:

- votos para decidir estrategia diaria;
- comentarios como cánticos, boosts o maldiciones suaves;
- nombres de equipos generados/votados por la comunidad;
- skins o banderas propuestas por usuarios;
- predicciones antes de cada ronda;
- subreddits/equipos compitiendo en un bracket;
- posts diarios con “vuelve mañana para la siguiente tirada”.

## Modo mundial

El formato recomendado es un mundial/eliminatoria sencillo:

- grupos o bracket con 8/16 equipos;
- cada día una o varias tiradas;
- cada equipo/comunidad tiene un carrito;
- la puntuación decide avance;
- ranking global visible;
- resultados con narrativa absurda.

Ejemplo de copy:

> España pasa a semifinales después de que su carrito con tres melones y una rueda rota se quedase a 12 cm de la diana. Francia protesta porque había charco.

## MVP recomendado

Construir lo mínimo que enseñe el loop completo:

1. **Devvit app / Interactive Post** con una pantalla de tirada.
2. **Canvas/Phaser** para simular una tirada corta de 10–20 segundos.
3. Controles simples: ángulo + fuerza.
4. Una pista inicial de parking con diana.
5. Resultado numérico: distancia al objetivo + puntos.
6. Ranking local o persistido.
7. Un bracket/mundial fake o semilla inicial para que los jueces entiendan la temporada.
8. Un mecanismo comunitario simple: voto de modificador para la siguiente ronda.

Si hay poco tiempo, priorizar:

- una tirada que se vea divertida;
- resultado claro;
- ranking/bracket;
- narrativa Reddit.

## Demo-first: camino fiable para hackathon

No empezar por infraestructura compleja. Construir primero una demo grabable y robusta.

Orden sugerido:

1. UI local con la tirada funcionando.
2. Física simplificada pero satisfactoria.
3. Datos fixture para equipos/rondas/bracket.
4. Persistencia mínima.
5. Integración Devvit.
6. Pulido visual y copy.
7. Solo al final: features extra comunitarias.

Mantener adaptadores/interfaz limpia para que el juego pueda correr con:

- fixture data para demo fiable;
- datos reales Devvit/Reddit si da tiempo.

## Arquitectura sugerida

El stack exacto puede ajustarse al template del hackathon, pero asumir:

- Devvit para Reddit app / interactive posts.
- React/TypeScript si el template lo usa.
- Phaser o Canvas para la simulación visual.
- Estado simple persistido con Redis/Devvit storage si procede.

Estructura conceptual:

```text
src/
  app/                      # Devvit / entrada del post
  game/
    physics.ts              # cálculo determinista de tirada
    scoring.ts              # distancia, puntos, bonus
    tracks.ts               # pistas y modificadores diarios
    carts.ts                # stats de carritos
    tournament.ts           # bracket/ranking
  ui/
    ShotControls.tsx
    Scoreboard.tsx
    BracketView.tsx
    ResultCard.tsx
  adapters/
    storage.ts              # interfaz de persistencia
    fixtureStorage.ts       # demo local fiable
    devvitStorage.ts        # integración real si aplica
```

## Principios técnicos

- Física suficientemente buena, no realista.
- Tiradas deterministas/reproducibles cuando haga falta.
- Código simple, legible y hackathon-friendly.
- Evitar dependencias raras si ralentizan Devvit.
- Separar simulación de render para poder testear scoring sin UI.
- Diseñar con móvil primero.
- Todo debe entenderse visualmente sin leer un manual.

## Primera implementación sugerida

### 1. Modelo de datos

Definir:

```ts
type Cart = {
  id: string;
  name: string;
  weight: number;
  drift: number;
  friction: number;
  chaos: number;
};

type Track = {
  id: string;
  name: string;
  friction: number;
  wind: number;
  obstacles?: Obstacle[];
  target: { x: number; y: number; radius: number };
};

type ShotInput = {
  angleDeg: number;
  power: number;
  cartId: string;
  modifierId?: string;
};

type ShotResult = {
  finalX: number;
  finalY: number;
  distanceToTarget: number;
  score: number;
  events: string[];
};
```

### 2. Física MVP

No usar motor físico complejo si no hace falta. Una fórmula 2D puede bastar:

- velocidad inicial según power;
- dirección según angle;
- fricción reduce velocidad;
- drift lateral según carrito/pista;
- viento/modificador añade offset;
- pequeños eventos narrativos deterministas.

### 3. Scoring

Puntuación recomendada:

- 1000 puntos si cae en el centro;
- penalización proporcional a distancia;
- bonus si toca la diana;
- bonus/malus por eventos raros.

Ejemplo:

```ts
score = Math.max(0, Math.round(1000 - distanceToTarget * 5));
```

### 4. UI MVP

Pantallas mínimas:

- título + equipo/carrito actual;
- pista con diana;
- control de ángulo/potencia;
- botón “Launch cart”;
- animación de tirada;
- resultado con distancia/puntos;
- ranking/bracket.

## Tono y estética

Humor absurdo pero limpio. Mezcla de deporte serio y objeto ridículo.

Inspiración de tono:

- retransmisión deportiva épica para algo tontísimo;
- Alemania inventando campeonatos absurdos;
- parking de supermercado convertido en estadio olímpico;
- comentarios tipo “la rueda izquierda ha traicionado a su nación”.

Evitar:

- parecer un clon de Mario Kart;
- sobreexplicar;
- IA como gimmick principal;
- hacer una simulación seria y fría;
- meter demasiados modos antes de tener una tirada divertida.

## Copy inicial posible

Title:

> Parking Lot Curling

Subtitle:

> The world’s dumbest precision sport. Tune your cart, take the shot, and bring glory to your subreddit.

Post intro:

> Today’s match: Spain vs Japan. The parking lot is wet, the target is cruel, and Spain’s left wheel is already making political statements.

Button:

> Launch the cart

Result:

> 42 cm from glory. Respectable. Deeply stupid. Spain earns 812 points.

## Criterios de aceptación para primer prototipo

- Se puede abrir una pantalla/post y entender el juego en menos de 10 segundos.
- El usuario puede ajustar una tirada y lanzar un carrito.
- El carrito se mueve visualmente hacia una diana.
- Hay un resultado claro: distancia y puntos.
- Existe ranking o bracket visible.
- Hay al menos una mecánica comunitaria planeada o implementada: voto/modificador/comentarios.
- La demo funciona de forma fiable aunque los datos reales de Reddit fallen.

## Backlog priorizado

### P0 — Demo jugable

- Crear proyecto base Devvit/React.
- Renderizar pista y diana.
- Implementar controles ángulo/fuerza.
- Implementar simulación 2D simplificada.
- Mostrar resultado y puntuación.
- Añadir 4–8 equipos/carritos fixture.

### P1 — Hook de mundial

- Ranking/bracket.
- Rondas diarias fixture.
- Pantalla de “today’s match”.
- Narrativa de resultado.

### P2 — Comunidad Reddit

- Votación de modificador para siguiente ronda.
- Guardar elección agregada.
- Mostrar “community effect”.

### P3 — Pulido

- Skins de carritos.
- Obstáculos visuales.
- Sonidos o microanimaciones si el entorno lo permite.
- Result cards compartibles.

## Decisiones pendientes

- Nombre final: Parking Lot Curling vs Cart Curling Cup.
- Equipos: países, subreddits ficticios o comunidades reales.
- Si el input lo hace cada usuario individual o se agregan votos comunitarios para una tirada común.
- Nivel de integración real con comentarios/votos de Reddit en el MVP.
- Si Phaser merece la pena dentro del template o si Canvas/React es suficiente.

## Instrucción para Claude Code

Cuando implementes, no empieces con una gran arquitectura ni con features secundarias. Primero consigue una tirada divertida y visible con datos fixture. Después añade ranking/bracket. Después integra Devvit storage/comunidad.

Trabaja en pasos pequeños y verificables. Después de cada cambio importante, ejecuta build/lint/test disponible. Si Devvit limita alguna librería o API, simplifica antes que bloquearte.
