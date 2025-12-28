/**
 * SISTEMA COMPLETO: COVERFLOW 3D CIRCULAR + RAIOS DINÂMICOS + MOTION BLUR
 * Versão Corrigida para Suporte a 5+ cards
 */

// 1. FUNÇÃO DO CARROSSEL (COVERFLOW)
function initializeCoverflow(section) {
    if (!section) return;

    const cardsContainer = section.querySelector('[class$="-cards"]');
    const cards = Array.from(cardsContainer?.querySelectorAll('.card') || []);
    const prevBtn = section.querySelector('[class*="-prev"]');
    const nextBtn = section.querySelector('[class*="-next"]');
    const dotsContainer = section.querySelector('.dots-container');

    if (!cardsContainer || cards.length === 0) return;

    let current = 0;
    let isTransitioning = false;
    let dots = [];

    // Gerar Dots dinamicamente
    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        cards.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.className = 'dot';
            if (index === 0) dot.classList.add('active');
            dot.addEventListener('click', () => goTo(index));
            dotsContainer.appendChild(dot);
        });
        dots = Array.from(dotsContainer.querySelectorAll('.dot'));
    }

    // Função de atualização de classes (Suporte a múltiplos cards)
    function update() {
        const total = cards.length;

        cards.forEach((card, i) => {
            // Limpa classes anteriores
            card.classList.remove('active', 'left', 'right', 'far-left', 'far-right', 'stack-front', 'stack-back', 'hidden');

            // Cálculo da distância relativa circular
            let diff = i - current;
            if (diff > total / 2) diff -= total;
            if (diff < -total / 2) diff += total;

            // Atribuição de classes baseada na proximidade
            if (diff === 0) {
                card.classList.add('active');
            } else if (diff === 1) {
                card.classList.add('right');
            } else if (diff === -1) {
                card.classList.add('left');
            } else if (diff >= 2) {
                card.classList.add('far-right');
                // Esconde se for um card sobrando além da visão 3D
                if (diff > 2) card.classList.add('hidden');
            } else if (diff <= -2) {
                card.classList.add('far-left');
                // Esconde se for um card sobrando além da visão 3D
                if (diff < -2) card.classList.add('hidden');
            }

            // Caso especial para apenas 2 cards
            if (total === 2) {
                card.classList.remove('left', 'right', 'far-left', 'far-right');
                const stackDiff = (i - current + total) % total;
                stackDiff === 0 ? card.classList.add('stack-front') : card.classList.add('stack-back');
            }
        });

        // Atualiza Dots
        if (dots.length > 0) {
            dots.forEach((dot, idx) => dot.classList.toggle('active', idx === current));
        }
    }

    // Navegação
    function goTo(index) {
        if (isTransitioning || index === current) return;
        isTransitioning = true;

        // Efeito visual de Motion Blur
        cardsContainer.style.transition = "filter 0.4s ease, transform 0.4s ease";
        cardsContainer.style.filter = "brightness(0.9) saturate(1.2)";
        cardsContainer.style.transform = "scale(0.97)";
        
        setTimeout(() => {
            current = index;
            update();
            
            setTimeout(() => {
                cardsContainer.style.filter = "none";
                cardsContainer.style.transform = "scale(1) translateZ(0)";
                isTransitioning = false;
            }, 300);
        }, 150);
    }

    // Botões
    nextBtn?.addEventListener('click', () => {
        const nextIndex = (current + 1) % cards.length;
        goTo(nextIndex);
    });

    prevBtn?.addEventListener('click', () => {
        const prevIndex = (current - 1 + cards.length) % cards.length;
        goTo(prevIndex);
    });

    update(); // Inicialização
}

