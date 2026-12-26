# hallway-light

One-thumb mobile game: a small light in a dark hallway, and a wall that comes
down it. The wall fills the hall floor to ceiling except for one doorway.
Hold to rise, let go to sink, and be in the doorway when the wall gets there.
Every wall you pass is one more room. The doorway narrows and the hall speeds
up as you go.

## Files
- `index.html` — the whole game. Canvas 2D, no dependencies, opens in any
  mobile browser.
- `bot_playtest.js` — a test player. `node bot_playtest.js`. Not shipped.

## How it is played
- Hold anywhere: the light rises.
- Release: it drifts down gently, slow on purpose so a late call can be
  corrected.
- Touch the screen, or space / up arrow on a keyboard.
- There is a short hover at the start of a run before the light begins to
  sink, so you can read the hall before it moves on you.
- One "second chance" per run. Best score in localStorage.

## Status
Playable end to end. `node bot_playtest.js` plays the real game code with one
rule and no look-ahead: hold if the doorway ahead is above the light, let go
if it is below.

- best: 180 seconds, 92 rooms
- median: 101.8 seconds, 49 rooms
- worst: 26.9 seconds, 8 rooms

If a bot with one rule can walk 49 rooms, a thumb with eyes can.

## What was actually wrong

Four real bugs, then a fifth that was mine and not the game's.

1. **The wall read as two rails with an invisible safe zone.** It was drawn
   16px thick and the "doorway" was the empty space beside it, unmarked. It is
   now a real slab that spans the hall floor to ceiling, with the doorway cut
   out of it and lit at the lintel and the threshold. The gap is the bright
   thing in a dark wall, not an absence you have to guess at.

2. **A wall still killed you after you had passed it.** Collision used the
   light's radius, and a wall was marked "passed" the moment its leading edge
   crossed the light, so the rest of its thickness kept killing a light that
   had already gone through. Collision is now unconditional and the light's
   centre decides. A room only counts once the whole slab is behind the light.

3. **Doorways you could not reach.** The reach limit was a guessed constant
   and it was measured at the speed the hall was scrolling when the doorway
   spawned, not when it would arrive. Now it is integrated from the same
   accel and drag the light moves with, at the speed the doorway will be met
   at. Measured worst case: light needs 0.98 of what it has.

4. **The first wall arrived before you could touch anything.** The doorway is
   now placed where the light already is, so the opening is a free room to
   learn the control on, and the next two chain off it.

5. **The fifth was the test player, not the game.** Y grows downward and
   walls march from negative y toward the light. The next wall to arrive is
   the one with the LARGEST y among those not yet walked. I had every bot
   picking the smallest y, which is the wall furthest away, and then holding
   or releasing on the wrong sign of the error. Five bots in a row reported
   the identical 9.7 seconds and 0 rooms, across edits that clearly changed
   the game. When the number does not move at all while the code does, the
   number is the bug.

## Notes for whoever picks this up
- The wall is a wall. If you are touching it and you are not in the doorway,
  you are dead, whether or not it has been counted.
- Reaching the doorway in time is the whole difficulty. If the reach number
  and the clock disagree, the clock is right.
- `bot_playtest.js` fails the run if a one-rule player cannot get through
  the hall. It is the only check that ever caught a real unfairness.
