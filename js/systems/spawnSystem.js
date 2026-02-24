// js/systems/spawnSystem.js — Enemy, boss and orb spawning

import { Shadow } from '../entities/shadow.js';
import { Boss } from '../entities/boss.js';
import { PowerOrb } from '../entities/powerOrb.js';
import { W, H } from '../canvas.js';
import { rand } from '../utils.js';

const BASE_INTERVAL = 2200;  // ms between shadow spawns (start)
const MIN_INTERVAL = 550;   // fastest spawn rate
const ORB_INTERVAL = 14000; // ms between orb spawns
const BOSS_EVERY = 50;    // score multiple to spawn boss

export class SpawnSystem {
    constructor() { this.reset(); }

    reset() {
        this.shadowTimer = 0;
        this.orbTimer = 0;
        this.bossThreshold = BOSS_EVERY;
        this.bossActive = false;
    }

    /** Returns arrays of newly spawned entities */
    update(dt, score, shadows, orbs, bosses) {
        const interval = Math.max(MIN_INTERVAL, BASE_INTERVAL - score * 18);

        // ── Shadows ──────────────────────────────────────
        this.shadowTimer += dt;
        if (this.shadowTimer >= interval) {
            this.shadowTimer = 0;
            const count = score > 30 ? (Math.random() < 0.3 ? 2 : 1) : 1;
            for (let i = 0; i < count; i++) {
                const size = Math.random() < 0.15 ? rand(1.3, 1.8) : rand(0.6, 1.1);
                const y = rand(40, H - 40);
                shadows.push(new Shadow(W, y, size));
            }
        }

        // ── Power Orbs ───────────────────────────────────
        this.orbTimer += dt;
        if (this.orbTimer >= ORB_INTERVAL) {
            this.orbTimer = 0;
            const y = rand(60, H - 60);
            orbs.push(new PowerOrb(W + 20, y));
        }

        // ── Boss ──────────────────────────────────────────
        if (!this.bossActive && score >= this.bossThreshold) {
            this.bossActive = true;
            this.bossThreshold += BOSS_EVERY;
            bosses.push(new Boss());
        }
    }

    onBossDead() {
        this.bossActive = false;
    }
}
