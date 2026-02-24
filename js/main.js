// js/main.js — Master game loop & state machine

import { canvas, ctx, W, H, resize } from './canvas.js';
import { keys, pressed, clearPressed } from './input.js';
import { circleCollide, aabb } from './utils.js';
import { Damon } from './entities/damon.js';
import { ParticleSystem } from './systems/particleSystem.js';
import { SpawnSystem } from './systems/spawnSystem.js';
import { ScoreSystem } from './systems/scoreSystem.js';
import { audioSystem } from './systems/audioSystem.js';
import { HUD } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { StoryPopup } from './ui/storyPopup.js';

// ── Game States ───────────────────────────────────────────────────────────────
const STATE = { MENU: 0, PLAYING: 1, PAUSED: 2, GAMEOVER: 3 };

let state = STATE.MENU;
let lastTime = 0;
let damon, particles, spawner, scorer, hud, screens, story;
let shadows = [];
let orbs = [];
let bosses = [];
let prevScore = 0;
let bossWarning = null;

// ─────────────────────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────────────────────
function init() {
    hud = new HUD();
    screens = new Screens();
    story = new StoryPopup();

    // Add boss warning div dynamically
    bossWarning = document.createElement('div');
    bossWarning.id = 'boss-warning';
    bossWarning.textContent = '⚠ VEIL TITAN APPROACHES ⚠';
    document.body.appendChild(bossWarning);

    screens.showMenu(parseInt(localStorage.getItem('damon_hs') || '0', 10));
    wireButtons();
    requestAnimationFrame(loop);
}

// ─────────────────────────────────────────────────────────────────────────────
// BUTTON WIRING
// ─────────────────────────────────────────────────────────────────────────────
function wireButtons() {
    document.getElementById('btn-start').addEventListener('click', startGame);
    document.getElementById('btn-restart').addEventListener('click', startGame);
    document.getElementById('btn-resume').addEventListener('click', resumeGame);
    document.getElementById('btn-controls').addEventListener('click', toggleControls);

    document.getElementById('btn-menu-pause').addEventListener('click', () => {
        state = STATE.MENU;
        screens.hidePause();
        screens.showMenu(scorer?.highScore ?? 0);
        hud.hide();
        story.hide();
    });
    document.getElementById('btn-menu-go').addEventListener('click', () => {
        state = STATE.MENU;
        screens.hideAll();
        screens.showMenu(scorer?.highScore ?? 0);
        hud.hide();
        story.hide();
    });
}

function toggleControls() {
    const p = document.getElementById('controls-panel');
    p.classList.toggle('hidden');
}

// ─────────────────────────────────────────────────────────────────────────────
// GAME START / RESET
// ─────────────────────────────────────────────────────────────────────────────
function startGame() {
    audioSystem.init();   // unlock audio on first gesture
    resize();

    damon = new Damon();
    particles = new ParticleSystem();
    spawner = new SpawnSystem();
    scorer = new ScoreSystem();

    shadows = [];
    orbs = [];
    bosses = [];
    prevScore = 0;

    screens.hideAll();
    hud.show();
    story.hide();
    hideBossWarning();

    state = STATE.PLAYING;
    lastTime = performance.now();
}

function resumeGame() {
    screens.hidePause();
    state = STATE.PLAYING;
    lastTime = performance.now();
}

// ─────────────────────────────────────────────────────────────────────────────
// GAME OVER
// ─────────────────────────────────────────────────────────────────────────────
function gameOver() {
    state = STATE.GAMEOVER;
    hud.hide();
    hideBossWarning();
    const isNew = scorer.score >= scorer.highScore && scorer.score > 0;
    screens.showGameOver(scorer.score, scorer.highScore, isNew);
}

