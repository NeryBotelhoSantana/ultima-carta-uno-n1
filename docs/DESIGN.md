# Direção visual e revisão

Estilo: **True-black flat**, semente 745448821. O primeiro sorteio, Accent ladder (6430949), foi substituído porque a mesa de jogo pede foco nas quatro cores das cartas, e não em um acento rosa de painel administrativo.

Inter para a interface; fundo #000000, superfície #111111, área elevada #2a2a2a, texto #ffffff, texto secundário #b4b4b4. As cartas usam vermelho #c8363d, amarelo #edbd36, verde #22834d e azul #246bc5. Quatro cores são conteúdo do jogo; controles e estrutura permanecem neutros.

Assinatura: cartas desenhadas em CSS, com seus números e símbolos, em leque na entrada e em mão horizontal durante o jogo. Sem fotografias, imagens oficiais ou dados fictícios apresentados como reais.

Pergunta da entrada: como começar ou entrar na partida? Pergunta da mesa: de quem é a vez e qual carta posso jogar?

Grade desktop: conteúdo máximo de 1152 px úteis; mesa + margem de 14 px + trilha de 260 px. No celular, a mesa vem antes do placar e do histórico; a mão rola internamente.

Revisão inicial em 1440, 768 e 390 px: sem falhas automáticas, sem transbordamento horizontal, sem erro de console. Dois avisos do inspetor correspondem ao próprio domínio: bordas brancas das cartas e números grandes nas cartas, não painéis ou indicadores numéricos. Mantidos por legibilidade e reconhecimento das cartas. A revisão visual encontrou sobreposição entre o leque e a legenda no celular; o tamanho real das cartas e a altura do leque foram corrigidos. Textos móveis abaixo de 12 px foram aumentados.

Não há supressão de regras do verificador. A validação final e os registros de teste devem acompanhar a entrega técnica.
