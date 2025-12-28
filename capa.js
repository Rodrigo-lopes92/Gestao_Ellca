// --- CONFIGURAÇÃO INICIAL DO CANVAS ---

// 1. Seleciona a <div> do HTML com a classe 'raio-container'. 
//    Este será o contêiner onde a nossa animação de raios será inserida.
const container = document.querySelector('.raio-container');

// 2. Cria um novo elemento <canvas> via JavaScript. O canvas é como uma tela em branco
//    onde podemos desenhar gráficos, animações, etc.
const canvas = document.createElement("canvas");

// 3. Obtém o "contexto de renderização 2D" do canvas. 
//    O 'ctx' é um objeto que contém todas as ferramentas (métodos e propriedades) para desenhar em 2D.
const ctx = canvas.getContext("2d");

// 4. Adiciona o elemento <canvas> que criamos dentro da <div> 'raio-container'.
//    Agora, o canvas faz parte da página HTML e será visível.
container.appendChild(canvas);


// --- AJUSTE DE TAMANHO E RESPONSIVIDADE ---

// 5. Define a largura do canvas para ser igual à largura da janela do navegador.
canvas.width = window.innerWidth;

// 6. Define a altura do canvas para ser igual à altura da janela do navegador.
canvas.height = window.innerHeight;

// 7. Adiciona um "ouvinte de evento" que detecta quando a janela do navegador é redimensionada.
window.addEventListener("resize", () => {
  // Quando a janela muda de tamanho, atualiza a largura e altura do canvas novamente.
  // Isso garante que a animação sempre ocupe a tela inteira, tornando-a responsiva.
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});


// --- DEFINIÇÃO DO OBJETO RAIO (A "PLANTA" DE UM RAIO) ---

// 8. A 'class' é um modelo ou uma "planta" para criar objetos.
//    Esta classe 'Raio' define como cada raio individual deve se parecer e se comportar.
class Raio {
  // O 'constructor' é um método especial que é executado quando um novo raio é criado (ex: new Raio(...)).
  // Ele define as propriedades iniciais de cada raio.
  constructor(x, y, comprimento, espessura, direcaoX = 0, direcaoY = 1, ramificacao = false) {
    // 'pontos': Um array que armazena as coordenadas {x, y} de cada segmento do raio. Começa com o ponto de origem.
    this.pontos = [{ x, y }];
    // 'comprimento': O número máximo de segmentos que o raio terá.
    this.comprimento = comprimento;
    // 'espessura': A grossura da linha do raio.
    this.espessura = espessura;
    // 'terminado': Uma flag (verdadeiro/falso) para saber se o raio já atingiu seu comprimento máximo.
    this.terminado = false;
    // 'alpha': A opacidade do raio (de 1.0 = totalmente visível, a 0.0 = invisível). Usado para o efeito de desaparecer.
    this.alpha = 1;
    // 'ramificacao': Uma flag para saber se este raio é um "ramo" de outro. Isso impede que ramos criem outros ramos infinitamente.
    this.ramificacao = ramificacao;
    // 'direcaoX' e 'direcaoY': Controlam a direção geral do crescimento do raio.
    this.direcaoX = direcaoX;
    this.direcaoY = direcaoY;
  }

  // O método 'atualizar' é responsável por toda a lógica do raio a cada frame: crescer, criar ramos ou desaparecer.
  atualizar() {
    // Se o raio ainda não terminou de crescer...
    if (!this.terminado) {
      // Pega o último ponto adicionado ao raio para calcular o próximo.
      const ultimo = this.pontos[this.pontos.length - 1];
      // Calcula a posição do novo ponto: pega a posição do último ponto, adiciona um passo na direção principal
      // e soma um pequeno valor aleatório para dar o efeito "quebrado" e irregular de um raio.
      const novoX = ultimo.x + this.direcaoX * (5 + Math.random() * 5) + (Math.random() - 0.5) * 4;
      const novoY = ultimo.y + this.direcaoY * (5 + Math.random() * 5) + (Math.random() - 0.5) * 4;
      // Adiciona o novo ponto ao array, fazendo o raio crescer.
      this.pontos.push({ x: novoX, y: novoY });

      // Lógica para criar ramificações (ramos).
      // Se este raio NÃO é um ramo, já tem mais de 5 segmentos e a "sorte" ajudar (20% de chance)...
      if (!this.ramificacao && this.pontos.length > 5 && Math.random() < 0.2) {
        const last = this.pontos[this.pontos.length - 1]; // Ponto de partida do ramo.
        // Cria um novo objeto 'Raio', que será o ramo.
        const ramo = new Raio(
          last.x, last.y, // Começa de onde o raio principal parou.
          Math.floor(this.comprimento / 3), // O ramo será menor.
          this.espessura / 2, // O ramo será mais fino.
          (Math.random() - 0.5) * 2, Math.random() * 2, // Direção aleatória.
          true // Marca este novo raio como uma ramificação.
        );
        // Adiciona o novo ramo à lista principal de raios para que ele também seja animado.
        raios.push(ramo);
      }

      // Se o número de pontos atingiu o comprimento máximo definido, marca o raio como 'terminado'.
      if (this.pontos.length >= this.comprimento) this.terminado = true;
    } else {
      // Se o raio JÁ terminou de crescer, começa a diminuir sua opacidade (alpha) para o efeito de fade out.
      this.alpha -= 0.02;
      // Garante que a opacidade não fique negativa.
      if (this.alpha < 0) this.alpha = 0;
    }
  }

