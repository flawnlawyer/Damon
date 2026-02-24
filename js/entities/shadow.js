// js/entities/shadow.js — Gray Shadow enemy

import { ctx } from '../canvas.js';
import { rand } from '../utils.js';
import { audioSystem } from '../systems/audioSystem.js';

export class Shadow {
    constructor(x, y, size = 1) {
        this.size = size; // scale multiplier
        this.r = (24 + rand(0, 14)) * size;
        this.x = x + this.r;
        this.y = y;
        this.speed = rand(1.6, 3.4) / Math.sqrt(size);
        this.dead = false;
        this.dying = false;
        this.dyingAge = 0;

        this.shimmerTick = Math.random() * Math.PI * 2;
        this.wobbleSeed = Math.random() * Math.PI * 2;
        this.wobbleSpeed = rand(0.8, 1.8);
        this.driftY = 0;
        this.driftAmp = rand(0.5, 1.8);
        this.driftFreq = rand(0.015, 0.04);
    }

    get cx() { return this.x; }
    get cy() { return this.y; }

    /** Hitbox (circle) */
    get hitCircle() {
        return { cx: this.x, cy: this.y, r: this.r * 0.7 };
    }

    update(dt) {
        if (this.dying) {
            this.dyingAge += dt;
            if (this.dyingAge > 400) this.dead = true;
            return;
        }
        this.x -= this.speed;
        this.shimmerTick += dt * 0.004;
        this.driftY = Math.sin(this.shimmerTick * this.wobbleSpeed + this.wobbleSeed) * this.driftAmp * 20;
        this.y += this.driftY * 0.06;

        if (this.x < -this.r * 2) this.dead = true;
    }

    kill() {
        if (this.dying) return;
        this.dying = true;
        audioSystem.play('shadowDeath');
    }

    draw() {
        const shimmer = (Math.sin(this.shimmerTick * 3) + 1) / 2;  // 0..1
        const alpha = this.dying
            ? Math.max(0, 1 - this.dyingAge / 400)
            : 0.55 + shimmer * 0.25;

        const scale = this.dying
            ? 1 + this.dyingAge / 400 * 0.8
            : 1;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;

        // Shadow body — blob shape
        ctx.beginPath();
        const r = this.r;
        const offsets = [
            [0, -r],
            [r * 0.75, -r * 0.5],
            [r * 0.9, r * 0.3],
            [r * 0.4, r * 0.9],
            [-r * 0.4, r * 0.9],
            [-r * 0.9, r * 0.3],
            [-r * 0.75, -r * 0.5],
        ];
        ctx.moveTo(offsets[0][0], offsets[0][1]);
        for (let i = 0; i < offsets.length; i++) {
            const [x1, y1] = offsets[i];
            const [x2, y2] = offsets[(i + 1) % offsets.length];
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const waveX = Math.sin(this.shimmerTick + i) * r * 0.15;
            const waveY = Math.cos(this.shimmerTick * 1.3 + i) * r * 0.15;
            ctx.quadraticCurveTo(x1 + waveX, y1 + waveY, mx, my);
        }
        ctx.closePath();

        const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#6b7280cc');
        grad.addColorStop(0.5, '#374151bb');
        grad.addColorStop(1, '#1f293700');
        ctx.fillStyle = grad;
        ctx.shadowColor = '#94a3b8';
        ctx.shadowBlur = 20 + shimmer * 15;
        ctx.fill();

        // Inner face — two glowing eyes
        if (!this.dying) {
            const eyeSize = 3 * this.size;
            [[-r * 0.25, -r * 0.1], [r * 0.25, -r * 0.1]].forEach(([ex, ey]) => {
                ctx.beginPath();
                ctx.arc(ex, ey, eyeSize, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(220,220,240,${0.6 + shimmer * 0.4})`;
                ctx.shadowColor = '#e2e8f0';
                ctx.shadowBlur = 12;
                ctx.fill();
            });
        }

        // Dying burst rings
        if (this.dying) {
            const p = this.dyingAge / 400;
            for (let ring = 0; ring < 3; ring++) {
                const rr = r * (0.5 + p * (1.5 + ring));
                ctx.beginPath();
                ctx.arc(0, 0, rr, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(148,163,184,${(1 - p) * 0.6})`;
                ctx.lineWidth = 2 - ring * 0.5;
                ctx.shadowBlur = 10;
                ctx.stroke();
            }
        }

        ctx.restore();
    }
}
