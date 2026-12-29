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
        anodes: [
            { x: 330, y: 215, radius: 16 },
            { x: 520, y: 375, radius: 16 },
            { x: 740, y: 265, radius: 16 },
            { x: 895, y: 415, radius: 16 },
        ],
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
        anodes: [
            { x: 290, y: 255, radius: 16 },
            { x: 475, y: 210, radius: 16 },
            { x: 475, y: 450, radius: 16 },
            { x: 700, y: 135, radius: 16 },
            { x: 700, y: 525, radius: 16 },
            { x: 910, y: 330, radius: 16 },
        ],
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
    exactMatches: 0,
    movesRefunded: 0,
    shake: 0,
    quadrupoles: [],
    anodes: [],
    ions: [],
    nextIonPolarity: 1,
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
    gameState.exactMatches = 0;
    gameState.movesRefunded = 0;
    gameState.shake = 0;
    gameState.quadrupoles = level.quadrupoles.map((q) => ({
        ...q,
        phase: 1,
    }));
    gameState.anodes = (level.anodes || []).map((a) => ({ ...a }));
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

function spawnIon(branch = 'main') {
    if (gameState.status !== 'playing') return null;

    const polarity = gameState.nextIonPolarity || 1;
    gameState.nextIonPolarity = Math.random() < 0.5 ? 1 : -1;
    const ion = {
        dist: 0,
        lateralOffset: 0,
        speed: 140,
        polarity,
        branch,
        radius: 10,
        active: true,
    };
    gameState.ions.push(ion);
    return ion;
}

function toggleQuadrupole(qIdx) {
    if (gameState.status !== 'playing') return false;
    const quad = gameState.quadrupoles[qIdx];
    if (!quad || gameState.movesLeft <= 0) return false;

    quad.polarity = (quad.polarity || 1) * -1;
    quad.phase = quad.polarity > 0 ? 1 : -1;
    gameState.movesLeft -= 1;

    audio.quadrupoleToggle();
    spawnParticles(quad.x, quad.y, quad.polarity > 0 ? '#38bdf8' : '#f472b6', 10);

    if (gameState.movesLeft <= 0 && !checkWinCondition()) {
        triggerLoss('Out of moves');
    }
    return true;
}

function checkWinCondition() {
    if (gameState.status !== 'playing') return gameState.status === 'won';
    const { target } = currentLevel();

    const won =
        target.upper !== undefined && target.lower !== undefined
            ? gameState.ionsCollected.upper >= target.upper &&
              gameState.ionsCollected.lower >= target.lower
            : gameState.ionsCollected.total >= target.total;

    if (won) {
        gameState.status = 'won';
        audio.winFanfare();
    }
    return won;
}

function getLevelPathPoints(branch = 'main') {
    const level = currentLevel();
    if (level.layout === 'single-winding-tube') {
        return [
            { x: 80, y: 330 },
            { x: 240, y: 330 },
            { x: 440, y: 230 },
            { x: 660, y: 420 },
            { x: 860, y: 310 },
            { x: 1020, y: 310 },
        ];
    }
    if (branch === 'upper') {
        return [
            { x: 380, y: 330 },
            { x: 580, y: 200 },
            { x: 820, y: 200 },
            { x: 1020, y: 200 },
        ];
    }
    if (branch === 'lower') {
        return [
            { x: 380, y: 330 },
            { x: 580, y: 460 },
            { x: 820, y: 460 },
            { x: 1020, y: 460 },
        ];
    }
    return [
        { x: 80, y: 330 },
        { x: 200, y: 330 },
        { x: 380, y: 330 },
    ];
}

let simTime = 0;
let ionSpawnTimer = 0;

