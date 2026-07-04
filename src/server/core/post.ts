import { reddit } from '@devvit/web/server';
import { describeMatch, getAbsoluteDay, getBracket } from '../../shared/game';

export const createPost = async () => {
  const bracket = getBracket(getAbsoluteDay(Date.now()));
  return await reddit.submitCustomPost({
    title: `🛒 Parking Lot Curling — ${bracket.today.label}: ${describeMatch(bracket.today)}`,
  });
};
