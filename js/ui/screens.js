// js/ui/screens.js — Menu, Pause, Game Over screen controller

export class Screens {
    constructor() {
        this.menu = document.getElementById('screen-menu');
        this.pause = document.getElementById('screen-pause');
        this.gameover = document.getElementById('screen-gameover');
        this.menuHs = document.getElementById('menu-highscore');
    }

    showMenu(highScore) {
        this.menuHs.textContent = highScore > 0 ? `✦ BEST: ${highScore}` : '';
        this._show(this.menu);
        this._hide(this.pause);
        this._hide(this.gameover);
    }

    showPause() {
        this._show(this.pause);
    }

    hidePause() {
        this._hide(this.pause);
    }

    showGameOver(score, bestScore, isNewBest) {
        const epilogues = [
            'The night claims another, but not his story.',
            'The shadows fade — and so does his light. For now.',
            'He fell. But fallen princes always rise again.',
        ];
        const epilogue = score >= 50 ? epilogues[2] : score >= 20 ? epilogues[1] : epilogues[0];

        document.getElementById('go-score').textContent = score;
        document.getElementById('go-best').textContent = bestScore;
        document.getElementById('gameover-epilogue').textContent = epilogue;
        const newBestTag = document.getElementById('go-new-best');
        isNewBest ? newBestTag.classList.remove('hidden') : newBestTag.classList.add('hidden');

        this._hide(this.menu);
        this._hide(this.pause);
        this._show(this.gameover);
    }

    hideAll() {
        [this.menu, this.pause, this.gameover].forEach(s => this._hide(s));
    }

    _show(el) {
        el.classList.remove('hidden');
        requestAnimationFrame(() => el.classList.add('active'));
    }

    _hide(el) {
        el.classList.remove('active');
        el.classList.add('hidden');
    }
}
