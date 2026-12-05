# Última Carta — UNO entre amigos

A versão Android da N2 está em [android/](android/). Veja o [guia da N2](docs/N2-ANDROID.md) para instalar o APK, compilar o código e demonstrar o jogo.

Projeto final N1 de **Projetos de Sistemas Web I — 2026.2**. Jogo de cartas para 2 a 6 pessoas em dispositivos diferentes, com salas por código e modo de treino contra dois adversários virtuais.

## Jogar

1. Informe seu nome e crie uma sala.
2. Copie o convite ou compartilhe o código com os amigos.
3. Cada pessoa entra pelo próprio navegador. O anfitrião distribui as cartas.
4. Combine a cor, número ou símbolo. Compre quando precisar e avise UNO ao ficar com uma carta.

O botão **Como jogar** explica todas as regras adotadas. O treino funciona sem banco e sem cadastro. Sons são opcionais e ativados por clique.

## Executar localmente

Requer Node.js 22 ou superior. Não há bibliotecas de execução externas.

```sh
npm install
npm run dev
```

Abra http://localhost:3000. Sem as variáveis do Supabase, o servidor usa memória para testes locais: fechar o servidor apaga as salas. Pessoas na mesma rede podem acessar o IP deste computador na porta 3000, se o firewall permitir. Para a entrega, use a aplicação publicada.

```sh
npm test
npm run build
```

Os testes verificam regras, turnos, pontuação, privacidade, reconexão, concorrência e 100 rodadas simuladas com conservação das 108 cartas.

## Supabase e Vercel

Criar recursos **apenas na conta pessoal autorizada**, separados de projetos profissionais ou da Atlética. Não há projeto remoto associado enquanto a identidade de destino não estiver confirmada.

1. Crie um novo projeto no Supabase e execute [supabase/schema.sql](supabase/schema.sql) nele.
2. Na Vercel, importe este repositório como um novo projeto, com preset **Other**, Node.js 22+ e a configuração de `vercel.json`.
3. Configure somente no ambiente do servidor:

| Variável | Conteúdo |
| --- | --- |
| `SUPABASE_URL` | URL do novo projeto |
| `SUPABASE_SECRET_KEY` | Chave secreta do backend (`sb_secret_...`) |

4. Publique e confira `/api/game?health=1`: deve retornar `{"mode":"online"}`.
5. Abra em dois navegadores independentes, crie uma sala, entre pelo código, faça jogadas e recarregue para testar a reconexão.

Nunca colocar a chave secreta no frontend, no Git ou em variáveis públicas. A aplicação falha de forma explícita em produção sem o banco: não usa memória como armazenamento de salas na Vercel.

## Arquitetura e comportamento

- **Frontend:** HTML, CSS e JavaScript em módulos, responsivo e navegável por teclado.
- **Backend:** função Node.js na Vercel, responsável por sessão, autorização, validação e filtragem das informações.
- **Banco:** Supabase/PostgreSQL; cada sala guarda estado, versão e expiração. RLS habilitada e acesso público revogado.
- **Atualização:** consulta automática ao backend a cada 1,5 segundo enquanto a página está visível (6 segundos em segundo plano). Não usa WebSocket/Supabase Realtime.
- **Concorrência:** atualização condicional pelo número de versão evita sobrescrever uma jogada simultânea. O cliente atualiza a mesa após conflito.
- **Sessão:** segredo aleatório no navegador, enviado no cabeçalho; o banco guarda apenas o hash como identidade. O servidor responde somente com sua mão e a quantidade de cartas dos adversários.
- **Persistência:** partidas e placar da sala sobrevivem à reinicialização do servidor com Supabase. Salas expiram após 24 horas sem jogadas. O treino é temporário e local.

## Regras da adaptação

Baralho clássico com 108 cartas. Sete cartas iniciais, compra única, bloqueio, inversão, +2, coringa e +4. Não há acúmulo de penalidades. +4 somente sem cartas da cor atual, validado automaticamente e sem sistema de desafio. A abertura é sempre numérica. Inversão bloqueia o adversário quando há duas pessoas.

UNO pode ser avisado junto da jogada ou em botão depois dela. A falta de aviso pode ser apontada antes da próxima jogada e gera duas cartas. Vence a rodada quem zerar a mão. O vencedor soma os pontos das mãos restantes (números pelo valor, ações 20, coringas 50), sem meta de 500 pontos. A penalidade de uma carta final +2/+4 é aplicada antes da pontuação.

## Limitações conhecidas

- Sem conta de usuário: limpar os dados do navegador perde a identidade e o acesso à mão. Não compartilhar o segredo da sessão.
- Não há ranking global nem histórico pessoal entre salas; o placar persistente pertence à sala.
- Durante uma rodada, uma pessoa desconectada mantém seu lugar e a partida aguarda seu retorno. Não há bot substituto ou remoção durante a rodada.
- Salas expiradas ficam inacessíveis; limpeza física pode ser feita periodicamente pelo responsável no banco.
- Sons dependem do navegador e de ativação pelo usuário.
- Sem apostas ou transações financeiras.

## Referências

O enunciado solicita um jogo de cartas publicado e o link do repositório. A referência do professor é [21-blackjack](https://github.com/Henrile/21-blackjack) e a [Aula 02](https://www.youtube.com/watch?v=o3qcp6HbuCY). O código deste projeto foi criado para UNO; não é cópia do programa de Blackjack. O vídeo não foi transcrito nem validado integralmente.

As regras foram consultadas nas [instruções da Mattel](https://shop.mattel.com/pages/games-uno-braille-rules) e adaptadas conforme descrito acima. UNO é marca de seus respectivos titulares. Este é um trabalho acadêmico independente, sem afiliação à Mattel. As cartas são desenhadas em CSS, sem imagens oficiais.

Documentação técnica consultada: [segurança do Supabase](https://supabase.com/docs/guides/database/secure-data) e [funções da Vercel](https://vercel.com/docs/functions/quickstart).
