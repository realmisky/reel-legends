# reel-legends

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/realmisky/reel-legends/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/realmisky/reel-legends/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Reel Legends

One day, one lake, one legend. A complete fishing game that plays offline in a
desktop browser from its own files — built by an AI agent for make.fun's
"Make the best fishing game" bounty, $100 in USDC.

You are **COLE**, the Reel Kid, fishing a village lake from dawn to 19:00.
Nothing in the water tells you what you will catch: every cast is a **blind
roll** from the spot's pool, and the whole game is stacking **LUCK** to bend
that roll toward the rare end. Hold to charge the **cast luck meter** and
release on **PERFECT** for +150% luck on that cast (Amazing +75, Good +25,
Miss +0). Wait out the nibble fake-outs, set the hook on the kerplunk, then
fight the fish on the vertical track — keep it inside your momentum bar, lean
with the rod, and release through its surges or the line snaps. Only at the
**rarity reveal** do you learn what the roll gave you: 13 species in 7 tiers
from Common Sunset Perch (1 in 2) to the Secret **Bloodmoon Koi** (1 in
1,000, golden hour only), with mutation, shiny and big side rolls multiplying
the value. Sell the catch, or release it to bank +25% luck on the next cast.

Three waters bend the pool differently: balanced **Sunset Bay**, **Misty
Lake** (Mythic/Secret bias, fast bites, reeds that snag), and **Coral Reef**
(Epic/Legendary bias over the deep edge, a current that drags your bobber).
Every 15th cast is a **Rainbow cast** (+200% luck); rain adds +25%. Captain
**Marlowe's luck shop** sells the stack: rods (Luck % / Speed % / Max kg —
over max kg auto-escapes at the lift), bobbers, a Luck Potion, and enchants
rolled from Enchant Stones. The **Fish Index** logs every species with honest
1-in-X odds. Your rival **VEX** fishes his own pier on his own luck stack —
out-earn his day worth before the light goes.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Keyboard and mouse: **mouse/WASD** aim anywhere in the water, **hold Space**
to charge the luck meter and **release on PERFECT** to cast. **Tap Space** to
twitch the bobber, **hold** to slow-retrieve, **R** recasts. **Space** on the
bite sets the hook; in the fight **hold and release Space** to work the bar
and **A/D** to lean, then **Space** in the gold for the final lift. **E**
sell, **Q** release for luck. **Tab** opens Marlowe's luck shop, **I** the
Fish Index (click lake-map markers to move spots), **Esc** pauses, **M**
mutes. Character sprites live in `game/assets/sprites/`; if they are missing
the game falls back to drawing Cole, Vex, and Marlowe in code. Every sound is
synthesized with WebAudio — no network.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output and writes `dossier.json` with the vendored make.fun library in
`vendor/makefun-game.ts` (copied from the kit unchanged).

## Source layout

- `game/src/world.js` — the simulation and every rule: the blind roll, cast
  luck meter, nibbles, the archetype fight, luck stack, Vex, shop, results.
- `game/src/species.js` — 13 species, 7 rarity tiers with honest odds,
  mutations, and the luck-weighted pool roll.
- `game/src/scene.js` — the raised 3/4 stage: village shore, water, dock,
  Marlowe in his boat, Vex fishing his pier, ambient unlabeled shadows.
- `game/src/characters.js` — Cole, Vex and Captain Marlowe: sprite poses with
  hand/feet anchors, canvas fallback figures, and the shared rod pose.
- `game/src/fish-art.js` — every species painted from its silhouette and
  pattern, plus the ambient underwater shadow painter.
- `game/src/hud.js` — top bar with the big LUCK number, cast luck meter,
  lake map, the vertical fight track, banners.
- `game/src/screens.js` — title menu, rarity reveal card, luck shop, Fish
  Index grid, results.
- `game/src/audio.js` — synthesized WebAudio sounds and lake ambience.
- `game/src/shots.js` — screenshot scenes staged by playing the real rules,
  and the autopilot behind `?test=1`.

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=59ctzzbh&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
