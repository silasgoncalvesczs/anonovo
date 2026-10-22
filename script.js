const CELEBRATION_MS = 5 * 60 * 1000;
const SIM_COUNTDOWN_MS = 10 * 1000;
const SIM_CELEBRATION_MS = 30 * 1000;
const MAX_PARTICLES = 900;

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let fireworksActive = !reduceMotion;
let spawnChance = 0.02;
let isCelebrationMode = false;
let particles = [];
let clockOffsetMs = 0;
let isSimulating = false;
let celebrationTimer = null;

const canvas = document.getElementById("fireworks-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const elCountdown = document.getElementById("countdown");
const elMessage = document.getElementById("celebration-message");
const elTitle = document.getElementById("page-title");
const elDays = document.getElementById("days");
const elHours = document.getElementById("hours");
const elMinutes = document.getElementById("minutes");
const elSeconds = document.getElementById("seconds");
const elDate = document.getElementById("target-date-display");
const elCopyrightYear = document.getElementById("copyright-year");
const elSimButton = document.getElementById("sim-button");

let canvasWidth = 0;
let canvasHeight = 0;

function pad(value) {
    return String(value).padStart(2, "0");
}

function nowDate() {
    return new Date(Date.now() + clockOffsetMs);
}

function getNewYearTarget(now) {
    const year = now.getFullYear();
    const thisNewYear = new Date(year, 0, 1, 0, 0, 0, 0);
    const elapsed = now - thisNewYear;

    if (elapsed >= 0 && elapsed < CELEBRATION_MS) {
        return thisNewYear;
    }

    return new Date(year + 1, 0, 1, 0, 0, 0, 0);
}

function formatTargetDate(date) {
    const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date);
    const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    return `${capitalized} - 1 de janeiro de ${date.getFullYear()}`;
}

function showCelebration() {
    elCountdown.hidden = true;
    elMessage.hidden = false;
    elTitle.textContent = `Ano Novo ${nowDate().getFullYear()}`;
}

function showCountdown() {
    elCountdown.hidden = false;
    elMessage.hidden = true;
}

function stopFireworks() {
    fireworksActive = false;
    particles = [];
    if (ctx) ctx.clearRect(0, 0, canvasWidth, canvasHeight);
}

function restartFireworks() {
    if (reduceMotion) return;
    const wasActive = fireworksActive;
    fireworksActive = true;
    spawnChance = 0.02;
    if (!wasActive) animate();
}

function endCelebration() {
    if (celebrationTimer) {
        window.clearTimeout(celebrationTimer);
        celebrationTimer = null;
    }

    isCelebrationMode = false;
    spawnChance = 0.02;

    if (isSimulating) {
        stopSimulation();
        return;
    }

    stopFireworks();
    updateCountdown();
}

function triggerCelebration() {
    if (isCelebrationMode) return;

    isCelebrationMode = true;
    spawnChance = reduceMotion ? 0 : 0.12;
    showCelebration();
    elSimButton.textContent = isSimulating ? "Parar simulação" : "Simular meia-noite";

    const duration = isSimulating ? SIM_CELEBRATION_MS : CELEBRATION_MS;
    celebrationTimer = window.setTimeout(endCelebration, duration);
}

function startSimulation() {
    const realNow = Date.now();
    const year = new Date(realNow).getFullYear();
    const nextNewYear = new Date(year + 1, 0, 1, 0, 0, 0, 0).getTime();

    clockOffsetMs = nextNewYear - realNow - SIM_COUNTDOWN_MS;
    isSimulating = true;
    isCelebrationMode = false;

    if (celebrationTimer) {
        window.clearTimeout(celebrationTimer);
        celebrationTimer = null;
    }

    showCountdown();
    elSimButton.textContent = "Parar simulação";
    restartFireworks();
    updateCountdown();
}

function stopSimulation() {
    isSimulating = false;
    clockOffsetMs = 0;
    isCelebrationMode = false;
    spawnChance = 0.02;
    elSimButton.textContent = "Simular meia-noite";
    showCountdown();
    restartFireworks();
    updateCountdown();
}

function toggleSimulation() {
    if (isSimulating || isCelebrationMode) {
        if (celebrationTimer) {
            window.clearTimeout(celebrationTimer);
            celebrationTimer = null;
        }
        stopSimulation();
        return;
    }

    startSimulation();
}

function updateCountdown() {
    const now = nowDate();
    const target = getNewYearTarget(now);
    const diff = target - now;

    elCopyrightYear.textContent = String(now.getFullYear());
    elDate.textContent = formatTargetDate(target);

    if (diff <= 0) {
        triggerCelebration();
        return;
    }

    if (!isCelebrationMode) {
        showCountdown();
        elTitle.textContent = `Ano Novo ${target.getFullYear()}`;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const d = Math.floor(totalSeconds / 86400);
    const h = Math.floor((totalSeconds % 86400) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    elDays.textContent = String(d);
    elHours.textContent = pad(h);
    elMinutes.textContent = pad(m);
    elSeconds.textContent = pad(s);
}

function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.floor(canvasWidth * dpr);
    canvas.height = Math.floor(canvasHeight * dpr);
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function random(min, max) {
    return Math.random() * (max - min) + min;
}

class Particle {
    constructor(x, y, hue) {
        this.x = x;
        this.y = y;
        const angle = random(0, Math.PI * 2);
        const speed = isCelebrationMode ? random(2, 8) : random(1, 6);
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.hue = hue;
        this.brightness = random(50, 80);
        this.alpha = 1;
        this.decay = random(0.012, 0.03);
        this.gravity = 0.05;
        this.friction = 0.98;
    }

    update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
    }

    draw() {
        ctx.fillStyle = `hsla(${this.hue}, 100%, ${this.brightness}%, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function createExplosion(x, y) {
    if (reduceMotion) return;

    const hue = random(0, 360);
    const particleCount = isCelebrationMode ? 90 : 55;
    const room = MAX_PARTICLES - particles.length;
    const count = Math.min(particleCount, Math.max(0, room));

    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, hue));
    }
}

function animate() {
    if (!fireworksActive) return;

    requestAnimationFrame(animate);

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = isCelebrationMode ? "rgba(0, 0, 0, 0.12)" : "rgba(0, 0, 0, 0.22)";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.globalCompositeOperation = "lighter";
    for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.update();
        particle.draw();
        if (particle.alpha <= 0) {
            particles.splice(i, 1);
        }
    }

    if (Math.random() < spawnChance) {
        const x = random(canvasWidth * 0.1, canvasWidth * 0.9);
        const maxY = isCelebrationMode ? canvasHeight * 0.8 : canvasHeight * 0.5;
        const y = random(canvasHeight * 0.1, maxY);
        createExplosion(x, y);
    }
}

function onPointer(event) {
    if (reduceMotion || !fireworksActive) return;
    createExplosion(event.clientX, event.clientY);
}

window.addEventListener("resize", resizeCanvas);
canvas.addEventListener("pointerdown", onPointer);
elSimButton.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleSimulation();
});

if (elCopyrightYear) {
    elCopyrightYear.textContent = String(new Date().getFullYear());
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

if (!reduceMotion) {
    resizeCanvas();
    animate();
}
