// js/entities/attackPulse.js — Energy pulse fired by Damon

import { ctx, W } from '../canvas.js';

const SPEED = 9;
const LIFETIME = 1600; // ms

export class AttackPulse {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.r = 10;
        this.dead = false;
        this.age = 0;

        // Pulse ring animation
        this.ring1 = 0;
        this.ring2 = 8;
    }

    get cx() { return this.x; }
    get cy() { return this.y; }

    update(dt) {
        this.x += SPEED;
        this.age += dt;
        this.ring1 = (this.ring1 + dt * 0.05) % 24;
        this.ring2 = (this.ring2 + dt * 0.05) % 24;
        if (this.x > W + 40 || this.age > LIFETIME) this.dead = true;
    }

    draw() {
        const alpha = 1 - this.age / LIFETIME;
        ctx.save();
        ctx.globalAlpha = alpha;

        // Core orb
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(this.x - 3, this.y - 3, 1, this.x, this.y, this.r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, '#c4b5fd');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.shadowColor = '#a78bfa';
        ctx.shadowBlur = 28;
        ctx.fill();

        // Trailing rings
        [this.ring1, this.ring2].forEach((offset, i) => {
            ctx.beginPath();
            ctx.arc(this.x - offset * 2.5, this.y, this.r - 3 + offset * 0.3, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(167,139,250,${0.4 - offset * 0.015})`;
            ctx.lineWidth = 2 - i * 0.5;
            ctx.shadowBlur = 12;
            ctx.stroke();
        });

        ctx.restore();
    }
}
