// js/systems/particleSystem.js — Background particles & light streaks

import { ctx, W, H } from '../canvas.js';
import { rand } from '../utils.js';

const PARTICLE_COUNT = 180;

class Particle {
    constructor() { this.reset(true); }
    reset(randomY = false) {
        this.x = rand(0, W);
        this.y = randomY ? rand(0, H) : rand(-10, 0);
        this.r = rand(0.5, 2.2);
        this.vx = rand(-0.15, 0.15);
        this.vy = rand(-0.3, -0.08);
        this.alpha = rand(0.1, 0.5);
        this.life = rand(0.4, 1);
        this.maxLife = this.life;
        this.hue = rand(220, 280); // blues/purples
    }
    update(dt) {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= dt * 0.0003;
        this.alpha = (this.life / this.maxLife) * 0.5;
        if (this.life <= 0 || this.y < -5) this.reset(false);
    }
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue},70%,70%,${this.alpha})`;
        ctx.shadowColor = `hsla(${this.hue},80%,80%,0.3)`;
        ctx.shadowBlur = 6;
        ctx.fill();
    }
}

class LightStreak {
    constructor() { this.reset(); }
    reset() {
        this.x = rand(-200, W * 0.3);
        this.y = rand(0, H);
        this.len = rand(80, 240);
        this.angle = rand(-0.2, 0.2);
        this.speed = rand(3, 7);
        this.alpha = rand(0.03, 0.09);
        this.width = rand(1, 3);
        this.dead = false;
    }
    update(dt) {
        this.x += this.speed;
        if (this.x > W + this.len) { this.dead = true; }
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        const g = ctx.createLinearGradient(0, 0, this.len, 0);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.4, `rgba(167,139,250,${this.alpha})`);
        g.addColorStop(1, 'transparent');
        ctx.strokeStyle = g;
        ctx.lineWidth = this.width;
        ctx.shadowColor = '#a78bfa';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.len, 0);
        ctx.stroke();
        ctx.restore();
    }
}

// Memory silhouette (subtle drifting shape resembling a castle or figure)
class MemoryShape {
    constructor() {
        this.x = rand(W * 0.5, W * 0.95);
        this.y = rand(H * 0.1, H * 0.8);
        this.alpha = 0;
        this.targetAlpha = rand(0.03, 0.07);
        this.life = rand(5000, 12000); // ms
        this.age = 0;
        this.scale = rand(0.4, 0.9);
        this.type = Math.random() < 0.5 ? 'castle' : 'figure';
    }
    update(dt) {
        this.age += dt;
        const p = this.age / this.life;
        const fadeIn = Math.min(1, p * 5);
        const fadeOut = Math.max(0, 1 - (p - 0.7) * 3.3);
        this.alpha = this.targetAlpha * fadeIn * fadeOut;
        if (this.age >= this.life) this.alpha = -1; // signal dead
    }
    draw() {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = '#a78bfa';
        ctx.shadowColor = '#7c3aed';
        ctx.shadowBlur = 12;
        if (this.type === 'castle') drawCastleShape(ctx);
        else drawFigureShape(ctx);
        ctx.restore();
    }
}

function drawCastleShape(ctx) {
    // Simple castle silhouette
    ctx.fillRect(-30, 0, 60, 50);
    ctx.fillRect(-35, -15, 12, 18);
    ctx.fillRect(23, -15, 12, 18);
    ctx.fillRect(-10, -20, 20, 23);
    ctx.fillRect(-8, 5, 16, 20);
}
function drawFigureShape(ctx) {
    // Simple figure (circle head + body)
    ctx.beginPath(); ctx.arc(0, -30, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-6, -20, 12, 28);
    ctx.fillRect(-12, -18, 8, 4);
    ctx.fillRect(4, -18, 8, 4);
    ctx.fillRect(-4, 8, 6, 22);
    ctx.fillRect(1, 8, 6, 22);
}

export class ParticleSystem {
    constructor() {
        this.particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
        this.streaks = [];
        this.shapes = [];
        this.streakTimer = 0;
        this.shapeTimer = 0;
    }

    update(dt) {
        // Particles
        this.particles.forEach(p => p.update(dt));

        // Streaks
        this.streakTimer += dt;
        if (this.streakTimer > rand(1800, 4000)) {
            this.streakTimer = 0;
            this.streaks.push(new LightStreak());
        }
        this.streaks = this.streaks.filter(s => { s.update(dt); return !s.dead; });

        // Memory shapes
        this.shapeTimer += dt;
        if (this.shapeTimer > rand(6000, 14000) && this.shapes.length < 3) {
            this.shapeTimer = 0;
            this.shapes.push(new MemoryShape());
        }
        this.shapes = this.shapes.filter(s => {
            s.update(dt);
            return s.alpha >= 0;
        });
    }

    draw() {
        this.shapes.forEach(s => s.draw());
        this.streaks.forEach(s => s.draw());
        this.particles.forEach(p => p.draw());
    }
}
