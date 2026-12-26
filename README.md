# hallway-light

One-thumb mobile game: a small ghost light drifting through a dark, rearranging house.
A wall of the hall sweeps toward you with a gap in it. Hold to rise, let go to sink, and
be standing in the gap when the wall gets there. Every room you pass is one more.

## Files
- index.html — the whole game (canvas 2d, no dependencies, works in any mobile browser)

## Status
Playable end to end: menu, run, death screen, best score in localStorage, one "second chance"
per run (the rewarded-ad hook). A scripted bot survives 15-30s and 4-13 rooms per run;
the gap shrinks as you go so runs end.
