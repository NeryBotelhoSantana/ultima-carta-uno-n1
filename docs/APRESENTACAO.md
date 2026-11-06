# Roteiro de demonstração — Última Carta

## Apresentação em cerca de 3 minutos

“Meu projeto é o Última Carta, uma adaptação de UNO para jogar pelo navegador. A proposta é permitir que amigos entrem na mesma sala por um código, usando seus próprios celulares ou computadores.”

1. Mostre a página inicial e informe um nome.
2. Crie uma sala e copie o convite.
3. Em outro dispositivo ou navegador com sessão independente, informe outro nome e entre pelo código.
4. Inicie a partida pelo anfitrião. Explique que cada pessoa recebe sete cartas e só vê a própria mão.
5. Mostre uma jogada válida, uma compra e os indicadores de turno/cor.
6. Recarregue uma das páginas para demonstrar o retorno à partida.
7. Abra **Como jogar** e destaque as regras simplificadas.
8. Mostre o repositório e a execução dos testes.

“A interface usa HTML, CSS e JavaScript. O servidor valida as jogadas e guarda as partidas no Supabase. A Vercel hospeda a aplicação. As atualizações chegam por consultas automáticas e uma versão da sala impede que duas jogadas sobrescrevam o estado. As cartas dos adversários não são enviadas ao jogador.”

## Perguntas prováveis

**Como impede jogar fora da vez?** O servidor identifica o jogador pelo segredo da sessão, verifica o turno e valida se a carta está na mão e combina com a mesa.

**Como funciona em dispositivos diferentes?** Todos usam o mesmo estado salvo no Supabase, acessado pelo backend da aplicação publicada.

**O que acontece quando cai a internet?** A interface tenta reconectar; o segredo da sessão salvo no navegador permite recuperar a mão. A mesa aguarda a pessoa durante a rodada.

**Usa atualização em tempo real?** A mesa atualiza automaticamente por consultas a cada 1,5 segundo; esta versão não utiliza WebSocket.

**O que fica salvo?** A partida, os participantes e o placar daquela sala. Não há conta pessoal ou ranking global.

**Como foi testado?** Há testes das regras e da API, inclusive duas jogadas simultâneas e 100 rodadas simuladas para verificar que não há criação ou perda de cartas.

## Entrega

No Classroom, enviar a URL pública da aplicação e a URL do repositório. Confirmar os dois links antes de enviar. Este documento não confirma envio ao Classroom.
