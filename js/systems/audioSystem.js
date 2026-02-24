// js/systems/audioSystem.js — Web Audio API procedural sound engine

class AudioSystem {
    constructor() {
        this.ctx = null;
        this.ready = false;
        this.drone = null; // ambient oscillators
        this._q = [];   // queued sounds before init
    }

    /** Call once after user gesture (click/keydown) */
    init() {
        if (this.ready) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.ready = true;
        this._startAmbient();
        this._q.forEach(s => this.play(s));
        this._q = [];
    }

    play(sound) {
        if (!this.ready) { this._q.push(sound); return; }
        switch (sound) {
            case 'attack': this._attack(); break;
            case 'shadowDeath': this._shadowDeath(); break;
            case 'playerHit': this._playerHit(); break;
            case 'orbCollect': this._orbCollect(); break;
            case 'bossRoar': this._bossRoar(); break;
            case 'bossHit': this._bossHit(); break;
        }
    }

    stopAmbient() {
        if (this.drone) {
            try { this.drone.stop(); } catch (e) { }
            this.drone = null;
        }
    }

    // ── SFX builders ──────────────────────────────────────────────────────────

    _attack() {
        const ac = this.ctx;
        const t = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain); gain.connect(ac.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(180, t + 0.18);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.start(t); osc.stop(t + 0.22);
    }

    _shadowDeath() {
        const ac = this.ctx;
        const t = ac.currentTime;
        const buf = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = ac.createBufferSource();
        const filt = ac.createBiquadFilter();
        const gain = ac.createGain();
        src.buffer = buf;
        filt.type = 'bandpass';
        filt.frequency.value = 600;
        filt.Q.value = 0.8;
        src.connect(filt); filt.connect(gain); gain.connect(ac.destination);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        src.start(t);
    }

    _playerHit() {
        const ac = this.ctx;
        const t = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain); gain.connect(ac.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(90, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.25);
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.start(t); osc.stop(t + 0.3);
    }

    _orbCollect() {
        const ac = this.ctx;
        const t = ac.currentTime;
        [0, 0.06, 0.12].forEach((delay, i) => {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.connect(gain); gain.connect(ac.destination);
            osc.type = 'sine';
            const freqs = [440, 550, 660];
            osc.frequency.value = freqs[i];
            gain.gain.setValueAtTime(0.12, t + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.18);
            osc.start(t + delay); osc.stop(t + delay + 0.2);
        });
    }

    _bossRoar() {
        const ac = this.ctx;
        const t = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const dist = ac.createWaveShaper();
        dist.curve = this._makeDistortionCurve(150);
        osc.connect(dist); dist.connect(gain); gain.connect(ac.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(40, t);
        osc.frequency.linearRampToValueAtTime(25, t + 0.8);
        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
        osc.start(t); osc.stop(t + 0.9);
    }

    _bossHit() {
        const ac = this.ctx;
        const t = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain); gain.connect(ac.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.start(t); osc.stop(t + 0.16);
    }

    _makeDistortionCurve(amount) {
        const n = 256, curve = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const x = (i * 2) / n - 1;
            curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
        }
        return curve;
    }

    // ── Ambient music ──────────────────────────────────────────────────────────
    _startAmbient() {
        const ac = this.ctx;
        const masterGain = ac.createGain();
        masterGain.gain.value = 0.08;
        masterGain.connect(ac.destination);

        // Dark drone — two detuned oscillators
        const droneFreqs = [55, 55.3, 82.5];
        droneFreqs.forEach(freq => {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.connect(gain); gain.connect(masterGain);
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.value = 0.4;
            osc.start();
        });

        // Hope motif — slow rising melody every 8s
        const melody = [
            { f: 220, t: 0 }, { f: 246, t: 1.5 }, { f: 261, t: 3 },
            { f: 246, t: 4.5 }, { f: 220, t: 6 },
        ];
        const playMelody = () => {
            const now = ac.currentTime;
            melody.forEach(({ f, t }) => {
                const osc = ac.createOscillator();
                const gain = ac.createGain();
                osc.connect(gain); gain.connect(masterGain);
                osc.type = 'triangle';
                osc.frequency.value = f;
                gain.gain.setValueAtTime(0, now + t);
                gain.gain.linearRampToValueAtTime(0.3, now + t + 0.4);
                gain.gain.linearRampToValueAtTime(0, now + t + 1.2);
                osc.start(now + t);
                osc.stop(now + t + 1.4);
            });
            setTimeout(playMelody, 9000);
        };
        playMelody();
    }
}

export const audioSystem = new AudioSystem();
