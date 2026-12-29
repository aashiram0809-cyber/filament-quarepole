const VIRTUAL_WIDTH = 1100;
const VIRTUAL_HEIGHT = 660;

const audio = (() => {
    let audioCtx = null;
    let muted = false;

    function ensureContext() {
        if (muted) return null;
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone({ type = 'sine', freq = 440, endFreq = null, duration = 0.12, gain = 0.15, delay = 0 }) {
        const ac = ensureContext();
        if (!ac) return;

        const now = ac.currentTime + delay;
        const osc = ac.createOscillator();
        const env = ac.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gain, now + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(env);
        env.connect(ac.destination);

        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    return {
        isMuted: () => muted,
        toggleMute() {
            muted = !muted;
            return muted;
        },
        quadrupoleToggle() {
            playTone({ type: 'triangle', freq: 320, endFreq: 480, duration: 0.07, gain: 0.12 });
        },
        exactMatchChime() {
            playTone({ type: 'sine', freq: 523.25, duration: 0.12, gain: 0.14, delay: 0 });
            playTone({ type: 'sine', freq: 659.25, duration: 0.16, gain: 0.14, delay: 0.07 });
        },
        deflectionMismatch() {
            playTone({ type: 'sawtooth', freq: 240, endFreq: 140, duration: 0.16, gain: 0.1 });
        },
        anodeOverheatHit() {
            playTone({ type: 'sawtooth', freq: 150, endFreq: 55, duration: 0.25, gain: 0.18 });
            playTone({ type: 'square', freq: 110, endFreq: 45, duration: 0.22, gain: 0.1, delay: 0.02 });
        },
        ionCollection() {
            playTone({ type: 'sine', freq: 587.33, endFreq: 880, duration: 0.11, gain: 0.14 });
        },
        winFanfare() {
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((freq, i) => {
                playTone({ type: 'triangle', freq, duration: 0.22, gain: 0.14, delay: i * 0.09 });
            });
        },
        loseTone() {
            const notes = [349.23, 311.13, 261.63];
            notes.forEach((freq, i) => {
                playTone({ type: 'sawtooth', freq, duration: 0.24, gain: 0.1, delay: i * 0.14 });
            });
        },
    };
})();

window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
        audio.toggleMute();
    }
});

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

let viewport = {
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    width: window.innerWidth,
    height: window.innerHeight,
};

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const scale = Math.min(width / VIRTUAL_WIDTH, height / VIRTUAL_HEIGHT);
    const offsetX = (width - VIRTUAL_WIDTH * scale) / 2;
    const offsetY = (height - VIRTUAL_HEIGHT * scale) / 2;

    viewport = { dpr, scale, offsetX, offsetY, width, height };
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr);
}

function render() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    // Virtual 1100x660 playfield
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    requestAnimationFrame(render);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
requestAnimationFrame(render);
