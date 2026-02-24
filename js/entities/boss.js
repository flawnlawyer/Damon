// js/entities/boss.js — Boss Shadow: The Veil Titan

import { ctx, W, H } from '../canvas.js';
import { rand } from '../utils.js';
import { audioSystem } from '../systems/audioSystem.js';

const BOSS_HP = 12;
const CHARGE_SPEED = 10;

export class Boss {
    constructor() {
        this.r = 65;
        this.x = W + this.r + 20;
        this.y = H / 2;
        this.speed = 1.8;
        this.dead = false;
        this.dying = false;
        this.dyingAge = 0;

        this.hp = BOSS_HP;
        this.maxHp = BOSS_HP;

        this.phase = 'enter';  // enter | patrol | charge | rage
        this.tick = 0;
        this.chargeTimer = 0;
        this.chargeDir = 0;
        this.shimmerTick = 0;

        this.targetY = H / 2;
        this.rageMode = false;

        audioSystem.play('bossRoar');
    }

    get cx() { return this.x; }
    get cy() { return this.y; }
    get hitCircle() { return { cx: this.x, cy: this.y, r: this.r * 0.65 }; }

    update(dt) {
        if (this.dying) {
            this.dyingAge += dt;
            if (this.dyingAge > 900) this.dead = true;
            return;
        }

        this.tick += dt;
        this.shimmerTick += dt * 0.003;

        if (this.phase === 'enter') {
            // Slide in from right
            this.x -= 3.5;
            if (this.x <= W * 0.72) {
                this.phase = 'patrol';
                this.targetY = rand(this.r + 30, H - this.r - 30);
            }
        } else if (this.phase === 'patrol') {
            // Sine-wave vertical drift
            this.y += Math.sin(this.tick * 0.0018) * (this.rageMode ? 3 : 1.6);
            this.y = Math.max(this.r + 20, Math.min(H - this.r - 20, this.y));

            // Slowly drift left
            this.x -= this.rageMode ? 0.8 : 0.4;

            // Charge cooldown — every 2.5s
            this.chargeTimer += dt;
            const cd = this.rageMode ? 2000 : 3000;
            if (this.chargeTimer > cd) {
                this.chargeTimer = 0;
                this.phase = 'charge';
                this.chargeDir = this.y < H / 2 ? 1 : -1;
                this.chargeStartX = this.x;
                this.chargeAge = 0;
            }
        } else if (this.phase === 'charge') {
            this.chargeAge += dt;
            const spd = this.rageMode ? CHARGE_SPEED * 1.5 : CHARGE_SPEED;
            this.y += this.chargeDir * spd;
            if (this.chargeAge > 400) {
                this.chargeDir = -this.chargeDir;
                this.chargeAge = 0;
                if (Math.abs(this.y - H / 2) < 50) {
                    this.phase = 'patrol';
                }
            }
        }

        // If boss drifts off screen
        if (this.x < -this.r * 2) this.dead = true;
    }

    takeDamage() {
        if (this.dying) return;
        this.hp--;
        audioSystem.play('bossHit');
        if (this.hp <= 0) {
            this.dying = true;
            audioSystem.play('bossRoar');
        } else if (this.hp <= this.maxHp / 2) {
            this.rageMode = true;
        }
    }

    draw() {
        const shimmer = (Math.sin(this.shimmerTick * 2.5) + 1) / 2;
        const alpha = this.dying ? Math.max(0, 1 - this.dyingAge / 900) : 0.8 + shimmer * 0.15;
        const dyingScale = this.dying ? 1 + this.dyingAge / 900 * 0.5 : 1;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(dyingScale, dyingScale);
        ctx.globalAlpha = alpha;

        const r = this.r;

        // Outer aura rings
        for (let i = 3; i >= 1; i--) {
            const ring = r + i * 14 + Math.sin(this.shimmerTick * 2 + i) * 6;
            ctx.beginPath();
            ctx.arc(0, 0, ring, 0, Math.PI * 2);
            const rageColor = this.rageMode ? '120,50,50' : '80,80,100';
            ctx.strokeStyle = `rgba(${rageColor},${0.12 + shimmer * 0.08})`;
            ctx.lineWidth = 3;
            ctx.shadowBlur = 20;
            ctx.shadowColor = this.rageMode ? '#ef4444' : '#94a3b8';
            ctx.stroke();
        }

        // Main body (large blob)
        ctx.beginPath();
        const pts = 9;
        for (let i = 0; i <= pts; i++) {
            const ang = (i / pts) * Math.PI * 2;
            const wave = Math.sin(this.shimmerTick * 2.2 + i * 0.8) * r * 0.18;
            const blobR = r + wave;
            const xx = Math.cos(ang) * blobR;
            const yy = Math.sin(ang) * blobR;
            i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
        }
        ctx.closePath();

        const bg = ctx.createRadialGradient(0, -10, r * 0.1, 0, 0, r * 1.2);
        bg.addColorStop(0, this.rageMode ? '#3a0a0a' : '#1a1a2e');
        bg.addColorStop(0.6, this.rageMode ? '#1f0505' : '#0d0d20');
        bg.addColorStop(1, 'transparent');
        ctx.fillStyle = bg;
        ctx.shadowColor = this.rageMode ? '#ef4444' : '#94a3b8';
        ctx.shadowBlur = 40 + shimmer * 20;
        ctx.fill();

        // Glowing pupils (3 eyes in triangle)
        if (!this.dying) {
            const eyeColor = this.rageMode
                ? `rgba(239,68,68,${0.7 + shimmer * 0.3})`
                : `rgba(200,210,230,${0.6 + shimmer * 0.4})`;
            [[0, -20], [-18, 10], [18, 10]].forEach(([ex, ey]) => {
                ctx.beginPath();
                ctx.arc(ex, ey, this.rageMode ? 7 : 5, 0, Math.PI * 2);
                ctx.fillStyle = eyeColor;
                ctx.shadowColor = this.rageMode ? '#ef4444' : '#e2e8f0';
                ctx.shadowBlur = 18;
                ctx.fill();
            });
        }

        // Death burst
        if (this.dying) {
            const p = this.dyingAge / 900;
            for (let ring = 0; ring < 5; ring++) {
                ctx.beginPath();
                ctx.arc(0, 0, r * (0.3 + p * (2 + ring)), 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(239,68,68,${(1 - p) * 0.7})`;
                ctx.lineWidth = 3;
                ctx.shadowBlur = 20;
                ctx.stroke();
            }
        }

        ctx.restore();

        // ── Health Bar ─────────────────────────────────
        if (!this.dying) this.drawHealthBar();
    }

    drawHealthBar() {
        const barW = 200;
        const barH = 10;
        const barX = this.x - barW / 2;
        const barY = this.y - this.r - 28;
        const pct = this.hp / this.maxHp;

        ctx.save();
        // Track
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 5);
        ctx.fill();

        // Fill
        const fillColor = this.rageMode
            ? `linear` // handled below
            : '#ef4444';
        const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        g.addColorStop(0, this.rageMode ? '#ef4444' : '#f87171');
        g.addColorStop(1, this.rageMode ? '#fbbf24' : '#ef4444');
        ctx.fillStyle = g;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW * pct, barH, 5);
        ctx.fill();

        // Label
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11px "Cinzel", serif';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 0;
        ctx.fillText('VEIL TITAN', this.x, barY - 6);

        ctx.restore();
    }
}
