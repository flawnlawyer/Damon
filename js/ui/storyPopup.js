// js/ui/storyPopup.js — Story milestone & ambient flash messages

import { EPILOGUES } from '../systems/scoreSystem.js';

export class StoryPopup {
    constructor() {
        this.popup = document.getElementById('story-popup');
        this.textEl = document.getElementById('story-text');
        this.flashEl = document.getElementById('ambient-flash');
        this.timer = 0;
        this.flashBuf = [];
        this.flashTimer = 0;
        this.ambientMessages = [
            'Light is not gone… yet.',
            'The veil remembers everything.',
            'He will not fall. Not today.',
            'Even shadows fear the dawn.',
        ];
        this.ambientInterval = this._nextAmbientInterval();
    }

    _nextAmbientInterval() {
        return 18000 + Math.random() * 14000;
    }

    show(text, duration = 3200) {
        this.textEl.textContent = text;
        this.popup.classList.remove('hidden');
        setTimeout(() => this.popup.classList.add('visible'), 20);
        this.timer = duration;
    }

    update(dt) {
        // Story popup fade out
        if (this.timer > 0) {
            this.timer -= dt;
            if (this.timer <= 0) {
                this.popup.classList.remove('visible');
                setTimeout(() => this.popup.classList.add('hidden'), 500);
            }
        }

        // Ambient message flash
        this.ambientInterval -= dt;
        if (this.ambientInterval <= 0) {
            this.ambientInterval = this._nextAmbientInterval();
            const msg = this.ambientMessages[Math.floor(Math.random() * this.ambientMessages.length)];
            this._ambientFlash(msg);
        }
    }

    _ambientFlash(text) {
        this.flashEl.classList.remove('hidden');
        this.textEl.textContent = text;
        this.popup.classList.remove('hidden');
        setTimeout(() => this.popup.classList.add('visible'), 20);
        setTimeout(() => {
            this.popup.classList.remove('visible');
            setTimeout(() => this.popup.classList.add('hidden'), 500);
        }, 2200);
    }

    hide() {
        this.timer = 0;
        this.popup.classList.add('hidden');
        this.popup.classList.remove('visible');
    }
}

export function pickEpilogue(score) {
    if (score >= 50) return EPILOGUES[2];
    if (score >= 20) return EPILOGUES[1];
    return EPILOGUES[0];
}
