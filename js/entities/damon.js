// js/entities/damon.js — Damon: The Fallen Prince

import { ctx, W, H } from '../canvas.js';
import { clamp } from '../utils.js';
import { AttackPulse } from './attackPulse.js';
import { audioSystem } from '../systems/audioSystem.js';

const SPEED = 5.5;
const ATTACK_CD = 350;   // ms between attacks
const INVINCIBLE_T = 1400;  // ms of invincibility after hit
const SHIELD_MAX = 300;   // shield duration frames @60fps

export class Damon {
    constructor() { this.reset(); }

    reset() {
        this.w = 54;
        this.h = 78;
        this.x = 120;
        this.y = H / 2 - this.h / 2;
        this.vy = 0;

        this.maxLives = 3;
        this.lives = this.maxLives;
        this.dead = false;

        this.attackCooldown = 0;
        this.lastAttackTime = 0;
        this.pulses = [];

        this.invincible = false;
        this.invincibleTimer = 0;
        this.blinkTimer = 0;
        this.visible = true;

        this.shielded = false;
        this.shieldTimer = 0;

        this.animTick = 0;  // drives idle bob + cape wave
        this.hitFlash = 0;  // red flash frames
        this.attackAnim = 0;  // glowing hand frames
    }

    update(dt, keys, now) {
        this.animTick += dt * 0.003;

        // ── Movement ──────────────────────────────────
        if (keys.up) this.y -= SPEED;
        if (keys.down) this.y += SPEED;
        if (keys.left) this.x -= SPEED * 0.7;
        if (keys.right) this.x += SPEED * 0.7;

        this.x = clamp(this.x, 10, W * 0.45);
        this.y = clamp(this.y, 10, H - this.h - 10);

        // Idle vertical bob
        if (!keys.up && !keys.down) {
            this.y += Math.sin(this.animTick * 1.4) * 0.4;
        }

        // ── Attack ────────────────────────────────────
        if (keys.attack && now - this.lastAttackTime > ATTACK_CD) {
            this.lastAttackTime = now;
            this.attackAnim = 12;
            const cx = this.x + this.w;
            const cy = this.y + this.h * 0.4;
            this.pulses.push(new AttackPulse(cx, cy));
            audioSystem.play('attack');
        }

        // ── Update pulses ──────────────────────────────
        this.pulses = this.pulses.filter(p => {
            p.update(dt);
            return !p.dead;
        });

        // ── Invincibility blink ────────────────────────
        if (this.invincible) {
            this.invincibleTimer -= dt;
            this.blinkTimer += dt;
            this.visible = Math.floor(this.blinkTimer / 80) % 2 === 0;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
                this.visible = true;
            }
        }

        // ── Shield countdown ──────────────────────────
        if (this.shielded) {
            this.shieldTimer -= dt;
            if (this.shieldTimer <= 0) {
                this.shielded = false;
            }
        }

