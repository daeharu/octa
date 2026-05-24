# Slark Script (octarine-wrapper)

TypeScript script for the Dota 2 hero **Slark** built against the
[`octarine-public/wrapper`](https://github.com/octarine-public/wrapper) SDK.

## Features

- **Hit & Run** combat loop: intelligent stick / approach, attack windowing
  via `async/await + FrameDelay`, automatic retreat when HP / nearby-enemy
  thresholds are exceeded.
- **Dodger**: reacts to linear projectiles (Pudge hook, Mirana arrow, etc.)
  and tracking projectiles (Lina laguna, Lion finger, etc.) with a tiered
  response — side-step move → Pounce → Shadow Dance.
- **Ability suite**: dedicated wrappers for `slark_dark_pact`,
  `slark_pounce`, `slark_essence_shift`, `slark_shadow_dance`.
- **Menu**: enable toggles, combo key, HP thresholds, per-ability switches.

## Project layout

```
src/
  index.ts                 ← entry — instantiates SlarkController
  Core/
    SlarkController.ts     ← wires EventsSDK handlers, owns subsystems
    Context.ts             ← per-game state shared by all modules
    Menu.ts                ← typed menu tree
    Threat.ts              ← reusable enemy-threat analyser
    FrameDelay.ts          ← async sleep on top of TaskManager
  Abilities/Slark/
    Base.ts                ← shared SlarkAbilityWrapper base
    DarkPact.ts
    Pounce.ts
    EssenceShift.ts
    ShadowDance.ts
    index.ts               ← SlarkAbilities aggregate
  Combat/
    Combat.ts              ← Hit & Run coroutine
  Movement/
    Movement.ts            ← ambient kiting when not comboing
    Dodger.ts              ← projectile-dodge reactions
```

## Constraints respected

- Strict TypeScript (`strict: true`, no `any`).
- No `setInterval`, no `while(true)` — all looping done through
  `EventsSDK.on("PostDataUpdate", ...)`.
- Coroutines use `async / await` with `FrameDelay` (a thin wrapper around
  `TaskManager.Begin` from the wrapper SDK).
- Modular structure — each ability and subsystem in its own file, all built
  on top of base classes from the SDK.