function update(dt) {
    simTime += dt;

    // Update scenery
    for (const cloud of scenery.clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > 1.2) cloud.x = -cloud.width;
    }
    for (const ff of scenery.fireflies) {
        ff.x += ff.vx * dt;
        ff.y += ff.vy * dt;
        if (ff.x < 0 || ff.x > 1) ff.vx *= -1;
        if (ff.y < 0.35 || ff.y > 0.95) ff.vy *= -1;
    }

    if (gameState.status !== 'playing') return;

    // Countdown Level 2 timer
    if (gameState.timerLeft !== null) {
        gameState.timerLeft -= dt;
        if (gameState.timerLeft <= 0) {
            gameState.timerLeft = 0;
            triggerLoss('Time expired');
            return;
        }
    }

    // Periodic ion spawning
    ionSpawnTimer += dt;
    if (ionSpawnTimer >= 2.2) {
        ionSpawnTimer = 0;
        spawnIon('main');
    }

    // Update ions
    for (let i = gameState.ions.length - 1; i >= 0; i--) {
        const ion = gameState.ions[i];
        const metrics = buildPathMetrics(getLevelPathPoints(ion.branch));
        ion.dist += ion.speed * dt;

        const pos = samplePath(metrics, ion.dist, ion.lateralOffset);
        ion.x = pos.x;
        ion.y = pos.y;
        if (!ion.trail) ion.trail = [];
        ion.trail.push({ x: ion.x, y: ion.y });
        if (ion.trail.length > 8) ion.trail.shift();

        // Check quadrupole interactions
        for (let qIdx = 0; qIdx < gameState.quadrupoles.length; qIdx++) {
            const q = gameState.quadrupoles[qIdx];
            const d = Math.hypot(ion.x - q.x, ion.y - q.y);
            if (d < 28 && !ion[`hitQ${qIdx}`]) {
                ion[`hitQ${qIdx}`] = true;

                if (q.type === 'split' && ion.branch === 'main') {
                    ion.branch = ion.polarity > 0 ? 'upper' : 'lower';
                    ion.dist = 0;
                }

                if ((q.polarity || 1) === ion.polarity) {
                    gameState.movesLeft += 1;
                    gameState.exactMatches += 1;
                    gameState.movesRefunded += 1;
                    audio.exactMatchChime();
                    spawnParticles(q.x, q.y, '#4ade80', 12);
                    addFloatingText(q.x, q.y - 24, '+1 MOVE', '#4ade80');
                } else {
                    ion.lateralOffset += ion.polarity * 26;
                    audio.deflectionMismatch();
                    spawnParticles(q.x, q.y, '#fbbf24', 10);
                    addFloatingText(q.x, q.y - 24, 'DEFLECTED!', '#fbbf24');
                }
            }
        }

        // Circle-to-circle anode overheat collision
        let destroyed = false;
        for (const anode of gameState.anodes) {
            const d = Math.hypot(ion.x - anode.x, ion.y - anode.y);
            if (d < ion.radius + (anode.radius || 16)) {
                audio.anodeOverheatHit();
                gameState.shake = 10;
                spawnParticles(ion.x, ion.y, '#ef4444', 18);
                addFloatingText(ion.x, ion.y - 20, 'ANODE OVERHEAT!', '#ef4444');
                gameState.ions.splice(i, 1);
                destroyed = true;
                if (gameState.anodeShields > 0) {
                    gameState.anodeShields -= 1;
                } else {
                    triggerLoss('Anode Overheat!');
                }
                break;
            }
        }
        if (destroyed) continue;

        // Collector arrival
        if (ion.dist >= metrics.totalLength) {
            if (currentLevel().layout === 'split-line' && ion.branch === 'main') {
                ion.branch = ion.polarity > 0 ? 'upper' : 'lower';
                ion.dist = 0;
                continue;
            }
            gameState.ionsCollected.total += 1;
            if (ion.branch === 'upper') gameState.ionsCollected.upper += 1;
            if (ion.branch === 'lower') gameState.ionsCollected.lower += 1;
            audio.ionCollection();
            spawnParticles(ion.x, ion.y, '#38bdf8', 14);
            gameState.ions.splice(i, 1);
            checkWinCondition();
        }
    }
}

