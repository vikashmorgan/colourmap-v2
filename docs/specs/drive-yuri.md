# Yuri, the bad guy

"Give him another name. But big fur jacket and gold chain. Gold teeth." (Vikash, 2026-12-29) Then: "I like the bad
guy, we can call him Yuri." An invented man, a robot oligarch, who looks like nobody real.

- **Head**: polished steel, one pane of black glass, no eyes. Plainly a machine: no nose, no lips, no brow.
- **Teeth**: two rows of six small gold ingots in a dark slot. `gold` in `components/robots/jaws.ts`, so any robot
  can have them.
- **Fur**: a whole black sable to the shins with silver on its ends. Round his neck it is short, dense and soft ("a
  bit less pointy and fluffy and long on the part … around his neck"). It hangs open, further than other coats, so
  the gold shows. `sable` in `components/mothership/army-coats.ts`.
- **Chain**: one chain of heavy gold links on his bare steel chest, with nothing hanging from it.
- **Rings**: three on each hand, one with a black stone. Gold round his ears.
- **Under it**: black leather trousers, tall black boots. No star anywhere: he is not of the army.

## How he stands

"He can also have a baseball bat to look extra badass that he carries on his shoulder, but not always, sometimes, or
arms crossed like strong man." `yuriStands(body, env)` closes his hands to fists; `update(t, stance)` goes after the
body's own pose:

- `crossed`: arms crossed high on his chest, the chain over them.
- `bat`: an old dark bat with a gold knob and two gold bands on his right shoulder. Only sometimes.
- `easy`: his arms hang, no bat.

`YURI` in `components/mothership/yuri.ts` is one more robot on the shared bones, so he walks like all of them. The
coat and the teeth are in the robot builder too.

## Not yet

He stands nowhere in the game. Proposed, not decided: he sells the communists' pulse to the club on the roof.
