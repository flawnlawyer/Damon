# Damon vs Gray Shadows

A browser-based side-scrolling action/survivor game built with vanilla JavaScript and the HTML5 Canvas API — no frameworks, no build tools, just open `index.html` and play.

---

## Story

Prince Damon stands at the edge of a mysterious veil, fighting an endless tide of gray shadows that pour from the darkness beyond. Survive long enough and the Veil Titan itself will emerge to test him. Story fragments surface as milestones are reached, hinting at a fallen kingdom that has not forgotten its prince.

---

## Gameplay

- **Survive** waves of gray shadow enemies that move from right to left.
- **Fire energy pulses** to destroy shadows before they reach Damon.
- **Collect Power Orbs** for a temporary shield or a 2× score multiplier.
- **Face the Veil Titan** boss every 50 points — it enters a rage phase at half health.
- The game ends when Damon loses all 3 lives.

### Scoring

| Event | Points |
|---|---|
| Shadow destroyed | 1 × multiplier |
| Power Orb collected | 3 × multiplier |
| Veil Titan defeated | 5 × multiplier |

The 2× multiplier lasts **8 seconds** and is granted by a gold multiplier orb.  
Your **high score is saved** to `localStorage` and displayed on the menu and game-over screen.

### Difficulty Scaling

Spawn interval shrinks as your score rises:

```
interval = max(550 ms, 2200 ms − score × 18)
```

At score 30+, there is a 30 % chance of double shadow spawns. A Veil Titan boss spawns at every 50-point milestone (50, 100, 150, …).

---

## Controls

| Key | Action |
|---|---|
| `W` / `↑` | Move up |
| `S` / `↓` | Move down |
| `A` / `←` | Move left |
| `D` / `→` | Move right |
| `Space` | Fire energy pulse |
| `P` / `Escape` | Pause / Resume |

---

## How to Run

No installation or build step required.

```bash
# Clone or download the repository, then open:
index.html
```

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari). A local file server is not required.

> **Note:** Audio uses the Web Audio API and is unlocked on the first button click (browser autoplay policy).

---

## Project Structure

```
index.html                  — Entry point, HTML shell, screen overlays
style.css                   — All styling (dark theme, HUD, screens, animations)
js/
├── main.js                 — State machine (MENU/PLAYING/PAUSED/GAMEOVER) + game loop
├── canvas.js               — DPI-aware canvas setup (W, H, ctx)
├── input.js                — Keyboard input (held keys + one-shot pressed flags)
├── utils.js                — Math helpers, AABB & circle collision, glow helper
├── entities/
│   ├── damon.js            — Player: movement, attacking, hit detection, shield, drawing
│   ├── attackPulse.js      — Projectile: travels right at speed 9, 1600 ms lifetime
│   ├── shadow.js           — Basic enemy: moves left, organic blob, 2 glowing eyes
│   ├── boss.js             — Veil Titan: enter → patrol → charge → rage phases, 12 HP
│   └── powerOrb.js         — Collectible: shield (blue) or 2× multiplier (gold)
└── systems/
│   ├── audioSystem.js      — Procedural Web Audio SFX + ambient drone/melody
│   ├── particleSystem.js   — Background particles, light streaks, memory silhouettes
│   ├── scoreSystem.js      — Score, multiplier timer, localStorage high score, story milestones
│   └── spawnSystem.js      — Timed spawning of shadows, bosses, and power orbs
└── ui/
    ├── hud.js              — Live DOM overlay: score, lives, multiplier badge, shield bar
    ├── screens.js          — Menu / pause / game-over screen transitions
    └── storyPopup.js       — Milestone narrative popups and ambient story messages
```

---

## Architecture Overview

The game runs a single `requestAnimationFrame` loop inside `main.js`. The loop drives a simple state machine:

```
MENU → (Start) → PLAYING ⇄ PAUSED
                     ↓
                 GAMEOVER → (Restart) → PLAYING
                          → (Menu)    → MENU
```

**Update order each frame (PLAYING state):**
1. Damon movement, attack cooldown, shield timer, invincibility blink
2. Particle system, score system, spawn system
3. Attack pulse ↔ shadow collision → shadow dies, score added
4. Attack pulse ↔ boss collision → boss takes damage, boss dies on 0 HP
5. Shadow ↔ Damon collision → Damon loses a life (if not invincible/shielded)
6. Boss ↔ Damon collision → same as above
7. Power orb ↔ Damon collection → shield or multiplier applied
8. Story milestone check → popup shown
9. HUD updated
10. Death check → transition to GAMEOVER