function startLightning(section) {
    const cardsContainer = section.querySelector('[class$="-cards"]');
    if (!cardsContainer) return;

    // Criamos o canvas dentro do container de cards para ele se mover junto
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    
    // Estilo para o canvas ficar fixo ao fundo dos cards
    canvas.style.position = "absolute";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "0"; // Fica atrás do card ativo (z-index: 10)
    
    cardsContainer.appendChild(canvas);

    let w, h;
    const resize = () => {
        w = canvas.width = cardsContainer.offsetWidth;
        h = canvas.height = cardsContainer.offsetHeight;
    };
    window.addEventListener("resize", resize);
    resize();

    let bolts = [];

    class Bolt {
        constructor(x, y, targetX) {
            // Se não passar X, ele pode nascer de um ponto aleatório no topo
            this.x = x ?? Math.random() * w;
            this.y = y ?? 0;
            this.path = [{x: this.x, y: this.y}];
            this.alpha = 1;
            this.finished = false;
            // Tendência do raio ir em direção ao centro do container (onde está o card ativo)
            this.targetX = targetX ?? w / 2;
        }

        update() {
            if (!this.finished) {
                const last = this.path[this.path.length - 1];
                // Atração suave para o centro
                const direction = (this.targetX - last.x) * 0.05;
                const nextX = last.x + (Math.random() - 0.5) * 70 + direction;
                const nextY = last.y + Math.random() * 20 + 10;
                
                this.path.push({x: nextX, y: nextY});

                if (nextY > h) this.finished = true;
            } else {
                this.alpha -= 0.05;
            }
        }

        draw() {
            if (this.alpha <= 0) return;
            ctx.save();
            // Cor ciano neon para combinar com o efeito 3D
            ctx.strokeStyle = `rgba(0, 255, 255, ${this.alpha})`;
            ctx.shadowColor = "#00baff";
            ctx.shadowBlur = 15;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.path[0].x, this.path[0].y);
            for(let i = 1; i < this.path.length; i++) {
                ctx.lineTo(this.path[i].x, this.path[i].y);
            }
            ctx.stroke();
            ctx.restore();
        }
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);
        
        // Gera raios com base na visibilidade
        if (Math.random() < 0.03 && section.classList.contains('section-visible')) {
            // O raio nasce perto do topo mas "mira" na região central dos cards
            bolts.push(new Bolt());
        }

        for (let i = bolts.length - 1; i >= 0; i--) {
            bolts[i].update();
            bolts[i].draw();
            if (bolts[i].alpha <= 0) bolts.splice(i, 1);
        }
        requestAnimationFrame(animate);
    }
    animate();
}

// 3. INICIALIZAÇÃO VIA OBSERVER
document.addEventListener('DOMContentLoaded', () => {
    // Seleciona as seções que contêm coverflow
    const coverflowSections = document.querySelectorAll('[class*="coverflow-container"], section');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('section-visible');
            } else {
                entry.target.classList.remove('section-visible');
            }
        });
    }, { threshold: 0.1 });

    coverflowSections.forEach(section => {
        // Verifica se a seção tem os elementos de um coverflow antes de iniciar
        if (section.querySelector('.card') || section.className.includes('coverflow')) {
            initializeCoverflow(section);
            startLightning(section);
        }
        observer.observe(section);
    });
});


/**
 * SISTEMA COMPLETO: COVERFLOW 3D CIRCULAR + RAIOS DINÂMICOS + MOTION BLUR (AE EDITION)
 */

