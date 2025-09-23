 // Obtém referências para os elementos HTML que serão manipulados pelo JavaScript.
        var temporizador = document.querySelector("#temporizador"); // Span onde o tempo será exibido.
        var contador = document.querySelector("#contador_maca"); // Span onde o contador de maçãs será exibido.
        var tela = document.querySelector("canvas"); // O elemento canvas do jogo.
        var desenhar = tela.getContext("2d"); // O contexto 2D do canvas para desenhar.
        var gameStartOverlay = document.getElementById("gameStartOverlay"); // Overlay de início/fim de jogo
        var startButton = document.getElementById("startButton"); // Botão de iniciar jogo no overlay

        // Obtém a referência para o elemento de áudio da música de fundo.
        var musica = document.getElementById("musica");
        var somComer = document.getElementById("somComer");
        var somGameOver = document.getElementById("somGameOver");


        // Variáveis de configuração do jogo.
        var dimensaoCobra = 20; // Tamanho de cada segmento da cobra e da maçã em pixels.
        var taxaDeMovimento = 20; // Quanto a cobra se move em cada passo (igual à dimensão para movimento pixelado).
        var corpo; // Array que armazenará as coordenadas (x, y) de cada segmento do corpo da cobra.
        // Variáveis para o temporizador do jogo.
        var tempoAtualMinutos, tempoAtualSegundos, temporizadorSegundos, temporizadorMinutos, cronometro, movimentacao;
        // Variáveis para a pontuação e a maçã.
        var macasColetadas, xMaca, yMaca;

        // Objeto que armazena a direção atual da cobra. Inicialmente, a cobra se move para a direita.
        var direcoes = { "esquerda": false, "cima": false, "direita": true, "baixo": false }
        // Flags para controlar o estado da maçã e o crescimento do corpo da cobra.
        var pegouMaca = false, aumentoCorpo = false;
        var jogoAtivo = false; // Flag para controlar se o jogo está em andamento.

        // Event listener para o botão de iniciar jogo
        startButton.addEventListener('click', iniciarJogo);

        // Função para iniciar o jogo. Chamada pelo botão "Play".
        function iniciarJogo() {
            if (jogoAtivo) return; // Impede múltiplos inícios

            gameStartOverlay.style.display = "none"; // Esconde a tela de início
            jogoAtivo = true;

            // Reproduz a música de fundo e a reinicia para o começo.
            musica.currentTime = 0;
            musica.play();

            // Reinicia as variáveis de jogo.
            temporizadorSegundos = 0;
            temporizadorMinutos = 0;
            macasColetadas = 0;
            temporizador.innerHTML = `00:00`; // Reseta a exibição do temporizador.
            contador.innerHTML = macasColetadas; // Reseta a exibição do contador de maçãs.
            document.getElementById("tempo_label").style.display = "block"; // Mostra o temporizador.
            document.getElementById("contador_label").style.display = "flex"; // Mostra o contador de maçãs com flex.
            // Define o corpo inicial da cobra (cabeça em (500,200), seguido de um segmento).
            corpo = [500, 200, 480, 200];
            gerarCoordenadaMaca(); // Gera a primeira maçã.
            // Configura intervalos para o cronômetro (a cada 1 segundo) e para a movimentação da cobra (a cada 70ms).
            cronometro = setInterval(iniciarTemporizador, 1000);
            movimentacao = setInterval(movimentarCobra, 100);
        }

        // Função para finalizar o jogo.
        function finalizarJogo() {
            if (!jogoAtivo) return; // Evita finalizar jogo que não está ativo

            jogoAtivo = false; // Define o jogo como inativo

            // Pausa e reinicia a música.
            musica.pause();
            musica.currentTime = 0;

            // Toca o som de game over
            somGameOver.play();

            // Limpa os intervalos de tempo para parar o jogo.
            clearInterval(cronometro);
            clearInterval(movimentacao);

            // Exibe a tela de game over com as informações
            gameStartOverlay.style.display = "flex";
            gameStartOverlay.querySelector('h2').innerText = "Game Over!";
            gameStartOverlay.querySelector('p').innerHTML = `
                Você bateu em si mesmo!<br><br>
                Tempo de Jogo: <strong>${tempoAtualMinutos}:${tempoAtualSegundos}</strong><br>
                Maçãs Coletadas: <strong>${macasColetadas}</strong>
            `;
            startButton.innerHTML = `<img src="images/play.png" alt="play"> Jogar Novamente`;

            document.getElementById("tempo_label").style.display = "none"; // Oculta o temporizador.
            document.getElementById("contador_label").style.display = "none"; // Oculta o contador de maçãs.
        }

        // Função principal que controla a movimentação e o desenho da cobra.
        function movimentarCobra() {
            apagarFrame(); // Limpa o canvas.
            desenharMaca(); // Redesenha a maçã.
            if (aumentoCorpo) { // Se a cobra pegou uma maçã, aumenta seu corpo.
                aumentoCorpo = false;
                aumentarCorpo();
            }
            sincronizarCorpo(); // Atualiza as posições dos segmentos do corpo.
            verificarDirecao(); // Move a cabeça da cobra de acordo com a direção.
            // Desenha cada segmento da cobra.
            for (var i = 0; i < corpo.length; i += 2) {
                desenharCorpo(corpo[i], corpo[i + 1]);
            }
            testarColisaoCorpo(); // Verifica se a cobra colidiu com seu próprio corpo.
            testarColisaoMaca(); // Verifica se a cobra colidiu com a maçã.
        }

        // Função para atualizar a posição da cabeça da cobra com base na direção atual.
        function verificarDirecao() {
            // Move a cabeça (corpo[0] para X, corpo[1] para Y) na direção ativa.
            if (direcoes["esquerda"]) corpo[0] -= taxaDeMovimento;
            else if (direcoes["cima"]) corpo[1] -= taxaDeMovimento;
            else if (direcoes["direita"]) corpo[0] += taxaDeMovimento;
            else if (direcoes["baixo"]) corpo[1] += taxaDeMovimento;

            // Ajusta as coordenadas da cabeça para que a cobra "teleporte" para o lado oposto ao sair da tela.
            corpo[0] = (corpo[0] + tela.width) % tela.width; // Para X (largura do canvas).
            corpo[1] = (corpo[1] + tela.height) % tela.height; // Para Y (altura do canvas).
        }

        // Função para mudar a direção da cobra com base nas teclas pressionadas.
        function mudarDirecao(evento) {
            if (!jogoAtivo) return; // Só permite mudar direção se o jogo estiver ativo

            let codigo = evento.keyCode; // Obtém o código da tecla pressionada.
            // Mapeia as teclas WASD para as setas do teclado para maior flexibilidade.
            if (codigo === 65) codigo = 37; // A -> Seta Esquerda
            else if (codigo === 87) codigo = 38; // W -> Seta Cima
            else if (codigo === 68) codigo = 39; // D -> Seta Direita
            else if (codigo === 83) codigo = 40; // S -> Seta Baixo

            // Altera a direção da cobra, impedindo movimentos na direção oposta (ex: não pode ir para a direita se estiver indo para a esquerda).
            if (codigo === 37 && !direcoes["direita"]) direcoes = { "esquerda": true, "cima": false, "direita": false, "baixo": false };
            if (codigo === 38 && !direcoes["baixo"]) direcoes = { "esquerda": false, "cima": true, "direita": false, "baixo": false };
            if (codigo === 39 && !direcoes["esquerda"]) direcoes = { "esquerda": false, "cima": false, "direita": true, "baixo": false };
            if (codigo === 40 && !direcoes["cima"]) direcoes = { "esquerda": false, "cima": false, "direita": false, "baixo": true };
        }

        // Função para testar se a cabeça da cobra colidiu com a maçã.
        function testarColisaoMaca() {
            // Se as coordenadas da cabeça da cobra são iguais às da maçã.
            if (xMaca === corpo[0] && yMaca === corpo[1]) {
                somComer.play(); // Toca o som de comer
                gerarCoordenadaMaca(); // Gera uma nova maçã em um local aleatório.
                contabilizarMaca(); // Aumenta a contagem de maçãs coletadas.
                aumentoCorpo = true; // Ativa a flag para aumentar o corpo na próxima iteração.
            }
        }

        // Função para testar se a cabeça da cobra colidiu com seu próprio corpo.
        function testarColisaoCorpo() {
            // Itera sobre os segmentos do corpo (começando do segundo segmento, índice 2).
            for (var i = 2; i < corpo.length; i += 2) {
                // Se as coordenadas da cabeça (corpo[0], corpo[1]) são iguais às de um segmento do corpo.
                if (corpo[i] === corpo[0] && corpo[i + 1] === corpo[1]) {
                    finalizarJogo(); // Chama a função para finalizar o jogo.
                }
            }
        }

        // Função para sincronizar o movimento do corpo da cobra, seguindo a cabeça.
        function sincronizarCorpo() {
            // Percorre o corpo da cobra de trás para frente.
            for (var i = corpo.length - 1; i > 1; i -= 2) {
                corpo[i] = corpo[i - 2]; // A coordenada Y do segmento atual recebe a Y do segmento anterior.
                corpo[i - 1] = corpo[i - 3]; // A coordenada X do segmento atual recebe a X do segmento anterior.
            }
        }

        // Função para aumentar o corpo da cobra.
        function aumentarCorpo() {
            var tamanho = corpo.length; // Obtém o tamanho atual do corpo.
            // Adiciona as coordenadas do último segmento do corpo novamente, efetivamente aumentando-o.
            corpo.push(corpo[tamanho - 2]); // Adiciona X do último segmento.
            corpo.push(corpo[tamanho - 1]); // Adiciona Y do último segmento.
        }

        // Função para gerar uma nova coordenada aleatória para a maçã.
        function gerarCoordenadaMaca() {
            // Gera uma coordenada X aleatória, alinhada à grade do jogo.
            xMaca = Math.floor(Math.random() * (tela.width / dimensaoCobra)) * dimensaoCobra;
            // Gera uma coordenada Y aleatória, alinhada à grade do jogo.
            yMaca = Math.floor(Math.random() * (tela.height / dimensaoCobra)) * dimensaoCobra;

            // Verifica se a nova maçã foi gerada dentro da cobra
            for (let i = 0; i < corpo.length; i += 2) {
                if (xMaca === corpo[i] && yMaca === corpo[i + 1]) {
                    gerarCoordenadaMaca(); // Se sim, gera novamente
                    return;
                }
            }
        }

        // Função para contabilizar a maçã coletada e atualizar a exibição.
        function contabilizarMaca() {
            macasColetadas++; // Incrementa o contador de maçãs.
            contador.innerHTML = macasColetadas; // Atualiza o texto no HTML.
        }

        // Função para desenhar um segmento do corpo da cobra.
        function desenharCorpo(x, y) {
            desenhar.fillStyle = "#39ff14"; // Cor verde neon para a cobra.
            // Desenha um quadrado preenchido para representar o segmento.
            desenhar.fillRect(x, y, dimensaoCobra, dimensaoCobra);
            desenhar.strokeStyle = "#1a1a1a"; // Cor para a borda
            desenhar.lineWidth = 1; // Espessura da borda
            desenhar.strokeRect(x, y, dimensaoCobra, dimensaoCobra); // Desenha a borda
        }

        // Função para desenhar a maçã.
        function desenharMaca() {
            desenhar.fillStyle = "#ff073a"; // Cor vermelha para a maçã.
            // Desenha um quadrado preenchido para representar a maçã.
            desenhar.fillRect(xMaca, yMaca, dimensaoCobra, dimensaoCobra);
            desenhar.strokeStyle = "#8B0000"; // Cor para a borda da maçã
            desenhar.lineWidth = 1;
            desenhar.strokeRect(xMaca, yMaca, dimensaoCobra, dimensaoCobra);
        }

        // Função para apagar o frame anterior (limpar o canvas).
        function apagarFrame() {
            desenhar.fillStyle = "#1a1a1a"; // Cor de fundo escura (quase preta).
            // Preenche todo o canvas com a cor de fundo, limpando os desenhos anteriores.
            desenhar.fillRect(0, 0, tela.width, tela.height);
        }

        // Função para iniciar e atualizar o temporizador do jogo.
        function iniciarTemporizador() {
            // Formata os segundos e minutos para terem sempre dois dígitos (ex: 01, 09).
            tempoAtualSegundos = temporizadorSegundos <= 9 ? "0" + temporizadorSegundos : temporizadorSegundos;
            tempoAtualMinutos = temporizadorMinutos <= 9 ? "0" + temporizadorMinutos : temporizadorMinutos;
            // Atualiza o texto do temporizador no HTML.
            temporizador.innerHTML = `${tempoAtualMinutos}:${tempoAtualSegundos}`;
            temporizadorSegundos++; // Incrementa os segundos.
            // Se os segundos chegam a 60, reinicia os segundos e incrementa os minutos.
            if (temporizadorSegundos >= 60) {
                temporizadorSegundos = 0;
                temporizadorMinutos++;
            }
        }

        // Adiciona um listener de evento para detectar quando uma tecla é pressionada e chamar a função 'mudarDirecao'.
        document.onkeydown = mudarDirecao;

        // Adiciona event listeners para os botões de controle mobile
        document.querySelectorAll('.mobile-controls .control-button').forEach(button => {
            button.addEventListener('click', (event) => {
                const direction = event.target.dataset.direction;
                if (!jogoAtivo) return;

                if (direction === "left" && !direcoes["direita"]) direcoes = { "esquerda": true, "cima": false, "direita": false, "baixo": false };
                else if (direction === "up" && !direcoes["baixo"]) direcoes = { "esquerda": false, "cima": true, "direita": false, "baixo": false };
                else if (direction === "right" && !direcoes["esquerda"]) direcoes = { "esquerda": false, "cima": false, "direita": true, "baixo": false };
                else if (direction === "down" && !direcoes["cima"]) direcoes = { "esquerda": false, "cima": false, "direita": false, "baixo": true };
            });
        });

        // Inicializa a tela de game over no carregamento para que a tela de "Bem-vindo" apareça
        window.onload = function() {
            finalizarJogo(); // Chama para mostrar a tela inicial com a mensagem de bem-vindo
            gameStartOverlay.querySelector('h2').innerText = "Bem-vindo!";
            gameStartOverlay.querySelector('p').innerHTML = `
                Use as setas do teclado (ou WASD) para mover a cobrinha.<br>
                Coma as maçãs para crescer e fazer mais pontos.<br>
                Não bata na sua própria cauda!
            `;
            startButton.innerHTML = `<img src="images/play.png" alt="play"> Começar Jogo`;
        };
