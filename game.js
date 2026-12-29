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

const scenery = (() => {
    const grassBlades = Array.from({ length: 140 }, (_, i) => ({
        x: (i + Math.random() * 0.8) / 140,
        height: 0.04 + Math.random() * 0.09,
        swayAmp: 0.004 + Math.random() * 0.008,
        windPhase: Math.random() * Math.PI * 2,
        windSpeed: 1.2 + Math.random() * 1.4,
        hasSeedhead: Math.random() < 0.35,
        seedheadRadius: 0.0025 + Math.random() * 0.002,
        hueOffset: -8 + Math.random() * 16,
    }));

    const fireflies = Array.from({ length: 28 }, () => ({
        x: Math.random(),
        y: 0.35 + Math.random() * 0.58,
        vx: (Math.random() - 0.5) * 0.015,
        vy: (Math.random() - 0.5) * 0.01,
        radius: 0.002 + Math.random() * 0.0025,
        pulsePhase: Math.random() * Math.PI * 2,
        pulseSpeed: 1.5 + Math.random() * 2.5,
    }));

    const clouds = Array.from({ length: 7 }, (_, i) => ({
        x: i / 7 + Math.random() * 0.08,
        y: 0.08 + Math.random() * 0.24,
        width: 0.14 + Math.random() * 0.16,
        height: 0.035 + Math.random() * 0.03,
        speed: 0.004 + Math.random() * 0.006,
        opacity: 0.25 + Math.random() * 0.3,
    }));

    return { grassBlades, fireflies, clouds };
})();

const LEVELS = [
    {
        id: 1,
        name: 'CALM MEADOW',
        layout: 'single-winding-tube',
        quadrupoleCount: 4,
        quadrupoles: [
            { id: 'Q1', type: 'standard', x: 240, y: 330 },
            { id: 'Q2', type: 'standard', x: 440, y: 230 },
            { id: 'Q3', type: 'standard', x: 660, y: 420 },
            { id: 'Q4', type: 'standard', x: 860, y: 310 },
        ],
        anodeCount: 4,
        anodeShields: 4,
        moves: 10,
        target: { total: 5 },
        timerSeconds: null,
    },
    {
        id: 2,
        name: 'SPLIT-LINE',
        layout: 'split-line',
        quadrupoleCount: 6,
        quadrupoles: [
            { id: 'Q1', type: 'standard', x: 200, y: 330 },
            { id: 'Q2', type: 'split', label: 'Q2 SPLIT', x: 380, y: 330 },
            { id: 'Q3', type: 'standard', branch: 'upper', x: 580, y: 200 },
            { id: 'Q4', type: 'standard', branch: 'lower', x: 580, y: 460 },
            { id: 'Q5', type: 'standard', branch: 'upper', x: 820, y: 200 },
            { id: 'Q6', type: 'standard', branch: 'lower', x: 820, y: 460 },
        ],
        anodeCount: 6,
        anodeShields: 0,
        moves: 12,
        target: { upper: 3, lower: 3, total: 6 },
        timerSeconds: 75,
    },
];

function buildPathMetrics(points) {
    const segments = [];
    let totalLength = 0;

    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        if (length === 0) continue;

        const tx = dx / length;
        const ty = dy / length;
        const nx = -ty;
        const ny = tx;

        segments.push({
            start: a,
            end: b,
            length,
            startDist: totalLength,
            endDist: totalLength + length,
            tx,
            ty,
            nx,
            ny,
        });
        totalLength += length;
    }

    return { points, segments, totalLength };
}

function samplePath(metrics, distance, lateralOffset = 0) {
    const { segments, totalLength, points } = metrics;
    if (!segments.length) {
        const p = points[0] || { x: 0, y: 0 };
        return { x: p.x, y: p.y, tx: 1, ty: 0, nx: 0, ny: 1, t: 0 };
    }

    const clamped = Math.max(0, Math.min(totalLength, distance));
    let seg = segments[segments.length - 1];
    for (let i = 0; i < segments.length; i++) {
        if (clamped <= segments[i].endDist) {
            seg = segments[i];
            break;
        }
    }

    const localDist = clamped - seg.startDist;
    const localT = seg.length > 0 ? localDist / seg.length : 0;
    const baseX = seg.start.x + seg.tx * localDist;
    const baseY = seg.start.y + seg.ty * localDist;

    return {
        x: baseX + seg.nx * lateralOffset,
        y: baseY + seg.ny * lateralOffset,
        tx: seg.tx,
        ty: seg.ty,
        nx: seg.nx,
        ny: seg.ny,
        t: totalLength > 0 ? clamped / totalLength : 0,
        localT,
    };
}

const gameState = {
    levelIndex: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    movesLeft: 0,
    timerLeft: null,
    anodeShields: 0,
    ionsCollected: { total: 0, upper: 0, lower: 0 },
    quadrupoles: [],
    anodes: [],
    ions: [],
    particles: [],
    floatingTexts: [],
};

function currentLevel() {
    return LEVELS[gameState.levelIndex] || LEVELS[0];
}

function loadLevel(idx) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const level = LEVELS[safeIdx];

    gameState.levelIndex = safeIdx;
    gameState.status = 'playing';
    gameState.movesLeft = level.moves;
    gameState.timerLeft = level.timerSeconds;
    gameState.anodeShields = level.anodeShields;
    gameState.ionsCollected = { total: 0, upper: 0, lower: 0 };
    gameState.quadrupoles = level.quadrupoles.map((q) => ({
        ...q,
        phase: 1,
    }));
    gameState.anodes = [];
    gameState.ions = [];
    gameState.particles = [];
    gameState.floatingTexts = [];

    return level;
}

function spawnParticles(x, y, color = '#fbbf24', count = 14) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 50 + Math.random() * 130;
        gameState.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 2 + Math.random() * 3,
            color,
            life: 0.45 + Math.random() * 0.3,
            maxLife: 0.75,
        });
    }
}

function addFloatingText(x, y, text, color = '#ffffff') {
    gameState.floatingTexts.push({
        x,
        y,
        vy: -36,
        text,
        color,
        life: 1.0,
        maxLife: 1.0,
    });
}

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

    const dt = 1 / 60;

    // Update & draw particles
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
        const p = gameState.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) {
            gameState.particles.splice(i, 1);
            continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Update & draw floating texts
    for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
        const ft = gameState.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) {
            gameState.floatingTexts.splice(i, 1);
            continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }

    requestAnimationFrame(render);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
loadLevel(0);
requestAnimationFrame(render);
