import { requestExpandedMode } from '@devvit/web/client';
import { describeMatch, getAbsoluteDay, getBracket } from '../shared/game';

const startButton = document.getElementById('start-button') as HTMLButtonElement;
startButton.addEventListener('click', (e) => {
  requestExpandedMode(e, 'game');
});

// The splash is inline in the feed and must stay light: today's match is
// derived locally from the deterministic schedule, no API round-trip.
const matchLine = document.getElementById('match-line') as HTMLParagraphElement;
const bracket = getBracket(getAbsoluteDay(Date.now()));
matchLine.textContent = `Today, ${bracket.today.label}: ${describeMatch(bracket.today)}`;