// 1. FUNÇÃO DO CARROSSEL (COVERFLOW)
function initializeCoverflow(section) {
    if (!section) return;

    const cardsContainer = section.querySelector('[class$="-cards"]');
    const cards = Array.from(cardsContainer?.querySelectorAll('.card') || []);
    const prevBtn = section.querySelector('[class*="-prev"]');
    const nextBtn = section.querySelector('[class*="-next"]');
    const dotsContainer = section.querySelector('.dots-container');

    if (!cardsContainer || cards.length === 0) return;

    let current = 0;
    let isTransitioning = false;
    let dots = [];

    // Gerar Dots dinamicamente
    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        cards.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.className = 'dot';
            if (index === 0) dot.classList.add('active');
            dot.addEventListener('click', () => goTo(index));
            dotsContainer.appendChild(dot);
        });
        dots = Array.from(dotsContainer.querySelectorAll('.dot'));
    }

    function update() {
        const total = cards.length;
        cards.forEach((card, i) => {
            card.classList.remove('active', 'left', 'right', 'far-left', 'far-right', 'stack-front', 'stack-back', 'hidden');

            let diff = i - current;
            if (diff > total / 2) diff -= total;
            if (diff < -total / 2) diff += total;

            if (diff === 0) {
                card.classList.add('active');
            } else if (diff === 1) {
                card.classList.add('right');
            } else if (diff === -1) {
                card.classList.add('left');
            } else if (diff >= 2) {
                card.classList.add('far-right');
                if (diff > 2) card.classList.add('hidden');
            } else if (diff <= -2) {
                card.classList.add('far-left');
                if (diff < -2) card.classList.add('hidden');
            }

            if (total === 2) {
                card.classList.remove('left', 'right', 'far-left', 'far-right');
                const stackDiff = (i - current + total) % total;
                stackDiff === 0 ? card.classList.add('stack-front') : card.classList.add('stack-back');
            }
        });

        if (dots.length > 0) {
            dots.forEach((dot, idx) => dot.classList.toggle('active', idx === current));
        }
    }

    // Navegação com Efeito After Effects
    function goTo(index) {
        if (isTransitioning || index === current) return;
        isTransitioning = true;

        // --- EFEITO AFTER EFFECTS: CHROMATIC ABERRATION ---
        // Simula deslocamento de luz RGB e desfoque de movimento rápido
        cardsContainer.style.transition = "filter 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s ease";
        cardsContainer.style.filter = `
            blur(2px) 
            drop-shadow(3px 0 0 rgba(255,0,0,0.4)) 
            drop-shadow(-3px 0 0 rgba(0,255,255,0.4))
        `;
        cardsContainer.style.transform = "scale(0.95) rotateX(2deg)";
        
        setTimeout(() => {
            current = index;
            update();
            
            setTimeout(() => {
                // Retorno suave à nitidez (Finalização do Motion)
                cardsContainer.style.filter = "none";
                cardsContainer.style.transform = "scale(1) translateZ(0)";
                isTransitioning = false;
            }, 250);
        }, 150);
    }

    nextBtn?.addEventListener('click', () => {
        const nextIndex = (current + 1) % cards.length;
        goTo(nextIndex);
    });

    prevBtn?.addEventListener('click', () => {
        const prevIndex = (current - 1 + cards.length) % cards.length;
        goTo(prevIndex);
    });

    update();
}

// 2. SISTEMA DE RAIOS (MANTIDO)
function startLightning(section) {
    const cardsContainer = section.querySelector('[class$="-cards"]');
    if (!cardsContainer) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    
    canvas.style.position = "absolute";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "0"; 
    
    cardsContainer.appendChild(canvas);

    let w, h;
    const resize = () => {
        w = canvas.width = cardsContainer.offsetWidth;
        h = canvas.height = cardsContainer.offsetHeight;
    };
    window.addEventListener("resize", resize);
    resize();

    let bolts = [];

    class Bolt {
        constructor(x, y, targetX) {
            this.x = x ?? Math.random() * w;
            this.y = y ?? 0;
            this.path = [{x: this.x, y: this.y}];
            this.alpha = 1;
            this.finished = false;
            this.targetX = targetX ?? w / 2;
        }

        update() {
            if (!this.finished) {
                const last = this.path[this.path.length - 1];
                const direction = (this.targetX - last.x) * 0.05;
                const nextX = last.x + (Math.random() - 0.5) * 70 + direction;
                const nextY = last.y + Math.random() * 20 + 10;
                this.path.push({x: nextX, y: nextY});
                if (nextY > h) this.finished = true;
            } else {
                this.alpha -= 0.05;
            }
        }

        draw() {
            if (this.alpha <= 0) return;
            ctx.save();
            ctx.strokeStyle = `rgba(0, 255, 255, ${this.alpha})`;
            ctx.shadowColor = "#00baff";
            ctx.shadowBlur = 15;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.path[0].x, this.path[0].y);
            for(let i = 1; i < this.path.length; i++) {
                ctx.lineTo(this.path[i].x, this.path[i].y);
            }
            ctx.stroke();
            ctx.restore();
        }
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);
        if (Math.random() < 0.03 && section.classList.contains('section-visible')) {
            bolts.push(new Bolt());
        }
        for (let i = bolts.length - 1; i >= 0; i--) {
            bolts[i].update();
            bolts[i].draw();
            if (bolts[i].alpha <= 0) bolts.splice(i, 1);
        }
        requestAnimationFrame(animate);
    }
    animate();
}

// 3. INICIALIZAÇÃO VIA OBSERVER (OTIMIZADA)
document.addEventListener('DOMContentLoaded', () => {
    const coverflowSections = document.querySelectorAll('[class*="coverflow-container"], section');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            entry.target.classList.toggle('section-visible', entry.isIntersecting);
        });
    }, { threshold: 0.1 });

    coverflowSections.forEach(section => {
        if (section.querySelector('.card') || section.className.includes('coverflow')) {
            initializeCoverflow(section);
            startLightning(section);
        }
        observer.observe(section);
    });
});