**Collision:** All inter-entity checks use circle collision (`circleCollide` in `utils.js`).

---

## Entities

### Damon (Player)
- Confined to the **left 45 %** of the screen horizontally.
- 3 lives; **1 400 ms invincibility** window after each hit.
- Attack cooldown: **350 ms** between pulses.
- Shield orb grants invincibility for ~5 seconds (300 frames).
- Drawn entirely with Canvas 2D API: animated cape, crown, glowing eyes, walk cycle.

### Shadow (Basic Enemy)
- Spawns on the right edge, drifts left with organic vertical wobble.
- Destroyed by a single attack pulse; death triggers an expanding burst animation.
- Size variant (large: 1.3–1.8×) moves slower; at score > 30, doubles can appear.

### Veil Titan (Boss)
- **12 HP**, 200 px health bar on screen.
- Phases: slide-in enter → sine-drift patrol → horizontal charge → **rage** at ≤ 6 HP.
- Rage mode increases speed, charge frequency, and turns aura/eyes red.

### Attack Pulse
- Travels right at **9 px / frame**.
- Lifetime: **1 600 ms** or leaves the screen.
- Rendered as a white-purple gradient core with trailing ring animations.

### Power Orb
- Spawns every **14 seconds**.
- **55 %** chance: Shield orb (blue ◈) — grants a timed shield to Damon.
- **45 %** chance: Multiplier orb (gold ✦) — activates 2× scoring for 8 seconds.

---

## Systems

### Audio System
All sound is **procedurally generated** with the Web Audio API — no audio files needed.

| Sound | Description |
|---|---|
| Attack | Sine oscillator, 520 → 180 Hz sweep, 0.2 s |
| Shadow death | Bandpass-filtered white noise burst, 0.3 s |
| Player hit | Sawtooth oscillator, 90 → 40 Hz, 0.28 s |
| Orb collect | Three staggered sine tones (440 / 550 / 660 Hz) |
| Boss roar | Distorted sawtooth, 40 → 25 Hz, 0.85 s |
| Boss hit | Square wave, 200 → 80 Hz, 0.14 s |

**Ambient music** runs continuously: three detuned sine drones (55 / 55.3 / 82.5 Hz) plus a slow triangle-wave melody loop.

### Particle System
Three layers of visual atmosphere:
- **Floating particles** — 180 blue/purple dots drifting upward.
- **Light streaks** — diagonal rays crossing the screen every 1.8–4 s.
- **Memory shapes** — faint castle or figure silhouettes drifting in the right half, up to 3 at once.

### Score System
- Tracks score, 2× multiplier state, and high score (persisted in `localStorage`).
- **Story milestones** trigger a narrative popup at scores 10, 25, 50, 75, and 100.

### Spawn System
- Shadows, bosses, and power orbs are all timer-based.
- Shadow spawn interval shrinks linearly with score (floor 550 ms).
- One boss per 50-point threshold; only one boss active at a time.

---

## UI

- **HUD** — fixed top bar showing score, best score, life hearts, multiplier badge, and shield bar.
- **Menu screen** — animated title with glow pulse, high score display, and controls legend.
- **Pause screen** — glassmorphism overlay accessible with `P` or `Escape`.
- **Game-over screen** — shows final score, best score, score-dependent epilogue text, and a "NEW RECORD" tag when the high score is beaten.
- **Story popup** — bottom-center overlay for milestone and ambient narrative messages.
- **Boss warning** — red-glowing banner that appears at the top when a Veil Titan spawns.

---

## Story Milestones

| Score | Message |
|---|---|
| 10 | *Damon remembers a fragment of home.* |
| 25 | *The night whispers secrets he once knew.* |
| 50 | *A mighty shadow rises… the night is testing him.* |
| 75 | *He can feel the light, somewhere beyond the veil.* |
| 100 | *The kingdom stirs — Damon is not forgotten.* |

Ambient story messages also appear periodically during play:
- *"Light is not gone… yet."*
- *"The veil remembers everything."*
- *"He will not fall. Not today."*
- *"Even shadows fear the dawn."*

---

## Browser Compatibility

Requires a modern browser with support for:
- HTML5 Canvas API
- ES Modules (`type="module"`)
- Web Audio API
- CSS custom properties and `backdrop-filter`

Tested in Chrome 120+, Edge 120+, Firefox 121+.

---

## License

This project is for personal / portfolio use. No external libraries or assets are used — all code, visuals, and audio are original.
