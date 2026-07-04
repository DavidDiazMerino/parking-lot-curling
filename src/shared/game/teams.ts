import type { Team } from './types';

export const TEAMS: Team[] = [
  {
    id: 'esp',
    name: 'Spain',
    flag: '🥘',
    cartId: 'melons',
    chant: 'The melons roll for glory!',
  },
  {
    id: 'jpn',
    name: 'Japan',
    flag: '🍣',
    cartId: 'premium',
    chant: 'Precision. Discipline. Cart.',
  },
  {
    id: 'ger',
    name: 'Germany',
    flag: '🥨',
    cartId: 'coin',
    chant: 'The coin is jammed. The spirit is not.',
  },
  {
    id: 'usa',
    name: 'USA',
    flag: '🦅',
    cartId: 'racer',
    chant: 'Freedom has four wheels. Three of them work.',
  },
  {
    id: 'bra',
    name: 'Brazil',
    flag: '🦜',
    cartId: 'bagged',
    chant: 'Joga bonito, empurra bonito!',
  },
  {
    id: 'fra',
    name: 'France',
    flag: '🥖',
    cartId: 'possessed',
    chant: 'The wheel is not cursed, it is expressing itself.',
  },
  {
    id: 'can',
    name: 'Canada',
    flag: '🍁',
    cartId: 'rusty',
    chant: 'Sorry about the curling superiority, eh.',
  },
  {
    id: 'aus',
    name: 'Australia',
    flag: '🦘',
    cartId: 'mini',
    chant: 'Tiny cart. Massive audacity.',
  },
];

export const getTeam = (id: string): Team => TEAMS.find((t) => t.id === id) ?? (TEAMS[0] as Team);