function drawSunsetGrassland(w = VIRTUAL_WIDTH, h = VIRTUAL_HEIGHT) {

    // Twilight-to-gold sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(0.45, '#7c2d12');
    skyGrad.addColorStop(0.8, '#ea580c');
    skyGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Setting sun radial glow
    const sunX = w * 0.72;
    const sunY = h * 0.48;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 220);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    sunGrad.addColorStop(0.35, 'rgba(251, 146, 60, 0.55)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    for (const cloud of scenery.clouds) {
        ctx.save();
        ctx.globalAlpha = cloud.opacity;
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.ellipse(
            cloud.x * w,
            cloud.y * h,
            cloud.width * w * 0.5,
            cloud.height * h * 0.5,
            0,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
    }

    // Layered rolling hills
    ctx.fillStyle = '#3b2f2f';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.25, h * 0.56, w * 0.55, h * 0.66);
    ctx.quadraticCurveTo(w * 0.8, h * 0.74, w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Meadow slope
    const meadowGrad = ctx.createLinearGradient(0, h * 0.66, 0, h);
    meadowGrad.addColorStop(0, '#365314');
    meadowGrad.addColorStop(1, '#1a2e05');
    ctx.fillStyle = meadowGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.quadraticCurveTo(w * 0.4, h * 0.68, w, h * 0.75);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Swaying grass blades
    for (const blade of scenery.grassBlades) {
        const bx = blade.x * w;
        const by = h * (0.76 + (blade.x % 0.2) * 0.9);
        const sway = Math.sin(simTime * blade.windSpeed + blade.windPhase) * blade.swayAmp * w;
        const tipX = bx + sway;
        const tipY = by - blade.height * h;

        ctx.strokeStyle = `hsl(${95 + blade.hueOffset}, 48%, 28%)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + sway * 0.4, (by + tipY) * 0.5, tipX, tipY);
        ctx.stroke();

        if (blade.hasSeedhead) {
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(tipX, tipY, blade.seedheadRadius * w, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Fireflies
    for (const ff of scenery.fireflies) {
        const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(simTime * ff.pulseSpeed + ff.pulsePhase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(ff.x * w, ff.y * h, ff.radius * w, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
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

function drawVacuumTube(points) {
    if (!points || points.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer glass wall
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();

    // Inner vacuum core
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 34;
    ctx.stroke();

    // Glassy highlight
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Center guide dashes
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
}

function drawEmitter() {
    const x = 68;
    const y = 330;
    const polarity = gameState.nextIonPolarity || 1;

    ctx.save();
    // Brass housing
    const brassGrad = ctx.createLinearGradient(x - 24, y - 28, x + 24, y + 28);
    brassGrad.addColorStop(0, '#fde047');
    brassGrad.addColorStop(0.5, '#ca8a04');
    brassGrad.addColorStop(1, '#713f12');
    ctx.fillStyle = brassGrad;
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 24, y - 26, 48, 52, 8);
    ctx.fill();
    ctx.stroke();

    // Next-ion polarity preview
    ctx.fillStyle = polarity > 0 ? '#38bdf8' : '#f472b6';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(polarity > 0 ? '+' : '−', x, y + 1);
    ctx.restore();
}

function drawCollector(c, count) {
    const { x, y, target = 5, label } = c;
    const progress = Math.min(1, count / Math.max(1, target));

    ctx.save();
    // Outer ring
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();

    // Target progress arc
    if (progress > 0) {
        ctx.strokeStyle = progress >= 1 ? '#4ade80' : '#38bdf8';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.stroke();
    }

    // Center count
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${count}/${target}`, x, y);

    if (label) {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(label, x, y + 38);
    }
    ctx.restore();
}

