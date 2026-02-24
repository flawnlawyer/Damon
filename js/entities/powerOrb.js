// js/entities/powerOrb.js — Floating glowing power orb

import { ctx } from '../canvas.js';
import { rand } from '../utils.js';
import { audioSystem } from '../systems/audioSystem.js';

// Orb types: 'shield' (blue) | 'multiplier' (gold)
export class PowerOrb {
    constructor(x, y) {
        this.type = Math.random() < 0.55 ? 'shield' : 'multiplier';
        this.x = x;
        this.y = y;
        this.r = 14;
        this.dead = false;
        this.dying = false;
        this.age = 0;
        this.dyingAge = 0;
        this.floatSeed = Math.random() * Math.PI * 2;
        this.speed = rand(0.8, 1.5);
    }

    get cx() { return this.x; }
    get cy() { return this.y; }
    get hitCircle() { return { cx: this.x, cy: this.y, r: this.r + 4 }; }

    update(dt) {
        if (this.dying) {
            this.dyingAge += dt;
            if (this.dyingAge > 350) this.dead = true;
            return;
        }
        this.age += dt;
        this.x -= this.speed;
        this.y += Math.sin(this.floatSeed + this.age * 0.002) * 0.8;
        if (this.x < -this.r * 2) this.dead = true;
    }

    collect() {
        if (this.dying) return;
        this.dying = true;
    }

    draw() {
        if (this.dead) return;
        const pulse = (Math.sin(this.age * 0.005) + 1) / 2;   // 0..1
        const dyingP = this.dying ? this.dyingAge / 350 : 0;
        const alpha = this.dying ? 1 - dyingP : 0.85 + pulse * 0.15;

        const isShield = this.type === 'shield';
        const innerC = isShield ? '#bfdbfe' : '#fef08a';
        const midC = isShield ? '#3b82f6' : '#f59e0b';
        const outerC = isShield ? '#1d4ed8' : '#b45309';
        const glowC = isShield ? '#60a5fa' : '#fbbf24';

        const scale = this.dying ? 1 + dyingP * 1.2 : 1;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;

        // Outer glow ring
        const ringR = this.r + 5 + pulse * 6;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `${glowC}55`;
        ctx.lineWidth = 3;
        ctx.shadowColor = glowC;
        ctx.shadowBlur = 20 + pulse * 15;
        ctx.stroke();

        // Core orb
        ctx.beginPath();
        ctx.arc(0, 0, this.r, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, this.r);
        g.addColorStop(0, innerC);
        g.addColorStop(0.5, midC);
        g.addColorStop(1, outerC);
        ctx.fillStyle = g;
        ctx.shadowColor = glowC;
        ctx.shadowBlur = 30;
        ctx.fill();

        // Icon inside
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = `bold ${this.r}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 0;
        ctx.fillText(isShield ? '◈' : '✦', 0, 1);

        ctx.restore();
    }
}