// ─────────────────────────────────────────────────────────────────────────────
// BOSS WARNING
// ─────────────────────────────────────────────────────────────────────────────
function showBossWarning() {
    bossWarning.classList.add('visible');
    setTimeout(() => bossWarning.classList.remove('visible'), 2500);
}
function hideBossWarning() {
    bossWarning.classList.remove('visible');
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN LOOP
// ─────────────────────────────────────────────────────────────────────────────
function loop(now) {
    const dt = Math.min(now - lastTime, 80);  // cap delta to avoid spiral
    lastTime = now;

    // ── Pause toggle ──────────────────────────────────
    if (state === STATE.PLAYING && pressed.pause) {
        clearPressed();
        state = STATE.PAUSED;
        screens.showPause();
    } else if (state === STATE.PAUSED && pressed.pause) {
        clearPressed();
        resumeGame();
    }
    clearPressed();

    // ── Draw background regardless of state ───────────
    drawBackground();

    if (state === STATE.PLAYING) {
        update(dt, now);
        draw();
    } else if (state === STATE.PAUSED || state === STATE.GAMEOVER) {
        // Still draw world behind overlay
        if (damon) draw();
    }

    requestAnimationFrame(loop);
}

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────────────────────
function update(dt, now) {
    // Player
    damon.update(dt, keys, now);

    // Systems
    particles.update(dt);
    scorer.update(dt);
    spawner.update(dt, scorer.score, shadows, orbs, bosses);

    // Boss warning
    if (bosses.length > 0 && !bosses[0]._warned) {
        bosses[0]._warned = true;
        showBossWarning();
    }

    // Shadows update + pulse vs shadow collision
    shadows.forEach(s => s.update(dt));
    damon.pulses.forEach(pulse => {
        shadows.forEach(shadow => {
            if (!shadow.dying && circleCollide(
                { cx: pulse.cx, cy: pulse.cy, r: pulse.r },
                shadow.hitCircle
            )) {
                pulse.dead = true;
                shadow.kill();
                scorer.addShadow();
            }
        });
    });

    // Pulse vs boss collision
    damon.pulses.forEach(pulse => {
        bosses.forEach(boss => {
            if (!boss.dying && circleCollide(
                { cx: pulse.cx, cy: pulse.cy, r: pulse.r },
                boss.hitCircle
            )) {
                pulse.dead = true;
                boss.takeDamage();
                if (boss.dying) { scorer.addBoss(); }
            }
        });
    });

    // Shadows vs Damon collision
    shadows.forEach(shadow => {
        if (!shadow.dying && circleCollide(shadow.hitCircle, {
            cx: damon.hitbox.x + damon.hitbox.w / 2,
            cy: damon.hitbox.y + damon.hitbox.h / 2,
            r: Math.min(damon.hitbox.w, damon.hitbox.h) / 2,
        })) {
            if (damon.hit()) shadow.kill();
        }
    });

    // Boss vs Damon collision
    bosses.forEach(boss => {
        if (!boss.dying && circleCollide(boss.hitCircle, {
            cx: damon.hitbox.x + damon.hitbox.w / 2,
            cy: damon.hitbox.y + damon.hitbox.h / 2,
            r: Math.min(damon.hitbox.w, damon.hitbox.h) / 2,
        })) {
            damon.hit();
        }
    });

    // Orbs vs Damon
    orbs = orbs.filter(orb => {
        orb.update(dt);
        if (!orb.dying && circleCollide(orb.hitCircle, {
            cx: damon.x + damon.w / 2,
            cy: damon.y + damon.h / 2,
            r: 22,
        })) {
            orb.collect();
            if (orb.type === 'shield') {
                damon.collectOrb('shield');
            } else {
                scorer.activateMultiplier();
                damon.collectOrb('multiplier');
            }
            scorer.addOrb();
        }
        return !orb.dead;
    });

    // Bosses update and cleanup
    bosses = bosses.filter(b => {
        b.update(dt);
        if (b.dead) { spawner.onBossDead(); }
        return !b.dead;
    });

    // Clean dead shadows
    shadows = shadows.filter(s => !s.dead);

    // Story milestone check
    const story_text = scorer.consumeStory();
    if (story_text) story.show(story_text);
    story.update(dt);

    // HUD update
    hud.update(
        scorer.score,
        scorer.highScore,
        damon.lives,
        damon.maxLives,
        scorer.multiplier,
        damon.shieldPct
    );

    // Check boss warning off
    if (bosses.length === 0) hideBossWarning();

    // Game over check
    if (damon.dead) gameOver();
}

// ─────────────────────────────────────────────────────────────────────────────
// DRAW
// ─────────────────────────────────────────────────────────────────────────────
function drawBackground() {
    // Deep dark gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#020409');
    bg.addColorStop(0.5, '#050710');
    bg.addColorStop(1, '#080415');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.9);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Ambient purple glow left (where Damon is)
    const leftGlow = ctx.createRadialGradient(W * 0.12, H * 0.5, 0, W * 0.12, H * 0.5, W * 0.35);
    leftGlow.addColorStop(0, 'rgba(90,50,160,0.12)');
    leftGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, W, H);
}

function draw() {
    // Particles behind everything
    if (particles) particles.draw();

    // Orbs
    orbs.forEach(o => o.draw());

    // Shadows
    shadows.forEach(s => s.draw());

    // Bosses
    bosses.forEach(b => b.draw());

    // Damon (on top of everything)
    if (damon) damon.draw();

    // Separator line — the veil boundary
    ctx.save();
    ctx.strokeStyle = 'rgba(167,139,250,0.06)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 12]);
    ctx.beginPath();
    ctx.moveTo(W * 0.48, 0);
    ctx.lineTo(W * 0.48, H);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
}

// ─────────────────────────────────────────────────────────────────────────────
// BOOT
// ─────────────────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', init);