function drawAnodes(anodes) {
    for (const anode of anodes) {
        const pulse = 0.5 + 0.5 * Math.sin(simTime * 5 + (anode.x + anode.y) * 0.02);
        const r = anode.radius || 16;

        ctx.save();
        // Outer overheating glass glow
        const glow = ctx.createRadialGradient(anode.x, anode.y, r * 0.3, anode.x, anode.y, r * 1.6);
        glow.addColorStop(0, `rgba(251, 146, 60, ${0.55 + pulse * 0.3})`);
        glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(anode.x, anode.y, r * 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Glassy body
        ctx.fillStyle = 'rgba(127, 29, 29, 0.78)';
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(anode.x, anode.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Clean glowing inner ring
        ctx.strokeStyle = '#fdba74';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(anode.x, anode.y, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();

        // Hot core
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(anode.x, anode.y, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function drawQuadrupoles(quads) {
    for (let i = 0; i < quads.length; i++) {
        const q = quads[i];
        const polarity = q.polarity || 1;
        const isPos = polarity > 0;
        const accent = isPos ? '#38bdf8' : '#f472b6';

        ctx.save();

        // Selection / hover ring
        if (q.selected || q.hovered) {
            ctx.strokeStyle = q.selected ? '#fde047' : 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = q.selected ? 3 : 2;
            ctx.beginPath();
            ctx.arc(q.x, q.y, 34, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 4 glowing tungsten poles
        const poleOffsets = [
            { dx: -16, dy: -16 },
            { dx: 16, dy: -16 },
            { dx: -16, dy: 16 },
            { dx: 16, dy: 16 },
        ];
        for (const p of poleOffsets) {
            ctx.fillStyle = accent;
            ctx.shadowColor = accent;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(q.x + p.dx, q.y + p.dy, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Center polarity badge (+/-)
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(q.x, q.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isPos ? '+' : '−', q.x, q.y + 1);

        // Keybind or splitter direction label
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        const label = q.type === 'split' ? `${q.label || 'SPLIT'} [${i + 1}]` : `[${i + 1}]`;
        ctx.fillText(label, q.x, q.y + 36);

        if (q.type === 'split') {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 10px system-ui, sans-serif';
            ctx.fillText('▲+  ▼−', q.x, q.y - 34);
        }

        ctx.restore();
    }
}

function drawIons() {
    for (const ion of gameState.ions) {
        if (ion.x === undefined || ion.y === undefined) continue;
        const isPos = ion.polarity > 0;
        const color = isPos ? '#38bdf8' : '#f472b6';

        ctx.save();

        // Glowing trail
        if (ion.trail && ion.trail.length > 1) {
            for (let i = 0; i < ion.trail.length - 1; i++) {
                const pt = ion.trail[i];
                const alpha = ((i + 1) / ion.trail.length) * 0.45;
                ctx.fillStyle = color;
                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, ion.radius * ((i + 1) / ion.trail.length) * 0.85, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Halo
        ctx.globalAlpha = 1;
        const halo = ctx.createRadialGradient(ion.x, ion.y, 2, ion.x, ion.y, ion.radius * 2.1);
        halo.addColorStop(0, color);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ion.x, ion.y, ion.radius * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Core
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ion.x, ion.y, ion.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // +/- phase symbol
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isPos ? '+' : '−', ion.x, ion.y + 1);

        ctx.restore();
    }
}

const hudButtons = {
    restart: { x: 890, y: 14, w: 92, h: 32 },
    mute: { x: 992, y: 14, w: 92, h: 32 },
};

function drawHUD() {
    const lvl = currentLevel();
    const w = VIRTUAL_WIDTH;

    ctx.save();

    // Top status bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(0, 0, w, 60);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    ctx.lineTo(w, 60);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // Level name
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`LVL ${lvl.id}: ${lvl.name}`, 20, 30);

    // Moves Left
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`MOVES: ${gameState.movesLeft}`, 250, 30);

    // Focused count
    const focusedText =
        lvl.target.upper !== undefined
            ? `FOCUSED: ${gameState.ionsCollected.upper}/${lvl.target.upper} ▲  ${gameState.ionsCollected.lower}/${lvl.target.lower} ▼`
            : `FOCUSED: ${gameState.ionsCollected.total}/${lvl.target.total}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(focusedText, 380, 30);

    // Anode Shield
    ctx.fillStyle = '#fb923c';
    ctx.fillText(`SHIELD: ${gameState.anodeShields}`, 620, 30);

    // Level 2 Timer
    if (gameState.timerLeft !== null) {
        const secs = Math.ceil(gameState.timerLeft);
        ctx.fillStyle = secs <= 15 ? '#ef4444' : '#e2e8f0';
        ctx.fillText(`TIME: ${secs}s`, 750, 30);
    }

    // Restart & Mute buttons
    const drawBtn = (rect, label, active = false) => {
        ctx.fillStyle = active ? 'rgba(239, 68, 68, 0.25)' : 'rgba(51, 65, 85, 0.85)';
        ctx.strokeStyle = active ? '#ef4444' : '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    };

    drawBtn(hudButtons.restart, 'RESTART [R]');
    drawBtn(hudButtons.mute, audio.isMuted() ? 'UNMUTE [M]' : 'MUTE [M]', audio.isMuted());

    // Level 1 guided hint banner
    if (lvl.id === 1 && gameState.status === 'playing') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.roundRect(w / 2 - 290, 72, 580, 32, 8);
        ctx.fill();

        ctx.fillStyle = '#fde047';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
            'HINT: Click Quadrupole [1-4] to match Ion phase (+1 move) & avoid red anodes!',
            w / 2,
            89
        );
    }

    // Bottom controls strip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, VIRTUAL_HEIGHT - 34, w, 34);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
        '[1-6] Toggle Quadrupole   •   Click Pole to Flip Polarity   •   [R] Restart   •   [M] Mute',
        w / 2,
        VIRTUAL_HEIGHT - 16
    );

    ctx.restore();
}

const overlayButtons = {
    primary: { x: VIRTUAL_WIDTH / 2 - 90, y: VIRTUAL_HEIGHT / 2 + 78, w: 180, h: 42 },
};

function drawOverlay() {
    if (gameState.status === 'playing') return;

    const isWin = gameState.status === 'won';
    const hasNextLevel = gameState.levelIndex < LEVELS.length - 1;
    const cx = VIRTUAL_WIDTH / 2;
    const cy = VIRTUAL_HEIGHT / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 26, 0.72)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Card
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = isWin ? '#4ade80' : '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - 210, cy - 135, 420, 270, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title
    ctx.fillStyle = isWin ? '#4ade80' : '#ef4444';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(isWin ? 'LAB CALIBRATED!' : 'CONTAINMENT LOST', cx, cy - 88);

    // Subtitle
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(
        isWin ? `${currentLevel().name} Complete` : gameState.lossReason || 'Try again',
        cx,
        cy - 54
    );

    // Stats
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`Exact Matches: ${gameState.exactMatches}`, cx, cy - 10);
    ctx.fillText(`Moves Refunded: +${gameState.movesRefunded}`, cx, cy + 20);

    // Button
    const btn = overlayButtons.primary;
    ctx.fillStyle = isWin ? '#16a34a' : '#dc2626';
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    const btnLabel = isWin && hasNextLevel ? 'NEXT LEVEL' : 'REPLAY';
    ctx.fillText(btnLabel, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);

    ctx.restore();
}

let lastTimestamp = 0;

function render(timestamp = 0) {
    const dt = lastTimestamp ? Math.min(0.05, (timestamp - lastTimestamp) / 1000) : 1 / 60;
    lastTimestamp = timestamp;

    update(dt);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Full-screen sunset grassland background
    ctx.scale(viewport.dpr, viewport.dpr);
    drawSunsetGrassland(viewport.width, viewport.height);
    ctx.restore();

    // Screen-shake support
    ctx.save();
    if (gameState.shake > 0.1) {
        const sx = (Math.random() - 0.5) * gameState.shake * 2;
        const sy = (Math.random() - 0.5) * gameState.shake * 2;
        ctx.translate(sx, sy);
        gameState.shake *= 0.86;
    } else {
        gameState.shake = 0;
    }

    if (currentLevel().layout === 'split-line') {
        drawVacuumTube(getLevelPathPoints('main'));
        drawVacuumTube(getLevelPathPoints('upper'));
        drawVacuumTube(getLevelPathPoints('lower'));
    } else {
        drawVacuumTube(getLevelPathPoints('main'));
    }
    drawEmitter();

    const lvl = currentLevel();
    if (lvl.layout === 'split-line') {
        drawCollector({ x: 1020, y: 200, target: lvl.target.upper, label: 'UPPER' }, gameState.ionsCollected.upper);
        drawCollector({ x: 1020, y: 460, target: lvl.target.lower, label: 'LOWER' }, gameState.ionsCollected.lower);
    } else {
        drawCollector({ x: 1020, y: 310, target: lvl.target.total, label: 'COLLECTOR' }, gameState.ionsCollected.total);
    }
    drawAnodes(gameState.anodes);
    drawQuadrupoles(gameState.quadrupoles);
    drawIons();
    drawHUD();
    drawOverlay();
    ctx.restore();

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

function toVirtualCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - viewport.offsetX) / viewport.scale;
    const y = (clientY - rect.top - viewport.offsetY) / viewport.scale;
    return { x, y };
}

function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

let selectedQuadIndex = 0;

function updateSelectedQuad(idx) {
    const quads = gameState.quadrupoles;
    if (!quads.length) return;
    selectedQuadIndex = ((idx % quads.length) + quads.length) % quads.length;
    quads.forEach((q, i) => {
        q.selected = i === selectedQuadIndex;
    });
}

canvas.addEventListener('mousemove', (e) => {
    const { x, y } = toVirtualCoords(e.clientX, e.clientY);
    for (const q of gameState.quadrupoles) {
        q.hovered = Math.hypot(x - q.x, y - q.y) < 34;
    }
});

canvas.addEventListener('click', (e) => {
    const { x, y } = toVirtualCoords(e.clientX, e.clientY);

    if (gameState.status !== 'playing') {
        if (pointInRect(x, y, overlayButtons.primary)) {
            const nextIdx =
                gameState.status === 'won' && gameState.levelIndex < LEVELS.length - 1
                    ? gameState.levelIndex + 1
                    : gameState.levelIndex;
            loadLevel(nextIdx);
            updateSelectedQuad(0);
        }
        return;
    }

    if (pointInRect(x, y, hudButtons.restart)) {
        loadLevel(gameState.levelIndex);
        updateSelectedQuad(0);
        return;
    }
    if (pointInRect(x, y, hudButtons.mute)) {
        audio.toggleMute();
        return;
    }

    for (let i = 0; i < gameState.quadrupoles.length; i++) {
        const q = gameState.quadrupoles[i];
        if (Math.hypot(x - q.x, y - q.y) < 34) {
            updateSelectedQuad(i);
            toggleQuadrupole(i);
            return;
        }
    }
});

window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (idx < gameState.quadrupoles.length) {
            updateSelectedQuad(idx);
            toggleQuadrupole(idx);
        }
        return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        updateSelectedQuad(selectedQuadIndex - 1);
        return;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        updateSelectedQuad(selectedQuadIndex + 1);
        return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (gameState.status !== 'playing') {
            const nextIdx =
                gameState.status === 'won' && gameState.levelIndex < LEVELS.length - 1
                    ? gameState.levelIndex + 1
                    : gameState.levelIndex;
            loadLevel(nextIdx);
            updateSelectedQuad(0);
        } else {
            toggleQuadrupole(selectedQuadIndex);
        }
        return;
    }
    if (e.key === 'r' || e.key === 'R') {
        loadLevel(gameState.levelIndex);
        updateSelectedQuad(0);
    }
});

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
loadLevel(0);
updateSelectedQuad(0);
requestAnimationFrame(render);
