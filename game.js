const VIRTUAL_WIDTH = 1100;
const VIRTUAL_HEIGHT = 660;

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