  // O método 'desenhar' é responsável por efetivamente desenhar o raio na tela do canvas.
  desenhar() {
    // Se o raio já está invisível, não faz nada para economizar processamento.
    if (this.alpha <= 0) return;

    // --- PRIMEIRA CAMADA DO DESENHO (O NÚCLEO BRANCO) ---
    ctx.lineWidth = this.espessura; // Define a espessura da linha.
    // Define a cor da linha. Usa 'rgba' para incluir a opacidade (alpha).
    ctx.strokeStyle = `rgba(255, 255, 255, ${this.alpha})`;
    // Define a cor do brilho (sombra).
    ctx.shadowColor = "rgba(0, 200, 255, 0.9)";
    // Define a intensidade do desfoque do brilho.
    ctx.shadowBlur = 25;

    ctx.beginPath(); // Começa a desenhar um novo caminho.
    ctx.moveTo(this.pontos[0].x, this.pontos[0].y); // Move o "cursor" de desenho para o ponto inicial do raio.
    // Percorre todos os outros pontos do raio...
    for (let i = 1; i < this.pontos.length; i++) {
      ctx.lineTo(this.pontos[i].x, this.pontos[i].y); // ...e desenha uma linha até cada um deles.
    }
    ctx.stroke(); // Renderiza o caminho (o raio) na tela.

    // --- SEGUNDA CAMADA DO DESENHO (O BRILHO AZULADO) ---
    // Desenha o mesmo raio de novo, mas mais fino e com outra cor, para criar um efeito de brilho mais complexo.
    ctx.lineWidth = this.espessura / 2;
    ctx.strokeStyle = `rgba(150, 255, 255, ${this.alpha * 0.6})`;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(this.pontos[0].x, this.pontos[0].y);
    for (let i = 1; i < this.pontos.length; i++) {
      ctx.lineTo(this.pontos[i].x, this.pontos[i].y);
    }
    ctx.stroke();
  }
}

// --- CONTROLE DA ANIMAÇÃO ---

// Cria um array vazio que irá armazenar todos os objetos 'Raio' que estão ativos na tela.
const raios = [];

// A função 'animar' é o coração da animação. Ela é um loop que se repete continuamente.
function animar() {
  // 1. Limpa completamente o canvas a cada frame. Sem isso, os raios deixariam um rastro permanente.
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2. Cria novos raios de forma esporádica. 
  //    'Math.random() < 0.015' significa que há uma chance de 1.5% a cada frame de um novo raio ser criado.
  if (Math.random() < 0.015) {
    const inicioX = Math.random() * canvas.width; // Posição X inicial aleatória.
    const inicioY = Math.random() * canvas.height * 0.3; // Posição Y inicial aleatória, no terço superior da tela.
    const direcaoX = (Math.random() - 0.5) * 2; // Direção X levemente aleatória (para esquerda ou direita).
    const direcaoY = 0.5 + Math.random(); // Direção Y sempre para baixo, mas com velocidade variada.
    // Cria um novo objeto 'Raio' com propriedades aleatórias e o adiciona ao array 'raios'.
    raios.push(new Raio(
      inicioX, inicioY,
      40 + Math.random() * 10, // Comprimento aleatório.
      1 + Math.random() * 5,  // Espessura aleatória.
      direcaoX, direcaoY
    ));
  }

  // 3. Atualiza e desenha todos os raios que existem no array.
  //    O loop 'for' percorre o array de trás para frente. Isso é uma prática segura para remover itens
  //    de um array enquanto se itera sobre ele, evitando pular elementos.
  for (let i = raios.length - 1; i >= 0; i--) {
    raios[i].atualizar(); // Chama o método para fazer o raio crescer ou desaparecer.
    raios[i].desenhar();  // Chama o método para desenhar o raio na sua nova posição/estado.
    // Se o raio ficou completamente invisível (alpha <= 0)...
    if (raios[i].alpha <= 0) {
      raios.splice(i, 1); // ...remove o raio do array para não sobrecarregar a memória.
    }
  }

  // 4. Pede ao navegador para chamar a função 'animar' novamente antes da próxima repintura da tela.
  //    Isso cria um loop de animação suave e otimizado.
  requestAnimationFrame(animar);
}

// Inicia o loop de animação pela primeira vez.
animar();