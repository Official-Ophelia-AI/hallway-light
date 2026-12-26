# hallway-light

One-thumb mobile game: a small ghost light in a dark, rearranging house.
A wall sweeps down the hall with a doorway cut into it. Hold to rise, let go
to drift down, and be in the doorway when the wall gets there. Every room you
pass is one more. The doorway shrinks and the hall speeds up as you go.

## Files
- `index.html` — the whole game. Canvas 2D, no dependencies, opens in any
  mobile browser.
- `bot_playtest.js` — a test player. `node bot_playtest.js`. Not shipped.

## How it is played
- Hold anywhere: the light rises.
- Release: it drifts down gently (about 130px/s). Slow on purpose, so a late
  call can still be corrected.
- Touch the screen, or space/up arrow on a keyboard.
- One "second chance" per run (the rewarded-ad hook). Best score in
  localStorage.

## Status
Playable end to end. The test player is deliberately dumb — one rule, no
look-ahead — and gets a median of 32 seconds and 14 rooms, best run 61
seconds and 33 rooms. If that bot can, a human with eyes can.

## Bugs that were fixed, and how they were caught
1. **Doorways you could not get to.** The reach limit was a guessed constant,
   so two doorways could be generated at opposite ends of the screen with no
   way to cross. It is now integrated from the same accel/drag the light
   moves with, and measured at the speed the hall will be scrolling when
   the doorway *arrives* — not when it spawned. (A door granted at speed 120
   was being met at 180, when the allowance no longer covered the crossing.)

2. **Dying to a wall you had already passed.** Collision used the light's
   radius, so a light whose centre was past the bar was still caught by the
   trailing sliver of it. The centre decides now.

3. **Dying without touching anything.** The light sank under gravity, so
   opening the game and reading the screen killed you on the first wall in
   nine seconds. Release is now a gentle drift.

4. **Two walls blurring into one.** Walls faded in over 160px above and
   below, so nearby walls overlapped into a mush and you couldn't tell which
   gap was yours. Hard edges now, and the doorway has a lit lintel and
   threshold so the hole is the bright thing you read.

The test player audits reachability at spawn and fails the run if any doorway
is placed further from the one before it than the light can physically travel.
Currently 0 unreachable of 242 pairs checked.

## Notes for whoever picks this up
Screen y grows downward. Doors spawn above the screen at negative y and
scroll down toward the light, so the next wall you have to get through is the
door with the LARGEST y that is still <= light.y. Getting that backwards cost
several rounds of debugging — every bot written that way filtered out the very
doors it needed to aim at.

`Math.random` in the test is seeded so runs reproduce.
