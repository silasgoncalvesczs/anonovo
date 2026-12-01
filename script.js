const CELEBRATION_MS = 5 * 60 * 1000;
const SIM_COUNTDOWN_MS = 10 * 1000;
const SIM_CELEBRATION_MS = 30 * 1000;
const MAX_PARTICLES = 900;
const AMBIENT_SPAWN = 0.02;
const CELEBRATION_SPAWN = 0.12;

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let spawnChance = AMBIENT_SPAWN;
let isCelebrationMode = false;
let isSimulating = false;
let particles = [];
let clockOffsetMs = 0;
let celebrationTimer = null;
let animationId = null;

const canvas = document.getElementById("fireworks-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const elCountdown = document.getElementById("countdown");
const elMessage = document.getElementById("celebration-message");
const elStatus = document.getElementById("sr-status");
const elTitle = document.getElementById("page-title");
const elDaysBlock = document.getElementById("days-block");
const elDays = document.getElementById("days");
const elDaysLabel = document.getElementById("days-label");
const elHours = document.getElementById("hours");
const elMinutes = document.getElementById("minutes");
const elSeconds = document.getElementById("seconds");
const elDate = document.getElementById("target-date-display");
const elCopyrightYear = document.getElementById("copyright-year");
const elSimButton = document.getElementById("sim-button");

let canvasWidth = 0;
let canvasHeight = 0;

/* ---------- Tempo ---------- */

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

/* ---------- Estados da página ---------- */

function showCelebration() {
    const year = nowDate().getFullYear();
    elCountdown.hidden = true;
    elMessage.hidden = false;
    elTitle.textContent = `Ano Novo ${year}`;
    elStatus.textContent = `Feliz Ano Novo ${year}!`;
    document.title = `Feliz Ano Novo ${year}!`;
}

function showCountdown() {
    elCountdown.hidden = false;
    elMessage.hidden = true;
    elStatus.textContent = "";
}

function clearCelebrationTimer() {
    if (celebrationTimer) {
        window.clearTimeout(celebrationTimer);
        celebrationTimer = null;
    }
}

function triggerCelebration() {
    if (isCelebrationMode) return;

    isCelebrationMode = true;
    spawnChance = CELEBRATION_SPAWN;
    showCelebration();

    // Durante a celebração real o botão não faz sentido (e reiniciaria a festa).
    elSimButton.hidden = !isSimulating;

    const duration = isSimulating ? SIM_CELEBRATION_MS : CELEBRATION_MS;
    celebrationTimer = window.setTimeout(endCelebration, duration);
}

function endCelebration() {
    clearCelebrationTimer();
    isCelebrationMode = false;
    spawnChance = AMBIENT_SPAWN;

    if (isSimulating) {
        stopSimulation();
        return;
    }

    elSimButton.hidden = false;
    showCountdown();
    updateCountdown();
}

/* ---------- Simulação ---------- */

function startSimulation() {
    const realNow = Date.now();
    const year = new Date(realNow).getFullYear();
    const nextNewYear = new Date(year + 1, 0, 1, 0, 0, 0, 0).getTime();

    clearCelebrationTimer();
    clockOffsetMs = nextNewYear - realNow - SIM_COUNTDOWN_MS;
    isSimulating = true;
    isCelebrationMode = false;
    spawnChance = AMBIENT_SPAWN;

    elSimButton.textContent = "Parar simulação";
    showCountdown();
    updateCountdown();
}

function stopSimulation() {
    clearCelebrationTimer();
    isSimulating = false;
    isCelebrationMode = false;
    clockOffsetMs = 0;
    spawnChance = AMBIENT_SPAWN;

    elSimButton.textContent = "Simular meia-noite";
    elSimButton.hidden = false;
    showCountdown();
    updateCountdown();
}

function toggleSimulation() {
    if (isSimulating) {
        stopSimulation();
    } else if (!isCelebrationMode) {
        startSimulation();
    }
}

/* ---------- Contagem ---------- */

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

    if (isCelebrationMode) return;

    showCountdown();
    elTitle.textContent = `Ano Novo ${target.getFullYear()}`;

    const totalSeconds = Math.floor(diff / 1000);
    const d = Math.floor(totalSeconds / 86400);
    const h = Math.floor((totalSeconds % 86400) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    elDaysBlock.hidden = d === 0;
    elDays.textContent = String(d);
    elDaysLabel.textContent = d === 1 ? "dia" : "dias";
    elHours.textContent = pad(h);
    elMinutes.textContent = pad(m);
    elSeconds.textContent = pad(s);

    const daysPart = d > 0 ? `${d}d ` : "";
    document.title = `${daysPart}${pad(h)}:${pad(m)}:${pad(s)} · Ano Novo ${target.getFullYear()}`;
}

// Agenda cada atualização para logo após a virada do segundo,
// evitando que o relógio "pule" ou "trave" um segundo.
function tick() {
    updateCountdown();
    const msToNextSecond = 1000 - (nowDate().getTime() % 1000);
    window.setTimeout(tick, msToNextSecond + 10);
}

/* ---------- Fogos ---------- */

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
    constructor(x, y, hue, maxSpeed) {
        const angle = random(0, Math.PI * 2);
        const speed = random(maxSpeed * 0.25, maxSpeed);
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.hue = hue;
        this.brightness = random(50, 80);
        this.alpha = 1;
        this.decay = random(0.012, 0.03);
    }

    update() {
        this.vx *= 0.98;
        this.vy = this.vy * 0.98 + 0.05;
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
    const wanted = isCelebrationMode ? 90 : 55;
    const maxSpeed = isCelebrationMode ? 8 : 6;
    const count = Math.min(wanted, Math.max(0, MAX_PARTICLES - particles.length));

    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, hue, maxSpeed));
    }
}

function animate() {
    animationId = requestAnimationFrame(animate);

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = isCelebrationMode ? "rgba(0, 0, 0, 0.12)" : "rgba(0, 0, 0, 0.22)";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.globalCompositeOperation = "lighter";
    for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.update();

        if (particle.alpha <= 0) {
            // Remoção O(1): troca pelo último (já processado neste quadro).
            particles[i] = particles[particles.length - 1];
            particles.pop();
            continue;
        }

        particle.draw();
    }

    if (Math.random() < spawnChance) {
        const x = random(canvasWidth * 0.1, canvasWidth * 0.9);
        const maxY = isCelebrationMode ? canvasHeight * 0.8 : canvasHeight * 0.5;
        const y = random(canvasHeight * 0.1, maxY);
        createExplosion(x, y);
    }
}

function startFireworks() {
    if (reduceMotion || animationId !== null) return;
    resizeCanvas();
    animationId = requestAnimationFrame(animate);
}

/* ---------- Eventos ---------- */

window.addEventListener("resize", () => {
    if (!reduceMotion) resizeCanvas();
});

canvas.addEventListener("pointerdown", (event) => {
    createExplosion(event.clientX, event.clientY);
});

elSimButton.addEventListener("click", toggleSimulation);

tick();
startFireworks();
