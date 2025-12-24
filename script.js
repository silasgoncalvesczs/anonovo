// --- VARIÁVEIS GLOBAIS DE CONTROLE ---
let fireworksActive = true;       // Controla se a animação roda ou para
let spawnChance = 0.02;           // 2% de chance de fogo por frame (Modo Normal)
let isCelebrationMode = false;    // Para garantir que o modo festa só ative uma vez

// --- 1. LÓGICA DO TEMPORIZADOR ---

function updateCountdown() {
    const now = new Date();
    const currentYear = now.getFullYear();

    // Define a meta para 1 de Janeiro do PRÓXIMO ano
    const nextYear = currentYear + 1;
    // const nextYear = currentYear;
    const newYearDate = new Date(`January 1, ${nextYear} 00:00:00`);

    // Atualiza texto da data (ex: Qui - 1 de janeiro de 2026)
    const weekDay = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(newYearDate);
    const fullDateStr = `${weekDay.charAt(0).toUpperCase() + weekDay.slice(1)} - 1 de janeiro de ${nextYear}`;
    const displayDateElement = document.getElementById('target-date-display');
    if (displayDateElement) displayDateElement.innerText = fullDateStr;

    const diff = newYearDate - now;
    const elWrapper = document.querySelector('.countdown-wrapper');

    // VERIFICAÇÃO DA VIRADA (Quando o tempo acaba)
    if (diff <= 0) {
        if (elWrapper) elWrapper.innerHTML = "<span class='number' style='font-size: 6rem; line-height: 1.2'>FELIZ<br>ANO NOVO!</span>";

        // Ativa o modo de celebração intensa se ainda não estiver ativo
        if (!isCelebrationMode) {
            triggerCelebration();
        }
        return;
    }

    // Cálculos matemáticos normais
    const d = Math.floor(diff / 1000 / 60 / 60 / 24);
    const h = Math.floor((diff / 1000 / 60 / 60) % 24);
    const m = Math.floor((diff / 1000 / 60) % 60);
    const s = Math.floor((diff / 1000) % 60);

    const elDays = document.getElementById('days');
    const elHours = document.getElementById('hours');
    const elMinutes = document.getElementById('minutes');
    const elSeconds = document.getElementById('seconds');

    if (elDays) elDays.innerText = d;
    if (elHours) elHours.innerText = h < 10 ? '0' + h : h;
    if (elMinutes) elMinutes.innerText = m < 10 ? '0' + m : m;
    if (elSeconds) elSeconds.innerText = s < 10 ? '0' + s : s;
}

setInterval(updateCountdown, 1000);
updateCountdown();

// --- FUNÇÃO PARA ATIVAR O MODO FESTA (INTENSO) ---
function triggerCelebration() {
    isCelebrationMode = true;

    // AUMENTA A INTENSIDADE:
    // Passa de 0.02 (2%) para 0.15 (15%) de chance por frame.
    // Isso cria uma "chuva" de fogos.
    spawnChance = 0.15;

    console.log("FELIZ ANO NOVO! Modo festa ativado por 5 minutos.");

    // Define o tempo para parar tudo (5 minutos = 300.000 milissegundos)
    setTimeout(() => {
        fireworksActive = false; // Para a animação

        // Limpa o canvas completamente
        const canvas = document.getElementById('fireworks-canvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        console.log("Fim da festa. Fogos desativados.");
    }, 5 * 60 * 1000);
}


// --- 2. LÓGICA DE FOGOS DE ARTIFÍCIO (CANVAS) ---

const canvas = document.getElementById('fireworks-canvas');
const ctx = canvas.getContext('2d');
let canvasWidth = window.innerWidth;
let canvasHeight = window.innerHeight;

function resizeCanvas() {
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function random(min, max) {
    return Math.random() * (max - min) + min;
}

let particles = [];

class Particle {
    constructor(x, y, hue) {
        this.x = x;
        this.y = y;
        const angle = random(0, Math.PI * 2);
        // No modo festa, as explosões são ligeiramente maiores/mais rápidas
        const speed = isCelebrationMode ? random(2, 8) : random(1, 6);
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.hue = hue;
        this.brightness = random(50, 80);
        this.alpha = 1;
        this.decay = random(0.01, 0.03);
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
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `hsla(${this.hue}, 100%, ${this.brightness}%, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function createExplosion(x, y) {
    const hue = random(0, 360);
    // Mais partículas por explosão se estiver no modo festa
    const particleCount = isCelebrationMode ? 150 : 80;

    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle(x, y, hue));
    }
}

function animate() {
    // Se a variável global disser para parar, interrompe o loop
    if (!fireworksActive) return;

    requestAnimationFrame(animate);

    ctx.globalCompositeOperation = 'source-over';
    // O rastro fica um pouco mais longo no modo festa para mais dramaticidade
    ctx.fillStyle = isCelebrationMode ? 'rgba(0, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw();
        if (particles[i].alpha <= 0) {
            particles.splice(i, 1);
        }
    }

    // Usa a variável global spawnChance para controlar a quantidade
    if (Math.random() < spawnChance) {
        const x = random(canvasWidth * 0.1, canvasWidth * 0.9);
        // No modo festa, fogos podem explodir mais alto na tela
        const maxY = isCelebrationMode ? canvasHeight * 0.8 : canvasHeight * 0.5;
        const y = random(canvasHeight * 0.1, maxY);
        createExplosion(x, y);
    }
}

animate();