# Aetheria: Sovereign Chronicles — Game Design Document

## Phase 1 — World, progression, and core math

### Pillars
- **Mythic technology:** elemental spirits coexist with orbital infrastructure, neural sigils, and ruined empires.
- **Readability before spectacle:** every creature has a visible silhouette, telegraphed intent, and clear combat state.
- **Player-authored collection:** scanning, stealth, battling, and disc choice all contribute to a catch; no single method is mandatory.
- **A living frontier:** zones, arena challengers, and apex raids unlock as the Sovereign Archive is restored.

### World structure
The playable region is a continuous open-world landmass wrapped around **Aurelia Prime**, a black-glass Metropolis Hub. Districts connect through gates and traversable terrain rather than menus. Story travel can use fast-travel beacons after discovery.

| Region | Role and progression | Field interactions |
|---|---|---|
| Aurelia Prime | Tutorial, vendors, Archive, party/PC, crafting, quest board; safe hub | Scan tutorial, starter selection, healing, fast travel |
| Cinder Veil | Fire/Solar-Phoenix ecology; first field trial | Heat vents, ember grass, fire-resistant mount routes |
| Verdant Circuit | Cyber and water channels; traversal upgrade | Scan relays, electrified water bridges, stealth cover |
| Basalt Crown | Earth/Shadow-Dragon cliffs; midgame trial | Breakable mineral walls, climbing mount paths |
| Umbral Trench | Late-game shadow-Dragon biome; high-risk wild packs | Darkness visibility, noise-driven aggro, rare tracks |
| Celestial Scar | Endgame Solar-Phoenix and apex raid region | Raid pylons, rotating hazards, legendary telegraphs |
| Underground Cyber-Arenas | Instanced tactical arenas beneath city districts | Champion matches, ranked rematches, rule modifiers |
| Healing Shrines | Field checkpoints in every major zone | Restore squad/energy, save, activate fast travel |
| World Boss Raid sites | Seamless entry into multi-phase boss battle arenas | Solo companion AI or co-op-ready encounter structure |

### Core exploration loop
1. Accept a contract, trial, or raid lead at the Archive.
2. Traverse the world in real time; scan wildlife to reveal level, affinity, temperament, and capture research.
3. Crouch and use foliage/terrain to reduce detection. Sprinting, attacks, and loud mounts add noise; a creature moves through **idle → curious → alert → aggro** based on sight, sound, and distance.
4. Approach a wild creature from cover, interact to initiate combat, or scan and disengage. Mount-capable creatures provide a traversal ability once bonded.
5. The encounter camera and HUD fade in while both actors remain in place; world hazards become arena modifiers. No loading screen is required for ordinary encounters.
6. Use tactical turns, status, switching, and discs. Win, retreat, or lose; capture adds a creature to the active squad or PC.
7. Return to a shrine or hub, heal, upgrade equipment, and unlock the next route.

### Progression and combat
Creature level is capped at 100. A creature's effective stat is `floor(base_stat * (1 + 0.045 * (level - 1)) * (1 + 0.10 * (IV / 31)))`. IV is an integer from 0 to 31 per stat. Nature/passives are additional explicit modifiers; they never silently change the displayed base stat. Energy resets to its maximum at battle start and regenerates by 2 after each turn, capped at 10. Standard move costs are 2–5.

Combat is turn-based after the transition. A turn consists of one move, item, switch, capture attempt, or retreat. Speed determines order; ties are resolved by a fair 50/50 roll. Status duration ticks at end of the afflicted creature's turn. A creature at zero HP faints and is replaced by the next able party member.

### Exact damage formula
For a damaging move:

`L = floor((2 * attacker_level / 5) + 2)`

`base = floor((L * move_power * (effective_ATK / max(1, effective_DEF))) / 50) + 2`

`STAB = 1.5 if move_element is one of attacker's elements, otherwise 1.0`

`type = product of defender matchup multipliers for each attacking element against each defender element`

