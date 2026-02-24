// js/systems/scoreSystem.js — Score, multiplier, high score, milestones

export const STORY_MILESTONES = [
    { score: 10, text: 'Damon remembers a fragment of home.' },
    { score: 25, text: 'The night whispers secrets he once knew.' },
    { score: 50, text: 'A mighty shadow rises… the night is testing him.' },
    { score: 75, text: 'He can feel the light, somewhere beyond the veil.' },
    { score: 100, text: 'The kingdom stirs — Damon is not forgotten.' },
];

export const EPILOGUES = [
    'The night claims another, but not his story.',
    'The shadows fade — and so does his light. For now.',
    'He fell. But fallen princes always rise again.',
];

export class ScoreSystem {
    constructor() { this.reset(); }

    reset() {
        this.score = 0;
        this.multiplier = 1;
        this.multTimer = 0;  // ms remaining
        this.highScore = parseInt(localStorage.getItem('damon_hs') || '0', 10);
        this.milestones = new Set();
        this.pendingStory = null;
    }

    update(dt) {
        if (this.multTimer > 0) {
            this.multTimer -= dt;
            if (this.multTimer <= 0) {
                this.multiplier = 1;
                this.multTimer = 0;
            }
        }
    }

    addShadow() {
        this._add(1 * this.multiplier);
    }
    addBoss() {
        this._add(5 * this.multiplier);
    }
    addOrb() {
        this._add(3 * this.multiplier);
    }

    activateMultiplier(durationMs = 8000) {
        this.multiplier = 2;
        this.multTimer = durationMs;
    }

    _add(points) {
        const prev = this.score;
        this.score += Math.round(points);
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('damon_hs', this.highScore);
        }

        // Check milestones
        STORY_MILESTONES.forEach(m => {
            if (prev < m.score && this.score >= m.score && !this.milestones.has(m.score)) {
                this.milestones.add(m.score);
                this.pendingStory = m.text;
            }
        });
    }

    consumeStory() {
        const s = this.pendingStory;
        this.pendingStory = null;
        return s;
    }

    get multPct() {
        return this.multTimer > 0 ? this.multTimer / 8000 : 0;
    }
}
