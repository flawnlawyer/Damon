// js/ui/hud.js — HUD rendering & DOM updates

export class HUD {
    constructor() {
        this.el = document.getElementById('hud');
        this.scoreEl = document.getElementById('hud-score');
        this.bestEl = document.getElementById('hud-best');
        this.livesEl = document.getElementById('hud-lives');
        this.multEl = document.getElementById('hud-multiplier');
        this.shieldWrap = document.getElementById('hud-shield');
        this.shieldFill = document.getElementById('shield-bar-fill');
    }

    show() { this.el.classList.remove('hidden'); }
    hide() { this.el.classList.add('hidden'); }

    update(score, highScore, lives, maxLives, multiplier, shieldPct) {
        this.scoreEl.textContent = score;
        this.bestEl.textContent = highScore;

        // Lives hearts
        this.livesEl.innerHTML = '';
        for (let i = 0; i < maxLives; i++) {
            const span = document.createElement('span');
            span.className = 'life-heart' + (i >= lives ? ' lost' : '');
            span.textContent = '♥';
            this.livesEl.appendChild(span);
        }

        // Multiplier badge
        if (multiplier > 1) {
            this.multEl.classList.remove('hidden');
        } else {
            this.multEl.classList.add('hidden');
        }

        // Shield bar
        if (shieldPct > 0) {
            this.shieldWrap.classList.remove('hidden');
            this.shieldFill.style.width = Math.max(0, Math.min(100, shieldPct * 100)) + '%';
        } else {
            this.shieldWrap.classList.add('hidden');
        }
    }
}