`critical = 1.5 on a 1/16 roll, otherwise 1.0`

`variance = uniform integer in [85, 100] / 100`

`damage = max(1, floor(base * STAB * type * critical * variance))`

If `type == 0`, damage is 0. Accuracy is checked separately: hit when `random(0, 99) < clamp(move_accuracy + accuracy_stage_delta, 1, 100)`. The default chart has no immunity, but the formula supports zero.

### Capture Disc formula and shake check
Only wild, non-boss creatures can be captured. Let `H` be current HP / max HP clamped to [0,1], `T` be status factor (none 1.0, burn 1.15, slow 1.20, stun 1.35, sleep 1.50), and `D` the disc multiplier (Standard 1.0, Cyber-Lock 2.0, Sovereign Gold 4.0). Each species has `capture_rate` from 0.15 to 0.90.

`chance = clamp(capture_rate * D * (0.25 + 0.75 * (1 - H)) * T, 0.03, 0.95)`

The throw runs a **three-shake check**. `shake_threshold = 1 - chance^(1/3)`. For each of three shakes, draw uniform [0,1); any draw below threshold breaks free. Three successful shakes means capture. This construction makes the total capture probability exactly `chance` before rounding. Bosses are immune to capture and display a clear message.

### XP and stat growth through level 100
Species growth rates: **Swift** `G(n)=ceil(6n^3/5)`, **Balanced** `G(n)=n^3`, and **Apex** `G(n)=ceil(6n^3/5)` with an additional 20% raid XP reduction. `n` is the target level; level `n` requires `G(n)-G(n-1)` XP, with `G(0)=0`. Battle XP is `floor((opponent_level * 20 + opponent_base_stat_sum / 10) * participation_factor * trainer_bonus)`. Participation is 1.0 for active participants and 0.5 for party members with the Archive Share upgrade. On level up, each stat gains `max(1, floor(base_stat * 0.045))`; HP additionally gains 2. Level 100 is the hard cap. Level-up moves/evolutions are queued and resolved after battle, never interrupting a turn.

## Phase 2 — Content rules
The machine-readable 12-species roster and complete 6×6 matchup matrix are in [`../data/aetheria.json`](../data/aetheria.json). Element multipliers are applied independently per defender element and multiplied together. Entries include all required combat and visual fields. The three starter lines each have three stages; the last three entries are non-capturable Apex raid bosses.

## Phase 3 — Engine architecture
The Godot 4 scripts are in [`../godot`](../godot). Add `PartyManager.gd` as an Autoload named `PartyManager`; assign `BattleManager.gd` to a battle scene node and connect its signals from the battle UI. `MonsterData` and `MoveData` are serializable custom Resources. The hierarchy is designed for keyboard/gamepad UI navigation and data-driven encounters.

### Exact battle scene tree
```text
BattleRoot (Node)
├── BattleManager (Node, BattleManager.gd)
├── Arena (Node2D)
│   ├── Background (Sprite2D)
│   ├── PlayerMonster (Node2D)
│   │   ├── Sprite (Sprite2D)
│   │   └── AnimationPlayer (AnimationPlayer)
│   └── EnemyMonster (Node2D)
│       ├── Sprite (Sprite2D)
│       └── AnimationPlayer (AnimationPlayer)
└── HUD (CanvasLayer)
    ├── EnemyPanel (Control)
    ├── PlayerPanel (Control)
    ├── MessagePanel (PanelContainer)
    ├── ActionMenu (Control)
    ├── MoveGrid (GridContainer)
    ├── BagPanel (Control)
    ├── PartyPanel (Control)
    └── Transition (ColorRect)
```

## Phase 4 — Playable prototype
Open [`../index.html`](../index.html) directly in a modern browser. It is self-contained, uses Canvas and Web Audio, and stores progress in localStorage. Controls: WASD/arrows move, E interacts, Shift sneaks, click/tap UI buttons in combat. M toggles sound. The prototype is a compact vertical slice with the core loop, not a networked production MMO.
