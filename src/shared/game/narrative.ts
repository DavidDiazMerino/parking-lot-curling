import { createRng } from './rng';
import { getTeam } from './teams';
import type { ShotResult } from './types';

/** Sports-broadcast copy for something deeply stupid. */
export const narrateShot = (result: ShotResult, teamId: string, seedKey: string): string => {
  const rng = createRng(`narrate|${seedKey}|${result.score}`);
  const team = getTeam(teamId);
  const cm = Math.round(result.distanceToTarget);

  if (result.bullseye) {
    return rng.pick([
      `ABSOLUTE SCENES. ${cm} cm from dead center. ${team.name} has touched cart-curling perfection.`,
      `The crowd is silent. Then it is not. BULLSEYE for ${team.name}. Historians will argue about this shot.`,
      `${cm} cm. That is not a shot, that is a thesis on friction. ${team.name} erupts.`,
    ]);
  }
  if (result.inHouse) {
    return rng.pick([
      `${cm} cm from glory. Respectable. Deeply stupid. ${team.name} will take it.`,
      `IN THE HOUSE! ${team.name} parks it ${cm} cm out and the parking lot becomes an opera.`,
      `A calm, professional ${cm} cm. Somewhere, a curling coach nods and doesn't know why.`,
    ]);
  }
  if (cm < 250) {
    return rng.pick([
      `${cm} cm short of respect. ${team.name} blames the surface. The surface declines to comment.`,
      `Close, at ${cm} cm — the kind of shot that haunts a nation at 3 a.m.`,
      `${cm} cm. The cart did its best. The wheel did its worst. ${team.name} files a protest.`,
    ]);
  }
  return rng.pick([
    `${cm} cm away. The cart has chosen a different sport entirely. ${team.name} looks away.`,
    `That cart is now ${cm} cm from the target and emotionally unavailable. Tough day for ${team.name}.`,
    `${cm} cm. The commentators have stopped commentating. ${team.name} demands a rematch with physics.`,
  ]);
};
