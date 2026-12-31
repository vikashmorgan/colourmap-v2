import { expect, it } from 'vitest';
import { CANYON_TRACK } from './race-track';
import { MARS_GROUND } from './space';
import { pitSpot } from './space-race-pit';
import { TEAM_IDS } from './space-race-stations';

it('gives each team a place of its own beside the grid, off the way, on the ground', () => {
  const spots = TEAM_IDS.map((t) => pitSpot(t));
  for (const { bike, speaker } of spots) {
    expect(Math.abs(CANYON_TRACK.on(bike.at[0], bike.at[2]).off)).toBeGreaterThan(40);
    const apart = Math.hypot(bike.at[0] - speaker.at[0], bike.at[2] - speaker.at[2]);
    expect(apart).toBeGreaterThan(1.8);
    expect(apart).toBeLessThan(5);
    // On the ground, or on a low floor over it.
    const over = bike.at[1] - MARS_GROUND - CANYON_TRACK.floor(bike.at[0], bike.at[2]);
    expect(over).toBeGreaterThan(-0.1);
    expect(over).toBeLessThan(2);
  }
  for (const a of spots)
    for (const b of spots)
      if (a !== b)
        expect(
          Math.hypot(a.bike.at[0] - b.bike.at[0], a.bike.at[2] - b.bike.at[2]),
        ).toBeGreaterThan(15);
});