        // ── Anim counters ─────────────────────────────
        if (this.hitFlash > 0) this.hitFlash--;
        if (this.attackAnim > 0) this.attackAnim--;
    }

    hit() {
        if (this.invincible || this.shielded) return false;
        this.lives--;
        this.hitFlash = 18;
        this.invincible = true;
        this.invincibleTimer = INVINCIBLE_T;
        this.blinkTimer = 0;
        audioSystem.play('playerHit');
        if (this.lives <= 0) { this.dead = true; }
        return true;
    }

    collectOrb(type) {
        if (type === 'shield') {
            this.shielded = true;
            this.shieldTimer = SHIELD_MAX * 16.67; // convert frames → ms approx
        }
        audioSystem.play('orbCollect');
    }

    get shieldPct() {
        if (!this.shielded) return 0;
        return this.shieldTimer / (SHIELD_MAX * 16.67);
    }

    /** Hitbox (slightly inset for fairness) */
    get hitbox() {
        return { x: this.x + 8, y: this.y + 10, w: this.w - 14, h: this.h - 14 };
    }

    draw() {
        if (!this.visible) return;

        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        const t = this.animTick;

        ctx.save();

        // ── Invincibility / hit tint ──────────────────
        if (this.hitFlash > 0) ctx.globalAlpha = 0.5;

        // ── Cape ─────────────────────────────────────
        ctx.save();
        ctx.translate(this.x + 10, this.y + 22);
        const capeWave = Math.sin(t * 2.2) * 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-14 + capeWave * 0.3, 14, -18 + capeWave, 32, -10 + capeWave * 0.5, 48);
        ctx.bezierCurveTo(-4, 50, 4, 48, 8, 44);
        ctx.bezierCurveTo(6, 30, 2, 16, 0, 0);
        ctx.closePath();
        const capeGrad = ctx.createLinearGradient(-18, 0, 10, 48);
        capeGrad.addColorStop(0, '#3b1f6e');
        capeGrad.addColorStop(1, '#1a0a2e');
        ctx.fillStyle = capeGrad;
        ctx.shadowColor = '#7c3aed';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();

        // ── Body (tunic) ─────────────────────────────
        ctx.beginPath();
        roundBodyPath(ctx, this.x + 16, this.y + 24, 22, 40);
        const bodyGrad = ctx.createLinearGradient(this.x + 16, this.y + 24, this.x + 38, this.y + 64);
        bodyGrad.addColorStop(0, '#1e1045');
        bodyGrad.addColorStop(1, '#120827');
        ctx.fillStyle = bodyGrad;
        ctx.shadowColor = '#7c3aed';
        ctx.shadowBlur = 20;
        ctx.fill();

        // Tunic trim
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // ── Head ─────────────────────────────────────
        ctx.beginPath();
        ctx.arc(cx, this.y + 18, 14, 0, Math.PI * 2);
        const headGrad = ctx.createRadialGradient(cx - 3, this.y + 14, 2, cx, this.y + 18, 14);
        headGrad.addColorStop(0, '#fde68a');
        headGrad.addColorStop(1, '#d97706');
        ctx.fillStyle = headGrad;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 15;
        ctx.fill();

        // Eyes
        const eyeY = this.y + 16;
        ctx.fillStyle = '#0f0623';
        ctx.beginPath(); ctx.arc(cx - 5, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 5, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
        // Eye glow
        ctx.fillStyle = 'rgba(167,139,250,0.9)';
        ctx.beginPath(); ctx.arc(cx - 4.5, eyeY, 1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 5.5, eyeY, 1, 0, Math.PI * 2); ctx.fill();

        // ── Crown ─────────────────────────────────────
        drawCrown(ctx, cx, this.y + 4);

        // ── Arms ──────────────────────────────────────
        // Left arm
        ctx.beginPath();
        ctx.moveTo(this.x + 16, this.y + 28);
        ctx.lineTo(this.x + 4, this.y + 44);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1e1045';
        ctx.stroke();
        // Right arm — glows during attack
        const armX = this.x + 38;
        const armY = this.y + 28;
        ctx.beginPath();
        ctx.moveTo(armX, armY);
        ctx.lineTo(armX + 12, armY + 16);
        ctx.lineWidth = 5;
        ctx.strokeStyle = this.attackAnim > 0 ? '#a78bfa' : '#1e1045';
        ctx.shadowColor = '#a78bfa';
        ctx.shadowBlur = this.attackAnim > 0 ? 30 : 0;
        ctx.stroke();

        // ── Right hand orb ───────────────────────────
        const handX = armX + 14;
        const handY = armY + 18;
        const orbR = this.attackAnim > 0 ? 7 + this.attackAnim * 0.5 : 5;
        ctx.beginPath();
        ctx.arc(handX, handY, orbR, 0, Math.PI * 2);
        const orbG = ctx.createRadialGradient(handX - 2, handY - 2, 1, handX, handY, orbR);
        orbG.addColorStop(0, '#ffffff');
        orbG.addColorStop(0.4, '#a78bfa');
        orbG.addColorStop(1, '#7c3aed');
        ctx.fillStyle = orbG;
        ctx.shadowColor = '#a78bfa';
        ctx.shadowBlur = this.attackAnim > 0 ? 40 : 18;
        ctx.fill();

        // ── Legs ──────────────────────────────────────
        const walk = Math.sin(t * 4) * 4;
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#1a0d35';
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(this.x + 22, this.y + 64);
        ctx.lineTo(this.x + 18, this.y + 78 + walk);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(this.x + 30, this.y + 64);
        ctx.lineTo(this.x + 34, this.y + 78 - walk);
        ctx.stroke();

        // ── Shield aura ───────────────────────────────
        if (this.shielded) {
            const shieldAlpha = 0.5 + Math.sin(t * 5) * 0.2;
            ctx.globalAlpha = shieldAlpha;
            ctx.beginPath();
            ctx.arc(cx, cy, 40, 0, Math.PI * 2);
            const shG = ctx.createRadialGradient(cx, cy, 20, cx, cy, 40);
            shG.addColorStop(0, 'rgba(96,165,250,0.0)');
            shG.addColorStop(1, 'rgba(96,165,250,0.5)');
            ctx.fillStyle = shG;
            ctx.shadowColor = '#60a5fa';
            ctx.shadowBlur = 30;
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        ctx.restore();

        // ── Draw pulses ───────────────────────────────
        this.pulses.forEach(p => p.draw());
    }
}

function roundBodyPath(ctx, x, y, w, h) {
    const r = 8;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawCrown(ctx, cx, y) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 10, y + 8);
    ctx.lineTo(cx - 10, y);
    ctx.lineTo(cx - 5, y + 5);
    ctx.lineTo(cx, y - 2);
    ctx.lineTo(cx + 5, y + 5);
    ctx.lineTo(cx + 10, y);
    ctx.lineTo(cx + 10, y + 8);
    ctx.closePath();
    ctx.fill();
    // Gems
    [[cx - 6, y + 3], [cx, y + 2], [cx + 6, y + 3]].forEach(([gx, gy]) => {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = '#a78bfa';
        ctx.shadowColor = '#a78bfa';
        ctx.shadowBlur = 8;
        ctx.fill();
    });
    ctx.restore();
}
